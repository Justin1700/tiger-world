/* TIGER WORLD — minimal, safe service worker.
   Network-first pass-through: online requests always get fresh files from the server,
   and successful same-origin GET responses are kept as a best-effort offline copy.
   Any cache failure is ignored so the game never breaks because of caching. */
var TW_CACHE = 'tiger-world-runtime-v1';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== TW_CACHE; }).map(function (k) { return caches.delete(k); }));
    }).catch(function () {}).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    fetch(req).then(function (res) {
      try {
        if (res && res.ok && new URL(req.url).origin === self.location.origin) {
          var copy = res.clone();
          caches.open(TW_CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
        }
      } catch (e) {}
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || Response.error();
      });
    })
  );
});
