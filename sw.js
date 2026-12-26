/* Arduino Lab: игра открывается и без интернета. Сначала пробуем свежую версию с сайта, не вышло за 4 секунды: берём сохранённую. */
const CACHE = 'arduino-lab-558769da3e';
const FILES = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
const HOME = new URL('./', self.location).href;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // на этом адресе могут жить и другие сайты команды: чужие сохранения не трогаем
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('arduino-lab-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function page(e) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(HOME);
  const fresh = fetch(e.request).then(async (r) => { if (r.ok) await cache.put(HOME, r.clone()); return r; });
  if (!saved) return fresh;
  e.waitUntil(fresh.catch(() => undefined));
  const late = new Promise((ok) => setTimeout(() => ok(saved.clone()), 4000));
  return Promise.race([fresh.then((r) => (r.ok ? r : saved.clone())).catch(() => saved.clone()), late]);
}

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') { if (url.pathname === new URL(HOME).pathname || url.pathname.endsWith('/index.html')) e.respondWith(page(e)); return; }
  if (FILES.some((f) => new URL(f, HOME).href === url.href)) e.respondWith(caches.match(request).then((r) => r || fetch(request)));
});
