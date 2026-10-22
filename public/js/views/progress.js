import { mutate } from '../store.js';
import { refresh } from '../bus.js';
import { html, raw, icon, num, lineChart, esc } from '../ui.js';
import {
  today, startDate, addDays, weekStart, weekDates, weekdayKey, fmtDay, parseIso, daysBetween, iso,
  weightSeries, trendWeight, bmi, dayScore, WIN_THRESHOLD, exerciseHistory, sessionStats, dayTotals,
  weekSummary, weeklyAdvice, WEEK_LABEL,
} from '../lib.js';

const ui = { week: null, exId: null };

function heatmap(data) {
  const start = startDate(data);
  const end = weekStart(today());
  const weeks = [];
  for (let i = 11; i >= 0; i--) weeks.push(addDays(end, -7 * i));
  return html`
    <div class="heat">
      <div class="heat-labels">${['M', '', 'W', '', 'F', '', 'S'].map((l) => html`<span>${l}</span>`)}</div>
      ${weeks.map((ws) => html`<div class="heat-col">${weekDates(ws).map((d) => {
        if (d > today() || d < start) return html`<i class="h-none"></i>`;
        const s = dayScore(data, d);
        const lvl = s >= 0.9 ? 4 : s >= WIN_THRESHOLD ? 3 : s >= 0.5 ? 2 : s > 0 ? 1 : 0;
        return html`<i class="h-${lvl} ${d === today() ? 'h-today' : ''}" title="${d}: ${Math.round(s * 100)}%"></i>`;
      })}</div>`)}
    </div>
    <div class="heat-legend"><span>Missed</span><i class="h-0"></i><i class="h-1"></i><i class="h-2"></i><i class="h-3"></i><i class="h-4"></i><span>Won</span></div>`;
}

function barChart(values, { target = null, height = 120, labels = [] } = {}) {
  const W = 340, H = height, B = 18, T = 8;
  const max = Math.max(...values, target || 0, 1) * 1.1;
  const bw = (W - 8) / values.length;
  const y = (v) => T + (1 - v / max) * (H - T - B);
  const bars = values.map((v, i) => {
    const over = target && v > target * 1.05;
    return `<rect x="${(4 + i * bw + bw * 0.15).toFixed(1)}" y="${y(v).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${Math.max(0, H - B - y(v)).toFixed(1)}" class="b ${v ? (over ? 'over' : '') : 'zero'}"/>` +
      (labels[i] ? `<text x="${(4 + i * bw + bw / 2).toFixed(1)}" y="${H - 4}" class="axis" text-anchor="middle">${esc(labels[i])}</text>` : '');
  }).join('');
  const t = target ? `<line x1="0" x2="${W}" y1="${y(target)}" y2="${y(target)}" class="goal"/>` : '';
  return raw(`<svg class="chart bars" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${bars}${t}</svg>`);
}

function reviewCard(data) {
  const ws = ui.week || weekStart(today());
  const sum = weekSummary(data, ws);
  const advice = weeklyAdvice(data, sum);
  const delta = sum.trendNow && sum.trendPrev ? sum.trendNow - sum.trendPrev : null;
  return html`
    <section class="card review">
      <div class="week-nav">
        <button class="icon-btn" data-act="week-shift" data-d="-7" aria-label="Previous week">${icon('chev', 'flip')}</button>
        <div class="center"><p class="eyebrow">Weekly review</p><b>${fmtDay(ws, { day: 'numeric', month: 'short' })} – ${fmtDay(addDays(ws, 6), { day: 'numeric', month: 'short' })}</b></div>
        <button class="icon-btn" data-act="week-shift" data-d="7" aria-label="Next week" ${ws >= weekStart(today()) ? 'disabled' : ''}>${icon('chev')}</button>
      </div>
      <div class="stats-4">
        <div><b class="mono">${sum.trained}/${sum.planned}</b><small>sessions</small></div>
        <div><b class="mono">${Math.round(sum.score * 100)}%</b><small>daily score</small></div>
        <div><b class="mono">${sum.kcal ? num(sum.kcal) : '—'}</b><small>avg kcal</small></div>
        <div><b class="mono ${delta != null ? (delta < 0 ? 'good' : 'bad') : ''}">${delta != null ? `${delta > 0 ? '+' : ''}${num(delta, 1)}` : '—'}</b><small>trend kg</small></div>
      </div>
      <ul class="advice">${advice.map((a) => html`<li class="${a.tone}">${a.text}</li>`)}</ul>
    </section>`;
}

