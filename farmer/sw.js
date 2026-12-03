/* FinSight farmer app: keeps the bundled voice clips on the phone so they still play without a connection after a reload.
   Only /farmer/audio/*.mp3 is cached; nothing else is intercepted. */
var C = "finsight-farmer-audio-v2";
var FILES = ["audio/dev_off-103.mp3", "audio/dev_off-142.mp3", "audio/do2-103.mp3", "audio/do2-142.mp3", "audio/do3-103.mp3", "audio/do3-142.mp3", "audio/do_better-103.mp3", "audio/do_better-142.mp3", "audio/ph3-103.mp3", "audio/ph3-142.mp3", "audio/ph_high-103.mp3", "audio/ph_high-142.mp3", "audio/ph_low-103.mp3", "audio/ph_low-142.mp3", "audio/t_high2-103.mp3", "audio/t_high2-142.mp3", "audio/t_high3-103.mp3", "audio/t_high3-142.mp3", "audio/t_low2-103.mp3", "audio/t_low2-142.mp3", "audio/t_low3-103.mp3", "audio/t_low3-142.mp3"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /^finsight-farmer-audio-/.test(k) && k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (!/\/farmer\/audio\/[^/]+\.mp3$/.test(u.pathname)) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request); }));
});
