// Client state: localStorage cache + debounced sync to the server.
// Offline-first: the gym basement has no signal, logging must never block.
import { seed, DATA_VERSION, PROGRAM_START, SCHEDULE, PRODUCTS, DISHES, ROUTINE } from './defaults.js';
import { weekStart, addDays } from './lib.js';

const CACHE_KEY = 'wab.cache.v1';
const listeners = new Set();
const statusListeners = new Set();

let data = null;
let rev = 0;
let dirty = new Set(); // paths changed locally since the last successful save, e.g. "workouts.2026-10-19"
let saveTimer = null;
let saving = false;
let status = 'idle'; // idle | saving | offline | error

export const store = {
  get data() { return data; },
  get status() { return status; },
  get pending() { return dirty.size; },
};

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function onStatus(fn) { statusListeners.add(fn); return () => statusListeners.delete(fn); }

function setStatus(s) {
  status = s;
  statusListeners.forEach((fn) => fn(s));
}

function persistLocal() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data, rev, dirty: [...dirty] }));
  } catch { /* quota: server copy is still the source of truth */ }
}

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  if (res.status === 401) {
    location.href = '/login';
    throw Object.assign(new Error('unauthorized'), { status: 401 });
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(payload.error || res.statusText), { status: res.status, payload });
  return payload;
}
export { api };

function getPath(obj, p) {
  return p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function setPath(obj, p, value) {
  const keys = p.split('.');
  let o = obj;
  for (const k of keys.slice(0, -1)) {
    if (typeof o[k] !== 'object' || o[k] === null) o[k] = {};
    o = o[k];
  }
  const last = keys.at(-1);
  if (value === undefined) delete o[last];
  else o[last] = value;
}

// Server wins, except for paths this device changed and has not saved yet.
function mergeOnto(serverData) {
  if (dirty.has('*')) return structuredClone(data);
  const merged = structuredClone(serverData);
  for (const p of dirty) setPath(merged, p, structuredClone(getPath(data, p)));
  return merged;
}

function upsertById(list, defaults) {
  for (const x of defaults) {
    const i = list.findIndex((y) => y.id === x.id);
    if (i >= 0) list[i] = structuredClone(x); else list.push(structuredClone(x));
  }
}

// One-way upgrades for data created by older versions. Each runs once, in order.
const MIGRATIONS = {
  // 2026-10-20: morning training schedule, protein rahka instead of skyr, linked S-kaupat products, new recipes.
  2(d) {
    d.schedule = structuredClone(SCHEDULE);
    upsertById(d.products, PRODUCTS);
    d.products = d.products.filter((p) => p.id !== 'skyr');
    upsertById(d.dishes, DISHES);
    d.dishes = d.dishes.filter((x) => x.id !== 'skyr-almonds');
    for (const week of Object.values(d.plan || {})) {
      for (const day of Object.values(week || {})) {
        for (const slot of Object.keys(day || {})) if (day[slot] === 'skyr-almonds') day[slot] = 'rahka-snack';
      }
    }
    Object.assign(d.settings, { steps: Math.max(Number(d.settings.steps) || 0, 10000), trainNudgeTime: '10:00', foodNudgeTime: '21:30' });
    d.profile.startDate ||= PROGRAM_START;
  },
  // 2026-10-19: catalog re-picked on price and quality at Prisma Kuopio; dead links replaced, dish names follow.
  3(d) {
    upsertById(d.products, PRODUCTS);
    upsertById(d.dishes, DISHES);
  },
  // 2026-10-22: the gym has no assisted pull-up machine; the pulldown stays a pulldown.
  4(d) {
    const fresh = ROUTINE.days.flatMap((day) => day.exercises).find((e) => e.id === 'neutral-pulldown');
    for (const day of d.routine?.days || []) {
      for (const e of day.exercises || []) if (e.id === fresh.id) Object.assign(e, { name: fresh.name, cue: fresh.cue });
    }
  },
  // 2026-10-24: weeks run Saturday → Friday. Plans keyed by Monday are re-keyed day by day to their Saturday week.
  5(d) {
    const OLD_WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const plan = {};
    for (const [monday, week] of Object.entries(d.plan || {})) {
      OLD_WEEK.forEach((wd, i) => {
        if (!week?.[wd]) return;
        (plan[weekStart(addDays(monday, i))] ||= {})[wd] = week[wd];
      });
    }
    d.plan = plan;
  },
  // 2026-10-25: week 1 review. Working weights reset from logged sessions (pyramided sets no longer drive suggestions),
  // the collapsing chest-supported row and quad-heavy split squat are swapped, glute and low-back cues sharpened.
  6(d) {
    const fresh = Object.fromEntries(ROUTINE.days.flatMap((day) => day.exercises).map((e) => [e.id, e]));
    const swaps = { 'chest-supported-row': 'neutral-cable-row', 'split-squat': 'cable-pull-through' };
    const working = ['leg-press', 'db-rdl', 'leg-curl', 'leg-extension', 'farmer-carry', 'cable-woodchop', 'neutral-pulldown', 'incline-db-press',
      'cable-lateral', 'face-pull', 'hammer-curl', 'overhead-triceps', 'goblet-squat', 'hip-thrust', 'seated-leg-curl', 'seated-calf', 'pallof-press'];
    for (const day of d.routine?.days || []) {
      day.exercises = (day.exercises || []).map((e) => {
        if (swaps[e.id]) return structuredClone(fresh[swaps[e.id]]);
        if (working.includes(e.id)) Object.assign(e, { startWeight: fresh[e.id].startWeight, startFrom: '2026-10-25' });
        if (e.id === 'hip-thrust' || e.id === 'back-extension') Object.assign(e, { reps: fresh[e.id].reps, cue: fresh[e.id].cue });
        return e;
      });
    }
  },
};
const MIGRATED_PATHS = ['version', 'schedule', 'products', 'dishes', 'plan', 'settings', 'profile', 'routine'];

export function migrate(d) {
  const base = seed();
  for (const key of Object.keys(base)) if (d[key] === undefined) d[key] = base[key];
  for (const key of Object.keys(base.settings)) if (d.settings[key] === undefined) d.settings[key] = base.settings[key];
  if (!d.routine.sessionBudgetMin) d.routine.sessionBudgetMin = 75;
  let v = Number(d.version) || 1;
  while (v < DATA_VERSION) MIGRATIONS[++v]?.(d);
  d.version = v;
  return d;
}

// Migrate and, if anything was upgraded, queue the upgraded subtrees for saving.
function migrateAndTrack(d) {
  const before = Number(d.version) || 1;
  migrate(d);
  if (d.version !== before) for (const p of MIGRATED_PATHS) dirty.add(p);
  return d;
}

export async function init() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (cached?.data) {
      data = cached.data;
      rev = cached.rev || 0;
      dirty = new Set(cached.dirty || []);
    }
  } catch { /* corrupted cache */ }

  try {
    const remote = await api('GET', '/api/state');
    if (remote.data) {
      data = data && dirty.size ? mergeOnto(remote.data) : remote.data;
      rev = remote.rev;
    } else {
      if (!data) data = seed();
      rev = remote.rev;
      dirty.add('*');
    }
  } catch (err) {
    if (err.status === 401) return false;
    if (!data) data = seed();
    setStatus('offline');
  }
  migrateAndTrack(data);
  persistLocal();
  if (dirty.size) scheduleSave(50);

  window.addEventListener('online', () => scheduleSave(50));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pull();
    else if (dirty.size) save();
  });
  return true;
}

