// We Are Back — single-user training & nutrition tracker.
// Zero dependencies. Node >= 18.
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

loadDotEnv(path.join(__dirname, '.env'));

const PORT = Number(process.env.PORT || 3000);
const PASSWORD = process.env.APP_PASSWORD || '';
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const PUBLIC_DIR = path.join(__dirname, 'public');
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';
const SESSION_DAYS = 30;
const MAX_BODY = 4 * 1024 * 1024;
const COOKIE = 'wab_session';

if (PASSWORD.length < 8) {
  console.error('APP_PASSWORD must be set and at least 8 characters long.');
  process.exit(1);
}

fs.mkdirSync(path.join(DATA_DIR, 'backups'), { recursive: true });

const STATE_FILE = path.join(DATA_DIR, 'state.json');
const PUSH_FILE = path.join(DATA_DIR, 'push.json');
const SECRET_FILE = path.join(DATA_DIR, 'secret.json');

// ---------- secrets ----------

const secrets = loadOrCreateSecrets();
// Session key depends on the password: changing APP_PASSWORD invalidates every session.
const sessionKey = hmac(secrets.session, 'session:' + PASSWORD);
const calendarToken = hmac(secrets.session, 'calendar:' + PASSWORD).toString('base64url').slice(0, 32);

function loadOrCreateSecrets() {
  try {
    const parsed = JSON.parse(fs.readFileSync(SECRET_FILE, 'utf8'));
    if (parsed.session && parsed.vapid) return parsed;
  } catch { /* first run */ }
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const created = {
    session: crypto.randomBytes(32).toString('base64url'),
    vapid: {
      publicJwk: publicKey.export({ format: 'jwk' }),
      privateJwk: privateKey.export({ format: 'jwk' }),
    },
  };
  fs.writeFileSync(SECRET_FILE, JSON.stringify(created, null, 2), { mode: 0o600 });
  return created;
}

function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

// ---------- persistence ----------

let state = readJson(STATE_FILE, { rev: 0, updatedAt: null, data: null });
let push = readJson(PUSH_FILE, { subscriptions: [], sent: {} });

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

let writeChain = Promise.resolve();
function writeJsonAtomic(file, value) {
  writeChain = writeChain.then(async () => {
    const tmp = file + '.' + process.pid + '.tmp';
    await fsp.writeFile(tmp, JSON.stringify(value));
    await fsp.rename(tmp, file);
  }).catch((err) => console.error('write failed', file, err));
  return writeChain;
}

async function backupDaily() {
  if (!state.data) return;
  const day = new Date().toISOString().slice(0, 10);
  const target = path.join(DATA_DIR, 'backups', `state-${day}.json`);
  if (fs.existsSync(target)) return;
  await fsp.writeFile(target, JSON.stringify(state));
  const files = (await fsp.readdir(path.join(DATA_DIR, 'backups'))).filter((f) => f.startsWith('state-')).sort();
  for (const old of files.slice(0, Math.max(0, files.length - 30))) {
    await fsp.unlink(path.join(DATA_DIR, 'backups', old)).catch(() => {});
  }
}

// ---------- auth ----------

function signSession() {
  const exp = Date.now() + SESSION_DAYS * 86400e3;
  const payload = String(exp);
  return payload + '.' + hmac(sessionKey, payload).toString('base64url');
}

function isAuthed(req) {
  const raw = parseCookies(req.headers.cookie || '')[COOKIE];
  if (!raw) return false;
  const [payload, sig] = raw.split('.');
  if (!payload || !sig) return false;
  const expected = hmac(sessionKey, payload).toString('base64url');
  if (!safeEqual(sig, expected)) return false;
  return Number(payload) > Date.now();
}

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) {
    crypto.timingSafeEqual(ab, ab);
    return false;
  }
  return crypto.timingSafeEqual(ab, bb);
}

function passwordMatches(candidate) {
  // Compare digests so length differences do not leak timing.
  const a = crypto.createHash('sha256').update(String(candidate)).digest();
  const b = crypto.createHash('sha256').update(PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

function parseCookies(header) {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sessionCookie(value, maxAgeSec) {
  return [
    `${COOKIE}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSec}`,
    COOKIE_SECURE ? 'Secure' : '',
  ].filter(Boolean).join('; ');
}

// Brute-force throttle: exponential lockout per client IP.
const attempts = new Map();
function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  return (fwd ? String(fwd).split(',')[0] : req.socket.remoteAddress || '').trim();
}
function lockedFor(ip) {
  const entry = attempts.get(ip);
  return entry && entry.until > Date.now() ? entry.until - Date.now() : 0;
}
function registerFailure(ip) {
  const entry = attempts.get(ip) || { fails: 0, until: 0 };
  entry.fails += 1;
  if (entry.fails >= 5) entry.until = Date.now() + Math.min(60, 2 ** (entry.fails - 5)) * 60e3;
  attempts.set(ip, entry);
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, e] of attempts) if (e.until < now - 3600e3) attempts.delete(ip);
}, 3600e3).unref();

