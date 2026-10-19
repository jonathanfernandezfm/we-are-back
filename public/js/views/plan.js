import { mutate, api } from '../store.js';
import { refresh } from '../bus.js';
import { html, icon, toast, openSheet, closeSheet, confirmSheet, formData } from '../ui.js';
import { today, weekdayKey, WEEK, WEEK_LABEL, toMinutes, fmtMinutes, fmtDuration, nowMinutes, uid } from '../lib.js';
import { pushSupported, hasPush, enablePush, disablePush, testPush, isIos, isStandalone } from '../reminders.js';

const ui = { day: null };
const KINDS = { gym: 'Gym', meal: 'Meal', work: 'Work', move: 'Movement', body: 'Body', sleep: 'Sleep', routine: 'Routine' };
const selDay = () => ui.day || weekdayKey(today());

function itemsFor(data, wd) {
  return (data.schedule || [])
    .filter((i) => i.days?.includes(wd))
    .map((i) => ({ ...i, start: toMinutes(i.time), end: toMinutes(i.time) + (Number(i.durationMin) || 0) }))
    .sort((a, b) => a.start - b.start);
}

function gymBlock(items) {
  const gym = items.filter((i) => i.kind === 'gym' && i.enabled !== false);
  if (!gym.length) return null;
  const start = Math.min(...gym.map((i) => i.start));
  const end = Math.max(...gym.map((i) => i.end));
  return { start, end, total: end - start };
}

function itemForm(item) {
  const i = item || { label: '', time: '12:00', durationMin: 30, days: [weekdayKey(today())], alarmMin: 0, note: '', kind: 'routine', enabled: true };
  return html`
    <form class="form" data-submit="item-save">
      <input type="hidden" name="id" value="${item?.id || ''}">
      <label class="field"><span>What</span><input name="label" required value="${i.label}"></label>
      <div class="grid-3">
        <label class="field"><span>Start</span><input name="time" type="time" value="${i.time}" required></label>
        <label class="field"><span>Minutes</span><input name="durationMin" type="number" inputmode="numeric" value="${i.durationMin}"></label>
        <label class="field"><span>Alert before</span><input name="alarmMin" type="number" inputmode="numeric" value="${i.alarmMin ?? ''}" placeholder="none"></label>
      </div>
      <div class="field"><span>Days</span>
        <div class="day-chips">${WEEK.map((w) => html`<label class="day-chip"><input type="checkbox" name="days" value="${w}" ${i.days.includes(w) ? 'checked' : ''}><span>${WEEK_LABEL[w]}</span></label>`)}</div>
      </div>
      <label class="field"><span>Type</span><select name="kind">${Object.entries(KINDS).map(([v, l]) => html`<option value="${v}" ${i.kind === v ? 'selected' : ''}>${l}</option>`)}</select></label>
      <label class="field"><span>Note on the alert</span><input name="note" value="${i.note}"></label>
      <label class="check-inline"><input type="checkbox" name="enabled" ${i.enabled !== false ? 'checked' : ''}> Active</label>
      <div class="row gap mt">
        ${item ? html`<button type="button" class="btn danger" data-act="item-delete" data-id="${item.id}">${icon('trash')}</button>` : ''}
        <button class="btn primary grow" type="submit">Save</button>
      </div>
    </form>`;
}

async function fillAlerts() {
  const box = document.getElementById('alerts-state');
  const cal = document.getElementById('cal-url');
  if (box) {
    let msg, actions;
    if (!pushSupported()) {
      msg = isIos() && !isStandalone()
        ? 'On iPhone, push only works from the Home Screen app: tap Share → Add to Home Screen, open it from the icon, then come back here.'
        : 'This browser does not support push. Use the calendar subscription below.';
      actions = '';
    } else if (await hasPush()) {
      msg = 'Push is ON for this device. Alarms + nudges arrive even with the phone locked.';
      actions = '<button class="btn ghost" data-act="push-test">Send test</button><button class="btn ghost" data-act="push-off">Turn off</button>';
    } else {
      msg = 'Push is OFF on this device.';
      actions = '<button class="btn primary" data-act="push-on">Enable notifications</button>';
    }
    box.innerHTML = `<p class="small">${msg}</p><div class="row gap-s wrap mt-s">${actions}</div>`;
  }
  if (cal && !cal.dataset.loaded) {
    try {
      const { path } = await api('GET', '/api/calendar');
      const url = location.origin + path;
      cal.dataset.loaded = '1';
      cal.value = url;
      document.getElementById('cal-webcal').href = url.replace(/^https?:/, 'webcal:');
      document.getElementById('cal-download').href = path;
    } catch { cal.value = 'Unavailable offline'; }
  }
}

