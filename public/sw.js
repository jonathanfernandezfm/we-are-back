// Network-first app shell cache (works offline at the gym) + push notifications.
const CACHE = 'wab-v1';
const SHELL = [
  '/', '/css/app.css', '/js/main.js', '/js/store.js', '/js/lib.js', '/js/ui.js', '/js/bus.js', '/js/timer.js',
  '/js/reminders.js', '/js/defaults.js', '/js/views/today.js', '/js/views/train.js', '/js/views/fuel.js',
  '/js/views/progress.js', '/js/views/plan.js', '/js/views/settings.js', '/icon.svg', '/icon-192.png', '/manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/cal/')) return;
  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      // Never cache redirects to /login: they would lock the offline shell behind a login page.
      if (res.ok && !res.redirected && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? '/' : req, copy));
      }
      return res;
    } catch {
      const cached = await caches.match(req.mode === 'navigate' ? '/' : req);
      return cached || Response.error();
    }
  })());
});

self.addEventListener('push', (event) => {
  let msg = { title: 'We Are Back', body: 'Time to move.' };
  try { msg = { ...msg, ...event.data.json() }; } catch { /* no payload */ }
  event.waitUntil(self.registration.showNotification(msg.title, {
    body: msg.body,
    tag: msg.tag,
    renotify: true,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200],
    data: { url: msg.url || '/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification.data?.url || '/';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) { await c.focus(); c.navigate?.(target); return; }
    }
    return self.clients.openWindow(target);
  })());
});
