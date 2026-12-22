/* V2 voice alerts, admin follow-up call and connectivity tests. Run with the repo served on :8765:
   NODE_PATH=$(npm root -g) node tests/voice.spec.js */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:8765/";
const fails = [], passes = [];
function ok(name, cond, detail) { (cond ? passes : fails).push(name + (cond ? "" : "  -> " + (detail || ""))); }
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await b.newContext({ viewport: { width: 1700, height: 950 } }); await ctx.addInitScript(() => { try { if (!localStorage.getItem("finsight-admin-session")) localStorage.setItem("finsight-admin-session", JSON.stringify({ demo: true, name: "Riley Chen", email: "riley.chen@example.com", at: 1 })); } catch (e) {} });  const pg = await ctx.newPage();
  pg.on("pageerror", e => fails.push("PAGE ERROR " + e.message));
  await pg.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await pg.goto(BASE); await pg.waitForFunction(() => window.frames[0] && frames[1] && frames[0].PG && frames[0].PG.debug && frames[1].FS21, null, { timeout: 15000 });
  const A = () => pg.frames().find(f => /admin/.test(f.url())), Fm = () => pg.frames().find(f => /farmer/.test(f.url()));
  const settle = (ms) => pg.waitForTimeout(ms || 450);
  const reset = async () => { await pg.evaluate(() => { FinSightCore.setOffline(false); FinSightCore.resetAll(); FinSightCore.jumpTo(840); }); await settle(700); };
  const vlist = () => Fm().evaluate(() => { FS21.render(); return FS21.voice.list().map(x => ({ id: x.i.id, c: x.c, pid: x.i.pid, kind: x.i.kind, key: x.i.key, dev: x.i.dev, file: FS21.voice.clipFile(x.i) })); });
  const incIds = (pid) => pg.evaluate((p) => { const o = FinSightCore.openIncs(p); return o.map(i => ({ id: i.id, kind: i.kind, key: i.key, dev: i.dev, role: i.role })); }, pid);

  /* ---------- clips ---------- */
  const V = await Fm().evaluate(() => JSON.parse(JSON.stringify({ ids: Object.keys(FinSightVoice.SCRIPTS).filter(k => FinSightVoice.clipFile(k, "bn")) })));
  const files = V.ids.flatMap(k => [k + "-bn", k + "-en"]);
  const stat = await Promise.all(files.map(async f => { const r = await pg.request.get(BASE + "farmer/audio/" + f + ".mp3"); return { f, s: r.status(), n: (await r.body()).length }; }));
  ok("V1 a recording is served in Bangla and English for every voice message that can fire (" + files.length + " clips)", files.length === 34 && stat.every(x => x.s === 200 && x.n > 8000), JSON.stringify(stat.filter(x => x.s !== 200 || x.n <= 8000)));
  const man = JSON.parse(await (await pg.request.get(BASE + "farmer/audio/manifest.json")).text());
  ok("V1 the manifest lists exactly these clips and says they are supplied recordings with the review still open", Object.keys(man.clips).sort().join() === files.map(f => f + ".mp3").sort().join() && /supplied/i.test(man.voice) && /review still open/i.test(man.voice), man.voice);
  const scr0 = await Fm().evaluate(() => FinSightVoice.SCRIPTS);
  ok("V1 every clip is listed with the current voice wording of its row", Object.entries(man.clips).every(([f, c]) => { const m = f.match(/^(.*)-(bn|en)\.mp3$/); return c.text === scr0[m[1]][m[2] === "bn" ? "vbn" : "ven"]; }));
  const sw = await (await pg.request.get(BASE + "farmer/sw.js")).text();
  ok("V1 the offline cache lists exactly the clips that exist (one missing file would stop the whole cache)", JSON.parse(sw.match(/var FILES = (\[.*?\]);/)[1]).sort().join() === files.map(f => "audio/" + f + ".mp3").sort().join());
  ok("V1 the device-offline clip says the table wording (no new reading, look from the bank, call us)", man.clips["dev_off-bn.mp3"].text === "নতুন মাপ পাওয়া যাচ্ছে না। পাড় থেকে মাছগুলো দেখুন। অস্বাভাবিক কিছু দেখলে আমাদের কল করুন।", man.clips["dev_off-bn.mp3"].text);
  const scr = await Fm().evaluate(() => FinSightVoice.SCRIPTS);
  const rowsAll = Object.entries(scr).filter(([k]) => k !== "phone_off");
  ok("V1 table: 31 rows (21 water rows, 9 situation rows, phone offline), each with severity, text and voice in both languages", Object.keys(scr).length === 31 && Object.values(scr).every(x => ["urgent", "warn", "info", "closed"].includes(x.sev) && x.en && x.bn && x.ven && x.vbn));
  ok("V1 the action is always \"call us\": no row tells the farmer to press or tap the phone button", rowsAll.every(([, x]) => !/phone button|tap the|press the/i.test(x.en + x.ven) && !/ফোনের বোতাম|বোতামে চাপ/.test(x.bn + x.vbn)));
  ok("V1 every urgent row asks to call now (or starts the aerator first), the Bangla is আমাদের কল করুন", rowsAll.filter(([, x]) => x.sev === "urgent").every(([, x]) => /call us/i.test(x.en) && /আমাদের কল করুন/.test(x.bn) && /call us/i.test(x.ven) && /আমাদের কল করুন/.test(x.vbn)) && /এখনই আমাদের কল করুন/.test(scr.do_crit.bn) && /এখনই আমাদের কল করুন/.test(scr.do_crit.vbn));
  ok("V1 no row tells the farmer to add lime or chemicals; the pH rows say wait for advice", !/\badd (some )?lime\b/i.test(rowsAll.map(([, x]) => x.en + x.ven).join(" ").replace(/Wait for advice before adding lime/g, "")) && /Wait for advice before adding lime/.test(scr.ph_low_crit.en) && /Wait for advice before adding any chemicals/.test(scr.ph_high_crit.en));
  ok("V1 the text and the voice differ where the table has both (the voice is the fuller spoken version)", scr.do_warn.en !== scr.do_warn.ven && scr.do_warn.bn !== scr.do_warn.vbn);
  ok("V1 pond name comes first, a single device adds its place after it, and there is no Urgent prefix", await Fm().evaluate(() => { const V = FinSightVoice; return V.text("do_crit", "103", "en") === "Pond 103. " + V.SCRIPTS.do_crit.en && V.text("do_crit", "103", "en", V.SIDE.north) === "Pond 103, on the north side. " + V.SCRIPTS.do_crit.en && /^১০৩ নম্বর পুকুর, উত্তর পাশে। /.test(V.text("do_crit", "103", "bn", V.SIDE.north)) && V.voice("do_crit_aer", "103", "en").indexOf("Pond 103. ") === 0 && !/^Urgent/.test(V.text("do_crit", "103", "en")); }));

  /* ---------- critical alert arrives: card order, badge, one pulse ---------- */
  await reset();
  const before = await vlist();
  await pg.evaluate(() => FinSightCore.scenario("PD-103", "critical")); await settle(300);
  const arr = await Fm().evaluate(() => { const c = document.querySelector("#main .vcard"); return c ? { cls: c.className, delay: c.style.animationDelay, urgent: c.classList.contains("urgent"), name: getComputedStyle(c).animationName, iter: getComputedStyle(c).animationIterationCount } : null; });
  ok("V2 a critical alert is the first card on the farmer home", arr && arr.urgent, JSON.stringify(arr));
  ok("V2 it pulses once on arrival (one iteration)", arr && /pulse/.test(arr.cls) && arr.iter === "1", JSON.stringify(arr));
  await settle(3400); /* a slow machine can delay a render by a second or two; the pulse itself is 1.4 s */
  const later = await Fm().evaluate(() => { const c = document.querySelector("#main .vcard"); return { cls: c.className, name: getComputedStyle(c).animationName }; });
  await settle(1500);
  const later2 = await Fm().evaluate(() => { const c = document.querySelector("#main .vcard"); return { cls: c.className, name: getComputedStyle(c).animationName }; });
  ok("V2 the pulse is gone after about 1.4 s and never comes back", !/pulse/.test(later.cls) && !/pulse/.test(later2.cls) && later.name === "none" && later2.name === "none", JSON.stringify([later, later2]));
  const badge = await Fm().evaluate(() => { const ch = document.querySelector("#main .vcard.urgent .chip"); return { t: ch.textContent, anim: getComputedStyle(ch).animationName }; });
  ok("V2 the urgent badge is steady text (no animation)", badge.anim === "none" && /Urgent/.test(badge.t), JSON.stringify(badge));
  const edges = await Fm().evaluate(() => [...document.querySelectorAll("#main .vcard")].map(c => { const s = getComputedStyle(c); return s.borderLeftWidth + "/" + s.borderRightWidth; }));
  ok("V2 alert cards have no coloured side border", edges.length > 0 && edges.every(e => e === "0px/0px"), JSON.stringify(edges));
  await Fm().evaluate(() => { FS21.set({ lang: "bn" }); }); await settle();
  const bnBadge = await Fm().evaluate(() => document.querySelector("#main .vcard.urgent .chip").textContent);
  ok("V2 Bangla badge says জরুরি", bnBadge === "জরুরি", bnBadge);
  const bnCare = await Fm().evaluate(() => [...document.querySelectorAll("#main .vcard.care")].map(c => c.querySelectorAll(".chip").length));
  ok("V2 a warning card has no badge (no Take note / খেয়াল করুন)", bnCare.every(n => n === 0), JSON.stringify(bnCare));
  await Fm().evaluate(() => { FS21.set({ lang: "en" }); }); await settle();
  const ord = await vlist();
  ok("V2 urgent cards come before warning cards", ord.length >= 2 && ord[0].c === "urgent" && ord.findIndex(x => x.c === "care") > 0, JSON.stringify(ord));

  /* reduced motion: no pulse animation at all */
  const rm = await (await b.newContext({ reducedMotion: "reduce" })).newPage(); await rm.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await rm.goto(BASE + "farmer/"); await rm.waitForFunction(() => window.FS21, null, { timeout: 10000 });
  await rm.evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(840); }); await rm.waitForTimeout(500);
  await rm.evaluate(() => FinSightCore.scenario("PD-103", "critical")); await rm.waitForTimeout(250);
  const rmAnim = await rm.evaluate(() => { const c = document.querySelector("#main .vcard.urgent"); return c ? getComputedStyle(c).animationName : "missing"; });
  ok("V2 prefers-reduced-motion removes the pulse", rmAnim === "none", rmAnim);
  await rm.close();

  /* ---------- tapping plays the clip; replay; Played is not Acknowledged or Resolved ---------- */
  const urgent = ord[0];
  ok("V3 the critical-oxygen recording plays in the app language (English here)", /^audio\/do_crit(_aer)?-en\.mp3$/.test(urgent.file), urgent.file);
  await pg.waitForTimeout(600);
  await Fm().evaluate((id) => { document.querySelector('#main .vplay[data-vplay="' + id + '"]').click(); }, urgent.id);
  await settle(1800);
  const heard = await Fm().evaluate((id) => ({ h: FinSightCore.heardOf(id), via: FS21.voice.AUD.last, ack: FinSightCore.incAckOf(FinSightCore.openIncs("PD-103").find(i => i.id === id)), open: FinSightCore.openIncs("PD-103").some(i => i.id === id) }), urgent.id);
  ok("V3 pressing play plays the bundled clip (or the Bangla speech fallback) and records it as played", heard.h && heard.h.n === 1 && heard.via && /bundled|file|speech/.test(heard.via.via), JSON.stringify(heard));
  ok("V3 playing does not acknowledge or resolve", !heard.ack && heard.open, JSON.stringify(heard));
  await Fm().evaluate((id) => { FS21.voice.stop(); document.querySelector('#main .vplay[data-vplay="' + id + '"]').click(); }, urgent.id); await settle(1800);
  const heard2 = await Fm().evaluate((id) => FinSightCore.heardOf(id), urgent.id);
  ok("V3 pressing play again plays it again", heard2 && heard2.n === 2, JSON.stringify(heard2));
  const bigH = await Fm().evaluate((id) => document.querySelector('#main .vplay[data-vplay="' + id + '"]').getBoundingClientRect().height, urgent.id);
  ok("V3 the play button is large (at least 52 px tall)", bigH >= 52, bigH);

  /* ---------- voice message player: waveform, progress marker, elapsed time, pause, written text ---------- */
  await Fm().evaluate(() => { FS21.voice.stop(); FS21.render(); }); await settle(300);
  const idle = await Fm().evaluate((id) => { const p = document.querySelector('#main .vplayer[data-wid="' + id + '"]'); return { bars: p.querySelectorAll(".vbars:not(.vfill) i").length, time: p.querySelector(".vtime").textContent, mark: !!p.querySelector(".vmark"), p: p.style.getPropertyValue("--p"), hasTextBtn: !!document.querySelector("#main .vcard .vbig,#main .vcard .vphone") }; }, urgent.id);
  ok("V14 the player has a waveform of bars, a progress marker and a time label 0:00 / total", idle.bars >= 24 && idle.mark && /^0:00 \/ 0:\d\d$/.test(idle.time) && parseFloat(idle.p) === 0, JSON.stringify(idle));
  ok("V14 the old Hear the tone and Help buttons are gone from the card", !idle.hasTextBtn && await Fm().evaluate(() => !/Hear the tone/.test(document.querySelector("#main").innerText)));
  await Fm().evaluate((id) => { document.querySelector('#main .vplay[data-vplay="' + id + '"]').click(); }, urgent.id); await settle(3200);
  const mid = await Fm().evaluate((id) => { const p = document.querySelector('#main .vplayer[data-wid="' + id + '"]'); return { time: p.querySelector(".vtime").textContent, p: parseFloat(p.style.getPropertyValue("--p")), label: p.querySelector(".vplay").getAttribute("aria-label"), st: FS21.voice.AUD.st }; }, urgent.id);
  ok("V14 while playing: the marker moved, the elapsed time counts up and the button offers Pause", mid.p > 5 && mid.p < 100 && !/^0:00 /.test(mid.time) && /Pause/.test(mid.label) && mid.st === "playing", JSON.stringify(mid));
  await Fm().evaluate((id) => { document.querySelector('#main .vplay[data-vplay="' + id + '"]').click(); }, urgent.id); await settle(500);
  const paused = await Fm().evaluate((id) => { const p = document.querySelector('#main .vplayer[data-wid="' + id + '"]'); return { p: parseFloat(p.style.getPropertyValue("--p")), label: p.querySelector(".vplay").getAttribute("aria-label"), st: FS21.voice.AUD.st, el: FS21.voice.AUD.el && FS21.voice.AUD.el.paused }; }, urgent.id);
  await settle(1200);
  const paused2 = await Fm().evaluate((id) => parseFloat(document.querySelector('#main .vplayer[data-wid="' + id + '"]').style.getPropertyValue("--p")), urgent.id);
  ok("V14 pause keeps the place (marker stays put) and the button offers Play", paused.st === "paused" && /Play/.test(paused.label) && Math.abs(paused2 - paused.p) < 0.5 && paused.p > 5, JSON.stringify([paused, paused2]));
  await Fm().evaluate((id) => { document.querySelector('#main .vplay[data-vplay="' + id + '"]').click(); }, urgent.id); await settle(1500);
  const resumed = await Fm().evaluate((id) => ({ p: parseFloat(document.querySelector('#main .vplayer[data-wid="' + id + '"]').style.getPropertyValue("--p")), st: FS21.voice.AUD.st }), urgent.id);
  ok("V14 play after pause carries on from the same place", resumed.st === "playing" && resumed.p > paused.p, JSON.stringify([paused.p, resumed]));
  const txt0 = await Fm().evaluate((id) => { FS21.voice.stop(); FS21.render(); const c = document.querySelector('#main .vplayer[data-wid="' + id + '"]').closest(".vcard"); const tx = c.innerText; return { t: c.querySelector(".vsay").textContent, lang: c.querySelector(".vsay").lang, hasGloss: !!c.querySelector(".vgloss"), eyebrow: c.querySelector(".vtop .cap").textContent, eyebrowFirst: c.firstElementChild.classList.contains("vtop") && c.children[1].tagName === "STRONG", title: c.querySelector("strong").textContent, noLabels: !/Written message|Not seen yet|not played yet|I have seen this|Take note/.test(tx), seenBtn: !!c.querySelector(".vseen,[data-ack-inc]"), badge: [...c.querySelectorAll(".chip")].map(x => x.textContent) }; }, urgent.id);
  ok("V14 the written text is in the app language only (English app: English only, no Bangla copy), pond name first", /^Pond 103\. Oxygen is very low\. /.test(txt0.t) && txt0.lang === "en" && !/[\u0980-\u09FF]/.test(txt0.t) && !txt0.hasGloss, JSON.stringify(txt0));
  ok("V14 the card has no Written message / Not seen yet / not played yet labels, no I have seen this button, and no Take note badge", txt0.noLabels && !txt0.seenBtn, JSON.stringify(txt0));
  ok("V14 time and date are the eyebrow above the title, without the pond number; the pond is in the title; critical shows a steady Urgent badge", txt0.eyebrowFirst && /^(Today|Yesterday|\d+ \w+) \d\d:\d\d$/.test(txt0.eyebrow) && !/PD-/.test(txt0.eyebrow) && /^Pond 103: /.test(txt0.title) && txt0.badge.join() === "Urgent", JSON.stringify(txt0));
  const bnTxt = await Fm().evaluate((id) => { const prev = document.documentElement.lang || "en"; FS21.set({ lang: "bn" }); FS21.render(); const c = document.querySelector('#main .vplayer[data-wid="' + id + '"]').closest(".vcard"); const r = { t: c.querySelector(".vsay").textContent, lang: c.querySelector(".vsay").lang, all: c.innerText }; FS21.set({ lang: prev }); FS21.render(); return r; }, urgent.id);
  ok("V14 in the Bangla app the whole card is Bangla only (no Latin letters), and the text is the Bangla message", /^১০৩ নম্বর পুকুর। অক্সিজেন খুব কম। /.test(bnTxt.t) && bnTxt.lang === "bn" && !/[A-Za-z]/.test(bnTxt.all), JSON.stringify(bnTxt));
  const hdr = await Fm().evaluate(() => { const h = document.querySelector("#hdr"); return { call: !!h.querySelector(".callbtn svg"), links: [...h.querySelectorAll("a")].map(a => a.getAttribute("href")), btns: h.querySelectorAll("button").length, label: h.querySelector(".callbtn").getAttribute("aria-label") }; });
  ok("V14 the home header has one phone button (call the FinSight admin) and the logo, no chat or bell", hdr.call && hdr.btns === 1 && JSON.stringify(hdr.links) === '["#/settings"]' && /FinSight admin/.test(hdr.label), JSON.stringify(hdr));

  /* ---------- two distinct tones ---------- */
  const tones = await Fm().evaluate(() => {
    const out = {}, AC = window.AudioContext; const orig = AC.prototype.createOscillator; let cur = null;
    AC.prototype.createOscillator = function () { const o = orig.call(this); const rec = { type: null, f: null }; cur.push(rec); Object.defineProperty(o, "type", { set(v) { rec.type = v; }, get() { return rec.type; } });
      const fq = o.frequency; Object.defineProperty(o, "frequency", { get() { return { set value(v) { rec.f = v; }, get value() { return rec.f; } }; } }); return o; };
    cur = []; FS21.voice.tone("urgent"); out.urgent = cur.map(x => [x.type, x.f]);
    cur = []; FS21.voice.tone("care"); out.care = cur.map(x => [x.type, x.f]);
    AC.prototype.createOscillator = orig; return out; });
  ok("V4 critical and warning have two different tones (urgent: three beeps alternating pitch; warning: one soft chime)", tones.urgent.length === 3 && tones.care.length === 1 && tones.urgent[0][1] !== tones.urgent[1][1] && tones.urgent[0][0] !== tones.care[0][0], JSON.stringify(tones));

  /* warning cards also have a voice message: soft tone, then the clip */
  const care = ord.find(x => x.c === "care");
  await Fm().evaluate((id) => { document.querySelector('#main .vplay[data-vplay="' + id + '"]').click(); }, care.id); await settle(2200);
  const careH = await Fm().evaluate((id) => ({ h: FinSightCore.heardOf(id), last: FS21.voice.AUD.last }), care.id);
  ok("V4 a warning plays the soft tone, then its spoken message, and records the play", careH.h && careH.h.n === 1 && /bundled|file|speech/.test(careH.last.via), JSON.stringify(careH));

  /* ---------- admin follow-up: five separate steps ---------- */
  await pg.evaluate(() => { frames[0].location.hash = "#/pond/PD-103"; }); await settle(900);
  const fu = await A().evaluate(() => { const c = document.querySelector("#drawer .fu-card"); if (!c) return null; return [...c.querySelectorAll(".fu")].map(f => ({ id: f.dataset.fu, steps: [...f.querySelectorAll(".fu-s")].map(s => s.querySelector(".fu-k").textContent + "=" + s.querySelector(".chip").textContent) })); });
  const oxFu = fu && fu.find(x => /-DO-/.test(x.id));
  ok("V5 admin pond drawer has an Incident follow-up card", !!fu && !!oxFu, JSON.stringify(fu));
  const names = oxFu ? oxFu.steps.map(s => s.split("=")[0]) : [];
  ok("V5 Sent, Delivered, Voice message, Played, Acknowledged, Admin review and Resolved are separate lines", ["Sent", "Delivered", "Voice message", "Played", "Acknowledged", "Admin review", "Resolved"].every(n => names.indexOf(n) >= 0), JSON.stringify(names));
  const stv = oxFu ? Object.fromEntries(oxFu.steps.map(s => s.split("="))) : {};
  ok("V5 after the farmer played the clip: Delivered and Played, but not Acknowledged or Resolved", stv.Delivered === "Delivered" && stv.Played === "Played" && stv.Acknowledged === "Not acknowledged" && stv.Resolved === "Open", JSON.stringify(stv));

  const vmTxt = await A().evaluate(() => { const f = [...document.querySelectorAll("#drawer .fu")].find(x => /-DO-/.test(x.dataset.fu)); const r = f && [...f.querySelectorAll(".fu-s")].find(x => x.querySelector(".fu-k").textContent === "Voice message"); return r ? r.textContent : null; });
  ok("V5 admin sees the exact text and time of the voice message that was sent", vmTxt && /today \d\d:\d\d/.test(vmTxt) && /Pond 103\. Oxygen is very low\./.test(vmTxt) && /call us/i.test(vmTxt) && /reads/.test(vmTxt) && /hears/.test(vmTxt), String(vmTxt));

  /* ---------- Call farmer (simulated) ---------- */
  await A().evaluate(() => { document.querySelector('#drawer [data-fucall]').click(); }); await settle(250);
  const panel = await A().evaluate(() => { const p = document.querySelector("#drawer .fu-panel"); return p ? p.innerText : null; });
  ok("V6 Call farmer opens a simulated call panel that says no real call is placed", panel && /No real call is placed/.test(panel) && /Reached/.test(panel) && /No answer/.test(panel), panel);
  const oxId = oxFu.id;
  await A().evaluate((id) => { document.querySelector('#drawer [data-fuout="noanswer"][data-finc="' + id + '"]').click(); }, oxId); await settle(400);
  await A().evaluate(() => { document.querySelector('#drawer [data-fucall]').click(); }); await settle(250);
  await A().evaluate((id) => { document.querySelector('#drawer [data-fuout="reached"][data-finc="' + id + '"]').click(); }, oxId); await settle(500);
  const calls = await pg.evaluate((id) => FinSightCore.callsOf(id).map(c => c.out), oxId);
  ok("V6 admin can log No answer then Reached", JSON.stringify(calls) === JSON.stringify(["noanswer", "reached"]), JSON.stringify(calls));
  const afterCall = await pg.evaluate((id) => { const i = FinSightCore.openIncs("PD-103").find(x => x.id === id); return { open: !!i, ack: i && FinSightCore.incAckOf(i), rev: i && FinSightCore.incRevOf(i) }; }, oxId);
  ok("V6 a call (even Reached) neither acknowledges, reviews nor resolves the incident", afterCall.open && !afterCall.ack && !afterCall.rev, JSON.stringify(afterCall));
  const log = await A().evaluate(() => [...document.querySelectorAll("#drawer .fu-log li")].map(l => l.textContent));
  ok("V6 the call log lists both calls, newest first, marked simulated", log.length >= 2 && /Reached/.test(log[0]) && /No answer/.test(log[1]) && log.every(l => /simulated/.test(l)), JSON.stringify(log));
  ok("V6 the farmer does not see an acknowledgement from the call", await Fm().evaluate((id) => !FinSightCore.incAckOf(FinSightCore.openIncs("PD-103").find(i => i.id === id)), oxId));

  /* farmer responds separately (from the pond's alert row, not the voice card): the follow-up card shows it and keeps the rest distinct */
  await Fm().evaluate((id) => { const i = FinSightCore.openIncs("PD-103").find(x => x.id === id); FinSightCore.ackIncs([i], "farmer", "handling"); }, oxId); await settle(700);
  const stv2 = await A().evaluate((id) => { const f = document.querySelector('#drawer .fu[data-fu="' + id + '"]'); return Object.fromEntries([...f.querySelectorAll(".fu-s")].map(s => [s.querySelector(".fu-k").textContent, s.querySelector(".chip").textContent])); }, oxId);
  ok("V6 the farmer's own response shows as Acknowledged; Resolved stays Open", stv2.Acknowledged === "Acknowledged" && stv2.Resolved === "Open" && stv2["Admin review"] === "Not reviewed", JSON.stringify(stv2));

  /* ---------- connectivity: alert not yet received is Pending delivery ---------- */
  await reset();
  await pg.evaluate(() => FinSightCore.setOffline(true)); await settle(500);
  await pg.evaluate(() => FinSightCore.scenario("PD-103", "critical")); await settle(900);
  const pend = await A().evaluate(() => { const c = document.querySelector("#drawer .fu-card"); return c ? c.innerText : null; });
  await pg.evaluate(() => { frames[0].location.hash = "#/pond/PD-103"; }); await settle(900);
  const pend2 = await A().evaluate(() => { const f = [...document.querySelectorAll("#drawer .fu")].find(x => /-DO-/.test(x.dataset.fu)); return f ? Object.fromEntries([...f.querySelectorAll(".fu-s")].map(s => [s.querySelector(".fu-k").textContent, s.querySelector(".chip").textContent])) : null; });
  ok("V7 with the phone offline, a new alert shows as Pending delivery in admin", pend2 && pend2.Delivered === "Pending delivery" && pend2.Sent === "Sent", JSON.stringify(pend2));
  const pendRow = await A().evaluate(() => { location.hash = "#/alerts"; return new Promise(r => setTimeout(() => r([...document.querySelectorAll("tr[data-arow]")].filter(t => /PD-103/.test(t.innerText) && /Critical|critically/i.test(t.innerText)).map(t => t.innerText)), 700)); });
  ok("V7 the admin Alerts table says pending delivery instead of claiming the farmer has not seen it", pendRow.length > 0 && pendRow.every(t => /pending delivery/i.test(t) && !/farmer has not seen it yet/.test(t)), JSON.stringify(pendRow));
  const fv = await vlist();
  ok("V7 the offline phone does not show the unreceived alert", !fv.some(x => x.c === "urgent" && x.key === "do"), JSON.stringify(fv));
  const banner = await Fm().evaluate(() => { const n = document.querySelector("#main .netbar"); return n ? n.innerText : null; });
  ok("V7 the farmer app says there is no signal", banner && /No signal/.test(banner), String(banner));
  await pg.evaluate(() => FinSightCore.setOffline(false)); await settle(1200);
  ok("V7 the No signal player goes away with the signal back", await Fm().evaluate(() => !document.querySelector('#main .vplay[data-vplay="phone_off"]')));
  const fv2 = await vlist();
  ok("V7 when the phone is back online the alert arrives (delivered, voice card appears)", fv2.some(x => x.c === "urgent" && x.key === "do"), JSON.stringify(fv2));
  await pg.evaluate(() => { frames[0].location.hash = "#/pond/PD-103"; }); await settle(900);
  const del = await A().evaluate(() => { const f = [...document.querySelectorAll("#drawer .fu")].find(x => /-DO-/.test(x.dataset.fu)); return f ? Object.fromEntries([...f.querySelectorAll(".fu-s")].map(s => [s.querySelector(".fu-k").textContent, s.querySelector(".chip").textContent])) : null; });
  ok("V7 admin then shows Delivered", del && del.Delivered === "Delivered", JSON.stringify(del));

  /* ---------- no signal freezes the whole farmer screen at the last received moment ---------- */
  await pg.evaluate(() => FinSightCore.setOffline(true)); await settle(600);
  const fzA = await Fm().evaluate(() => { FS21.render(); const d = FS21.dataSeries("PD-103", "24h"); return { to: d.to, last: d.raw.length ? d.raw[d.raw.length - 1].t : null, at: FinSightCore.net().at, banner: (document.querySelector("#main .netbar") || {}).innerText, tiles: document.querySelector("#main .mets") && document.querySelector("#main .mets").innerText }; });
  await pg.evaluate(() => FinSightCore.advance(90)); await settle(900);
  const fzB = await Fm().evaluate(() => { FS21.render(); const d = FS21.dataSeries("PD-103", "24h"); return { to: d.to, last: d.raw.length ? d.raw[d.raw.length - 1].t : null, now: FinSightCore.now(), banner: (document.querySelector("#main .netbar") || {}).innerText, tiles: document.querySelector("#main .mets") && document.querySelector("#main .mets").innerText }; });
  ok("V7b chart range and newest reading stay frozen while the clock moves on", fzA.to === fzB.to && fzA.last === fzB.last && fzB.now > fzB.to + 60, JSON.stringify([fzA, fzB]));
  ok("V7b the No signal bar shows when the last readings were received", /last readings received/.test(fzB.banner || "") && fzA.banner === fzB.banner, JSON.stringify([fzA.banner, fzB.banner]));
  ok("V7b pond tiles do not change either", fzA.tiles === fzB.tiles, JSON.stringify([fzA.tiles, fzB.tiles]));
  await pg.evaluate(() => FinSightCore.setOffline(false)); await settle(900);
  const fzC = await Fm().evaluate(() => { FS21.render(); return FS21.dataSeries("PD-103", "24h").to === FinSightCore.now(); });
  ok("V7b readings catch up when the signal returns", fzC === true);

  /* ---------- farmer offline AFTER receiving: replay still works; the play reaches admin only when back online ---------- */
  await pg.waitForTimeout(700);
  const dl = await Fm().evaluate(() => Object.keys(FS21.voice.AUD.blobs));
  ok("V8 the clip was loaded onto the phone while it was online, in both languages", ["bn", "en"].every(l => dl.some(x => new RegExp("audio/do_crit(_aer)?-" + l + "\\.mp3").test(x)) && dl.includes("audio/phone_off-" + l + ".mp3")), JSON.stringify(dl));
  await pg.evaluate(() => FinSightCore.setOffline(true)); await settle(700);
  const offList = await vlist();
  ok("V8 an alert already on the phone stays visible with no signal", offList.some(x => x.c === "urgent" && x.key === "do"));
  const offId = offList.find(x => x.c === "urgent" && x.key === "do").id;
  await Fm().evaluate((id) => { document.querySelector('#main .vplay[data-vplay="' + id + '"]').click(); }, offId); await settle(1800);
  const offH = await Fm().evaluate((id) => ({ h: FinSightCore.heardOf(id), via: FS21.voice.AUD.last }), offId);
  ok("V8 replay works with no signal, from the bundled clip", offH.h && offH.h.n === 1 && offH.via.via === "bundled", JSON.stringify(offH));
  /* the phone's own no-signal message, and the other language */
  for (const lg of ["bn", "en"]) {
    await Fm().evaluate((l) => { FS21.voice.stop(); FS21.set({ lang: l }); FS21.render(); document.querySelector('#main .netbar .vplay[data-vplay="phone_off"]').click(); }, lg); await settle(1600);
    const nt = await Fm().evaluate(() => { const a = FS21.voice.AUD; return { last: a.last, st: a.st, t: a.el && a.el.currentTime, d: a.el && a.el.duration, want: a.durs["audio/phone_off-" + document.documentElement.lang + ".mp3"], heard: FinSightCore.heardOf("phone_off") }; });
    ok("V8 the No signal bar plays its own recording with no signal (" + lg + ") and records nothing", nt.last.id === "phone_off" && nt.last.via === "bundled" && nt.st === "playing" && nt.t > 0 && Math.abs(nt.d - nt.want) < 0.2 && !nt.heard, JSON.stringify(nt));
  }
  const bnFile = await Fm().evaluate((id) => { FS21.set({ lang: "bn" }); FS21.render(); const x = FS21.voice.list().find(v => v.i.id === id), f = FS21.voice.clipFile(x.i); FS21.set({ lang: "en" }); FS21.render(); return f; }, offId);
  ok("V8 the same alert plays the Bangla recording when the app is in Bangla", /^audio\/do_crit(_aer)?-bn\.mp3$/.test(bnFile), bnFile);
  ok("V8 a play with no signal is queued on the phone (not yet reported)", offH.h && offH.h.synced === false);
  await pg.evaluate(() => { frames[0].location.hash = "#/pond/PD-103"; }); await settle(900);
  const offAdmin = await A().evaluate(() => { const f = [...document.querySelectorAll("#drawer .fu")].find(x => /-DO-/.test(x.dataset.fu)); return f ? Object.fromEntries([...f.querySelectorAll(".fu-s")].map(s => [s.querySelector(".fu-k").textContent, s.querySelector(".chip").textContent])) : null; });
  ok("V8 admin does not see the offline play yet", offAdmin && offAdmin.Played === "Not played yet", JSON.stringify(offAdmin));
  const ackOff = await Fm().evaluate((id) => { const b = document.querySelector('#main .vplayer[data-wid="' + id + '"]').closest(".vcard").querySelector("[data-ack-inc]"), h = document.querySelector('#hdr .callbtn'); return { seenBtn: !!b, helpDis: h && h.getAttribute("aria-disabled") }; }, offId);
  ok("V8 calling is disabled with no signal and the voice card has no Seen button", !ackOff.seenBtn && ackOff.helpDis === "true", JSON.stringify(ackOff));
  ok("V8 playing a message with no signal does not acknowledge it", await Fm().evaluate((id) => !FinSightCore.incAckOf(FinSightCore.openIncs("PD-103").find(i => i.id === id)), offId));
  await pg.evaluate(() => FinSightCore.setOffline(false)); await settle(900);
  const offAdmin2 = await A().evaluate(() => { const f = [...document.querySelectorAll("#drawer .fu")].find(x => /-DO-/.test(x.dataset.fu)); return f ? Object.fromEntries([...f.querySelectorAll(".fu-s")].map(s => [s.querySelector(".fu-k").textContent, s.querySelector(".chip").textContent])) : null; });
  ok("V8 once the phone is back online the play reaches admin", offAdmin2 && offAdmin2.Played === "Played", JSON.stringify(offAdmin2));

  /* ---------- device offline: the first recording ---------- */
  await reset();
  await pg.evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(840); FinSightCore.scenario("PD-103", "offline", "*"); FinSightCore.advance(45); }); await settle(900);
  const dv = await vlist();
  const off = dv.find(x => x.kind === "device" && x.dev === "offline");
  ok("V9 all devices silent (no urgent alert open) give a warning voice card with the no-reading clip", off && off.c === "care" && off.file === "audio/dev_off-en.mp3", JSON.stringify(dv));
  await Fm().evaluate(() => { FS21.set({ lang: "bn" }); }); await settle();
  const txt = await Fm().evaluate(() => document.querySelector("#main .vcard.care .vsay").textContent);
  ok("V9 the card shows the same Bangla words as a transcript", /১০৩ নম্বর পুকুর। নতুন মাপ পাওয়া যাচ্ছে না। মাছ অস্বাভাবিক আচরণ করলে আমাদের কল করুন।/.test(txt), txt);
  await Fm().evaluate(() => { FS21.set({ lang: "en" }); }); await settle();
  const phone = await Fm().evaluate(() => { const b = document.querySelector("#hdr .callbtn"); return b && b.querySelector("svg") ? b.getAttribute("aria-label") : null; });
  ok("V9 the phone button (how the farmer calls us) is visible at the top, labelled as a preview", phone && /no call is placed/i.test(phone), String(phone));
  await Fm().evaluate(() => { document.querySelector("#hdr .callbtn").click(); }); await settle(400);
  const helped = await Fm().evaluate((id) => { const i = FinSightCore.openIncs("PD-103").find(x => x.id === id); return { ack: i && FinSightCore.incAckOf(i), toast: document.querySelector("#toast").textContent }; }, off.id);
  ok("V9 pressing the phone button says no call was placed and is not tied to any alert (no acknowledgement)", !helped.ack && /no call was placed/i.test(helped.toast), JSON.stringify(helped));

  /* ---------- shared incident model ---------- */
  const same = await pg.evaluate(() => { const a = frames[0].PG.PONDS.find(p => p.id === "PD-103"); frames[0].PG.debug.evalAll(); return { admin: (a.incs || []).map(i => i.id).sort(), farmer: FinSightCore.openIncs("PD-103").map(i => i.id).sort() }; });
  ok("V10 admin and farmer use the same incident IDs", JSON.stringify(same.admin) === JSON.stringify(same.farmer) && same.admin.length > 0, JSON.stringify(same));

  /* ---------- the Online / No signal control in the simulator panel ---------- */
  await pg.click("#sxPanelBtn"); await settle(300);
  await pg.click('#sxNet [data-net="off"]'); await settle(300);
  const sx = await pg.evaluate(() => ({ off: FinSightCore.offline(), pressed: document.querySelector('#sxNet [data-net="off"]').getAttribute("aria-pressed"), note: document.querySelector("#sxNetNote").textContent }));
  ok("V11 the simulator panel switches the farmer phone to No signal", sx.off === true && sx.pressed === "true" && /no signal/i.test(sx.note), JSON.stringify(sx));
  await pg.click('#sxNet [data-net="on"]'); await settle(300);
  ok("V11 and back to Online", await pg.evaluate(() => FinSightCore.offline() === false));

  /* ---------- persistence and the midnight roll-over keep the new records ---------- */
  await reset();
  await pg.evaluate(() => FinSightCore.scenario("PD-103", "critical")); await settle(900);
  const keep = await pg.evaluate(() => { const i = FinSightCore.openIncs("PD-103").find(x => x.key === "do"); FinSightCore.markHeard(i.id, "PD-103"); FinSightCore.logCall(i.id, "PD-103", "reached"); return { id: i.id, r: FinSightCore.recvOf(i.id).at, h: FinSightCore.heardOf(i.id).at, c: FinSightCore.callsOf(i.id)[0].at, db: FinSightCore.dayBase() }; });
  await pg.evaluate(() => FinSightCore.advance(1300)); await settle(600);
  const keep2 = await pg.evaluate((id) => ({ r: FinSightCore.recvOf(id) && FinSightCore.recvOf(id).at, h: FinSightCore.heardOf(id) && FinSightCore.heardOf(id).at, c: FinSightCore.callsOf(id)[0] && FinSightCore.callsOf(id)[0].at, db: FinSightCore.dayBase(), now: FinSightCore.now() }), keep.id);
  const d = keep2.db - keep.db;
  ok("V12 delivered, played and call times move with the demo day at midnight", d >= 1 && keep2.r === keep.r - d * 1440 && keep2.h === keep.h - d * 1440 && keep2.c === keep.c - d * 1440, JSON.stringify([keep, keep2]));
  await pg.reload(); await pg.waitForFunction(() => window.frames[0] && frames[1] && frames[1].FS21, null, { timeout: 15000 }); await settle(700);
  const keep3 = await pg.evaluate((id) => ({ h: !!FinSightCore.heardOf(id), c: FinSightCore.callsOf(id).length }), keep.id);
  ok("V12 played and call records survive a reload", keep3.h && keep3.c === 1, JSON.stringify(keep3));

  /* ---------- layout ---------- */
  for (const w of [320, 390]) {
    const m = await (await b.newContext({ viewport: { width: w, height: 800 } })).newPage(); await m.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await m.goto(BASE + "farmer/"); await m.waitForFunction(() => window.FS21, null, { timeout: 10000 });
    await m.evaluate(() => { FinSightCore.resetAll(); FinSightCore.jumpTo(840); }); await m.waitForTimeout(400);
    await m.evaluate(() => FinSightCore.scenario("PD-103", "critical")); await m.waitForTimeout(900);
    const ov = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, n: document.querySelectorAll("#main .vcard").length, small: [...document.querySelectorAll("#main .vcard button")].filter(b => b.getBoundingClientRect().height < 44).length }));
    ok("V13 voice cards do not overflow at " + w + " px and every button is at least 44 px tall", ov.sw <= ov.cw && ov.n >= 1 && ov.small === 0, JSON.stringify(ov));
    await m.close();
  }

  await b.close();
  fails.forEach(f => console.log("FAIL " + f)); passes.forEach(p => console.log("PASS " + p));
  console.log("\n" + passes.length + " passed, " + fails.length + " failed"); process.exit(fails.length ? 1 : 0);
})();