// ---------- web push (RFC 8291 aes128gcm + RFC 8292 VAPID) ----------

const vapidPublicRaw = Buffer.concat([
  Buffer.from([4]),
  Buffer.from(secrets.vapid.publicJwk.x, 'base64url'),
  Buffer.from(secrets.vapid.publicJwk.y, 'base64url'),
]);
const vapidPrivateKey = crypto.createPrivateKey({ key: secrets.vapid.privateJwk, format: 'jwk' });

function vapidJwt(audience) {
  const header = Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })).toString('base64url');
  const claims = Buffer.from(JSON.stringify({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: VAPID_SUBJECT,
  })).toString('base64url');
  const unsigned = header + '.' + claims;
  const sig = crypto.sign('sha256', Buffer.from(unsigned), { key: vapidPrivateKey, dsaEncoding: 'ieee-p1363' });
  return unsigned + '.' + sig.toString('base64url');
}

function hkdfExpandOne(prk, info, length) {
  return hmac(prk, Buffer.concat([info, Buffer.from([1])])).subarray(0, length);
}

function encryptPayload(subscription, plaintext) {
  const uaPublic = Buffer.from(subscription.keys.p256dh, 'base64url');
  const authSecret = Buffer.from(subscription.keys.auth, 'base64url');
  const ecdh = crypto.createECDH('prime256v1');
  const asPublic = ecdh.generateKeys();
  const shared = ecdh.computeSecret(uaPublic);
  const salt = crypto.randomBytes(16);

  const prkKey = hmac(authSecret, shared);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = hkdfExpandOne(prkKey, keyInfo, 32);
  const prk = hmac(salt, ikm);
  const cek = hkdfExpandOne(prk, Buffer.from('Content-Encoding: aes128gcm\0'), 16);
  const nonce = hkdfExpandOne(prk, Buffer.from('Content-Encoding: nonce\0'), 12);

  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(plaintext), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPublic.length]), asPublic, body]);
}

async function sendPush(subscription, message) {
  const url = new URL(subscription.endpoint);
  const res = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '3600',
      Urgency: 'high',
      Authorization: `vapid t=${vapidJwt(url.origin)}, k=${vapidPublicRaw.toString('base64url')}`,
    },
    body: encryptPayload(subscription, JSON.stringify(message)),
  });
  return res.status;
}

async function broadcast(message) {
  const results = [];
  let changed = false;
  for (const sub of [...push.subscriptions]) {
    try {
      const status = await sendPush(sub, message);
      results.push(status);
      if (status === 404 || status === 410) {
        push.subscriptions = push.subscriptions.filter((s) => s.endpoint !== sub.endpoint);
        changed = true;
      }
    } catch (err) {
      results.push('error');
      console.error('push failed', err.message);
    }
  }
  if (changed) writeJsonAtomic(PUSH_FILE, push);
  return results;
}

// ---------- scheduler: alarms + accountability nudges ----------

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function localParts(timeZone) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone || 'UTC',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23',
  });
  const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    minutes: Number(p.hour) * 60 + Number(p.minute),
    weekday: p.weekday.toLowerCase().slice(0, 3),
  };
}

function toMinutes(hhmm) {
  const [h, m] = String(hhmm || '0:0').split(':').map(Number);
  return h * 60 + (m || 0);
}