function bodyCard(data) {
  const series = weightSeries(data);
  const t = today();
  const trendNow = trendWeight(series, t);
  const trend14 = trendWeight(series, addDays(t, -14));
  const ratePerWeek = trendNow && trend14 ? (trendNow - trend14) / 2 : null;
  const goal = data.profile.goalWeightKg;
  const current = trendNow ?? data.profile.startWeightKg;
  const eta = ratePerWeek && ratePerWeek < 0 ? Math.ceil((current - goal) / -ratePerWeek) : null;
  const pts = series.map((p) => ({ x: parseIso(p.date).getTime(), y: p.weight }));
  const trendPts = series.map((p) => ({ x: parseIso(p.date).getTime(), y: trendWeight(series, p.date) }));
  const xf = (x) => new Date(x).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const waist = Object.entries(data.body || {}).filter(([, v]) => v.waist).sort(([a], [b]) => a.localeCompare(b));
  const comp = Object.entries(data.body || {}).filter(([, v]) => v.fatPct || v.muscleKg).sort(([a], [b]) => a.localeCompare(b));
  const firstOf = (k) => comp.find(([, v]) => v[k])?.[1][k];
  const lastOf = (k) => comp.findLast(([, v]) => v[k])?.[1][k];
  const compDelta = (k) => (comp.length > 1 && firstOf(k) != null ? lastOf(k) - firstOf(k) : null);
  const fatDelta = compDelta('fatPct');
  const muscleDelta = compDelta('muscleKg');
  return html`
    <section class="card">
      <p class="eyebrow">Body weight</p>
      <div class="stats-4">
        <div><b class="mono">${num(current, 1)}</b><small>trend kg</small></div>
        <div><b class="mono good">${num(data.profile.startWeightKg - current, 1)}</b><small>lost kg</small></div>
        <div><b class="mono">${ratePerWeek != null ? num(ratePerWeek, 2) : '—'}</b><small>kg / week</small></div>
        <div><b class="mono">${num(bmi(current, data.profile.heightCm), 1)}</b><small>BMI</small></div>
      </div>
      ${lineChart({ series: [{ points: pts, cls: 'raw', dots: true }, { points: trendPts, cls: 'trend' }], goal: pts.length ? goal : null, xFmt: xf, yFmt: (v) => num(v, 0) })}
      <p class="muted tiny">Dots = daily scale. Line = 7-day average — the only number that matters. ${eta ? `At this pace: goal ${goal} kg in ~${eta} weeks (${fmtDay(addDays(t, eta * 7), { month: 'short', year: 'numeric' })}).` : ''}</p>
      <div class="row gap mt-s">
        <label class="quick-in grow"><input id="in-waist" type="text" inputmode="decimal" step="0.5" placeholder="Waist today" value="${data.body?.[t]?.waist ?? ''}" data-change="waist"><em>cm</em></label>
      </div>
      ${comp.length ? html`
        <div class="stats-4 mt-s">
          <div><b class="mono">${lastOf('fatPct') != null ? num(lastOf('fatPct'), 1) : '—'}</b><small>fat %</small></div>
          <div><b class="mono ${fatDelta != null ? (fatDelta <= 0 ? 'good' : 'bad') : ''}">${fatDelta != null ? `${fatDelta > 0 ? '+' : ''}${num(fatDelta, 1)}` : '—'}</b><small>fat % since start</small></div>
          <div><b class="mono">${lastOf('muscleKg') != null ? num(lastOf('muscleKg'), 1) : '—'}</b><small>muscle kg</small></div>
          <div><b class="mono ${muscleDelta != null ? (muscleDelta >= 0 ? 'good' : 'bad') : ''}">${muscleDelta != null ? `${muscleDelta > 0 ? '+' : ''}${num(muscleDelta, 1)}` : '—'}</b><small>muscle since start</small></div>
        </div>
        <p class="muted tiny">Tanita numbers swing with hydration. Same time, same conditions, and watch the weekly direction, not single days.</p>` : ''}
      ${waist.length ? html`<p class="small mt-s mono">Waist: ${waist.slice(-5).map(([d, v]) => `${fmtDay(d, { day: 'numeric', month: 'short' })} ${v.waist}`).join(' → ')} cm</p>` : html`<p class="muted tiny mt-s">Measure your waist (at the navel) every Sunday. Scale lies sometimes, the tape rarely does.</p>`}
    </section>`;
}

