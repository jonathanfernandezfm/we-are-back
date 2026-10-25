// Pure domain logic: dates, nutrition, training analytics, scoring.

// Weeks run Saturday → Friday: shopping and cooking start on Saturday.
export const WEEK = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
const JS_DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']; // Date#getDay order
export const WEEK_LABEL = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
export const SLOTS = ['breakfast', 'lunch', 'snack', 'dinner'];
export const SLOT_LABEL = { breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner' };
export const SLOT_POOL = { breakfast: 'breakfast', lunch: 'main', snack: 'snack', dinner: 'main' };

// ---------- dates (local calendar days as YYYY-MM-DD) ----------

export function iso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function parseIso(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export const today = () => iso(new Date());
// Day 1 of the program. Days before it never count as missed.
export const startDate = (data) => data.profile?.startDate || (data.createdAt ? iso(new Date(data.createdAt)) : today());
export function addDays(s, n) {
  const d = parseIso(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export function weekdayKey(s) {
  return JS_DAY[parseIso(s).getDay()];
}
export function weekStart(s) {
  return addDays(s, -WEEK.indexOf(weekdayKey(s)));
}
export function weekDates(s) {
  const start = weekStart(s);
  return WEEK.map((_, i) => addDays(start, i));
}
export function daysBetween(a, b) {
  return Math.round((parseIso(b) - parseIso(a)) / 86400e3);
}
export function fmtDay(s, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return parseIso(s).toLocaleDateString('en-GB', opts);
}
export function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}
export function toMinutes(hhmm) {
  const [h, m] = String(hhmm || '0:0').split(':').map(Number);
  return h * 60 + (m || 0);
}
export function fmtMinutes(min) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
export function fmtDuration(min) {
  if (min < 60) return `${Math.round(min)} min`;
  return `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, '0')}`;
}
export const uid = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
export const round = (n, step = 1) => Math.round(n / step) * step;

// ---------- nutrition ----------

export function dishById(data, id) {
  return data.dishes.find((d) => d.id === id) || null;
}

export function plannedDishId(data, date, slot) {
  return data.plan?.[weekStart(date)]?.[weekdayKey(date)]?.[slot] || null;
}

// What is (or will be) eaten in a slot: the logged choice wins over the plan.
export function slotEntry(data, date, slot) {
  const logged = data.food?.[date]?.slots?.[slot];
  // An explicit null means "nothing" was picked; only a missing dishId falls back to the plan.
  const dishId = logged?.dishId !== undefined ? logged.dishId : plannedDishId(data, date, slot);
  const dish = dishId ? dishById(data, dishId) : null;
  const portion = logged?.portion ?? 1;
  const macros = logged?.eaten && logged.snapshot ? logged.snapshot : dish ? pickMacros(dish) : null;
  return { dishId, dish, name: logged?.snapshot?.name || dish?.name || null, eaten: !!logged?.eaten, portion, macros };
}

export function pickMacros(d) {
  return { name: d.name, kcal: +d.kcal || 0, protein: +d.protein || 0, carbs: +d.carbs || 0, fat: +d.fat || 0 };
}

export function scale(m, k) {
  return { kcal: m.kcal * k, protein: m.protein * k, carbs: m.carbs * k, fat: m.fat * k };
}

export function addMacros(a, b) {
  return { kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fat: a.fat + b.fat };
}

const ZERO = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

export function dayTotals(data, date, { includePlanned = false } = {}) {
  let eaten = { ...ZERO };
  let planned = { ...ZERO };
  let meals = 0;
  for (const slot of SLOTS) {
    const e = slotEntry(data, date, slot);
    // An empty slot can be marked eaten (food logged as extras instead): it counts as logged, with no macros.
    if (e.eaten) meals++;
    if (!e.macros) continue;
    const m = scale(e.macros, e.portion);
    planned = addMacros(planned, m);
    if (e.eaten) eaten = addMacros(eaten, m);
  }
  for (const x of data.food?.[date]?.extras || []) {
    const m = { kcal: +x.kcal || 0, protein: +x.protein || 0, carbs: +x.carbs || 0, fat: +x.fat || 0 };
    eaten = addMacros(eaten, m);
    planned = addMacros(planned, m);
  }
  return includePlanned ? { eaten, planned, meals } : { ...eaten, meals };
}

export function macrosFromTargets(kcal, protein, fat) {
  return Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
}

// Mifflin-St Jeor with a deficit sized to body weight.
export function recommendTargets(profile, currentWeight) {
  const w = currentWeight || profile.startWeightKg;
  const sexAdj = profile.sex === 'female' ? -161 : 5;
  const bmr = 10 * w + 6.25 * profile.heightCm - 5 * (profile.age || 30) + sexAdj;
  const tdee = bmr * (profile.activity || 1.55);
  const deficit = Math.min(1000, tdee * 0.25);
  const kcal = round(tdee - deficit, 50);
  const protein = round(1.9 * (profile.goalWeightKg || w * 0.8), 5); // ~1.9 g per kg of goal weight
  const fat = round(Math.max(60, (kcal * 0.27) / 9), 5);
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein, fat, carbs: macrosFromTargets(kcal, protein, fat) };
}

// Weekly rotation for meal prep: few dishes, cooked in batches.
export function generateWeekPlan(data, startIso) {
  const lastUsed = new Map();
  for (const [wk, plan] of Object.entries(data.plan || {})) {
    for (const day of Object.values(plan)) {
      for (const id of Object.values(day || {})) if (id && (!lastUsed.has(id) || lastUsed.get(id) < wk)) lastUsed.set(id, wk);
    }
  }
  const pool = (kind) => data.dishes
    .filter((d) => d.slot === kind || d.slot === 'any')
    .sort((a, b) => (lastUsed.get(a.id) || '').localeCompare(lastUsed.get(b.id) || '') || Math.random() - 0.5);
  const [b1] = pool('breakfast');
  const [s1] = pool('snack');
  // Mains are cooked in batches: prefer dishes that keep and scale (batch size >= 4).
  const mains = pool('main');
  const batch = mains.filter((d) => (Number(d.prepPortions) || 1) >= 4);
  const [m1, m2 = m1] = batch.length >= 2 ? batch : mains;
  const plan = {};
  WEEK.forEach((day, i) => {
    const alt = data.settings.rotation === 'alternate';
    plan[day] = {
      breakfast: b1?.id || null,
      lunch: (alt ? (i % 2 ? m2 : m1) : m1)?.id || null,
      snack: s1?.id || null,
      dinner: (alt ? (i % 2 ? m1 : m2) : m2)?.id || null,
    };
  });
  return plan;
}

// Portions and scaled ingredients for every dish planned in a week.
export function prepList(data, startIso) {
  const counts = new Map();
  for (const date of weekDates(startIso)) {
    for (const slot of SLOTS) {
      const e = slotEntry(data, date, slot);
      if (!e.dish) continue;
      counts.set(e.dish.id, (counts.get(e.dish.id) || 0) + (e.portion || 1));
    }
  }
  return [...counts.entries()]
    .map(([id, portions]) => ({ dish: dishById(data, id), portions }))
    .filter((x) => x.dish)
    .sort((a, b) => b.portions - a.portions);
}

export function productById(data, id) {
  return (data.products || []).find((p) => p.id === id) || null;
}

export function productLink(data, p) {
  if (p?.url) return p.url;
  const tpl = data.shop?.searchUrl || 'https://www.s-kaupat.fi/hakutulokset?queryString={q}';
  return tpl.replace('{q}', encodeURIComponent(p?.search || p?.name || ''));
}

// Cost of what a portion actually uses (pro-rata of the pack price).
export function dishCost(data, dish) {
  let cost = 0;
  for (const i of dish.ingredients || []) {
    const p = productById(data, i.productId);
    if (p && p.packQty) cost += ((Number(i.qty) || 0) / p.packQty) * (Number(p.price) || 0);
  }
  return cost;
}

// Aggregated weekly shopping: total quantity, packs to buy, and estimated spend.
export function shoppingList(data, prep) {
  const map = new Map();
  for (const { dish, portions } of prep) {
    for (const i of dish.ingredients || []) {
      const p = productById(data, i.productId);
      if (!p) continue;
      const cur = map.get(p.id) || { product: p, qty: 0, dishes: new Set() };
      cur.qty += (Number(i.qty) || 0) * portions;
      cur.dishes.add(dish.name);
      map.set(p.id, cur);
    }
  }
  return [...map.values()].map((x) => {
    const packs = x.product.packQty ? Math.max(1, Math.ceil(x.qty / x.product.packQty - 0.02)) : 1;
    return { ...x, dishes: [...x.dishes], packs, cost: packs * (Number(x.product.price) || 0), used: x.product.packQty ? (x.qty / x.product.packQty) * (Number(x.product.price) || 0) : 0 };
  }).sort((a, b) => a.product.name.localeCompare(b.product.name));
}

// ---------- training ----------

export function routineDayFor(data, date) {
  const logged = data.workouts?.[date]?.dayId;
  if (logged) return data.routine.days.find((d) => d.id === logged) || null;
  return data.routine.days.find((d) => d.weekday === weekdayKey(date)) || null;
}

export function parseRepRange(reps) {
  const nums = String(reps).match(/\d+/g)?.map(Number) || [];
  if (!nums.length) return { low: 0, high: 0 };
  return { low: nums[0], high: nums[1] ?? nums[0] };
}

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// All logged sessions of an exercise (matched by id, falling back to name), oldest first.
export function exerciseHistory(data, ex, beforeDate = '9999-12-31') {
  const out = [];
  for (const [date, w] of Object.entries(data.workouts || {})) {
    if (date >= beforeDate) continue;
    const entry = w.entries?.[ex.id] || Object.values(w.entries || {}).find((e) => norm(e.name) === norm(ex.name));
    if (!entry) continue;
    const done = (entry.sets || []).filter((s) => s.done);
    if (!done.length && !entry.done) continue;
    out.push({ date, entry, done });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 12) / 30) : 0);

export function sessionStats(done) {
  let top = 0, best1rm = 0, volume = 0, reps = 0;
  for (const s of done) {
    const w = Number(s.w) || 0, r = Number(s.r) || 0;
    top = Math.max(top, w);
    best1rm = Math.max(best1rm, e1rm(w, r));
    volume += w * r;
    reps += r;
  }
  return { top, best1rm, volume, reps };
}

/**
 * Double progression: hit the top of the rep range on every set → add weight.
 * Missed the bottom of the range two sessions in a row → back off 10%.
 * `startFrom` resets the baseline: sessions before it are ignored, so `startWeight` applies again.
 */
export function suggestion(data, ex, date) {
  const all = exerciseHistory(data, ex, date);
  const { low, high } = parseRepRange(ex.reps);
  if (ex.kind === 'cardio') {
    const last = all.at(-1);
    return { weight: 0, reps: low, note: last ? `Last: ${last.entry.min || ex.durationMin} min` : 'First time — find a pace you can hold.' };
  }
  const hist = ex.startFrom ? all.filter((h) => h.date >= ex.startFrom) : all;
  if (!hist.length && all.length) return { weight: ex.startWeight || 0, reps: low || 0, note: 'New working weight: leave 2–3 reps in the tank.', kind: 'new' };
  if (!hist.length) return { weight: ex.startWeight || 0, reps: low || 0, note: 'First session: pick a weight that leaves 2 reps in the tank.', kind: 'new' };
  const last = hist.at(-1);
  const lastWeight = Math.max(...last.done.map((s) => Number(s.w) || 0), 0);
  const allTop = last.done.length >= ex.sets && last.done.every((s) => (Number(s.r) || 0) >= high);
  const missed = (h) => h && h.done.length > 0 && h.done.filter((s) => (Number(s.r) || 0) < low).length >= Math.ceil(ex.sets / 2);
  const inc = Number(ex.increment) || 0;
  if (allTop && inc > 0) return { weight: round(lastWeight + inc, 0.25), reps: low, note: `Hit ${high}+ on every set last time → +${inc} kg`, kind: 'up' };
  if (missed(last) && missed(hist.at(-2))) return { weight: round(lastWeight * 0.9, 0.5), reps: low, note: 'Two tough sessions → deload 10% and rebuild', kind: 'down' };
  return { weight: lastWeight, reps: low, note: `Same weight, beat last time's reps (${last.done.map((s) => s.r).join('/')})`, kind: 'hold' };
}

export function estimateDayMinutes(day) {
  let total = 0;
  for (const ex of day.exercises) {
    if (ex.kind === 'cardio') total += Number(ex.durationMin) || 0;
    else total += (Number(ex.sets) || 0) * (0.75 + (Number(ex.restSec) || 0) / 60) + 1.5; // work + rest + setup/walk
  }
  return Math.round(total);
}

export function workoutProgress(data, date) {
  const day = routineDayFor(data, date);
  const w = data.workouts?.[date];
  if (!day) return { total: 0, done: 0, pct: 0 };
  let total = 0, done = 0;
  for (const ex of day.exercises) {
    const entry = w?.entries?.[ex.id];
    if (ex.kind === 'cardio') { total++; if (entry?.done) done++; continue; }
    total += ex.sets;
    done += (entry?.sets || []).filter((s) => s.done).length;
  }
  return { total, done, pct: total ? done / total : 0 };
}

// ---------- body ----------

export function weightSeries(data) {
  return Object.entries(data.body || {})
    .filter(([, v]) => Number(v.weight) > 0)
    .map(([date, v]) => ({ date, weight: Number(v.weight) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Trend weight: average of the last 7 calendar days of entries ending at `date`.
export function trendWeight(series, date) {
  const from = addDays(date, -6);
  const win = series.filter((p) => p.date >= from && p.date <= date);
  if (!win.length) return null;
  return win.reduce((s, p) => s + p.weight, 0) / win.length;
}

export function latestWeight(data) {
  return weightSeries(data).at(-1)?.weight ?? data.profile.startWeightKg;
}

export const bmi = (kg, cm) => kg / (cm / 100) ** 2;

// ---------- daily score: the non-negotiables ----------

// Creatine joined the checklist on this day; earlier days keep their original score.
const CREATINE_START = '2026-10-22';

export function dayChecklist(data, date) {
  const s = data.settings;
  const h = data.habits?.[date] || {};
  const day = routineDayFor(data, date);
  const w = data.workouts?.[date];
  const totals = dayTotals(data, date);
  const items = [];
  items.push({ id: 'weigh', label: 'Weigh in', done: Number(data.body?.[date]?.weight) > 0, auto: true });
  if (day) {
    items.push({ id: 'train', label: `Train — ${day.name}`, done: !!w?.finishedAt || workoutProgress(data, date).pct >= 0.8, auto: true });
  } else {
    items.push({ id: 'move', label: `Active rest — ${s.steps.toLocaleString()} steps`, done: (Number(h.steps) || 0) >= s.steps, auto: true });
  }
  items.push({ id: 'meals', label: 'All 4 meals logged', done: totals.meals >= 4, auto: true });
  items.push({ id: 'protein', label: `Protein ≥ ${s.protein} g`, done: totals.protein >= s.protein * 0.95, auto: true });
  items.push({ id: 'kcal', label: `Calories ≤ ${s.kcal}`, done: totals.meals >= 3 && totals.kcal <= s.kcal * 1.05, auto: true });
  items.push({ id: 'water', label: `Water ${s.waterL} L`, done: (Number(h.water) || 0) >= s.waterL, auto: true });
  if (day) items.push({ id: 'steps', label: `${s.steps.toLocaleString()} steps`, done: (Number(h.steps) || 0) >= s.steps, auto: true });
  items.push({ id: 'sleep', label: `Slept ${s.sleepH} h`, done: (Number(h.sleep) || 0) >= s.sleepH - 0.25, auto: true });
  items.push({ id: 'clean', label: 'No alcohol, no junk', done: !!h.clean, auto: false });
  if (date >= CREATINE_START) items.push({ id: 'creatine', label: 'Creatine 5 g', done: !!h.creatine, auto: false });
  return items;
}

export function dayScore(data, date) {
  const items = dayChecklist(data, date);
  return items.length ? items.filter((i) => i.done).length / items.length : 0;
}

export const WIN_THRESHOLD = 0.75;

export function streak(data) {
  const start = startDate(data);
  let d = today();
  // Today still counts as "in progress": the streak only breaks once a full day is lost.
  if (dayScore(data, d) < WIN_THRESHOLD) d = addDays(d, -1);
  let n = 0;
  while (d >= start && dayScore(data, d) >= WIN_THRESHOLD) { n++; d = addDays(d, -1); }
  return n;
}

export function bestStreak(data) {
  const start = startDate(data);
  let best = 0, cur = 0;
  for (let d = start; d <= today(); d = addDays(d, 1)) {
    if (dayScore(data, d) >= WIN_THRESHOLD) { cur++; best = Math.max(best, cur); } else cur = 0;
  }
  return best;
}

// ---------- weekly review: data → one or two concrete adjustments ----------

export function weekSummary(data, startIso) {
  const dates = weekDates(startIso).filter((d) => d <= today());
  const series = weightSeries(data);
  const planned = data.routine.days.length;
  const trained = dates.filter((d) => data.workouts?.[d]?.finishedAt).length;
  const foodDays = dates.filter((d) => dayTotals(data, d).meals >= 3);
  const avg = (arr, f) => (arr.length ? arr.reduce((s, x) => s + f(x), 0) / arr.length : 0);
  const kcal = avg(foodDays, (d) => dayTotals(data, d).kcal);
  const protein = avg(foodDays, (d) => dayTotals(data, d).protein);
  const end = dates.at(-1) || startIso;
  const trendNow = trendWeight(series, end);
  const trendPrev = trendWeight(series, addDays(end, -7));
  const score = avg(dates, (d) => dayScore(data, d));
  const sessionsMin = dates
    .map((d) => data.workouts?.[d])
    .filter((w) => w?.startedAt && w?.finishedAt)
    .map((w) => (new Date(w.finishedAt) - new Date(w.startedAt)) / 60e3);
  return { dates, planned, trained, foodDays: foodDays.length, kcal, protein, trendNow, trendPrev, score, avgSessionMin: avg(sessionsMin, (x) => x) };
}

export function weeklyAdvice(data, sum) {
  const out = [];
  const s = data.settings;
  if (sum.trendNow && sum.trendPrev) {
    const delta = sum.trendNow - sum.trendPrev;
    const pct = (-delta / sum.trendPrev) * 100;
    if (pct > 1.2) out.push({ tone: 'warn', text: `Losing ${pct.toFixed(1)}%/week — too fast, muscle is at risk. Add ~150 kcal (carbs around training).` });
    else if (pct >= 0.4) out.push({ tone: 'good', text: `Losing ${pct.toFixed(1)}%/week (${(-delta).toFixed(1)} kg). That's the sweet spot. Change nothing.` });
    else if (sum.foodDays >= 5) out.push({ tone: 'warn', text: `Trend moved ${delta >= 0 ? '+' : ''}${delta.toFixed(1)} kg with consistent logging. Drop ~150 kcal or add 2,000 daily steps.` });
    else out.push({ tone: 'info', text: `Only ${sum.foodDays} fully logged food days. Fix logging before touching calories — the data isn't good enough yet.` });
  } else {
    out.push({ tone: 'info', text: 'Weigh in daily for 2 weeks to unlock trend-based advice.' });
  }
  if (sum.trained < sum.planned && sum.dates.length === 7) out.push({ tone: 'warn', text: `${sum.trained}/${sum.planned} sessions. Which day failed and why? Move that session's time, don't drop it.` });
  if (sum.protein && sum.protein < s.protein * 0.9) out.push({ tone: 'warn', text: `Protein averaged ${Math.round(sum.protein)} g vs ${s.protein} g. Swap a snack for skyr or a shake.` });
  if (sum.avgSessionMin > (data.routine.sessionBudgetMin || 75) + 10) out.push({ tone: 'warn', text: `Sessions average ${Math.round(sum.avgSessionMin)} min — over budget. Tighten rest times or drop one accessory.` });
  if (sum.score >= 0.85) out.push({ tone: 'good', text: `Daily score ${Math.round(sum.score * 100)}%. This is what winning looks like.` });
  return out;
}
