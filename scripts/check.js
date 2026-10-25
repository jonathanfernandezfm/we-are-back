// Smoke test: syntax-check all JS, then render every view against simulated data in Node.
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, '..');
const files = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (p.endsWith('.js')) files.push(p);
  }
})(path.join(root, 'public'));
files.push(path.join(root, 'server.js'));
for (const f of files) execFileSync(process.execPath, ['--check', f]);
console.log(`syntax ok: ${files.length} files`);

// Minimal browser globals so module-level code and render() run in Node.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = globalThis;
globalThis.location = { hash: '', origin: 'http://localhost', href: '' };

(async () => {
  const js = (p) => import(pathToFileURL(path.join(root, 'public', 'js', p)).href);
  const { seed } = await js('defaults.js');
  const lib = await js('lib.js');
  const store = await js('store.js');

  // Simulate 3 weeks of mostly-compliant use.
  const data = seed();
  const start = lib.addDays(lib.today(), -20);
  data.createdAt = lib.parseIso(start).toISOString();
  data.profile.startDate = start;
  for (let i = 0; i <= 20; i++) {
    const d = lib.addDays(start, i);
    const ws = lib.weekStart(d);
    data.plan[ws] ||= lib.generateWeekPlan(data, ws);
    data.body[d] = { weight: 130 - i * 0.12 + (i % 3) * 0.3, fatPct: 34 - i * 0.05, muscleKg: 80 + (i % 2) * 0.2 };
    data.habits[d] = { water: 3.5, steps: 9000, sleep: 7.5, clean: i % 4 !== 0 };
    data.food[d] = { slots: {}, extras: [] };
    for (const slot of lib.SLOTS) {
      const e = lib.slotEntry(data, d, slot);
      if (e.dish && i % 6 !== 5) data.food[d].slots[slot] = { dishId: e.dishId, eaten: true, portion: 1, snapshot: lib.pickMacros(e.dish) };
    }
    const day = lib.routineDayFor(data, d);
    if (day && i % 7 !== 3) {
      const w = { dayId: day.id, entries: {}, startedAt: new Date().toISOString(), finishedAt: new Date(Date.now() + 70 * 60e3).toISOString() };
      for (const ex of day.exercises) {
        const sug = lib.suggestion(data, ex, d);
        const { high } = lib.parseRepRange(ex.reps);
        w.entries[ex.id] = ex.kind === 'cardio'
          ? { name: ex.name, min: ex.durationMin, done: true }
          : { name: ex.name, sets: Array.from({ length: ex.sets }, () => ({ w: sug.weight, r: high, done: true })) };
      }
      data.workouts[d] = w;
    }
  }

  const assert = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; } };

  // Progressive overload must have moved the leg press up.
  const legPress = data.routine.days[1].exercises.find((e) => e.id === 'leg-press');
  const hist = lib.exerciseHistory(data, legPress);
  assert(hist.length >= 2, 'leg press history recorded');
  assert(lib.sessionStats(hist.at(-1).done).top > legPress.startWeight, 'leg press weight progressed');

  const prep = lib.prepList(data, lib.weekStart(lib.today()));
  const shop = lib.shoppingList(data, prep);
  assert(prep.length >= 3 && prep.length <= 5, `prep list has ${prep.length} dishes`);
  assert(shop.every((x) => x.packs >= 1 && x.cost > 0), 'shopping list packs/costs');
  const total = shop.filter((x) => !x.product.pantry).reduce((s, x) => s + x.cost, 0);
  console.log(`week prep: ${prep.map((p) => `${p.portions}× ${p.dish.name}`).join(', ')}`);
  console.log(`shopping: ${shop.length} products, est ${total.toFixed(2)} € weekly (excl. pantry)`);
  console.log(`sample link: ${lib.productLink(data, shop[0].product)}`);
  console.log(`streak ${lib.streak(data)}, best ${lib.bestStreak(data)}, today score ${Math.round(lib.dayScore(data, lib.today()) * 100)}%`);
  const sum = lib.weekSummary(data, lib.weekStart(lib.addDays(lib.today(), -7)));
  console.log('advice:', lib.weeklyAdvice(data, sum).map((a) => a.text).join(' | '));
  console.log('targets:', JSON.stringify(lib.recommendTargets(data.profile, lib.latestWeight(data))));
  for (const day of data.routine.days) {
    const est = lib.estimateDayMinutes(day);
    assert(est <= data.routine.sessionBudgetMin + 5, `${day.name} est ${est} min within budget`);
    console.log(`${day.name}: ~${est} min`);
  }
  for (const ex of data.routine.days[0].exercises) assert(data.products, 'products exist');
  for (const dish of data.dishes) {
    for (const i of dish.ingredients) assert(lib.productById(data, i.productId), `${dish.name}: product ${i.productId} exists`);
  }

  // v1 → v2 migration: old installs get the new schedule, rahka instead of skyr, linked products.
  const old = seed();
  old.version = 1;
  delete old.profile.startDate;
  old.products.push({ id: 'skyr', name: 'Skyr', search: 'skyr', packQty: 400, unit: 'g', price: 1.99 });
  old.dishes.push({ id: 'skyr-almonds', name: 'Skyr + almonds', slot: 'snack', kcal: 260, protein: 31, carbs: 12, fat: 10, ingredients: [{ productId: 'skyr', qty: 250 }] });
  old.plan['2026-10-19'] = { mon: { snack: 'skyr-almonds' } };
  old.schedule = [{ id: 'training', label: 'Training', time: '18:00', durationMin: 75, days: ['mon'] }];
  store.migrate(old);
  assert(old.version === 6, 'migrated to v6');
  assert(!old.products.some((p) => p.id === 'skyr') && !old.dishes.some((d) => d.id === 'skyr-almonds'), 'skyr removed');
  assert(old.plan['2026-10-17'].mon.snack === 'rahka-snack', 'plan skyr → rahka');
  assert(old.schedule.find((i) => i.id === 'training').time === '07:00', 'morning training');
  assert(old.profile.startDate === '2026-10-20', 'start date set');
  const linked = old.products.filter((p) => p.url).length;
  console.log(`migration ok · ${linked}/${old.products.length} products with exact S-kaupat links`);

  // v2 → v3 migration: re-picked catalog replaces stale links, custom products survive.
  const v2 = seed();
  v2.version = 2;
  v2.products.find((p) => p.id === 'eggs').url = 'https://www.s-kaupat.fi/tuote/kananmunat-s-10-kpl/6417183043535';
  v2.products.push({ id: 'custom', name: 'My own product', search: 'x', packQty: 1, unit: 'pcs', price: 1 });
  store.migrate(v2);
  assert(v2.version === 6, 'migrated v2 → v6');
  assert(v2.products.find((p) => p.id === 'eggs').url.endsWith('/6414893094918'), 'stale egg link replaced');
  assert(v2.products.some((p) => p.id === 'custom'), 'custom product kept');

  // v3 → v4 migration: assisted pull-up dropped from the pulldown, logged weights kept.
  const v3 = seed();
  v3.version = 3;
  const pd = v3.routine.days.flatMap((d) => d.exercises).find((e) => e.id === 'neutral-pulldown');
  Object.assign(pd, { name: 'Neutral-grip pulldown / assisted pull-up', startWeight: 52 });
  store.migrate(v3);
  assert(pd.name === 'Neutral-grip pulldown' && !/assist/i.test(pd.cue), 'pulldown renamed');
  assert(pd.startWeight === 35 && pd.startFrom === '2026-10-25', 'pulldown working weight reset by v6');

  // Weeks run Saturday → Friday.
  assert(lib.weekStart('2026-10-24') === '2026-10-24' && lib.weekStart('2026-10-30') === '2026-10-24', 'week starts Saturday, ends Friday');
  assert(lib.weekdayKey('2026-10-25') === 'sun' && lib.weekDates('2026-10-27')[0] === '2026-10-24', 'weekday keys and dates');

  // v4 → v5 migration: Monday-keyed plans are re-keyed day by day to Saturday weeks.
  const v4 = seed();
  v4.version = 4;
  v4.plan = { '2026-10-19': { mon: { lunch: 'a' }, sat: { lunch: 'b' }, sun: { lunch: 'c' } }, '2026-10-26': { mon: { lunch: 'd' }, fri: { lunch: 'e' } } };
  store.migrate(v4);
  assert(v4.version === 6, 'migrated v4 → v6');
  assert(v4.plan['2026-10-17'].mon.lunch === 'a', 'Mon 19 → week of Sat 17');
  assert(v4.plan['2026-10-24'].sat.lunch === 'b' && v4.plan['2026-10-24'].sun.lunch === 'c' && v4.plan['2026-10-24'].mon.lunch === 'd', 'Sat 24–Mon 26 → week of Sat 24');
  assert(v4.plan['2026-10-24'].fri.lunch === 'e', 'Fri 30 → week of Sat 24');

  // v5 → v6 migration: working weights reset, row and split squat swapped, pre-reset sessions stop driving suggestions.
  const v5 = seed();
  v5.version = 5;
  const v5ex = (id) => v5.routine.days.flatMap((d) => d.exercises).find((e) => e.id === id);
  Object.assign(v5ex('leg-curl'), { startWeight: 35 });
  v5.routine.days.find((d) => d.id === 'upper-b').exercises.find((e) => e.id === 'neutral-cable-row').id = 'chest-supported-row';
  v5.workouts['2026-10-20'] = { dayId: 'lower-a', entries: { 'leg-curl': { name: 'Lying/seated leg curl', sets: [{ w: 45, r: 12, done: true }, { w: 55, r: 10, done: true }, { w: 50, r: 10, done: true }] } } };
  store.migrate(v5);
  assert(v5.version === 6, 'migrated v5 → v6');
  const upperB = v5.routine.days.find((d) => d.id === 'upper-b').exercises.map((e) => e.id);
  assert(upperB.includes('neutral-cable-row') && !upperB.includes('chest-supported-row'), 'row swapped in place');
  const legCurl = v5ex('leg-curl');
  assert(legCurl.startWeight === 45 && legCurl.startFrom === '2026-10-25', 'leg curl working weight set');
  const before = lib.suggestion(v5, legCurl, '2026-10-27');
  assert(before.weight === 45 && before.kind === 'new', `pre-reset pyramid ignored (${before.weight})`);
  v5.workouts['2026-10-27'] = { dayId: 'lower-a', entries: { 'leg-curl': { name: 'Lying/seated leg curl', sets: [12, 12, 12].map((r) => ({ w: 45, r, done: true })) } } };
  const after = lib.suggestion(v5, legCurl, '2026-11-03');
  assert(after.weight === 47.5 && after.kind === 'up', `progression resumes from the working weight (${after.weight})`);

  // A slot set to "nothing" stays empty (no fallback to the plan) and still counts as logged once marked eaten.
  const nd = seed();
  nd.plan['2026-10-24'] = lib.generateWeekPlan(nd, '2026-10-24');
  nd.food['2026-10-27'] = { slots: { lunch: { dishId: null, eaten: true, portion: 1 } }, extras: [{ id: 'x', name: 'Pizza', kcal: 900, protein: 40, carbs: 90, fat: 40 }] };
  const ne = lib.slotEntry(nd, '2026-10-27', 'lunch');
  assert(ne.dish === null && ne.eaten, 'nothing slot stays empty and eaten');
  const nt = lib.dayTotals(nd, '2026-10-27');
  assert(nt.meals === 1 && nt.kcal === 900, `empty eaten slot counts as a meal (${nt.meals}, ${nt.kcal} kcal)`);
  const gym = old.schedule.filter((i) => i.kind === 'gym' && i.days.includes('tue'));
  const span = Math.max(...gym.map((i) => lib.toMinutes(i.time) + i.durationMin)) - Math.min(...gym.map((i) => lib.toMinutes(i.time)));
  assert(span <= 120, `gym block ${span} min ≤ 120`);
  console.log(`gym block: ${span} min door to door`);
  for (const dish of old.dishes) for (const i of dish.ingredients) assert(lib.productById(old, i.productId), `${dish.name}: ${i.productId} exists`);

  // Render every view through the store with the simulated data.
  store.migrate(data);
  Object.defineProperty(store.store, 'data', { get: () => data });
  for (const name of ['today', 'train', 'fuel', 'progress', 'plan', 'settings']) {
    const view = (await js(`views/${name}.js`)).default;
    const out = view.render(data).__html;
    assert(out.length > 500 && !out.includes('undefined') && !out.includes('NaN'), `${name} render clean`);
    if (out.includes('undefined') || out.includes('NaN')) {
      const i = out.search(/undefined|NaN/);
      console.error(`  …${out.slice(Math.max(0, i - 160), i + 40)}…`);
    }
    console.log(`render ${name}: ${out.length} chars`);
  }
  console.log(process.exitCode ? 'CHECK FAILED' : 'ALL CHECKS PASSED');
})().catch((e) => { console.error(e); process.exit(1); });
