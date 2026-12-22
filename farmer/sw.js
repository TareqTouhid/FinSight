/* FinSight farmer app: keeps the bundled voice clips on the phone so they still play without a connection after a reload.
   Only /farmer/audio/*.mp3 is cached; nothing else is intercepted. */
var C = "finsight-farmer-audio-v3";
var FILES = ["audio/do_warn-bn.mp3", "audio/do_warn-en.mp3", "audio/do_crit_aer-bn.mp3", "audio/do_crit_aer-en.mp3", "audio/do_crit-bn.mp3", "audio/do_crit-en.mp3", "audio/heat_do-bn.mp3", "audio/heat_do-en.mp3", "audio/do_better-bn.mp3", "audio/do_better-en.mp3", "audio/ph_low_warn-bn.mp3", "audio/ph_low_warn-en.mp3", "audio/ph_low_crit-bn.mp3", "audio/ph_low_crit-en.mp3", "audio/ph_high_warn-bn.mp3", "audio/ph_high_warn-en.mp3", "audio/ph_high_crit-bn.mp3", "audio/ph_high_crit-en.mp3", "audio/t_low_warn-bn.mp3", "audio/t_low_warn-en.mp3", "audio/t_low_crit-bn.mp3", "audio/t_low_crit-en.mp3", "audio/t_high_warn-bn.mp3", "audio/t_high_warn-en.mp3", "audio/t_high_crit-bn.mp3", "audio/t_high_crit-en.mp3", "audio/off_urgent_do-bn.mp3", "audio/off_urgent_do-en.mp3", "audio/off_urgent-bn.mp3", "audio/off_urgent-en.mp3", "audio/dev_off-bn.mp3", "audio/dev_off-en.mp3", "audio/phone_off-bn.mp3", "audio/phone_off-en.mp3"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /^finsight-farmer-audio-/.test(k) && k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (!/\/farmer\/audio\/[^/]+\.mp3$/.test(u.pathname)) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request); }));
});
