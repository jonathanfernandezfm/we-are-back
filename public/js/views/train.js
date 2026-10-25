import { mutate } from '../store.js';
import { refresh } from '../bus.js';
import { html, icon, ring, toast, openSheet, closeSheet, confirmSheet, formData } from '../ui.js';
import { startRest, stopRest } from '../timer.js';
import {
  today, weekDates, weekdayKey, fmtDay, WEEK, WEEK_LABEL, uid,
  routineDayFor, suggestion, exerciseHistory, sessionStats, estimateDayMinutes, workoutProgress, parseRepRange,
} from '../lib.js';

const ui = { date: null, tab: 'session', openDay: null };
let tick = null;

const selDate = () => ui.date || today();
const findEx = (data, id) => data.routine.days.flatMap((d) => d.exercises).find((e) => e.id === id);

function ensureEntry(d, date, ex) {
  const day = routineDayFor(d, date);
  const w = (d.workouts[date] ||= { dayId: day?.id || null, entries: {} });
  w.entries ||= {};
  if (!w.entries[ex.id]) {
    const sug = suggestion(d, ex, date);
    w.entries[ex.id] = ex.kind === 'cardio'
      ? { name: ex.name, min: ex.durationMin, done: false }
      : { name: ex.name, sets: Array.from({ length: ex.sets }, () => ({ w: sug.weight || '', r: '', done: false })) };
  }
  return w.entries[ex.id];
}

