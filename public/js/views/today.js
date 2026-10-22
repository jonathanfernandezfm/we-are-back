import { mutate } from '../store.js';
import { html, icon, num, ring, bar, toast } from '../ui.js';
import {
  today, addDays, fmtDay, daysBetween, startDate, nowMinutes, toMinutes, fmtDuration, weekdayKey,
  dayChecklist, dayScore, streak, bestStreak, WIN_THRESHOLD, routineDayFor, workoutProgress,
  estimateDayMinutes, dayTotals, slotEntry, SLOTS, SLOT_LABEL, latestWeight, trendWeight, weightSeries,
} from '../lib.js';

const MOODS = [['1', 'Rough'], ['2', 'Low'], ['3', 'Okay'], ['4', 'Good'], ['5', 'Strong']];

function nextUp(data, date) {
  const wd = weekdayKey(date);
  const now = nowMinutes();
  const items = (data.schedule || [])
    .filter((i) => i.enabled !== false && i.days?.includes(wd))
    .map((i) => ({ ...i, start: toMinutes(i.time) }))
    .sort((a, b) => a.start - b.start);
  const live = [...items].reverse().find((i) => i.start <= now && now < i.start + (Number(i.durationMin) || 0) && i.kind !== 'sleep');
  const next = items.find((i) => i.start > now);
  return { live, next };
}

function chain(data, date) {
  const start = startDate(data);
  const cells = [];
  for (let i = 20; i >= 0; i--) {
    const d = addDays(date, -i);
    let cls = 'pre';
    if (d >= start) cls = d === date ? 'live' : dayScore(data, d) >= WIN_THRESHOLD ? 'won' : 'lost';
    cells.push(html`<i class="link ${cls}" title="${d}"></i>`);
  }
  return cells;
}