function trainingCard(data) {
  const allEx = [];
  const seen = new Set();
  for (const d of data.routine.days) for (const e of d.exercises) if (e.kind !== 'cardio' && !seen.has(e.id)) { seen.add(e.id); allEx.push(e); }
  const ex = allEx.find((e) => e.id === ui.exId) || allEx[0];
  const hist = ex ? exerciseHistory(data, ex) : [];
  const pts = hist.map((h) => ({ x: parseIso(h.date).getTime(), y: sessionStats(h.done).best1rm || sessionStats(h.done).reps }));
  const top = hist.map((h) => ({ x: parseIso(h.date).getTime(), y: sessionStats(h.done).top }));
  const first = hist[0] && sessionStats(hist[0].done);
  const last = hist.at(-1) && sessionStats(hist.at(-1).done);

  const ws = weekStart(today());
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(ws, -7 * (7 - i)));
  const vol = weeks.map((w) => weekDates(w).reduce((s, d) => s + Object.values(data.workouts?.[d]?.entries || {}).reduce((a, e) => a + sessionStats((e.sets || []).filter((x) => x.done)).volume, 0), 0));
  const sessions = weeks.map((w) => weekDates(w).filter((d) => data.workouts?.[d]?.finishedAt).length);

  return html`
    <section class="card">
      <p class="eyebrow">Strength progress</p>
      <select class="select-full" data-change="pick-ex" aria-label="Exercise">
        ${allEx.map((e) => html`<option value="${e.id}" ${e.id === ex?.id ? 'selected' : ''}>${e.name}</option>`)}
      </select>
      ${hist.length ? html`
        <div class="stats-4 mt-s">
          <div><b class="mono">${hist.length}</b><small>sessions</small></div>
          <div><b class="mono">${num(last.top, 1)}</b><small>top kg</small></div>
          <div><b class="mono">${num(last.best1rm, 1)}</b><small>est. 1RM</small></div>
          <div><b class="mono good">${first.best1rm ? `+${num(((last.best1rm - first.best1rm) / first.best1rm) * 100)}%` : '—'}</b><small>since start</small></div>
        </div>` : ''}
      ${lineChart({ series: [{ points: pts, cls: 'trend', dots: true }, { points: top, cls: 'raw' }], xFmt: (x) => new Date(x).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), yFmt: (v) => num(v, 0) })}
      <p class="muted tiny">Bright = estimated 1-rep max (strength). Dim = heaviest set.</p>
      ${hist.length ? html`<table class="log mono"><tbody>${hist.slice(-6).reverse().map((h) => html`<tr><td>${fmtDay(h.date, { day: 'numeric', month: 'short' })}</td><td>${h.done.map((s) => `${s.w || 0}×${s.r}`).join('  ')}</td></tr>`)}</tbody></table>` : ''}
    </section>
    <section class="card">
      <p class="eyebrow">Volume per week (kg lifted)</p>
      ${barChart(vol, { labels: weeks.map((w, i) => (i === weeks.length - 1 ? 'now' : fmtDay(w, { day: 'numeric', month: 'numeric' }))) })}
      <p class="small mono">Sessions: ${sessions.join(' · ')}</p>
    </section>`;
}

function nutritionCard(data) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
  const kcal = days.map((d) => dayTotals(data, d).kcal);
  const prot = days.map((d) => dayTotals(data, d).protein);
  const logged = days.filter((d) => dayTotals(data, d).meals >= 4).length;
  return html`
    <section class="card">
      <p class="eyebrow">Calories · last 14 days</p>
      ${barChart(kcal, { target: data.settings.kcal, labels: days.map((d) => WEEK_LABEL[weekdayKey(d)][0]) })}
      <p class="small">${logged}/14 days fully logged · protein avg <b>${num(prot.filter(Boolean).reduce((a, b) => a + b, 0) / (prot.filter(Boolean).length || 1))} g</b></p>
    </section>`;
}

function moodCard(data) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
  const pts = days.map((d) => ({ d, m: data.journal?.[d]?.mood })).filter((x) => x.m);
  if (pts.length < 2) return '';
  return html`
    <section class="card">
      <p class="eyebrow">Head check · 14 days</p>
      ${lineChart({ series: [{ points: pts.map((p) => ({ x: parseIso(p.d).getTime(), y: p.m })), cls: 'trend', dots: true }], height: 110, yFmt: (v) => num(v, 0), xFmt: (x) => new Date(x).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) })}
      <p class="muted tiny">Bad stretch? Look at sleep and training on those days — they move together.</p>
    </section>`;
}

export default {
  render(data) {
    const start = startDate(data);
    return html`
      <header class="page-head">
        <p class="eyebrow">Day ${daysBetween(start, today()) + 1} of the comeback</p>
        <h1 class="display">Data</h1>
      </header>
      ${reviewCard(data)}
      <section class="card">
        <p class="eyebrow">Consistency · 12 weeks</p>
        ${heatmap(data)}
      </section>
      ${bodyCard(data)}
      ${trainingCard(data)}
      ${nutritionCard(data)}
      ${moodCard(data)}
    `;
  },
  actions: {
    'week-shift'(el) {
      const next = addDays(ui.week || weekStart(today()), Number(el.dataset.d));
      ui.week = next > weekStart(today()) ? null : next;
      refresh();
    },
    'pick-ex'(el) { ui.exId = el.value; refresh(); },
    waist(el) {
      const d0 = today();
      const v = parseFloat(String(el.value).replace(',', '.'));
      mutate(`body.${d0}`, (d) => {
        if (!v) { if (d.body[d0]) delete d.body[d0].waist; return; }
        (d.body[d0] ||= {}).waist = v;
      });
    },
  },
};
