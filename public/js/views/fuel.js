import { mutate } from '../store.js';
import { refresh } from '../bus.js';
import { html, icon, num, ring, bar, toast, openSheet, closeSheet, confirmSheet, formData } from '../ui.js';
import {
  today, addDays, weekStart, weekDates, weekdayKey, fmtDay, WEEK, WEEK_LABEL, SLOTS, SLOT_LABEL, SLOT_POOL, uid,
  slotEntry, dayTotals, scale, pickMacros, dishById, generateWeekPlan, prepList, shoppingList,
  productById, productLink, dishCost, plannedDishId,
} from '../lib.js';

const ui = { tab: 'day', date: null, week: null };
const selDate = () => ui.date || today();
// On weekends the planning/shopping focus is next week (Sunday = prep day).
const selWeek = () => ui.week || (['sat', 'sun'].includes(weekdayKey(today())) && ui.tab !== 'day' ? addDays(weekStart(today()), 7) : weekStart(today()));
const eur = (n) => `${num(n, 2)} €`;
const POOL_LABEL = { breakfast: 'Breakfast', main: 'Lunch / dinner (prep)', snack: 'Snack', any: 'Any slot' };

function macroLine(m) {
  return html`<span class="macros mono"><b>${num(m.kcal)}</b> kcal · P${num(m.protein)} · C${num(m.carbs)} · F${num(m.fat)}</span>`;
}

// ---------- DAY ----------

function dayTab(data) {
  const date = selDate();
  const st = data.settings;
  const t = dayTotals(data, date, { includePlanned: true });
  const left = st.kcal - t.eaten.kcal;
  const extras = data.food?.[date]?.extras || [];
  return html`
    <div class="week-strip">${weekDates(date).map((d) => {
      const tt = dayTotals(data, d);
      const st2 = tt.meals >= 4 ? (tt.kcal <= st.kcal * 1.05 ? 'done' : 'over') : tt.meals ? 'partial' : d < today() ? 'missed' : 'planned';
      return html`<button class="wd ${st2} ${d === date ? 'sel' : ''} ${d === today() ? 'is-today' : ''}" data-act="pick-date" data-date="${d}">
        <small>${WEEK_LABEL[weekdayKey(d)]}</small><b>${fmtDay(d, { day: 'numeric' })}</b><i>${tt.kcal ? num(tt.kcal) : '·'}</i></button>`;
    })}</div>

    <section class="card totals">
      <div class="row between">
        ${ring(t.eaten.kcal / st.kcal, num(t.eaten.kcal), `of ${num(st.kcal)}`, 'kcal')}
        <div class="grow macro-stack">
          <p class="eyebrow">${left >= 0 ? `${num(left)} kcal left` : `${num(-left)} kcal over`}</p>
          <div class="mrow"><span>Protein</span><b class="mono">${num(t.eaten.protein)}/${st.protein}g</b></div>${bar(t.eaten.protein, st.protein, 'p')}
          <div class="mrow"><span>Carbs</span><b class="mono">${num(t.eaten.carbs)}/${st.carbs}g</b></div>${bar(t.eaten.carbs, st.carbs, 'c')}
          <div class="mrow"><span>Fat</span><b class="mono">${num(t.eaten.fat)}/${st.fat}g</b></div>${bar(t.eaten.fat, st.fat, 'f')}
        </div>
      </div>
      <p class="muted tiny mt-s">If you eat everything planned: ${num(t.planned.kcal)} kcal · ${num(t.planned.protein)} g protein.</p>
    </section>

    ${SLOTS.map((slot) => {
      const e = slotEntry(data, date, slot);
      const m = e.macros ? scale(e.macros, e.portion) : null;
      return html`
      <section class="card meal ${e.eaten ? 'eaten' : ''}">
        <div class="row between">
          <p class="eyebrow">${SLOT_LABEL[slot]}</p>
          <button class="chip" data-act="swap" data-slot="${slot}">${icon('swap')} Swap</button>
        </div>
        ${e.dish ? html`<button class="meal-title" data-act="portion-sheet" data-slot="${slot}"><h3>${e.name}</h3><small class="muted">${icon('chev')} Portion</small></button>`
          : html`<h3>${e.name || 'Nothing planned'}</h3>`}
        ${m ? macroLine(m) : html`<p class="muted small">Pick a dish from your pool.</p>`}
        ${e.dish ? html`
          <div class="row between mt-s">
            <div class="stepper">
              <button data-act="portion" data-slot="${slot}" data-d="-0.25" aria-label="Less">${icon('minus')}</button>
              <span class="mono">${num(e.portion, 2)}×</span>
              <button data-act="portion" data-slot="${slot}" data-d="0.25" aria-label="More">${icon('plus')}</button>
            </div>
            <button class="btn ${e.eaten ? 'done' : 'primary'}" data-act="eat" data-slot="${slot}">${icon('check')} ${e.eaten ? 'Eaten' : 'Mark eaten'}</button>
          </div>` : ''}
      </section>`;
    })}

    <section class="card">
      <p class="eyebrow">Off-plan / extras</p>
      <p class="muted small">Log it anyway. Hidden calories are the ones that stall you.</p>
      ${extras.length ? html`<ul class="extras">${extras.map((x) => html`
        <li><span class="grow">${x.name}</span><span class="mono small">${num(x.kcal)} kcal · P${num(x.protein)}</span>
        <button class="icon-btn sm" data-act="extra-del" data-id="${x.id}" aria-label="Remove">${icon('close')}</button></li>`)}</ul>` : ''}
      <form class="form extra-form" data-submit="extra-add">
        <input name="name" placeholder="What? (coffee w/ milk, beer…)" required>
        <div class="grid-4">
          <input name="kcal" type="number" inputmode="numeric" placeholder="kcal" required>
          <input name="protein" type="number" inputmode="numeric" placeholder="P">
          <input name="carbs" type="number" inputmode="numeric" placeholder="C">
          <input name="fat" type="number" inputmode="numeric" placeholder="F">
        </div>
        <button class="btn ghost block" type="submit">${icon('plus')} Add extra</button>
      </form>
    </section>`;
}

