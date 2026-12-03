/* FinSight voice message scripts: ONE source for the written text and the spoken clip.
   The farmer app shows this text next to the voice player, the clip generator (tools/make_clips.py) reads the same table,
   and the admin shows the same words and time for what was sent. Whatever is sent as voice is sent as text too.

   DRAFT WORDING. The English follows the plain-language scripts from the 3 Dec 2026 research (pond name first, one next step each,
   no lime or other treatment advice). The Bangla is a draft and needs native review and fisheries review before any farmer hears it.
   Open question for the review: what farmers call the aerator, the pond device and the fisheries contact.
   `trigger` says which app event sends it: an incident the engine already raises, or null when the simulator has no such event yet. */
(function (g) {
  var S = {
    do2:      { trigger: "Oxygen low (warning)", urgent: false,
                en: "The oxygen in the water is getting low. Please check the pond and wait before giving the fish more food.",
                bn: "পানিতে অক্সিজেন কমে যাচ্ছে। পুকুরটি দেখুন। মাছকে আরও খাবার দেওয়ার আগে অপেক্ষা করুন।" },
    do3:      { trigger: "Oxygen dangerously low (critical)", urgent: true,
                en: "The fish may have trouble breathing. Turn on the pond aerator if you have one. If you can't turn it on, tap the phone button for help now.",
                bn: "মাছের শ্বাস নিতে কষ্ট হতে পারে। পুকুরে এয়ারেটর থাকলে চালু করুন। চালু করতে না পারলে এখনই ফোনের বোতামে চাপ দিয়ে সাহায্য নিন।" },
    do_better:{ trigger: "Oxygen recovering after an alert", urgent: false, info: true,
                en: "The oxygen reading has improved. Please check how the fish are behaving. If they are still gasping, tap the phone button for help.",
                bn: "অক্সিজেনের মাপ ভালো হয়েছে। মাছ কেমন আছে দেখুন। এখনও হাঁপালে ফোনের বোতামে চাপ দিন।" },
    gasp:     { trigger: null, urgent: true,
                en: "If many fish are gasping at the surface, tap the phone button to call the fisheries team now. If the pond has an aerator, turn it on while you get help.",
                bn: "অনেক মাছ পানির ওপরে হাঁপালে ফোনের বোতামে চাপ দিয়ে এখনই মৎস্য দলকে ডাকুন। এয়ারেটর থাকলে সাহায্য আসার আগে চালু করুন।" },
    t_high2:  { trigger: "Temperature high (warning)", urgent: false,
                en: "The water is getting too warm. Please check the pond. If many fish are gasping at the top, tap the phone button for help.",
                bn: "পানি বেশি গরম হচ্ছে। পুকুরটি দেখুন। অনেক মাছ ওপরে হাঁপালে ফোনের বোতামে চাপ দিন।" },
    t_low2:   { trigger: "Temperature low (warning)", urgent: false,
                en: "The water is colder than usual. Check if the fish are eating. If food is left over, wait before giving them more.",
                bn: "পানি স্বাভাবিকের চেয়ে ঠান্ডা। মাছ খাচ্ছে কি না দেখুন। খাবার বেঁচে গেলে আরও দেওয়ার আগে অপেক্ষা করুন।" },
    t_high3:  { trigger: "Temperature very high (critical)", urgent: true,
                en: "The water is very hot for these fish. Tap the phone button for help before changing the pond water.",
                bn: "এই মাছের জন্য পানি খুব গরম। পুকুরের পানি বদলানোর আগে ফোনের বোতামে চাপ দিয়ে সাহায্য নিন।" },
    t_low3:   { trigger: "Temperature very low (critical)", urgent: true,
                en: "The water is very cold for these fish. Tap the phone button for help before changing the pond water.",
                bn: "এই মাছের জন্য পানি খুব ঠান্ডা। পুকুরের পানি বদলানোর আগে ফোনের বোতামে চাপ দিয়ে সাহায্য নিন।" },
    ph_low:   { trigger: "pH low (warning)", urgent: false,
                en: "The water is more acidic than usual. Tap the phone button to ask the team to check it. Do not add lime or anything else until they advise.",
                bn: "পানি স্বাভাবিকের চেয়ে বেশি অম্লীয়। ফোনের বোতামে চাপ দিয়ে দলকে দেখতে বলুন। তারা না বলা পর্যন্ত পানিতে চুন বা অন্য কিছু মেশাবেন না।" },
    ph_high:  { trigger: "pH high (warning)", urgent: false,
                en: "A water reading called pH is higher than usual. Tap the phone button to ask the team to check it. Do not add anything to the water until they advise.",
                bn: "পানির পিএইচ মাপ স্বাভাবিকের চেয়ে বেশি। ফোনের বোতামে চাপ দিয়ে দলকে দেখতে বলুন। তারা না বলা পর্যন্ত পানিতে কিছু মেশাবেন না।" },
    ph3:      { trigger: "pH far outside the range, low or high (critical)", urgent: true,
                en: "The water may harm the fish. Tap the phone button to call the fisheries team now. Wait for their advice before adding anything.",
                bn: "পানি মাছের ক্ষতি করতে পারে। এখনই ফোনের বোতামে চাপ দিয়ে মৎস্য দলকে ডাকুন। তাদের পরামর্শের আগে পানিতে কিছু মেশাবেন না।" },
    ec:       { trigger: null, urgent: false,
                en: "One of the water readings has changed. Check if any new water has flowed into the pond. If you see a change or the fish look weak, tap the phone button for help.",
                bn: "পানির একটি মাপ বদলে গেছে। নতুন পানি ঢুকেছে কি না দেখুন। বদল দেখলে বা মাছ দুর্বল লাগলে ফোনের বোতামে চাপ দিন।" },
    contam:   { trigger: null, urgent: true,
                en: "The fish may be in danger. Tap the phone button to call the fisheries team now. Tell them what you see.",
                bn: "মাছ বিপদে থাকতে পারে। এখনই ফোনের বোতামে চাপ দিয়ে মৎস্য দলকে ডাকুন। যা দেখছেন তা তাদের বলুন।" },
    dev_off:  { trigger: "Monitoring device stopped sending readings", urgent: false,
                en: "We haven't received a new reading from the pond device. Please check the pond in person. Tap the phone button if you need help.",
                bn: "পুকুরের যন্ত্র থেকে নতুন মাপ আসেনি। পুকুরে গিয়ে নিজে দেখুন। সাহায্য লাগলে ফোনের বোতামে চাপ দিন।" },
    resumed:  { trigger: null, urgent: false,
                en: "New readings are coming in again. Open the pond card to check the latest update.",
                bn: "পুকুরের নতুন মাপ আবার আসছে। সর্বশেষ খবর দেখতে পুকুরের কার্ড খুলুন।" },
    /* no pond name: it is about the phone, not a pond. Shown in the No signal bar. */
    phone_off:{ trigger: "Phone has no signal", urgent: false, noPond: true,
                en: "Your phone is offline. You can listen to alerts already on this phone. New readings will appear when your connection returns.",
                bn: "আপনার ফোনে ইন্টারনেট নেই। এই ফোনে আগে আসা বার্তা শুনতে পারবেন। সংযোগ ফিরলে নতুন মাপ দেখা যাবে।" }
  };
  /* ponds that have a recorded clip bundled with the app. Others fall back to the phone's own Bangla voice, else the text alone. */
  var CLIP_PONDS = ["103", "142"];
  function bnNum(x) { return String(x).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯".charAt(+d); }); }
  /* which script an incident sends (engine incident fields: kind, key, lvNow/peak, active, recovering, dev, role) */
  function of(inc) {
    if (!inc) return null;
    if (inc.kind === "water") {
      var lv = inc.active ? inc.lvNow : inc.peak, k = inc.key;
      if (inc.recovering) return k === "do" ? "do_better" : null;
      if (lv !== 2 && lv !== 3) return null;
      if (k === "do") return lv === 3 ? "do3" : "do2";
      if (k === "ph:low") return lv === 3 ? "ph3" : "ph_low";
      if (k === "ph:high") return lv === 3 ? "ph3" : "ph_high";
      if (k === "t:high") return lv === 3 ? "t_high3" : "t_high2";
      if (k === "t:low") return lv === 3 ? "t_low3" : "t_low2";
      return null;
    }
    return inc.dev === "offline" && inc.role === "hub" ? "dev_off" : null;
  }
  /* the full message: "Urgent. Pond 103. <script>" (pond name first, as in the research). lang is "en" or "bn". */
  function text(id, num, lang) {
    var s = S[id]; if (!s) return "";
    var bn = lang === "bn", pre = "";
    if (s.urgent) pre += bn ? "জরুরি। " : "Urgent. ";
    if (!s.noPond) pre += bn ? bnNum(num) + " নম্বর পুকুর। " : "Pond " + num + ". ";
    return pre + (bn ? s.bn : s.en);
  }
  function clipFile(id, num) { return S[id] && !S[id].noPond && CLIP_PONDS.indexOf(String(num)) >= 0 && S[id].trigger ? "audio/" + id + "-" + num + ".mp3" : null; }
  var V = { SCRIPTS: S, CLIP_PONDS: CLIP_PONDS, of: of, text: text, clipFile: clipFile, bnNum: bnNum };
  if (typeof module !== "undefined" && module.exports) module.exports = V; else g.FinSightVoice = V;
})(typeof window !== "undefined" ? window : this);
