import { init, store, subscribe, onStatus, mutate } from './store.js';
import { today, weekStart, weekdayKey, addDays, generateWeekPlan, WEEK } from './lib.js';
import { closeSheet, sheetOpen, toast, icon } from './ui.js';
import { setRender } from './bus.js';
import { startReminders } from './reminders.js';
import { addRest, stopRest } from './timer.js';
import todayView from './views/today.js';
import trainView from './views/train.js';
import fuelView from './views/fuel.js';
import progressView from './views/progress.js';
import planView from './views/plan.js';
import settingsView from './views/settings.js';

const VIEWS = { today: todayView, train: trainView, fuel: fuelView, progress: progressView, plan: planView, settings: settingsView };
const NAV = [
  ['today', 'Today', 'today'],
  ['train', 'Train', 'train'],
  ['fuel', 'Fuel', 'fuel'],
  ['progress', 'Data', 'progress'],
  ['plan', 'Plan', 'plan'],
];

const viewEl = document.getElementById('view');
let current = null;

function route() {
  const name = (location.hash.replace(/^#\/?/, '').split('/')[0]) || 'today';
  return VIEWS[name] ? name : 'today';
}

function render({ scrollTop = false } = {}) {
  const name = route();
  const view = VIEWS[name];
  const changed = current !== name;
  current = name;
  const active = document.activeElement;
  const focusId = active && viewEl.contains(active) ? active.id : null;
  viewEl.innerHTML = view.render(store.data).__html;
  viewEl.dataset.view = name;
  if (changed) {
    viewEl.classList.remove('enter');
    void viewEl.offsetWidth;
    viewEl.classList.add('enter');
  }
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  if (changed || scrollTop) window.scrollTo(0, 0);
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.view === name));
  view.mounted?.(viewEl, store.data);
}

function renderNav() {
  document.getElementById('nav').innerHTML = NAV.map(([key, label, ic]) =>
    `<a href="#/${key}" data-view="${key}">${icon(ic).__html}<span>${label}</span></a>`).join('');
}

function dispatch(kind, ev) {
  const el = ev.target.closest(`[data-${kind}]`);
  if (!el) return;
  const name = el.dataset[kind];
  if (kind === 'act') {
    if (name === 'sheet-close') return closeSheet();
    if (name === 'confirm-yes') { const fn = window.__confirm; window.__confirm = null; closeSheet(); return fn?.(); }
    if (name === 'rest-skip') return stopRest();
    if (name === 'rest-add') return addRest(30);
    if (name === 'go') { location.hash = el.dataset.to; return; }
  }
  const view = VIEWS[current];
  const handler = view.actions?.[name];
  if (handler) {
    if (el.tagName === 'A' || el.type === 'submit') ev.preventDefault();
    handler(el, ev, store.data);
  }
}

// Numeric fields are type="text" + inputmode: type="number" silently empties "7,5", and
// Finnish-locale keypads only offer a comma. Normalise to a dot before any handler reads it.
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (!el.matches?.('input[inputmode="decimal"], input[inputmode="numeric"]') || !el.value.includes(',')) return;
  const pos = el.selectionStart;
  el.value = el.value.replace(/,/g, '.');
  el.setSelectionRange?.(pos, pos);
}, true);
document.addEventListener('click', (ev) => dispatch('act', ev));
document.addEventListener('change', (ev) => dispatch('change', ev));
document.addEventListener('input', (ev) => dispatch('input', ev));
document.addEventListener('submit', (ev) => {
  const form = ev.target.closest('form[data-submit]');
  if (!form) return;
  ev.preventDefault();
  VIEWS[current].actions?.[form.dataset.submit]?.(form, ev, store.data);
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && sheetOpen()) closeSheet(); });

window.addEventListener('hashchange', () => { closeSheet(); render(); });

const syncEl = document.getElementById('sync');
onStatus((s) => {
  syncEl.dataset.state = s;
  syncEl.title = { idle: 'Saved', saving: 'Saving…', offline: 'Offline — saved on this phone, will sync', error: 'Sync error — retrying' }[s];
});

(async function boot() {
  renderNav();
  const ok = await init();
  if (!ok) return;
  document.body.classList.remove('booting');
  ensureWeekPlans();
  subscribe(() => render());
  render();
  startReminders(() => store.data);
  // Re-render on day rollover so "today" never goes stale overnight.
  let day = new Date().getDate();
  setInterval(() => { if (new Date().getDate() !== day) { day = new Date().getDate(); render(); } }, 60e3);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (store.status === 'offline') toast('Offline — your logs are saved on this phone.');
})();

setRender(render);

// The rotation runs itself: a week without a plan gets one. On Friday, next week too (Saturday is shopping day).
// Weeks missing some days (e.g. after re-keying to Saturday starts) get those days filled in.
function ensureWeekPlans() {
  const ws = weekStart(today());
  const weeks = [ws];
  if (weekdayKey(today()) === 'fri') weeks.push(addDays(ws, 7));
  const missing = weeks.filter((w) => WEEK.some((wd) => !store.data.plan?.[w]?.[wd]));
  if (!missing.length) return;
  mutate(missing.map((w) => `plan.${w}`), (d) => {
    for (const w of missing) d.plan[w] = { ...generateWeekPlan(d, w), ...d.plan[w] };
  }, { silent: true });
}