// Weighable units round to whole numbers; counted ones (eggs, slices, lemon) keep quarters.
const qtyLabel = (qty, unit) => `${qty.toLocaleString(undefined, { maximumFractionDigits: ['g', 'ml'].includes(unit) ? 0 : 2 })} ${unit}`;

function portionSheet(data, e) {
  const rows = (e.dish.ingredients || []).map((i) => ({ p: productById(data, i.productId), qty: (Number(i.qty) || 0) * e.portion })).filter((x) => x.p);
  return html`
    <p class="muted small">${num(e.portion, 2)}× portion · ${macroLine(scale(pickMacros(e.dish), e.portion))}</p>
    ${rows.length ? html`<ul class="portion-list">${rows.map(({ p, qty }) => html`
      <li><span class="grow">${p.name}</span><b class="mono">${qtyLabel(qty, p.unit)}</b></li>`)}</ul>`
      : html`<p class="muted">No ingredients on this dish yet — add them under Dishes.</p>`}
    ${e.dish.method ? html`<p class="eyebrow mt">Method</p><p class="small">${e.dish.method}</p>` : ''}
    <p class="muted tiny mt-s">Raw / dry weights. Change the portion with the − / + stepper on the card.</p>`;
}

// ---------- WEEK ----------

function weekNav() {
  const ws = selWeek();
  return html`
    <div class="week-nav">
      <button class="icon-btn" data-act="week-shift" data-d="-7" aria-label="Previous week">${icon('chev', 'flip')}</button>
      <div class="center"><p class="eyebrow">${ws === weekStart(today()) ? 'This week' : ws > weekStart(today()) ? 'Upcoming' : 'Past week'}</p>
        <b>${fmtDay(ws, { day: 'numeric', month: 'short' })} – ${fmtDay(addDays(ws, 6), { day: 'numeric', month: 'short' })}</b></div>
      <button class="icon-btn" data-act="week-shift" data-d="7" aria-label="Next week">${icon('chev')}</button>
    </div>`;
}

