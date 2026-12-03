/* FinSight farmer app: keeps the bundled voice clips on the phone so they still play without a connection after a reload.
   Only /farmer/audio/*.mp3 is cached; nothing else is intercepted. */
var C = "finsight-farmer-audio-v1";
var FILES = ["audio/offline-103.mp3", "audio/offline-142.mp3", "audio/oxygen-103.mp3", "audio/oxygen-142.mp3"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (!/\/farmer\/audio\/[^/]+\.mp3$/.test(u.pathname)) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request); }));
});
