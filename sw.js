var C = 'nt-2.54';
var ASSETS = ['./manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './icon-180.png', './badge-96.png', './badge-72.png', './logo-lockup.webp', './logo-square.webp', './logo-lockup-white.webp', './logo-square-white.webp', './f-ta400a.woff2', './f-ta400l.woff2', './f-ta500a.woff2', './f-ta500l.woff2', './f-ta700a.woff2', './f-ta700l.woff2', './f-sig.woff2'];
self.addEventListener('install', function (e) {
  try { self.skipWaiting(); } catch (err) {}
  e.waitUntil(caches.open(C).then(function (c) { return c.addAll(ASSETS); }).catch(function(){}));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) {
  if (e.data === 'SKIP_WAITING') { self.skipWaiting(); }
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

function saveAlert(rec) {
  try {
    var r = indexedDB.open('insur_alerts', 1);
    r.onupgradeneeded = function () { var db = r.result; if (!db.objectStoreNames.contains('alerts')) db.createObjectStore('alerts', { keyPath: 'id', autoIncrement: true }); };
    r.onsuccess = function () {
      var db = r.result;
      try {
        var tx = db.transaction('alerts', 'readwrite'), st = tx.objectStore('alerts');
        st.add(rec);
        st.count().onsuccess = function (e) {
          var n = e.target.result || 0;
          if (n > 120) { var c = st.openCursor(); c.onsuccess = function (ev) { var cur = ev.target.result; if (cur && n-- > 120) { cur.delete(); cur.continue(); } }; }
        };
        tx.oncomplete = function () { db.close(); };
      } catch (e) { db.close(); }
    };
  } catch (e) {}
}

try {
  importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:'AIzaSyAnx3p9f36dbnazyz0BxIR_ki2M61L5_5o',authDomain:'insur-notices.firebaseapp.com',projectId:'insur-notices',storageBucket:'insur-notices.firebasestorage.app',messagingSenderId:'1059451294294',appId:'1:1059451294294:web:f9084554b1eb9611a4a1f7'});
  var messaging = firebase.messaging();
  messaging.onBackgroundMessage(function (payload) {
    var n = (payload && payload.notification) || {};
    var d = (payload && payload.data) || {};
    try { var bn = Number(d.badge || 0); if (navigator.setAppBadge) { if (bn > 0) navigator.setAppBadge(bn); else navigator.clearAppBadge && navigator.clearAppBadge(); } } catch (e) {}
    var base = self.registration.scope;
    var aid = 'a' + Date.now() + Math.random().toString(36).slice(2, 6);
    try { saveAlert({ id: aid, ts: Date.now(), title: n.title || 'إخطارات التأمين', body: n.body || '', no: String(d.no || ''), url: d.url || './' }); } catch (e) {}
    var deep = new URL('./?a=' + aid + (d.no ? '&n=' + encodeURIComponent(d.no) : ''), base).href;
    self.registration.showNotification(n.title || 'إخطارات التأمين', {
      body: n.body || '',
      icon: new URL('icon-192.png', base).href,
      badge: new URL('badge-96.png', base).href,
      dir: 'rtl',
      lang: 'ar',
      tag: 'insur-' + (d.tag || (Date.now() + '-' + Math.random().toString(36).slice(2, 8))),
      renotify: true,
      data: { url: deep, aid: aid, no: String(d.no || '') }
    });
    // FCM SDK auto-displays the 'notification' payload too; close that copy so the user gets exactly one.
    var kill = function () {
      return self.registration.getNotifications().then(function (list) {
        list.forEach(function (x) { try { if (x.data && x.data.FCM_MSG) x.close(); } catch (_) {} });
      }).catch(function () {});
    };
    kill();
    setTimeout(kill, 350);
    setTimeout(kill, 1200);
  });
} catch (e) {}

self.addEventListener('notificationclick', function (e) {
  try { e.notification.close(); } catch (_) {}
  var base = self.registration.scope;
  var data = e.notification.data || {};
  var u = data.url || './?a=';
  var target = new URL(u, base).href;
  var myTag = String(e.notification.tag || '');
  var myNo = String(data.no || '');
  var myAid = String(data.aid || '');
  // Close only this notification and its duplicates for the same notice; leave other unread alerts alone.
  var clearDup = self.registration.getNotifications().then(function (list) {
    (list || []).forEach(function (x) {
      var d = x.data || {};
      var same = (myTag && String(x.tag || '') === myTag) ||
                 (myNo && String(d.no || '') === myNo) ||
                 (myAid && String(d.aid || '') === myAid);
      if (same) { try { x.close(); } catch (_) {} }
    });
  }).catch(function () {});
  e.waitUntil(clearDup.then(function () {
    return clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c.url && c.url.indexOf(base) === 0) {
          var msg = { type: 'insOpenAlert', url: target, aid: data.aid || '', no: data.no || '' };
          return Promise.resolve(c.focus()).then(function () { try { c.postMessage(msg); } catch (_) {} });
        }
      }
      return clients.openWindow(target);
    });
  }));
});
