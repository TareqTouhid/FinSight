/* One change log for both apps (newest first). Admin shows `admin` lines in English; the farmer app shows `farmer` lines
   (short, plain, Bangla + English). Add a new entry at the top; both apps pick it up. Bangla is a draft pending native review. */
(function(){
window.FINSIGHT_CHANGELOG=[
 {v:"1.4",date:"2026-12-03",title:{en:"Change log",bn:"পরিবর্তনের তালিকা"},
  admin:["Change log page added to the navigation. It lists what changed in the admin dashboard and the farmer app, newest first.","Both apps read the same change log file, so they stay in step."],
  farmer:[{en:"New: What's new page in Settings.",bn:"নতুন: সেটিংসে “নতুন কী” পাতা।"}]},
 {v:"1.3",date:"2026-12-02",title:{en:"Second audit: one source of truth",bn:"দ্বিতীয় পর্যালোচনা: সব জায়গায় একই তথ্য"},
  admin:["One pond snapshot (Core.status) feeds every screen; an offline pond keeps its last-known water status.","Alerts are per incident, with three separate events: farmer seen, admin reviewed, resolved. Incident IDs stay the same after midnight.","One shared history series: min, max, average and counts agree between the admin and the farmer app for the same pond, parameter and interval.","Charts use the parameter colours in both apps. One shared icon set; status badges are text only.","Live updates keep focus, typed text and scroll position. All 50 pond drawers open without errors."],
  farmer:[{en:"Settings is shorter and simpler.",bn:"সেটিংস ছোট ও সহজ করা হয়েছে।"},{en:"Charts show the lowest to highest reading as a line on each bar.",bn:"প্রতিটি বারে সর্বনিম্ন থেকে সর্বোচ্চ মান একটি রেখায় দেখা যায়।"},{en:"Your screen no longer jumps or loses what you typed when new readings arrive.",bn:"নতুন তথ্য এলে স্ক্রিন লাফায় না, লেখাও মুছে যায় না।"},{en:"Same colours, icons and wording as the rest of FinSight.",bn:"ফিনসাইটের অন্য অংশের মতো একই রং, আইকন ও ভাষা।"}]},
 {v:"1.2",date:"2026-12-02",title:{en:"First audit: shared engine and tokens",bn:"প্রথম পর্যালোচনা: একই নিয়ম দুই অ্যাপে"},
  admin:["One shared monitoring engine: species limits, incident IDs, recovery after 4 normal readings over 45 minutes, device incidents.","One shared token file for status colours, chart palette, 12px card radius and motion.","KPIs are now Total ponds, Need attention, Open incidents and Offline devices. The Alerts table shows Pond, Issue, Severity and Response.","Messages show the recipient count and a confirm step, and say honestly that SMS is not sent in this prototype.","One disclosure only, in the top bar: Interactive prototype · Synthetic data."],
  farmer:[{en:"Status and alerts now always match the admin dashboard.",bn:"অবস্থা ও সতর্কবার্তা এখন সবসময় অ্যাডমিন ড্যাশবোর্ডের সঙ্গে মেলে।"},{en:"Clearer wording: “monitoring device”.",bn:"আরও পরিষ্কার ভাষা: “মনিটরিং যন্ত্র”।"}]},
 {v:"1.1",date:"2026-12-01",title:{en:"Simulator and farmer app v21.2",bn:"সিমুলেটর ও কৃষক অ্যাপ ২১.২"},
  admin:["Admin dashboard sits in a dark monitor frame that matches the phone.","Live Asia/Dhaka clock on every new visit; Manual mode lasts only for the tab where it was chosen.","Simulator controls moved to a floating panel (Show controls); the clock stays in the top bar."],
  farmer:[{en:"Updated design with new icons.",bn:"নতুন আইকনসহ হালনাগাদ নকশা।"},{en:"Light or Dark colour only.",bn:"শুধু হালকা বা গাঢ় রং।"},{en:"Phone clock shows the real Dhaka time.",bn:"ফোনের ঘড়িতে ঢাকার আসল সময় দেখা যায়।"}]},
 {v:"1.0",date:"2026-12-01",title:{en:"First simulator",bn:"প্রথম সিমুলেটর"},
  admin:["Admin dashboard and farmer app run side by side on one set of 50 invented ponds.","Readings, status, acknowledgements and messages are shared between the two apps."],
  farmer:[{en:"First version, with 2 ponds.",bn:"প্রথম সংস্করণ, ২টি পুকুর নিয়ে।"}]}
];
})();
