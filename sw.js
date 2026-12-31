// 앱 화면은 미리 저장, 목록(json)은 새것 우선, 사진은 한 번 받으면 저장해 두고 씀
const V = 'costco-v11';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'firebase-config.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'costco-img').map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/img/')) {
    e.respondWith(caches.open('costco-img').then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
  // 화면·목록은 항상 새로 받아 봄(브라우저 캐시 무시), 인터넷이 없으면 저장본
  e.respondWith(fetch(u.href, { cache: 'no-cache' }).then(res => { if (res.ok) caches.open(V).then(c => c.put(e.request, res.clone())); return res; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

// 12/02 새 할인 알림: PC 도구가 Firebase로 보낸 알림(data: title·body·url)을 화면에 띄움
self.addEventListener('push', e => {
  let p = {}; try { p = e.data ? e.data.json() : {}; } catch (_) {}
  const d = p.data || {}, n = p.notification || {};
  const title = d.title || n.title || '엄마의 코스트코 할인노트';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || n.body || '새 할인 목록이 올라왔어요', icon: 'icon-192.png', tag: d.tag || 'costco-week', renotify: true,
    data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.startsWith(self.registration.scope) && 'focus' in c) { c.navigate && c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