function weekTab(data) {
  const ws = selWeek();
  const dates = weekDates(ws);
  const mains = new Set();
  let kcal = 0, protein = 0;
  for (const d of dates) {
    for (const s of SLOTS) {
      const id = plannedDishId(data, d, s);
      const dish = id && dishById(data, id);
      if (!dish) continue;
      if (dish.slot === 'main') mains.add(dish.id);
      kcal += dish.kcal; protein += dish.protein;
    }
  }
  const hasPlan = !!data.plan?.[ws];
  return html`
    ${weekNav()}
    <section class="card">
      <div class="row between">
        <div><p class="eyebrow">Plan avg / day</p><h3>${num(kcal / 7)} kcal · ${num(protein / 7)} g P</h3></div>
        <span class="pill ${mains.size >= 2 && mains.size <= 3 ? 'good' : ''}">${mains.size} prep dish${mains.size === 1 ? '' : 'es'}</span>
      </div>
      <div class="row gap-s wrap mt-s">
        <button class="btn primary" data-act="auto-plan">${icon('bolt')} ${hasPlan ? 'Re-rotate' : 'Auto-rotate week'}</button>
        <button class="btn ghost" data-act="copy-week">${icon('copy')} Copy last week</button>
      </div>
      <p class="muted tiny mt-s">Rotation picks the dishes you used least recently — 2 prep mains alternating, 1 breakfast, 1 snack. Tap any cell to change it.</p>
    </section>
    <div class="plan-grid">
      <div class="pg-head"></div>${SLOTS.map((s) => html`<div class="pg-head">${{ breakfast: 'Bkfst', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner' }[s]}</div>`)}
      ${dates.map((d) => html`
        <div class="pg-day ${d === today() ? 'is-today' : ''}"><b>${WEEK_LABEL[weekdayKey(d)]}</b><small>${fmtDay(d, { day: 'numeric' })}</small></div>
        ${SLOTS.map((s) => {
          const dish = dishById(data, plannedDishId(data, d, s));
          return html`<button class="pg-cell ${dish ? `c-${hashColor(dish.id)}` : 'empty'}" data-act="plan-cell" data-date="${d}" data-slot="${s}">${dish ? dish.name : '+'}</button>`;
        })}`)}
    </div>`;
}

function hashColor(id) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 6;
  return h;
}

// ---------- SHOP ----------

function shopTab(data) {
  const ws = selWeek();
  const prep = prepList(data, ws);
  const list = shoppingList(data, prep);
  const checked = data.shopping?.[ws] || {};
  const weekly = list.filter((x) => !x.product.pantry);
  const pantry = list.filter((x) => x.product.pantry);
  const total = weekly.reduce((s, x) => s + x.cost, 0);
  const used = list.reduce((s, x) => s + x.used, 0);
  const remaining = weekly.filter((x) => !checked[x.product.id]).reduce((s, x) => s + x.cost, 0);
  const row = (x) => html`
          <li class="${checked[x.product.id] ? 'got' : ''}">
            <button class="box" data-act="shop-check" data-id="${x.product.id}" aria-label="Got it">${checked[x.product.id] ? icon('check') : ''}</button>
            <div class="grow">
              <b>${x.product.name}</b>
              <small class="muted">${num(x.qty, x.product.unit === 'pcs' ? 1 : 0)} ${x.product.unit} needed · ${x.packs} × ${num(x.product.packQty)} ${x.product.unit}</small>
            </div>
            <button class="price mono" data-act="product-edit" data-id="${x.product.id}">${eur(x.cost)}</button>
            <a class="icon-btn sm link" href="${productLink(data, x.product)}" target="_blank" rel="noopener" aria-label="Open ${x.product.name} in S-kaupat">${icon('chev')}</a>
          </li>`;
  const portions = prep.reduce((s, x) => s + x.portions, 0);
  const shop = data.shop || {};
  return html`
    ${weekNav()}
    ${!prep.length ? html`<section class="card"><p class="muted">No plan for this week yet.</p><button class="btn primary mt-s" data-act="auto-plan">${icon('bolt')} Auto-rotate week</button></section>` : html`
    <section class="card">
      <p class="eyebrow">Prep session</p>
      <ul class="prep">
        ${prep.map(({ dish, portions: p }) => html`
          <li>
            <span class="prep-n mono">${num(p, Number.isInteger(p) ? 0 : 1)}<small>×</small></span>
            <div class="grow"><b>${dish.name}</b><small class="muted">${dish.method || ''}</small></div>
          </li>`)}
      </ul>
      <p class="muted tiny">Cook mains for Mon–Thu on Sunday; Wednesday night top-up for Fri–Sun keeps fish and chicken fresh.</p>
    </section>

    <section class="card shop-total">
      <div class="row between">
        <div>
          <p class="eyebrow">${shop.name || 'Store'} · estimate</p>
          <h3 class="display-sm">${eur(total)}</h3>
          <p class="muted small">${eur(remaining)} left to buy · food actually eaten ≈ ${eur(used)} (${eur(portions ? used / portions : 0)}/meal)</p>
        </div>
      </div>
      <div class="row gap-s wrap mt-s">
        ${shop.storeUrl ? html`<a class="btn ghost" href="${shop.storeUrl}" target="_blank" rel="noopener">${icon('chev')} Open S-kaupat store</a>` : ''}
        <button class="btn ghost" data-act="copy-list">${icon('copy')} Copy list</button>
      </div>
      <p class="muted tiny mt-s">Prices are estimates — tap a product's € to update it with what you actually paid. The estimate gets better every week.</p>
    </section>

    <section class="card">
      <p class="eyebrow">Shopping list · ${weekly.length} products</p>
      <ul class="shop">${weekly.map(row)}</ul>
    </section>
    ${pantry.length ? html`
    <section class="card">
      <p class="eyebrow">Pantry · check you have enough</p>
      <p class="muted tiny">Lasts several weeks, so it's not in the weekly total. Buy only when running low.</p>
      <ul class="shop">${pantry.map(row)}</ul>
    </section>` : ''}`}`;
}

// ---------- DISHES & PRODUCTS ----------

function dishesTab(data) {
  const groups = ['breakfast', 'main', 'snack', 'any'];
  return html`
    ${groups.map((g) => {
      const list = data.dishes.filter((d) => d.slot === g);
      if (!list.length && g === 'any') return '';
      return html`
        <section class="card">
          <p class="eyebrow">${POOL_LABEL[g]}</p>
          <ul class="dish-list">
            ${list.map((d) => html`
              <li><button class="row between full" data-act="dish-edit" data-id="${d.id}">
                <div class="left"><b>${d.name}</b>${macroLine(d)}<small class="muted">${eur(dishCost(data, d))} / portion · ${(d.ingredients || []).length} products</small></div>
                ${icon('chev', 'muted')}</button></li>`)}
          </ul>
        </section>`;
    })}
    <button class="btn primary block" data-act="dish-edit">${icon('plus')} New dish</button>

    <section class="card mt">
      <div class="row between">
        <p class="eyebrow">Product catalog · S-kaupat</p>
        <button class="chip strong" data-act="product-edit">${icon('plus')} Product</button>
      </div>
      <ul class="dish-list">
        ${[...(data.products || [])].sort((a, b) => a.name.localeCompare(b.name)).map((p) => html`
          <li><button class="row between full" data-act="product-edit" data-id="${p.id}">
            <div class="left"><b>${p.name}</b><small class="muted">${p.search} · ${num(p.packQty)} ${p.unit} · ${eur(p.price)}${p.url ? ' · linked' : ''}</small></div>
            ${icon('edit', 'muted')}</button></li>`)}
      </ul>
    </section>`;
}

function ingredientRow(data, i = {}) {
  return html`
    <div class="ing-row">
      <select name="ing_product">
        <option value="">— product —</option>
        ${[...data.products].sort((a, b) => a.name.localeCompare(b.name)).map((p) => html`<option value="${p.id}" ${p.id === i.productId ? 'selected' : ''}>${p.name} (${p.unit})</option>`)}
      </select>
      <input name="ing_qty" type="number" inputmode="decimal" step="any" value="${i.qty ?? ''}" placeholder="qty">
      <button type="button" class="icon-btn sm" data-act="ing-remove" aria-label="Remove">${icon('close')}</button>
    </div>`;
}

function dishForm(data, dish) {
  const d = dish || { name: '', slot: 'main', kcal: '', protein: '', carbs: '', fat: '', prepPortions: 4, method: '', ingredients: [] };
  return html`
    <form class="form" data-submit="dish-save">
      <input type="hidden" name="id" value="${dish?.id || ''}">
      <label class="field"><span>Name</span><input name="name" required value="${d.name}"></label>
      <label class="field"><span>Slot</span>
        <select name="slot">${Object.entries(POOL_LABEL).map(([v, l]) => html`<option value="${v}" ${d.slot === v ? 'selected' : ''}>${l}</option>`)}</select></label>
      <p class="eyebrow mt-s">Per portion</p>
      <div class="grid-4">
        <label class="field"><span>kcal</span><input name="kcal" type="number" inputmode="numeric" value="${d.kcal}" required></label>
        <label class="field"><span>P g</span><input name="protein" type="number" inputmode="numeric" value="${d.protein}"></label>
        <label class="field"><span>C g</span><input name="carbs" type="number" inputmode="numeric" value="${d.carbs}"></label>
        <label class="field"><span>F g</span><input name="fat" type="number" inputmode="numeric" value="${d.fat}"></label>
      </div>
      <p class="eyebrow mt-s">Products per portion</p>
      <div class="ings" id="ings">${(d.ingredients || []).map((i) => ingredientRow(data, i))}</div>
      <button type="button" class="chip" data-act="ing-add">${icon('plus')} Product</button>
      <label class="field mt-s"><span>Batch size (portions per cook)</span><input name="prepPortions" type="number" inputmode="numeric" value="${d.prepPortions}"></label>
      <label class="field"><span>Method / prep notes</span><textarea name="method" rows="3">${d.method}</textarea></label>
      <div class="row gap mt">
        ${dish ? html`<button type="button" class="btn danger" data-act="dish-delete" data-id="${dish.id}">${icon('trash')}</button>` : ''}
        <button class="btn primary grow" type="submit">Save dish</button>
      </div>
    </form>`;
}

function productForm(data, p) {
  const x = p || { name: '', search: '', url: '', packQty: '', unit: 'g', price: '' };
  return html`
    <form class="form" data-submit="product-save">
      <input type="hidden" name="id" value="${p?.id || ''}">
      <label class="field"><span>Name</span><input name="name" required value="${x.name}"></label>
      <label class="field"><span>S-kaupat search term (Finnish)</span><input name="search" value="${x.search}" placeholder="broilerin rintafilee"></label>
      <label class="field"><span>Exact product URL (optional)</span><input name="url" type="url" value="${x.url}" placeholder="https://www.s-kaupat.fi/tuote/…"></label>
      <div class="grid-3">
        <label class="field"><span>Pack size</span><input name="packQty" type="number" inputmode="decimal" step="any" value="${x.packQty}" required></label>
        <label class="field"><span>Unit</span><select name="unit">${['g', 'ml', 'pcs', 'slices'].map((u) => html`<option ${x.unit === u ? 'selected' : ''}>${u}</option>`)}</select></label>
        <label class="field"><span>Price €</span><input name="price" type="number" inputmode="decimal" step="0.01" value="${x.price}"></label>
      </div>
      <label class="check-inline"><input type="checkbox" name="pantry" ${x.pantry ? 'checked' : ''}> Pantry staple (lasts weeks)</label>
      ${p ? html`<a class="btn ghost block" href="${productLink(data, p)}" target="_blank" rel="noopener">Check price on S-kaupat ${icon('chev')}</a>` : ''}
      <div class="row gap mt">
        ${p ? html`<button type="button" class="btn danger" data-act="product-delete" data-id="${p.id}">${icon('trash')}</button>` : ''}
        <button class="btn primary grow" type="submit">Save product</button>
      </div>
    </form>`;
}

function dishPicker(data, slot, { date, mode }) {
  const pool = data.dishes.filter((d) => d.slot === SLOT_POOL[slot] || d.slot === 'any');
  const others = data.dishes.filter((d) => !pool.includes(d));
  const item = (d) => html`<li><button class="row between full" data-act="${mode}" data-slot="${slot}" data-date="${date}" data-id="${d.id}">
    <div class="left"><b>${d.name}</b>${macroLine(d)}</div>${icon('chev', 'muted')}</button></li>`;
  return html`
    <ul class="dish-list">${pool.map(item)}</ul>
    ${others.length ? html`<details class="mt-s"><summary class="muted small">Other dishes</summary><ul class="dish-list">${others.map(item)}</ul></details>` : ''}
    ${mode === 'plan-pick' ? html`<label class="check-inline mt"><input type="checkbox" id="pick-all-week"> Use for the whole week</label>` : ''}
    <button class="btn ghost block mt" data-act="${mode}" data-slot="${slot}" data-date="${date}" data-id="">Nothing</button>`;
}

export default {
  render(data) {
    const tabs = [['day', 'Day'], ['week', 'Week'], ['shop', 'Prep & shop'], ['dishes', 'Dishes']];
    const body = { day: dayTab, week: weekTab, shop: shopTab, dishes: dishesTab }[ui.tab](data);
    return html`
      <header class="page-head">
        <p class="eyebrow">Nutrition</p>
        <h1 class="display">Fuel</h1>
        <div class="seg">${tabs.map(([k, l]) => html`<button class="${ui.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${l}</button>`)}</div>
      </header>
      ${body}`;
  },

  actions: {
    tab(el) { ui.tab = el.dataset.tab; refresh({ scrollTop: true }); },
    'pick-date'(el) { ui.date = el.dataset.date === today() ? null : el.dataset.date; refresh(); },
    'week-shift'(el) { ui.week = addDays(selWeek(), Number(el.dataset.d)); refresh(); },

    eat(el, _, data) {
      const date = selDate();
      const slot = el.dataset.slot;
      const e = slotEntry(data, date, slot);
      mutate(`food.${date}`, (d) => {
        const day = (d.food[date] ||= { slots: {}, extras: [] });
        day.slots ||= {};
        const s = (day.slots[slot] ||= { portion: 1 });
        s.dishId = e.dishId;
        s.eaten = !s.eaten;
        // Freeze macros at the time of eating so later dish edits don't rewrite history.
        if (s.eaten && e.dish) s.snapshot = pickMacros(e.dish); else delete s.snapshot;
      });
    },
    portion(el, _, data) {
      const date = selDate();
      const slot = el.dataset.slot;
      const e = slotEntry(data, date, slot);
      mutate(`food.${date}`, (d) => {
        const day = (d.food[date] ||= { slots: {}, extras: [] });
        day.slots ||= {};
        const s = (day.slots[slot] ||= { dishId: e.dishId });
        s.portion = Math.max(0.25, Math.min(3, (s.portion ?? 1) + Number(el.dataset.d)));
      });
    },
    'portion-sheet'(el, _, data) {
      const e = slotEntry(data, selDate(), el.dataset.slot);
      if (e.dish) openSheet(e.dish.name, portionSheet(data, e));
    },
    swap(el, _, data) {
      openSheet(`${SLOT_LABEL[el.dataset.slot]} · ${fmtDay(selDate())}`, dishPicker(data, el.dataset.slot, { date: selDate(), mode: 'day-pick' }));
    },
    'day-pick'(el, _, data) {
      const { date, slot, id } = el.dataset;
      mutate(`food.${date}`, (d) => {
        const day = (d.food[date] ||= { slots: {}, extras: [] });
        day.slots ||= {};
        const s = (day.slots[slot] ||= { portion: 1 });
        s.dishId = id || null;
        if (s.eaten && id) s.snapshot = pickMacros(dishById(data, id));
        if (!id) { s.eaten = false; delete s.snapshot; }
      });
      closeSheet();
    },
    'extra-add'(form) {
      const f = formData(form);
      const date = selDate();
      mutate(`food.${date}`, (d) => {
        const day = (d.food[date] ||= { slots: {}, extras: [] });
        (day.extras ||= []).push({ id: uid('x'), name: f.name.trim(), kcal: Number(f.kcal) || 0, protein: Number(f.protein) || 0, carbs: Number(f.carbs) || 0, fat: Number(f.fat) || 0 });
      });
      toast('Logged. Honest data wins.');
    },
    'extra-del'(el) {
      const date = selDate();
      mutate(`food.${date}`, (d) => { d.food[date].extras = d.food[date].extras.filter((x) => x.id !== el.dataset.id); });
    },

    'auto-plan'(_, __, data) {
      const ws = selWeek();
      const run = () => {
        mutate(`plan.${ws}`, (d) => { delete d.plan[ws]; d.plan[ws] = generateWeekPlan(d, ws); });
        toast('Week rotated. Check the prep list.');
      };
      if (data.plan?.[ws]) confirmSheet('Replace this week?', 'The current plan for this week will be regenerated.', 'Rotate', run);
      else run();
    },
    'copy-week'(_, __, data) {
      const ws = selWeek();
      const prev = data.plan?.[addDays(ws, -7)];
      if (!prev) return toast('No plan last week to copy.');
      mutate(`plan.${ws}`, (d) => { d.plan[ws] = structuredClone(prev); });
      toast('Copied last week.');
    },
    'plan-cell'(el, _, data) {
      openSheet(`${SLOT_LABEL[el.dataset.slot]} · ${fmtDay(el.dataset.date)}`, dishPicker(data, el.dataset.slot, { date: el.dataset.date, mode: 'plan-pick' }));
    },
    'plan-pick'(el) {
      const { date, slot, id } = el.dataset;
      const ws = weekStart(date);
      const all = document.getElementById('pick-all-week')?.checked;
      mutate(`plan.${ws}`, (d) => {
        const plan = (d.plan[ws] ||= {});
        for (const wd of all ? WEEK : [weekdayKey(date)]) (plan[wd] ||= {})[slot] = id || null;
      });
      closeSheet();
    },

    'shop-check'(el) {
      const ws = selWeek();
      mutate(`shopping.${ws}`, (d) => {
        const m = ((d.shopping ||= {})[ws] ||= {});
        m[el.dataset.id] = !m[el.dataset.id];
      });
    },
    async 'copy-list'(_, __, data) {
      const ws = selWeek();
      const all = shoppingList(data, prepList(data, ws));
      const list = all.filter((x) => !x.product.pantry);
      const line = (x) => `☐ ${x.packs} × ${x.product.name} (${x.product.packQty} ${x.product.unit}) ~${num(x.cost, 2)} €`;
      const text = [`Shopping ${fmtDay(ws)} – ${data.shop?.name || ''}`, ...list.map(line),
        `Total ~${num(list.reduce((s, x) => s + x.cost, 0), 2)} €`, '', 'Pantry (check):', ...all.filter((x) => x.product.pantry).map((x) => `☐ ${x.product.name}`)].join('\n');
      try { await navigator.clipboard.writeText(text); toast('List copied.'); } catch { toast('Copy failed — clipboard blocked.'); }
    },

    'dish-edit'(el, _, data) {
      const dish = el.dataset.id ? dishById(data, el.dataset.id) : null;
      openSheet(dish ? 'Edit dish' : 'New dish', dishForm(data, dish));
    },
    'ing-add'(_, __, data) {
      const wrap = document.getElementById('ings');
      wrap.insertAdjacentHTML('beforeend', ingredientRow(data).__html);
      wrap.lastElementChild.querySelector('select').focus();
    },
    'ing-remove'(el) { el.closest('.ing-row').remove(); },
    'dish-save'(form) {
      const f = formData(form);
      const prods = [].concat(f.ing_product || []);
      const qtys = [].concat(f.ing_qty || []);
      const ingredients = prods.map((productId, i) => ({ productId, qty: Number(qtys[i]) || 0 })).filter((x) => x.productId && x.qty > 0);
      mutate('dishes', (d) => {
        const dish = {
          id: f.id || uid('dish'), name: f.name.trim(), slot: f.slot,
          kcal: Number(f.kcal) || 0, protein: Number(f.protein) || 0, carbs: Number(f.carbs) || 0, fat: Number(f.fat) || 0,
          prepPortions: Number(f.prepPortions) || 1, method: f.method.trim(), ingredients,
        };
        const i = d.dishes.findIndex((x) => x.id === dish.id);
        if (i >= 0) d.dishes[i] = dish; else d.dishes.push(dish);
      });
      closeSheet();
      toast('Dish saved.');
    },
    'dish-delete'(el) {
      confirmSheet('Delete dish?', 'Days already logged keep their macros.', 'Delete', () => {
        mutate('dishes', (d) => { d.dishes = d.dishes.filter((x) => x.id !== el.dataset.id); });
      });
    },
    'product-edit'(el, _, data) {
      const p = el.dataset.id ? productById(data, el.dataset.id) : null;
      openSheet(p ? 'Edit product' : 'New product', productForm(data, p));
    },
    'product-save'(form) {
      const f = formData(form);
      mutate('products', (d) => {
        const p = { id: f.id || uid('p'), name: f.name.trim(), search: f.search.trim() || f.name.trim(), url: f.url.trim(), packQty: Number(f.packQty) || 1, unit: f.unit, price: Number(f.price) || 0, pantry: f.pantry === 'on' };
        const i = d.products.findIndex((x) => x.id === p.id);
        if (i >= 0) d.products[i] = p; else d.products.push(p);
      });
      closeSheet();
      toast('Product saved.');
    },
    'product-delete'(el, _, data) {
      const usedIn = data.dishes.filter((d) => (d.ingredients || []).some((i) => i.productId === el.dataset.id)).map((d) => d.name);
      confirmSheet('Delete product?', usedIn.length ? `Used in: ${usedIn.join(', ')}. It will be removed from those dishes.` : 'Not used by any dish.', 'Delete', () => {
        mutate(['products', 'dishes'], (d) => {
          d.products = d.products.filter((x) => x.id !== el.dataset.id);
          for (const dish of d.dishes) dish.ingredients = (dish.ingredients || []).filter((i) => i.productId !== el.dataset.id);
        });
      });
    },
  },
};
