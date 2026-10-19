// In-app reminders (while the app is open) + Web Push subscription management.
// Push is what fires when the phone is locked; the in-app layer is a fallback.
import { api } from './store.js';
import { toast } from './ui.js';
import { weekdayKey, today, toMinutes, nowMinutes } from './lib.js';

const fired = new Set();

export function startReminders(getData) {
  const check = async () => {
    const data = getData();
    if (!data) return;
    const date = today();
    const wd = weekdayKey(date);
    const now = nowMinutes();
    const pushOn = await hasPush();
    for (const item of data.schedule || []) {
      if (item.enabled === false || !item.days?.includes(wd)) continue;
      const at = toMinutes(item.time) - (Number(item.alarmMin) || 0);
      const key = `${date}|${item.id}`;
      if (at !== now || fired.has(key)) continue;
      fired.add(key);
      toast(`${item.label} — ${item.alarmMin ? `in ${item.alarmMin} min` : 'now'}`, 'alert');
      navigator.vibrate?.([300, 120, 300]);
      // Push already notifies when subscribed; avoid double alerts.
      if (!pushOn && window.Notification?.permission === 'granted') {
        const reg = await navigator.serviceWorker?.getRegistration();
        reg?.showNotification(item.label, { body: item.note || `Starts ${item.time}`, tag: item.id, icon: '/icon-192.png' });
      }
    }
  };
  check();
  setInterval(check, 20e3);
}

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export async function hasPush() {
  if (!pushSupported()) return false;
  const reg = await navigator.serviceWorker.getRegistration();
  return !!(await reg?.pushManager.getSubscription());
}

function keyToBytes(b64url) {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const bin = atob((b64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function enablePush() {
  if (!pushSupported()) throw new Error(isIos() ? 'On iPhone: Share → Add to Home Screen, then open the app from the icon and try again.' : 'This browser does not support push notifications.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications were blocked. Allow them in the browser/site settings.');
  const reg = await navigator.serviceWorker.ready;
  const { key } = await api('GET', '/api/push/key');
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(key) });
  return api('POST', '/api/push/subscribe', sub.toJSON());
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await api('POST', '/api/push/unsubscribe', { endpoint: sub.endpoint });
  await sub.unsubscribe();
}

export const testPush = () => api('POST', '/api/push/test');

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
