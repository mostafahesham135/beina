var CACHE = 'beina-v14';
var MEDIA = 'beina-media-v1';
var SHELL = ['./', 'index.html', 'app.js?v=45', 'manifest.webmanifest', 'v3.js', 'perf3.js', 'first3.js', 'look3.js', 'rel3.js', 'sell3.js', 'joy3.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () { return null; });
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== MEDIA; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function isMedia(u) {
  return u.pathname.indexOf('/storage/v1/object/sign/media/') >= 0 ||
    u.pathname.indexOf('/storage/v1/object/public/media/') >= 0;
}
function trim(c) {
  return c.keys().then(function (ks) {
    if (ks.length <= 400) return;
    return Promise.all(ks.slice(0, 120).map(function (k) { return c.delete(k); }));
  }).catch(function () {});
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // الصور والفويس: كاش على الجهاز بمفتاح من غير التوكن، فبتفضل موجودة بعد ما اللينك ينتهي
  if (isMedia(url)) {
    var key = new Request(url.origin + url.pathname);
    e.respondWith(caches.open(MEDIA).then(function (c) {
      return c.match(key).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.status === 200) { var cp = res.clone(); c.put(key, cp).then(function () { trim(c); }).catch(function () {}); }
          return res;
        }).catch(function () { return hit || Response.error(); });
      });
    }));
    return;
  }

  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return caches.match(req).then(function (hit) { return hit || caches.match('index.html'); }); })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) {
        fetch(req).then(function (res) { if (res && res.status === 200) caches.open(CACHE).then(function (c) { c.put(req, res); }); }).catch(function () {});
        return hit;
      }
      return fetch(req).then(function (res) {
        if (res && res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return caches.match('index.html'); });
    })
  );
});

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data.json(); } catch (err) {}
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    cs.forEach(function (c) { c.postMessage({ type: 'beina-push', data: d }); });
  }));
  e.waitUntil(self.registration.showNotification(d.title || 'بينا', {
    body: d.body || 'رسالة جديدة',
    dir: 'rtl', lang: 'ar', tag: 'beina-' + (d.id || Date.now()),
    data: d, silent: true, vibrate: [], renotify: false, requireInteraction: false
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if (cs[i].url.indexOf('/beina/') >= 0) return cs[i].focus(); }
    return clients.openWindow('./');
  }));
});
