/* العمل دون إنترنت: الواجهة تُحفظ عند التثبيت، والأصوات والخطوط تُحفظ عند أول استخدام */
const VER = 'nour-v2';
const SHELL = ['./', 'index.html', 'css/style.css?v=2', 'js/data.js?v=2', 'js/speech.js?v=2', 'js/writing.js?v=2', 'js/store.js?v=2', 'js/app.js?v=2',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-180.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VER && k !== 'nour-media-2').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // الأصوات والخطوط: من الذاكرة أولاً
  if (url.pathname.includes('/audio/') || url.hostname.includes('fonts.g')) {
    e.respondWith(caches.open('nour-media-2').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }
  // الواجهة: الشبكة أولاً ثم الذاكرة (لتصل التحديثات بسرعة)
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put(req, cp)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: false }).then(r => r || caches.match('index.html'))));
  }
});
