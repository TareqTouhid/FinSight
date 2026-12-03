/* Admin setup flow tests (demo sign-in, farmers, ponds, devices, alert attribution). Run with the repo served on :8765:
   NODE_PATH=$(npm root -g) node tests/setup.spec.js */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:8765/";
const fails = [], passes = [];
function ok(name, cond, detail) { (cond ? passes : fails).push(name + (cond ? "" : "  -> " + (detail || ""))); }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); const pg = await ctx.newPage();
  pg.on("pageerror", e => fails.push("PAGE ERROR " + e.message));
  await pg.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const settle = () => pg.waitForTimeout(300);

  /* S1: sign-in gate is shown first and blocks the app */
  await pg.goto(BASE + "admin/index.html"); await pg.waitForSelector("#gate:not([hidden])");
  ok("S1 sign-in gate shown with demo label", /Demo sign-in/.test(await pg.textContent("#gate")));
  ok("S1 app behind the gate is inert", await pg.evaluate(() => document.getElementById("app").inert === true));
  await pg.click("#gateGo"); await pg.click("#gateAcct"); await settle();
  ok("S1 gate closes after the demo account is chosen", await pg.evaluate(() => document.getElementById("gate").hidden === true && !document.getElementById("app").inert));

  /* S2: surface-layer species only */
  const sp = await pg.evaluate(() => Object.keys(PG.SPECIES));
  ok("S2 only surface-layer carps are listed", sp.length === 3 && ["catla", "silver", "grass"].every(k => sp.indexOf(k) >= 0), JSON.stringify(sp));

  /* S3: register a farmer with demo values */
  await pg.goto(BASE + "admin/index.html#/farmers"); await pg.waitForSelector("#fn");
  const name = "Test Farmer " + Date.now() % 1000;
  await pg.fill("#fn", name); await pg.click("form[data-su-form=farmer] button[type=submit]"); await settle();
  ok("S3 farmer profile opens after registering", /#\/farmer\//.test(await pg.evaluate(() => location.hash)));
  ok("S3 profile shows the farmer name", (await pg.textContent("#main")).indexOf(name) >= 0);

  /* S4: validation on the farmer form */
  await pg.goto(BASE + "admin/index.html#/farmers"); await pg.waitForSelector("#fp");
  await pg.fill("#fp", "123"); await pg.click("form[data-su-form=farmer] button[type=submit]"); await settle();
  ok("S4 invalid mobile number is rejected with a message", await pg.locator(".su-err").count() > 0 && await pg.evaluate(() => /farmers$/.test(location.hash)));

  /* S5: add a pond under the farmer, then two devices on different sides (one demo photo, one uploaded) */
  await pg.goto(BASE + "admin/index.html#/farmers"); await pg.waitForSelector("#fn");
  await pg.fill("#fn", "Pond Owner"); await pg.fill("#fp", "01799999999"); await pg.click("form[data-su-form=farmer] button[type=submit]"); await settle();
  await pg.waitForSelector("#pn"); await pg.fill("#pn", "North pond"); await pg.fill("#pa", "1.5");
  await pg.click("form[data-su-form=pond] button[type=submit]"); await settle();
  const pid = await pg.evaluate(() => document.querySelector("[data-pondblock]").dataset.pondblock);
  ok("S5 pond is created", /^PD-/.test(pid), pid);
  ok("S5 an unmonitored pond says it has no devices yet", /No devices yet/.test(await pg.textContent("#main")));
  /* device 1: demo photo */
  await pg.selectOption("#dn-" + pid, "Main sensor"); await pg.selectOption("#ds-" + pid, "north");
  await pg.click("button[data-su-act=demo-coords]"); await pg.click("button[data-su-act=demo-photo]");
  await pg.click("form[data-su-form=device] button[type=submit]"); await settle();
  ok("S5 first device added", await pg.evaluate(p => PG.PONDS.some(x => x.id === p && x.nodes.length === 1), pid));
  /* device 2: no photo -> must be refused */
  await pg.selectOption("#dn-" + pid, "Corner sensor"); await pg.selectOption("#ds-" + pid, "south");
  await pg.click("form[data-su-form=device] button[type=submit]"); await settle();
  ok("S5 a device without a photo is refused", await pg.evaluate(p => PG.PONDS.find(x => x.id === p).nodes.length === 1, pid));
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==", "base64");
  await pg.setInputFiles("#dph-" + pid, { name: "d.png", mimeType: "image/png", buffer: png }); await pg.waitForSelector(".su-pv img"); await settle();
  await pg.click("form[data-su-form=device] button[type=submit]"); await settle();
  const nodes = await pg.evaluate(p => PG.PONDS.find(x => x.id === p).nodes.map(n => ({ n: n.name, s: n.side, k: n.photoKind, h: !!(n.photo || n.photoKind === "demo") })), pid);
  ok("S5 two devices on one pond with names, sides and photos", nodes.length === 2 && nodes[0].s === "north" && nodes[1].s === "south" && nodes[1].k === "uploaded" && nodes.every(x => x.h), JSON.stringify(nodes));

  /* S6: data survives a reload (stored in this browser) */
  await pg.reload(); await pg.waitForSelector("#main"); await settle();
  ok("S6 registered pond and devices survive a reload", await pg.evaluate(p => { const x = PG.PONDS.find(q => q.id === p); return !!x && x.nodes.length === 2; }, pid));

  /* S7: an alert names the device and side that raised it */
  await pg.evaluate(p => { FinSightCore.resetAll && 0; FinSightCore.scenario(p, "offline", PG.PONDS.find(x => x.id === p).nodes[1].id); FinSightCore.advance(60); PG.debug.evalAll(); }, pid);
  await pg.goto(BASE + "admin/index.html#/pond/" + pid); await pg.waitForSelector(".drawer .su-card"); await settle();
  const dr = await pg.textContent("#drawer");
  ok("S7 drawer lists both devices with their sides", /Main sensor/.test(dr) && /Corner sensor/.test(dr) && /South side/.test(dr) && /North side/.test(dr));
  ok("S7 follow-up/alert text names the raising device and side", /Corner sensor · South side/.test(dr), dr.slice(0, 300));
  await pg.goto(BASE + "admin/index.html#/alerts"); await pg.waitForSelector("#atTitle"); await settle();
  let al = await pg.textContent("#main");
  for (let k = 0; k < 12 && !/Corner sensor · South side/.test(al); k++) { const nx = pg.locator("button[data-fk=ap-next]:not([disabled])"); if (!(await nx.count())) break; await nx.click(); await settle(); al = await pg.textContent("#main"); }
  ok("S7 Alerts table shows the device and side", /Corner sensor · South side/.test(al), al.slice(0, 300));
  ok("S7 alert shows a thumbnail of the device photo", await pg.locator("#main img.su-mini").count() > 0);

  /* S8: sign out brings the gate back */
  await pg.click("#signOut"); await settle();
  ok("S8 sign out shows the gate again", await pg.evaluate(() => !document.getElementById("gate").hidden));

  /* S9: no logo at the top of the sidebar */
  ok("S9 no logo at the top of the left sidebar", await pg.locator(".rail .rail-logo").count() === 0);

  await b.close();
  console.log(passes.length + " passed, " + fails.length + " failed");
  fails.forEach(f => console.log("FAIL " + f)); process.exit(fails.length ? 1 : 0);
})();
