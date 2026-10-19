// Rest timer: survives view changes, vibrates + beeps when rest is over.
import { html, icon } from './ui.js';

let endAt = 0;
let total = 0;
let label = '';
let raf = null;
let audio = null;

function beep() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime;
    [0, 0.18, 0.36].forEach((offset, i) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.frequency.value = i === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t + offset);
      g.gain.exponentialRampToValueAtTime(0.4, t + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.15);
      o.connect(g).connect(audio.destination);
      o.start(t + offset);
      o.stop(t + offset + 0.16);
    });
  } catch { /* audio unavailable */ }
}

function draw() {
  const el = document.getElementById('rest');
  if (!endAt) { el.classList.remove('show'); el.innerHTML = ''; return; }
  const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  const pct = total ? (1 - left / total) * 100 : 100;
  if (!el.firstChild) {
    el.innerHTML = html`
      <div class="rest-fill"></div>
      <div class="rest-row">
        <span class="rest-ic">${icon('timer')}</span>
        <div class="rest-main"><small class="rest-label"></small><b class="rest-time"></b></div>
        <button class="chip" data-act="rest-add">+30s</button>
        <button class="chip" data-act="rest-skip">Skip</button>
      </div>`.__html;
  }
  el.classList.add('show');
  el.classList.toggle('done', left === 0);
  el.querySelector('.rest-fill').style.width = `${pct}%`;
  el.querySelector('.rest-label').textContent = left === 0 ? 'Rest over — next set' : `Rest · ${label}`;
  el.querySelector('.rest-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (left === 0) {
    if (!el.dataset.fired) {
      el.dataset.fired = '1';
      navigator.vibrate?.([200, 100, 200, 100, 400]);
      beep();
      setTimeout(() => { if (endAt && Date.now() >= endAt) stopRest(); }, 6000);
    }
    return;
  }
  delete el.dataset.fired;
  raf = setTimeout(draw, 250);
}

export function startRest(seconds, name = '') {
  if (!seconds) return;
  // Unlock audio on the tap that starts the timer (iOS requirement).
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* noop */ }
  clearTimeout(raf);
  endAt = Date.now() + seconds * 1000;
  total = seconds;
  label = name;
  draw();
}

export function addRest(seconds) {
  if (!endAt) return;
  endAt = Math.max(endAt, Date.now()) + seconds * 1000;
  total += seconds;
  clearTimeout(raf);
  draw();
}

export function stopRest() {
  clearTimeout(raf);
  endAt = 0;
  draw();
}
