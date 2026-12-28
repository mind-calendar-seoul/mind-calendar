// 인터넷이 없어도 앱이 열리게 하는 파일. 항상 새 버전을 먼저 받고, 안 되면 저장해 둔 것을 씁니다.
const CACHE = 'mindcal-shell';
const FILES = ['./', 'css/style.css', 'js/version.js', 'js/config.js', 'js/faces.js', 'js/data.js', 'js/rules.js', 'js/extras.js', 'js/sync.js', 'js/app.js', 'manifest.webmanifest', 'icons/app-192.png', 'icons/app-512.png', 'icons/app-mask-512.png', 'icons/app-180.png', 'icons/logo.png', 'guide/1.jpg', 'guide/2.jpg', 'guide/3.jpg', 'guide/4.jpg', 'guide/5.jpg'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); }
    return res;
  }).catch(async () => await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? caches.match('./') : Response.error())));
});
