// Tiny rendering kit: escaped tagged templates, toasts, bottom sheets, SVG charts.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export const raw = (s) => ({ __html: String(s) });

function part(v) {
  if (v == null || v === false) return '';
  if (Array.isArray(v)) return v.map(part).join('');
  if (typeof v === 'object' && '__html' in v) return v.__html;
  return esc(v);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => { out += part(v) + strings[i + 1]; });
  return raw(out);
}

export const num = (n, digits = 0) => (Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits }) : '—');

// ---------- icons (stroke, 24 grid) ----------

const ICONS = {
  today: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
  train: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',
  fuel: '<path d="M7 3v8a3 3 0 0 0 6 0V3M10 3v18M17 3c-2 2-2 6 0 8v10"/>',
  progress: '<path d="M4 20h16M6 16l4-5 3 3 5-7"/>',
  plan: '<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  timer: '<circle cx="12" cy="13" r="7"/><path d="M12 13V9M10 3h4"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.2 10.1L21.9 10.4L21.9 13.6L19.2 13.9L18.5 15.8L20.1 17.9L17.9 20.1L15.8 18.5L13.9 19.2L13.6 21.9L10.4 21.9L10.1 19.2L8.3 18.5L6.1 20.1L3.9 17.9L5.5 15.8L4.8 13.9L2.1 13.6L2.1 10.4L4.8 10.1L5.5 8.3L3.9 6.1L6.1 3.9L8.2 5.5L10.1 4.8L10.4 2.1L13.6 2.1L13.9 4.8L15.8 5.5L17.9 3.9L20.1 6.1L18.5 8.2z"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  scale: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9l3 3 3-3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M4 16V4h12"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
};
export const icon = (name, cls = '') => raw(`<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${ICONS[name] || ''}</svg>`);

// ---------- toast ----------

let toastTimer;
export function toast(message, tone = '') {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = `toast show ${tone}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast'; }, 2600);
}

// ---------- bottom sheet ----------

let sheetClose = null;
export function openSheet(title, body, { onClose } = {}) {
  const root = document.getElementById('sheet');
  root.innerHTML = html`
    <div class="sheet-backdrop" data-act="sheet-close"></div>
    <section class="sheet-panel" role="dialog" aria-modal="true" aria-label="${title}">
      <header class="sheet-head">
        <h2>${title}</h2>
        <button class="icon-btn" data-act="sheet-close" aria-label="Close">${icon('close')}</button>
      </header>
      <div class="sheet-body">${body}</div>
    </section>`.__html;
  root.classList.add('open');
  document.body.classList.add('locked');
  sheetClose = onClose || null;
  requestAnimationFrame(() => root.querySelector('input:not([type=hidden]):not([type=checkbox]), select, textarea')?.focus({ preventScroll: true }));
}
export function closeSheet() {
  const root = document.getElementById('sheet');
  root.classList.remove('open');
  document.body.classList.remove('locked');
  root.innerHTML = '';
  const fn = sheetClose;
  sheetClose = null;
  fn?.();
}
export const sheetOpen = () => document.getElementById('sheet').classList.contains('open');

export function confirmSheet(title, message, confirmLabel, onConfirm) {
  window.__confirm = onConfirm;
  openSheet(title, html`<p class="muted">${message}</p>
    <div class="row gap mt"><button class="btn ghost grow" data-act="sheet-close">Cancel</button>
    <button class="btn danger grow" data-act="confirm-yes">${confirmLabel}</button></div>`);
}

export function formData(el) {
  const form = el.closest('form') || el.querySelector('form');
  const out = {};
  for (const [k, v] of new FormData(form)) {
    if (k in out) out[k] = [].concat(out[k], v);
    else out[k] = v;
  }
  return out;
}

// ---------- SVG charts ----------

/**
 * series: [{ points: [{x, y}], cls, dots }]; x numbers (ms or index).
 * Returns an SVG with 4 horizontal grid lines and labelled extremes.
 */
export function lineChart({ series, height = 180, yFmt = (v) => num(v, 1), xFmt = () => '', goal = null, pad = 0.08 }) {
  const W = 340, H = height, L = 36, R = 8, T = 10, B = 22;
  const all = series.flatMap((s) => s.points);
  if (all.length < 2) return html`<div class="chart-empty">Log at least 2 entries to see the trend.</div>`;
  let ymin = Math.min(...all.map((p) => p.y), goal ?? Infinity);
  let ymax = Math.max(...all.map((p) => p.y), goal ?? -Infinity);
  const span = ymax - ymin || 1;
  ymin -= span * pad; ymax += span * pad;
  const xmin = Math.min(...all.map((p) => p.x)), xmax = Math.max(...all.map((p) => p.x));
  const sx = (x) => L + ((x - xmin) / (xmax - xmin || 1)) * (W - L - R);
  const sy = (y) => T + (1 - (y - ymin) / (ymax - ymin)) * (H - T - B);
  const grid = [0, 1, 2, 3].map((i) => {
    const v = ymin + ((ymax - ymin) * i) / 3;
    return `<line x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}" class="grid"/><text x="${L - 6}" y="${sy(v) + 3}" class="axis" text-anchor="end">${esc(yFmt(v))}</text>`;
  }).join('');
  const paths = series.map((s) => {
    if (!s.points.length) return '';
    const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
    const dots = s.dots ? s.points.map((p) => `<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="2.4" class="dot ${s.cls}"/>`).join('') : '';
    const area = s.area ? `<path d="${d}L${sx(s.points.at(-1).x)},${H - B}L${sx(s.points[0].x)},${H - B}Z" class="area ${s.cls}"/>` : '';
    return `${area}<path d="${d}" class="line ${s.cls}"/>${dots}`;
  }).join('');
  const goalLine = goal != null && goal >= ymin && goal <= ymax ? `<line x1="${L}" x2="${W - R}" y1="${sy(goal)}" y2="${sy(goal)}" class="goal"/><text x="${W - R}" y="${sy(goal) - 4}" class="axis goal-t" text-anchor="end">GOAL ${esc(yFmt(goal))}</text>` : '';
  const xl = `<text x="${L}" y="${H - 6}" class="axis">${esc(xFmt(xmin))}</text><text x="${W - R}" y="${H - 6}" class="axis" text-anchor="end">${esc(xFmt(xmax))}</text>`;
  return raw(`<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img">${grid}${goalLine}${paths}${xl}</svg>`);
}

export function ring(pct, label, sub, cls = '') {
  const r = 42, c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, pct));
  const over = pct > 1.05 ? 'over' : '';
  return raw(`<div class="ring ${cls} ${over}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" class="ring-bg"/><circle cx="50" cy="50" r="${r}" class="ring-fg" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 50 50)"/></svg><div class="ring-txt"><b>${esc(label)}</b><small>${esc(sub)}</small></div></div>`);
}

export function bar(value, target, cls = '') {
  const pct = target ? Math.min(100, (value / target) * 100) : 0;
  return raw(`<div class="bar ${cls} ${value > target * 1.05 ? 'over' : ''}"><i style="width:${pct.toFixed(1)}%"></i></div>`);
}
