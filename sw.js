const VER = 'eva-fit-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Hanken+Grotesk:wght@400;500;700&display=swap';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VER);
  await c.addAll(CORE);
  try { await c.put(FONT_CSS, await fetch(FONT_CSS, { mode: 'no-cors' })); } catch (_) {}
  try {
    const css = await (await fetch(FONT_CSS)).text();
    for (const m of css.matchAll(/url\((https:[^)]+)\)/g)) {
      try { const f = await fetch(m[1]); if (f.ok) await c.put(m[1], f); } catch (_) {}
    }
  } catch (_) {}
  self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    if (r.mode === 'navigate') {
      e.respondWith(fetch(r).then(res => { caches.open(VER).then(c => c.put('./index.html', res.clone())); return res; })
        .catch(() => caches.match('./index.html', { ignoreSearch: true })));
      return;
    }
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {
      if (res.ok) caches.open(VER).then(c => c.put(r, res.clone()));
      return res;
    })));
    return;
  }
  if (FONT_HOSTS.includes(u.hostname)) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {
      caches.open(VER).then(c => c.put(r, res.clone()));
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }))));
  }
});
