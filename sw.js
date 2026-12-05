var C = 'nt-v6';
var ASSETS = ['./manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './icon-180.png', './logo-lockup.png', './logo-square.png', './logo-lockup-white.png', './logo-square-white.png'];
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
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0 || u.pathname === '/' || u.pathname === '/index.html' || u.pathname === '/sw.js') {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(function (res) {
      var cp = res.clone();
      caches.open(C).then(function (c) { c.put('/index.html', cp); });
      return res;
    }).catch(function () { return caches.match('/index.html').then(function (r) { return r || caches.match('./index.html'); }); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (r) {
    return r || fetch(req).then(function (res) {
      var cp = res.clone();
      caches.open(C).then(function (c) { c.put(req, cp); });
      return res;
    });
  }));
});

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data.json(); } catch (_) { try { d = { notification: { body: e.data.text() } }; } catch (__) { d = {}; } }
  var n = d.notification || {};
  var data = d.data || {};
  var base = self.registration.scope;
  var title = n.title || 'إخطارات التأمين';
  var body = n.body || '';
  var link = (d.fcmOptions && d.fcmOptions.link) || data.url || './';
  e.waitUntil(self.registration.showNotification(title, {
    body: body,
    icon: new URL('icon-192.png', base).href,
    badge: new URL('icon-192.png', base).href,
    dir: 'rtl',
    lang: 'ar',
    tag: 'insur-' + Date.now(),
    renotify: true,
    data: { url: link }
  }));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var base = self.registration.scope;
  var u = (e.notification.data && e.notification.data.url) || './';
  var target = new URL(u, base).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(base) === 0) { try { list[i].focus(); } catch (_) {} return; }
    }
    return clients.openWindow(target);
  }));
});