export default {
  render(data) {
    const date = today();
    const start = startDate(data);
    const dayN = daysBetween(start, date) + 1;
    const items = dayChecklist(data, date);
    const doneCount = items.filter((i) => i.done).length;
    const score = doneCount / items.length;
    const s = streak(data);
    const best = bestStreak(data);
    const yesterday = addDays(date, -1);
    const missedYesterday = yesterday >= start && dayScore(data, yesterday) < WIN_THRESHOLD;
    const day = routineDayFor(data, date);
    const prog = workoutProgress(data, date);
    const w = data.workouts?.[date];
    const totals = dayTotals(data, date);
    const st = data.settings;
    const h = data.habits?.[date] || {};
    const body = data.body?.[date] || {};
    const j = data.journal?.[date] || {};
    const { live, next } = nextUp(data, date);
    const nextMeal = SLOTS.map((slot) => ({ slot, ...slotEntry(data, date, slot) })).find((e) => !e.eaten);
    const series = weightSeries(data);
    const trend = trendWeight(series, date);
    const lost = data.profile.startWeightKg - (trend ?? latestWeight(data));

    return html`
      <header class="hero">
        <div class="hero-top">
          <div>
            <p class="eyebrow">${dayN > 0 ? `Day ${dayN}` : `Starts ${fmtDay(start, { weekday: 'short', day: 'numeric', month: 'short' })}`} · ${fmtDay(date, { weekday: 'long' })}</p>
            <h1 class="display">${fmtDay(date, { day: 'numeric', month: 'short' })}</h1>
          </div>
          <a class="icon-btn" href="#/settings" aria-label="Settings">${icon('gear')}</a>
        </div>
        <div class="streak">
          <div class="streak-n"><b class="mega">${s}</b><span>day<br>streak</span></div>
          <div class="streak-meta">
            <span>Best <b>${best}</b></span>
            <span>Down <b>${lost > 0 ? num(lost, 1) : '0'} kg</b></span>
          </div>
        </div>
        <div class="chain" aria-label="Last 21 days">${chain(data, date)}</div>
        ${dayN <= 0 ? html`<div class="hazard"><b>Day 1 is ${daysBetween(date, start) === 1 ? 'tomorrow' : fmtDay(start)}.</b> Pack the bag tonight, set out the shoes, sleep by 22:45.</div>` : ''}
        ${missedYesterday ? html`<div class="hazard"><b>Never miss twice.</b> Yesterday slipped. Today is the day that decides the habit.</div>` : ''}
      </header>

      ${live || next ? html`
        <section class="card next">
          <p class="eyebrow">${live ? 'Happening now' : `Next · in ${fmtDuration(next.start - nowMinutes())}`}</p>
          <div class="row between">
            <h3>${(live || next).label}</h3>
            <span class="mono big">${(live || next).time}</span>
          </div>
          ${(live || next).note ? html`<p class="muted small">${(live || next).note}</p>` : ''}
        </section>` : ''}

      <section class="card mission ${day ? '' : 'rest'}">
        ${day ? html`
          <div class="row between">
            <div>
              <p class="eyebrow">Today's session</p>
              <h2 class="display-sm">${day.name}</h2>
              <p class="muted small">${day.focus} · ~${estimateDayMinutes(day)} min · ${day.exercises.length} exercises</p>
            </div>
            ${ring(prog.pct, `${Math.round(prog.pct * 100)}%`, w?.finishedAt ? 'done' : 'sets')}
          </div>
          <a class="btn primary block mt" href="#/train">${icon(w?.finishedAt ? 'check' : 'play')} ${w?.finishedAt ? 'Session logged — review' : w?.startedAt ? 'Continue session' : 'Start session'}</a>
        ` : html`
          <p class="eyebrow">Rest day</p>
          <h2 class="display-sm">Recover. Walk. Prep.</h2>
          <p class="muted small">Rest days still count: hit your steps, eat to plan, sleep.</p>
        `}
      </section>

      <section class="card">
        <div class="row between">
          <div>
            <p class="eyebrow">Non-negotiables</p>
            <h3>${doneCount}/${items.length} done</h3>
          </div>
          <span class="score ${score >= WIN_THRESHOLD ? 'won' : ''}">${Math.round(score * 100)}<small>%</small></span>
        </div>
        ${bar(score, 1, 'thin mt-s')}
        <ul class="checklist">
          ${items.map((i) => html`
            <li class="${i.done ? 'done' : ''}">
              <button class="check-row" data-act="check" data-id="${i.id}">
                <span class="box">${i.done ? icon('check') : ''}</span>
                <span class="grow">${i.label}</span>
                ${i.auto ? html`<span class="tag">auto</span>` : ''}
              </button>
            </li>`)}
        </ul>
        <p class="muted tiny">Win the day at ${Math.round(WIN_THRESHOLD * 100)}%. Wins build the streak.</p>
      </section>

      <section class="card">
        <p class="eyebrow">Log the basics</p>
        <div class="quick">
          <label class="quick-cell">
            <span>Weight</span>
            <span class="quick-in"><input id="in-weight" type="text" inputmode="decimal" step="0.1" min="30" max="300" value="${body.weight ?? ''}" placeholder="—" data-change="weight"><em>kg</em></span>
          </label>
          <label class="quick-cell">
            <span>Body fat</span>
            <span class="quick-in"><input id="in-fat" type="text" inputmode="decimal" step="0.1" min="3" max="70" value="${body.fatPct ?? ''}" placeholder="—" data-change="body" data-key="fatPct"><em>%</em></span>
          </label>
          <label class="quick-cell">
            <span>Muscle</span>
            <span class="quick-in"><input id="in-muscle" type="text" inputmode="decimal" step="0.1" min="10" max="150" value="${body.muscleKg ?? ''}" placeholder="—" data-change="body" data-key="muscleKg"><em>kg</em></span>
          </label>
          <label class="quick-cell">
            <span>Sleep</span>
            <span class="quick-in"><input id="in-sleep" type="text" inputmode="decimal" step="0.25" min="0" max="16" value="${h.sleep ?? ''}" placeholder="—" data-change="habit" data-key="sleep"><em>h</em></span>
          </label>
          <label class="quick-cell">
            <span>Steps</span>
            <span class="quick-in"><input id="in-steps" type="text" inputmode="numeric" step="100" min="0" value="${h.steps ?? ''}" placeholder="—" data-change="habit" data-key="steps"></span>
          </label>
          <div class="quick-cell">
            <span>Water · ${num(Number(h.water) || 0, 2)} / ${st.waterL} L</span>
            <span class="row gap-s">
              <button class="chip" data-act="water" data-d="-0.25">${icon('minus')}</button>
              <button class="chip strong" data-act="water" data-d="0.5">+0.5 L</button>
              <button class="chip" data-act="water" data-d="0.25">+0.25</button>
            </span>
          </div>
        </div>
      </section>

      <section class="card fuel-snap" data-act="go" data-to="#/fuel">
        <div class="row between">
          <div>
            <p class="eyebrow">Fuel</p>
            <h3>${num(totals.kcal)} <small class="muted">/ ${num(st.kcal)} kcal</small></h3>
          </div>
          ${icon('chev', 'muted')}
        </div>
        <div class="macro-row">
          <span>P <b>${num(totals.protein)}</b>/${st.protein}</span>${bar(totals.protein, st.protein, 'p')}
          <span>C <b>${num(totals.carbs)}</b>/${st.carbs}</span>${bar(totals.carbs, st.carbs, 'c')}
          <span>F <b>${num(totals.fat)}</b>/${st.fat}</span>${bar(totals.fat, st.fat, 'f')}
        </div>
        ${nextMeal ? html`<p class="small mt-s">Next: <b>${SLOT_LABEL[nextMeal.slot]}</b> — ${nextMeal.name || 'nothing planned yet'}</p>` : html`<p class="small mt-s good">All meals logged.</p>`}
      </section>

      <section class="card">
        <p class="eyebrow">Head check</p>
        <p class="muted small">Training the body is half of it. How are you, honestly?</p>
        <div class="moods">
          ${MOODS.map(([v, l]) => html`<button class="mood ${String(j.mood) === v ? 'on' : ''}" data-act="mood" data-v="${v}"><b>${v}</b><span>${l}</span></button>`)}
        </div>
        <textarea id="in-journal" rows="2" placeholder="One line about today. What went well? What got hard?" data-change="journal">${j.note || ''}</textarea>
      </section>
    `;
  },

  actions: {
    check(el) {
      const id = el.dataset.id;
      const date = today();
      if (id === 'clean' || id === 'creatine') {
        mutate(`habits.${date}`, (d) => {
          const h = (d.habits[date] ||= {});
          h[id] = !h[id];
        });
      } else if (id === 'train') {
        location.hash = '#/train';
      } else if (id === 'meals' || id === 'protein' || id === 'kcal') {
        location.hash = '#/fuel';
      } else {
        const target = { weigh: 'in-weight', water: null, steps: 'in-steps', move: 'in-steps', sleep: 'in-sleep' }[id];
        if (target) document.getElementById(target)?.focus();
        else if (id === 'water') toast('Tap +0.5 L as you drink.');
      }
    },
    weight(el) {
      const date = today();
      const v = parseFloat(String(el.value).replace(',', '.'));
      mutate(`body.${date}`, (d) => {
        if (!v) { if (d.body[date]) delete d.body[date].weight; return; }
        (d.body[date] ||= {}).weight = Math.round(v * 10) / 10;
      });
      if (v) toast('Weigh-in logged.');
    },
    // Tanita readings: body fat % and muscle mass kg, stored next to the weigh-in.
    body(el) {
      const date = today();
      const key = el.dataset.key;
      const v = parseFloat(String(el.value).replace(',', '.'));
      mutate(`body.${date}`, (d) => {
        if (!v) { if (d.body[date]) delete d.body[date][key]; return; }
        (d.body[date] ||= {})[key] = Math.round(v * 10) / 10;
      });
    },
    habit(el) {
      const date = today();
      const v = parseFloat(String(el.value).replace(',', '.'));
      mutate(`habits.${date}`, (d) => {
        const h = (d.habits[date] ||= {});
        if (Number.isFinite(v)) h[el.dataset.key] = v;
        else delete h[el.dataset.key];
      });
    },
    water(el) {
      const date = today();
      mutate(`habits.${date}`, (d) => {
        const h = (d.habits[date] ||= {});
        h.water = Math.max(0, Math.round(((Number(h.water) || 0) + Number(el.dataset.d)) * 100) / 100);
      });
    },
    mood(el) {
      const date = today();
      mutate(`journal.${date}`, (d) => { (d.journal[date] ||= {}).mood = Number(el.dataset.v); });
    },
    journal(el) {
      const date = today();
      mutate(`journal.${date}`, (d) => { (d.journal[date] ||= {}).note = el.value.trim(); }, { silent: true });
    },
  },
};
