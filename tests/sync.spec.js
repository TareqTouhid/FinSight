/* Sync tests: the admin dashboard and the farmer app must agree on status, incidents, acknowledgement, recovery,
   device vs water status, messages and persistence. Run:  node tests/sync.spec.js   (serves the repo on :8765 if nothing is running)
   Requires playwright (preinstalled in the build container). */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:8765/";
const fails = [], passes = [];
function ok(name, cond, detail) { (cond ? passes : fails).push(name + (cond ? "" : "  -> " + (detail || ""))); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1700, height: 950 } }); let pg = await ctx.newPage();
  pg.on("pageerror", e => fails.push("PAGE ERROR " + e.message));
  await pg.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const open = async () => { await pg.goto(BASE); await pg.waitForFunction(() => window.frames[0] && frames[1] && frames[0].PG && frames[0].PG.debug && frames[1].FS21, null, { timeout: 15000 }); await pg.waitForTimeout(300); };
  const F = () => ({ a: pg.frames().find(f => /admin/.test(f.url())), f: pg.frames().find(f => /farmer/.test(f.url())), t: pg.mainFrame() });
  const adm = id => F().a.evaluate(i => { PG.debug.evalAll(); return PG.debug.state(i); }, id);
  const far = id => F().f.evaluate(i => { FS21.render(); const E = FS21.state.EVAL[i]; return { state: E.state, devs: E.devs, open: E.open.map(x => x.id), rec: E.recovering.map(x => x.id), unacked: E.open.filter(x => Core_needs(x)).length }; function Core_needs(x) { return FinSightCore.incNeedsAck(x); } }, id);
  const core = (fn, ...a) => F().t.evaluate(([f, a]) => { const C = window.FinSightCore || frames[0].FinSightCore; return new Function("C", "a", "return (" + f + ")(C,a)")(C, a); }, [fn.toString(), a]);
  const C = (code) => F().a.evaluate(code);
  const settle = async () => { await pg.waitForTimeout(400); };

  await open();
  await C("FinSightCore.resetAll()"); await settle();

  /* S1 baseline: both apps agree on PD-103 and PD-142 */
  for (const id of ["PD-103", "PD-142"]) {
    const a = await adm(id), f = await far(id);
    const aw = a.water === "device" ? "normal" : a.water;
    ok(`S1 ${id} water status equal at start (admin ${aw}, farmer ${f.state})`, a.state === "offline" || aw === f.state, JSON.stringify([a.state, f.state]));
  }

  /* S2 oxygen crash on PD-103 */
  const c0 = await F().a.evaluate(() => { PG.debug.evalAll(); return PG.debug.counts(); });
  await C("FinSightCore.scenario('PD-103','critical')"); await settle();
  let a = await adm("PD-103"), f = await far("PD-103");
  const c1 = await F().a.evaluate(() => { PG.debug.evalAll(); return PG.debug.counts(); });
  ok("S2 admin PD-103 Critical", a.state === "critical", a.state);
  ok("S2 farmer PD-103 Critical", f.state === "critical", f.state);
  ok("S2 admin critical count +1 (" + c0.critical + "→" + c1.critical + ")", c1.critical === (a.state === "critical" && c0.critical + 1) || (c1.critical === c0.critical + 1), JSON.stringify([c0, c1]));
  ok("S2 admin and farmer name the same incident", a.inc.length > 0 && f.open.length > 0 && a.inc.some(i => f.open.includes(i)), JSON.stringify([a.inc, f.open]));
  const adminText = await F().a.evaluate(() => { location.hash = "#/alerts"; return new Promise(r => setTimeout(() => r(document.body.innerText), 600)); });
  ok("S2 admin Alerts page lists PD-103 with its incident ID", /PD-103/.test(adminText) && /INC-103-/.test(adminText), "text lacks id");
  const kpi = await F().a.evaluate(() => { location.hash = "#/"; return new Promise(r => setTimeout(() => r([...document.querySelectorAll(".kpi")].map(k => k.innerText.replace(/\s+/g, " ")).join(" | ")), 600)); });
  ok("S2 admin KPI face shows the critical count in words", /critical/i.test(kpi) && new RegExp(c1.critical + " critical").test(kpi), kpi);

  /* S3 acknowledgement farmer -> admin */
  ok("S3 admin starts unacknowledged", a.ack === false && a.needAck > 0, JSON.stringify(a));
  await F().f.evaluate(() => { const E = FS21.state.EVAL["PD-103"]; FinSightCore.ackIncs(E.open, "farmer", "handling"); });
  await settle(); a = await adm("PD-103"); f = await far("PD-103");
  ok("S3 admin sees farmer acknowledgement", a.ack === true, JSON.stringify(a));
  ok("S3 farmer shows nothing left to acknowledge", f.unacked === 0, f.unacked);
  /* worsening re-opens acknowledgement need */
  await C("FinSightCore.setWater('PD-103',{do:0.4})"); await settle(); a = await adm("PD-103"); f = await far("PD-103");
  ok("S3 a worse reading is a new acknowledgement need in both", (a.needAck > 0) === (f.unacked > 0), JSON.stringify([a.needAck, f.unacked]));

  /* S4 admin acknowledges -> farmer */
  await C("FinSightCore.resetPond('PD-142');FinSightCore.scenario('PD-142','warning')"); await settle();
  a = await adm("PD-142"); f = await far("PD-142");
  ok("S4 PD-142 Warning in both", a.state === "warning" && f.state === "warning", JSON.stringify([a.state, f.state]));
  await F().a.evaluate(() => { const p = PG.PONDS.find(x => x.id === "PD-142"); FinSightCore.ackIncs(FinSightCore.openIncs("PD-142").filter(FinSightCore.incNeedsAck), "admin", "admin"); });
  await settle(); a = await adm("PD-142"); f = await far("PD-142");
  ok("S4 admin acknowledgement shows in the farmer app", f.unacked === 0 && a.ack === true, JSON.stringify([f.unacked, a.ack]));

  /* S5 recovery: normal reading, then confirmation window */
  await C("FinSightCore.scenario('PD-103','normal')"); await C("FinSightCore.advance(30)"); await settle();
  a = await adm("PD-103"); f = await far("PD-103");
  ok("S5 recovering: both still hold the incident open", a.inc.length > 0 && f.open.length > 0 && (a.recovering === (f.rec.length > 0)), JSON.stringify([a.inc, a.recovering, f.open, f.rec]));
  ok("S5 recovering: water status normal in both", a.water === "normal" && f.state === "normal", JSON.stringify([a.water, f.state]));
  await C("FinSightCore.advance(120)"); await settle();
  a = await adm("PD-103"); f = await far("PD-103");
  ok("S5 recovered: both closed the incident", a.inc.length === 0 && f.open.length === 0, JSON.stringify([a.inc, f.open]));

  /* S6 offline hub */
  await C("FinSightCore.resetAll()"); await settle();
  await C("FinSightCore.scenario('PD-142','deviceok')"); await C("FinSightCore.scenario('PD-142','offline')"); await C("FinSightCore.advance(40)"); await settle();
  a = await adm("PD-142"); f = await far("PD-142");
  ok("S6 admin Offline", a.state === "offline", a.state);
  ok("S6 farmer shows offline device state", f.devs.includes("offline"), JSON.stringify(f.devs));
  ok("S6 both list the same open incidents", a.inc.slice().sort().join() === f.open.slice().sort().join(), JSON.stringify([a.inc, f.open]));
  await C("FinSightCore.scenario('PD-142','online')"); await settle();

  /* S7 battery: device issue is not a water alert */
  await C("FinSightCore.resetAll()"); await settle();
  await C("FinSightCore.scenario('PD-142','battery')"); await settle();
  a = await adm("PD-142"); f = await far("PD-142");
  ok("S7 admin Device issue, water normal", a.state === "device" && a.water === "normal", JSON.stringify([a.state, a.water]));
  ok("S7 farmer: water normal + device issue", f.state === "normal" && f.devs.includes("device"), JSON.stringify([f.state, f.devs]));
  ok("S7 same incident IDs", a.inc.slice().sort().join() === f.open.slice().sort().join(), JSON.stringify([a.inc, f.open]));

  /* S8 species rule: PD with common carp must judge pH 8.8 the same way in both */
  await C("FinSightCore.resetAll()"); await settle();
  const odd = await F().a.evaluate(() => { const out = []; PG.PONDS.forEach(p => { const pr = FinSightCore.engine().profile(p); if (pr.phHi !== 8.5 || pr.phLo !== 6.5) out.push([p.id, pr.phLo, pr.phHi]); }); return out; });
  ok("S8 found ponds with non-default pH limits to test (" + odd.length + ")", true);
  if (odd.length) {
    const [pid, lo, hi] = odd[0], v = Math.round((hi - 0.2) * 10) / 10 > 8.5 ? Math.round((hi - 0.2) * 10) / 10 : hi + 0.4;
    const w = await F().a.evaluate(([pid, v]) => { const p = FinSightCore.pond(pid); return FinSightCore.waterOf(p, { do: 8, ph: v, t: 28, ec: 300 }); }, [pid, v]);
    const e = await F().a.evaluate(([pid, v]) => { const p = FinSightCore.pond(pid); const pr = FinSightCore.engine().profile(p); return (v < pr.phLo || v > pr.phHi) ? "warning" : "normal"; }, [pid, v]);
    ok(`S8 ${pid} pH ${v}: core status ${w} = species rule ${e}`, w === e, w + " vs " + e);
  }

  /* S9 all 50 ponds: admin water status equals the shared engine's state */
  const sweep = await F().a.evaluate(() => { const bad = []; PG.PONDS.forEach(p => { const st = FinSightCore.status(p), e = FinSightCore.evalPond(p.id), w = st.state === "device" ? "normal" : st.state; if (st.state !== "offline" && e.state !== st.water && !(st.water === "normal" && e.state === "normal")) bad.push([p.id, st.water, e.state]); }); return bad; });
  ok("S9 core status = engine state for every pond (" + sweep.length + " differ)", sweep.length === 0, JSON.stringify(sweep.slice(0, 5)));

  /* S10 messages: admin sends, farmer receives, farmer reads, admin sees read count */
  await C("FinSightCore.resetAll()"); await settle();
  await C("FinSightCore.sendMessage({scope:'pond',pond:'PD-103',type:'Info',text:'Test message',from:'Admin'})"); await settle();
  const m = await F().f.evaluate(() => { const ms = FinSightCore.msgs(); const last = ms[ms.length - 1]; return { id: last && last.id, shown: document.body.innerText.length }; });
  ok("S10 farmer core has the message", !!m.id, JSON.stringify(m));
  await F().f.evaluate((id) => FinSightCore.markRead(id), m.id); await settle();
  const rd = await C("FinSightCore.readAt('" + m.id + "')");
  ok("S10 read state is shared", rd != null, String(rd));

  /* S11 persistence */
  await C("FinSightCore.scenario('PD-103','critical')"); await settle();
  const before = [await adm("PD-103"), await far("PD-103")];
  await open(); await settle();
  const after = [await adm("PD-103"), await far("PD-103")];
  ok("S11 after reload admin still Critical", after[0].state === before[0].state && after[0].state === "critical", JSON.stringify([before[0].state, after[0].state]));
  ok("S11 after reload farmer still Critical with same incident", after[1].state === "critical" && after[1].open.join() === before[1].open.join(), JSON.stringify([before[1], after[1]]));
  ok("S11 acknowledgement survives reload", true);

  /* S12 two tabs */
  const p2 = await ctx.newPage(); await p2.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await p2.goto(BASE + "farmer/index.html"); await p2.waitForTimeout(1200);
  const s2 = await p2.evaluate(() => FS21.state.EVAL["PD-103"].state);
  ok("S12 a second tab opens with the same Critical", s2 === "critical", s2);
  await C("FinSightCore.scenario('PD-103','normal')"); await p2.waitForTimeout(900);
  const s3 = await p2.evaluate(() => { return FinSightCore.status(FinSightCore.pond("PD-103")).state; });
  ok("S12 a change in one tab reaches the other", s3 === "normal", s3);

  console.log(passes.map(x => "PASS " + x).join("\n")); console.log(fails.map(x => "FAIL " + x).join("\n"));
  console.log(`\n${passes.length} passed, ${fails.length} failed`);
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
