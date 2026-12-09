/* Lemon Ear service worker: keeps the app itself available offline.
   Only the app's own files are cached. Lesson audio, dictionary lookups and fonts
   come from other sites and always go straight to the network. */
const IS_BETA = /\/beta\/$/.test(new URL(self.registration.scope).pathname);
const VERSION = (IS_BETA ? "beta-" : "") + "lemon-ear-v75";
const SHELL = [
  "./", "index.html", "css/app.css", "js/app1.js", "js/app2.js", "js/app3.js", "js/book.js", "js/book2.js",
  "manifest.webmanifest", "icons/favicon.svg", "icons/apple-touch-icon.png",
  "icons/icon-192.png", "icons/icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k.includes("lemon-ear") && k.startsWith("beta-") === IS_BETA).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Audio goes straight to the network: iPhone Safari asks for byte ranges and fails to play media answered by the service worker.
  if (req.headers.has("range") || req.destination === "audio" || /\.(mp3|m4a|wav|aac)$/i.test(url.pathname)) return;
  // Network first (and past the browser cache), so a new version shows up on the next open; cached copy when offline.
  e.respondWith(
    fetch(req, { cache: "no-cache" })
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then(hit => hit || (req.mode === "navigate" ? caches.match("index.html") : undefined)))
  );
});
