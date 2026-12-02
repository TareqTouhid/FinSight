/* Second-round audit regression tests. Run with the repo served on :8765:
   NODE_PATH=$(npm root -g) node tests/audit.spec.js */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:8765/";
const fails = [], passes = [];
function ok(name, cond, detail) { (cond ? passes : fails).push(name + (cond ? "" : "  -> " + (detail || ""))); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1700, height: 950 } }); const pg = await ctx.newPage();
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
  const hubMis = await A().evaluate(() => { PG.debug.evalAll(); return PG.PONDS.map(p => { const s = FinSightCore.status(p), u = FinSightCore.units(p.id)[0]; return { id: p.id, seen: [s.seen, u.seen], off: [s.offline, u.st === "offline"], dev: [s.devBad, u.st === "device"], tam: [!!s.tamper, !!u.tamper] }; }).filter(x => x.seen[0] !== x.seen[1] || x.off[0] !== x.off[1] || (!x.off[0] && x.dev[0] !== x.dev[1]) || x.tam[0] !== x.tam[1]); });
  ok("A7 hub seen / offline / device / tamper agree between status and engine for all 50 ponds", hubMis.length === 0, JSON.stringify(hubMis.slice(0, 5)));

  /* A8: "Need attention" has one definition: KPI number, debug count and the filtered pond list match */
  const att = await A().evaluate(() => { PG.debug.evalAll(); location.hash = "#/"; return new Promise(r => setTimeout(() => { const k = [...document.querySelectorAll(".kpi")].find(x => /Need attention/.test(x.innerText)); r({ kpi: +k.querySelector(".kn").innerText, dbg: PG.debug.needAttention(), list: PG.debug.filterCount("attention"), title: k.title }); }, 500)); });
  ok("A8 Need attention KPI = ponds with an open water incident = filtered list", att.kpi === att.dbg && att.dbg === att.list && /open water incident/.test(att.title), JSON.stringify(att));

  /* A9: incident IDs made from live events survive the demo day rolling over (seeded history re-anchors with the demo day by design) */
  const ids = await A().evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(1300); FinSightCore.scenario("PD-110", "critical"); FinSightCore.advance(30); const before = FinSightCore.incidents("PD-110").map(i => i.id).filter(x => x.slice(-13) >= "20261120T0000"); FinSightCore.advance(200); const after = FinSightCore.incidents("PD-110").map(i => i.id); return { before, after, base: FinSightCore.dayBase() }; });
  ok("A9 incident IDs are the same after the clock passes midnight", ids.base >= 1 && ids.before.length > 0 && ids.before.every(x => ids.after.indexOf(x) >= 0), JSON.stringify(ids));

  await b.close();
  fails.forEach(f => console.log("FAIL " + f)); passes.forEach(p => console.log("PASS " + p));
  console.log("\n" + passes.length + " passed, " + fails.length + " failed"); process.exit(fails.length ? 1 : 0);
})();
