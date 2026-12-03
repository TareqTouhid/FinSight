/* FinSight setup registry (demo only). The admin registers farmers, creates ponds under a farmer and installs devices on a pond.
   Everything is kept in this browser (localStorage) and announced to the other pages with BroadcastChannel, like the rest of the simulator.
   There is no backend and no real sign-in: the "Google" sign-in is a simulated screen, labelled as a demo.

   A "device" is a monitoring node of the shared engine (pond.nodes). The FIRST device of a pond is its main device (hub: oxygen, pH, temperature, EC);
   later devices are extra sensors (temperature and EC; they also raise their own offline / battery / tamper / sensor-check alerts).
   Seeded ponds get a device name, side, demo coordinates and a demo photo derived from the node's position, so every alert can say where it came from.
   Load this file after data/data.js and before core/sim-core.js. It merges stored ponds into PG.PONDS so Core.init registers them. */
(function (g) {
  "use strict";
  var PG = g.PG; if (!PG || g.FinSightSetup) return;
  var KEY = "finsight-setup-v1", SKEY = "finsight-admin-session", me = Math.random().toString(36).slice(2), bc = null, subs = [];

  var SIDES = [["north", "North"], ["south", "South"], ["east", "East"], ["west", "West"], ["inlet", "Inlet"], ["outlet", "Outlet"], ["centre", "Centre"]];
  var SIDEXY = { north: [.5, .16], south: [.5, .84], east: [.84, .5], west: [.16, .5], inlet: [.2, .25], outlet: [.8, .75], centre: [.5, .5] };
  var SIDEOFF = { north: [.00045, 0], south: [-.00045, 0], east: [0, .00045], west: [0, -.00045], inlet: [.0003, -.0003], outlet: [-.0003, .0003], centre: [0, 0] };
  var NAMES = ["Main sensor", "Corner sensor", "Inlet sensor", "Outlet sensor", "Aerator-side sensor", "Feeding-point sensor", "Deep-end sensor"];
  var DEMO = [
    { name: "Rahima Begum", phone: "01712345601", village: "Char Ishwardia", district: "Mymensingh" },
    { name: "Abdul Malek", phone: "01812345602", village: "Sonakhali", district: "Jashore" },
    { name: "Nurul Islam", phone: "01912345603", village: "Pirgonj", district: "Rangpur" },
    { name: "Salma Akter", phone: "01612345604", village: "Daudkandi", district: "Cumilla" },
    { name: "Kamal Hossain", phone: "01512345605", village: "Dumuria", district: "Khulna" },
    { name: "Jahanara Khatun", phone: "01312345606", village: "Shibganj", district: "Bogura" }
  ];
  var BD = { lat: [20.5, 26.7], lon: [88.0, 92.8] };

  function sideLabel(k) { for (var i = 0; i < SIDES.length; i++) if (SIDES[i][0] === k) return SIDES[i][1]; return ""; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function r5(x) { return Math.round(x * 1e5) / 1e5; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- registry ---------- */
  function empty() { return { v: 1, rev: 0, farmers: [], ponds: [], devices: [] }; }
  function read() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.farmers && s.ponds && s.devices) return s; } catch (e) {} return null; }
  var R = read() || empty(), mem = {}, warn = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(R)); warn = false; return; } catch (e) {}
    /* storage full: keep the photos of this tab in memory only and save everything else */
    try { var c = JSON.parse(JSON.stringify(R)); c.devices.forEach(function (d) { if (d.photo) { mem[d.id] = d.photo; d.photo = null; d.photoMem = true; } }); localStorage.setItem(KEY, JSON.stringify(c)); warn = true; } catch (e2) { warn = true; }
  }
  function post(kind) { try { bc && bc.postMessage({ from: me, kind: kind, rev: R.rev }); } catch (e) {} }
  function notify() { var C = g.FinSightCore; if (C && C.refreshLocal) C.refreshLocal(); subs.forEach(function (f) { try { f(); } catch (e) { if (g.console) console.error(e); } }); }

  /* ---------- seeded ponds: device meta derived from position ---------- */
  function nearestSide(x, y) {
    var best = "centre", bd = 9;
    SIDES.forEach(function (s) { var xy = SIDEXY[s[0]], d = (xy[0] - x) * (xy[0] - x) + (xy[1] - y) * (xy[1] - y); if (d < bd) { bd = d; best = s[0]; } });
    return best;
  }
  function seedName(n, side) {
    if (n.role === "hub") return "Main sensor";
    return side === "inlet" ? "Inlet sensor" : side === "outlet" ? "Outlet sensor" : "Corner sensor";
  }
  function enrich(p) {
    p.nodes.forEach(function (n) {
      if (n.name) return;
      n.side = n.role === "hub" ? "centre" : nearestSide(n.x, n.y);
      n.name = seedName(n, n.side);
      var o = SIDEOFF[n.side] || [0, 0];
      n.lat = r5(p.lat + o[0]); n.lon = r5(p.lon + o[1]);
      n.photo = null; n.photoKind = "demo";
    });
    if (!p.farmerId) p.farmerId = "F-S" + p.id.slice(3);
  }
  PG.PONDS.forEach(enrich);

  /* ---------- demo photo: a small drawn picture of the bank with the float on the chosen side (clearly a demo, never a real photo) ---------- */
  function demoPhoto(side, name) {
    var xy = SIDEXY[side] || SIDEXY.centre, cx = Math.round(40 + xy[0] * 160), cy = Math.round(58 + xy[1] * 80);
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7e6ee"/><stop offset="1" stop-color="#eef3e6"/></linearGradient></defs>' +
      '<rect width="240" height="180" fill="url(#a)"/><rect y="132" width="240" height="48" fill="#a9b98a"/><ellipse cx="120" cy="98" rx="98" ry="48" fill="#6fa3b4"/><ellipse cx="120" cy="98" rx="98" ry="48" fill="none" stroke="#456142" stroke-width="3"/>' +
      '<path d="M60 92q24-8 48 0t48 0" stroke="#fff" stroke-opacity=".55" stroke-width="2" fill="none"/>' +
      '<g transform="translate(' + cx + ' ' + cy + ')"><ellipse cx="0" cy="6" rx="11" ry="4" fill="#2b3a2a" fill-opacity=".35"/><rect x="-8" y="-6" width="16" height="12" rx="3" fill="#456142"/><rect x="-1" y="-20" width="2" height="14" fill="#2b3a2a"/><circle cx="0" cy="-22" r="3" fill="#E5E8CE" stroke="#2b3a2a"/></g>' +
      '<rect x="8" y="8" width="128" height="22" rx="6" fill="#fff" fill-opacity=".85"/><text x="16" y="23" font-family="sans-serif" font-size="12" fill="#26302a">' + esc(sideLabel(side) || "Pond") + " side · demo photo</text></svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  }
  function photoSrc(n) { return n.photo || mem[n.id] || demoPhoto(n.side, n.name); }
  function photoKind(n) { return n.photo || mem[n.id] ? (n.photoKind === "demo" ? "demo" : "uploaded") : "demo"; }

  /* ---------- farmers ---------- */
  function seededFarmers() {
    var o = [];
    PG.PONDS.forEach(function (p) { if (p.setup) return; o.push({ id: p.farmerId, name: p.farmer, phone: p.phone, village: p.upazila, district: p.district, seeded: true }); });
    return o;
  }
  function farmers() { return R.farmers.slice().reverse().concat(seededFarmers()); }
  function farmerById(id) { var a = farmers(); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function pondOf(id) { for (var i = 0; i < PG.PONDS.length; i++) if (PG.PONDS[i].id === id) return PG.PONDS[i]; return null; }
  /* ponds of a farmer: seeded ponds, registered ponds with devices (live in PG.PONDS) and registered ponds that have no device yet */
  function pondsOf(fid) {
    var o = [];
    PG.PONDS.forEach(function (p) { if (p.farmerId === fid) o.push({ id: p.id, name: p.name || p.id, p: p, rp: null }); });
    R.ponds.forEach(function (rp) { if (rp.farmer === fid && !pondOf(rp.id)) o.push({ id: rp.id, name: rp.name, p: null, rp: rp }); });
    return o;
  }

  /* ---------- validation ---------- */
  function cleanPhone(s) { return String(s || "").replace(/[\s\-()]/g, "").replace(/^\+?88/, ""); }
  function checkFarmer(o) {
    var e = {};
    if (!o.name || o.name.trim().length < 2) e.name = "Enter the farmer's name.";
    var ph = cleanPhone(o.phone);
    if (!/^01[3-9]\d{8}$/.test(ph)) e.phone = "Enter a Bangladesh mobile number, 11 digits starting with 01 (for example 01712345678).";
    if (!o.village || !o.village.trim()) e.village = "Enter the village.";
    if (!PG.DISTRICTS[o.district]) e.district = "Choose a district.";
    return e;
  }
  function checkPond(o) {
    var e = {}, a = parseFloat(o.acres);
    if (!o.name || !o.name.trim()) e.name = "Give the pond a name, for example Back pond.";
    if (!(a > 0) || a > 50) e.acres = "Enter the area in acres, more than 0 and at most 50.";
    if (!PG.MIXES.some(function (m) { return m.id === o.mix; })) e.mix = "Choose the species in the pond.";
    return e;
  }
  function inBD(lat, lon) { return lat >= BD.lat[0] && lat <= BD.lat[1] && lon >= BD.lon[0] && lon <= BD.lon[1]; }
  function checkDevice(o) {
    var e = {}, la = String(o.lat == null ? "" : o.lat).trim(), lo = String(o.lon == null ? "" : o.lon).trim();
    if (NAMES.indexOf(o.name) < 0) e.name = "Choose the device name.";
    if (!SIDEXY[o.side]) e.side = "Choose which side of the pond the device is on.";
    if (la || lo) {
      if (!la || !lo || isNaN(+la) || isNaN(+lo)) e.lat = "Enter both latitude and longitude, or leave both empty.";
      else if (!inBD(+la, +lo)) e.lat = "These coordinates are outside Bangladesh. Latitude 20.5 to 26.7, longitude 88.0 to 92.8.";
    }
    if (!o.photo) e.photo = "Add a photo of the device, or use a demo photo, so it is easy to find in the field.";
    return e;
  }
  function none(e) { return Object.keys(e).length === 0; }

  /* ---------- building ponds and nodes from the registry ---------- */
  function seedRand(k) { var s = (k * 2654435761) >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function buildPond(rp) {
    var f = farmerById(rp.farmer), k = R.ponds.indexOf(rp), rnd = seedRand(k + 7), mix = PG.MIXES.filter(function (m) { return m.id === rp.mix; })[0] || PG.MIXES[0];
    var c = PG.DISTRICTS[f.district], warnL = mix.warn, a = 1.6 + rnd() * .4, target = warnL + 1.2 + rnd() * 1.2;
    var stock = mix.main.map(function (s) { return { sp: s, role: "main", pct: Math.round(100 / mix.main.length) }; });
    return { id: rp.id, idx: 50 + k, farmer: f.name, farmerId: f.id, phone: f.phone, district: f.district, upazila: f.village, name: rp.name, setup: true,
      lon: r5(c.lon + (rnd() - .5) * .3), lat: r5(c.lat + (rnd() - .5) * .25), acres: rp.acres, depth: rp.depth || 1.5, aerator: false,
      mix: mix.id, mixName: mix.name, warn: mix.warn, crit: mix.crit, stock: stock, nodes: [], plan: "normal", wave: "D",
      doBase: r1(target + a), doAmp: r1(a), pHbase: r1(7.6 + rnd() * .4), tBase: r1(28 + rnd() * 1.6), ecBase: 300 + Math.round(rnd() * 200),
      phShift: 0, ack: false, since: 0, caretaker: f.name, tamper: null, tilt: false, gps: { m: 6, fix: 4 }, tests: { tan: 3 + k, alk: 12, ph: 5, tanV: .4 } };
  }
  function buildNode(d, p, i) {
    var xy = SIDEXY[d.side] || [.5, .5], o = SIDEOFF[d.side] || [0, 0], n = i === 0 ? 1101 + R.devices.indexOf(d) : 2201 + R.devices.indexOf(d);
    var lat = d.lat !== "" && d.lat != null ? +d.lat : r5(p.lat + o[0]), lon = d.lon !== "" && d.lon != null ? +d.lon : r5(p.lon + o[1]);
    return { id: d.id, role: i === 0 ? "hub" : "satellite", batt: 96 - (n % 9), sig: i === 0 ? 3 : 3, seen: 3 + (n % 3), x: xy[0], y: xy[1],
      name: d.name, side: d.side, lat: lat, lon: lon, hasCoords: d.lat !== "" && d.lat != null, photo: d.photo || null, photoKind: d.photoKind || "uploaded", setup: true, addedAt: d.at };
  }
  /* put every registered pond / device into PG.PONDS (and into the core and the engine once they exist) */
  function applyAll() {
    var C = g.FinSightCore;
    R.ponds.forEach(function (rp) {
      var devs = R.devices.filter(function (d) { return d.pond === rp.id; }); if (!devs.length) return;
      var p = pondOf(rp.id), isNew = !p;
      if (isNew) { if (!farmerById(rp.farmer)) return; p = buildPond(rp); PG.PONDS.push(p); }
      devs.forEach(function (d) {
        if (p.nodes.some(function (n) { return n.id === d.id; })) return;
        var n = buildNode(d, p, p.nodes.length); p.nodes.push(n);
        if (!isNew && C && C.registerNode) C.registerNode(p.id, n);
      });
      if (isNew && C && C.addPond) { C.addPond(p); if (C.registerPond) C.registerPond(p); }
    });
  }
  applyAll();

  function commit() { R.rev++; save(); applyAll(); post("setup"); notify(); }
  function nextId(list, prefix, width) { var n = list.length + 1; return prefix + String(n).padStart(width, "0"); }

  /* ---------- commands (each validates; returns {ok:true,id} or {ok:false,errors}) ---------- */
  function addFarmer(o) {
    var e = checkFarmer(o); if (!none(e)) return { ok: false, errors: e };
    var f = { id: nextId(R.farmers, "F-", 2), name: o.name.trim(), phone: cleanPhone(o.phone), village: o.village.trim(), district: o.district, at: Date.now() };
    R.farmers.push(f); commit(); return { ok: true, id: f.id };
  }
  function addPond(fid, o) {
    var e = checkPond(o); if (!farmerById(fid)) e.farmer = "Unknown farmer."; if (!none(e)) return { ok: false, errors: e };
    var rp = { id: "PD-" + (151 + R.ponds.length), farmer: fid, name: o.name.trim(), acres: Math.round(parseFloat(o.acres) * 100) / 100, depth: 1.5, mix: o.mix, at: Date.now() };
    R.ponds.push(rp); commit(); return { ok: true, id: rp.id };
  }
  function addDevice(pid, o) {
    var e = checkDevice(o), rp = R.ponds.filter(function (x) { return x.id === pid; })[0], seeded = pondOf(pid);
    if (!rp && !seeded) e.pond = "Unknown pond."; if (!none(e)) return { ok: false, errors: e };
    var cnt = R.devices.length, first = !(seeded && seeded.nodes.length) && !R.devices.some(function (d) { return d.pond === pid; });
    var d = { id: (first ? "H" : "S") + (first ? 1101 + cnt : 2201 + cnt), pond: pid, name: o.name, side: o.side, lat: String(o.lat == null ? "" : o.lat).trim(), lon: String(o.lon == null ? "" : o.lon).trim(),
      photo: o.photo, photoKind: o.photoKind === "demo" ? "demo" : "uploaded", at: Date.now() };
    R.devices.push(d); commit(); return { ok: true, id: d.id };
  }
  /* demo coordinates: the pond's own position plus a small offset towards the chosen side (about 50 m) */
  function demoCoords(pid, side) {
    var p = pondOf(pid), rp = R.ponds.filter(function (x) { return x.id === pid; })[0], base = p ? [p.lat, p.lon] : null;
    if (!base && rp) { var f = farmerById(rp.farmer), c = PG.DISTRICTS[f.district]; base = [c.lat, c.lon]; }
    if (!base) return null;
    var o = SIDEOFF[side] || [0, 0]; return { lat: r5(base[0] + o[0]), lon: r5(base[1] + o[1]) };
  }

  /* ---------- device lookup for alerts ---------- */
  function deviceOf(p, inc) {
    var uid = inc && inc.kind === "device" && inc.u ? inc.u : p.nodes[0].id;
    for (var i = 0; i < p.nodes.length; i++) if (p.nodes[i].id === uid) return p.nodes[i];
    return p.nodes[0];
  }

  /* ---------- simulated session ---------- */
  var ACCOUNT = { name: "Riley Chen", email: "riley.chen@example.com", role: "Farm Admin" };
  function session() { try { var s = JSON.parse(localStorage.getItem(SKEY)); return s && s.demo ? s : null; } catch (e) { return null; } }
  function signIn() { try { localStorage.setItem(SKEY, JSON.stringify({ demo: true, name: ACCOUNT.name, email: ACCOUNT.email, at: Date.now() })); } catch (e) {} }
  function signOut() { try { localStorage.removeItem(SKEY); } catch (e) {} }

  /* ---------- clearing (demo reset of the setup data only) ---------- */
  function clearAll() {
    var C = g.FinSightCore; if (C && C.resetPond) R.ponds.forEach(function (rp) { try { C.resetPond(rp.id); } catch (e) {} });
    try { localStorage.removeItem(KEY); } catch (e) {}
    R = empty(); R.rev = Math.floor(Date.now() / 1000); try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) {}
    post("clear");
    if (C && C.setSel) { try { C.setSel("PD-103"); } catch (e) {} }
    try { g.location.reload(); } catch (e) {}
  }

  /* ---------- other pages ---------- */
  function reload() { var s = read(); if (s && s.rev > R.rev) { R = s; applyAll(); return true; } return false; }
  try { bc = new BroadcastChannel(KEY); bc.onmessage = function (ev) { var d = ev.data || {}; if (d.from === me) return; if (d.kind === "clear") { try { g.location.reload(); } catch (e) {} return; } if (reload()) notify(); }; } catch (e) { bc = null; }
  g.addEventListener("storage", function (ev) { if (ev.key === KEY && reload()) notify(); });

  g.FinSightSetup = {
    SIDES: SIDES, NAMES: NAMES, DEMO: DEMO, ACCOUNT: ACCOUNT, sideLabel: sideLabel, sideXY: SIDEXY,
    farmers: farmers, farmerById: farmerById, pondsOf: pondsOf, pondOf: pondOf, registered: function () { return R; },
    checkFarmer: checkFarmer, checkPond: checkPond, checkDevice: checkDevice, cleanPhone: cleanPhone,
    addFarmer: addFarmer, addPond: addPond, addDevice: addDevice, demoCoords: demoCoords, demoPhoto: demoPhoto,
    photoSrc: photoSrc, photoKind: photoKind, deviceOf: deviceOf, storageWarning: function () { return warn; },
    session: session, signIn: signIn, signOut: signOut, clearAll: clearAll, subscribe: function (f) { subs.push(f); },
    counts: function () { return { farmers: R.farmers.length, ponds: R.ponds.length, devices: R.devices.length }; }
  };
})(window);
