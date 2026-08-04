/* SKIN DOC — 최소 서비스워커
   전략: 네트워크 우선(network-first), 실패할 때만 캐시.
   캐시 우선으로 하면 index.html 을 고쳐 올려도 예전 화면이 계속 떠서
   팀이 수정하는 동안 "왜 안 바뀌지" 문제가 반복됩니다. */

const CACHE = 'skindoc-v1';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  e.respondWith(
    fetch(req)
      .then(res => {
        // 같은 도메인 응답만 캐시에 갱신 (폰트 CDN 등은 그대로 통과)
        if (res.ok && new URL(req.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then(hit => hit || caches.match('./index.html'))
      )
  );
});
