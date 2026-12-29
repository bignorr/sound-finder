// Sound Finder service worker: caches the app shell so it opens with no signal.
const CACHE = "sound-finder-v43";
const SHELL = ["./", "./index.html", "./family.html", "./series.html", "./sonance.html", "./brands.html", "./theme.js", "./sales.js", "./arch.js", "./subs.js", "./bars.js", "./bundles.js", "./data.js", "./images.js", "./app.css", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Network first for the page itself (so updates land), cache fallback offline.
// Cache first for fonts and icons, filled on first use.
self.addEventListener("fetch", function (e) {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const isShell = url.origin === self.location.origin && (url.pathname.endsWith("/") || url.pathname.endsWith(".html") || url.pathname.endsWith("app.css") || url.pathname.endsWith(".js") || url.pathname.endsWith("manifest.webmanifest"));
  if (isShell) {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); } return res; // an error page never replaces the saved copy
    }).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || (req.mode === "navigate" ? caches.match("./index.html") : Response.error()); }); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return Response.error(); });
  }));
});
