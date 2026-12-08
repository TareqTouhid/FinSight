/* Farmer alert message table tests: which row each situation sends, where it names the place, and when the farmer hears nothing.
   Run:  python3 -m http.server 8765  then  NODE_PATH=$(npm root -g) node tests/messages.spec.js */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:8765/";
const V = require("../core/voice-scripts.js");
const fails = [], passes = [];
function ok(name, cond, detail) { (cond ? passes : fails).push(name + (cond ? "" : "  -> " + (detail || ""))); }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
(async () => {
  /* ---------- N: the selection rule on its own (pick), including conditions the simulator cannot raise yet ---------- */
  const P = V.pick;
  ok("N1 oxygen low: warning, and critical depends on an aerator the farmer can run", P({ k: "do", dir: "low", lv: 2 }) === "do_warn" && P({ k: "do", dir: "low", lv: 3, aerator: true }) === "do_crit_aer" && P({ k: "do", dir: "low", lv: 3, aerator: false }) === "do_crit" && P({ k: "do", dir: "low", lv: 3 }) === "do_crit");
  ok("N1 critical oxygen with hot water is its own row and wins over the aerator row", P({ k: "do", dir: "low", lv: 3, aerator: true, heat: true }) === "heat_do");
  ok("N1 high oxygen alone sends nothing; the admin's fish check or a distress report sends a row", P({ k: "do", dir: "high", lv: 2 }) === null && P({ k: "do", dir: "high", admin: true }) === "do_high_check" && P({ k: "do", dir: "high", distress: true }) === "do_high_distress");
  ok("N2 pH and temperature: low and high, warning and critical = 8 distinct rows", eq(["ph_low_warn", "ph_low_crit", "ph_high_warn", "ph_high_crit", "t_low_warn", "t_low_crit", "t_high_warn", "t_high_crit"], ["ph", "t"].flatMap(k => ["low", "high"].flatMap(d => [2, 3].map(lv => P({ k, dir: d, lv }))))) );
  ok("N2 a watch level (1) sends nothing", P({ k: "ph", dir: "low", lv: 1 }) === null && P({ k: "do", dir: "low", lv: 1 }) === null);
  ok("N3 EC and estimated TDS: a single unusual reading goes to the admin first, then the admin's check or a distress report sends a row",
    ["ec", "tds"].every(k => P({ k, dir: "low", lv: 2 }) === null && P({ k, dir: "low", admin: true }) === k + "_low" && P({ k, dir: "high", admin: true }) === k + "_high" && P({ k, dir: "low", distress: true }) === k + "_low_distress" && P({ k, dir: "high", distress: true }) === k + "_high_distress"));
  ok("N3 fish distress and an unknown substance each have their own urgent row", P({ distress: true }) === "distress" && P({ contam: true }) === "contam" && V.SCRIPTS.distress.sev === "urgent" && V.SCRIPTS.contam.sev === "urgent");
  ok("N4 every row id that pick can return exists in the table", ["do_warn", "do_crit_aer", "do_crit", "heat_do", "do_high_check", "do_high_distress", "ph_low_warn", "ph_low_crit", "ph_high_warn", "ph_high_crit", "t_low_warn", "t_low_crit", "t_high_warn", "t_high_crit", "ec_low", "ec_low_distress", "ec_high", "ec_high_distress", "tds_low", "tds_low_distress", "tds_high", "tds_high_distress", "distress", "contam"].every(id => V.SCRIPTS[id]));
  ok("N4 severity: warning rows are amber (care), urgent rows red, recovery quiet", V.sevClass(V.SCRIPTS.do_warn.sev) === "care" && V.sevClass(V.SCRIPTS.do_crit.sev) === "urgent" && V.sevClass(V.SCRIPTS.do_better.sev) === "info" && V.sevClass(V.SCRIPTS.do_closed.sev) === null);
  ok("N5 the aerator row asks to start it, then call; the no-aerator row only asks to call now", /Turn on the aerator now\. If you can’t start it, call us/.test(V.SCRIPTS.do_crit_aer.ven) && /এয়ারেটর এখনই চালু করুন। চালু করতে না পারলে আমাদের কল করুন/.test(V.SCRIPTS.do_crit_aer.vbn) && !/aerator/i.test(V.SCRIPTS.do_crit.en + V.SCRIPTS.do_crit.ven) && /এখনই আমাদের কল করুন/.test(V.SCRIPTS.do_crit.vbn));

  /* ---------- N6: msg() on small hand-made situations ---------- */
  const w = (o) => Object.assign({ kind: "water", pid: "PD-103", key: "do", active: true, lvNow: 3, peak: 3, recovering: false, start: 100, id: "INC-A" }, o);
  const pond = (aer) => ({ aerator: aer, nodes: [{ id: "H1", role: "hub", side: "centre" }, { id: "S1", role: "satellite", side: "north" }, { id: "S2", role: "satellite", name: "Ghat" }] });
  const ev = (open, st) => ({ open, units: ["H1", "S1", "S2"].map((id, k) => ({ id, role: k ? "satellite" : "hub", st: (st && st[id]) || "ok" })) });
  const mA = V.msg(w(), ev([w()]), pond(true)), mB = V.msg(w(), ev([w()]), pond(false));
  ok("N6 a critical pond-wide oxygen incident sends the aerator row when the pond has an aerator, the call-only row when not, with no place", mA.id === "do_crit_aer" && mB.id === "do_crit" && mA.loc === null && mB.loc === null && mA.sev === "urgent");
  ok("N6 an automatic aerator that is already running is not something the farmer starts", V.msg(w(), ev([w()]), Object.assign(pond(true), { guard: { ar: true } })).id === "do_crit");
  const d1 = w({ id: "INC-D1", scope: "device", u: "S1", start: 120 }), d2 = w({ id: "INC-D2", scope: "device", u: "S2", start: 130 });
  const m1 = V.msg(d1, ev([d1]), pond(false));
  ok("N7 one device critical, pond average normal: one urgent message that names its side", m1 && m1.id === "do_crit" && eq(m1.loc, V.SIDE.north) && V.text("do_crit", "103", "en", m1.loc) === "Pond 103, on the north side. Oxygen is very low. Call us now.");
  ok("N7 the place reads naturally in Bangla", V.text("do_crit", "103", "bn", m1.loc) === "১০৩ নম্বর পুকুর, উত্তর পাশে। অক্সিজেন খুব কম। এখনই আমাদের কল করুন।");
  const mm = [d1, d2].map(i => V.msg(i, ev([d1, d2]), pond(true)));
  ok("N7 two devices critical: ONE message, saying several spots, with the aerator row", mm[0] && !mm[1] && mm[0].id === "do_crit_aer" && eq(mm[0].loc, ["কয়েক জায়গায়", "at several spots"]), JSON.stringify(mm));
  const pw = w({ id: "INC-P" });
  ok("N7 when the pond itself is critical its devices do not send a second message", V.msg(d1, ev([pw, d1, d2]), pond(true)) === null && V.msg(pw, ev([pw, d1, d2]), pond(true)).id === "do_crit_aer" && eq(V.msg(pw, ev([pw, d1, d2]), pond(true)).loc, ["কয়েক জায়গায়", "at several spots"]));
  const dn = w({ id: "X", scope: "device", u: "S2" });
  ok("N7 a device with a name but no side is named by its name", eq(V.msg(dn, ev([dn]), pond(true)).loc, ["Ghat", "Ghat"]));
  const warn = w({ lvNow: 2, peak: 2 });
  ok("N8 warning oxygen sends the amber row; pH low and high critical send their own rows", V.msg(warn, ev([warn]), pond(true)).id === "do_warn" && V.sevClass(V.msg(warn, ev([warn]), pond(true)).sev) === "care" && V.msg(w({ key: "ph:low" }), ev([]), pond(true)).id === "ph_low_crit" && V.msg(w({ key: "ph:high", lvNow: 2, peak: 2 }), ev([]), pond(true)).id === "ph_high_warn");
  ok("N8 recovering oxygen is the quiet recovery row; a recovering pH sends nothing; a watch level sends nothing", V.msg(w({ recovering: true }), ev([]), pond(true)).id === "do_better" && V.msg(w({ key: "ph:low", recovering: true }), ev([]), pond(true)) === null && V.msg(w({ lvNow: 1, peak: 1 }), ev([]), pond(true)) === null);
  const heat = w({ id: "T", key: "t:high", lvNow: 2, peak: 2 });
  ok("N8 hot water with critical oxygen in the same pond sends the combined row", V.msg(w(), ev([w(), heat]), pond(true)).id === "heat_do");

  /* admin-only situations send the farmer nothing */
  const dv = (dev, u, role) => ({ kind: "device", dev, u, role: role || "satellite", pid: "PD-103", id: "D-" + dev + u, active: true });
  const quietCases = ["battery", "tamper", "gps", "sensorcheck"].map(k => V.msg(dv(k, "S1"), ev([]), pond(true)));
  ok("N9 low battery, tamper, a moved device and a probe check send no farmer message and have a stated reason", quietCases.every(x => x === null) && ["battery", "tamper", "gps", "sensorcheck"].every(k => typeof V.quiet(dv(k, "S1"), ev([]), pond(true)) === "string"));
  ok("N9 one device offline while the others still report: nothing for the farmer (hub or satellite)", V.msg(dv("offline", "S1"), ev([], { S1: "offline" }), pond(true)) === null && V.msg(dv("offline", "H1", "hub"), ev([], { H1: "offline" }), pond(true)) === null && /others still report/.test(V.quiet(dv("offline", "S1"), ev([], { S1: "offline" }), pond(true))));
  const allOff = { H1: "offline", S1: "offline", S2: "offline" };
  const off = ["H1", "S1", "S2"].map((u, k) => V.msg(dv("offline", u, k ? "satellite" : "hub"), ev([], allOff), pond(true)));
  ok("N10 every device silent, no urgent alert open: ONE warning message (from the hub), the amber no-reading row", off[0] && off[0].id === "dev_off" && !off[1] && !off[2] && V.sevClass(off[0].sev) === "care");
  const urgOpen = w();
  const off2 = V.msg(dv("offline", "H1", "hub"), ev([urgOpen], allOff), pond(true));
  ok("N10 every device silent while an urgent oxygen alert is open: the last-reading row, and the old urgent card is not repeated", off2 && off2.id === "off_urgent_do" && V.sevClass(off2.sev) === "urgent" && V.msg(urgOpen, ev([urgOpen], allOff), pond(true)) === null);
  const urgPh = w({ key: "ph:low" });
  ok("N10 the same with another urgent water alert uses the general last-reading row", V.msg(dv("offline", "H1", "hub"), ev([urgPh], allOff), pond(true)).id === "off_urgent");

  /* wording rules across the table */
  const bn = Object.entries(V.SCRIPTS).filter(([k]) => k !== "phone_off");
  ok("N11 every urgent row says \"now\" (এখনই) and every warning row is a check or a tell-us, never an order to act without advice", bn.filter(([, x]) => x.sev === "urgent").every(([, x]) => /এখনই/.test(x.bn) && /now/i.test(x.en)) && bn.filter(([, x]) => x.sev === "warn").every(([, x]) => !/এখনই/.test(x.bn)));
  ok("N11 the words \"phone button\" and ফোনের বোতাম appear nowhere in the farmer rows", bn.every(([, x]) => !/phone button|ফোনের বোতাম/.test(x.en + x.bn + x.ven + x.vbn)));
  ok("N11 the one that asks for a report to the pond owner (lime, new water, anything added) never advises a treatment", bn.every(([, x]) => !/(add|apply|use) (some )?(lime|chemical|salt|medicine)/i.test(x.en.replace(/before adding[^.]*/i, ""))));
  ok("N11 text and voice stay under a length a farmer can hear in one go (voice under 200 characters per language)", bn.every(([, x]) => x.vbn.length < 200 && x.ven.length < 200), bn.filter(([, x]) => x.vbn.length >= 200 || x.ven.length >= 200).map(a => a[0]).join());

  /* ---------- S: the real simulator ---------- */
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1700, height: 950 } }); await ctx.addInitScript(() => { try { if (!localStorage.getItem("finsight-admin-session")) localStorage.setItem("finsight-admin-session", JSON.stringify({ demo: true, name: "Riley Chen", email: "x@example.com", at: 1 })); } catch (e) {} });
  const pg = await ctx.newPage();
  pg.on("pageerror", e => fails.push("PAGE ERROR " + e.message));
  await pg.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await pg.goto(BASE);
  await pg.waitForFunction(() => window.frames[0] && frames[1] && frames[0].PG && frames[0].PG.debug && frames[1].FS21, null, { timeout: 15000 });
  await pg.waitForTimeout(600);
  const A = () => pg.frames().find(f => /admin/.test(f.url())), Fm = () => pg.frames().find(f => /farmer/.test(f.url()));
  const C = (code) => A().evaluate(code);
  const settle = (ms) => pg.waitForTimeout(ms || 450);
  /* what the farmer would be sent for a pond right now: [{id, loc}] of every open incident that sends something */
  await C(`window.__m=function(pid){PG.debug.evalAll();var e=FinSightCore.evalPond(pid),p=PG.PONDS.filter(function(x){return x.id===pid})[0];return e.open.map(function(i){var m=FinSightVoice.msg(i,e,p);return m?{id:m.id,key:i.key,dev:i.dev,u:i.u,scope:i.scope||null,loc:m.loc}:null}).filter(Boolean)}`);
  const fresh = async () => { await pg.evaluate(() => { FinSightCore.setOffline(false); FinSightCore.resetAll(); FinSightCore.jumpTo(840); }); await settle(700); };
  const PID = "PD-104", nodes = await C(`PG.PONDS.filter(function(x){return x.id==="${PID}"})[0].nodes.map(function(n){return n.id})`);
  ok("S0 the test pond has four devices", nodes.length === 4, JSON.stringify(nodes));

  await fresh();
  ok("S1 a calm pond sends the farmer nothing", eq(await C(`window.__m("${PID}")`), []));
  /* whole-pond critical oxygen: aerator row vs call-only row follows the pond's aerator flag */
  const crit = {};
  for (const aer of [true, false]) {
    await fresh(); await C(`PG.PONDS.filter(function(x){return x.id==="${PID}"})[0].aerator=${aer};PG.PONDS.filter(function(x){return x.id==="${PID}"})[0].guard=null`);
    await pg.evaluate((p) => FinSightCore.scenario(p, "critical"), PID); await settle(500);
    crit[aer] = (await C(`window.__m("${PID}")`)).filter(x => x.key === "do");
  }
  ok("S2 whole-pond critical oxygen: exactly one oxygen message, aerator row for a pond with an aerator and the call-only row for one without", crit[true].length === 1 && crit[true][0].id === "do_crit_aer" && crit[false].length === 1 && crit[false][0].id === "do_crit", JSON.stringify(crit));

  /* one device critical */
  await fresh(); await C(`(function(){var p=PG.PONDS.filter(function(x){return x.id==="${PID}"})[0];p.aerator=false;p.guard=null;p.nodes[1].side="north"})()`);
  await pg.evaluate(([p, u]) => FinSightCore.scenario(p, "critical", u), [PID, nodes[1]]); await settle(500);
  const one = (await C(`window.__m("${PID}")`)).filter(x => x.key === "do");
  ok("S3 one device critical: one urgent message that names that device's side, and the card text starts with the pond name then the place", one.length === 1 && one[0].id === "do_crit" && eq(one[0].loc, V.SIDE.north) && V.text(one[0].id, "104", "en", one[0].loc) === "Pond 104, on the north side. Oxygen is very low. Call us now.", JSON.stringify(one));

  /* devices that never reach the farmer */
  await fresh();
  await pg.evaluate(([p, u]) => FinSightCore.scenario(p, "battery", u), [PID, nodes[2]]); await settle(300);
  const bat = await C(`(function(){PG.debug.evalAll();var e=FinSightCore.evalPond("${PID}"),p=PG.PONDS.filter(function(x){return x.id==="${PID}"})[0];return {n:e.open.filter(function(i){return i.kind==="device"&&i.dev==="battery"}).length,msgs:window.__m("${PID}").length,quiet:e.open.filter(function(i){return i.dev==="battery"}).map(function(i){return FinSightVoice.quiet(i,e,p)})}})()`);
  ok("S4 a low battery on one device opens an admin incident and sends the farmer no message", bat.n >= 1 && bat.msgs === 0 && bat.quiet.every(q => /maintenance/.test(q)), JSON.stringify(bat));
  await fresh();
  await pg.evaluate(([p, u]) => FinSightCore.scenario(p, "tamper", u), [PID, nodes[2]]); await settle(300);
  ok("S5 tamper on one device sends the farmer nothing", eq(await C(`window.__m("${PID}")`), []));
  await fresh();
  await pg.evaluate(([p, u]) => FinSightCore.scenario(p, "offline", u), [PID, nodes[3]]); await pg.evaluate(() => FinSightCore.advance(45)); await settle(500);
  const o1 = await C(`(function(){PG.debug.evalAll();return {inc:FinSightCore.evalPond("${PID}").open.filter(function(i){return i.dev==="offline"}).length,msgs:window.__m("${PID}")}})()`);
  ok("S6 one device offline (the other three still report): an admin incident, and no farmer message", o1.inc === 1 && o1.msgs.length === 0, JSON.stringify(o1));
  await fresh();
  await pg.evaluate((p) => FinSightCore.scenario(p, "offline", "*"), PID); await pg.evaluate(() => FinSightCore.advance(45)); await settle(500);
  const oa = await C(`(function(){PG.debug.evalAll();return {inc:FinSightCore.evalPond("${PID}").open.filter(function(i){return i.dev==="offline"}).length,msgs:window.__m("${PID}")}})()`);
  ok("S7 every device offline: four admin incidents, ONE farmer message (the amber no-reading row)", oa.inc === 4 && oa.msgs.length === 1 && oa.msgs[0].id === "dev_off", JSON.stringify(oa));
  await fresh();
  await pg.evaluate((p) => FinSightCore.scenario(p, "critical"), PID); await settle(300); await pg.evaluate((p) => FinSightCore.advance(20), PID);
  await pg.evaluate((p) => FinSightCore.scenario(p, "offline", "*"), PID); await pg.evaluate(() => FinSightCore.advance(45)); await settle(500);
  const ou = await C(`window.__m("${PID}")`);
  ok("S8 every device offline during an open urgent oxygen alert: ONE message, the last-reading row (the old urgent card is replaced, not doubled)", ou.length === 1 && ou[0].id === "off_urgent_do", JSON.stringify(ou));

  /* the farmer app shows the right text and picks the right severity colour */
  await fresh(); await pg.evaluate(() => FinSightCore.scenario("PD-103", "warning")); await settle(700);
  const card = await Fm().evaluate(() => { FS21.render(); const c = document.querySelector("#main .vcard.care .vsay"); return c ? c.textContent : null; });
  ok("S9 a warning shows the amber card with the table wording, pond name first, no Urgent word", card && /^Pond 103\. Oxygen is low\. /.test(card) && !/Urgent/.test(card), String(card));
  await pg.evaluate(() => FinSightCore.scenario("PD-103", "critical")); await settle(700);
  const cardU = await Fm().evaluate(() => { FS21.render(); const c = document.querySelector("#main .vcard.urgent .vsay"); return c ? c.textContent : null; });
  ok("S9 a critical alert shows the red card, text ends with a call-us step", cardU && /^Pond 103\. Oxygen is very low\. /.test(cardU) && /call us/i.test(cardU) && !/phone button/i.test(cardU), String(cardU));
  const spoken = await Fm().evaluate(() => { const x = FS21.voice.list().find(v => v.c === "urgent"); return x ? FS21.voice.spokenBn(x.i) : null; });
  ok("S9 the spoken Bangla is the voice wording (starts with the pond number in words of the app, ends with call us)", spoken && /^১০৩ নম্বর পুকুর। পানিতে অক্সিজেন খুব কম। /.test(spoken) && /আমাদের কল করুন/.test(spoken), String(spoken));
  /* the admin follow-up says plainly when the farmer was not messaged */
  await fresh(); await pg.evaluate(([p, u]) => FinSightCore.scenario(p, "offline", u), [PID, nodes[3]]); await pg.evaluate(() => FinSightCore.advance(45)); await settle(400);
  await pg.evaluate((p) => { frames[0].location.hash = "#/pond/" + p; }, PID); await settle(1000);
  const fuNo = await A().evaluate(() => { const f = [...document.querySelectorAll("#drawer .fu")].find(x => /-OFF-/.test(x.dataset.fu)); const r = f && [...f.querySelectorAll(".fu-s")].find(x => x.querySelector(".fu-k").textContent === "Voice message"); return r ? r.textContent : null; });
  ok("S10 admin follow-up of one silent device says the farmer was not messaged, and why", fuNo && /Not sent/.test(fuNo) && /others still report/.test(fuNo), String(fuNo));
  console.log(passes.length + " passed, " + fails.length + " failed");
  fails.forEach(f => console.log("FAIL " + f));
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
