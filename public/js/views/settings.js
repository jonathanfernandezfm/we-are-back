import { mutate, replaceAll, api, store } from '../store.js';
import { html, icon, num, toast, openSheet, closeSheet, confirmSheet, formData } from '../ui.js';
import { recommendTargets, latestWeight, macrosFromTargets, today } from '../lib.js';
import { seed } from '../defaults.js';

const ACTIVITY = [[1.4, 'Desk job + 5 gym days (conservative)'], [1.55, 'Desk job + 5 gym days + 8k steps'], [1.7, 'Active job + training']];

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copy(text, label) {
  try { await navigator.clipboard.writeText(text); toast(`${label} copied. Paste it to Claude.`); } catch { download(`${label.toLowerCase().replace(/\s+/g, '-')}.json`, text); }
}

// Accepts a full backup or any subset: { routine }, { days: [...] }, { dishes, products }, { schedule }.
function applyImport(obj) {
  if (obj && obj.version && obj.routine && obj.dishes) {
    replaceAll(obj);
    return 'Full backup restored.';
  }
  const paths = [];
  const routine = obj.routine || (Array.isArray(obj.days) ? obj : null);
  if (routine && !Array.isArray(routine.days)) throw new Error('routine.days must be an array');
  for (const day of routine?.days || []) {
    if (!day.id || !day.name || !Array.isArray(day.exercises)) throw new Error(`Day ${day.name || '?'} needs id, name and exercises[]`);
    for (const e of day.exercises) if (!e.id || !e.name) throw new Error(`Every exercise in ${day.name} needs id + name`);
  }
  if (routine) paths.push('routine');
  if (obj.dishes) { if (!Array.isArray(obj.dishes)) throw new Error('dishes must be an array'); paths.push('dishes'); }
  if (obj.products) { if (!Array.isArray(obj.products)) throw new Error('products must be an array'); paths.push('products'); }
  if (obj.schedule) { if (!Array.isArray(obj.schedule)) throw new Error('schedule must be an array'); paths.push('schedule'); }
  if (obj.settings) paths.push('settings');
  if (!paths.length) throw new Error('Nothing recognised. Expected routine, dishes, products, schedule or settings.');
  mutate(paths, (d) => {
    if (routine) d.routine = { sessionBudgetMin: routine.sessionBudgetMin || d.routine.sessionBudgetMin || 75, days: routine.days };
    if (obj.dishes) d.dishes = obj.dishes;
    if (obj.products) d.products = obj.products;
    if (obj.schedule) d.schedule = obj.schedule;
    if (obj.settings) Object.assign(d.settings, obj.settings);
  });
  return `Imported: ${paths.join(', ')}.`;
}

