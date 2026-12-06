/* NEON BEAT — service worker (오프라인 · 홈 화면 앱)
   셸(index.html · manifest · 아이콘)은 설치 때 받아 두고,
   음원(audio/*.mp3)은 처음 재생할 때 받아서 캐시한다 (한 번 들은 곡은 오프라인에서도 재생). */
const CACHE = 'neonbeat-9f9a5ef252';   /* 빌드마다 바뀐다 — 새 배포를 올리면 옛 캐시는 activate 에서 지워진다 */
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function cacheable(url) {
  return /\.(mp3|json|png|webmanifest|css|js|html)$/.test(url.pathname) || url.pathname.endsWith('/');
}

function put(req, res) {
  try {
    const copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
  } catch (err) {}
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;          /* 브로커(MQTT) 등은 건드리지 않는다 */

  /* 페이지(document)는 네트워크 우선 — 새로 배포한 index.html 이 바로 열리고,
     오프라인이면 마지막으로 받아 둔 셸로 연다. 나머지 자산(음원·아이콘)은 캐시 우선. */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) put(req, res);
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || caches.match('./') || new Response('', { status: 504, statusText: 'offline' });
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && cacheable(url)) put(req, res);
        return res;
      });
    })
  );
});
