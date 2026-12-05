var C = 'nt-v3';
var ASSETS = ['./manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './icon-180.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(C).then(function (c) { return c.addAll(ASSETS); }).catch(function(){}).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  var u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return;
  // HTML/navigation: always try the network first, fall back to cache offline.
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0 || u.pathname === '/' || u.pathname === '/index.html' || u.pathname === '/sw.js') {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(function (res) {
      var cp = res.clone();
      caches.open(C).then(function (c) { c.put('/index.html', cp); });
      return res;
    }).catch(function () { return caches.match('/index.html').then(function (r) { return r || caches.match('./index.html'); }); }));
    return;
  }
  // Static assets: cache first.
  e.respondWith(caches.match(req).then(function (r) {
    return r || fetch(req).then(function (res) {
      var cp = res.clone();
      caches.open(C).then(function (c) { c.put(req, cp); });
      return res;
    });
  }));
});