export default {
  render(data) {
    const p = data.profile;
    const s = data.settings;
    const shop = data.shop || {};
    const rec = recommendTargets(p, latestWeight(data));
    return html`
      <header class="page-head">
        <a class="back" href="#/today">${icon('chev', 'flip')} Today</a>
        <h1 class="display">Settings</h1>
      </header>

      <form class="card form" data-submit="save-profile">
        <p class="eyebrow">You</p>
        <div class="grid-3">
          <label class="field"><span>Height cm</span><input name="heightCm" type="number" inputmode="numeric" value="${p.heightCm}"></label>
          <label class="field"><span>Start kg</span><input name="startWeightKg" type="number" inputmode="decimal" step="0.1" value="${p.startWeightKg}"></label>
          <label class="field"><span>Goal kg</span><input name="goalWeightKg" type="number" inputmode="decimal" step="0.1" value="${p.goalWeightKg}"></label>
        </div>
        <div class="grid-2">
          <label class="field"><span>Age</span><input name="age" type="number" inputmode="numeric" value="${p.age}"></label>
          <label class="field"><span>Sex (for BMR)</span><select name="sex">${[['male', 'Male'], ['female', 'Female']].map(([v, l]) => html`<option value="${v}" ${p.sex === v ? 'selected' : ''}>${l}</option>`)}</select></label>
        </div>
        <label class="field"><span>Program start (day 1)</span><input name="startDate" type="date" value="${p.startDate || ''}"></label>
        <label class="field"><span>Activity</span><select name="activity">${ACTIVITY.map(([v, l]) => html`<option value="${v}" ${Number(p.activity) === v ? 'selected' : ''}>${l}</option>`)}</select></label>
        <button class="btn ghost block" type="submit">Save profile</button>
      </form>

      <section class="card">
        <p class="eyebrow">Recommended from your profile</p>
        <div class="stats-4">
          <div><b class="mono">${num(rec.tdee)}</b><small>maintenance</small></div>
          <div><b class="mono">${num(rec.kcal)}</b><small>target kcal</small></div>
          <div><b class="mono">${rec.protein}</b><small>protein g</small></div>
          <div><b class="mono">${rec.fat}/${rec.carbs}</b><small>fat / carbs</small></div>
        </div>
        <p class="muted tiny">Mifflin-St Jeor × activity, ~25% deficit capped at 1000 kcal. A starting point — the weekly review adjusts it with real data.</p>
        <button class="btn ghost block mt-s" data-act="apply-rec">Use these targets</button>
      </section>

      <form class="card form" data-submit="save-targets">
        <p class="eyebrow">Daily targets</p>
        <div class="grid-4">
          <label class="field"><span>kcal</span><input name="kcal" type="number" inputmode="numeric" value="${s.kcal}"></label>
          <label class="field"><span>P g</span><input name="protein" type="number" inputmode="numeric" value="${s.protein}"></label>
          <label class="field"><span>C g</span><input name="carbs" type="number" inputmode="numeric" value="${s.carbs}"></label>
          <label class="field"><span>F g</span><input name="fat" type="number" inputmode="numeric" value="${s.fat}"></label>
        </div>
        <p class="muted tiny">Carbs that fit: ${macrosFromTargets(s.kcal, s.protein, s.fat)} g.</p>
        <div class="grid-3">
          <label class="field"><span>Water L</span><input name="waterL" type="number" inputmode="decimal" step="0.25" value="${s.waterL}"></label>
          <label class="field"><span>Steps</span><input name="steps" type="number" inputmode="numeric" step="500" value="${s.steps}"></label>
          <label class="field"><span>Sleep h</span><input name="sleepH" type="number" inputmode="decimal" step="0.25" value="${s.sleepH}"></label>
        </div>
        <p class="eyebrow mt-s">Nudges & rotation</p>
        <label class="check-inline"><input type="checkbox" name="nudges" ${s.nudges ? 'checked' : ''}> Push me when I'm slipping</label>
        <div class="grid-2">
          <label class="field"><span>Training check</span><input name="trainNudgeTime" type="time" value="${s.trainNudgeTime}"></label>
          <label class="field"><span>Food log check</span><input name="foodNudgeTime" type="time" value="${s.foodNudgeTime}"></label>
        </div>
        <label class="field"><span>Meal-prep rotation</span><select name="rotation">
          <option value="alternate" ${s.rotation === 'alternate' ? 'selected' : ''}>2 mains alternating lunch/dinner</option>
          <option value="fixed" ${s.rotation === 'fixed' ? 'selected' : ''}>Same lunch all week, same dinner all week</option>
        </select></label>
        <label class="field"><span>Time zone (alarms)</span><input name="timezone" value="${s.timezone}"></label>
        <button class="btn primary block" type="submit">Save targets</button>
      </form>

      <form class="card form" data-submit="save-shop">
        <p class="eyebrow">Store</p>
        <label class="field"><span>Name</span><input name="name" value="${shop.name || ''}"></label>
        <label class="field"><span>Store page</span><input name="storeUrl" type="url" value="${shop.storeUrl || ''}"></label>
        <label class="field"><span>Search link template ({q} = product term)</span><input name="searchUrl" value="${shop.searchUrl || ''}"></label>
        <button class="btn ghost block" type="submit">Save store</button>
      </form>

      <section class="card">
        <p class="eyebrow">Change things with Claude</p>
        <p class="small">Copy a block, paste it to Claude with what you want changed ("swap leg press for hack squat", "add 3 high-protein Finnish dishes"), then paste the answer into Import.</p>
        <div class="stack mt-s">
          <button class="btn ghost block" data-act="copy-routine">${icon('copy')} Copy routine JSON</button>
          <button class="btn ghost block" data-act="copy-food">${icon('copy')} Copy dishes + products JSON</button>
          <button class="btn ghost block" data-act="copy-schedule">${icon('copy')} Copy schedule JSON</button>
          <button class="btn primary block" data-act="import">Import JSON…</button>
        </div>
      </section>

      <section class="card">
        <p class="eyebrow">Your data</p>
        <p class="small">Saved on the server (with 30 daily backups) and cached on this phone. ${store.pending ? `${store.pending} change(s) waiting to sync.` : 'Everything synced.'}</p>
        <div class="stack mt-s">
          <button class="btn ghost block" data-act="export">Download full backup</button>
          <button class="btn ghost block" data-act="logout">Log out</button>
          <button class="btn danger block" data-act="reset">Reset everything</button>
        </div>
      </section>
    `;
  },

  actions: {
    'save-profile'(form) {
      const f = formData(form);
      mutate('profile', (d) => {
        Object.assign(d.profile, {
          heightCm: Number(f.heightCm) || d.profile.heightCm, startWeightKg: Number(f.startWeightKg) || d.profile.startWeightKg,
          goalWeightKg: Number(f.goalWeightKg) || d.profile.goalWeightKg, age: Number(f.age) || d.profile.age, sex: f.sex, activity: Number(f.activity), startDate: f.startDate || d.profile.startDate,
        });
      });
      toast('Profile saved.');
    },
    'apply-rec'(_, __, data) {
      const rec = recommendTargets(data.profile, latestWeight(data));
      mutate('settings', (d) => Object.assign(d.settings, { kcal: rec.kcal, protein: rec.protein, fat: rec.fat, carbs: rec.carbs }));
      toast(`Targets: ${rec.kcal} kcal, ${rec.protein} g protein.`);
    },
    'save-targets'(form) {
      const f = formData(form);
      mutate('settings', (d) => {
        const s = d.settings;
        for (const k of ['kcal', 'protein', 'carbs', 'fat', 'waterL', 'steps', 'sleepH']) if (f[k] !== '') s[k] = Number(f[k]);
        s.nudges = f.nudges === 'on';
        s.trainNudgeTime = f.trainNudgeTime || '21:00';
        s.foodNudgeTime = f.foodNudgeTime || '22:00';
        s.rotation = f.rotation;
        try { new Intl.DateTimeFormat('en', { timeZone: f.timezone }); s.timezone = f.timezone; } catch { toast('Unknown time zone — kept the old one.'); }
      });
      toast('Targets saved.');
    },
    'save-shop'(form) {
      const f = formData(form);
      mutate('shop', (d) => { d.shop = { name: f.name.trim(), storeUrl: f.storeUrl.trim(), searchUrl: f.searchUrl.trim() || seed().shop.searchUrl }; });
      toast('Store saved.');
    },
    'copy-routine'(_, __, data) { copy(JSON.stringify({ routine: data.routine }, null, 2), 'Routine'); },
    'copy-food'(_, __, data) { copy(JSON.stringify({ products: data.products, dishes: data.dishes }, null, 2), 'Dishes'); },
    'copy-schedule'(_, __, data) { copy(JSON.stringify({ schedule: data.schedule }, null, 2), 'Schedule'); },
    import() {
      openSheet('Import JSON', html`
        <form class="form" data-submit="import-run">
          <p class="muted small">Paste a full backup or a block (routine / dishes + products / schedule). Workouts and food logs are never touched by a partial import.</p>
          <textarea name="json" rows="10" class="mono small" placeholder='{ "routine": { "days": [ … ] } }' required></textarea>
          <label class="field"><span>…or pick a file</span><input type="file" accept="application/json,.json" data-change="import-file"></label>
          <button class="btn primary block mt" type="submit">Import</button>
        </form>`);
    },
    async 'import-file'(el) {
      const file = el.files?.[0];
      if (file) el.closest('form').querySelector('textarea').value = await file.text();
    },
    'import-run'(form) {
      const { json } = formData(form);
      try {
        const cleaned = json.trim().replace(/^```(json)?/i, '').replace(/```$/, '');
        const msg = applyImport(JSON.parse(cleaned));
        closeSheet();
        toast(msg, 'good');
      } catch (e) {
        toast(`Import failed: ${e.message}`);
      }
    },
    export(_, __, data) { download(`we-are-back-${today()}.json`, JSON.stringify(data, null, 2)); },
    async logout() {
      await api('POST', '/api/logout').catch(() => {});
      localStorage.removeItem('wab.cache.v1');
      location.href = '/login';
    },
    reset() {
      confirmSheet('Reset everything?', 'All logs, routine edits and dishes are wiped. Download a backup first. The server keeps daily backups for 30 days.', 'Wipe it', () => {
        replaceAll(seed());
        toast('Fresh start.');
      });
    },
  },
};
