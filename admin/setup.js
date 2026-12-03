/* FinSight admin: demo sign-in, Farmers, the farmer details drawer (ponds and devices) and the device cards used by alerts and the pond drawer.
   Demo only: the sign-in is simulated (no Google, no account) and everything is stored in this browser by core/setup.js.
   app.js calls AdminSetup.init(helpers) once; this file never reads app.js internals directly. */
(function () {
  "use strict";
  var Setup = window.FinSightSetup, Core = window.FinSightCore, PG = window.PG, H = null;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var BEHIND = ["#app", "#bottomnav", "#more", ".skip"];

  /* ---------- drafts (kept outside the DOM so a live update never wipes what was typed) ---------- */
  var st = { fid: null, q: "", all: false, F: null, FE: {}, PD: {}, PE: {}, DD: {}, DE: {}, open: {}, photoErr: {} };
  function demoFarmer() { var n = Setup.counts().farmers; return JSON.parse(JSON.stringify(Setup.DEMO[n % Setup.DEMO.length])); }
  function farmerDraft() { if (!st.F) st.F = demoFarmer(); return st.F; }
  function pondDraft(fid) { return st.PD[fid] || (st.PD[fid] = { name: "Back pond", acres: "1.2", mix: PG.MIXES[0].id }); }
  function usedOn(pid) { var p = Setup.pondOf(pid), o = { names: [], sides: [] }; if (p) p.nodes.forEach(function (n) { o.names.push(n.name); o.sides.push(n.side); }); return o; }
  function deviceDraft(pid) {
    if (st.DD[pid]) return st.DD[pid];
    var u = usedOn(pid), nm = Setup.NAMES.filter(function (x) { return u.names.indexOf(x) < 0; })[0] || Setup.NAMES[0], sd = Setup.SIDES.filter(function (x) { return u.sides.indexOf(x[0]) < 0; })[0];
    return (st.DD[pid] = { name: nm, side: (sd || Setup.SIDES[0])[0], lat: "", lon: "", photo: null, photoKind: null });
  }

  /* ---------- form helpers ---------- */
  function fld(id, label, input, err, hint) {
    return '<div class="su-f' + (err ? " bad" : "") + '"><label for="' + id + '">' + label + '</label>' + input + (hint ? '<p class="psub su-h" id="' + id + '-h">' + hint + '</p>' : "") + (err ? '<p class="su-err" id="' + id + '-e" role="alert">' + esc(err) + '</p>' : "") + '</div>';
  }
  function dby(id, err, hint) { var a = []; if (hint) a.push(id + "-h"); if (err) a.push(id + "-e"); return a.length ? ' aria-describedby="' + a.join(" ") + '"' : ""; }
  function inp(id, key, val, err, o) {
    o = o || {};
    return '<input id="' + id + '" data-su="' + key + '"' + (o.pid ? ' data-pid="' + o.pid + '"' : "") + (o.fid ? ' data-fid="' + o.fid + '"' : "") + ' type="' + (o.type || "text") + '" value="' + esc(val) + '" autocomplete="off"' + (o.inputmode ? ' inputmode="' + o.inputmode + '"' : "") + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : "") + (err ? ' aria-invalid="true"' : "") + dby(id, err, o.hint) + '>';
  }
  function sel(id, key, val, items, err, o) {
    o = o || {};
    return '<select id="' + id + '" data-su="' + key + '"' + (o.pid ? ' data-pid="' + o.pid + '"' : "") + (o.fid ? ' data-fid="' + o.fid + '"' : "") + (err ? ' aria-invalid="true"' : "") + dby(id, err, o.hint) + '>' + items.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (val === x[0] ? " selected" : "") + '>' + esc(x[1]) + '</option>'; }).join("") + '</select>';
  }

  /* ---------- sign-in (simulated) ---------- */
  function gateHtml(step) {
    var a = Setup.ACCOUNT;
    return '<div class="gate-card"><img class="gate-logo" src="assets/finsight-logo-symbol-96.png" alt="" width="48" height="47"><h1 id="gateTitle">FinSight Admin</h1>' +
            (step === 2 ? '<h2 class="gate-h">Choose an account</h2><button type="button" class="gate-acct" id="gateAcct"><span class="gate-av" aria-hidden="true">' + esc(a.name.charAt(0)) + '</span><span><b>' + esc(a.name) + '</b><span class="psub">' + esc(a.email) + ' · demo account</span></span></button>' +
        '<div class="acts"><button type="button" class="btn btn-ghost sm" id="gateBack">Back</button></div>'
        : '<button type="button" class="btn btn-primary gate-go" id="gateGo">Continue with Google</button><p class="psub">Admins sign in first. Farmers are registered by the admin in this version.</p>') + '</div>';
  }
  function setBehind(on) {
    BEHIND.forEach(function (q) { var e = $(q); if (!e) return; e.inert = on; if (on) e.setAttribute("aria-hidden", "true"); else e.removeAttribute("aria-hidden"); });
  }
  function showGate(step) {
    var g = $("#gate");
    if (!g) { g = document.createElement("div"); g.id = "gate"; g.className = "gate"; g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true"); g.setAttribute("aria-labelledby", "gateTitle"); document.body.appendChild(g); }
    g.innerHTML = gateHtml(step || 1); g.hidden = false; setBehind(true);
    var f = $(step === 2 ? "#gateAcct" : "#gateGo", g); if (f) f.focus();
  }
  function hideGate() { var g = $("#gate"); if (g) g.hidden = true; setBehind(false); document.documentElement.classList.remove("gated"); }
  function gate() { if (!Setup.session()) showGate(1); else hideGate(); who(); }
  function who() {
    var s = Setup.session(), a = Setup.ACCOUNT, u = $(".user-txt");
    if (u) u.innerHTML = '<b>' + esc(s ? s.name : a.name) + '</b><span>' + esc(a.role) + '</span>';
  }
  function signOut() { Setup.signOut(); showGate(1); who(); }

  /* ---------- photos: resized in the browser and kept as a small JPEG, never uploaded ---------- */
  function readPhoto(file, cb) {
    if (!file) return cb(null, "");
    if (!/^image\//.test(file.type)) return cb(null, "Choose an image file (JPEG or PNG).");
    if (file.size > 15e6) return cb(null, "That image is over 15 MB. Choose a smaller one.");
    var fr = new FileReader();
    fr.onerror = function () { cb(null, "That file could not be read."); };
    fr.onload = function () {
      var im = new Image();
      im.onerror = function () { cb(null, "That file could not be read as an image."); };
      im.onload = function () {
        var k = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", 0.72), "");
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  /* ---------- device pieces shared with alerts and the drawer ---------- */
  function alertsOf(p, n) { return (p.incs || []).filter(function (i) { return Setup.deviceOf(p, i) === n; }); }
  function unitOf(p, n) { var us = Core.units(p.id) || []; for (var i = 0; i < us.length; i++) if (us[i].id === n.id) return us[i]; return null; }
  function devName(n) { return esc(n.name || n.id) + " · " + esc(Setup.sideLabel(n.side)) + " side"; }
  /* one line for an alert: who raised it, on which side, with its photo and when */
  function devLine(p, inc, when) {
    var n = Setup.deviceOf(p, inc);
    return '<span class="su-dl"><img class="su-mini" src="' + esc(Setup.photoSrc(n)) + '" alt="' + (Setup.photoKind(n) === "demo" ? "Sample photo of " : "Photo of ") + esc(n.name) + ', ' + esc(Setup.sideLabel(n.side)) + ' side" width="36" height="27"><span class="su-dt"><b>' + devName(n) + '</b><span class="psub">' + esc(n.id) + (when ? " · raised " + esc(when) : "") + '</span></span></span>';
  }
  function statusOf(p, n) {
    var u = unitOf(p, n), al = alertsOf(p, n), chipH = "";
    if (u) {
      if (u.st === "offline") chipH = H.fchip("silent");
      else if (u.st === "device") chipH = '<span class="chip s-device">Device issue</span>';
      else chipH = H.fchip(H.fresh(u.seen));
    }
    return chipH + (al.length ? ' <span class="chip s-warning">' + al.length + (al.length === 1 ? " open alert" : " open alerts") + '</span>' : "");
  }
  function sketch(p) {
    var us = Core.units(p.id) || [], dots = p.nodes.map(function (n, i) {
      var al = alertsOf(p, n), lv = null, rk = { critical: 0, warning: 1, watch: 2, device: 3, offline: 4 };
      al.forEach(function (x) { var l = H.recLevel(x); if (lv == null || rk[l] < rk[lv]) lv = l; });
      var u = unitOf(p, n), s = lv || (u && u.st === "offline" ? "offline" : u && u.st === "device" ? "device" : "normal"), cx = 40 + n.x * 240, cy = 30 + n.y * 120;
      return '<g><circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="13" fill="' + H.ST[s].c + '" stroke="var(--surface)" stroke-width="2"/><text class="pm-t" x="' + cx.toFixed(1) + '" y="' + (cy + 4).toFixed(1) + '" text-anchor="middle">' + (i + 1) + '</text><text class="su-sk" x="' + cx.toFixed(1) + '" y="' + (cy + 27).toFixed(1) + '" text-anchor="middle">' + esc(Setup.sideLabel(n.side)) + '</text></g>';
    }).join("");
    var al = "Pond sketch. " + p.nodes.map(function (n, i) { return "Device " + (i + 1) + ", " + n.name + ", " + Setup.sideLabel(n.side) + " side"; }).join(". ") + ".";
    return '<svg class="pondmap su-sketch" data-vbw="320" viewBox="0 0 320 190" role="img" aria-label="' + esc(al) + '"><path d="M30,95 C20,40 90,12 170,20 C250,14 305,50 298,100 C300,155 230,178 160,172 C90,178 36,150 30,95Z" fill="var(--tinted)" stroke="var(--line-strong)" stroke-width="1.5"/>' + dots + '</svg>';
  }
  function devCard(p, n, i) {
    var u = unitOf(p, n), co = n.lat != null ? n.lat.toFixed(5) + ", " + n.lon.toFixed(5) : "", kind = Setup.photoKind(n);
    return '<li class="su-dev" data-dev="' + esc(n.id) + '"><figure class="su-ph"><img src="' + esc(Setup.photoSrc(n)) + '" alt="' + (kind === "demo" ? "Sample photo of " : "Photo of ") + esc(n.name) + ', ' + esc(Setup.sideLabel(n.side)) + ' side" width="96" height="72"><figcaption class="psub">' + (kind === "demo" ? "Sample photo" : "Photo") + '</figcaption></figure>' +
      '<div class="su-di"><div class="su-dh"><b>' + (i + 1) + ' · ' + esc(n.name) + '</b> <span class="tag main">' + esc(Setup.sideLabel(n.side)) + ' side</span>' + (i === 0 ? ' <span class="tag">Main device</span>' : "") + '</div>' +
      '<div class="psub">' + esc(n.id) + (co ? " · " + co + (n.hasCoords || n.setup ? (n.hasCoords ? "" : " (approximate position)") : " (approximate position)") : " · no coordinates") + '</div>' +
      '<div class="su-st">' + statusOf(p, n) + '</div>' + devReadLine(p, n) + '<div class="psub">Battery ' + n.batt + '%' + (u ? " · last data " + H.fmtAge(Math.round(u.seen)) + " ago" : "") + '</div></div></li>';
  }
  /* "Devices on this pond": used in the pond drawer */
  function avgLine(p) {
    var st = Core.evalPond ? Core.evalPond(p.id) : null, c = st && st.contrib;
    if (!c || p.nodes.length < 2) return "";
    var why = (st.devReads || []).filter(function (d) { return !d.in; }).map(function (d) { return d.name + (d.why === "offline" ? " (offline)" : " (sensor reading not plausible)"); });
    return '<p class="small" style="margin:0 0 var(--sp-2)"><b>Pond value = average of ' + c.n + ' of ' + c.total + ' devices</b>' + (why.length ? ' · left out: ' + esc(why.join(", ")) : "") + '. Each device keeps its own four sensors; an alert on one device still shows even if the average looks fine.</p>';
  }
  function devReadLine(p, n) {
    var st = Core.evalPond ? Core.evalPond(p.id) : null, d = st && (st.devReads || []).filter(function (x) { return x.id === n.id; })[0];
    if (p.nodes.length < 2) return "";
    if (!d || !d.r) return '<div class="psub">Own readings: none right now' + (d && d.why === "offline" ? " (device offline)" : "") + '</div>';
    return '<div class="su-rd">Oxygen ' + d.r["do"] + ' mg/L · pH ' + d.r.ph + ' · ' + d.r.t + ' °C · EC ' + d.r.ec + ' µS/cm' + (d.in ? "" : ' <span class="psub">(not in the average)</span>') + '</div>';
  }
  function devicesCard(p) {
    return '<div class="card su-card"><h3>Devices on this pond</h3><p class="small muted" style="margin:0 0 var(--sp-2)">Where each device sits, with its photo. An alert always says which device and which side raised it.</p>' + avgLine(p) + sketch(p) +
      '<ul class="su-devs">' + p.nodes.map(function (n, i) { return devCard(p, n, i); }).join("") + '</ul>' +
      '<div class="acts"><a class="btn sm" href="#/farmer/' + esc(p.farmerId || "") + '">Manage devices</a></div></div>';
  }

  /* ---------- Farmers ---------- */
  function worstState(f) {
    var rk = { critical: 0, warning: 1, watch: 2, device: 3, offline: 4, normal: 5 }, w = null, np = 0, nd = 0;
    Setup.pondsOf(f.id).forEach(function (x) { np++; if (x.p) { nd += x.p.nodes.length; if (w == null || rk[x.p.state] < rk[w]) w = x.p.state; } });
    return { np: np, nd: nd, w: w };
  }
  function farmerForm() {
    var f = farmerDraft(), e = st.FE;
    return '<form class="su-form" data-su-form="farmer" novalidate aria-labelledby="fhTitle"><h2 id="fhTitle">Register a farmer</h2><p class="small muted" style="margin:0 0 var(--sp-3)">Sample values are filled in. Change any of them, or press <b>Use other sample values</b>.</p>' +
      '<div class="su-grid">' + fld("fn", "Name", inp("fn", "f.name", f.name, e.name), e.name) + fld("fp", "Mobile number", inp("fp", "f.phone", f.phone, e.phone, { inputmode: "tel" }), e.phone) +
      fld("fv", "Village", inp("fv", "f.village", f.village, e.village), e.village) + fld("fd", "District", sel("fd", "f.district", f.district, Object.keys(PG.DISTRICTS).map(function (d) { return [d, d]; }), e.district), e.district) + '</div>' +
      '<div class="acts su-act"><button type="submit" class="btn btn-primary">Register farmer</button><button type="button" class="btn" data-su-act="demo-farmer">Use other sample values</button></div></form>';
  }
  function viewFarmers() {
    var all = Setup.farmers(), q = st.q.trim().toLowerCase(), list = all.filter(function (f) { return !q || (f.name + " " + f.phone + " " + f.village + " " + f.district).toLowerCase().indexOf(q) >= 0; }), cap = 12, show = st.all || q ? list : list.slice(0, cap);
    var c = Setup.counts();
    var rows = show.map(function (f) {
      var w = worstState(f);
      var on = st.fid === f.id;
      return '<tr data-farmer="' + esc(f.id) + '" data-fopen="' + esc(f.id) + '"' + (on ? ' class="sel" aria-current="true"' : "") + '><td data-l="Farmer"><a class="pname" href="#/farmer/' + esc(f.id) + '" data-fopen="' + esc(f.id) + '">' + esc(f.name) + '</a>' + (f.seeded ? "" : ' <span class="tag main">New</span>') + '</td><td data-l="Mobile">' + esc(f.phone) + '</td><td data-l="Village">' + esc(f.village) + ', ' + esc(f.district) + '</td><td class="num" data-l="Ponds">' + w.np + '</td><td class="num" data-l="Devices">' + w.nd + '</td><td data-l="Status">' + (w.w ? H.chip(w.w) : '<span class="muted">No devices yet</span>') + '</td></tr>';
    }).join("");
    return H.head("Farmers") +
      H.banner("<b>Setup.</b> Register a farmer, add a pond under the farmer, then install devices on the pond. Everything you add stays in this browser. Farmers cannot register themselves yet.") +
      '<div class="card su-card" style="margin-bottom:var(--sp-4)">' + farmerForm() + '</div>' +
      '<div class="tcard"><div class="tc-h"><h2>All farmers</h2><span class="muted">' + list.length + ' of ' + all.length + (c.farmers ? " · " + c.farmers + " registered here" : "") + '</span></div>' +
      '<div class="toolbar" style="padding:0 var(--sp-3)"><div class="search"><input id="suq" type="search" data-suq="1" placeholder="Search farmers" aria-label="Search farmers" value="' + esc(st.q) + '"></div></div>' +
      '<div class="tw simple nw stack" data-keep="sufw" tabindex="0" role="region" aria-label="Farmers, scrollable table"><table><thead><tr><th>Farmer</th><th>Mobile</th><th>Village</th><th class="num">Ponds</th><th class="num">Devices</th><th>Status</th></tr></thead><tbody id="sufb">' + (rows || '<tr><td colspan="6" class="emptyrow">No farmers match this search.</td></tr>') + '</tbody></table></div>' +
      (!st.all && !q && list.length > cap ? '<div class="pager"><span>Showing ' + cap + ' of ' + list.length + '</span><span class="sp"></span><button type="button" class="pbtn" data-su-act="all">Show all ' + list.length + '</button></div>' : "") + '</div>';
  }

  /* ---------- Farmer profile ---------- */
  function pondForm(f) {
    var d = pondDraft(f.id), e = st.PE[f.id] || {};
    return '<form class="su-form" data-su-form="pond" data-fid="' + esc(f.id) + '" novalidate aria-labelledby="ph-' + esc(f.id) + '"><h2 id="ph-' + esc(f.id) + '">Add a pond</h2>' +
      '<div class="su-grid">' + fld("pn", "Pond name", inp("pn", "p.name", d.name, e.name, { fid: f.id }), e.name) +
      fld("pa", "Area (acres)", inp("pa", "p.acres", d.acres, e.acres, { fid: f.id, inputmode: "decimal" }), e.acres, "1 acre is about 0.4 hectare.") +
      fld("pm", "Species in the pond", sel("pm", "p.mix", d.mix, PG.MIXES.map(function (m) { return [m.id, m.name]; }), e.mix, { fid: f.id, hint: 1 }), e.mix, "Only fish that live in the surface layer, where the device floats. Limits are drafts that still need a fisheries expert.") + '</div>' +
      '<div class="acts su-act"><button type="submit" class="btn btn-primary">Add pond</button></div></form>';
  }
  function deviceForm(pid) {
    var d = deviceDraft(pid), e = st.DE[pid] || {}, pe = st.photoErr[pid], id = function (k) { return k + "-" + pid; };
    var thumb = d.photo ? '<figure class="su-ph su-pv"><img src="' + esc(d.photo) + '" alt="Photo chosen for this device" width="96" height="72"><figcaption class="psub">' + (d.photoKind === "demo" ? "Sample photo" : "Your photo") + '</figcaption></figure>' : "";
    return '<form class="su-form su-dform" data-su-form="device" data-pid="' + esc(pid) + '" novalidate aria-labelledby="dh-' + esc(pid) + '"><h4 id="dh-' + esc(pid) + '">Add a device to this pond</h4>' +
      '<div class="su-grid">' + fld(id("dn"), "Device name", sel(id("dn"), "d.name", d.name, Setup.NAMES.map(function (n) { return [n, n]; }), e.name, { pid: pid }), e.name) +
      fld(id("ds"), "Side of the pond", sel(id("ds"), "d.side", d.side, Setup.SIDES, e.side, { pid: pid }), e.side) +
      fld(id("dla"), "Latitude (optional)", inp(id("dla"), "d.lat", d.lat, e.lat, { pid: pid, inputmode: "decimal", ph: "24.7500" }), e.lat) +
      fld(id("dlo"), "Longitude (optional)", inp(id("dlo"), "d.lon", d.lon, "", { pid: pid, inputmode: "decimal", ph: "90.4000" }), "") + '</div>' +
      '<div class="acts su-act" style="margin-top:0"><button type="button" class="btn sm" data-su-act="demo-coords" data-pid="' + esc(pid) + '">Use estimated coordinates</button><span class="psub">Estimated coordinates are near the pond and the side you chose.</span></div>' +
      '<div class="su-f' + (e.photo || pe ? " bad" : "") + '"><label for="' + id("dph") + '">Photo of the device</label><div class="su-photo">' + thumb + '<div><input id="' + id("dph") + '" type="file" accept="image/*" data-su="d.photo" data-pid="' + esc(pid) + '"' + (e.photo || pe ? ' aria-invalid="true" aria-describedby="' + id("dph") + '-e"' : "") + '>' +
      '<div class="acts" style="margin-top:var(--sp-2)"><button type="button" class="btn sm" data-su-act="demo-photo" data-pid="' + esc(pid) + '">' + H.ic("camera", "s16") + 'Use a sample photo</button>' + (d.photo ? '<button type="button" class="btn btn-ghost sm" data-su-act="clear-photo" data-pid="' + esc(pid) + '">Remove photo</button>' : "") + '</div></div></div>' +
      ((e.photo || pe) ? '<p class="su-err" id="' + id("dph") + '-e" role="alert">' + esc(pe || e.photo) + '</p>' : '<p class="psub su-h">The photo is resized and kept in this browser only. It is not uploaded.</p>') + '</div>' +
      '<div class="acts su-act"><button type="submit" class="btn btn-primary">' + H.ic("plus", "s16") + 'Add device</button><button type="button" class="btn btn-ghost" data-su-act="hide-dform" data-pid="' + esc(pid) + '">Close</button></div></form>';
  }
  function pondBlock(f, x) {
    var p = x.p, hasDev = !!(p && p.nodes.length), open = st.open[x.id] || !hasDev, cap = x.rp ? x.rp : p;
    var acres = cap.acres, mixName = x.rp ? (PG.MIXES.filter(function (m) { return m.id === x.rp.mix; })[0] || {}).name : p.mixName;
    var head = '<div class="su-ph-h"><div><h3 style="margin:0">' + esc(x.name) + '</h3><div class="psub">' + esc(x.id) + ' · ' + acres + ' acres (' + (acres * 0.4047).toFixed(2) + ' ha) · ' + esc(mixName || "") + '</div></div>' + (p ? H.chip(p.state) : '<span class="chip s-offline dash">Not monitored yet</span>') + '</div>';
    var body = hasDev ? sketch(p) + '<ul class="su-devs">' + p.nodes.map(function (n, i) { return devCard(p, n, i); }).join("") + '</ul>'
      : '<p class="su-empty">No devices yet. This pond is not monitored until you add its first device.</p>';
    var more = hasDev ? '<p class="psub" style="margin:var(--sp-2) 0 0">The first device is the main device: it measures oxygen, pH, temperature and conductivity. Devices added after it report temperature and conductivity and raise their own offline, battery and tamper alerts.</p>' : "";
    var acts = '<div class="acts su-act">' + (hasDev ? '<button type="button" class="btn sm" data-pond="' + esc(x.id) + '">Open pond details</button>' : "") + (open ? "" : '<button type="button" class="btn btn-primary sm" data-su-act="show-dform" data-pid="' + esc(x.id) + '">' + H.ic("plus", "s16") + 'Add device</button>') + '</div>';
    return '<section class="card su-card su-pond" data-pondblock="' + esc(x.id) + '" aria-label="Pond ' + esc(x.name) + '">' + head + body + more + acts + (open ? deviceForm(x.id) : "") + '</section>';
  }
  /* The farmer's details open in the right-side drawer (same shell as the pond drawer), so the Farmers table stays visible behind it. */
  function farmerDrawer(id) {
    var f = Setup.farmerById(id);
    if (!f) return null;
    var ponds = Setup.pondsOf(f.id), w = worstState(f);
    return '<header class="dhead"><div class="dtitle"><h2 id="drawerTitle">' + esc(f.name) + '</h2><div class="dsub">' + esc(f.phone) + ' · ' + esc(f.village) + ', ' + esc(f.district) + '</div></div>' +
      '<button class="iconbtn plain x" aria-label="Close farmer details">' + H.ic("x") + '</button></header><div class="db"><div class="detail">' +
      '<div class="card su-card"><dl class="dlist"><dt>Mobile</dt><dd>' + esc(f.phone) + '</dd><dt>Village</dt><dd>' + esc(f.village) + ', ' + esc(f.district) + '</dd><dt>Ponds</dt><dd>' + w.np + ' · ' + w.nd + (w.nd === 1 ? ' device' : ' devices') + '</dd><dt>Record</dt><dd>' + (f.seeded ? "Demo farmer that came with the data" : "Registered here (demo)") + '</dd></dl></div>' +
      (Setup.storageWarning() ? '<div class="banner">' + H.ic("info", "s20") + '<div>This browser could not store all photos. They stay available in this tab only.</div></div>' : "") +
      '<h3 class="su-sec">Ponds</h3>' + (ponds.length ? ponds.map(function (x) { return pondBlock(f, x); }).join("") : '<p class="muted">No ponds yet. Add the first pond below.</p>') +
      '<div class="card su-card">' + pondForm(f) + '</div></div></div>';
  }

  /* ---------- events ---------- */
  function go(hash) { if (location.hash === hash) H.render(true); else location.hash = hash; }
  function key(el) { return el.dataset.su; }
  function setDraft(el) {
    var k = key(el), v = el.value, pid = el.dataset.pid, fid = el.dataset.fid;
    if (k.indexOf("f.") === 0) farmerDraft()[k.slice(2)] = v;
    else if (k.indexOf("p.") === 0) pondDraft(fid)[k.slice(2)] = v;
    else if (k.indexOf("d.") === 0 && k !== "d.photo") deviceDraft(pid)[k.slice(2)] = v;
  }
  document.addEventListener("input", function (e) {
    var el = e.target;
    if (el.dataset && el.dataset.suq) { st.q = el.value; $$("#sufb tr[data-farmer]").forEach(function (r) { r.hidden = !!st.q && r.textContent.toLowerCase().indexOf(st.q.toLowerCase()) < 0; }); return; }
    if (el.dataset && el.dataset.su && el.type !== "file") setDraft(el);
  });
  document.addEventListener("change", function (e) {
    var el = e.target; if (!el.dataset || !el.dataset.su) return;
    if (el.type === "file") {
      var pid = el.dataset.pid, d = deviceDraft(pid), f = el.files && el.files[0];
      readPhoto(f, function (url, err) { st.photoErr[pid] = err || ""; if (url) { d.photo = url; d.photoKind = "uploaded"; (st.DE[pid] || {}).photo = ""; } H.render(true); var n = $("#dph-" + pid); if (n) n.focus({ preventScroll: true }); });
      return;
    }
    setDraft(el);
  });
  document.addEventListener("submit", function (e) {
    var fm = e.target.closest && e.target.closest("[data-su-form]"); if (!fm) return;
    e.preventDefault();
    var kind = fm.dataset.suForm, r, first;
    if (kind === "farmer") {
      r = Setup.addFarmer(farmerDraft());
      if (r.ok) { st.FE = {}; st.F = null; H.toast("Farmer registered. Next: add a pond."); go("#/farmer/" + r.id); return; }
      st.FE = r.errors; first = "fn,fp,fv,fd".split(",").filter(function (i) { return r.errors[{ fn: "name", fp: "phone", fv: "village", fd: "district" }[i]]; })[0];
    } else if (kind === "pond") {
      var fid = fm.dataset.fid; r = Setup.addPond(fid, pondDraft(fid));
      if (r.ok) { st.PE[fid] = {}; delete st.PD[fid]; st.open[r.id] = true; H.toast("Pond " + r.id + " added. Now add its first device."); H.render(true); setTimeout(function () { var n = $("#dn-" + r.id); if (n) n.focus(); }, 0); return; }
      st.PE[fid] = r.errors; first = "pn,pa,pm".split(",").filter(function (i) { return r.errors[{ pn: "name", pa: "acres", pm: "mix" }[i]]; })[0];
    } else if (kind === "device") {
      var pid = fm.dataset.pid, dd = deviceDraft(pid); r = Setup.addDevice(pid, dd);
      if (r.ok) {
        var nm = dd.name, sd = Setup.sideLabel(dd.side); st.DE[pid] = {}; st.photoErr[pid] = ""; delete st.DD[pid]; st.open[pid] = true;
        H.toast("Device added: " + nm + ", " + sd + " side. You can add another."); H.render(true); setTimeout(function () { var n = $("#dn-" + pid); if (n) n.focus(); }, 0); return;
      }
      st.DE[pid] = r.errors; first = "dn,ds,dla,dph".split(",").filter(function (i) { return r.errors[{ dn: "name", ds: "side", dla: "lat", dph: "photo" }[i]]; })[0]; first = first && first + "-" + pid;
    }
    H.render(true);
    if (first) { var n = $("#" + first); if (n) n.focus({ preventScroll: false }); }
  });
  document.addEventListener("click", function (e) {
    var t = e.target, el;
    if (t.closest && t.closest("#gateGo")) { showGate(2); return; }
    if (t.closest && t.closest("#gateBack")) { showGate(1); return; }
    if (t.closest && t.closest("#gateAcct")) { Setup.signIn(); hideGate(); who(); var m = $("#main"); if (m) m.focus({ preventScroll: true }); H.toast("Signed in as " + Setup.ACCOUNT.name + "."); return; }
    if (t.closest && (el = t.closest("[data-signout]"))) { signOut(); return; }
    if (!t.closest || !(el = t.closest("[data-su-act]"))) return;
    var a = el.dataset.suAct, pid = el.dataset.pid;
    if (a === "demo-farmer") { var n = Setup.DEMO, i = (n.indexOf(n.filter(function (x) { return x.name === farmerDraft().name; })[0]) + 1) % n.length; st.F = JSON.parse(JSON.stringify(n[i < 0 ? 0 : i])); st.FE = {}; H.render(true); }
    else if (a === "all") { st.all = true; H.render(true); }
    else if (a === "show-dform") { st.open[pid] = true; H.render(true); setTimeout(function () { var n = $("#dn-" + pid); if (n) n.focus(); }, 0); }
    else if (a === "hide-dform") { st.open[pid] = false; H.render(true); }
    else if (a === "demo-coords") { var d = deviceDraft(pid), c = Setup.demoCoords(pid, d.side); if (c) { d.lat = String(c.lat); d.lon = String(c.lon); if (st.DE[pid]) st.DE[pid].lat = ""; } H.render(true); var n2 = $("#dla-" + pid); if (n2) n2.focus({ preventScroll: true }); }
    else if (a === "demo-photo") { var d2 = deviceDraft(pid); d2.photo = Setup.demoPhoto(d2.side, d2.name); d2.photoKind = "demo"; st.photoErr[pid] = ""; if (st.DE[pid]) st.DE[pid].photo = ""; H.render(true); }
    else if (a === "clear-photo") { var d3 = deviceDraft(pid); d3.photo = null; d3.photoKind = null; H.render(true); }
  });
  document.addEventListener("keydown", function (e) {
    var g = $("#gate"); if (!g || g.hidden) return;
    if (e.key === "Tab") {      // keep focus inside the sign-in dialog
      var f = $$("button", g).filter(function (b) { return b.getClientRects().length; }); if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  window.addEventListener("storage", function (ev) { if (ev.key === "finsight-admin-session") gate(); });

  window.AdminSetup = {
    init: function (h) { H = h; gate(); },
    viewFarmers: viewFarmers, farmerDrawer: farmerDrawer, farmerById: function (id) { return Setup.farmerById(id); }, setFarmer: function (id) { st.fid = id; }, farmerId: function () { return st.fid; },
    devLine: devLine, devicesCard: devicesCard, readPhoto: readPhoto, gate: gate, who: who
  };
})();
