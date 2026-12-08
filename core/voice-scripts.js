/* FinSight farmer alert messages: ONE table for the written text, the spoken clip and the admin follow-up.
   Source: the agreed FinSight farmer alert table (Dec 2026). Each row has a severity, the short TEXT shown on the alert card (en, bn) and the
   VOICE wording (ven, vbn) that the player speaks. The pond name always comes first, and for a single device the place is added after it
   ("Pond 103, on the north side."). The action is always "call us" (আমাদের কল করুন), never "press the phone button": the phone button on the home screen is how the farmer calls.
   Admin-only situations (battery, one device offline, tamper, probe check) send the farmer NOTHING: msg() returns null for them.

   sev: "urgent" (red, act now), "warn" (amber, check something), "info" (quiet update), "closed" (quiet, incident resolved).
   trigger: which app event sends the row today, or null when the simulator has no such event yet (fish reports, EC and estimated TDS, contamination, resolved).
   DRAFT WORDING: the Bangla needs native review and fisheries review before any farmer hears it. Thresholds stay with the fisheries adviser. */
(function (g) {
  var S = {
    do_warn: { sev: "warn", trigger: "Oxygen low (warning)",
      en: "Oxygen is low. From the bank, check whether fish are gasping at the surface. Call us if they are.",
      bn: "অক্সিজেন কম। পাড় থেকে দেখুন মাছ ওপরে উঠে হাঁসফাঁস করছে কি না। করলে আমাদের কল করুন।",
      ven: "Oxygen is low. Look from the bank. Are the fish coming up and gasping? If they are, call us.",
      vbn: "পানিতে অক্সিজেন কম। পাড় থেকে একটু দেখুন। মাছ কি ওপরে উঠে হাঁসফাঁস করছে? করলে আমাদের কল করুন।" },
    do_crit_aer: { sev: "urgent", trigger: "Oxygen critically low, pond has an aerator the farmer can run",
      en: "Oxygen is very low. Start the aerator now. If you can’t start it, call us.",
      bn: "অক্সিজেন খুব কম। এখনই এয়ারেটর চালু করুন। চালু করতে না পারলে আমাদের কল করুন।",
      ven: "There’s very little oxygen in the water. Turn on the aerator now. If you can’t start it, call us.",
      vbn: "পানিতে অক্সিজেন খুব কম। এয়ারেটর এখনই চালু করুন। চালু করতে না পারলে আমাদের কল করুন।" },
    do_crit: { sev: "urgent", trigger: "Oxygen critically low, no aerator the farmer can run",
      en: "Oxygen is very low. Call us now.",
      bn: "অক্সিজেন খুব কম। এখনই আমাদের কল করুন।",
      ven: "There’s very little oxygen in the water. Call us now.",
      vbn: "পানিতে অক্সিজেন খুব কম। এখনই আমাদের কল করুন।" },
    do_high_check: { sev: "warn", trigger: null,
      en: "Oxygen is reading high. Check how the fish are swimming. Call us if anything looks unusual.",
      bn: "অক্সিজেনের মাপ বেশি। মাছ স্বাভাবিকভাবে সাঁতার কাটছে কি না দেখুন। অস্বাভাবিক কিছু দেখলে আমাদের কল করুন।",
      ven: "The oxygen reading is high. Watch how the fish are swimming from the bank. Call us if anything looks unusual.",
      vbn: "পানিতে অক্সিজেনের মাপ বেশি এসেছে। পাড় থেকে দেখুন মাছ কেমন সাঁতার কাটছে। অস্বাভাবিক কিছু দেখলে আমাদের কল করুন।" },
    do_high_distress: { sev: "urgent", trigger: null,
      en: "Oxygen is reading high and fish distress has been reported. Call us now.",
      bn: "অক্সিজেনের মাপ বেশি। মাছের কষ্টের খবর এসেছে। এখনই আমাদের কল করুন।",
      ven: "The oxygen reading is high, and someone has seen fish in distress. Call us now.",
      vbn: "অক্সিজেনের মাপ বেশি এসেছে। মাছের কষ্ট হচ্ছে বলে খবর এসেছে। এখনই আমাদের কল করুন।" },
    ph_low_warn: { sev: "warn", trigger: "pH low (warning)",
      en: "Water pH is low. Call us if the fish are behaving differently.",
      bn: "পানির পিএইচ কম। মাছের চলাফেরায় পরিবর্তন দেখলে আমাদের কল করুন।",
      ven: "The water’s pH is low. Look at the fish from the bank. Call us if they’re behaving differently.",
      vbn: "পানির পি-এইচ কম পাওয়া গেছে। পাড় থেকে মাছগুলো দেখুন। চলাফেরা অন্য রকম লাগলে আমাদের কল করুন।" },
    ph_low_crit: { sev: "urgent", trigger: "pH critically low",
      en: "Water pH is very low. Call us now. Wait for advice before adding lime.",
      bn: "পানির পিএইচ খুব কম। এখনই আমাদের কল করুন। পরামর্শ ছাড়া চুন দেবেন না।",
      ven: "The water’s pH is very low. Call us now. Wait for advice before adding lime.",
      vbn: "পানির পি-এইচ খুব কম। এখনই আমাদের কল করুন। পরামর্শ ছাড়া পুকুরে চুন দেবেন না।" },
    ph_high_warn: { sev: "warn", trigger: "pH high (warning)",
      en: "Water pH is high. Tell us if lime was added today.",
      bn: "পানির পিএইচ বেশি। আজ পুকুরে চুন দিয়ে থাকলে আমাদের জানান।",
      ven: "The water’s pH is high. If lime was added to the pond today, let us know.",
      vbn: "পানির পি-এইচ বেশি পাওয়া গেছে। আজ পুকুরে চুন দিয়ে থাকলে আমাদের জানান।" },
    ph_high_crit: { sev: "urgent", trigger: "pH critically high",
      en: "Water pH is very high. Call us now. Wait for advice before adding any chemicals.",
      bn: "পানির পিএইচ খুব বেশি। এখনই আমাদের কল করুন। নিজে থেকে কোনো রাসায়নিক দেবেন না।",
      ven: "The water’s pH is very high. Call us now. Wait for advice before putting any chemicals in the water.",
      vbn: "পানির পি-এইচ খুব বেশি। এখনই আমাদের কল করুন। পরামর্শ ছাড়া পানিতে কোনো রাসায়নিক দেবেন না।" },
    t_low_warn: { sev: "warn", trigger: "Temperature low (warning)",
      en: "The water is colder than usual. Call us if the fish are behaving differently.",
      bn: "পানি স্বাভাবিকের চেয়ে ঠান্ডা। মাছের চলাফেরায় পরিবর্তন দেখলে আমাদের কল করুন।",
      ven: "The water is colder than usual. Watch the fish. Call us if they’re behaving differently.",
      vbn: "পানি স্বাভাবিকের চেয়ে ঠান্ডা। মাছ কেমন চলাফেরা করছে দেখুন। অন্য রকম লাগলে আমাদের কল করুন।" },
    t_low_crit: { sev: "urgent", trigger: "Temperature critically low",
      en: "The water is very cold. Call us now.",
      bn: "পানি খুব ঠান্ডা। এখনই আমাদের কল করুন।",
      ven: "The pond water is very cold. Call us now.",
      vbn: "পানি খুব ঠান্ডা হয়ে গেছে। এখনই আমাদের কল করুন।" },
    t_high_warn: { sev: "warn", trigger: "Temperature high (warning)",
      en: "The water is warmer than usual. Call us if fish are gasping at the surface.",
      bn: "পানি স্বাভাবিকের চেয়ে গরম। মাছ ওপরে উঠে হাঁসফাঁস করলে আমাদের কল করুন।",
      ven: "The water is warmer than usual. Are fish coming up and gasping? If they are, call us.",
      vbn: "পানি স্বাভাবিকের চেয়ে গরম। মাছ কি ওপরে উঠে হাঁসফাঁস করছে? করলে আমাদের কল করুন।" },
    t_high_crit: { sev: "urgent", trigger: "Temperature critically high",
      en: "The water is very hot for these fish. Call us now.",
      bn: "পানি খুব গরম। এখনই আমাদের কল করুন।",
      ven: "The water is much too warm for these fish. Call us now.",
      vbn: "এই মাছের জন্য পানি খুব গরম হয়ে গেছে। এখনই আমাদের কল করুন।" },
    ec_low: { sev: "warn", trigger: null,
      en: "Water conductivity is lower. Tell us whether new water entered the pond today.",
      bn: "পানির ইসি কমেছে। আজ পুকুরে নতুন পানি ঢুকেছে কি না আমাদের জানান।",
      ven: "One water reading is lower than usual. Please tell us whether water entered the pond from outside today.",
      vbn: "পানির একটা মাপ কমেছে। আজ পুকুরে বাইরে থেকে পানি ঢুকেছে কি না আমাদের জানান।" },
    ec_low_distress: { sev: "urgent", trigger: null,
      en: "Conductivity is lower and fish distress has been reported. Call us now.",
      bn: "ইসি কমেছে। মাছের কষ্টের খবর এসেছে। এখনই আমাদের কল করুন।",
      ven: "Someone has seen fish in distress. A water reading has also dropped. Call us now.",
      vbn: "মাছের কষ্ট হচ্ছে বলে খবর এসেছে। পানির একটা মাপও কমেছে। এখনই আমাদের কল করুন।" },
    ec_high: { sev: "warn", trigger: null,
      en: "Water conductivity is higher. Tell us if anything was added to the pond today.",
      bn: "পানির ইসি বেড়েছে। আজ পুকুরে কিছু দেওয়া হয়ে থাকলে আমাদের জানান।",
      ven: "One water reading is higher than usual. Let us know if anything was added to the pond today.",
      vbn: "পানির একটা মাপ বেড়েছে। আজ পুকুরে কিছু দেওয়া হয়ে থাকলে আমাদের জানান।" },
    ec_high_distress: { sev: "urgent", trigger: null,
      en: "Conductivity is higher and fish distress has been reported. Call us now.",
      bn: "ইসি বেড়েছে। মাছের কষ্টের খবর এসেছে। এখনই আমাদের কল করুন।",
      ven: "Someone has seen fish in distress. A water reading has also risen. Call us now.",
      vbn: "মাছের কষ্ট হচ্ছে বলে খবর এসেছে। পানির একটা মাপও বেড়েছে। এখনই আমাদের কল করুন।" },
    tds_low: { sev: "warn", trigger: null,
      en: "Estimated TDS is lower. Tell us whether outside water entered today.",
      bn: "আনুমানিক টিডিএস কমেছে। আজ বাইরে থেকে পানি ঢুকেছে কি না আমাদের জানান।",
      ven: "The reading suggests there are fewer dissolved salts and minerals than usual. Tell us whether outside water entered today.",
      vbn: "মাপে মনে হচ্ছে পানিতে মিশে থাকা লবণ আর খনিজ আগের চেয়ে কম। আজ বাইরে থেকে পানি ঢুকেছে কি না আমাদের জানান।" },
    tds_low_distress: { sev: "urgent", trigger: null,
      en: "Estimated TDS is lower and fish distress has been reported. Call us now.",
      bn: "আনুমানিক টিডিএস কমেছে। মাছের কষ্টের খবর এসেছে। এখনই আমাদের কল করুন।",
      ven: "Someone has seen fish in distress, and a water reading has changed. Call us now.",
      vbn: "মাছের কষ্ট হচ্ছে বলে খবর এসেছে। পানির মাপেও পরিবর্তন দেখা গেছে। এখনই আমাদের কল করুন।" },
    tds_high: { sev: "warn", trigger: null,
      en: "Estimated TDS is higher. Tell us if anything was added today.",
      bn: "আনুমানিক টিডিএস বেড়েছে। আজ পুকুরে কিছু দেওয়া হয়ে থাকলে আমাদের জানান।",
      ven: "The reading suggests there are more dissolved salts and minerals than usual. Tell us if anything was added today.",
      vbn: "মাপে মনে হচ্ছে পানিতে মিশে থাকা লবণ আর খনিজ আগের চেয়ে বেশি। আজ পুকুরে কিছু দেওয়া হয়ে থাকলে আমাদের জানান।" },
    tds_high_distress: { sev: "urgent", trigger: null,
      en: "Estimated TDS is higher and fish distress has been reported. Call us now.",
      bn: "আনুমানিক টিডিএস বেড়েছে। মাছের কষ্টের খবর এসেছে। এখনই আমাদের কল করুন।",
      ven: "Someone has seen fish in distress, and a water reading has changed. Call us now.",
      vbn: "মাছের কষ্ট হচ্ছে বলে খবর এসেছে। পানির মাপেও পরিবর্তন দেখা গেছে। এখনই আমাদের কল করুন।" },
    heat_do: { sev: "urgent", trigger: "Oxygen critically low while the water is hot (needs a temperature incident)",
      en: "Oxygen is very low. The water is also hot. Call us now.",
      bn: "অক্সিজেন খুব কম। পানিও গরম। এখনই আমাদের কল করুন।",
      ven: "Oxygen is very low, and the water is hot. Call us now.",
      vbn: "অক্সিজেন খুব কম। পানিও গরম। এখনই আমাদের কল করুন।" },
    distress: { sev: "urgent", trigger: null,
      en: "Fish distress has been reported. Call us now.",
      bn: "মাছের কষ্টের খবর এসেছে। এখনই আমাদের কল করুন।",
      ven: "Someone has seen fish in distress. Call us now.",
      vbn: "মাছের কষ্ট হচ্ছে বলে খবর এসেছে। এখনই আমাদের কল করুন।" },
    contam: { sev: "urgent", trigger: null,
      en: "An unknown substance was reported. Stay clear of the water. Call us now.",
      bn: "অচেনা কিছু পড়ার খবর এসেছে। পানি থেকে দূরে থাকুন। এখনই আমাদের কল করুন।",
      ven: "Someone reported an unknown substance entering the pond. Stay clear of the water. Call us now.",
      vbn: "অচেনা কিছু পড়েছে বলে খবর এসেছে। পানি থেকে দূরে থাকুন। এখনই আমাদের কল করুন।" },
    off_urgent_do: { sev: "urgent", trigger: "All devices silent while an oxygen alert is open",
      en: "Oxygen was very low at the last reading. There’s no current reading. Call us now.",
      bn: "শেষবার অক্সিজেন খুব কম ছিল। এখন নতুন মাপ নেই। এখনই আমাদের কল করুন।",
      ven: "The last reading showed very low oxygen. We don’t have a new reading. Call us now.",
      vbn: "শেষবার যখন মাপা হয়েছিল, তখন অক্সিজেন খুব কম ছিল। এখন নতুন খবর নেই। এখনই আমাদের কল করুন।" },
    off_urgent: { sev: "urgent", trigger: "All devices silent while another urgent water alert is open (wording proposed, not in the table)",
      en: "The last reading showed a serious water problem. There’s no current reading. Call us now.",
      bn: "শেষ মাপে পানির গুরুতর সমস্যা ছিল। এখন নতুন মাপ নেই। এখনই আমাদের কল করুন।",
      ven: "The last reading showed a serious water problem. We don’t have a new reading. Call us now.",
      vbn: "শেষবার যখন মাপা হয়েছিল, তখন পানির গুরুতর সমস্যা ছিল। এখন নতুন খবর নেই। এখনই আমাদের কল করুন।" },
    dev_off: { sev: "warn", trigger: "All devices of the pond silent, no urgent alert open",
      en: "There’s no recent reading. Call us if the fish are behaving unusually.",
      bn: "নতুন মাপ পাওয়া যাচ্ছে না। মাছ অস্বাভাবিক আচরণ করলে আমাদের কল করুন।",
      ven: "We haven’t had a new reading. Look at the fish from the bank. Call us if anything seems unusual.",
      vbn: "নতুন মাপ পাওয়া যাচ্ছে না। পাড় থেকে মাছগুলো দেখুন। অস্বাভাবিক কিছু দেখলে আমাদের কল করুন।" },
    do_better: { sev: "info", trigger: "Oxygen recovering after an alert, incident still open",
      en: "Oxygen has risen. Keep watching. Call us if fish are gasping.",
      bn: "অক্সিজেন আগের চেয়ে বেড়েছে। নজর রাখুন। মাছ হাঁসফাঁস করলে আমাদের কল করুন।",
      ven: "Oxygen has risen since the last alert. Keep an eye on the fish. Call us if they’re gasping.",
      vbn: "অক্সিজেন আগের চেয়ে বেড়েছে। মাছগুলোর দিকে নজর রাখুন। হাঁসফাঁস করলে আমাদের কল করুন।" },
    do_closed: { sev: "closed", trigger: null,
      en: "Oxygen is back within range. This alert is closed.",
      bn: "অক্সিজেন আবার স্বাভাবিক সীমায়। এই সতর্কতা শেষ হয়েছে।",
      ven: "Oxygen is back within range. This alert is now closed.",
      vbn: "অক্সিজেন আবার স্বাভাবিক সীমায় এসেছে। এই সতর্কতা শেষ হয়েছে।" },
    resumed: { sev: "info", trigger: null,
      en: "New readings are coming in again. Open the pond card to check the latest update.",
      bn: "পুকুরের নতুন মাপ আবার আসছে। সর্বশেষ খবর দেখতে পুকুরের কার্ড খুলুন।",
      ven: "New readings are coming in again. Open the pond card to check the latest update.",
      vbn: "পুকুরের নতুন মাপ আবার আসছে। সর্বশেষ খবর দেখতে পুকুরের কার্ড খুলুন।" },
    /* no pond name: it is about the phone, not a pond. Shown in the No signal bar. */
    phone_off: { sev: "info", trigger: "Phone has no signal", noPond: true,
      en: "Your phone is offline. You can listen to alerts already on this phone. New readings will appear when your connection returns.",
      bn: "আপনার ফোনে ইন্টারনেট নেই। এই ফোনে আগে আসা বার্তা শুনতে পারবেন। সংযোগ ফিরলে নতুন মাপ দেখা যাবে।",
      ven: "Your phone is offline. You can listen to alerts already on this phone. New readings will appear when your connection returns.",
      vbn: "আপনার ফোনে ইন্টারনেট নেই। এই ফোনে আগে আসা বার্তা শুনতে পারবেন। সংযোগ ফিরলে নতুন মাপ দেখা যাবে।" }
  };
  /* ponds that have a recorded clip bundled with the app. Others fall back to the phone's own Bangla voice, else the text alone. */
  var CLIP_PONDS = ["103", "142"];
  function bnNum(x) { return String(x).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯".charAt(+d); }); }

  /* where a single device sits: [bangla, english] */
  var SIDE = { north: ["উত্তর পাশে", "on the north side"], south: ["দক্ষিণ পাশে", "on the south side"], east: ["পূর্ব পাশে", "on the east side"], west: ["পশ্চিম পাশে", "on the west side"],
    inlet: ["পানি ঢোকার পাশে", "by the water inlet"], outlet: ["পানি বেরোনোর পাশে", "by the water outlet"], centre: ["মাঝখানে", "in the middle"] };
  var SEVERAL = ["কয়েক জায়গায়", "at several spots"];

  /* THE selection rule for a water condition. k: do | ph | t | ec | tds. dir: low | high. lv: 2 warning, 3 critical.
     aerator: the farmer has an aerator to run. heat: the water is hot at the same time. distress: fish distress was reported. admin: the admin asked for a fish check.
     The simulator raises oxygen, pH and (when enabled) temperature itself; the other inputs come from reports and are covered by tests. Returns a row id or null. */
  function pick(q) {
    if (q.contam) return "contam";
    var k = q.k, d = q.dir || "low", lv = q.lv;
    if (!k) return q.distress ? "distress" : null;
    if (k === "do") {
      if (d === "high") return q.distress ? "do_high_distress" : q.admin ? "do_high_check" : null;
      if (lv === 2) return "do_warn";
      if (lv === 3) return q.heat ? "heat_do" : q.aerator ? "do_crit_aer" : "do_crit";
      return null;
    }
    if (k === "ph" || k === "t") return lv === 2 || lv === 3 ? k + "_" + d + "_" + (lv === 3 ? "crit" : "warn") : null;
    if (k === "ec" || k === "tds") return q.distress ? k + "_" + d + "_distress" : q.admin ? k + "_" + d : null;
    return null;
  }

  function lvOf(i) { return i.active ? i.lvNow : i.peak; }
  function openOf(e) { return (e && e.open) || []; }
  function liveWater(e, test) { return openOf(e).filter(function (i) { return i.kind === "water" && !i.recovering && lvOf(i) >= 2 && test(i); }); }
  function allOff(e) { var us = (e && e.units) || []; return us.length > 0 && us.every(function (u) { return u.st === "offline"; }); }
  /* an aerator the farmer can run: the pond has one and it is not the automatic one that is already running */
  function aeratorOf(p) { return !!(p && p.aerator && !(p.guard && p.guard.ar)); }
  function placeOf(inc, pond) {
    var n = pond && (pond.nodes || []).filter(function (x) { return x.id === inc.u; })[0];
    if (!n) return null;
    return SIDE[n.side] || (n.name ? [n.name, n.name] : null);
  }
  /* which row (and place) an incident sends to the farmer. e = the pond's evaluation (open incidents and devices), pond = the pond record.
     null means the farmer hears nothing: the situation is for the admin. */
  function msg(inc, e, pond) {
    if (!inc) return null;
    var id = null, loc = null;
    if (inc.kind === "water") {
      var p = String(inc.key).split(":"), lv = lvOf(inc);
      if (inc.recovering) id = p[0] === "do" ? "do_better" : null;
      else if (lv === 2 || lv === 3) {
        if (lv === 3 && allOff(e)) return null;                 // the "last reading" row speaks for it instead
        var same = liveWater(e, function (i) { return i.key === inc.key; }),
            devs = same.filter(function (i) { return i.scope === "device"; }).sort(function (a, b) { return a.start - b.start || (a.id < b.id ? -1 : 1); });
        if (inc.scope === "device") {
          if (same.some(function (i) { return i.scope !== "device"; })) return null;   // the pond alert already speaks for its devices
          if (devs.length && devs[0] !== inc) return null;                              // several devices: one message
          loc = devs.length > 1 ? SEVERAL : placeOf(inc, pond);
        } else if (devs.length > 1) loc = SEVERAL;
        var heat = p[0] === "do" && lv === 3 && liveWater(e, function (i) { return /^t:high/.test(i.key); }).length > 0;
        id = pick({ k: p[0], dir: p[1] || "low", lv: lv, aerator: aeratorOf(pond), heat: heat });
      }
    } else if (inc.dev === "offline") {
      var us = (e && e.units) || [];
      if (us.length && !allOff(e)) return null;                 // another device still reports: admin only
      var sp = us.filter(function (u) { return u.role === "hub"; })[0] || us[0];
      if (sp && sp.id !== inc.u) return null;                   // all devices silent: one message, from the hub
      var urg = liveWater(e, function (i) { return lvOf(i) === 3; });
      id = urg.length ? (urg.some(function (i) { return i.key === "do"; }) ? "off_urgent_do" : "off_urgent") : "dev_off";
    }
    return id ? { id: id, sev: S[id].sev, loc: loc } : null;
  }
  function of(inc, e, pond) { var m = msg(inc, e, pond); return m ? m.id : null; }
  /* why the farmer is sent nothing for a device incident (shown in the admin follow-up), or null when a message is sent / it is not a device incident */
  function quiet(inc, e, pond) {
    if (!inc || inc.kind !== "device" || msg(inc, e, pond)) return null;
    if (inc.dev === "offline") return "one device is silent and the others still report, so the admin checks it";
    return { battery: "low battery is a maintenance job for the admin", tamper: "possible tampering is checked by the admin first", gps: "a moved device is checked by the admin first", sensorcheck: "a suspect probe is verified by the admin first" }[inc.dev] || "this is for the admin";
  }
  function sevClass(sev) { return sev === "urgent" ? "urgent" : sev === "warn" ? "care" : sev === "info" ? "info" : null; }

  /* the full message: "Pond 103, on the north side. <row>" (pond name first). lang is "en" or "bn". loc is the [bangla, english] place or null. */
  function build(field, id, num, lang, loc) {
    var s = S[id]; if (!s) return "";
    var bn = lang === "bn", pre = "";
    if (!s.noPond) pre = (bn ? bnNum(num) + " নম্বর পুকুর" : "Pond " + num) + (loc ? ", " + (bn ? loc[0] : loc[1]) : "") + (bn ? "। " : ". ");
    return pre + (bn ? s[field + "bn"] : s[field + "en"]);
  }
  function text(id, num, lang, loc) { return build("", id, num, lang, loc); }
  function voice(id, num, lang, loc) { return build("v", id, num, lang, loc); }
  /* a recorded draft clip exists only for the pond-wide wording (no place in front) of a row the app can send */
  function clipFile(id, num, loc) { return S[id] && !S[id].noPond && !loc && CLIP_PONDS.indexOf(String(num)) >= 0 && S[id].trigger ? "audio/" + id + "-" + num + ".mp3" : null; }
  var V = { SCRIPTS: S, CLIP_PONDS: CLIP_PONDS, SIDE: SIDE, pick: pick, msg: msg, of: of, quiet: quiet, sevClass: sevClass, text: text, voice: voice, clipFile: clipFile, bnNum: bnNum };
  if (typeof module !== "undefined" && module.exports) module.exports = V; else g.FinSightVoice = V;
})(typeof window !== "undefined" ? window : this);