export default {
  render(data) {
    const wd = selDay();
    const items = itemsFor(data, wd);
    const block = gymBlock(items);
    const isToday = wd === weekdayKey(today());
    const now = nowMinutes();
    let nowPlaced = !isToday;
    return html`
      <header class="page-head">
        <p class="eyebrow">Structure beats motivation</p>
        <h1 class="display">Plan</h1>
      </header>

      <div class="day-tabs">${WEEK.map((w) => html`<button class="${w === wd ? 'on' : ''} ${w === weekdayKey(today()) ? 'is-today' : ''}" data-act="pick-day" data-day="${w}">${WEEK_LABEL[w]}</button>`)}</div>

      ${block ? html`
        <section class="card gym-block ${block.total > 120 ? 'bad' : ''}">
          <p class="eyebrow">Gym block ${fmtMinutes(block.start)} → ${fmtMinutes(block.end)}</p>
          <div class="row between"><h3>${fmtDuration(block.total)} door to door</h3><span class="pill ${block.total <= 120 ? 'good' : 'bad'}">${block.total <= 120 ? 'within 2h' : 'over 2h'}</span></div>
          <p class="muted small">Commute + session (${data.routine.sessionBudgetMin} min budget) + shower.</p>
        </section>` : ''}

      <section class="timeline">
        ${items.map((i) => {
          let marker = '';
          if (!nowPlaced && i.start > now) { nowPlaced = true; marker = html`<div class="now-line"><span>${fmtMinutes(now)}</span></div>`; }
          const live = isToday && now >= i.start && now < i.end;
          return html`${marker}
          <button class="tl-item k-${i.kind} ${i.enabled === false ? 'off' : ''} ${live ? 'live' : ''} ${isToday && i.end <= now ? 'past' : ''}" data-act="item-edit" data-id="${i.id}">
            <span class="tl-time mono">${i.time}<small>${i.durationMin ? fmtMinutes(i.end) : ''}</small></span>
            <span class="tl-body"><b>${i.label}</b><small>${i.durationMin ? fmtDuration(i.durationMin) : ''}${i.alarmMin !== '' && i.alarmMin != null ? html` · ${icon('bell')} ${i.alarmMin ? `${i.alarmMin} min before` : 'at start'}` : ''}</small></span>
          </button>`;
        })}
        ${!nowPlaced ? html`<div class="now-line"><span>${fmtMinutes(now)}</span></div>` : ''}
      </section>
      <button class="btn ghost block" data-act="item-edit">${icon('plus')} Add to schedule</button>

      <section class="card mt">
        <p class="eyebrow">${icon('bell')} Alerts on this phone</p>
        <div id="alerts-state"><p class="muted small">Checking…</p></div>
        <p class="muted tiny mt-s">Push also sends accountability nudges: training not logged by ${data.settings.trainNudgeTime}, food log incomplete by ${data.settings.foodNudgeTime}.</p>
      </section>

      <section class="card">
        <p class="eyebrow">Phone calendar (alarms backup)</p>
        <p class="small">Subscribe once and every block above appears in your calendar app with its alarm — and updates when you change it here.</p>
        <input id="cal-url" class="mono small" readonly value="Loading…">
        <div class="row gap-s wrap mt-s">
          <a id="cal-webcal" class="btn primary" href="#">Subscribe</a>
          <button class="btn ghost" data-act="cal-copy">${icon('copy')} Copy URL</button>
          <a id="cal-download" class="btn ghost" href="#" download="we-are-back.ics">Download .ics</a>
        </div>
        <p class="muted tiny mt-s">iPhone: Settings → Calendar → Accounts → Add Subscribed Calendar, and switch “Remove Alerts” OFF. Google Calendar ignores alerts in subscribed calendars, so on Android use push or set default notifications for the calendar. Keep this URL private.</p>
      </section>
    `;
  },

  mounted() { fillAlerts(); },

  actions: {
    'pick-day'(el) { ui.day = el.dataset.day === weekdayKey(today()) ? null : el.dataset.day; refresh(); },
    'item-edit'(el, _, data) {
      const item = el.dataset.id ? data.schedule.find((i) => i.id === el.dataset.id) : null;
      openSheet(item ? 'Edit block' : 'New block', itemForm(item));
    },
    'item-save'(form) {
      const f = formData(form);
      const days = [].concat(f.days || []);
      if (!days.length) return toast('Pick at least one day.');
      mutate('schedule', (d) => {
        const item = {
          id: f.id || uid('s'), label: f.label.trim(), time: f.time, durationMin: Number(f.durationMin) || 0,
          days: WEEK.filter((w) => days.includes(w)), alarmMin: f.alarmMin === '' ? null : Number(f.alarmMin),
          note: f.note.trim(), kind: f.kind, enabled: f.enabled === 'on',
        };
        const i = d.schedule.findIndex((x) => x.id === item.id);
        if (i >= 0) d.schedule[i] = item; else d.schedule.push(item);
      });
      closeSheet();
      toast('Schedule updated. Calendar follows within a few hours.');
    },
    'item-delete'(el) {
      confirmSheet('Remove this block?', 'Its alarm goes with it.', 'Remove', () => {
        mutate('schedule', (d) => { d.schedule = d.schedule.filter((i) => i.id !== el.dataset.id); });
      });
    },
    async 'push-on'() {
      try { await enablePush(); toast('Notifications on. No excuses now.', 'good'); } catch (e) { toast(e.message); }
      fillAlerts();
    },
    async 'push-off'() { await disablePush().catch(() => {}); toast('Push off for this device.'); fillAlerts(); },
    async 'push-test'() {
      try {
        const { results } = await testPush();
        toast(results.some((r) => r === 201 || r === 200) ? 'Sent — check your notifications.' : `Push service replied: ${results.join(', ')}`);
      } catch (e) { toast(e.message); }
    },
    async 'cal-copy'() {
      const v = document.getElementById('cal-url').value;
      try { await navigator.clipboard.writeText(v); toast('Calendar URL copied.'); } catch { toast('Copy blocked — long-press the field instead.'); }
    },
  },
};