// Fetch newer server data when the app comes back to the foreground.
export async function pull() {
  if (saving) return;
  try {
    const remote = await api('GET', '/api/state');
    if (remote.data && remote.rev !== rev) {
      data = migrateAndTrack(dirty.size ? mergeOnto(remote.data) : remote.data);
      rev = remote.rev;
      persistLocal();
      listeners.forEach((fn) => fn());
      if (dirty.size) scheduleSave(50);
    }
  } catch { /* stay on cached data */ }
}

/**
 * Mutate state. `paths` are the subtrees touched (used for conflict merge).
 * Pass { silent: true } to skip re-rendering (e.g. while typing into inputs).
 */
export function mutate(paths, fn, { silent = false } = {}) {
  fn(data);
  for (const p of [].concat(paths)) dirty.add(p);
  persistLocal();
  if (!silent) listeners.forEach((l) => l());
  scheduleSave();
}

export function replaceAll(next) {
  data = migrate(next);
  dirty.add('*');
  persistLocal();
  listeners.forEach((l) => l());
  scheduleSave(50);
}

function scheduleSave(delay = 700) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, delay);
}

export async function save() {
  if (saving || !dirty.size) return;
  saving = true;
  setStatus('saving');
  const snapshot = JSON.stringify(data);
  let retryNow = false;
  try {
    const res = await api('PUT', '/api/state', { baseRev: rev, data: JSON.parse(snapshot) });
    rev = res.rev;
    // If nothing changed during the request everything is saved; otherwise keep paths for the next round.
    if (JSON.stringify(data) === snapshot) dirty.clear();
    else dirty.delete('*');
    persistLocal();
    setStatus('idle');
  } catch (err) {
    if (err.status === 409 && err.payload?.data) {
      // Another device saved first: merge our unsaved paths onto its copy and retry.
      data = migrate(mergeOnto(err.payload.data));
      rev = err.payload.rev;
      persistLocal();
      listeners.forEach((l) => l());
      retryNow = true;
    } else {
      setStatus(err.status ? 'error' : 'offline');
      scheduleSave(10000);
    }
  } finally {
    saving = false;
  }
  if (retryNow) return save();
  if (dirty.size && status === 'idle') scheduleSave();
}