function fmtElapsed(ms) {
  const m = Math.floor(ms / 60e3);
  const s = Math.floor((ms % 60e3) / 1000);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function weekStrip(data, date) {
  return html`<div class="week-strip">${weekDates(date).map((d) => {
    const day = routineDayFor(data, d);
    const p = workoutProgress(data, d);
    const w = data.workouts?.[d];
    let st = day ? 'planned' : 'rest';
    if (w?.finishedAt || p.pct >= 0.8) st = 'done';
    else if (p.done > 0) st = 'partial';
    else if (day && d < today()) st = 'missed';
    return html`<button class="wd ${st} ${d === date ? 'sel' : ''} ${d === today() ? 'is-today' : ''}" data-act="pick-date" data-date="${d}">
      <small>${WEEK_LABEL[weekdayKey(d)]}</small><b>${fmtDay(d, { day: 'numeric' })}</b><i>${day ? day.name.split(' ').map((x) => x[0]).join('') : '·'}</i></button>`;
  })}</div>`;
}

function setRows(data, ex, entry, date, sug, prevBest) {
  const { low, high } = parseRepRange(ex.reps);
  const bw = ex.kind === 'bodyweight';
  return html`
    <div class="sets">
      <div class="set-head"><span>Set</span><span>${bw ? 'Extra kg' : 'kg'}</span><span>Reps</span><span></span></div>
      ${(entry?.sets || Array.from({ length: ex.sets }, () => ({ w: sug.weight || '', r: '' }))).map((s, i) => {
        const pr = s.done && prevBest > 0 && sessionStats([s]).best1rm > prevBest;
        return html`
        <div class="set ${s.done ? 'done' : ''}">
          <span class="set-n">${i + 1}${pr ? html`<em class="pr">PR</em>` : ''}</span>
          <input id="w-${ex.id}-${i}" type="text" inputmode="decimal" step="0.25" value="${s.w}" placeholder="${bw ? '0' : sug.weight || '—'}" data-change="set-val" data-ex="${ex.id}" data-i="${i}" data-k="w">
          <input id="r-${ex.id}-${i}" type="text" inputmode="numeric" step="1" value="${s.r}" placeholder="${low === high ? low : `${low}-${high}`}" data-change="set-val" data-ex="${ex.id}" data-i="${i}" data-k="r">
          <button class="tick" data-act="set-done" data-ex="${ex.id}" data-i="${i}" aria-label="Mark set ${i + 1} done">${icon('check')}</button>
        </div>`;
      })}
      <div class="row gap-s mt-s">
        <button class="chip" data-act="set-add" data-ex="${ex.id}">${icon('plus')} Set</button>
        ${(entry?.sets?.length || 0) > 1 ? html`<button class="chip" data-act="set-remove" data-ex="${ex.id}">${icon('minus')} Set</button>` : ''}
      </div>
    </div>`;
}

function exerciseCard(data, ex, date, w, idx) {
  const entry = w?.entries?.[ex.id];
  const sug = suggestion(data, ex, date);
  const hist = exerciseHistory(data, ex, date);
  const last = hist.at(-1);
  const prevBest = Math.max(0, ...hist.map((h) => sessionStats(h.done).best1rm));
  const allDone = ex.kind === 'cardio' ? entry?.done : entry?.sets?.length && entry.sets.every((s) => s.done);
  return html`
    <article class="ex ${allDone ? 'complete' : ''}" id="ex-${ex.id}">
      <header class="ex-head">
        <span class="ex-idx">${String(idx + 1).padStart(2, '0')}</span>
        <div class="grow">
          <h3>${ex.name}</h3>
          <p class="ex-target mono">${ex.kind === 'cardio' ? `${ex.durationMin} min` : `${ex.sets} × ${ex.reps}`}${ex.restSec ? ` · rest ${ex.restSec}s` : ''}</p>
        </div>
        ${allDone ? html`<span class="ok">${icon('check')}</span>` : ''}
      </header>
      ${ex.cue ? html`<p class="cue">${ex.cue}</p>` : ''}
      ${ex.kind !== 'cardio' ? html`
        <p class="hint ${sug.kind || ''}">${sug.kind === 'up' ? icon('up') : sug.kind === 'down' ? icon('down') : icon('bolt')} ${sug.note}</p>
        ${last ? html`<p class="last mono">Last ${fmtDay(last.date, { day: 'numeric', month: 'short' })}: ${last.done.map((s) => `${s.w || 0}×${s.r}`).join('  ')}</p>` : ''}
        ${setRows(data, ex, entry, date, sug, prevBest)}
      ` : html`
        <div class="cardio-row">
          <label class="quick-in"><input id="min-${ex.id}" type="text" inputmode="numeric" value="${entry?.min ?? ex.durationMin}" data-change="cardio-min" data-ex="${ex.id}"><em>min</em></label>
          <button class="btn ${entry?.done ? 'done' : 'ghost'}" data-act="cardio-done" data-ex="${ex.id}">${icon('check')} ${entry?.done ? 'Done' : 'Mark done'}</button>
        </div>
      `}
    </article>`;
}

function sessionView(data) {
  const date = selDate();
  const day = routineDayFor(data, date);
  const w = data.workouts?.[date];
  const prog = workoutProgress(data, date);
  const budget = data.routine.sessionBudgetMin || 75;
  const est = day ? estimateDayMinutes(day) : 0;

  return html`
    ${weekStrip(data, date)}
    ${!day ? html`
      <section class="card rest">
        <p class="eyebrow">${fmtDay(date, { weekday: 'long' })}</p>
        <h2 class="display-sm">No session planned</h2>
        <p class="muted small">Rest, walk, recover — or train anyway:</p>
        <div class="stack mt-s">
          ${data.routine.days.map((d) => html`<button class="btn ghost block" data-act="swap-day" data-id="${d.id}">${d.name} <small class="muted">· ${d.focus}</small></button>`)}
        </div>
      </section>` : html`
      <section class="card session-head">
        <div class="row between">
          <div>
            <p class="eyebrow">${fmtDay(date, { weekday: 'long', day: 'numeric', month: 'short' })}</p>
            <h2 class="display-sm">${day.name}</h2>
            <p class="muted small">${day.focus} · est ${est} min / budget ${budget}</p>
          </div>
          ${ring(prog.pct, `${prog.done}/${prog.total}`, 'sets')}
        </div>
        ${w?.startedAt && !w?.finishedAt ? html`<div class="clock"><span>${icon('timer')} In session</span><b class="mono" data-elapsed="${w.startedAt}" data-budget="${budget}">0:00</b></div>` : ''}
        ${w?.finishedAt ? html`<div class="clock done"><span>${icon('flag')} Logged</span><b class="mono">${w.startedAt ? fmtElapsed(new Date(w.finishedAt) - new Date(w.startedAt)) : '—'}</b></div>` : ''}
        <div class="row gap-s mt-s">
          ${!w?.startedAt ? html`<button class="btn primary grow" data-act="start">${icon('play')} Start session</button>` : ''}
          <select class="select-chip" data-change="swap-select" aria-label="Swap session">
            ${data.routine.days.map((d) => html`<option value="${d.id}" ${d.id === day.id ? 'selected' : ''}>${d.name}</option>`)}
          </select>
        </div>
      </section>

      ${day.exercises.map((ex, i) => exerciseCard(data, ex, date, w, i))}

      <section class="card">
        <p class="eyebrow">Session notes</p>
        <textarea id="in-wnote" rows="2" placeholder="Energy, pain, what to change next time…" data-change="wnote">${w?.note || ''}</textarea>
        <label class="field mt-s"><span>Effort (RPE 1–10)</span>
          <input id="in-rpe" type="text" inputmode="numeric" min="1" max="10" value="${w?.rpe ?? ''}" data-change="rpe"></label>
        ${w?.finishedAt
          ? html`<button class="btn ghost block mt" data-act="reopen">Reopen session</button>`
          : html`<button class="btn primary block mt" data-act="finish">${icon('flag')} Finish & log session</button>`}
      </section>`}
  `;
}

function routineView(data) {
  const budget = data.routine.sessionBudgetMin || 75;
  const used = new Map();
  for (const d of data.routine.days) if (d.weekday) used.set(d.weekday, (used.get(d.weekday) || 0) + 1);
  return html`
    <section class="card">
      <div class="row between">
        <div><p class="eyebrow">Session budget</p><h3>${budget} min in the gym</h3></div>
        <label class="quick-in narrow"><input id="in-budget" type="text" inputmode="numeric" value="${budget}" data-change="budget"><em>min</em></label>
      </div>
      <p class="muted small">Commute + shower ride on top. Keep the whole block ≤ 2 h.</p>
    </section>
    ${data.routine.days.map((day, di) => {
      const est = estimateDayMinutes(day);
      const open = ui.openDay === day.id;
      return html`
      <section class="card routine-day ${open ? 'open' : ''}">
        <button class="row between full" data-act="toggle-day" data-id="${day.id}">
          <div class="left">
            <p class="eyebrow">${day.weekday ? WEEK_LABEL[day.weekday] : 'Unscheduled'}${used.get(day.weekday) > 1 ? ' · clash!' : ''}</p>
            <h3>${day.name}</h3>
            <p class="muted small">${day.focus} · ${day.exercises.length} exercises · <span class="${est > budget ? 'bad' : ''}">~${est} min</span></p>
          </div>
          ${icon(open ? 'up' : 'down', 'muted')}
        </button>
        ${open ? html`
          <ol class="ex-list">
            ${day.exercises.map((ex, i) => html`
              <li>
                <div class="grow"><b>${ex.name}</b><small class="mono muted">${ex.kind === 'cardio' ? `${ex.durationMin} min` : `${ex.sets}×${ex.reps} · ${ex.restSec}s${ex.startWeight ? ` · ${ex.startWeight} kg` : ''}`}</small></div>
                <button class="icon-btn sm" data-act="ex-move" data-day="${day.id}" data-i="${i}" data-d="-1" aria-label="Move up">${icon('up')}</button>
                <button class="icon-btn sm" data-act="ex-move" data-day="${day.id}" data-i="${i}" data-d="1" aria-label="Move down">${icon('down')}</button>
                <button class="icon-btn sm" data-act="ex-edit" data-day="${day.id}" data-id="${ex.id}" aria-label="Edit">${icon('edit')}</button>
              </li>`)}
          </ol>
          <div class="row gap-s wrap">
            <button class="chip strong" data-act="ex-edit" data-day="${day.id}">${icon('plus')} Exercise</button>
            <button class="chip" data-act="day-edit" data-id="${day.id}">${icon('edit')} Day</button>
            <button class="chip" data-act="day-move" data-i="${di}" data-d="-1">${icon('up')}</button>
            <button class="chip" data-act="day-move" data-i="${di}" data-d="1">${icon('down')}</button>
          </div>` : ''}
      </section>`;
    })}
    <button class="btn ghost block" data-act="day-edit">${icon('plus')} Add training day</button>
    <p class="muted tiny center mt">Want a bigger change? Settings → Copy routine JSON, ask Claude to rewrite it, paste it back with Import.</p>
  `;
}

function exerciseForm(data, dayId, ex) {
  const e = ex || { name: '', kind: 'strength', sets: 3, reps: '8-10', restSec: 90, startWeight: 0, increment: 2.5, durationMin: 10, cue: '' };
  return html`
    <form class="form" data-submit="ex-save">
      <input type="hidden" name="day" value="${dayId}">
      <input type="hidden" name="id" value="${ex?.id || ''}">
      <label class="field"><span>Name</span><input name="name" required value="${e.name}"></label>
      <label class="field"><span>Type</span>
        <select name="kind">${[['strength', 'Weights'], ['bodyweight', 'Bodyweight'], ['cardio', 'Cardio / timed']].map(([v, l]) => html`<option value="${v}" ${e.kind === v ? 'selected' : ''}>${l}</option>`)}</select></label>
      <div class="grid-3">
        <label class="field"><span>Sets</span><input name="sets" type="text" inputmode="numeric" min="1" value="${e.sets}"></label>
        <label class="field"><span>Reps</span><input name="reps" value="${e.reps}" placeholder="8-10"></label>
        <label class="field"><span>Rest s</span><input name="restSec" type="text" inputmode="numeric" value="${e.restSec}"></label>
      </div>
      <div class="grid-3">
        <label class="field"><span>Start kg</span><input name="startWeight" type="text" inputmode="decimal" step="0.25" value="${e.startWeight}"></label>
        <label class="field"><span>+kg step</span><input name="increment" type="text" inputmode="decimal" step="0.25" value="${e.increment}"></label>
        <label class="field"><span>Minutes</span><input name="durationMin" type="text" inputmode="numeric" value="${e.durationMin}"></label>
      </div>
      <label class="field"><span>Coaching cue</span><textarea name="cue" rows="2">${e.cue}</textarea></label>
      <div class="row gap mt">
        ${ex ? html`<button type="button" class="btn danger" data-act="ex-delete" data-day="${dayId}" data-id="${ex.id}">${icon('trash')}</button>` : ''}
        <button class="btn primary grow" type="submit">Save exercise</button>
      </div>
    </form>`;
}

function dayForm(day) {
  const d = day || { name: '', focus: '', weekday: '' };
  return html`
    <form class="form" data-submit="day-save">
      <input type="hidden" name="id" value="${day?.id || ''}">
      <label class="field"><span>Name</span><input name="name" required value="${d.name}" placeholder="Upper A"></label>
      <label class="field"><span>Focus</span><input name="focus" value="${d.focus}" placeholder="Push emphasis"></label>
      <label class="field"><span>Weekday</span>
        <select name="weekday"><option value="">Unscheduled</option>${WEEK.map((w) => html`<option value="${w}" ${d.weekday === w ? 'selected' : ''}>${WEEK_LABEL[w]}</option>`)}</select></label>
      <div class="row gap mt">
        ${day ? html`<button type="button" class="btn danger" data-act="day-delete" data-id="${day.id}">${icon('trash')}</button>` : ''}
        <button class="btn primary grow" type="submit">Save day</button>
      </div>
    </form>`;
}

function updateClock() {
  const el = document.querySelector('[data-elapsed]');
  if (!el) { clearInterval(tick); tick = null; return; }
  const ms = Date.now() - new Date(el.dataset.elapsed);
  el.textContent = fmtElapsed(ms);
  el.classList.toggle('bad', ms / 60e3 > Number(el.dataset.budget));
}

export default {
  render(data) {
    return html`
      <header class="page-head">
        <p class="eyebrow">Training</p>
        <h1 class="display">Train</h1>
        <div class="seg">
          <button class="${ui.tab === 'session' ? 'on' : ''}" data-act="tab" data-tab="session">Session</button>
          <button class="${ui.tab === 'routine' ? 'on' : ''}" data-act="tab" data-tab="routine">Routine</button>
        </div>
      </header>
      ${ui.tab === 'session' ? sessionView(data) : routineView(data)}
    `;
  },

  mounted() {
    if (document.querySelector('[data-elapsed]')) {
      updateClock();
      if (!tick) tick = setInterval(updateClock, 1000);
    }
  },

  actions: {
    tab(el) { ui.tab = el.dataset.tab; refresh({ scrollTop: true }); },
    'pick-date'(el) { ui.date = el.dataset.date === today() ? null : el.dataset.date; refresh(); },

    start() {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => {
        const day = routineDayFor(d, date);
        const w = (d.workouts[date] ||= { dayId: day.id, entries: {} });
        w.startedAt ||= new Date().toISOString();
        for (const ex of day.exercises) ensureEntry(d, date, ex);
      });
      toast("Session started. Let's work.");
    },
    'swap-day'(el) {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => { (d.workouts[date] ||= { entries: {} }).dayId = el.dataset.id; });
    },
    'swap-select'(el) {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => { (d.workouts[date] ||= { entries: {} }).dayId = el.value; });
    },
    'set-val'(el) {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => {
        const exr = findEx(d, el.dataset.ex);
        const entry = ensureEntry(d, date, exr);
        const s = entry.sets[Number(el.dataset.i)];
        const v = String(el.value).replace(',', '.');
        s[el.dataset.k] = v === '' ? '' : Number(v);
        d.workouts[date].startedAt ||= new Date().toISOString();
      }, { silent: true });
    },
    'set-done'(el) {
      const date = selDate();
      let rest = 0, name = '', nowDone = false;
      mutate(`workouts.${date}`, (d) => {
        const ex = findEx(d, el.dataset.ex);
        const entry = ensureEntry(d, date, ex);
        const i = Number(el.dataset.i);
        const s = entry.sets[i];
        // Read the inputs directly: a "change" may not have fired yet when the tick is tapped.
        const wIn = document.getElementById(`w-${ex.id}-${i}`);
        const rIn = document.getElementById(`r-${ex.id}-${i}`);
        if (wIn) s.w = wIn.value === '' ? (ex.kind === 'bodyweight' ? 0 : s.w) : Number(String(wIn.value).replace(',', '.'));
        if (rIn) s.r = rIn.value === '' ? parseRepRange(ex.reps).low : Number(rIn.value);
        if (s.w === '' && wIn?.placeholder && wIn.placeholder !== '—') s.w = Number(wIn.placeholder);
        s.done = !s.done;
        nowDone = s.done;
        // Carry the weight forward into the next empty set.
        const next = entry.sets[i + 1];
        if (s.done && next && !next.done && (next.w === '' || next.w == null)) next.w = s.w;
        d.workouts[date].startedAt ||= new Date().toISOString();
        rest = ex.restSec; name = ex.name;
      });
      if (nowDone) startRest(rest, name); else stopRest();
    },
    'set-add'(el) {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => {
        const entry = ensureEntry(d, date, findEx(d, el.dataset.ex));
        const last = entry.sets.at(-1);
        entry.sets.push({ w: last?.w ?? '', r: '', done: false });
      });
    },
    'set-remove'(el) {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => {
        const entry = ensureEntry(d, date, findEx(d, el.dataset.ex));
        if (entry.sets.length > 1) entry.sets.pop();
      });
    },
    'cardio-min'(el) {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => { ensureEntry(d, date, findEx(d, el.dataset.ex)).min = Number(el.value) || 0; }, { silent: true });
    },
    'cardio-done'(el) {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => {
        const e = ensureEntry(d, date, findEx(d, el.dataset.ex));
        const input = document.getElementById(`min-${el.dataset.ex}`);
        if (input) e.min = Number(input.value) || 0;
        e.done = !e.done;
        d.workouts[date].startedAt ||= new Date().toISOString();
      });
    },
    wnote(el) {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => { (d.workouts[date] ||= { entries: {} }).note = el.value.trim(); }, { silent: true });
    },
    rpe(el) {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => { (d.workouts[date] ||= { entries: {} }).rpe = Number(el.value) || null; }, { silent: true });
    },
    finish(_, __, data) {
      const date = selDate();
      const prog = workoutProgress(data, date);
      const doFinish = () => {
        stopRest();
        mutate(`workouts.${date}`, (d) => {
          const w = (d.workouts[date] ||= { dayId: routineDayFor(d, date)?.id, entries: {} });
          w.startedAt ||= new Date().toISOString();
          w.finishedAt = new Date().toISOString();
        });
        toast(`Logged. ${prog.done}/${prog.total} sets. That's another brick.`, 'good');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      if (prog.pct < 0.8) confirmSheet('Finish early?', `Only ${prog.done} of ${prog.total} sets are ticked. Finishing logs what you did — honest data beats perfect data.`, 'Finish anyway', doFinish);
      else doFinish();
    },
    reopen() {
      const date = selDate();
      mutate(`workouts.${date}`, (d) => { delete d.workouts[date].finishedAt; });
    },

    // routine editor
    budget(el) { mutate('routine', (d) => { d.routine.sessionBudgetMin = Math.max(20, Number(el.value) || 75); }); },
    'toggle-day'(el) { ui.openDay = ui.openDay === el.dataset.id ? null : el.dataset.id; refresh(); },
    'ex-edit'(el, _, data) {
      const day = data.routine.days.find((d) => d.id === el.dataset.day);
      const ex = el.dataset.id ? day.exercises.find((e) => e.id === el.dataset.id) : null;
      openSheet(ex ? 'Edit exercise' : `Add to ${day.name}`, exerciseForm(data, day.id, ex));
    },
    'ex-save'(form) {
      const f = formData(form);
      mutate('routine', (d) => {
        const day = d.routine.days.find((x) => x.id === f.day);
        const ex = {
          id: f.id || uid('ex'), name: f.name.trim(), kind: f.kind,
          sets: Math.max(1, Number(f.sets) || 1), reps: f.reps || '10', restSec: Number(f.restSec) || 0,
          startWeight: Number(f.startWeight) || 0, increment: Number(f.increment) || 0, durationMin: Number(f.durationMin) || 0, cue: f.cue.trim(),
        };
        if (ex.kind === 'cardio') { ex.sets = 1; ex.reps = `${ex.durationMin} min`; }
        const i = day.exercises.findIndex((x) => x.id === ex.id);
        // A changed start weight becomes the new working weight from today; older sessions stop driving suggestions.
        const prev = day.exercises[i];
        if (prev && prev.startWeight !== ex.startWeight) ex.startFrom = today();
        else if (prev?.startFrom) ex.startFrom = prev.startFrom;
        if (i >= 0) day.exercises[i] = ex; else day.exercises.push(ex);
      });
      closeSheet();
      toast('Routine updated.');
    },
    'ex-delete'(el) {
      confirmSheet('Delete exercise?', 'Past logs stay in your history.', 'Delete', () => {
        mutate('routine', (d) => {
          const day = d.routine.days.find((x) => x.id === el.dataset.day);
          day.exercises = day.exercises.filter((x) => x.id !== el.dataset.id);
        });
      });
    },
    'ex-move'(el) {
      mutate('routine', (d) => {
        const day = d.routine.days.find((x) => x.id === el.dataset.day);
        const i = Number(el.dataset.i), j = i + Number(el.dataset.d);
        if (j < 0 || j >= day.exercises.length) return;
        [day.exercises[i], day.exercises[j]] = [day.exercises[j], day.exercises[i]];
      });
    },
    'day-edit'(el, _, data) {
      const day = el.dataset.id ? data.routine.days.find((d) => d.id === el.dataset.id) : null;
      openSheet(day ? 'Edit day' : 'New training day', dayForm(day));
    },
    'day-save'(form) {
      const f = formData(form);
      mutate('routine', (d) => {
        const existing = d.routine.days.find((x) => x.id === f.id);
        if (existing) Object.assign(existing, { name: f.name.trim(), focus: f.focus.trim(), weekday: f.weekday || null });
        else {
          const id = uid('day');
          d.routine.days.push({ id, name: f.name.trim(), focus: f.focus.trim(), weekday: f.weekday || null, exercises: [] });
          ui.openDay = id;
        }
      });
      closeSheet();
    },
    'day-delete'(el) {
      confirmSheet('Delete this day?', 'Logged sessions are kept.', 'Delete day', () => {
        mutate('routine', (d) => { d.routine.days = d.routine.days.filter((x) => x.id !== el.dataset.id); });
      });
    },
    'day-move'(el) {
      mutate('routine', (d) => {
        const i = Number(el.dataset.i), j = i + Number(el.dataset.d);
        if (j < 0 || j >= d.routine.days.length) return;
        [d.routine.days[i], d.routine.days[j]] = [d.routine.days[j], d.routine.days[i]];
      });
    },
  },
};