function fmtTime(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

function dueMessages(data, now) {
  const out = [];
  const settings = data.settings || {};
  for (const item of data.schedule || []) {
    if (item.enabled === false || !item.days?.includes(now.weekday)) continue;
    const alarmAt = toMinutes(item.time) - (Number(item.alarmMin) || 0);
    if (alarmAt === now.minutes) {
      const lead = Number(item.alarmMin) ? `in ${item.alarmMin} min` : 'now';
      out.push({ key: `${now.date}|${item.id}`, title: `${item.label} — ${lead}`, body: item.note || `Starts ${item.time}. Show up.`, tag: item.id, url: '/#/today' });
    }
  }
  if (settings.nudges !== false) {
    const dayPlan = (data.routine?.days || []).find((d) => d.weekday === now.weekday);
    const trainedToday = data.workouts?.[now.date]?.finishedAt;
    if (dayPlan && !trainedToday && now.minutes === toMinutes(settings.trainNudgeTime || '21:00')) {
      out.push({ key: `${now.date}|nudge-train`, title: 'Training not logged yet', body: `${dayPlan.name} is on today. Go, or log what you did.`, tag: 'nudge-train', url: '/#/train' });
    }
    const food = data.food?.[now.date];
    const eaten = food ? Object.values(food.slots || {}).filter((s) => s?.eaten).length : 0;
    if (eaten < 4 && now.minutes === toMinutes(settings.foodNudgeTime || '22:00')) {
      out.push({ key: `${now.date}|nudge-food`, title: 'Close out your food log', body: `${eaten}/4 meals logged today. Data or it didn't happen.`, tag: 'nudge-food', url: '/#/fuel' });
    }
  }
  return out;
}

async function tick() {
  if (!state.data || push.subscriptions.length === 0) return;
  const now = localParts(state.data.settings?.timezone);
  for (const msg of dueMessages(state.data, now)) {
    if (push.sent[msg.key]) continue;
    push.sent[msg.key] = Date.now();
    await broadcast(msg);
  }
  const cutoff = Date.now() - 3 * 86400e3;
  for (const [k, t] of Object.entries(push.sent)) if (t < cutoff) delete push.sent[k];
  writeJsonAtomic(PUSH_FILE, push);
}
setInterval(() => tick().catch((e) => console.error('tick', e)), 20e3).unref();

// ---------- calendar feed (ICS) ----------

function icsEscape(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function buildIcs(data) {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//we-are-back//tracker//EN', 'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH', 'X-WR-CALNAME:We Are Back', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
  ];
  const tz = data?.settings?.timezone;
  if (tz) lines.push(`X-WR-TIMEZONE:${tz}`);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  // Anchor recurrences on Monday 2026-01-05; floating local times follow the device time zone.
  const anchor = Date.UTC(2026, 0, 5);
  const order = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  for (const item of data?.schedule || []) {
    if (item.enabled === false || !item.days?.length) continue;
    const first = order.findIndex((d) => item.days.includes(d));
    const day = new Date(anchor + first * 86400e3);
    const start = toMinutes(item.time);
    const end = start + (Number(item.durationMin) || 15);
    const ymd = day.toISOString().slice(0, 10).replace(/-/g, '');
    const t = (m) => fmtTime(m).replace(':', '') + '00';
    lines.push(
      'BEGIN:VEVENT',
      `UID:${item.id}@we-are-back`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${ymd}T${t(start)}`,
      end >= 1440 ? `DURATION:PT${end - start}M` : `DTEND:${ymd}T${t(end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${item.days.map((d) => d.slice(0, 2).toUpperCase()).join(',')}`,
      `SUMMARY:${icsEscape(item.label)}`,
      `DESCRIPTION:${icsEscape(item.note || '')}`,
    );
    if (item.alarmMin !== null && item.alarmMin !== undefined && item.alarmMin !== '') {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(item.label)}`, `TRIGGER:-PT${Number(item.alarmMin) || 0}M`, 'END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

function foldLine(line) {
  const parts = [];
  let rest = line;
  while (Buffer.byteLength(rest) > 74) {
    let cut = 74;
    while (Buffer.byteLength(rest.slice(0, cut)) > 74) cut--;
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  parts.push(rest);
  return parts.join('\r\n ');
}

// ---------- http ----------

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json',
};
const PUBLIC_PATHS = new Set(['/login', '/login.html', '/js/login.js', '/css/app.css', '/icon.svg', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest']);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "script-src 'self'",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; '),
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}
function json(res, status, value, headers = {}) {
  send(res, status, JSON.stringify(value), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error('too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch { reject(Object.assign(new Error('bad json'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

async function serveStatic(res, urlPath) {
  let rel = urlPath === '/' ? '/index.html' : urlPath === '/login' ? '/login.html' : urlPath;
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 404, 'Not found');
  try {
    const content = await fsp.readFile(file);
    const ext = path.extname(file);
    const cache = ext === '.html' || rel === '/sw.js' ? 'no-cache' : 'public, max-age=300';
    const extra = rel === '/sw.js' ? { 'Service-Worker-Allowed': '/' } : {};
    send(res, 200, content, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cache, ...extra });
  } catch {
    send(res, 404, 'Not found');
  }
}

function sameOrigin(req) {
  // Defence in depth on top of SameSite=Strict for state-changing requests.
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  const method = req.method;

  if (method !== 'GET' && method !== 'HEAD' && !sameOrigin(req)) return json(res, 403, { error: 'bad origin' });

  if (p === '/healthz') return json(res, 200, { ok: true });

  if (p === '/api/login' && method === 'POST') {
    const ip = clientIp(req);
    const wait = lockedFor(ip);
    if (wait) return json(res, 429, { error: `Too many attempts. Try again in ${Math.ceil(wait / 60e3)} min.` });
    const body = await readBody(req);
    if (!passwordMatches(body.password || '')) {
      registerFailure(ip);
      await new Promise((r) => setTimeout(r, 400));
      return json(res, 401, { error: 'Wrong password.' });
    }
    attempts.delete(ip);
    return json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(signSession(), SESSION_DAYS * 86400) });
  }

  if (p === '/api/logout' && method === 'POST') {
    return json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('', 0) });
  }

  const calMatch = p.match(/^\/cal\/([A-Za-z0-9_-]+)\.ics$/);
  if (calMatch && method === 'GET') {
    if (!safeEqual(calMatch[1], calendarToken)) return send(res, 404, 'Not found');
    return send(res, 200, buildIcs(state.data), { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-cache' });
  }

  if (PUBLIC_PATHS.has(p) && method === 'GET') return serveStatic(res, p);

  const authed = isAuthed(req);
  if (!authed) {
    if (p.startsWith('/api/')) return json(res, 401, { error: 'unauthorized' });
    if (p === '/sw.js') return serveStatic(res, p);
    return send(res, 302, '', { Location: '/login' });
  }

  if (p.startsWith('/api/')) return handleApi(req, res, p, method);
  if (method === 'GET') return serveStatic(res, p);
  return send(res, 405, 'Method not allowed');
}

async function handleApi(req, res, p, method) {
  if (p === '/api/session' && method === 'GET') return json(res, 200, { ok: true });

  if (p === '/api/state' && method === 'GET') return json(res, 200, state);

  if (p === '/api/state' && method === 'PUT') {
    const body = await readBody(req);
    if (!body || typeof body.data !== 'object' || body.data === null) return json(res, 400, { error: 'data required' });
    if (body.baseRev !== state.rev) return json(res, 409, state);
    state = { rev: state.rev + 1, updatedAt: new Date().toISOString(), data: body.data };
    await writeJsonAtomic(STATE_FILE, state);
    backupDaily().catch((e) => console.error('backup', e));
    return json(res, 200, { rev: state.rev, updatedAt: state.updatedAt });
  }

  if (p === '/api/calendar' && method === 'GET') return json(res, 200, { path: `/cal/${calendarToken}.ics` });

  if (p === '/api/push/key' && method === 'GET') return json(res, 200, { key: vapidPublicRaw.toString('base64url'), devices: push.subscriptions.length });

  if (p === '/api/push/subscribe' && method === 'POST') {
    const sub = await readBody(req);
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth || !/^https:\/\//.test(sub.endpoint)) return json(res, 400, { error: 'invalid subscription' });
    push.subscriptions = push.subscriptions.filter((s) => s.endpoint !== sub.endpoint);
    push.subscriptions.push({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth }, addedAt: new Date().toISOString() });
    await writeJsonAtomic(PUSH_FILE, push);
    return json(res, 200, { ok: true, devices: push.subscriptions.length });
  }

  if (p === '/api/push/unsubscribe' && method === 'POST') {
    const body = await readBody(req);
    push.subscriptions = push.subscriptions.filter((s) => s.endpoint !== body.endpoint);
    await writeJsonAtomic(PUSH_FILE, push);
    return json(res, 200, { ok: true, devices: push.subscriptions.length });
  }

  if (p === '/api/push/test' && method === 'POST') {
    const results = await broadcast({ title: 'We Are Back', body: 'Notifications work. No excuses now.', tag: 'test', url: '/#/today' });
    return json(res, 200, { results });
  }

  return json(res, 404, { error: 'not found' });
}

http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    if (!res.headersSent) json(res, err.status || 500, { error: err.status ? err.message : 'server error' });
    if (!err.status) console.error(err);
  });
}).listen(PORT, () => {
  console.log(`We Are Back running on http://localhost:${PORT}`);
});

function loadDotEnv(file) {
  try {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch { /* optional */ }
}
