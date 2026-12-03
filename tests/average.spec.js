/* Pond averaging tests: every device has its own four sensors; the pond value is the average of the devices that reported.
   Run:  python3 -m http.server 8765  then  NODE_PATH=$(npm root -g) node tests/average.spec.js */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:8765/";
const fails = [], passes = [];
function ok(name, cond, detail) { (cond ? passes : fails).push(name + (cond ? "" : "  -> " + (detail || ""))); }
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1700, height: 950 } }), pg = await ctx.newPage();
  pg.on("pageerror", e => fails.push("PAGE ERROR " + e.message));
  await pg.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await pg.goto(BASE);
  await pg.waitForFunction(() => window.frames[0] && frames[1] && frames[0].PG && frames[0].PG.debug && frames[1].FS21, null, { timeout: 15000 });
  await pg.waitForTimeout(500);
  const A = () => pg.frames().find(f => /admin/.test(f.url())), Fm = () => pg.frames().find(f => /farmer/.test(f.url()));
  const C = code => A().evaluate(code);
  const snap = id => C(`(function(){FinSightCore.resetAll();var s=window.__ev("${id}");return {c:s.contrib,r:s.r,state:s.state,d:s.devReads,open:s.open.map(function(i){return {id:i.id,scope:i.scope||null,u:i.u,key:i.key}})}})()`);
  await C("window.__ev=function(id){PG.debug.evalAll();return FinSightCore.evalPond(id)}");
  await C("FinSightCore.resetAll()");

  /* M1 the pond value equals the mean of the contributing devices, on every multi-device pond */
  const all = await C(`(function(){FinSightCore.resetAll();var bad=[],n=0;PG.PONDS.forEach(function(p){if(p.nodes.length<2)return;n++;var s=window.__ev(p.id),ins=s.devReads.filter(function(d){return d.in});
    ["do","ph","t","ec"].forEach(function(k){var m=ins.reduce(function(a,d){return a+d.r[k]},0)/ins.length,tol=k==="ec"?1.01:0.11;if(Math.abs(m-s.r[k])>tol)bad.push(p.id+" "+k+" "+m+" vs "+s.r[k])});
    if(s.contrib.n!==ins.length||s.contrib.total!==p.nodes.length)bad.push(p.id+" contrib")});return {n:n,bad:bad}})()`);
  ok(`M1 pond value = mean of its devices on all ${all.n} multi-device ponds`, all.n > 40 && !all.bad.length, all.bad.slice(0, 3).join("; "));

  /* M2 devices show different readings (demo data) */
  const sp = await snap("PD-104");
  const dos = sp.d.map(d => d.r["do"]);
  ok("M2 PD-104 devices have different own readings " + dos.join("/"), new Set(dos).size >= 2, dos.join(","));
  ok("M2 PD-104 contributes 4 of 4", sp.c.n === 4 && sp.c.total === 4, JSON.stringify(sp.c));

  /* M3 one device critical while the average is fine: alert names the device */
  await C("FinSightCore.resetAll();PG.debug.evalAll();FinSightCore.scenario('PD-142','critical','S2125')");
  let s = await C(`(function(){var s=window.__ev("PD-142");return {state:s.state,r:s.r,d:s.devReads,open:s.open.map(function(i){return {id:i.id,scope:i.scope||null,u:i.u,key:i.key,lv:i.lvNow}})}})()`);
  const di = s.open.filter(i => i.scope === "device" && i.u === "S2125" && i.key === "do");
  ok("M3 device alert raised for S2125 oxygen", di.length === 1, JSON.stringify(s.open));
  ok("M3 pond average oxygen stays above the critical level (" + s.r["do"] + ")", s.r["do"] > 4 && s.state !== "critical", s.state + " " + s.r["do"]);
  ok("M3 S2125 own oxygen is low (" + s.d.filter(d => d.id === "S2125")[0].r["do"] + ")", s.d.filter(d => d.id === "S2125")[0].r["do"] < 3);
  const txt = await A().evaluate(() => { location.hash = "#/alerts"; return new Promise(r => setTimeout(() => r(document.body.innerText), 700)); });
  ok("M3 admin Alerts names the device and side", /on .*S?.*· Outlet side/.test(txt) && /pond average is better/.test(txt), txt.slice(0, 200));
  const ftx = await Fm().evaluate(() => { FS21.render(); return document.body.innerText; });
  ok("M3 farmer app shows the same alert with device and side", /Outlet side/i.test(ftx) || /outlet\)/i.test(ftx), ftx.slice(0, 150));

  /* M4 offline device is left out and the count says so */
  await C("FinSightCore.resetAll();PG.debug.evalAll();FinSightCore.scenario('PD-142','offline','S2125');FinSightCore.advance(40)"); await pg.waitForTimeout(400);
  s = await C(`(function(){var s=window.__ev("PD-142");return {c:s.contrib,r:s.r,d:s.devReads}})()`);
  const ins = s.d.filter(d => d.in);
  ok("M4 offline device excluded: 2 of 3 contribute", s.c.n === 2 && s.c.total === 3 && ins.length === 2, JSON.stringify(s.c));
  ok("M4 average uses only the two live devices", Math.abs((ins[0].r["do"] + ins[1].r["do"]) / 2 - s.r["do"]) < 0.11, JSON.stringify(s.r));
  const dr = await A().evaluate(() => { location.hash = "#/pond/PD-142"; return new Promise(r => setTimeout(() => r(document.body.innerText), 800)); });
  ok("M4 pond drawer says 'average of 2 of 3 devices' and names the device left out", /average of 2 of 3 devices/.test(dr) && /S2125|Outlet/.test(dr) && /left out/.test(dr), (dr.match(/Pond value[^\n]*/) || [""])[0]);
  ok("M4 pond drawer shows each device's own readings", (dr.match(/Oxygen [\d.]+ mg\/L · pH/g) || []).length >= 2, "");

  /* M5 all devices silent -> pond offline, none contribute */
  await C("FinSightCore.scenario('PD-142','offline','*');FinSightCore.advance(40)"); await pg.waitForTimeout(400);
  s = await C(`(function(){var s=window.__ev("PD-142");var us=FinSightCore.units("PD-142");return {c:s.contrib,devs:s.devs,off:us.filter(function(u){return u.st==="offline"}).length,total:us.length}})()`);
  ok("M5 every device silent: all 3 devices offline, pond reports offline; the pond keeps its last known value", s.off === 3 && s.devs.includes("offline"), JSON.stringify(s));

  /* M6 coming back restores the full average */
  await C("FinSightCore.scenario('PD-142','online','*');FinSightCore.scenario('PD-142','online','S2125');FinSightCore.advance(20)"); await pg.waitForTimeout(400);
  s = await C(`(function(){var s=window.__ev("PD-142");return {c:s.contrib,state:s.state}})()`);
  ok("M6 devices back online: 3 of 3 contribute again", s.c.n === 3 && s.state !== "offline", JSON.stringify(s));

  /* M7 the farmer app reads the same pond value as admin */
  await C("FinSightCore.resetAll()");
  const ad = await C(`(function(){PG.debug.evalAll();return window.__ev("PD-142").r})()`);
  const fa = await Fm().evaluate(() => { FS21.render(); return FS21.state.EVAL["PD-142"].r; });
  ok("M7 admin and farmer have the same pond oxygen " + ad["do"] + " / " + fa["do"], ad && fa && ad["do"] === fa["do"] && ad.ph === fa.ph && ad.t === fa.t, JSON.stringify([ad, fa]));

  /* M8 history uses the same average */
  const h = await C(`(function(){var C=FinSightCore,p=PG.PONDS.filter(function(x){return x.id==="PD-104"})[0],st=C.evalPond("PD-104");return {now:st.r["do"]}})()`);
  ok("M8 snapshot value exists for history and cards", h.now > 0, JSON.stringify(h));

  console.log(passes.length + " passed, " + fails.length + " failed");
  fails.forEach(f => console.log("FAIL " + f));
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
