/* FinSight simulator core. Shared by the admin dashboard, the farmer app and the simulator control panel.
   Everything here is synthetic demo logic. Nothing is sent anywhere.

   What it owns (one copy, used by every page):
   - the demo clock (play / pause / speed), kept as an anchor so every page agrees without a leader;
   - the scenario log (append-only: oxygen / pH changes, hub silent / back, battery, tamper) in the same
     entry format the farmer app already used for its own preview tools;
   - the reading formula and the STATUS RULES (admin rules), so both apps compute the same status;
   - acknowledgements, "since when" for each status, admin messages and read receipts.
   State is kept in localStorage and announced with BroadcastChannel (plus the storage event as a fallback),
   so two tabs, or the two iframes of the simulator page, stay in step. Times are minutes since 00:00 of the demo day;
   when the clock passes 24:00 the day repeats and every stored time shifts back by one day. */
(function (g) {
  "use strict";
  var KEY = "finsight-sim-v1", CHN = "finsight-sim-v1";
  var DAY = 1440, STEP = 15, T0 = 310;               // demo day starts at dawn, 05:10, when oxygen is lowest
  var RATES = { slow: 0.5, normal: 2, fast: 10 };      // simulated minutes per real second
  var PG = null, B = {}, byId = {};
  var S = null, cur = T0, subs = [], bc = null, me = Math.random().toString(36).slice(2), wcache = null;

  /* ---------- helpers ---------- */
  function r1(x) { return Math.round(x * 10) / 10; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function cosd(h, peak) { return Math.cos(2 * Math.PI * (h - peak) / 24); }
  /* Bangladesh time. Uses Intl with an explicit zone, so it never depends on the viewer's own time zone.
     Returns minutes since 00:00 in Dhaka (fractional) and a day number (days since 1970-01-01, Dhaka calendar). */
  var dhakaFmt = null;
  function dhaka() {
    try {
      if (!dhakaFmt) dhakaFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
      var n = Date.now(), o = {};
      dhakaFmt.formatToParts(new Date(n)).forEach(function (x) { o[x.type] = +x.value; });
      return { min: ((o.hour % 24) * 60 + o.minute) + (o.second + (n % 1000) / 1000) / 60, day: Math.floor(Date.UTC(o.year, o.month - 1, o.day) / 86400000) };
    } catch (e) {                                       // no Intl time zone support: fall back to a fixed UTC+6 offset (Bangladesh has no DST)
      var t = Date.now() + 6 * 3600000;
      return { min: (t % 86400000) / 60000, day: Math.floor(t / 86400000) };
    }
  }
  function fresh() {
    var d = dhaka();
    // New visitors start in Live (Dhaka time) mode. State saved by older versions has no "live" field and stays Manual.
    return { v: 1, rev: 0, live: true, liveDay: d.day, anchor: { real: Date.now(), sim: d.min }, running: true, rate: RATES.slow, log: [], mixLog: [], acks: {}, incAcks: {}, incRev: {}, calls: {}, heard: {}, recv: {}, net: { offline: false, at: 0 }, dayBase: 0,
      since: {}, msgs: [], reads: {}, sel: "PD-103", ui: { theme: null, lang: null }, resets: 0 };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.anchor && s.log) { s.mixLog = s.mixLog || []; s.incRev = s.incRev || {}; s.calls = s.calls || {}; s.heard = s.heard || {}; s.recv = s.recv || {}; s.net = s.net || { offline: false, at: 0 }; s.dayBase = s.dayBase || 0; return s; } } catch (e) {}
    return null;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function post(kind) { try { bc && bc.postMessage({ from: me, kind: kind, rev: S.rev }); } catch (e) {} }
  function emit(kind) { wcache = null; for (var i = 0; i < subs.length; i++) { try { subs[i](kind); } catch (e) { if (g.console) console.error(e); } } }
  function compute() {
    if (S.live === true) return dhaka().min;
    var a = S.anchor, raw = S.running ? a.sim + (Date.now() - a.real) / 1000 * S.rate : a.sim;
    return raw;
  }
  /* reload from storage if another page wrote newer state */
  function sync() {
    var s = load();
    if (s && s.rev > S.rev) { S = s; wcache = null; return true; }
    return false;
  }
  function wrapIfNeeded() {
    if (S.live === true) {                              // Live mode: the day rolls over at Dhaka midnight
      var d = dhaka().day;
      if (S.liveDay == null) { S.liveDay = d; return false; }
      if (d !== S.liveDay) {
        var n0 = d - S.liveDay; S.liveDay = d;
        if (n0 > 0) shift(-DAY * n0);
        S.rev++; save(); post("state");
        return true;
      }
      return false;
    }
    var raw = compute();
    if (raw >= DAY) {
      var n = Math.floor(raw / DAY);
      S.anchor = { real: Date.now(), sim: raw - n * DAY };
      shift(-DAY * n);
      S.rev++; save(); post("state");
      return true;
    }
    return false;
  }
  function shift(d) {
    S.log.forEach(function (e) { if (e.t0 != null) e.t0 += d; if (e.t != null) e.t += d; });
    S.mixLog.forEach(function (e) { e.t0 += d; });
    Object.keys(S.acks).forEach(function (k) { S.acks[k].at += d; });
    Object.keys(S.incAcks).forEach(function (k) { S.incAcks[k].at += d; });
    Object.keys(S.incRev).forEach(function (k) { S.incRev[k].at += d; });
    Object.keys(S.heard).forEach(function (k) { S.heard[k].at += d; });
    Object.keys(S.recv).forEach(function (k) { S.recv[k].at += d; });
    Object.keys(S.calls).forEach(function (k) { S.calls[k].forEach(function (c) { c.at += d; }); });
    if (S.net) S.net.at += d;
    S.dayBase = (S.dayBase || 0) - d / DAY;           // absolute time = minutes + dayBase days: incident IDs and dates never change when the day wraps
    Object.keys(S.since).forEach(function (k) { S.since[k].t += d; });
    S.msgs.forEach(function (m) { m.at += d; });
    Object.keys(S.reads).forEach(function (k) { S.reads[k] += d; });
  }
  function refresh() {
    sync();
    wrapIfNeeded();
    var n = Math.floor(compute());
    var changed = n !== cur;
    cur = n;
    return changed;
  }
  function mutate(fn, kind) {
    sync(); wrapIfNeeded();
    cur = Math.floor(compute());
    fn();
    cur = Math.floor(compute());
    S.rev++; save(); post(kind || "state"); emit(kind || "state");
  }

  /* ---------- scenario definitions that belong to the data (not to one app) ---------- */
  // PD-103: pH rose after yesterday 13:30 and stayed high; earlier episodes are the simulated history both apps show.
  var PHFROM = { "PD-103": -DAY + 13 * 60 + 30 };
  // PD-103's oxygen has been sliding for about two days: before that it sat about 2.0 mg/L higher (so the 30-day history is not one long alert)
  var TREND = { "PD-103": 2.0 };
  var EPS = {
    "PD-103": [{ a: -6 * DAY + 255, b: -6 * DAY + 370, d: { "do": -4.2 } }, { a: -11 * DAY + 900, b: -11 * DAY + 1060, d: { ph: 1.35 } }, { a: -19 * DAY + 270, b: -19 * DAY + 360, d: { "do": -2.6 } }],
    "PD-142": [{ a: -4 * DAY + 270, b: -4 * DAY + 340, d: { "do": -2.4 } }, { a: -9 * DAY + 840, b: -9 * DAY + 990, d: { ph: 1.1 } }]
  };

  /* ---------- readings (one formula for both apps) ---------- */
  function baseReading(p, t) {
    var h = t / 60, j = Math.sin((t + (S.dayBase || 0) * DAY) * 0.9 + p.idx * 3.1) * 0.06,   // the jitter is a function of absolute time, so the same moment always has the same reading
       ps = p.phShift || 0, pf = PHFROM[p.id];
    if (ps && pf != null) ps = ps * clamp((t - (pf - 60)) / 120, 0, 1);
    var tr = (TREND[p.id] || 0) * clamp((-t / DAY - 1) / 2, 0, 1);
    var o = { "do": p.doBase + p.doAmp * cosd(h, 17) + j + tr, ph: p.pHbase + .45 * cosd(h, 16) + ps, t: p.tBase + 1.8 * cosd(h, 15), ec: p.ecBase + j * 80 };
    (EPS[p.id] || []).forEach(function (ep) {
      if (t >= ep.a && t <= ep.b) { var w = clamp(Math.min(t - ep.a, ep.b - t) / 45, 0, 1); for (var k in ep.d) o[k] += ep.d[k] * w; }
    });
    return { "do": Math.max(.2, r1(o["do"])), ph: r1(o.ph), t: r1(o.t), ec: Math.round(o.ec), tds: Math.round(o.ec * 0.5) };
  }
  function waterLog(pid) {
    if (!wcache) {
      wcache = {};
      S.log.forEach(function (e) { if (e.type === "water") (wcache[e.pid] = wcache[e.pid] || []).push(e); });
    }
    return wcache[pid] || [];
  }
  /* scenario entries only change readings taken AFTER the entry (t > t0); earlier readings are never rewritten */
  function reading(p, t, noov) {
    var r = baseReading(p, t);
    if (noov) return r;
    var w = waterLog(p.id);
    for (var i = 0; i < w.length; i++) {
      var e = w[i];
      if (e.u) continue;                                   // a water entry for one device only: it never changes the pond-wide signal
      if (t > e.t0) {
        if (e.vals == null) r = baseReading(p, t);
        else { ["do", "ph", "t", "ec"].forEach(function (k) { if (e.vals[k] != null) r[k] = e.vals[k]; }); r.tds = Math.round(r.ec * 0.5); }
      }
    }
    return r;
  }

  /* ---------- per-device readings ----------
     Every device has its own four sensors (oxygen, pH, temperature, EC). The pond-wide signal above is the AVERAGE the pond would show with every device reporting.
     Each device reads that signal plus a small fixed offset of its own (where it sits in the pond). The offsets of one pond add up to zero, so the average of all its devices is exactly
     the pond signal and the existing stories do not change; a pond with a single device has no offset at all. A scenario can also set one device only (water entry with u). */
  function unitSeed(id) { var k = 0, i; for (i = 0; i < id.length; i++) k += id.charCodeAt(i) * (i + 1); return k; }
  function rawOff(id) { var k = unitSeed(id); return { "do": Math.sin(k * 1.7) * .32, ph: Math.cos(k * 2.3) * .08, t: Math.sin(k * 3.1) * .5, ec: Math.cos(k * .9) * 18 }; }
  var offC = {};
  function devOffset(p, u) {
    var n = p.nodes.length, z = { "do": 0, ph: 0, t: 0, ec: 0 };
    if (n < 2) return z;
    var ck = p.id + "|" + u.id + "|" + n, hit = offC[ck]; if (hit) return hit;
    var m = { "do": 0, ph: 0, t: 0, ec: 0 }, me0 = null;
    p.nodes.forEach(function (x) { var o = rawOff(x.id); for (var k in m) m[k] += o[k] / n; if (x.id === u.id) me0 = o; });
    if (!me0) return z;
    for (var k in m) z[k] = me0[k] - m[k];
    offC[ck] = z;
    return z;
  }
  /* one device's reading at time t. raw = unrounded (the pond average is taken from raw values, then rounded once) */
  function devReading(p, u, t, raw) {
    var r = reading(p, t), o = devOffset(p, u), v = { "do": r["do"] + o["do"], ph: r.ph + o.ph, t: r.t + o.t, ec: r.ec + o.ec }, w = waterLog(p.id), ov = null, i, e, k;
    for (i = 0; i < w.length; i++) {
      e = w[i];
      if (t <= e.t0) continue;
      if (!e.u) ov = null;
      else if (e.u === u.id) { if (e.vals == null) ov = null; else { ov = ov || {}; for (k in e.vals) if (e.vals[k] != null) ov[k] = e.vals[k]; } }
    }
    if (ov) for (k in ov) v[k] = ov[k];
    if (raw) return v;
    return { "do": Math.max(.2, r1(v["do"])), ph: r1(v.ph), t: r1(v.t), ec: Math.round(v.ec), tds: Math.round(v.ec * .5) };
  }

  /* ---------- hub schedule, silence, battery, tamper ---------- */
  function hub(p) { return p.nodes[0]; }
  function base(p) { return B[p.id]; }
  function phase(p) { return ((T0 - base(p).seen) % STEP + STEP) % STEP; }
  function lastGrid(p, now) { var ph = phase(p); return Math.floor((now - ph) / STEP) * STEP + ph; }
  /* a device reports on its own 15-minute grid: a scenario on ONE device starts at that device's last reading, so it shows at once */
  function lastGridUnit(p, uid, now) { var n = p.nodes.filter(function (x) { return x.id === uid; })[0]; if (!n || n === p.nodes[0]) return lastGrid(p, now); var ph = (((T0 - n.seen) % STEP) + STEP) % STEP; return Math.floor((now - ph) / STEP) * STEP + ph; }
  function hubId(pid) { var p = byId[pid]; return p && p.nodes && p.nodes[0] ? p.nodes[0].id : null; }
  /* silence events of ONE unit (the pond's main device unless a unit id is given). Extra devices have their own silence events and never change the pond's hub age. */
  function silEvents(pid, u) { var hid = u || hubId(pid); return S.log.filter(function (e) { return e.pid === pid && (e.type === "stopat" || e.type === "resume") && (hid == null || e.u == null || e.u === hid); }); }
  function hubSeen(p, now) {
    if (HOOK.hub && now === cur) return HOOK.hub(p).seen;      // the shared engine owns the reading grid
    var b = base(p), ev = silEvents(p.id), last = ev[ev.length - 1], g0 = lastGrid(p, now);
    if (last && last.type === "stopat") return Math.max(0, now - last.t);
    if (last) {
      var stops = ev.filter(function (e) { return e.type === "stopat"; }), s = stops[stops.length - 1];
      if (g0 > last.t) return now - g0;
      return s ? now - s.t : b.seen + Math.max(0, now - last.t);
    }
    return b.seen > 20 ? b.seen : now - g0;                // pre-set stale / silent stories keep their fixed age
  }
  function closeT(pid) { var t = -1e9, hid = hubId(pid); S.log.forEach(function (e) { if (e.pid === pid && e.type === "devclose" && (e.u === "*" || e.u == null || e.u === hid) && e.t > t) t = e.t; }); return t; }
  function devEv(pid, dtype, now) {
    var c = closeT(pid), o = null, hid = hubId(pid);
    S.log.forEach(function (e) { if (e.pid === pid && e.type === "dev" && e.dtype === dtype && e.t0 <= now && e.t0 > c && (e.u == null || e.u === hid)) o = e; });
    return o;
  }
  function hubBatt(p, now) {
    var e = devEv(p.id, "batt", now);
    if (e) return e.pct;
    return closeT(p.id) > -1e9 ? Math.max(base(p).batt, 80) : base(p).batt;
  }
  function tamperOf(p, now) {
    var e = devEv(p.id, "tamper", now);
    if (e) return { k: e.k, min: Math.max(0, Math.round(now - e.t0)), gps: e.k === "gps" ? { m: 180, fix: 5 } : (e.k === "moved" ? { m: 350, fix: 6 } : null), t0: e.t0, sim: true };
    var b = base(p).tamper, bt0 = b ? b.t0 - (S.dayBase || 0) * DAY : 0;
    if (b && closeT(p.id) < bt0) return { k: b.k, min: Math.max(0, Math.round(now - bt0)), gps: b.gps, t0: bt0 };
    return null;
  }
  function obsTime(p, now) { return now - hubSeen(p, now); }

  /* ---------- STATUS RULES (admin rules; the farmer app uses the same thresholds and the same order) ---------- */
  function phOK(v) { return v >= 6.5 && v <= 8.5; }
  var HOOK = {};                                   // core/engine.js registers the species-based rule here, so both apps judge a reading identically
  function waterOf(p, r) {
    if (HOOK.waterOf) return HOOK.waterOf(p, r);
    if (r["do"] < p.crit) return "critical";
    if (r["do"] < p.warn || !phOK(r.ph)) return "warning";
    if (r["do"] - p.warn < 0.6) return "watch";
    return "normal";
  }
  function stateOf(water, seen, batt, tamper) {
    if (seen > 30) return "offline";
    if (water !== "normal") return water;
    if (batt < 20 || tamper) return "device";
    return "normal";
  }
  /* One authoritative snapshot of a pond, used by both apps. The observation time, offline state and freshness come from the shared engine
     (which owns the reading grid, outages and seeded stories); the reading itself and the water condition come from the same formula and limits.
     Offline never replaces the water condition: the last-known water status stays, and "offline" is a separate flag. */
  function status(p, now) {
    now = now == null ? cur : now;
    var h = (HOOK.hub && now === cur) ? HOOK.hub(p) : null;
    var seen = h ? h.seen : hubSeen(p, now), batt = hubBatt(p, now), tam = tamperOf(p, now), t = now - seen, r = h && h.r ? h.r : reading(p, t);
    var water = waterOf(p, r), offline = seen > 30, devBad = batt < 20 || !!tam;
    var st = water !== "normal" ? water : offline ? "offline" : devBad ? "device" : "normal";
    return { r: r, rt: t, seen: seen, batt: batt, tamper: tam, water: water, offline: offline, devBad: devBad, state: st, since: noteState(p, st, now),
      n: h && h.total ? h.n : (p.nodes ? 1 : 1), total: h && h.total ? h.total : (p.nodes ? p.nodes.length : 1), devs: h && h.devs ? h.devs : null };
  }
  function noteState(p, st, now) {
    var s = S.since[p.id];
    if (!s) { S.since[p.id] = { s: st, t: now - (base(p).since || 0) }; s = S.since[p.id]; dirty = true; }
    else if (s.s !== st) { S.since[p.id] = { s: st, t: now }; s = S.since[p.id]; dirty = true; }
    return Math.max(0, Math.round(now - s.t));
  }
  var dirty = false;
  function flush() { if (dirty) { dirty = false; S.rev++; save(); post("quiet"); } }

  /* ---------- scenario commands ---------- */
  function P(pid) { return byId[pid]; }
  /* raw scenario entries (sensor drift, flat line, ...) and stocking-mix changes: always through mutate so they are saved and broadcast */
  function pushLog(e) { mutate(function () { S.log.push(e); if (e.pid && (e.type === "water" || e.type === "dev" || e.type === "stopat")) delete S.acks[e.pid]; }); }
  function setMix(e) { mutate(function () { S.mixLog.push(e); }); }
  function addWater(pid, vals, u) {
    mutate(function () {
      var p = P(pid), t0 = (u ? lastGridUnit(p, u, cur) : lastGrid(p, cur)) - 1, last = S.log[S.log.length - 1];
      if (vals && last && last.type === "water" && last.pid === pid && last.t0 === t0 && last.vals && (last.u || null) === (u || null)) { for (var k in vals) last.vals[k] = vals[k]; }
      else { var en = { type: "water", pid: pid, t0: t0, vals: vals, kind: vals ? "set" : "live" }; if (u) en.u = u; S.log.push(en); }
      delete S.acks[pid];
    });
  }
  var SCEN = {
    critical: function (p) { return { "do": r1(Math.max(.4, p.crit - 0.5)) }; },
    warning: function (p) { return { "do": r1(p.crit + (p.warn - p.crit) * 0.5) }; },
    watch: function (p) { return { "do": r1(p.warn + 0.3) }; },
    ph: function () { return { ph: 9.1 }; },
    normal: function (p) { return { "do": r1(p.warn + 2.2), ph: 7.8 }; }
  };
  function scenario(pid, kind, u) {
    var p = P(pid); if (!p) return;
    if (u === "*") {                                         // the whole pond: every device goes quiet or comes back
      if (kind === "offline") { p.nodes.forEach(function (n) { silenceUnit(pid, n.id); }); return; }
      if (kind === "online") { p.nodes.forEach(function (n) { resumeUnit(pid, n.id); }); return; }
      u = null;
    }
    if (u && p.nodes.length > 1 && p.nodes.some(function (n) { return n.id === u; }) && (kind === "critical" || kind === "warning" || kind === "watch" || kind === "ph" || kind === "normal" || kind === "recover")) {
      return addWater(pid, kind === "recover" ? null : SCEN[kind](p), u);                  // a water scenario on ONE device: the pond average and the other devices are not touched
    }
    if (u && u !== hub(p).id && p.nodes.some(function (n) { return n.id === u; })) {      // a scenario on one extra device of the pond
      if (kind === "offline") return silenceUnit(pid, u);
      if (kind === "online") return resumeUnit(pid, u);
      if (kind === "battery") return battery(pid, 14, u);
      if (kind === "tamper") return tamper(pid, "opened", u);
      if (kind === "moved") return tamper(pid, "moved", u);
      if (kind === "deviceok") return deviceOKUnit(pid, u);
    }
    if (kind === "recover") return addWater(pid, null);
    if (SCEN[kind]) return addWater(pid, SCEN[kind](p));
    if (kind === "offline") return silence(pid);
    if (kind === "online") return resume(pid);
    if (kind === "battery") return battery(pid, 14);
    if (kind === "tamper") return tamper(pid, "opened");
    if (kind === "moved") return tamper(pid, "moved");
    if (kind === "deviceok") return deviceOK(pid);
  }
  function silence(pid) {
    mutate(function () {
      var p = P(pid), ev = silEvents(pid), last = ev[ev.length - 1];
      if (last && last.type === "stopat") return;
      S.log.push({ type: "stopat", pid: pid, u: hub(p).id, t: obsTime(p, cur) });
    });
  }
  /* the hub reconnects and uploads what it buffered: the reading on the latest grid slot arrives at once (never earlier than the silence began) */
  function resumeT(p, pid) { var ev = silEvents(pid), last = ev[ev.length - 1]; return Math.max(last && last.type === "stopat" ? last.t + 0.5 : -1e9, lastGrid(p, cur) - 0.5); }
  function resume(pid) {
    mutate(function () {
      var p = P(pid), ev = silEvents(pid), last = ev[ev.length - 1];
      if (last && last.type === "resume") return;
      if (!last && hubSeen(p, cur) <= 30) return;
      S.log.push({ type: "resume", pid: pid, u: hub(p).id, t: resumeT(p, pid) });
    });
  }
  function battery(pid, pct, u) {
    mutate(function () { var p = P(pid); S.log.push({ type: "dev", pid: pid, u: u || hub(p).id, dtype: "batt", pct: pct, t0: cur }); });
  }
  function tamper(pid, k, u) {
    mutate(function () { var p = P(pid); S.log.push({ type: "dev", pid: pid, u: u || hub(p).id, dtype: "tamper", k: k, t0: cur }); });
  }
  /* one extra device goes quiet / comes back / is fixed. The pond's water status never changes: only that device's own alert opens or closes. */
  function silenceUnit(pid, u) {
    mutate(function () { var ev = silEvents(pid, u), last = ev[ev.length - 1]; if (last && last.type === "stopat") return; S.log.push({ type: "stopat", pid: pid, u: u, t: cur - 1 }); });
  }
  function resumeUnit(pid, u) {
    mutate(function () { var ev = silEvents(pid, u), last = ev[ev.length - 1]; if (!last || last.type === "resume") return; S.log.push({ type: "resume", pid: pid, u: u, t: cur - 0.5 }); });
  }
  function deviceOKUnit(pid, u) {
    mutate(function () {
      S.log = S.log.filter(function (e) { return !(e.pid === pid && e.type === "dev" && e.u === u && e.t0 >= cur); });
      S.log.push({ type: "devclose", pid: pid, u: u, t: cur - 0.25 });
      var ev = silEvents(pid, u), last = ev[ev.length - 1];
      if (last && last.type === "stopat") S.log.push({ type: "resume", pid: pid, u: u, t: cur - 0.5 });
    });
  }
  function deviceOK(pid) {
    mutate(function () {
      S.log = S.log.filter(function (e) { return !(e.pid === pid && e.type === "dev" && e.t0 >= cur); });
      S.log.push({ type: "devclose", pid: pid, u: "*", t: cur - 0.25 });
      var ev = silEvents(pid), last = ev[ev.length - 1];
      if (last && last.type === "stopat") S.log.push({ type: "resume", pid: pid, u: hub(P(pid)).id, t: resumeT(P(pid), pid) });
      delete S.acks[pid];
    });
  }
  function resetPond(pid) {
    mutate(function () { S.log = S.log.filter(function (e) { return e.pid !== pid; }); S.mixLog = S.mixLog.filter(function (e) { return e.pid !== pid; }); delete S.acks[pid]; delete S.since[pid];
      Object.keys(S.incAcks).forEach(function (k) { if (S.incAcks[k].pid === pid) delete S.incAcks[k]; });
      Object.keys(S.incRev).forEach(function (k) { if (S.incRev[k].pid === pid) delete S.incRev[k]; });
      [S.heard, S.recv].forEach(function (m) { Object.keys(m).forEach(function (k) { if (m[k].pid === pid) delete m[k]; }); });
      Object.keys(S.calls).forEach(function (k) { if (S.calls[k].length && S.calls[k][0].pid === pid) delete S.calls[k]; }); });
  }
  function resetAll() {
    sync(); var ui = S.ui, sel = S.sel, rs = (S.resets || 0) + 1, oldRev = S.rev;
    S = fresh(); S.ui = ui; S.sel = sel; S.resets = rs; S.rev = Math.max(oldRev + 1, Math.floor(Date.now() / 1000));
    cur = Math.floor(compute()); wcache = null; save(); post("reset"); emit("reset");
  }

  /* ---------- acknowledgements ---------- */
  function ackPond(pid, by, k) {
    mutate(function () { S.acks[pid] = { by: by, k: k || "handling", at: cur }; });
  }
  function ackOf(pid) {
    var a = S.acks[pid], s = S.since[pid];
    if (!a || !s || s.s === "normal" || a.at < s.t) return null;
    return a;
  }
  function incAck(id, o) { mutate(function () { S.incAcks[id] = o; }); }
  function incAckGet(id) { return S.incAcks[id] || null; }
  /* Three separate events, each stored on its own: the FARMER saw an incident (incAcks), the ADMIN reviewed it (incRev), and it was RESOLVED (derived by the engine from the readings).
     Writing one never touches the others, and nothing is acknowledged at pond level, so one incident can never acknowledge another. */
  function incAckMany(list) { mutate(function () { list.forEach(function (x) { S.incAcks[x.id] = x.o; }); }); }
  function incRevMany(list) { mutate(function () { list.forEach(function (x) { S.incRev[x.id] = x.o; }); }); }
  function incRevGet(id) { return S.incRev[id] || null; }


  /* ---------- voice alerts, calls and the phone connection (V2 demo) ----------
     Sent, Delivered, Heard, Acknowledged and Resolved are separate facts, each stored on its own:
     - Sent: the alert exists (the incident opened). Not stored; derived from the incident.
     - Delivered (recv): the demo phone received it. Only tracked for the ponds on the demo phone; it needs the phone to be online.
     - Heard (heard): the farmer played the voice clip. Playing offline is queued on the phone and reaches the admin when the phone is back online.
     - Acknowledged (incAcks) and Resolved (derived by the engine) are unchanged; hearing a clip never touches either.
     - Calls (calls): the admin's log of simulated calls (Reached or No answer). No call is placed. */
  var PHONE_PONDS = ["PD-103", "PD-142"];
  function netOffline() { return !!(S.net && S.net.offline); }
  function setOffline(on) {
    on = !!on; if (on === netOffline()) return;
    mutate(function () {
      S.net = { offline: on, at: cur };
      if (!on) Object.keys(S.heard).forEach(function (k) { S.heard[k].synced = true; });
    }, "net");
  }
  /* mark incidents on the demo phone as delivered, if the phone is online. Writes only when something is new, so calling it every second is cheap. */
  function deliver(list) {
    if (netOffline()) return 0;
    var add = list.filter(function (i) { return PHONE_PONDS.indexOf(i.pid) >= 0 && !S.recv[i.id]; });
    if (!add.length) return 0;
    /* delivered when the alert started, unless the phone was offline then: it arrives when the phone was last switched (back) online */
    var floor = S.net && S.net.at ? S.net.at : -1e12;
    mutate(function () { add.forEach(function (i) { S.recv[i.id] = { at: Math.min(cur, Math.max(i.start, floor)), pid: i.pid }; }); }, "quiet");
    return add.length;
  }
  function recvOf(id) { return S.recv[id] || null; }
  function onPhone(pid) { return PHONE_PONDS.indexOf(pid) >= 0; }
  function markHeard(id, pid) {
    mutate(function () { var h = S.heard[id] || { n: 0, pid: pid }; h.n++; h.at = cur; h.synced = !netOffline(); S.heard[id] = h; }, "quiet");
  }
  function heardOf(id) { return S.heard[id] || null; }
  function logCall(id, pid, out) {
    mutate(function () { (S.calls[id] = S.calls[id] || []).push({ out: out, at: cur, pid: pid }); }, "state");
  }
  function callsOf(id) { return S.calls[id] || []; }

  /* ---------- messages (admin to farmer) ---------- */
  function recipients(o) {
    return PG.PONDS.filter(function (p) { return o.scope === "all" || (o.scope === "district" ? p.district === o.district : p.id === o.pond); }).map(function (p) { return p.id; });
  }
  function sendMessage(o) {
    var id = "M" + Date.now().toString(36) + Math.floor(Math.random() * 100), pids = recipients(o), m = null;
    mutate(function () {
      m = { id: id, at: cur, type: o.type, scope: o.scope, district: o.district || "", pond: o.pond || "", from: o.from || "Admin", text: o.text, en: o.en || "", n: pids.length, pids: pids };
      S.msgs.push(m);
    });
    return m;
  }
  function markRead(id) { if (S.reads[id] != null) return; mutate(function () { S.reads[id] = cur; }); }

  /* ---------- clock ---------- */
  /* any manual clock control leaves Live mode: the clock freezes at the current Dhaka time and then does what was asked */
  function leaveLive() { if (S.live === true) { S.live = false; S.running = true; } }
  function setClockState(fn) { mutate(function () { var n = compute(); S.anchor = { real: Date.now(), sim: n }; leaveLive(); fn(); S.anchor.real = Date.now(); }, "clock"); }
  /* entering Live can move the clock back; nothing recorded may sit in the future, so clamp every stored time to "now" */
  function clampTo(now) {
    function c(o, k) { if (o[k] != null && o[k] > now) o[k] = now; }
    S.log.forEach(function (e) { c(e, "t0"); c(e, "t"); });
    S.mixLog.forEach(function (e) { c(e, "t0"); });
    Object.keys(S.acks).forEach(function (k) { c(S.acks[k], "at"); });
    Object.keys(S.incAcks).forEach(function (k) { c(S.incAcks[k], "at"); });
    Object.keys(S.incRev).forEach(function (k) { c(S.incRev[k], "at"); });
    Object.keys(S.heard).forEach(function (k) { c(S.heard[k], "at"); });
    Object.keys(S.recv).forEach(function (k) { c(S.recv[k], "at"); });
    Object.keys(S.calls).forEach(function (k) { S.calls[k].forEach(function (x) { c(x, "at"); }); });
    Object.keys(S.since).forEach(function (k) { c(S.since[k], "t"); });
    S.msgs.forEach(function (m) { c(m, "at"); });
    Object.keys(S.reads).forEach(function (k) { c(S.reads, k); });
    wcache = null;
  }
  function setLive(on) {
    mutate(function () {
      if (on) { if (S.live === true) return; var d = dhaka(); S.live = true; S.liveDay = d.day; clampTo(d.min); }
      else if (S.live === true) { S.anchor = { real: Date.now(), sim: compute() }; leaveLive(); }
    }, "clock");
  }
  function play() { setClockState(function () { S.running = true; }); }
  function pause() { setClockState(function () { S.running = false; }); }
  function setRate(name) { setClockState(function () { S.rate = RATES[name] || S.rate; }); }
  function jumpTo(minOfDay) {
    mutate(function () {
      var n = compute(), target = minOfDay <= n ? minOfDay + DAY : minOfDay;
      leaveLive();
      S.anchor = { real: Date.now(), sim: target };
      wrapIfNeeded();
    }, "clock");
  }
  function advance(mins) {
    mutate(function () { var n = compute(); leaveLive(); S.anchor = { real: Date.now(), sim: n + mins }; wrapIfNeeded(); }, "clock");
  }
  function isLive() { return S.live === true; }
  function rateName() { for (var k in RATES) if (RATES[k] === S.rate) return k; return "slow"; }

  /* ---------- ui (theme and language shared by the panel and both apps) ---------- */
  function setUI(o) { mutate(function () { S.ui = S.ui || {}; for (var k in o) S.ui[k] = o[k]; }, "ui"); }

  /* ---------- lifecycle ---------- */
  /* a pond created in the admin after the page loaded (core/setup.js): register it like the seeded ones */
  function addPond(p) {
    if (!PG || byId[p.id]) return;
    PG.PONDS.indexOf(p) < 0 && PG.PONDS.push(p);
    byId[p.id] = p; var h = p.nodes[0];
    B[p.id] = { seen: h.seen, batt: h.batt, since: 0, tamper: null };
    wcache = null;
  }
  function refreshLocal() { wcache = null; refresh(); emit("state"); }
  function init(pg) {
    if (PG) return;
    PG = pg;
    PG.PONDS.forEach(function (p) {
      byId[p.id] = p;
      var t = p.tamper, h = p.nodes[0];
      B[p.id] = { seen: h.seen, batt: h.batt, since: p.since || 0,
        tamper: t ? { k: t.k, min: t.min, t0: T0 - t.min, gps: t.gps || null } : null };
    });
    S = load();
    if (!S) { S = fresh(); save(); }                     // first page to load writes the starting state so every page shares one anchor
    try { bc = new BroadcastChannel(CHN); bc.onmessage = function (ev) { var d = ev.data || {}; if (d.from === me) return; if (sync()) { refresh(); emit(d.kind === "quiet" ? "quiet" : d.kind || "state"); } }; } catch (e) { bc = null; }
    g.addEventListener("storage", function (ev) { if (ev.key === KEY && sync()) { refresh(); emit("state"); } });
    refresh();
  }
  var tickTimer = null;
  function startTicker(ms) {
    if (tickTimer) return;
    tickTimer = setInterval(function () { if (refresh()) emit("tick"); }, ms || 1000);
  }

  g.FinSightCore = {
    T0: T0, DAY: DAY, STEP: STEP, RATES: RATES,
    init: init, startTicker: startTicker, subscribe: function (fn) { subs.push(fn); }, flush: flush,
    now: function () { return cur; }, running: function () { return S.live === true || S.running; }, rate: function () { return S.rate; }, rateName: rateName, sig: function () { return S.rev + ":" + cur; },
    live: isLive, setLive: setLive, dhakaMinutes: function () { return dhaka().min; },
    play: play, pause: pause, setRate: setRate, jumpTo: jumpTo, advance: advance,
    reading: reading, baseReading: baseReading, devReading: devReading, devOffset: devOffset, lastGrid: lastGrid, hubSeen: hubSeen, hubBatt: hubBatt, tamperOf: tamperOf, obsTime: obsTime,
    waterOf: waterOf, stateOf: stateOf, status: status, phOK: phOK,
    scenario: scenario, setWater: addWater, silence: silence, resume: resume, battery: battery, tamper: tamper, deviceOK: deviceOK, resetPond: resetPond, resetAll: resetAll,
    log: function () { return S.log; }, mixLog: function () { return S.mixLog; }, pushLog: pushLog, setMix: setMix, hook: function (h) { for (var k in h) HOOK[k] = h[k]; },
    ackPond: ackPond, ackOf: ackOf, incAck: incAck, incAckGet: incAckGet, incAckMany: incAckMany, incRevMany: incRevMany, incRevGet: incRevGet,
    absMin: function (m) { return m + (S.dayBase || 0) * DAY; }, dayBase: function () { return S.dayBase || 0; }, baseTamper: function (pid) { return B[pid] ? B[pid].tamper : null; },
    offline: netOffline, setOffline: setOffline, deliver: deliver, recvOf: recvOf, onPhone: onPhone, markHeard: markHeard, heardOf: heardOf, logCall: logCall, callsOf: callsOf, net: function () { return S.net; },
    sendMessage: sendMessage, msgs: function () { return S.msgs; }, markRead: markRead, readAt: function (id) { return S.reads[id]; }, recipients: recipients,
    ui: function () { return S.ui || {}; }, setUI: setUI,
    sel: function () { return S.sel; }, setSel: function (pid) { mutate(function () { S.sel = pid; }, "sel"); },
    pond: P, base: base, addPond: addPond, refreshLocal: refreshLocal
  };
})(window);
