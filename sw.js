/* Cyclic service worker — makes the app work with no connection at all.
   Cache-first: once the page has loaded once, it never needs the network again. */
const CACHE = "cyclic-v1";
const ASSETS = ["./", "./index.html"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then(hit => {
      if (hit) {
        // refresh the copy in the background so a re-upload is picked up next launch
        fetch(e.request).then(r => { if (r && r.ok) caches.open(CACHE).then(c => c.put(e.request, r)); }).catch(() => {});
        return hit;
      }
      return fetch(e.request)
        .then(r => { if (r && r.ok) { const cl = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cl)); } return r; })
        .catch(() => caches.match("./index.html"));
    })
  );
});
