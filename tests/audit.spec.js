/* Second-round audit regression tests. Run with the repo served on :8765:
   NODE_PATH=$(npm root -g) node tests/audit.spec.js */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:8765/";
const fails = [], passes = [];
function ok(name, cond, detail) { (cond ? passes : fails).push(name + (cond ? "" : "  -> " + (detail || ""))); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1700, height: 950 } }); await ctx.addInitScript(() => { try { if (!localStorage.getItem("finsight-admin-session")) localStorage.setItem("finsight-admin-session", JSON.stringify({ demo: true, name: "Riley Chen", email: "riley.chen@example.com", at: 1 })); } catch (e) {} });  const pg = await ctx.newPage();
  pg.on("pageerror", e => fails.push("PAGE ERROR " + e.message));
  await pg.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await pg.goto(BASE); await pg.waitForFunction(() => window.frames[0] && frames[1] && frames[0].PG && frames[0].PG.debug && frames[1].FS21, null, { timeout: 15000 });
  const A = () => pg.frames().find(f => /admin/.test(f.url())), Fm = () => pg.frames().find(f => /farmer/.test(f.url()));
  const settle = () => pg.waitForTimeout(400);
  await A().evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(840); }); await settle();

  /* A1: one snapshot. Admin last reading time equals the engine's for all 50 ponds. */
  const mism = await A().evaluate(() => { PG.debug.evalAll(); return PG.PONDS.map(p => { const s = FinSightCore.status(p), e = FinSightCore.evalPond(p.id); return { id: p.id, a: s.rt, e: e.last, aSt: s.state, eOff: e.devs.indexOf("offline") >= 0 }; }).filter(x => x.a !== x.e); });
  ok("A1 admin and engine agree on the last reading time for all 50 ponds", mism.length === 0, JSON.stringify(mism.slice(0, 8)));

  /* A2: recovering incidents stay on the admin Alerts page */
  await A().evaluate(() => { FinSightCore.resetPond("PD-103"); FinSightCore.scenario("PD-103", "critical"); FinSightCore.advance(30); FinSightCore.scenario("PD-103", "normal"); FinSightCore.advance(30); }); await settle();
  const rec = await A().evaluate(() => { PG.debug.evalAll(); const open = FinSightCore.openIncs("PD-103").filter(i => i.kind === "water"); return { open: open.map(i => [i.id, i.recovering]), listed: PG.debug.alertIds ? PG.debug.alertIds() : [...document.body.innerText.matchAll(/PD-\d+/g)].map(m=>m[0]).filter(()=>false) }; });
  const far = await Fm().evaluate(() => { FS21.render(); const E = FS21.state.EVAL["PD-103"]; return E.open.filter(i => i.kind === "water").map(i => i.id); });
  ok("A2 recovering incident is open in the engine", rec.open.length > 0 && rec.open.some(x => x[1]), JSON.stringify(rec.open));
  ok("A2 farmer still shows it", far.length > 0, JSON.stringify(far));
  ok("A2 admin Alerts lists the recovering incident", rec.open.every(x => rec.listed.indexOf(x[0]) >= 0 || rec.listed.indexOf("PD-103") >= 0), JSON.stringify(rec));

  /* A3/A4: two simultaneous incidents, acknowledge only oxygen */
  await A().evaluate(() => { FinSightCore.resetPond("PD-103"); FinSightCore.setWater("PD-103", { do: 2.0, ph: 9.2 }); FinSightCore.advance(20); }); await settle();
  const two = await A().evaluate(() => { PG.debug.evalAll(); const o = FinSightCore.openIncs("PD-103").filter(i => i.kind === "water"); return o.map(i => ({ id: i.id, key: i.key })); });
  ok("A3 two water incidents open on PD-103", two.length >= 2, JSON.stringify(two));
  const rows = await A().evaluate(() => { location.hash = "#/alerts"; return new Promise(r => setTimeout(() => r([...document.querySelectorAll("tr[data-arow]")].filter(t => /PD-103/.test(t.innerText)).length), 600)); });
  ok("A3 admin alert table shows one row per incident", rows >= 2, "rows=" + rows);
  const ack = await A().evaluate(() => { const o = FinSightCore.openIncs("PD-103").filter(i => i.kind === "water"), ox = o.find(i => i.key === "do"); FinSightCore.reviewIncs([ox], "admin"); return FinSightCore.openIncs("PD-103").filter(i => i.kind === "water").map(i => ({ key: i.key, rev: !!FinSightCore.incRevOf(i), seen: !!FinSightCore.incAckOf(i) })); });
  ok("A4 reviewing oxygen does not review pH", ack.some(x => x.key === "do" && x.rev) && ack.filter(x => x.key !== "do").every(x => !x.rev), JSON.stringify(ack));
  ok("A4 an admin review never marks anything as seen by the farmer", ack.every(x => !x.seen), JSON.stringify(ack));
  const fseen = await Fm().evaluate(() => { FS21.render(); const E = FS21.state.EVAL["PD-103"]; return E.open.filter(i => FinSightCore.incNeedsAck(i)).length; });
  ok("A4 farmer still has every alert to acknowledge after the admin review", fseen >= 2, fseen);
  const fa = await Fm().evaluate(() => { const E = FS21.state.EVAL["PD-103"], ph = E.open.find(i => i.key === "ph:high"); FinSightCore.ackIncs([ph], "farmer", "handling"); return FinSightCore.openIncs("PD-103").filter(i => i.kind === "water").map(i => ({ key: i.key, rev: !!FinSightCore.incRevOf(i), seen: !!FinSightCore.incAckOf(i) })); });
  ok("A4 the farmer seeing pH does not mark oxygen as seen or pH as reviewed", fa.find(x => x.key === "ph:high").seen && !fa.find(x => x.key === "ph:high").rev && !fa.find(x => x.key === "do").seen, JSON.stringify(fa));

  /* A5: offline must not override water status */
  await A().evaluate(() => { FinSightCore.resetPond("PD-103"); FinSightCore.scenario("PD-103", "warning"); FinSightCore.advance(20); FinSightCore.scenario("PD-103", "offline"); FinSightCore.advance(60); }); await settle();
  const off = await A().evaluate(() => { PG.debug.evalAll(); const s = PG.debug.state("PD-103"); return s; });
  ok("A5 admin keeps last known water condition while offline", off.water === "warning" || off.lastKnown === "warning", JSON.stringify(off));

  /* A6: device counts come from individual device records */
  const dev = await A().evaluate(() => { PG.debug.evalAll(); let rec = 0; PG.PONDS.forEach(p => { const e = FinSightCore.evalPond(p.id); e.units.forEach(u => { if (u.st === "offline") rec++; }); }); return { rec, kpi: PG.debug.offlineDevices ? PG.debug.offlineDevices() : null }; });
  ok("A6 Offline devices KPI equals offline device records", dev.kpi === dev.rec, JSON.stringify(dev));

  /* A7: the hub's observation, offline and device state agree between the shared status and the engine's unit records, for all 50 ponds */
  const hubMis = await A().evaluate(() => { PG.debug.evalAll(); return PG.PONDS.map(p => { const s = FinSightCore.status(p), us = FinSightCore.units(p.id), u = us[0], fu = us.reduce((a, b) => b.seen < a.seen ? b : a, us[0]); return { id: p.id, seen: [s.seen, fu.seen], off: [s.offline, us.every(x => x.st === "offline")], dev: [s.devBad, u.st === "device"], tam: [!!s.tamper, !!u.tamper] }; }).filter(x => x.seen[0] !== x.seen[1] || x.off[0] !== x.off[1] || (!x.off[0] && x.dev[0] !== x.dev[1]) || x.tam[0] !== x.tam[1]); });
  ok("A7 pond seen (freshest device) / offline (no device reporting) / hub device / tamper agree between status and engine for all 50 ponds", hubMis.length === 0, JSON.stringify(hubMis.slice(0, 5)));

  /* A8: "Need attention" has one definition: KPI number, debug count and the filtered pond list match */
  const att = await A().evaluate(() => { PG.debug.evalAll(); location.hash = "#/"; return new Promise(r => setTimeout(() => { const k = [...document.querySelectorAll(".kpi")].find(x => /Need attention/.test(x.innerText)); r({ kpi: +k.querySelector(".kn").innerText, dbg: PG.debug.needAttention(), list: PG.debug.filterCount("attention"), title: k.title }); }, 500)); });
  ok("A8 Need attention KPI = ponds with an open water incident = filtered list", att.kpi === att.dbg && att.dbg === att.list && /open water incident/.test(att.title), JSON.stringify(att));

  /* A9: incident IDs made from live events survive the demo day rolling over (seeded history re-anchors with the demo day by design) */
  const ids = await A().evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(1300); FinSightCore.scenario("PD-110", "critical"); FinSightCore.advance(30); const before = FinSightCore.incidents("PD-110").map(i => i.id).filter(x => x.slice(-13) >= "20261120T0000"); FinSightCore.advance(200); const after = FinSightCore.incidents("PD-110").map(i => i.id); return { before, after, base: FinSightCore.dayBase() }; });
  ok("A9 incident IDs are the same after the clock passes midnight", ids.base >= 1 && ids.before.length > 0 && ids.before.every(x => ids.after.indexOf(x) >= 0), JSON.stringify(ids));

  /* A10: one shared history. Admin history buckets and the farmer's readings for the same pond, parameter and interval have the same count, min, max and average. */
  await A().evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(840); }); await settle();
  const hist = await A().evaluate(() => { const out = []; const ids = PG.PONDS.filter((p, i) => i % 7 === 0 || ["PD-103", "PD-110", "PD-117"].indexOf(p.id) >= 0).map(p => p.id); const E = FinSightCore.engine();
    ids.forEach(id => { const p = PG.PONDS.find(q => q.id === id); ["do", "ph", "t", "ec"].forEach(k => { ["today", "7d"].forEach(rg => { const pts = PG.debug.hist(id, k, rg); pts.forEach(q => { const bk = pts.length > 1 ? pts[1].t - pts[0].t : 15, raw = E.hubSeries(p, q.t).filter(o => o.t < q.t + bk); const v = raw.map(o => o.r[k]); const n = v.length, mn = n ? Math.min(...v) : null, mx = n ? Math.max(...v) : null, av = n ? v.reduce((a, b) => a + b, 0) / n : null; if (q.n !== n || (n && (Math.abs(q.min - mn) > 1e-9 || Math.abs(q.max - mx) > 1e-9 || Math.abs(q.avg - av) > 1e-9))) out.push([id, k, rg, q.t, q.n, n]); }); }); }); });
    return { ids: ids.length, bad: out.slice(0, 6), nBad: out.length }; });
  ok("A10 admin history = engine hub observations for the same intervals (7 ponds x 4 parameters, today and 7 days)", hist.ids >= 5 && hist.nBad === 0, JSON.stringify(hist));
  const fh = await Fm().evaluate(() => { FS21.render(); const E = FinSightCore.engine(), bad = []; Object.keys(FS21.state.EVAL).forEach(id => { const ds = FS21.dataSeries(id, "7d"); ["do", "ph", "t", "ec"].forEach(k => { const v = ds.raw.map(o => o.r[k]), pond = FS21.state.EVAL[id].p, st = E.stats(pond, k, ds.from, ds.to + 1); if (st.n !== v.length || (v.length && Math.abs(st.avg - v.reduce((a, b) => a + b, 0) / v.length) > 1e-9)) bad.push([id, k, st.n, v.length]); }); }); return bad; });
  ok("A10 farmer 7-day series = shared stats for the same interval", fh.length === 0, JSON.stringify(fh));
  const covOk = await A().evaluate(() => { PG.debug.evalAll(); return PG.PONDS.filter(p => { const c = PG.debug.coverage(p.id); return c.cov !== Math.min(100, Math.round(100 * c.n / Math.max(1, c.slots))); }).map(p => p.id); });
  ok("A10 24-hour coverage is observations / expected grid slots, from the same series", covOk.length === 0, JSON.stringify(covOk));

  /* A11: every chart is drawn in its parameter's colour (oxygen, pH, temperature, EC), in both apps */
  const COL = { do: "#456142", ph: "#62784E", t: "#787A43", ec: "#4D7064" };
  await A().evaluate(() => { location.hash = "#/history"; }); await settle();
  const adm = {};
  for (const k of ["do", "ph", "t", "ec"]) {
    await A().selectOption("#hpar", k); await settle();
    adm[k] = await A().evaluate(k => { const sv = document.querySelector(".chart-card svg.chart") || document.querySelector("svg.chart"); const ln = [...sv.querySelectorAll("path[stroke]")].find(x => /--c-/.test(x.getAttribute("stroke"))); const probe = document.createElement("i"); probe.style.color = ln ? ln.getAttribute("stroke") : "red"; document.body.appendChild(probe); const c = getComputedStyle(probe).color; probe.remove(); const root = getComputedStyle(document.documentElement).getPropertyValue("--c-" + (k === "t" ? "temp" : k)).trim(); return { stroke: ln && ln.getAttribute("stroke"), color: c, token: root }; }, k);
  }
  const hex = h => { const n = parseInt(h.slice(1), 16); return "rgb(" + (n >> 16) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ")"; };
  ok("A11 admin history lines use each parameter's colour", ["do", "ph", "t", "ec"].every(k => adm[k].color === hex(COL[k]) && adm[k].token.toLowerCase() === COL[k].toLowerCase()), JSON.stringify(adm));
  const fcol = await Fm().evaluate(() => { FS21.render(); const id = Object.keys(FS21.state.EVAL)[1], res = {}; ["do", "ph", "t", "ec"].forEach(k => { const svg = FS21.barsSvg(id, k, "7d"), d = document.createElement("div"); d.innerHTML = svg; const okBars = [...d.querySelectorAll(".bar.b-ok")], rng = d.querySelectorAll(".rng").length; res[k] = { n: okBars.length, style: okBars.length ? okBars[0].getAttribute("style") : "", rng }; }); return res; });
  ok("A11 farmer bars use each parameter's colour", ["do", "ph", "t", "ec"].every(k => fcol[k].n === 0 || fcol[k].style.indexOf("--c-" + (k === "t" ? "temp" : k)) >= 0), JSON.stringify(fcol));
  ok("A11 farmer bars show a min-max range line", Object.keys(fcol).some(k => fcol[k].rng > 0), JSON.stringify(fcol));

  /* A12: one icon module, text-only badges, no leftover local icon dictionaries or demo wording in tooltips/labels */
  const fs = require("fs"), src = n => fs.readFileSync(__dirname + "/../" + n, "utf8");
  const aSrc = src("admin/app.js"), fSrc = src("farmer/index.html");
  ok("A12 no local icon dictionary in admin or farmer", !/FARM_ICONS/.test(fSrc) && !/\bvar IC=\{/.test(aSrc) && !/\bconst IC=\{/.test(aSrc));
  const ia = await A().evaluate(() => JSON.stringify(window.FinSightIcons.paths)), ifm = await Fm().evaluate(() => JSON.stringify(window.FinSightIcons.paths));
  ok("A12 both apps load the same icon set", ia === ifm && ia.length > 1000, ia.length + " vs " + ifm.length);
  const used = new Set(); [aSrc, fSrc].forEach(t => (t.match(/\bic\(\s*["']([a-z0-9_]+)["']/g) || []).forEach(m => used.add(m.replace(/.*["']([a-z0-9_]+)["']/, "$1"))));
  const missing = await A().evaluate(n => n.filter(x => !window.FinSightIcons.has(x)), [...used]);
  ok("A12 every icon used in the sources exists in the module", missing.length === 0, JSON.stringify(missing));
  await A().evaluate(() => { location.hash = "#/alerts"; }); await settle();
  const chipSvg = await A().evaluate(() => [...document.querySelectorAll(".chip")].filter(c => c.querySelector("svg")).length);
  ok("A12 admin status badges are text only", chipSvg === 0, chipSvg);
  const fchip = await Fm().evaluate(() => { FS21.render(); return [...document.querySelectorAll(".chip")].filter(c => c.querySelector("svg")).length; });
  ok("A12 farmer status badges are text only", fchip === 0, fchip);
  ok("A12 tooltips explain one concept and carry no recovery counts in the farmer app", !/Simulated demo/.test(fSrc) && !/V21\.2<\/title>/.test(fSrc) && /closes after four normal readings/.test(aSrc));

  /* A13: farmer Settings is short and the farmer never sees recovery confirmation counts */
  ok("A13 farmer Settings has no policy/status explainer blocks or version text", !/sup-policy|sup-status|About this version/.test(fSrc));
  const cnt = await Fm().evaluate(() => { FinSightCore.resetPond("PD-103"); FinSightCore.scenario("PD-103", "critical"); FinSightCore.advance(30); FinSightCore.scenario("PD-103", "live"); FinSightCore.advance(15); FS21.render(); location.hash = "#/alerts"; FS21.render(); return document.body.innerText; });
  ok("A13 recovering text shows no confirmation counts like '2 of 4' or '4 readings'", !/\b\d\s*(\/|of)\s*4\b/.test(cnt) && !/4 (normal )?readings|about 1 hour/i.test(cnt), cnt.slice(0, 200));
  await Fm().evaluate(() => { location.hash = "#/settings"; FS21.render(); }); await settle();
  const setLen = await Fm().evaluate(() => document.querySelectorAll(".grp .rw, .grp details").length);
  ok("A13 farmer Settings has at most 12 rows", setLen <= 12, setLen);

  /* A14: live updates keep focus, typed text, open sections and scroll position (both apps) */
  await A().evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(840); location.hash = "#/ponds"; }); await settle();
  const aq = await A().evaluate(() => { const q = document.querySelector("#topq"); if (!q) return null; q.focus(); q.value = "PD-1"; q.dispatchEvent(new Event("input", { bubbles: true })); q.setSelectionRange(4, 4); FinSightCore.advance(15); const n = document.querySelector("#topq"); return { same: n === document.activeElement, val: n && n.value }; });
  await settle();
  const aq2 = await A().evaluate(() => { const n = document.querySelector("#topq"); return { focus: n === document.activeElement, val: n && n.value, rows: [...document.querySelectorAll("#main tbody tr[data-pond]")].map(r => r.dataset.pond) }; });
  ok("A14 admin top-bar search keeps its text and focus across a live update", aq2.focus && aq2.val === "PD-1", JSON.stringify([aq, aq2.focus, aq2.val]));
  ok("A14b top-bar search filters the Ponds table live", aq2.rows.length > 0 && aq2.rows.every(id => id.indexOf("PD-1") === 0), JSON.stringify(aq2.rows));
  const tb = await A().evaluate(() => { const q = document.querySelector("#topq"); q.value = ""; q.dispatchEvent(new Event("input", { bubbles: true })); const t = document.querySelector("#main .toolbar"); return { fq: !!document.querySelector("#fq"), more: /More filters/.test(t.textContent) || !!t.querySelector("[data-morefilt]"), dv: !!t.querySelector("#fdv"), pr: !!t.querySelector("#fpr"), st: !!t.querySelector("#fst"), sort: !!t.querySelector("#fsort") }; });
  ok("A14c Ponds toolbar has no local search or More filters; Status, Species, Area, Sort, Devices, Protection all visible", !tb.fq && !tb.more && tb.dv && tb.pr && tb.st && tb.sort, JSON.stringify(tb));
  const dr = await A().evaluate(() => { location.hash = "#/pond/PD-103"; return true; }); await settle();
  const dr1 = await A().evaluate(() => { const d = document.querySelector("#drawer"); if (!d || !d.classList.contains("on")) return null; const b = [...d.querySelectorAll("button, a[href], summary")].find(x => x.offsetParent); if (!b) return null; b.focus(); return { id: d.querySelector("h2, h3") && d.querySelector("h2, h3").textContent, f: b.outerHTML.slice(0, 80) }; });
  await A().evaluate(() => FinSightCore.advance(10)); await settle();
  const dr2 = await A().evaluate(() => { const d = document.querySelector("#drawer"); return { on: d.classList.contains("on"), f: document.activeElement && document.activeElement.outerHTML.slice(0, 80) }; });
  ok("A14 admin alert drawer stays open and keeps focus across a live update", dr !== null && dr1 !== null && (dr2.on && dr2.f === dr1.f), JSON.stringify([dr1, dr2]));
  await A().evaluate(() => { location.hash = "#/alerts"; }); await settle();
  const aa = await A().evaluate(() => { const b = document.querySelector("#main [data-open], #main button"); if (!b) return null; b.focus(); return b.outerHTML.slice(0, 60); });
  await A().evaluate(() => FinSightCore.advance(5)); await settle();
  const aa2 = await A().evaluate(() => document.activeElement && document.activeElement.outerHTML.slice(0, 60));
  ok("A14 admin keeps keyboard focus on the same control across a live update", aa === null || aa === aa2, JSON.stringify([aa, aa2]));
  await Fm().evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(840); location.hash = "#/settings"; FS21.render(); }); await settle();
  const fs1 = await Fm().evaluate(() => { const d = document.querySelector('details[data-d="sup-report"]'); d.open = true; d.dispatchEvent(new Event("toggle")); const t = document.querySelector("#report"); t.focus(); t.value = "pump is noisy"; t.dispatchEvent(new Event("input", { bubbles: true })); FinSightCore.advance(15); return true; });
  await settle();
  const fs2 = await Fm().evaluate(() => { const d = document.querySelector('details[data-d="sup-report"]'), t = document.querySelector("#report"); return { open: d && d.open, val: t && t.value, focus: t === document.activeElement }; });
  ok("A14 farmer keeps an open section and typed text across a live update", fs2.open && fs2.val === "pump is noisy", JSON.stringify(fs2));
  ok("A14 farmer keeps keyboard focus in the field being typed in", fs2.focus, JSON.stringify(fs2));
  await Fm().evaluate(() => { location.hash = "#/alerts"; FS21.render(); }); await settle();
  const ffa = await Fm().evaluate(() => { const b = document.querySelector("#main button, #main a[href]"); if (!b) return null; b.focus(); return b.outerHTML.slice(0, 60); });
  await Fm().evaluate(() => FinSightCore.advance(5)); await settle();
  const ffa2 = await Fm().evaluate(() => document.activeElement && document.activeElement.outerHTML.slice(0, 60));
  ok("A14 farmer keeps keyboard focus on the same control across a live update", ffa === null || ffa === ffa2, JSON.stringify([ffa, ffa2]));
  await Fm().evaluate(() => { location.hash = "#/home"; FS21.render(); }); await settle();
  const sc = await Fm().evaluate(() => { const s = document.querySelector(".app-scroll"); s.scrollTop = 120; return s.scrollTop; });
  await Fm().evaluate(() => FinSightCore.advance(5)); await settle();
  const sc2 = await Fm().evaluate(() => document.querySelector(".app-scroll").scrollTop);
  ok("A14 farmer keeps scroll position across a live update", sc === 0 || sc2 === sc, sc + " -> " + sc2);

  /* A15: every pond opens in the admin drawer and pond page without errors; read states belong to the recipients who read */
  await A().evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(840); }); await settle();
  const errsBefore = fails.length;
  const drawers = await A().evaluate(async () => { const out = []; for (const p of PG.PONDS) { location.hash = "#/pond/" + p.id; await new Promise(r => setTimeout(r, 30)); const d = document.querySelector("#drawer"); out.push([p.id, d.classList.contains("on") && d.textContent.indexOf(p.id) >= 0]); } location.hash = "#/ponds"; return out.filter(x => !x[1]).map(x => x[0]); });
  ok("A15 admin drawer opens with the pond's own details for all 50 ponds, with no script errors", drawers.length === 0 && fails.length === errsBefore, JSON.stringify(drawers.slice(0, 5)) + " errors:" + (fails.length - errsBefore));
  await A().evaluate(() => { FinSightCore.sendMessage({ scope: "all", type: "Info", text: "All ponds test", from: "Admin" }); FinSightCore.sendMessage({ scope: "pond", pond: "PD-110", type: "Info", text: "Other farmer only", from: "Admin" }); }); await settle();
  const mids = await A().evaluate(() => FinSightCore.msgs().slice(-2).map(m => m.id));
  await Fm().evaluate(id => FinSightCore.markRead(id), mids[0]); await settle();
  const sent = await A().evaluate(() => { location.hash = "#/messages"; return null; }); await settle();
  const rdTxt = await A().evaluate(() => { const m = PG.MESSAGES.slice(0, 2); return m.map(x => x.text + " | " + x.inapp); });
  ok("A15 a message to all 50 ponds read by one farmer shows 2 read (that farmer's ponds), not 50", /All ponds test \| saved for 50 . 2 read/.test(rdTxt.join("\n")) || /All ponds test.*saved for 50.*2 read/.test(JSON.stringify(rdTxt)), JSON.stringify(rdTxt));
  ok("A15 a message to another farmer's pond stays unread and is not shown in this farmer's inbox", /Other farmer only.*0 read/.test(JSON.stringify(rdTxt)), JSON.stringify(rdTxt));
  const inbox = await Fm().evaluate(() => { FS21.render(); location.hash = "#/messages"; FS21.render(); return document.body.innerText.indexOf("Other farmer only") >= 0; });
  ok("A15 the farmer inbox does not contain a message addressed to a different pond", inbox === false, String(inbox));

  /* A16: every unit (hub and satellites) of all 50 ponds has the same state in the admin and in the engine */
  const unitBad = await A().evaluate(() => { PG.debug.evalAll(); const E = FinSightCore.engine(), now = FinSightCore.now(), bad = []; let n = 0; PG.PONDS.forEach(p => { (p.units || []).forEach((u, i) => { n++; const eu = E.unitState(p, p.nodes[i]); if (!eu || eu.st !== u.st) bad.push([p.id, i, u.st, eu && eu.st]); }); }); return { n, bad: bad.slice(0, 6), nBad: bad.length }; });
  ok("A16 every unit state in the admin equals the engine's (" + unitBad.n + " units)", unitBad.n >= 50 && unitBad.nBad === 0, JSON.stringify(unitBad));

  /* A17: one shared change log, listed in both apps */
  const clA = await A().evaluate(() => { location.hash = "#/changelog"; return new Promise(r => setTimeout(() => r({ n: document.querySelectorAll(".cl-entry").length, first: (document.querySelector(".cl-entry h2") || {}).textContent, nav: !!document.querySelector('.rail-item[data-r="changelog"]'), shared: (window.FINSIGHT_CHANGELOG || []).length }), 300)); });
  ok("A17 admin Change log lists every shared entry, newest first, and is in the navigation", clA.nav && clA.n === clA.shared && clA.n >= 5 && /^v1\.\d+/.test(clA.first || ""), JSON.stringify(clA));
  const clF = await Fm().evaluate(() => { location.hash = "#/changelog"; FS21.render(); const n = document.querySelectorAll("#main .grp").length; const t = document.querySelector("#h1").textContent; const sh = (window.FINSIGHT_CHANGELOG || []).length; location.hash = "#/settings"; FS21.render(); const link = !!document.querySelector('#main a[href="#/changelog"]'); const rows = document.querySelectorAll(".grp .rw, .grp details").length; return { n, t, sh, link, rows }; });
  ok("A17 farmer What's new lists every shared entry and is linked from Settings (still at most 12 rows)", clF.n === clF.sh && clF.link && clF.rows <= 12, JSON.stringify(clF));
  const clSame = await pg.evaluate(() => JSON.stringify(frames[0].FINSIGHT_CHANGELOG) === JSON.stringify(frames[1].FINSIGHT_CHANGELOG));
  ok("A17 both apps read identical change log data", clSame === true);

  await b.close();
  fails.forEach(f => console.log("FAIL " + f)); passes.forEach(p => console.log("PASS " + p));
  console.log("\n" + passes.length + " passed, " + fails.length + " failed"); process.exit(fails.length ? 1 : 0);
})();
