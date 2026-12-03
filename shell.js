/* FinSight simulator shell: control panel + side-by-side stage. All logic about readings, status, acks and messages lives in core/sim-core.js. */
(function () {
  "use strict";
  var Core = window.FinSightCore, PG = window.PG;
  Core.init(PG);
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var FARM = ["PD-103", "PD-142"];
  var ST = { normal: "Within range", watch: "Watch", warning: "Warning", critical: "Critical", device: "Device issue", offline: "Offline" };
  var view = "both", panelOpen = false, dragging = false, narrow = false;
  try { var v0 = sessionStorage.getItem("sx-view"); if (v0) view = v0; } catch (e) {}
  function hh(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pond() { return Core.pond(Core.sel()); }
  function chip(s, label) { return '<span class="chip s-' + s + (s === "offline" ? " dash" : "") + '">' + esc(label || ST[s]) + "</span>"; }
  function fAdmin() { return $("#fAdmin").contentWindow; }
  function fFarmer() { return $("#fFarmer").contentWindow; }

  /* ---------- layout: the admin app is drawn at a desktop width and scaled to fit; the farmer app sits in a phone frame ---------- */
  function layout() {
    narrow = window.innerWidth < 900;
    var eff = view;
    if (narrow && (eff === "both")) eff = "farmer";
    document.body.dataset.view = eff;
    $("#sxPanel").classList.toggle("closed", !panelOpen && !narrow);
    $("#sxPanelBtn").setAttribute("aria-expanded", String(panelOpen));
    $("#sxPanelLbl").textContent = panelOpen ? "Hide controls" : "Show controls";
    $$(".sx-tabs button").forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.view === eff)); });
    var views = $("#sxViews"), r = views.getBoundingClientRect(), padX = narrow ? 16 : 32, padY = 30;
    var availW = r.width - padX, availH = Math.max(300, r.height - padY - 16);
    var PW = 390, PH = 844, bz = narrow ? 0 : 16;
    function phone(maxS) {
      var s = Math.min(maxS, (availH - bz) / PH);
      if (narrow) s = Math.min(1, availW / PW, (availH) / PH);
      var clip = $("#sxPhnClip");
      clip.style.width = Math.round(PW * s + bz) + "px"; clip.style.height = Math.round(PH * s + bz) + "px";
      clip.classList.toggle("sx-bezel", !narrow);
      var f = $("#fFarmer"); f.style.width = PW + "px"; f.style.height = PH + "px"; f.style.transform = "scale(" + s + ")";
      return Math.round(PW * s + bz);
    }
    function admin(w) {
      var clip = $("#sxAdmClip"), abz = narrow ? 0 : 16;
      clip.classList.toggle("sx-screen", !narrow);
      w = Math.max(200, w - abz);
      var logical = narrow ? w : Math.max(1024, w), s = w / logical, h = clip.clientHeight || (availH - 20 - abz);
      var f = $("#fAdmin"); f.style.width = logical + "px"; f.style.height = Math.round(h / s) + "px"; f.style.transform = "scale(" + s + ")";
    }
    if (eff === "both") {
      var pw = phone(1.0);
      var aw = availW - pw - 16;
      requestAnimationFrame(function () { admin(Math.max(320, aw)); });
    } else if (eff === "admin") {
      requestAnimationFrame(function () { admin(availW); });
    } else if (eff === "farmer") {
      phone(narrow ? 1 : 1.12);
    }
  }

  /* ---------- panel rendering ---------- */
  function buildPondSelect() {
    var sel = $("#sxPond"), h = '<optgroup label="Shown in the farmer app (owner Monir Bepari)">';
    function opt(p) { return '<option value="' + p.id + '">' + p.id + " · " + esc(p.farmer) + " · " + p.district + "</option>"; }
    FARM.forEach(function (id) { h += opt(Core.pond(id)); });
    h += '</optgroup><optgroup label="Other ponds (admin dashboard only)">';
    PG.PONDS.forEach(function (p) { if (FARM.indexOf(p.id) < 0) h += opt(p); });
    sel.innerHTML = h + "</optgroup>";
    sel.value = Core.sel();
    buildDevSelect();
  }
  /* "Whole pond" applies a scenario to the pond (every device); picking one device applies it to that device only: its own oxygen, pH, battery, tamper or silence.
     The pond value is the average of the devices that report, so one device in trouble can raise its own alert while the pond average still looks fine. */
  function buildDevSelect() {
    var d = $("#sxDev"); if (!d) return;
    var p = Core.pond(Core.sel()), prev = d.value, FS = window.FinSightSetup;
    d.innerHTML = '<option value="">Whole pond (all devices)</option>' + (p ? p.nodes : []).map(function (n, i) { return '<option value="' + n.id + '">' + (i === 0 ? "Main device" : esc(n.name || n.id)) + (FS && n.side ? " · " + esc(FS.sideLabel(n.side)) + " side" : "") + "</option>"; }).join("");
    d.value = prev && d.querySelector('option[value="' + prev + '"]') ? prev : "";
  }
  var DEVSCEN = { offline: 1, online: 1, battery: 1, tamper: 1, moved: 1, deviceok: 1, critical: 1, warning: 1, watch: 1, ph: 1, normal: 1, recover: 1 };
  var SL = [["do", "Dissolved oxygen", "mg/L", 0.5, 12, 0.1], ["ph", "pH", "", 5, 10, 0.1], ["t", "Temperature", "°C", 15, 38, 0.1], ["ec", "EC", "µS/cm", 100, 1200, 10]];
  function buildSliders() {
    $("#sxSliders").innerHTML = SL.map(function (s) {
      return '<div><label for="sl-' + s[0] + '"><span>' + s[1] + '</span><output id="o-' + s[0] + '"></output></label><input type="range" id="sl-' + s[0] + '" data-k="' + s[0] + '" min="' + s[3] + '" max="' + s[4] + '" step="' + s[5] + '"></div>';
    }).join("");
  }
  var applyT = null, pending = {};
  function onSlider(e) {
    var k = e.target.dataset.k; if (!k) return;
    var v = +e.target.value; $("#o-" + k).textContent = fmtV(k, v);
    pending[k] = v;
    if (!applyT) applyT = setTimeout(function () { applyT = null; var vals = pending; pending = {}; Core.setWater(Core.sel(), vals); }, 160);
  }
  function fmtV(k, v) { var u = SL.filter(function (s) { return s[0] === k; })[0][2]; return (k === "ec" ? Math.round(v) : (+v).toFixed(1)) + (u ? " " + u : ""); }
  function renderPanel() {
    var p = pond(), st = Core.status(p); Core.flush();
    $("#sxClock").textContent = hh(Core.now()); $("#sxNow").textContent = hh(Core.now());
    var live = Core.live();
    $("#sxPlayLbl").textContent = Core.running() ? "Pause" : "Play";
    $$("#sxMode button").forEach(function (b) { b.setAttribute("aria-pressed", String((b.dataset.mode === "live") === live)); });
    $("#sxNowLbl").textContent = live ? "Dhaka" : "Demo"; $("#sxTz").textContent = live ? "Dhaka time · live" : "Demo time · manual";
    $$("#sxSpeed button").forEach(function (b) { b.setAttribute("aria-pressed", String(!live && b.dataset.rate === Core.rateName())); });
    $("#sxClockNote").textContent = live ? "Following the real clock in Bangladesh (Asia/Dhaka, UTC+6). Any speed, jump or pause control switches to Manual." : (Core.running() ? "Manual clock running. Oxygen is lowest near dawn." : "Paused. Press Play to continue.");
    $$("#sxNet button").forEach(function (b) { b.setAttribute("aria-pressed", String((b.dataset.net === "off") === Core.offline())); });
    $("#sxNetNote").textContent = Core.offline() ? "The phone has no signal. New alerts for PD-103 and PD-142 stay Pending delivery in the admin dashboard. Alerts already on the phone, and their voice clips, still work." : "The phone is online. Alerts for PD-103 and PD-142 reach it at once. Switch to No signal before starting a scenario to see Pending delivery, or after an alert has arrived to replay it offline.";
    var chips = chip(st.state);
    if (st.state !== st.water && st.water !== "normal") chips += chip(st.water, "Last known: " + ST[st.water]);
    if (st.batt < 20) chips += chip("device", "Battery " + st.batt + "%");
    if (st.tamper) chips += chip("device", "Hub " + ({ opened: "opened", power: "power cut", moved: "moved", removed: "removed", gps: "moved (GPS)" }[st.tamper.k] || "tamper"));
    var r = st.r;
    $("#sxLive").innerHTML = '<div class="sx-chips">' + chips + '</div><div class="sx-vals"><div><b>' + r["do"].toFixed(1) + "</b><span>DO mg/L</span></div><div><b>" + r.ph.toFixed(1) + "</b><span>pH</span></div><div><b>" + r.t.toFixed(1) + "</b><span>°C</span></div><div><b>" + r.ec + "</b><span>EC</span></div></div>" +
      '<div class="sx-note">' + esc(p.farmer) + ", " + esc(p.upazila) + ", " + esc(p.district) + " · " + esc(p.mixName) + " · last reading " + (st.seen < 120 ? Math.round(st.seen) + " min" : Math.round(st.seen / 60) + " h") + " ago</div>" +
      '<div class="sx-note">' + (FARM.indexOf(p.id) >= 0 ? "This pond is in the farmer app." : "Not in the farmer app: watch the admin dashboard.") + "</div>";
    $("#sxShowFarmer").disabled = FARM.indexOf(p.id) < 0;
    var pr = null; try { pr = Core.profileOf(p.id); } catch (x) {}
    $("#sxLimits").textContent = pr && pr.warn != null ? "Limits for this pond's species mix: oxygen Warning below " + pr.warn + " mg/L, Critical below " + pr.crit + " mg/L" + (pr.phLo != null ? ", pH " + pr.phLo + "–" + pr.phHi : "") + ". Temperature is shown but does not change the status." : "Limits follow the species mix of the selected pond. Temperature does not change the status.";
    if (!dragging) SL.forEach(function (s) { var k = s[0], el = $("#sl-" + k); if (el && document.activeElement !== el) { el.value = r[k]; $("#o-" + k).textContent = fmtV(k, r[k]); } });
    var a = Core.ackOf(p.id);
    $("#sxAckNote").textContent = a ? "Acknowledged " + (a.by === "farmer" ? "by the farmer in the app" : "by the admin") + " at " + hh(a.at) + "." : (st.state === "normal" ? "Nothing to acknowledge on this pond." : "Not acknowledged yet.");
    renderAgree();
  }
  function renderAgree() {
    var p = pond(), core = Core.status(p), rows = "", a = null, f = null;
    try { a = fAdmin().PG.debug.state(p.id); } catch (e) {}
    try { var E = fFarmer().FS21.state.EVAL[p.id]; if (E) f = { water: E.state, devs: E.devs }; } catch (e) {}
    function row(name, water, extra) { return '<div class="ar"><span>' + name + "</span>" + chip(water, ST[water]) + (extra || "") + "</div>"; }
    rows += a ? row("Admin dashboard", a.state) : '<div class="ar"><span>Admin dashboard</span><span>loading…</span></div>';
    if (FARM.indexOf(p.id) >= 0) {
      var fw = f ? f.water : null, dv = f ? (f.devs || []) : [];
      rows += f ? row("Farmer app", fw) + (dv.length ? '<div class="sx-note">Farmer app also shows: ' + dv.map(function (d) { return d === "offline" ? "Offline" : "Device issue"; }).join(", ") + "</div>" : "") : '<div class="ar"><span>Farmer app</span><span>loading…</span></div>';
      if (a && f) {
        var adminWater = a.water === "device" ? "normal" : a.water, off = a.state === "offline";
        var same = off || adminWater === fw;
        rows += '<div class="ar"><span>Water status</span><span class="v' + (same ? "" : " bad") + '">' + (same ? "Same in both" : "Differs") + "</span></div>";
        var ai = (a.inc || []).slice().sort().join(","), fi = ""; try { fi = Core.openIncs(p.id).map(function (i) { return i.id; }).sort().join(","); } catch (x) {}
        rows += '<div class="ar"><span>Incident IDs</span><span class="v' + (ai === fi ? "" : " bad") + '">' + (ai === fi ? "Same in both" : "Differs") + "</span></div>";
      }
    } else rows += '<div class="sx-note">Pick PD-103 or PD-142 to compare with the farmer app.</div>';
    $("#sxAgree").innerHTML = rows;
  }

  /* ---------- events ---------- */
  function flash(msg) { var n = $("#sxAckNote"); n.textContent = msg; }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("button"); if (!t) return;
    if (t.dataset.net) { Core.setOffline(t.dataset.net === "off"); return; }
    if (t.dataset.scen) { var dv = $("#sxDev"), p0 = Core.pond(Core.sel()), u0 = !DEVSCEN[t.dataset.scen] || !dv || !p0 ? undefined : dv.value ? dv.value : (t.dataset.scen === "offline" || t.dataset.scen === "online" ? "*" : undefined); Core.scenario(Core.sel(), t.dataset.scen, u0); return; }
    if (t.id === "sxClearSetup") { if (window.FinSightSetup) window.FinSightSetup.clearAll(); return; }
    if (t.dataset.mode || t.dataset.rate || t.dataset.jump || t.dataset.adv || t.id === "sxPlay") { try { if (t.dataset.mode === "live") sessionStorage.removeItem("sx-manual"); else sessionStorage.setItem("sx-manual", "1"); } catch (x) {} }
    if (t.dataset.mode) { Core.setLive(t.dataset.mode === "live"); return; }
    if (t.dataset.rate) { Core.setRate(t.dataset.rate); return; }
    if (t.dataset.jump) { Core.jumpTo(+t.dataset.jump); return; }
    if (t.dataset.adv) { Core.advance(+t.dataset.adv); return; }
    if (t.dataset.view) { view = t.dataset.view; try { sessionStorage.setItem("sx-view", view); } catch (x) {} layout(); return; }
    if (t.dataset.lang) { Core.setUI({ lang: t.dataset.lang }); return; }
    switch (t.id) {
      case "sxPlay": Core.running() ? Core.pause() : Core.play(); break;
      case "sxResetPond": Core.resetPond(Core.sel()); break;
      case "sxPanelBtn": panelOpen = !panelOpen; try { sessionStorage.setItem("sx-panel", panelOpen ? "1" : "0"); } catch (x) {} layout(); break;
      case "sxTheme": var cur = document.documentElement.dataset.theme; Core.setUI({ theme: cur === "dark" ? "light" : "dark" }); break;
      case "sxShowAdmin": if (view === "farmer") { view = "both"; layout(); } try { fAdmin().location.hash = "#/pond/" + Core.sel(); } catch (x) {} break;
      case "sxShowFarmer": if (view === "admin") { view = "both"; layout(); } try { fFarmer().location.hash = "#/pond/" + Core.sel(); } catch (x) {} break;
      case "sxSendMsg":
        var p = pond(), m = Core.sendMessage({ scope: "pond", pond: p.id, type: "Advice", text: "আজ রাতে ভারী বৃষ্টির সম্ভাবনা। এয়ারেটর প্রস্তুত রাখুন।", en: "Heavy rain is possible tonight. Keep the aerator ready." });
        flash("Message sent to " + p.farmer + " (" + p.id + ")." + (FARM.indexOf(p.id) >= 0 ? " Open Messages in the farmer app." : " That pond is not in the farmer app, but the admin Messages page lists it."));
        break;
      case "sxReset":
        if (t.dataset.arm === "1") { t.dataset.arm = ""; t.textContent = "Reset the whole demo"; Core.resetAll(); }
        else { t.dataset.arm = "1"; t.textContent = "Click again to confirm"; setTimeout(function () { t.dataset.arm = ""; t.textContent = "Reset the whole demo"; }, 3500); }
        break;
    }
  });
  $("#sxPond").addEventListener("change", function (e) { Core.setSel(e.target.value); });
  $("#sxSliders").addEventListener("input", onSlider);
  $("#sxSliders").addEventListener("pointerdown", function () { dragging = true; });
  document.addEventListener("pointerup", function () { dragging = false; });
  window.addEventListener("resize", function () { layout(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panelOpen && !narrow) { panelOpen = false; layout(); $("#sxPanelBtn").focus(); } });

  var tAgree = null;
  function refresh() { renderPanel(); clearTimeout(tAgree); tAgree = setTimeout(renderAgree, 250); }
  Core.subscribe(function (k) {
    if (k === "quiet") return;
    if (k === "ui") { applyUI(); return; }
    if (k === "sel") { $("#sxPond").value = Core.sel(); buildDevSelect(); }
    if ($("#sxPond").options.length !== PG.PONDS.length) buildPondSelect();
    else if ($("#sxDev") && $("#sxDev").options.length !== (Core.pond(Core.sel()) || { nodes: [] }).nodes.length) buildDevSelect();
    refresh();
  });
  function applyUI() {
    var u = Core.ui(), t = u.theme;
    if (t !== "dark") t = "light";
    document.documentElement.dataset.theme = t;
    $("#sxThemeLbl").textContent = t === "dark" ? "Light" : "Dark";
    $$(".sx-seg [data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === (u.lang || "en"))); });
  }
  /* every new visit opens on the real Bangladesh time; Manual only lasts for the tab where it was chosen */
  try { if (!sessionStorage.getItem("sx-manual") && !Core.live()) Core.setLive(true); } catch (e) { if (!Core.live()) Core.setLive(true); }
  buildPondSelect(); buildSliders(); applyUI(); layout(); renderPanel();
  Core.startTicker(1000);
  setInterval(renderAgree, 2000);
  $("#fAdmin").addEventListener("load", function () { setTimeout(renderAgree, 400); });
  $("#fFarmer").addEventListener("load", function () { setTimeout(renderAgree, 400); });
  window.FinSightShell = { layout: layout, setView: function (v) { view = v; layout(); } };
})();
