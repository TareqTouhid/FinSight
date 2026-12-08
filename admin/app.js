(function(){
"use strict";
var D=PG,P=D.PONDS,S=D.SPECIES,$=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function r1(x){return Math.round(x*10)/10}
function pad2(n){return (n<10?"0":"")+n}
var Core=window.FinSightCore;Core.init(D);var minutes=Core.now();   // demo clock now comes from the shared simulator core (starts at dawn 05:10, when oxygen is lowest)
/* ---------- icons: Hugeicons free set (stroke rounded, MIT, @hugeicons/core-free-icons 4.4.0), 24 grid ---------- */
function ic(n,c){return window.FinSightIcons.svg(n,c)}
/* ---------- status model ---------- */
var ST={normal:{l:"Within range",i:"check",c:"var(--ok)"},watch:{l:"Watch",i:"eye",c:"var(--watch)"},warning:{l:"Warning",i:"alert",c:"var(--warn)"},critical:{l:"Critical",i:"xc",c:"var(--crit)"},device:{l:"Device issue",i:"wrench",c:"var(--dev)"},offline:{l:"Offline",i:"cloudoff",c:"var(--off)"}};
var ORDER=["critical","warning","watch","device","offline","normal"];
function chip(s){return '<span class="chip s-'+s+(s==="offline"?" dash":"")+'">'+ST[s].l+'</span>'}
function lvl(s){return chip(s)}
function hh(m){m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0")}
function cos(h,peak){return Math.cos(2*Math.PI*(h-peak)/24)}
function reading(p,m,noov){return Core.reading(p,m,noov)}
function phOK(v){return v>=6.5&&v<=8.5}
/* The last 24 hours of the hub's readings come from the shared engine (15-minute grid, minus any time the hub was silent): the same observations the farmer app charts. */
function obs24(p){var E=Core.engine();return E.hubSeries(p,minutes-1440).map(function(o){return {t:o.t,r:o.r}})}
function slots24(p){return Core.engine().gridTimes(p.nodes[0],minutes-1440,minutes).length}
function evalPond(p){var n=p.nodes[0],st=Core.status(p,minutes);n.seen=st.seen;n.batt=st.batt;p.tamper=st.tamper;p.tilt=!!(st.tamper&&(st.tamper.k==="moved"||st.tamper.k==="removed"));p.since=st.since;var r=st.r;p.r=r;
 var s=st.state;      // status rules live in the shared core (sim-core.js) so the farmer app uses the same ones
 p.state=s;
 p.water=st.water;                // last-known water condition: going offline never replaces it
 p.offline=st.offline;p.devBad=st.devBad;p.lastObs=st.rt;p.units=Core.units(p.id);p.nOn=p.units.filter(function(u){return u.st!=="offline"}).length;
 incState(p);
 var ob=obs24(p),sl=Math.max(1,slots24(p));
 p.cov=Math.min(100,Math.round(100*ob.length/sl));
 p.risk=p.stock.filter(function(x){return x.role==="main"&&S[x.sp].warn>r.do}).map(function(x){return S[x.sp]});
 p.minorRisk=p.stock.filter(function(x){return x.role==="minor"&&S[x.sp].warn>r.do}).map(function(x){return S[x.sp]});
 var tr=tempRange(p),okN=0,tot=0,dov=[];
 ob.forEach(function(o){var q=o.r;tot++;dov.push(q.do);if(q.do>=p.warn&&phOK(q.ph)&&(!tr||(q.t>=tr[0]&&q.t<=tr[1])))okN++});
 p.inr=(tot&&!p.offline)?Math.round(100*okN/tot):null;      // share of the last 24 h of readings inside the species range
 var n2=dov.length;p.trend=(p.offline||n2<16)?null:(function(){var d=(dov[n2-1]+dov[n2-2])/2-(dov[n2-13]+dov[n2-14])/2;return d>0.2?"up":d<-0.2?"down":"flat"})();
 return s}
/* incidents come from the shared engine (core/engine.js): the same IDs, open/recovering state and acknowledgements the farmer app shows.
   A pond that is normal, unseeded and untouched by any scenario has no incidents, so the engine is not run for it (keeps 50 ponds cheap). */
var SEEDED={"PD-103":1,"PD-142":1};
function incState(p){var touched=SEEDED[p.id]||Core.log().some(function(e){return e.pid===p.id})||Core.mixLog().some(function(e){return e.pid===p.id});
 p.incs=(p.state==="normal"&&!touched)?[]:Core.openIncs(p.id);
 Core.deliver(p.incs);
 /* admin review and farmer "seen" are separate records on each incident; resolution is the incident ending */
 var need=p.incs.filter(Core.incNeedsReview);p.needAck=need;p.ack=p.incs.length>0&&!need.length;
 p.recovering=p.incs.some(function(i){return i.kind==="water"&&i.recovering});
 p.ackBy=null;p.farmerAck=null;p.incs.forEach(function(i){var a=Core.incRevOf(i),f=Core.incAckOf(i);if(a&&(!p.ackBy||a.at>p.ackBy.at))p.ackBy=a;if(f&&(!p.farmerAck||f.at>p.farmerAck.at))p.farmerAck=f});
 p.incId=p.incs.length?p.incs.slice().sort(function(a,b){return (b.kind==="water")-(a.kind==="water")||b.start-a.start})[0].id:null}
function incTag(p){return p.incId?'<div class="psub">'+p.incId+(p.recovering?' · recovering, confirming':'')+(p.incs.length>1?' · +'+(p.incs.length-1)+' more':'')+'</div>':''}
/* the admin reviews incidents one by one; a review never marks any other incident, and never clears the farmer's own unread alert */
function reviewInc(i){return Core.reviewIncs([i],"admin")}
function reviewPond(p){return p.needAck.length?Core.reviewIncs(p.needAck,"admin"):0}
/* ---- alert records: ONE ROW PER UNRESOLVED INCIDENT (recovering ones stay until the engine confirms recovery) ---- */
var LV3={3:"critical",2:"warning",1:"watch"};
function recLevel(i){return i.kind==="water"?(LV3[i.recovering?i.peak:(i.lvNow||i.peak)]||"watch"):(i.dev==="offline"?"offline":"device")}
function recType(i){if(i.kind==="water")return "water";return {offline:"silent",battery:"battery",gps:"gps",tamper:"tamper",sensorcheck:"sensor"}[i.dev]||"silent"}
var SEVRANK={critical:0,warning:1,watch:2,device:3,offline:4};
function alertRecs(){var o=[];P.forEach(function(p){(p.incs||[]).forEach(function(i){o.push({p:p,i:i})})});
 return o.sort(function(a,b){var la=recLevel(a.i),lb=recLevel(b.i);return (a.i.recovering?1:0)-(b.i.recovering?1:0)||SEVRANK[la]-SEVRANK[lb]||b.i.start-a.i.start||a.p.idx-b.p.idx})}
/* "Need attention" = ponds with at least one open WATER incident (recovering ones included). The KPI, its tooltip, its sub-line and its click-through all use this one test. */
function attnLevel(p){var best=null,rk={critical:0,warning:1,watch:2,recovering:3};(p.incs||[]).forEach(function(i){if(i.kind!=="water")return;var s=i.recovering?"recovering":recLevel(i);if(best===null||rk[s]<rk[best])best=s});return best}
function evalAll(){P.forEach(evalPond);Core.flush()}
function counts(){var c={};ORDER.forEach(function(k){c[k]=0});P.forEach(function(p){c[p.state]++});return c}
function activeAlerts(){return alertRecs()}
function actions(p){
 if(p.state==="critical")return ["Turn on the aerator now","Stop feeding","Add fresh water if available","Call the fisheries officer"];
 if(p.state==="warning")return !phOK(p.r.ph)?["Do not add chemicals yet","Call the fisheries officer / technician","Re-check after sunrise"]:["Turn on the aerator","Stop feeding until DO recovers"];
 if(p.state==="watch")return ["Keep the aerator ready","Check again in 30 minutes"];
 if(p.state==="device")return p.tamper?["Check the hub and the pond bank if it is safe to do so","Contact the technician if it does not recover","Water readings are still saved with timestamps"]:["Technician has been notified (battery)"];
 if(p.offline)return ["Check power and 4G signal at the pond","Contact the technician if power and signal are fine"];
 return []}
function line(p){
 var r=p.r;
 if(p.offline)return "Hub silent: no data for "+fmtAge(p.nodes[0].seen)+" (two or more missed uploads). Not the same as a bad reading."+(p.tamper?" Last message before it went quiet: "+tamperLine(p)+".":"");
 if(p.state==="device")return (p.tamper?tamperLine(p):"Hub battery "+p.nodes[0].batt+"%")+". Water readings are within range.";
 if(p.state==="critical"||p.state==="warning"&&p.r.do<p.warn)return "Oxygen "+r.do+" mg/L (warn "+p.warn+", critical "+p.crit+")"+(p.risk.length?" · "+p.risk.map(function(s){return s.en}).join(", ")+" at risk":"");
 if(!phOK(r.ph))return "pH "+r.ph+" outside 6.5–8.5";
 if(p.state==="watch")return "Oxygen "+r.do+" mg/L, close to warn level "+p.warn;
 return "Readings within range"}
function ha(p){return (p.acres*0.4047).toFixed(2)}
function speciesLine(p){var m=p.stock.filter(function(x){return x.role==="main"}).map(function(x){return S[x.sp].en});return m.slice(0,2).join(", ")+(m.length>2?" +"+(m.length-2):"")}
function fmtAge(m){return m<120?m+" min":Math.floor(m/60)+" h "+(m%60)+" min"}
function ago(p){return fmtAge(p.nodes[0].seen)+" ago"}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function nowM(){return ((minutes%1440)+1440)%1440}
/* ---------- rev 4: device freshness, sampling, tamper (blueprint 4.3, 7.1) ----------
   Hub samples every 5 min (every 1 min while DO is falling toward the alarm level), uploads every 15 min, sends at once on a breach, keeps 7 days if the network is down.
   Fresh <= 20 min; Stale 21-30 min (one upload missed); Silent > 30 min (two missed uploads) = alert to owner and technician. */
function fresh(m){return m<=20?"fresh":m<=30?"stale":"silent"}
var FR={fresh:{l:"Online",i:"check",s:"s-normal"},stale:{l:"Late",i:"clock",s:"s-warning"},silent:{l:"Offline",i:"cloudoff",s:"s-offline dash"}};
function fchip(k){var f=FR[k];return '<span class="chip '+f.s+'">'+ic(f.i,"s14")+f.l+'</span>'}
function nodeSeen(p,n){return n.role==="hub"||p.nodes[0].seen<=30?n.seen:p.nodes[0].seen}
var TK={opened:{l:"hub opened",d:"enclosure (lid) switch triggered"},power:{l:"hub power cut",d:"running on the backup battery"},moved:{l:"hub moved",d:"tilt switch triggered"},removed:{l:"hub removed",d:"tilt and power cut together"},gps:{l:"hub location changed",d:"GPS fix is away from the install point"}};
function tamperLine(p){var t=p.tamper,x=TK[t.k];return cap(x.l)+" ("+x.d+"), "+fmtAge(t.min)+" ago"+(t.gps&&t.gps.m>100?". GPS: about "+t.gps.m+" m from the install point (a hint only)":"")}
function alertType(p){var s=p.state,r=p.r;
 function o(k,x,l,s2,i){return {k:k,x:x,l:l,s:s2||l,i:i}}
 if(s==="offline")return o("silent","silent","Hub silent "+fmtAge(p.nodes[0].seen),"Hub silent","cloudoff");
 if(s==="device")return p.tamper?(p.tamper.k==="gps"?o("gps","gps","GPS: hub "+p.tamper.gps.m+" m from install point",0,"pin"):o("tamper","tamper","Tamper: "+TK[p.tamper.k].l,0,"shield")):o("battery","battery","Hub battery low",0,"battlow");
 if(s==="watch")return o("water","do_watch","Oxygen close to warn level",0,"bubbles");
 if(r.do<p.warn)return o("water",r.do<p.crit?"do_critical":"do_low","Low oxygen",0,"bubbles");
 return o("water","ph","pH out of range",0,"drop")}
/* other simultaneous reasons (water alerts only): shown as a quiet "+N more" in the table and in full in the drawer */
function alertExtras(p){var a=alertType(p),o=[],r=p.r,tr;
 if(p.state==="critical"||p.state==="warning"||p.state==="watch"){
  if(a.x!=="ph"&&!phOK(r.ph))o.push({x:"ph",l:"pH out of range"});
  tr=tempRange(p);if(tr&&r.t>tr[1])o.push({x:"temp_high",l:"Temperature above range"});else if(tr&&r.t<tr[0])o.push({x:"temp_low",l:"Temperature below range"})}
 return o}
/* "What to do now" text comes from PG.ACTIONS in data.js (draft wording, pending expert review). {warn} {crit} {tlo} {thi} are filled from the pond's own thresholds. */
function todoOf(x,p,lang){var t=D.ACTIONS[x],tr=tempRange(p)||[0,0],v={warn:p.warn,crit:p.crit,tlo:tr[0],thi:tr[1]};return t&&t[lang||"en"]?t[lang||"en"].replace(/\{(\w+)\}/g,function(_,k){return v[k]}):""}
function sampling(p){var r=p.r;if(p.offline)return {fast:false,l:"Last known: every 5 min"};
 var fast=(r.do<p.warn+.6&&p.trend!=="up")||(p.trend==="down"&&r.do<p.warn+2)||r.do<p.crit;
 return {fast:fast,l:fast?"Sampling every 1 min while DO falls":"Sampling every 5 min"}}
function bufNote(p){var k=fresh(p.nodes[0].seen);
 if(k==="stale")return "One upload missed. If the next one is also missed (about 30 min in total) a silent-hub alert goes to the owner and the technician.";
 if(k==="silent")return "Silent for "+fmtAge(p.nodes[0].seen)+": owner and technician "+D.TECH[p.district]+" have been alerted. If the hub is still powered it keeps up to 7 days of readings and sends them when the link returns, so this gap may fill in. If it was removed or damaged, those readings may be lost.";
 return "Readings are uploaded on schedule. If the network drops, the hub keeps 7 days of readings and sends them later."}
function toast(m){var t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(hideToast,Math.min(10000,Math.max(6000,m.length*90)))}
function hideToast(){clearTimeout(toast.t);$("#toast").classList.remove("on")}
(function(){var t=$("#toast");t.addEventListener("mouseenter",function(){clearTimeout(toast.t)});t.addEventListener("mouseleave",function(){if(t.classList.contains("on")){clearTimeout(toast.t);toast.t=setTimeout(hideToast,3000)}})})();
function smsText(p){return p.state==="critical"?"[FinSight] "+p.id+": অক্সিজেন "+p.r.do+" mg/L — জরুরি। এয়ারেটর চালু করুন। রিপ্লাই 1 = আমি দেখছি":"[FinSight] "+p.id+": "+line(p)}
function sil(p){var g=S[p.stock[0].sp].group,blue=(g==="Catfish"||g==="Air-breathing"||g==="Prawn");return '<svg class="sil '+(blue?"sil-blue":"sil-green")+(p.offline?" sil-off":"")+'" viewBox="0 0 44 32" aria-hidden="true"><path d="M6 23C3 18 6 12 12 9.500c4-2 6-5.500 12.500-4.500 5 .8 4.500 5 9 6 5.500 1.200 8 5.500 4.500 10C35 25.500 28 27.500 21.500 27 15 27 9 27.500 6 23z"/></svg>'}
/* ---------- chart: reference band, gaps for missing data ---------- */
var PAR={do:{l:"DO",full:"Dissolved oxygen",u:"mg/L",c:"--c-do"},ph:{l:"pH",full:"pH",u:"",c:"--c-ph"},t:{l:"Temp",full:"Temperature",u:"°C",c:"--c-temp"},ec:{l:"EC",full:"Electrical conductivity",u:"µS/cm",c:"--c-ec"},
 tds:{l:"TDS ≈",full:"Total dissolved solids (approximate: EC × 0.5)",u:"mg/L",c:"--c-ec"}};
function series(p,key){return obs24(p).map(function(o){return {v:o.r[key],t:o.t}})}
function niceStep(x){var pw=Math.pow(10,Math.floor(Math.log(x)/Math.LN10)),f=x/pw;return (f<=1?1:f<=2?2:f<=5?5:10)*pw}
function tempRange(p){var lo=-99,hi=99;p.stock.forEach(function(x){if(x.role!=="main")return;var a=S[x.sp].t.split("–");lo=Math.max(lo,+a[0]);hi=Math.min(hi,+a[1])});return lo<=hi?[lo,hi]:null}
var gid=0;
/* ---------- rev 4: history (blueprint 7.1) ----------
   Time axis: minutes from 00:00 today (negative = past). Today = 26 Nov 2026 in the demo. Series are generated deterministically from the pond's own daily cycle plus a slow drift and
   an occasional dawn dip, so the same range always gives the same chart. Full readings are "kept" for 1 year; older data are daily summaries. */
var MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function dayDate(d){return new Date(Date.UTC(2026,10,26+d+Core.dayBase()))}
function fmtD(d){var x=dayDate(d);return x.getUTCDate()+" "+MON[x.getUTCMonth()]}
function fmtDY(d){return fmtD(d)+" "+dayDate(d).getUTCFullYear()}
function isoD(d){var x=dayDate(d);return x.getUTCFullYear()+"-"+pad2(x.getUTCMonth()+1)+"-"+pad2(x.getUTCDate())}
function isoToDay(s){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||"");return m?Math.round((Date.UTC(+m[1],+m[2]-1,+m[3])-Date.UTC(2026,10,26))/864e5):null}
var RANGES=[["today","Today"],["7d","7 days"],["30d","30 days"],["3m","3 months"],["1y","1 year"],["custom","Custom"]];
var RS={dr:{range:"today",from:"",to:""},hr:{range:"7d",from:"",to:""},ah:{range:"3m",from:"",to:""}};
var HC={};
function rinfo(R){var r=R.range,d0,d1,adj="",n;
 if(r==="today"){d0=0;d1=0}
 else if(r==="custom"){d0=isoToDay(R.from);d1=isoToDay(R.to);if(d0==null)d0=-13;if(d1==null)d1=0;
  if(d1>0){d1=0;adj="End date set to today."}if(d0<-730){d0=-730;adj="Start date set to 730 days ago."}if(d0>0)d0=0;
  if(d0>d1){var t=d0;d0=d1;d1=t;adj="Start was after end, so the dates were swapped."}}
 else{n={"7d":7,"30d":30,"3m":91,"1y":365}[r];d0=1-n;d1=0}
 var a=d0*1440,b=d1===0?nowM():(d1+1)*1440-1,days=d1-d0+1,old=d0<-365,bk;
 if(r==="today"||(r==="custom"&&days<=1))bk=15;else if(r==="7d"||(r==="custom"&&days<=10))bk=60;else bk=1440;
 if(old&&bk<1440)bk=1440;
 var mode=r==="today"?"hour":r==="7d"||r==="30d"?"day":r==="3m"?"week":r==="1y"?"month":days<=1?"hour":days<=40?"day":days<=200?"week":"month";
 var label=r==="today"?"Today "+fmtDY(0)+", 00:00 to "+hh(nowM()):(d0===d1?fmtDY(d0):fmtD(d0)+(dayDate(d0).getUTCFullYear()!==dayDate(d1).getUTCFullYear()?" "+dayDate(d0).getUTCFullYear():"")+" to "+fmtDY(d1)+" ("+days+" days)");
 var what=bk===15?"15-minute readings":bk===60?"hourly averages with min–max band":"daily averages with min–max band";
 var note=(old?"Older than 1 year: daily summaries only. ":"")+(adj?adj+" ":"");
 return {a:a,b:b,bk:bk,days:days,label:label,what:what,note:note,mode:mode,range:r,short:r==="today"?"since 00:00":r==="custom"?days+" days":RANGES.filter(function(x){return x[0]===r})[0][1]}}
function rangeCtl(id,R){var cus=R.range==="custom",ri=rinfo(R),mn=isoD(-730),mx=isoD(0);
 return '<div class="rc" role="group" aria-label="Time range"><div class="rc-seg">'+RANGES.map(function(r){return '<button type="button" class="tbtn" data-rc="'+id+'" data-rng="'+r[0]+'" aria-pressed="'+(R.range===r[0])+'">'+r[1]+'</button>'}).join("")+'</div>'+
  (cus?'<div class="rc-dates"><div class="rc-f"><label for="'+id+'-from">From</label><input type="date" id="'+id+'-from" data-rc="'+id+'" data-end="from" value="'+(R.from||isoD(-13))+'" min="'+mn+'" max="'+mx+'"></div><div class="rc-f"><label for="'+id+'-to">To</label><input type="date" id="'+id+'-to" data-rc="'+id+'" data-end="to" value="'+(R.to||isoD(0))+'" min="'+mn+'" max="'+mx+'"></div></div>':"")+
  '<p class="rc-note">'+esc(ri.label)+(ri.note?" · "+esc(ri.note):"")+'</p></div>'}
/* History comes from the shared engine: the same 15-minute hub observations the farmer app charts, minus the periods the hub was silent. Same pond + parameter + interval = same count, min, max and average in both apps. */
function buildPts(p,key,ri){var E=Core.engine(),ck=E.sig()+"|"+p.id+"|"+key+"|"+ri.a+"|"+ri.b+"|"+ri.bk,c=HC[ck];if(c)return c;
 var out=E.statSeries(p,key==="tds"?"ec":key,ri.a,ri.b+1,ri.bk).map(function(q){var f=key==="tds"?.5:1;return q.n?{t:q.t,avg:q.avg*f,min:q.min*f,max:q.max*f,n:q.n}:{t:q.t,avg:null,min:null,max:null,n:0}});
 if(Object.keys(HC).length>600)HC={};HC[ck]=out;return out}
function mergePts(list){if(list.length===1)return list[0];var out=[];
 for(var i=0;i<list[0].length;i++){var s=0,c=0,mn=1e9,mx=-1e9,n=0;list.forEach(function(L){var q=L[i];if(q.n){s+=q.avg;c++;if(q.min<mn)mn=q.min;if(q.max>mx)mx=q.max;n+=q.n}});
  out.push(c?{t:list[0][i].t,avg:s/c,min:mn,max:mx,n:n}:{t:list[0][i].t,avg:null,min:null,max:null,n:0})}
 return out}
function fv(key,v){return key==="ec"||key==="tds"?String(Math.round(v)):(Math.round(v*10)/10).toFixed(1)}
function fmtT(t,bk){var day=Math.floor(t/1440);return bk>=1440?fmtD(day):fmtD(day)+" "+hh(t-day*1440)}
function pUnit(bk){return bk>=1440?"days":bk>=60?"hours":"15-minute periods"}
function chartH(pts,o){var par=o.par,col="var("+par.c+")",w=o.w,h=o.h||170,L=o.key==="ec"||o.key==="tds"?44:36,Rr=8,T=10,B=26,iw=w-L-Rr,ih=h-T-B,id=++gid,N=pts.length,nums=[];
 pts.forEach(function(q){if(q.n){nums.push(q.min);nums.push(q.max)}});
 if(!nums.length)return '<div class="muted nodatamsg">No readings in this period. This is a data gap, not a bad reading.</div>';
 var lo=Math.min.apply(0,nums),hi=Math.max.apply(0,nums),warnL=null;
 if(o.warn!=null&&o.warn>=lo-1.2&&o.warn<=hi+1.2){warnL=o.warn;lo=Math.min(lo,o.warn);hi=Math.max(hi,o.warn)}
 var span=Math.max(hi-lo,{do:1.5,ph:.6,t:2,tds:40,ec:80}[o.key]||.5),step=niceStep(span/5),y0=Math.floor((lo-span*.05)/step+1e-9)*step,y1=Math.ceil((hi+span*.05)/step-1e-9)*step;
 if(o.key==="do")y0=Math.max(0,y0);
 var X=function(i){return N>1?L+i*iw/(N-1):L+iw/2},Y=function(v){return T+(y1-v)/(y1-y0)*ih},dp=step<1?1:0,s='',i,f1=function(n){return n.toFixed(1)};
 s+='<defs><linearGradient id="cg'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+col+'" stop-opacity=".10"/><stop offset="1" stop-color="'+col+'" stop-opacity=".02"/></linearGradient><pattern id="hp'+id+'" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--line)" stroke-width="2" opacity=".55"/></pattern></defs>';
 for(var v=y0;v<=y1+step/1000;v+=step){var yy=Y(v).toFixed(1);s+='<line class="gl" x1="'+L+'" x2="'+(w-Rr)+'" y1="'+yy+'" y2="'+yy+'"/><text x="'+(L-8)+'" y="'+(+yy+4)+'" text-anchor="end">'+v.toFixed(dp)+'</text>'}
 if(warnL!=null){var wy=Y(warnL).toFixed(1);s+='<line x1="'+L+'" x2="'+(w-Rr)+'" y1="'+wy+'" y2="'+wy+'" stroke="var(--warn-line)" stroke-width="1.2" stroke-dasharray="4 3"/><text x="'+(w-Rr-2)+'" y="'+(wy-4)+'" text-anchor="end" class="warnlbl">warn level '+warnL+'</text>'}
 i=0;while(i<N){if(!pts[i].n){var a=i;while(i<N&&!pts[i].n)i++;var b=i-1,xa=X(Math.max(a-1,0)),xb=X(Math.min(b+1,N-1));
   s+='<rect x="'+xa.toFixed(1)+'" y="'+T+'" width="'+Math.max(2,xb-xa).toFixed(1)+'" height="'+ih+'" fill="url(#hp'+id+')"/>';
   if(xb-xa>56)s+='<text class="nodata" x="'+((xa+xb)/2).toFixed(1)+'" y="'+(T+14)+'" text-anchor="middle">No data</text>'}else i++}
 i=0;var lastI=-1,smo=N<=200;
 while(i<N){if(pts[i].n){var st=i,top=[],bot=[],av=[];while(i<N&&pts[i].n){var q=pts[i];top.push([X(i),Y(q.max)]);bot.push([X(i),Y(q.min)]);av.push([X(i),Y(q.avg)]);lastI=i;i++}
   if(av.length>1){var d=smo?smooth(av):"M"+av.map(function(z){return f1(z[0])+","+f1(z[1])}).join("L");
    if(o.band)s+='<path class="band" style="fill:'+col+'" d="M'+top.map(function(z){return f1(z[0])+","+f1(z[1])}).join("L")+"L"+bot.reverse().map(function(z){return f1(z[0])+","+f1(z[1])}).join("L")+'Z"/>';
    s+='<path d="'+d+'L'+f1(av[av.length-1][0])+','+f1(Y(y0))+'L'+f1(av[0][0])+','+f1(Y(y0))+'Z" fill="url(#cg'+id+')"/><path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"/>'}
   else s+='<circle cx="'+f1(av[0][0])+'" cy="'+f1(av[0][1])+'" r="3" fill="'+col+'"/>'}else i++}
 if(lastI>=0)s+='<circle cx="'+X(lastI).toFixed(1)+'" cy="'+Y(pts[lastI].avg).toFixed(1)+'" r="4.5" fill="'+col+'" stroke="var(--chart-dot-ring)" stroke-width="1.5"/>';
 if(N<=200)for(i=0;i<N;i++)if(pts[i].n){var q2=pts[i];s+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(q2.avg).toFixed(1)+'" r="7" fill="transparent"><title>'+fmtT(q2.t,o.bk)+' · '+fv(o.key,q2.avg)+(par.u?' '+par.u:'')+(q2.min!==q2.max?' (min '+fv(o.key,q2.min)+', max '+fv(o.key,q2.max)+')':'')+'</title></circle>'}
 for(var k=0;k<5;k++){var ix=N>1?Math.round(k*(N-1)/4):0,tq=pts[ix].t,lab=o.bk<1440&&o.ri.days<=1?hh(tq):fmtD(Math.floor(tq/1440));
  s+='<text x="'+X(ix).toFixed(1)+'" y="'+(h-8)+'" text-anchor="'+(k===0?"start":k===4?"end":"middle")+'">'+lab+'</text>'}
 return '<svg class="chart" data-vbw="'+w+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(o.alt)+'">'+s+'</svg>'}
function sumTxt(pts,o){var q=pts.filter(function(x){return x.n});if(!q.length)return "No readings in this period. This is a data gap, not a bad reading.";
 var mn=q.reduce(function(a,b){return b.min<a.min?b:a}),mx=q.reduce(function(a,b){return b.max>a.max?b:a}),s=0,c=0,u=o.par.u?" "+o.par.u:"",on=o.bk>=1440?"on ":"at ";
 q.forEach(function(x){s+=x.avg*x.n;c+=x.n});
 var t=o.par.full+", "+o.ri.label+": lowest "+fv(o.key,mn.min)+u+" "+on+fmtT(mn.t,o.bk)+", highest "+fv(o.key,mx.max)+u+" "+on+fmtT(mx.t,o.bk)+", average "+fv(o.key,s/c)+u+". ";
 if(o.warn!=null){var b=q.filter(function(x){return x.min<o.warn}).length;t+=b+" of "+pts.length+" "+pUnit(o.bk)+" had a reading below this pond's warn level ("+o.warn+" "+o.par.u+"). "}
 var gaps=pts.length-q.length;if(gaps)t+=gaps+" "+pUnit(o.bk)+" with no data (hatched). ";
 return t+"Resolution: "+o.ri.what+"."}
function grpKey(t,mode,a){var day=Math.floor(t/1440);
 if(mode==="hour")return [Math.floor(t/60),fmtD(day)+" "+hh(Math.floor(t/60)*60-day*1440)];
 if(mode==="day")return [day,fmtD(day)];
 if(mode==="week"){var w=Math.floor((day-Math.floor(a/1440))/7);return [w,"Week of "+fmtD(Math.floor(a/1440)+w*7)]}
 var x=dayDate(day);return [x.getUTCFullYear()*12+x.getUTCMonth(),MON[x.getUTCMonth()]+" "+x.getUTCFullYear()]}
function tblRows(pts,o){var rows=[],map={};
 pts.forEach(function(q){var g=grpKey(q.t,o.ri.mode,o.ri.a),r=map[g[0]];if(!r){r=map[g[0]]={l:g[1],s:0,n:0,mn:1e9,mx:-1e9};rows.push(r)}if(q.n){r.s+=q.avg*q.n;r.n+=q.n;if(q.min<r.mn)r.mn=q.min;if(q.max>r.mx)r.mx=q.max}});
 return rows}
function tblHtml(pts,o,id){var u=o.par.u?" ("+o.par.u+")":"",rows=tblRows(pts,o),per={hour:"Hour",day:"Day",week:"Week",month:"Month"}[o.ri.mode];
 return '<div class="tw simple" id="tbl-'+id+'" data-keep="tbl-'+id+'" tabindex="0" role="region" aria-label="Data table: '+esc(o.par.full)+', '+esc(o.ri.label)+', scrollable"><table><thead><tr><th>'+per+'</th><th class="num">Lowest'+u+'</th><th class="num">Average'+u+'</th><th class="num">Highest'+u+'</th></tr></thead><tbody>'+
  rows.map(function(r){return r.n?'<tr><td>'+r.l+'</td><td class="num">'+fv(o.key,r.mn)+'</td><td class="num">'+fv(o.key,r.s/r.n)+'</td><td class="num">'+fv(o.key,r.mx)+'</td></tr>':'<tr><td>'+r.l+'</td><td class="num muted" colspan="3">No data</td></tr>'}).join("")+'</tbody></table></div>'}
var TBL={dr:false,hr:false};
function tblBtn(id){return '<button type="button" class="tbtn tblbtn" data-tbl="'+id+'" aria-expanded="'+TBL[id]+'" aria-controls="tbl-'+id+'">'+ic("list","s16")+(TBL[id]?"Hide data table":"Show data table")+'</button>'}
function smooth(pts){var f=function(n){return n.toFixed(1)};
 if(pts.length<3)return "M"+pts.map(function(q){return f(q[0])+","+f(q[1])}).join("L");
 var d="M"+f(pts[0][0])+","+f(pts[0][1]);
 for(var i=0;i<pts.length-1;i++){var a=pts[i-1]||pts[i],b=pts[i],c=pts[i+1],e=pts[i+2]||c;
  d+="C"+[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]].map(f).join(",")}
 return d}
function chartW(){var d=$("#drawer"),W=d&&d.clientWidth?d.clientWidth:520,pad=W<=640?16:20;return Math.max(260,Math.round(W-2*pad-2*16-2))}
/* Evidence-based monitoring note: plain statements computed from the readings, no automatic action */
function insight(p){
 if(p.offline)return "No readings for "+p.nodes[0].seen+" min. A missing reading is not a bad reading: water alerts are paused until data returns. Check power and 4G signal at the pond.";
 var n=series(p,"do");if(!n.length)return "No oxygen readings in the last 24 h.";
 var last=n[n.length-1],diff=r1(last.v-p.warn),mn=n.reduce(function(a,b){return b.v<a.v?b:a}),t=[];
 t.push("Dissolved oxygen is "+last.v+" mg/L, "+(diff>=0?diff+" above":(-diff)+" below")+" this pond's warn level ("+p.warn+" mg/L).");
 var rec=n.filter(function(x){return x.t>=last.t-180});if(rec.length>3){var d=r1(rec[rec.length-1].v-rec[0].v);t.push(Math.abs(d)<0.2?"It has been steady over the last 3 hours.":"Over the last 3 hours it has "+(d>0?"risen":"fallen")+" by "+Math.abs(d)+" mg/L.")}
 t.push("Lowest reading in 24 h: "+mn.v+" mg/L at "+hh(mn.t)+". Oxygen normally reaches its lowest point just before sunrise.");
 if(p.cov<100)t.push("Data coverage is "+p.cov+"% because some readings are missing.");
 return t.join(" ")}
function shortNote(p){
 if(p.offline)return "No readings for "+p.nodes[0].seen+" min. A missing reading is not a bad reading, so water alerts are paused until data returns. Check power and 4G signal.";
 var n=series(p,"do");if(!n.length)return "No oxygen readings in the last 24 h.";
 var last=n[n.length-1],diff=r1(last.v-p.warn),mn=n.reduce(function(a,b){return b.v<a.v?b:a});
 var t="Oxygen is "+last.v+" mg/L, "+(diff>=0?diff+" above":(-diff)+" below")+" this pond's warn level ("+p.warn+" mg/L). ";
 var rec=n.filter(function(x){return x.t>=last.t-180});if(rec.length>3){var d=r1(rec[rec.length-1].v-rec[0].v);t+=Math.abs(d)<0.2?"Steady for 3 hours; ":(d>0?"Up ":"Down ")+Math.abs(d)+" in 3 hours; "}
 t+="lowest in 24 h was "+mn.v+" at "+hh(mn.t)+".";return t}
/* ---------- Bangladesh map ---------- */
var BM=D.BDMAP,MW=BM.w,MH=BM.h;
function mer(l){return Math.log(Math.tan(Math.PI/4+l*Math.PI/360))}
/* lon/lat to the SVG's own coordinates (the SVG is a Mercator crop with the geo box stored in data.js) */
function mx(lon){return (lon-BM.L)/(BM.R-BM.L)*MW}function my(lat){return (mer(BM.T)-mer(lat))/(mer(BM.T)-mer(BM.B))*MH}
/* land polygons parsed from the division paths (relative "m ... z" data), used to keep every pin on land */
var LAND=null;
function landPolys(){if(LAND)return LAND;LAND=[];BM.divs.forEach(function(v){var t=v.d.match(/[mz]|-?\d*\.?\d+/g),x=0,y=0,sx=0,sy=0,cur=null,mv=false,i=0;
 while(i<t.length){var k=t[i];if(k==="z"){if(cur)LAND.push(cur);cur=null;x=sx;y=sy;i++;continue}if(k==="m"){mv=true;i++;continue}
  x+=+t[i];y+=+t[i+1];i+=2;if(mv){sx=x;sy=y;cur=[[x,y]];mv=false}else cur.push([x,y])}
 if(cur)LAND.push(cur)});return LAND}
function onLand(x,y){return landPolys().some(function(q){var c=false,j=q.length-1;for(var i=0;i<q.length;j=i++){if((q[i][1]>y)!==(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c}return c})}
function onLandSafe(x,y){var m=7;return onLand(x,y)&&onLand(x+m,y)&&onLand(x-m,y)&&onLand(x,y+m)&&onLand(x,y-m)}
var PXY={};
/* a pin whose jittered position falls outside the outline (or on its edge) is moved toward its district centre until it is safely inside */
function pinXY(p){var r=PXY[p.id];if(r)return r;var c=D.DISTRICTS[p.district],x=mx(p.lon),y=my(p.lat);
 if(!onLandSafe(x,y)){var cx=mx(c.lon),cy=my(c.lat),t;for(t=.1;t<=1.001;t+=.1){var nx=x+(cx-x)*t,ny=y+(cy-y)*t;if(onLandSafe(nx,ny)){x=nx;y=ny;break}}if(t>1.001){x=cx;y=cy}}
 return PXY[p.id]=[x,y]}
/* status shapes: colour + distinct silhouette + text label (WCAG 1.4.1). Same shapes in the legend. */
function shapeFor(st,r){
 if(st==="watch")return '<rect class="shape" x="'+(-r)+'" y="'+(-r)+'" width="'+2*r+'" height="'+2*r+'" rx="2" fill="'+ST.watch.c+'"/>';
 if(st==="warning")return '<path class="shape" d="M0,'+(-1.2*r).toFixed(1)+'L'+(1.15*r).toFixed(1)+','+(.95*r).toFixed(1)+'L'+(-1.15*r).toFixed(1)+','+(.95*r).toFixed(1)+'Z" fill="'+ST.warning.c+'"/>';
 if(st==="critical"){var a=.32*r*1.25,b=r*1.25;return '<path class="shape" transform="rotate(45)" d="M'+(-a)+','+(-b)+'L'+a+','+(-b)+'L'+a+','+(-a)+'L'+b+','+(-a)+'L'+b+','+a+'L'+a+','+a+'L'+a+','+b+'L'+(-a)+','+b+'L'+(-a)+','+a+'L'+(-b)+','+a+'L'+(-b)+','+(-a)+'L'+(-a)+','+(-a)+'Z" fill="'+ST.critical.c+'"/>'}
 if(st==="device")return '<path class="shape" d="M0,'+(-1.25*r).toFixed(1)+'L'+(1.25*r).toFixed(1)+',0L0,'+(1.25*r).toFixed(1)+'L'+(-1.25*r).toFixed(1)+',0Z" fill="'+ST.device.c+'"/>';
 if(st==="offline")return '<circle class="shape ringed" r="'+r+'" fill="none" stroke="'+ST.offline.c+'"/>';
 return '<circle class="shape" r="'+r+'" fill="'+ST.normal.c+'"/>'}
function bdMap(sel,nl){var base=BM.divs.map(function(v){return '<path id="bd-'+v.id+'" d="'+v.d+'"/>'}).join(""),use=function(c){return '<g class="'+c+'">'+BM.divs.map(function(v){return '<use href="#bd-'+v.id+'"/>'}).join("")+'</g>'};
 var pins=P.slice().sort(function(a,b){return ORDER.indexOf(b.state)-ORDER.indexOf(a.state)}).map(function(p){var big=p.state!=="normal",r=p.id===sel?9:big?7:6,q=pinXY(p);
  return '<g class="pin" data-pond="'+p.id+'" transform="translate('+q[0].toFixed(1)+','+q[1].toFixed(1)+')" tabindex="0" role="button" aria-label="'+p.id+', '+esc(p.farmer)+', '+ST[p.state].l+'. Open pond details"><title>'+p.id+" · "+esc(p.farmer)+" · "+ST[p.state].l+'</title><circle class="pin-hit" r="12"/>'+shapeFor(p.state,r)+'</g>'}).join("");
 var labels=Object.keys(D.DISTRICTS).map(function(k){var q=P.filter(function(p){return p.district===k}).map(pinXY),x0=Math.min.apply(0,q.map(function(z){return z[0]})),x1=Math.max.apply(0,q.map(function(z){return z[0]})),y0=Math.min.apply(0,q.map(function(z){return z[1]})),y1=Math.max.apply(0,q.map(function(z){return z[1]})),sd=DLBL[k]||"top",x=(x0+x1)/2,y=y0-16,a="middle";
  if(sd==="bottom")y=y1+26;if(sd==="left"){x=x0-16;y=(y0+y1)/2+4;a="end"}if(sd==="right"){x=x1+16;y=(y0+y1)/2+4;a="start"}
  return '<text class="dlbl" x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'">'+k+'</text>'}).join("");
 return '<svg class="map" data-vbw="'+MW+'" viewBox="0 0 '+MW+' '+MH+'" role="group" aria-label="Pond status map of Bangladesh. Each pond is a pin; its shape and the legend show its status."><defs>'+base+'</defs><g aria-hidden="true">'+use("bd-out")+use("bd-fill")+'</g>'+labels+pins+'</svg>'+(nl?'':legend())}
var DLBL={Rangpur:"top",Bogura:"left",Mymensingh:"top",Cumilla:"right",Jashore:"left",Khulna:"bottom"};
function legend(){return '<div class="legend" aria-label="Map legend: status shapes">'+ORDER.map(function(s){return '<span><svg viewBox="-9 -9 18 18" aria-hidden="true" focusable="false">'+shapeFor(s,5)+'</svg>'+ST[s].l+'</span>'}).join("")+'</div>'}
/* ---------- shared pieces ---------- */
function offlineDevices(){var n=0;P.forEach(function(p){(p.units||[]).forEach(function(u){if(u.st==="offline")n++})});return n}
function kpiData(){var c=counts(),at={critical:0,warning:0,watch:0,recovering:0},att=0,inr=P.filter(function(p){return p.water==="normal"}).length,tot=0,on=0;
 P.forEach(function(p){var a=attnLevel(p);if(a){att++;at[a]++}});
 P.forEach(function(p){(p.units||[]).forEach(function(u){tot++;if(u.st!=="offline")on++})});var iw=0,id=0;P.forEach(function(p){(p.incs||[]).forEach(function(i){if(i.kind==="water")iw++;else id++})});
 return {c:c,at:at,att:att,inr:inr,tot:tot,on:on,iw:iw,id:id,inc:iw+id}}
/* subtle corner patterns for the four KPI cards (decorative, behind the text) */
var KPAT=(function(){function w(b){return '<svg class="kpat" viewBox="0 0 208 208" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">'+b+'</svg>'}
 /* v42: 208-unit box = 3x the v41 area at the same units-to-px scale, so stroke stays ~1.5px and density per area is unchanged */
 var rip="",c="",d="",a="",i,x,y;
 for(i=1;i<=9;i++)rip+='<circle cx="208" cy="208" r="'+(i*20)+'"/>';
 for(i=0;i<8;i++){y=196-i*18;c+='<path d="M'+(i%2?-26:0)+' '+y+' q26 -16 52 0 t52 0 t52 0 t52 0 t52 0"/>'}
 for(x=0;x<9;x++)for(y=0;y<9;y++)d+='<circle cx="'+(48+x*20)+'" cy="'+(48+y*20)+'" r="2" fill="currentColor" stroke="none"/>';
 [20,40,60,80,100,120,140].forEach(function(r){var k=r*.7071;a+='<path d="M'+(208-k).toFixed(1)+' '+(208-k).toFixed(1)+' A'+r+' '+r+' 0 0 1 '+(208+k).toFixed(1)+' '+(208-k).toFixed(1)+'"/>'});
 a+='<circle cx="208" cy="208" r="3.5" fill="currentColor" stroke="none"/>';
 return {k1:w(rip),k2:w(c),k3:w(d),k4:w(a),k5:w(rip),k6:w(a)}})();
function kpis(clickable,more){var k=kpiData(),n=P.length,dn=Object.keys(D.DISTRICTS).length,pct=function(x){return Math.round(100*x/n)+"% of ponds"};
 function card(cls,icn,l,v,sub,st,tip){var inner=KPAT[cls]+'<span class="kic">'+ic(icn,"s24")+'</span><span class="kl">'+l+'</span><span class="kn">'+v+'</span><span class="ks">'+sub+'</span>',t=tip?' title="'+tip+'"':"";
  return st&&clickable?'<button class="kpi '+cls+(F.state===st&&st!=="all"?" on":"")+'" data-kpi="'+st+'" aria-pressed="'+(F.state===st&&st!=="all")+'"'+t+'>'+inner+'</button>':'<div class="kpi '+cls+'"'+t+'>'+inner+'</div>'}
 var off=offlineDevices();
 var tot=card("k1","wave2","Total ponds",n,"Across "+dn+" districts","all","Every pond in the network."),
  att=card("k3","alert","Need attention",pad2(k.att),"ponds: "+k.at.critical+" critical · "+k.at.warning+" warning · "+k.at.watch+" watch"+(k.at.recovering?" · "+k.at.recovering+" recovering":""),"attention","Ponds with an open water incident. Select to list them."),
  inc='<a class="kpi k6" href="#/alerts" title="Water and device incidents not yet resolved.">'+KPAT.k6+'<span class="kic">'+ic("bell","s24")+'</span><span class="kl">Open incidents</span><span class="kn">'+pad2(k.inc)+'</span><span class="ks">'+k.iw+' water · '+k.id+' device</span></a>',
  od=(clickable?'<button class="kpi k5" data-kdev="silent" title="Devices with no upload for over 30 minutes. Select to list those ponds.">':'<div class="kpi k5" title="Devices with no upload for over 30 minutes.">')+KPAT.k5+'<span class="kic">'+ic("cloudoff","s24")+'</span><span class="kl">Offline devices</span><span class="kn">'+pad2(off)+'</span><span class="ks">No upload for over 30 min</span>'+(clickable?'</button>':'</div>');
 return '<div class="kpis">'+tot+att+inc+od+'</div>'}
function head(title,lead,extra,tip){return '<div class="page-head"><div class="ttl'+(tip?' has-tip':'')+'"><h1>'+title+'</h1>'+(tip||"")+'</div>'+(extra||"")+'</div>'}
function banner(t){return '<div class="banner">'+ic("info","s20")+'<div>'+t+'</div></div>'}
function covBar(p){var f=Math.round(p.cov/5),cls=p.offline?"none":p.cov<90?"low":"",b="";for(var i=0;i<20;i++)b+='<i class="'+(i<f?"f":"")+'"></i>';
 return '<div class="cov" title="Share of expected readings received in the last 24 h "><b>'+p.cov+'%</b><div class="segbar '+cls+'" aria-hidden="true">'+b+'</div></div>'}
function devChip(p){var n=p.nodes[0],tot=p.nodes.length,on=p.nOn,cls=p.state==="device"?"s-device":p.offline?"s-offline":"",sub=p.state==="device"?(p.tamper?cap(TK[p.tamper.k].l):"Battery "+n.batt+"%"):p.offline?"No signal":"";
 return '<span class="devchip '+cls+'" title="'+on+' of '+tot+' nodes reporting">'+ic("radio","s14")+on+'/'+tot+'</span>'+(sub?'<div class="psub">'+sub+'</div>':"")}
/* ---------- views ---------- */
var F={state:"all",district:"all",species:"all",dev:"all",prot:"all",q:"",sort:"update",page:1,sel:null,param:"do",jump:false,more:false};
var PER=10;
/* ---------- alerts table (Overview) ---------- */
var AP={page:1},APER=10;
function paramLevels(p){var r=p.r,off=p.offline,tr=tempRange(p),o={};
 if(off){["do","ph","t","ec"].forEach(function(k){o[k]={miss:true}});return o}
 o.do=r.do<p.crit?{l:"crit",t:"Critical: below "+p.crit+" mg/L"}:r.do<p.warn?{l:"warn",t:"Below warn level "+p.warn+" mg/L"}:r.do-p.warn<.6?{l:"warn",t:"Close to warn level "+p.warn+" mg/L"}:{l:"ok",t:"Within range"};
 o.ph=phOK(r.ph)?{l:"ok",t:"Within range 6.5–8.5"}:{l:"warn",t:"Outside range 6.5–8.5"};
 o.t=(tr&&(r.t<tr[0]||r.t>tr[1]))?{l:"warn",t:"Outside species range "+tr[0]+"–"+tr[1]+" °C"}:{l:"ok",t:"Within range"};
 o.ec={l:"ok",t:"No alert level set for EC"};
 return o}
function pvCell(name,val,unit,lv){
 if(lv.miss)return '<span class="pv none" title="'+name+': no current reading"><span aria-hidden="true">—</span><span class="sr">'+name+': no current reading</span></span>';
 var txt=lv.l==="crit"?"critical":lv.l==="warn"?"outside range":"";
 var icn="";
 return '<span class="pv '+lv.l+'" title="'+name+' '+val+(unit?" "+unit:"")+': '+lv.t+'">'+icn+'<b>'+val+'</b>'+(unit?'<span class="pu">'+unit+'</span>':"")+(txt?'<span class="sr"> ('+name+' '+txt+': '+lv.t+')</span>':"")+'</span>'}
function adminNote(p){var m=D.MESSAGES.filter(function(x){return x.scope.indexOf("Pond "+p.id)===0})[0];return m?{when:m.when,text:m.text}:null}
/* quiet context line: the readings and duration behind the alert (no instruction in it) */
function alertCtx(p){
 var r=p.r,n=p.nodes[0],since=p.since?" for "+p.since+" min":"";
 if(p.offline)return "No data for "+fmtAge(n.seen)+" (2+ missed uploads). "+(p.tamper?"Last message: "+tamperLine(p)+". ":"")+"Technician for "+p.district+": "+D.TECH[p.district]+". Water alerts paused.";
 if(p.state==="device")return (p.tamper?tamperLine(p):"Hub battery "+n.batt+"%")+"; water readings in range.";
 var risk=p.risk.length?"; "+p.risk[0].en+(p.risk.length>1?" +"+(p.risk.length-1):"")+" at risk":"";
 if(r.do<p.crit)return "DO "+r.do+" mg/L, below critical "+p.crit+since+risk;
 if(r.do<p.warn)return "DO "+r.do+" mg/L, below warn "+p.warn+since+risk;
 if(!phOK(r.ph))return "pH "+r.ph+" outside 6.5–8.5"+since;
 return "DO "+r.do+" mg/L, close to warn "+p.warn+since}
/* Alert cell: one plain-text reason, no icon. Extra reasons are a quiet "+N more" (full text for screen readers, instructions in the drawer). */
function alertCell(p){var a=alertType(p),ex=alertExtras(p);
 return esc(a.s)+incTag(p)+(ex.length?'<span class="amore"> +'+ex.length+' more<span class="sr">: '+esc(ex.map(function(e){return e.l}).join(", "))+'</span></span>':"")}
/* What to do now: instruction first, then readings and duration (quiet), then any admin note (Bangla) as a secondary line */
function todoCell(p){var t=todoOf(alertType(p).x,p),a=adminNote(p);
 return '<span class="todo-t">'+esc(t)+'</span><span class="todo-c">'+esc(alertCtx(p))+'</span>'+(a?'<span class="todo-a">Admin note, '+esc(a.when)+'<span lang="bn">'+esc(a.text)+'</span></span>':"")}
/* ---------- row actions: one 3-dot button per row opens a shared, fixed-position menu (never clipped by the table wrapper) ---------- */
var AM={btn:null,el:null};
function kebab(p,ack,inc){return '<button type="button" class="kebab" data-amenu="'+p.id+'"'+(inc?' data-minc="'+inc+'"':'')+(ack?' data-amack="1"':'')+' aria-haspopup="menu" aria-expanded="false" aria-controls="amenu" aria-label="Actions for '+p.id+'">'+ic("more","dots")+'</button>'}
/* the menu sits in a labelled region (hidden while closed) so it is never content outside a landmark */
function amEl(){if(!AM.el){var h=document.createElement("div");h.className="amhost";h.setAttribute("role","region");h.setAttribute("aria-label","Row actions");h.hidden=true;var m=document.createElement("div");m.id="amenu";m.className="amenu";m.setAttribute("role","menu");m.hidden=true;h.appendChild(m);document.body.appendChild(h);AM.el=m}return AM.el}
function amItems(){return AM.el?$$('[role="menuitem"]',AM.el):[]}
function placeAM(){var b=AM.btn,m=AM.el,r=b.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight,bn=$("#bottomnav"),res=8;
 if(bn&&getComputedStyle(bn).display!=="none")res+=bn.getBoundingClientRect().height;
 var w=m.offsetWidth,h=m.offsetHeight,left=r.right-w,top=r.bottom+4;
 if(left+w>vw-8)left=vw-8-w;if(left<8)left=8;
 if(top+h>vh-res){top=r.top-h-4;if(top<8)top=Math.max(8,vh-res-h)}
 m.style.left=Math.round(left)+"px";m.style.top=Math.round(top)+"px"}
function openAM(btn,last){if(AM.btn)closeAM();var id=btn.dataset.amenu,m=amEl();AM.btn=btn;AM.t=Date.now();btn.setAttribute("aria-expanded","true");m.dataset.pond=id;m.dataset.inc=btn.dataset.minc||"";m.setAttribute("aria-label","Actions for "+id);
 m.innerHTML='<button type="button" role="menuitem" class="amitem" tabindex="-1" data-amact="msg">'+ic("msg","s16")+'Message owner</button><button type="button" role="menuitem" class="amitem" tabindex="-1" data-amact="open">'+ic("eye","s16")+'View details</button>'+(btn.dataset.amack?'<button type="button" role="menuitem" class="amitem" tabindex="-1" data-amact="ack">'+ic("check","s16")+'Mark reviewed</button>':"");
 m.parentNode.hidden=false;m.hidden=false;placeAM();var it=amItems();it[last?it.length-1:0].focus({preventScroll:true})}
function closeAM(ret){var b=AM.btn;if(!b)return;AM.btn=null;AM.el.hidden=true;AM.el.parentNode.hidden=true;b.setAttribute("aria-expanded","false");if(ret&&b.isConnected)b.focus({preventScroll:true})}
function recIssue(r){var i=r.i,p=r.p;
 if(i.kind==="water"){var k=i.key,base;
  if(k==="do"){var l=recLevel(i);base=l==="critical"?"Oxygen critically low":l==="warning"?"Low oxygen":"Oxygen close to warn level"}
  else base={"ph:low":"pH below range","ph:high":"pH above range","t:high":"Temperature above range","t:low":"Temperature below range"}[k]||"Water reading out of range";
  if(i.scope==="device"){var dv=(p.nodes||[]).filter(function(n){return n.id===i.u})[0];return base+" on "+(dv?dv.name+" · "+window.FinSightSetup.sideLabel(dv.side)+" side":i.u)+" (pond average is better)"}
  return base}
 if(i.dev==="offline")return (i.role==="hub"?"Monitoring device silent":"Extra sensor silent")+(i.active?", last data "+fmtAge(Math.max(0,Core.now()-(i.start-30)))+" ago":"");
 if(i.dev==="battery")return "Hub battery low"+(i.pct!=null?" ("+i.pct+"%)":"");
 if(i.dev==="gps")return "Hub location changed";
 if(i.dev==="tamper")return "Tamper: "+(TK[i.k]?TK[i.k].l:"hub disturbed");
 if(i.dev==="sensorcheck")return "Check extra sensor "+i.u;
 return "Device issue"}
function recChip(i){return i.recovering?'<span class="chip s-recovering">'+ic("clock","s14")+'Recovering</span>':chip(recLevel(i))}
function recResp(r){var i=r.i,p=r.p,rev=Core.incRevOf(i),far=Core.incAckOf(i),w=i.kind==="water"||i.dev==="tamper"||i.dev==="gps";
 if(i.recovering)return "Recovering: confirming readings";
 var a=rev?"Reviewed by admin":(recLevel(i)==="watch"?"No action yet":i.dev==="offline"?"Check power and signal; technician: "+D.TECH[p.district]:(i.dev==="battery"||i.dev==="sensorcheck")?"Technician: "+D.TECH[p.district]:"Needs review");
 return a+(w?(far?" · farmer has seen it":pendingDelivery(i)?" · pending delivery to the farmer's phone":" · farmer has not seen it yet"):"")}
function alertRow(r){var p=r.p,i=r.i;
 return '<tr data-arow="'+p.id+'" data-ainc="'+i.id+'" tabindex="0"><td><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+esc(p.farmer)+' · '+esc(p.upazila+", "+p.district)+'</div></td>'+
 '<td class="c-al">'+esc(recIssue(r))+'<div class="psub">'+i.id+'</div><div class="su-al">'+AdminSetup.devLine(p,i,fuWhen(i.start))+'</div></td><td>'+recChip(i)+'</td><td>'+esc(recResp(r))+'</td>'+
 '<td class="c-ak">'+kebab(p,Core.incNeedsReview(i)&&!i.recovering,i.id)+'</td></tr>'}
function alertCard(r){var p=r.p,i=r.i;
 return '<div class="acard" data-pond="'+p.id+'"><div class="ah"><div><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+esc(p.farmer)+' · '+p.upazila+', '+p.district+'</div></div>'+kebab(p,Core.incNeedsReview(i)&&!i.recovering,i.id)+'</div>'+
 '<div class="af2"><div><span class="fl">Issue</span><span class="fv">'+esc(recIssue(r))+'</span></div><div><span class="fl">Device</span><span class="fv">'+AdminSetup.devLine(p,i,fuWhen(i.start))+'</span></div><div><span class="fl">Severity</span><span class="fv">'+recChip(i)+'</span></div><div><span class="fl">Response</span><span class="fv">'+esc(recResp(r))+'</span></div></div></div>'}
function alertsTable(list,title){var al=list||activeAlerts(),pages=Math.max(1,Math.ceil(al.length/APER));AP.page=Math.min(Math.max(1,AP.page),pages);
 var from=(AP.page-1)*APER,vis=al.slice(from,from+APER),n=al.length;
 var empty='<tr><td colspan="5" class="emptyrow">No alerts need action right now.</td></tr>';
 var pager=n>APER?'<div class="pager"><span>Showing '+(from+1)+'–'+Math.min(from+APER,n)+' of '+n+' alerts</span><span class="sp"></span><button class="pbtn" data-apage="'+(AP.page-1)+'" data-fk="ap-prev"'+(AP.page<=1?" disabled":"")+'>Previous</button><span>Page '+AP.page+' of '+pages+'</span><button class="pbtn" data-apage="'+(AP.page+1)+'" data-fk="ap-next"'+(AP.page>=pages?" disabled":"")+'>Next</button></div>':"";
 return '<section class="alerts-sec" aria-labelledby="atTitle"><div class="tcard atbl"><div class="tc-h"><h2 id="atTitle">'+(title||"Open alerts")+'</h2><span class="muted">'+n+(n===1?" alert":" alerts")+'</span></div>'+
  '<div class="tw resp" data-keep="atw" tabindex="0" role="region" aria-label="Open alerts, scrollable table"><table role="grid" aria-label="Alerts, one row per incident. Select a row to open pond details."><thead><tr><th>Pond</th><th>Issue</th><th>Severity</th><th>Response</th><th><span class="sr">Actions</span></th></tr></thead><tbody>'+(n?vis.map(alertRow).join(""):empty)+'</tbody></table></div>'+
  '<div class="cardlist">'+(n?vis.map(alertCard).join(""):'<p class="muted" style="margin:var(--sp-2);text-align:center">No alerts need action right now.</p>')+'</div>'+pager+'</div></section>'}
function pilotCard(){var g=P.filter(function(p){return p.guard}),ar=g.filter(function(p){return p.guard.ar}),armed=ngArmed(),run=ar.filter(function(p){return p.state==="critical"}).length;
 return '<div class="card"><h2>Night guard &amp; auto aerator (pilot)</h2><div class="stat"><div><div class="muted small">Ponds with a night guard</div><div class="v">'+g.length+'</div></div><div><div class="muted small">Armed now</div><div class="v">'+(armed?g.length:0)+'</div></div><div><div class="muted small">With auto aerator</div><div class="v">'+ar.length+'</div></div><div><div class="muted small">Aerator running now</div><div class="v">'+run+'</div></div></div><p class="small muted" style="margin:var(--sp-3) 0">Only for ponds with a poisoning history. The guard arms after dark (about 18:00 to 06:00).</p><div class="acts"><button class="btn sm" data-prot="ng">Show night-guard ponds</button><button class="btn sm" data-prot="ar">Show auto-aerator ponds</button></div></div>'}
/* Pond status: one segmented bar (share of ponds per status) plus a list. Each row is a button that opens the Ponds table filtered to that status. */
function statusCard(c){var n=P.length,bar=ORDER.filter(function(s){return c[s]>0}).map(function(s){return '<i class="sg sk-'+s+'" style="flex-grow:'+c[s]+'"></i>'}).join("");
 return '<div class="sub-status"><div class="sbar" aria-hidden="true">'+bar+'</div><p class="small muted sbar-n">'+n+' ponds, by status</p><ul class="slist">'+ORDER.map(function(s){
  return '<li><button type="button" class="sk-'+s+'" data-go="ponds" data-state="'+s+'"><svg class="sw" viewBox="-9 -9 18 18" aria-hidden="true" focusable="false">'+shapeFor(s,5)+'</svg><span class="sn">'+ST[s].l+'</span> <b class="sc">'+c[s]+'</b> <span class="sr">ponds, </span> <span class="sp">'+Math.round(100*c[s]/n)+'%<span class="sr"> of ponds</span></span></button></li>'}).join("")+
  '</ul><p class="small muted" style="margin:var(--sp-3) 0 0">Water and device status are separate: a device issue does not mean the water is bad.</p></div>'}
/* Monitoring coverage, ranked by importance: silent hubs and ponds with gaps in their data first, then other device warnings, then overall coverage */
function coverageCard(cov,low){var f=function(k){return P.filter(function(p){return fresh(p.nodes[0].seen)===k}).length},
 it=[["t1","alert","Check first","Silent hubs (over 30 min)",f("silent")],["t1","alert","Check first","Ponds below 90% valid data",low],
  ["t2","eye","Then check","Tamper or GPS alerts",P.filter(function(p){return p.tamper}).length],["t2","eye","Then check","Stale hubs (21–30 min)",f("stale")],["t2","eye","Then check","Low batteries",P.filter(function(p){return p.nodes.some(function(n){return n.batt<20})}).length],
  ["t3","check","Overall","Valid data, last 24 h (average)",cov+"%"],["t3","check","Overall","Hubs online",P.filter(function(p){return !p.offline}).length+" / "+P.length]];
 return '<div class="card"><h2>Monitoring coverage</h2><ul class="covg">'+it.map(function(x){return '<li class="cv '+x[0]+'"><span class="cue">'+ic(x[1],"s14")+x[2]+'</span><span class="cl">'+x[3]+'</span><span class="cn">'+x[4]+'</span></li>'}).join("")+'</ul></div>'}
function viewOverview(){var k=kpiData(),c=k.c,cov=Math.round(P.reduce(function(a,p){return a+p.cov},0)/P.length),low=P.filter(function(p){return p.cov<90}).length;
 return head("Overview")+
 '<div class="kpi-row">'+kpis(true,true)+'</div>'+alertsTable()+
 '<div class="split"><div class="card pm"><h2>Pond status</h2><div class="pm-map">'+bdMap(null,true)+'</div>'+statusCard(c)+'</div><div class="stack">'+
 coverageCard(cov,low)+
 pilotCard()+
 '</div></div>'}
function filteredRows(){
 var rows=P.filter(function(p){var st=F.state==="all"||(F.state==="attention"?attnLevel(p)!==null:F.state==="normal"?p.water==="normal"&&!p.offline:p.state===F.state);
  var sp=F.species==="all"||p.stock.some(function(x){return x.sp===F.species&&x.role==="main"});
  var dv=F.dev==='all'||(F.dev==='tamper'?!!p.tamper:F.dev==='lowbat'?p.nodes.some(function(n){return n.batt<20}):fresh(p.nodes[0].seen)===F.dev),pr=F.prot==='all'||(F.prot==='ng'?!!p.guard:!!(p.guard&&p.guard.ar));
  return st&&sp&&dv&&pr&&(F.district==="all"||p.district===F.district)&&(!F.q||(p.id+" "+p.farmer+" "+p.upazila+" "+p.district+" "+p.mixName).toLowerCase().indexOf(F.q.toLowerCase())>=0)});
 var k=F.sort;rows.sort(function(a,b){
  if(k==="id")return a.idx-b.idx;
  if(k==="do"){var oa=a.offline,ob=b.offline;return oa!==ob?(oa?1:-1):a.r.do-b.r.do}
  if(k==="update")return a.nodes[0].seen-b.nodes[0].seen||a.idx-b.idx;
  if(k==="area")return b.acres-a.acres;
  return ORDER.indexOf(a.state)-ORDER.indexOf(b.state)||b.since-a.since||a.idx-b.idx});
 return rows}
function stView(p){var s=p.state;return s==="normal"?{c:"ok",l:"In range"}:(s==="watch"||s==="warning")?{c:"attn",l:"Needs attention"}:s==="critical"?{c:"crit",l:"Critical"}:s==="device"?{c:"maint",l:p.tamper?"Tamper alert":"Maintenance"}:{c:"unk",l:"Unknown"}}
function spill(p){var v=stView(p);return '<span class="spill sp-'+v.c+'">'+v.l+'</span>'}
function tpill(p){var t=p.trend;if(!t)return '<span class="tpill t-none" title="Not enough readings">—</span>';var m={up:["tup","Rising","t-up"],flat:["tflat","Steady","t-flat"],down:["tdown","Falling","t-down"]}[t];
 return '<span class="tpill '+m[2]+'" title="Dissolved oxygen over the last 3 hours">'+ic(m[0],"s16")+m[1]+'<span class="sr"> (dissolved oxygen, last 3 hours)</span></span>'}
function wq(p){var v=p.inr,N=32,f=v==null?0:Math.round(v/100*N),cls=v==null?"off":v>=80?"ok":v>=50?"warn":"bad",b="";for(var i=0;i<N;i++)b+='<i class="'+(i<f?"f":"")+'"></i>';
 return '<div class="wq '+cls+'" title="'+(v==null?"No current readings":v+"% of readings in the last 24 h were inside the range for this pond")+'"><b>'+(v==null?"—":v+"%")+'</b><span class="sr">'+(v==null?" no current readings":" of readings inside the range, last 24 hours")+'</span><div class="tk" aria-hidden="true">'+b+'</div></div>'}
function nodePill(p){var tot=p.nodes.length,on=p.nOn;return '<span class="dpill'+(on<tot?" low":"")+'" title="'+on+' of '+tot+' nodes reporting ('+(p.state==="device"?(p.tamper?TK[p.tamper.k].l:"battery "+p.nodes[0].batt+"%"):"ok")+')">'+ic("radio","s16")+'<span aria-hidden="true">'+(on<tot?on+"/"+tot:tot)+'</span><span class="sr">'+on+' of '+tot+' nodes reporting</span></span>'}
function viewPonds(){
 var rows=filteredRows();
 var pages=Math.max(1,Math.ceil(rows.length/PER));
 if(F.jump){var ix=rows.map(function(p){return p.id}).indexOf(F.sel);if(ix>=0)F.page=Math.floor(ix/PER)+1;F.jump=false}
 F.page=Math.min(Math.max(1,F.page),pages);
 var from=(F.page-1)*PER,vis=rows.slice(from,from+PER);
 var opt=function(v,l,cur){return '<option value="'+v+'"'+(cur===v?" selected":"")+'>'+l+'</option>'};
 var spUsed={};P.forEach(function(p){p.stock.forEach(function(x){if(x.role==="main")spUsed[x.sp]=1})});
 var tb='<div class="toolbar">'+
  '<select id="fst" aria-label="Status">'+opt("all","Status",F.state)+opt("attention","Needs attention",F.state)+opt("critical","Critical",F.state)+opt("warning","Warning",F.state)+opt("watch","Watch",F.state)+opt("normal","In range",F.state)+opt("device","Device issue / tamper",F.state)+opt("offline","Unknown (offline)",F.state)+'</select>'+
  '<select id="fsp" aria-label="Species">'+opt("all","Species",F.species)+Object.keys(spUsed).map(function(k){return opt(k,S[k].en,F.species)}).join("")+'</select>'+
  '<select id="fd" aria-label="Area (district)">'+opt("all","Area",F.district)+Object.keys(D.DISTRICTS).map(function(d){return opt(d,d,F.district)}).join("")+'</select>'+
  '<select id="fsort" aria-label="Sort by">'+opt("update","Sort by: Last Update",F.sort)+opt("state","Sort by: Status",F.sort)+opt("id","Sort by: Pond ID",F.sort)+opt("do","Sort by: Lowest DO",F.sort)+opt("area","Sort by: Size",F.sort)+'</select>'+'<select id="fdv" aria-label="Device freshness">'+opt("all","Devices",F.dev)+opt("fresh","Fresh",F.dev)+opt("stale","Stale",F.dev)+opt("silent","Silent",F.dev)+opt("tamper","Tamper or GPS alert",F.dev)+opt("lowbat","Low battery",F.dev)+'</select>'+
  '<select id="fpr" aria-label="Night guard and auto aerator">'+opt("all","Protection",F.prot)+opt("ng","Night guard",F.prot)+opt("ar","Auto aerator",F.prot)+'</select>'+'</div>';
 var body;
 {
  var trs=vis.map(function(p,i){var sel=p.id===F.sel,fr=fresh(p.nodes[0].seen);
   return '<tr data-pond="'+p.id+'" class="'+(sel?"sel":"")+'"'+(sel?' aria-current="true"':"")+'><td class="c-n">'+pad2(from+i+1)+'</td>'+
   '<td><div class="pcell"><div><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+esc(speciesLine(p))+'</div></div></div></td>'+
   '<td class="c-a"><div>'+ha(p)+' ha</div><div class="psub">'+p.district+'</div></td><td>'+spill(p)+'</td><td>'+wq(p)+'</td><td>'+tpill(p)+'</td><td>'+nodePill(p)+'</td>'+
   '<td class="c-u'+(fr!=="fresh"?" "+fr:"")+'">'+ago(p)+(fr!=="fresh"?'<div class="psub">'+(fr==="stale"?"Stale: one upload missed":"Silent: alert sent")+'</div>':"")+'</td><td class="c-k"><button class="rowbtn" data-pond="'+p.id+'" aria-label="Open details for '+p.id+'">'+ic("more")+'</button></td></tr>'}).join("");
  var cards=vis.map(function(p){return '<button class="pcard'+(p.id===F.sel?" sel":"")+'" data-pond="'+p.id+'"><div><b>'+p.id+'</b><div class="psub">'+esc(speciesLine(p))+' · '+ha(p)+' ha · '+p.district+'</div></div>'+spill(p)+'<div class="meta"><span>In range '+(p.inr==null?"—":p.inr+"%")+'</span>'+tpill(p)+nodePill(p)+'<span>'+ago(p)+(fresh(p.nodes[0].seen)!=="fresh"?" ("+fresh(p.nodes[0].seen)+")":"")+'</span></div></button>'}).join("");
  var pager='<div class="pager"><span>'+(rows.length?"Showing "+(from+1)+"–"+Math.min(from+PER,rows.length)+" of "+rows.length:"No ponds match")+' · <button class="linkbtn" data-clock>'+(minutes<8*60?"show afternoon":"show dawn (05:10)")+'</button></span><span class="sp"></span><button class="pbtn" data-page="'+(F.page-1)+'"'+(F.page<=1?" disabled":"")+'>Previous</button><span>Page '+F.page+' of '+pages+'</span><button class="pbtn" data-page="'+(F.page+1)+'"'+(F.page>=pages?" disabled":"")+'>Next</button></div>';
  var tip='<button type="button" class="tip" aria-label="About the readings in range column" aria-describedby="tipRange">'+ic("info","s16")+'<span class="tipbox" role="tooltip" id="tipRange">Share of this pond\'s readings in the last 24 h that were inside the range for its stocked species: oxygen above the warn level, pH 6.5–8.5, temperature in the species range. Missing readings are not counted. This is not a health score.</span></button>';
  body='<div class="tcard"><div class="tw resp" data-keep="tw" tabindex="0" role="region" aria-label="Ponds, scrollable table"><table><colgroup><col class="w-n"><col class="w-p"><col class="w-a"><col class="w-s"><col class="w-q"><col class="w-t"><col class="w-d"><col class="w-u"><col class="w-k"></colgroup><thead><tr><th class="c-n">#</th><th>Pond</th><th>Area</th><th>Status</th><th>Readings within range · 24h'+tip+'</th><th title="Direction of dissolved oxygen over the last 3 hours">Trend</th><th>Devices</th><th>Last Update</th><th><span class="sr">Actions</span></th></tr></thead><tbody>'+
   (trs||'<tr><td colspan="9" class="emptyrow">No ponds match these filters.</td></tr>')+'</tbody></table></div><div class="cardlist">'+cards+'</div>'+pager+'</div>'}
 return head("Ponds")+'<div class="kpi-row">'+kpis(true)+'</div>'+
  tb+body}
function selH(id,label,cur,items){return '<select id="'+id+'" aria-label="'+label+'">'+items.map(function(x){return '<option value="'+x[0]+'"'+(cur===x[0]?" selected":"")+'>'+esc(x[1])+'</option>'}).join("")+'</select>'}
function distOpts(first){return [["all",first||"All districts"]].concat(Object.keys(D.DISTRICTS).map(function(d){return [d,d]}))}
function spOpts(first){var u={};P.forEach(function(p){p.stock.forEach(function(x){if(x.role==="main")u[x.sp]=1})});return [["all",first||"All species"]].concat(Object.keys(u).map(function(k){return [k,S[k].en]}))}
function hasMain(p,k){return p.stock.some(function(x){return x.sp===k&&x.role==="main"})}
function histW(){var W=window.innerWidth;if(W<=767)return Math.max(260,W-24-32-2);var rail=$("#app").classList.contains("rail-open")?240:88,g=W>=1280?32:24;return Math.max(300,Math.min(1100,W-rail-2*g-2*24-2))}
/* ---------- History page (blueprint 7.1) ---------- */
var HF={pond:"all",district:"all",species:"all",param:"do",state:"all"},HP={page:1},HPER=12;
function hFiltered(){return P.filter(function(p){return (HF.pond==="all"||p.id===HF.pond)&&(HF.district==="all"||p.district===HF.district)&&(HF.species==="all"||hasMain(p,HF.species))&&(HF.state==="all"||p.state===HF.state)})}
function outCount(p,key,pts){if(key==="do")return pts.filter(function(q){return q.n&&q.min<p.warn}).length;if(key==="ph")return pts.filter(function(q){return q.n&&(q.min<6.5||q.max>8.5)}).length;return null}
function pgr(attr,st,n,per,what){var pages=Math.max(1,Math.ceil(n/per));st.page=Math.min(Math.max(1,st.page),pages);var from=st.page-1>=0?(st.page-1)*per:0,to=Math.min(from+per,n);
 return {from:from,to:to,html:n>per?'<div class="pager"><span>Showing '+(from+1)+'–'+to+' of '+n+' '+what+'</span><span class="sp"></span><button class="pbtn" data-'+attr+'="'+(st.page-1)+'" data-fk="'+attr+'-prev"'+(st.page<=1?" disabled":"")+'>Previous</button><span>Page '+st.page+' of '+pages+'</span><button class="pbtn" data-'+attr+'="'+(st.page+1)+'" data-fk="'+attr+'-next"'+(st.page>=pages?" disabled":"")+'>Next</button></div>':""}}
function viewHistory(){var ps=hFiltered(),ri=rinfo(RS.hr),key=HF.param,par=PAR[key],body;
 var pondOpts=[["all","All ponds"]].concat(P.map(function(p){return [p.id,p.id+" · "+p.farmer+" ("+p.district+")"]}));
 var ctl='<div class="card"><h2>Filters</h2><div class="toolbar hfilters">'+selH("hp","Pond",HF.pond,pondOpts)+selH("hd","District",HF.district,distOpts())+selH("hs","Species",HF.species,spOpts())+
  selH("hpar","Parameter",HF.param,[["do","DO (mg/L)"],["t","Temperature (°C)"],["ph","pH"],["ec","EC (µS/cm)"]])+
  selH("hst","Current status",HF.state,[["all","All statuses"],["normal","Within range"],["watch","Watch"],["warning","Warning"],["critical","Critical"],["device","Device issue / tamper"],["offline","Offline / silent"]])+'</div>'+
  rangeCtl("hr",RS.hr)+
  '<p class="small muted" style="margin:var(--sp-3) 0 0">Each hub uploads a reading every 15 min and sends at once if an alarm level is crossed. If the network is down it keeps 7 days of readings. The farmer app charts these same readings. All history is kept in the cloud: full readings for 1 year, daily summaries after that. Long ranges show daily averages with a min–max band, so one bad dawn is not hidden. The status filter uses each pond\'s current status.</p></div>';
 if(!ps.length)body='<div class="card" style="margin-top:var(--sp-4)"><p class="muted" style="margin:0">No ponds match these filters.</p></div>';
 else{var lists=ps.map(function(p){return buildPts(p,key,ri)}),pts=mergePts(lists),one=ps.length===1,
   o={key:key,par:par,w:histW(),h:230,warn:one&&key==="do"?ps[0].warn:null,bk:ri.bk,ri:ri,band:true};
  var ttl=one?ps[0].id+" · "+speciesLine(ps[0]):ps.length+" ponds (average of the ponds; band = lowest to highest reading)";
  o.alt=par.full+" history, "+ttl+", "+ri.label+". A text summary and a data table follow the chart.";
  var rows=ps.map(function(p,i){var L=lists[i],q=L.filter(function(x){return x.n}),s=0,c=0,mn=1e9,mx=-1e9;q.forEach(function(x){s+=x.avg*x.n;c+=x.n;if(x.min<mn)mn=x.min;if(x.max>mx)mx=x.max});return {p:p,n:c,avg:c?s/c:null,mn:mn,mx:mx,out:outCount(p,key,L)}});
  rows.sort(function(a,b){return key==="do"?(a.n?a.mn:99)-(b.n?b.mn:99):a.p.idx-b.p.idx});
  var pg=pgr("hpage",HP,rows.length,HPER,"ponds"),oh=key==="do"?"Periods below warn level":key==="ph"?"Periods outside 6.5–8.5":null;
  body='<div class="card chart-card" style="margin-top:var(--sp-4)"><h2>'+esc(par.full)+(par.u?' ('+par.u+')':'')+'</h2><div class="muted small" style="margin:0 0 var(--sp-2)">'+esc(ttl)+'</div>'+chartH(pts,o)+'<p class="chsum">'+esc(sumTxt(pts,o))+'</p>'+tblBtn("hr")+(TBL.hr?tblHtml(pts,o,"hr"):"")+'<div class="chnote">Hatched = no data.</div></div>'+
   '<div class="tcard" style="margin-top:var(--sp-4)"><div class="tc-h"><h2>Ponds in this view</h2><span class="muted">'+rows.length+(key==="do"?" · lowest reading first":"")+'</span></div><div class="tw simple" data-keep="hw" tabindex="0" role="region" aria-label="Ponds in the history view, scrollable table"><table><thead><tr><th>Pond</th><th>District</th><th>Status</th><th class="num">Lowest</th><th class="num">Average</th><th class="num">Highest</th>'+(oh?'<th class="num">'+oh+'</th>':"")+'</tr></thead><tbody>'+
   rows.slice(pg.from,pg.to).map(function(r){var p=r.p;return '<tr><td><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+esc(speciesLine(p))+'</div></td><td>'+p.district+'</td><td>'+chip(p.state)+'</td>'+
    (r.n?'<td class="num">'+fv(key,r.mn)+'</td><td class="num">'+fv(key,r.avg)+'</td><td class="num">'+fv(key,r.mx)+'</td>'+(oh?'<td class="num">'+r.out+' of '+lists[0].length+' '+pUnit(ri.bk)+'</td>':""):'<td class="num muted" colspan="'+(oh?4:3)+'">No data</td>')+'</tr>'}).join("")+'</tbody></table></div>'+pg.html+'</div>'}
 return head("History")+ctl+body}
/* ---------- Alerts (level, type, comment, actions) ---------- */
var AF={type:"all",level:"all",district:"all",species:"all"};
var ATYPES=[["all","All types"],["water","Water (oxygen, pH)"],["tamper","Tamper"],["gps","GPS moved"],["silent","Device silent"],["sensor","Sensor check"],["battery","Hub battery"],["guard","Night guard (history)"],["aerator","Auto aerator (history)"]];
var HTYPE={water:{l:"Water",i:"bubbles"},device:{l:"Hub battery",i:"battlow"},tamper:{l:"Tamper",i:"shield"},silent:{l:"Hub silent",i:"cloudoff"},guard:{l:"Night guard",i:"moon"},aerator:{l:"Auto aerator",i:"fan"}};
function afActive(){return activeAlerts().filter(function(r){var p=r.p;return (AF.type==="all"||recType(r.i)===AF.type)&&(AF.level==="all"||recLevel(r.i)===AF.level)&&(AF.district==="all"||p.district===AF.district)&&(AF.species==="all"||hasMain(p,AF.species))})}
function pById(id){return P.filter(function(x){return x.id===id})[0]}
function histWhen(h){return h.d===0?"Today "+h.t:h.d===-1?"Yesterday "+h.t:(h.d<-365?fmtDY(h.d):fmtD(h.d))+" "+h.t}
function afHist(ri){return D.HISTORY.filter(function(h){var p=pById(h.pond),t=h.d*1440+(+h.t.slice(0,2))*60+(+h.t.slice(3)),k=h.type==="device"?"battery":h.type;
 return t>=ri.a&&t<=ri.b&&(AF.type==="all"||k===AF.type)&&(AF.level==="all"||h.lvl===AF.level)&&(!p||(AF.district==="all"||p.district===AF.district)&&(AF.species==="all"||hasMain(p,AF.species)))})}
function viewAlerts(){var al=afActive(),total=activeAlerts().length,ri=rinfo(RS.ah),hist=afHist(ri);
 var tb='<div class="toolbar">'+selH("aft","Alert type",AF.type,ATYPES)+selH("afl","Alert level",AF.level,[["all","All levels"],["critical","Critical"],["warning","Warning"],["watch","Watch"],["device","Device issue / tamper"],["offline","Offline / silent"]])+selH("afd","District",AF.district,distOpts())+selH("afs","Species",AF.species,spOpts())+'</div>';
 return head("Alerts",null,null,tipT("tipAlerts","About alerts","An incident opens at the first reading outside a pond’s limits and closes after four normal readings in a row. Water and device problems are listed separately, so a device incident never means the water is bad."))+
 tb+alertsTable(al,'Active ('+al.length+(al.length!==total?' of '+total:'')+')')+
 '<h2 style="margin-top:var(--sp-8)">History ('+hist.length+')</h2>'+rangeCtl("ah",RS.ah)+'<div class="tw simple" data-keep="ahw" tabindex="0" role="region" aria-label="Alert history, scrollable table"><table><thead><tr><th>When</th><th>Pond</th><th>Level</th><th>Type</th><th>What</th><th>Outcome</th></tr></thead><tbody>'+
  (hist.length?hist.map(function(h){var t=HTYPE[h.type];return '<tr><td>'+histWhen(h)+'</td><td>'+h.pond+'</td><td>'+chip(h.lvl)+'</td><td><span class="atype">'+ic(t.i,"s14")+t.l+'</span></td><td>'+h.what+'</td><td>'+h.res+'</td></tr>'}).join(""):'<tr><td colspan="6" class="emptyrow">No alerts in this period for these filters.</td></tr>')+'</tbody></table></div>'}
/* ---------- Devices: freshness, sampling, tamper ---------- */
var DF={fresh:"all",district:"all",page:1},DPER=12;
function nodeRows(){var rows=[];P.forEach(function(p){p.nodes.forEach(function(n){var seen=nodeSeen(p,n);rows.push({p:p,n:n,seen:seen,fr:fresh(seen),low:n.batt<20})})});return rows}
function dfMatch(r,k){return k==="all"||(k==="tamper"?!!r.p.tamper&&r.n.role==="hub":k==="lowbat"?r.low:r.fr===k)}
function viewDevices(){var due=P.map(function(p){return {p:p,clean:(p.idx*3)%9-1,cal:(p.idx*5)%25}}).filter(function(x){return x.clean<=2||x.p.state==="device"||x.p.offline}).slice(0,14);
 var all=nodeRows(),cnt=function(k){return all.filter(function(r){return dfMatch(r,k)}).length},nodes=all.filter(function(r){return dfMatch(r,DF.fresh)&&(DF.district==="all"||r.p.district===DF.district)});
 var sev=function(r){return (r.p.tamper&&r.n.role==="hub"?0:r.fr==="silent"?1:r.fr==="stale"?2:r.low?3:4)};
 nodes.sort(function(a,b){return sev(a)-sev(b)||b.seen-a.seen||a.p.idx-b.p.idx});
 var pg=pgr("dpage",DF,nodes.length,DPER,"nodes");
 var pill=function(k,chipHtml,n){return '<button data-df="'+k+'" aria-pressed="'+(DF.fresh===k)+'">'+chipHtml+'<b>'+n+'</b><span class="sr"> nodes</span></button>'};
 var summary='<div class="dist" role="group" aria-label="Filter nodes by freshness">'+pill("fresh",fchip("fresh"),cnt("fresh"))+pill("stale",fchip("stale"),cnt("stale"))+pill("silent",fchip("silent"),cnt("silent"))+
  pill("tamper",'<span class="chip s-device">'+ic("shield","s14")+'Fault: moved or opened</span>',cnt("tamper"))+pill("lowbat",'<span class="chip s-device">'+ic("battlow","s14")+'Maintenance: low battery</span>',cnt("lowbat"))+'</div>';
 var trs=nodes.slice(pg.from,pg.to).map(function(r){var p=r.p,n=r.n,hub=n.role==="hub",note;
  if(hub&&p.tamper)note=esc(tamperLine(p));
  else if(r.fr==="silent")note=hub?"Technician: "+D.TECH[p.district]+". If still powered, the hub keeps up to 7 days of readings and resends them.":"Reaches the cloud through the hub, which is silent.";
  else if(r.fr==="stale")note="One upload missed. A second miss (about 30 min) raises the silent-hub alert.";
  else if(r.low)note="Battery below 20%: replacement on the next visit.";else note="";
  var smp=hub?(p.offline?"Last known: every 5 min":sampling(p).l+" · uploads every 15 min"):"Every 5 min, passed to the hub (ESP-NOW)";
  return '<tr data-pond="'+p.id+'"><td class="id">'+n.id+'<div class="psub">'+n.role+'</div></td><td><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+p.district+'</div></td><td class="lu"><span class="lu-in">'+fchip(r.fr)+'<span class="psub">'+fmtAge(r.seen)+' ago</span></span></td><td>'+smp+'</td><td><div class="bar-meter '+(r.low?"low":"")+'"><b style="width:'+n.batt+'%"></b></div> '+n.batt+'%</td><td class="nn">'+note+'</td></tr>'}).join("");
 return head("Devices &amp; field work")+
 '<div class="card" style="margin-bottom:var(--sp-4)"><h2>Device freshness</h2><p class="small muted" style="margin:0 0 var(--sp-3)">Each hub samples every 5 min (every 1 min while oxygen is falling), uploads every 15 min and sends at once if an alarm level is crossed. <b>Fresh</b>: seen within 20 min. <b>Stale</b>: 21–30 min, one upload missed. <b>Silent</b>: over 30 min, two uploads missed: the owner and technician are alerted, shown in grey. Tamper alerts (moved, opened, removed, power cut) go out by SMS and voice call before the hub goes quiet.</p>'+summary+'</div>'+
 '<div class="toolbar">'+selH("dfd","District",DF.district,distOpts())+(DF.fresh!=="all"||DF.district!=="all"?'<button class="tbtn" data-dfreset="1">Clear filters</button>':"")+'</div>'+
 '<div class="tcard" style="margin-bottom:var(--sp-6)"><div class="tc-h"><h2>Nodes</h2><span class="muted">'+nodes.length+' of '+all.length+' · alerts first</span></div><div class="tw simple" data-keep="dfw" tabindex="0" role="region" aria-label="Device freshness by node, scrollable table"><table><thead><tr><th>Node</th><th>Pond</th><th class="lu">Last update</th><th>Sampling</th><th>Battery</th><th>Notes</th></tr></thead><tbody>'+(trs||'<tr><td colspan="6" class="emptyrow">No nodes match these filters.</td></tr>')+'</tbody></table></div>'+pg.html+'</div>'+
 '<div class="split"><div class="card flat"><div style="padding:var(--sp-4) var(--sp-4) 0"><h2>Field work due</h2></div><div class="tw simple" style="border:0;border-radius:var(--r0)" tabindex="0" role="region" aria-label="Field work due, scrollable table"><table><thead><tr><th>Pond</th><th>District</th><th>Task</th><th>Technician</th></tr></thead><tbody>'+
 due.map(function(x){var p=x.p,t=p.offline?"Check power / SIM signal":p.state==="device"?(p.tamper?"Inspect hub ("+TK[p.tamper.k].l+")":"Replace battery"):"Clean probe in "+Math.max(0,x.clean)+" days";return '<tr data-pond="'+p.id+'"><td><b>'+p.id+'</b></td><td>'+p.district+'</td><td>'+t+'</td><td>'+D.TECH[p.district]+'</td></tr>'}).join("")+'</tbody></table></div></div>'+
 '<div class="card flat"><div style="padding:var(--sp-4) var(--sp-4) 0"><h2>Lowest batteries</h2></div><div class="tw simple" style="border:0;border-radius:var(--r0)" tabindex="0" role="region" aria-label="Lowest batteries, scrollable table"><table><thead><tr><th>Node</th><th>Pond</th><th>Role</th><th>Battery</th><th>Last seen</th></tr></thead><tbody>'+
 all.slice().sort(function(a,b){return a.n.batt-b.n.batt}).slice(0,12).map(function(x){return '<tr data-pond="'+x.p.id+'"><td class="id">'+x.n.id+'</td><td>'+x.p.id+'</td><td>'+x.n.role+'</td><td><div class="bar-meter '+(x.n.batt<20?"low":"")+'"><b style="width:'+x.n.batt+'%"></b></div> '+x.n.batt+'%</td><td>'+(x.seen>30?'<span class="val-warn">'+fmtAge(x.seen)+'</span>':fmtAge(x.seen))+'</td></tr>'}).join("")+'</tbody></table></div></div></div>'}
var C={scope:"pond",district:"Mymensingh",pond:"PD-105",type:"Advice",text:""};
function recipients(){return C.scope==="all"?P:C.scope==="district"?P.filter(function(p){return p.district===C.district}):P.filter(function(p){return p.id===C.pond})}
var MF={type:"all",district:"all"};
function ckey(){return recipients().length+'|'+C.text+'|'+C.scope+C.pond+C.district+C.type}
function fmtDate(iso){var m=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],a=iso.split("-");return (+a[2])+" "+m[+a[1]-1]+" "+a[0]}
function viewChangelog(){var C=window.FINSIGHT_CHANGELOG||[];
 return head("Change log")+'<p class="muted" style="margin:0 0 var(--sp-4)">What changed in the admin dashboard and the farmer app, newest first.</p>'+
 C.map(function(e){return '<section class="card cl-entry" aria-labelledby="cl-'+e.v+'" style="margin-bottom:var(--sp-4)"><div class="tc-h" style="padding:0 0 var(--sp-3)"><h2 id="cl-'+e.v+'">v'+e.v+' · '+esc(e.title.en)+'</h2><span class="muted">'+fmtDate(e.date)+'</span></div>'+
  '<h3>Admin dashboard</h3><ul class="cl-list">'+e.admin.map(function(t){return '<li>'+esc(t)+'</li>'}).join("")+'</ul>'+
  '<h3 style="margin-top:var(--sp-3)">Farmer app</h3><ul class="cl-list">'+e.farmer.map(function(t){return '<li>'+esc(t.en)+'</li>'}).join("")+'</ul></section>'}).join("")}
function viewMessages(){var rc=recipients(),msgs=D.MESSAGES.filter(function(m){return (MF.type==="all"||m.t===MF.type)&&(MF.district==="all"||m.scope.indexOf(MF.district)>=0||m.scope.indexOf("All 50")===0)});
 return head("Messages")+
 '<div class="split"><div class="card"><h2>Compose</h2><label for="cs" style="margin-top:0">Recipients</label><div class="toolbar" style="margin:0"><select id="cs"><option value="pond"'+(C.scope==="pond"?" selected":"")+'>One pond</option><option value="district"'+(C.scope==="district"?" selected":"")+'>A district</option><option value="all"'+(C.scope==="all"?" selected":"")+'>All 50 ponds</option></select>'+
 (C.scope==="pond"?'<select id="cp" aria-label="Pond">'+P.map(function(p){return '<option value="'+p.id+'"'+(C.pond===p.id?" selected":"")+'>'+p.id+' · '+esc(p.farmer)+'</option>'}).join("")+'</select>':"")+
 (C.scope==="district"?'<select id="cd" aria-label="District">'+Object.keys(D.DISTRICTS).map(function(d){return '<option'+(C.district===d?" selected":"")+'>'+d+'</option>'}).join("")+'</select>':"")+'</div>'+
 '<label>Type</label><div class="seg" id="ct">'+["Advice","Warning","Device visit","General"].map(function(t){return '<button data-t="'+t+'" class="'+(C.type===t?"on":"")+'">'+t+'</button>'}).join("")+'</div>'+
 '<label for="cx">Message (Bangla)</label><textarea id="cx" placeholder="বার্তা লিখুন…" lang="bn">'+esc(C.text)+'</textarea>'+
 '<div class="small muted" style="margin-top:var(--sp-2)">'+'<b>'+rc.length+' pond'+(rc.length===1?"":"s")+'</b> will receive this in the FinSight app. SMS'+(C.type==="Warning"?" and voice calls are":" is")+' not connected yet.</div>'+
 '<label>SMS preview</label><div class="sms">[Message from Admin] '+(esc(C.text)||"…")+'</div>'+
 '<div style="margin-top:var(--sp-4);display:flex;gap:var(--sp-3);align-items:center;flex-wrap:wrap">'+((C.confirm&&C.ck===ckey())?'<span class="small"><b>Send to '+rc.length+' pond'+(rc.length===1?"":"s")+'?</b></span><button class="btn btn-primary" id="send">Yes, send</button><button class="btn" id="sendCancel">Cancel</button>':'<button class="btn btn-primary" id="send">Send to '+rc.length+' pond'+(rc.length===1?"":"s")+'</button>')+' <span class="muted small">Chemical / treatment advice must be approved by a fisheries officer.</span></div></div>'+
 '<div class="card"><h2>Sent</h2><div class="toolbar">'+selH("mft","Message type",MF.type,[["all","All types"],["Advice","Advice"],["Warning","Warning"],["Device visit","Device visit"],["General","General"]])+selH("mfd","District",MF.district,distOpts())+'</div>'+(msgs.length?"":'<p class="muted">No messages match these filters.</p>')+msgs.map(function(m){return '<div class="sentrow"><div><span class="tag main">'+m.t+'</span> <b>'+m.scope+'</b> <span class="muted small">· '+m.when+' · '+m.who+'</span></div><div lang="bn" style="margin:var(--sp-1) 0">'+esc(m.text)+'</div><div class="muted small">SMS '+m.sms+' · In-app '+m.inapp+(m.voice!=="—"?" · Voice "+m.voice:"")+(m.reply?' · Reply: <i lang="bn">'+esc(m.reply)+'</i>':"")+'</div></div>'}).join("")+'</div></div>'}
/* species tables: every cell stays on one line (>=1024 px); long text sits in a keyboard-operable popover button; stacked cards on phones */
function tipT(id,label,text){return '<button type="button" class="tip ttip" aria-label="'+esc(label)+'" aria-describedby="'+id+'">'+ic("info","s16")+'<span class="tipbox" role="tooltip" id="'+id+'">'+esc(text)+'</span></button>'}
/* fixed-position tooltip: shifts/flips so it never clips at the viewport edge */
function placeTip(tp){var b=tp&&tp.classList.contains("ttip")&&tp.querySelector(".tipbox");if(!b)return;var r=tp.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight,g=16,w=b.offsetWidth,h=b.offsetHeight,l=Math.max(g,Math.min(r.left,vw-w-g)),t=r.bottom+4;if(t+h>vh-g&&r.top-h-4>=g)t=r.top-h-4;b.style.left=l+"px";b.style.top=t+"px"}
function hideTips(){$$(".tip.ttip.show").forEach(function(x){x.classList.remove("show");x.classList.add("dismissed")})}
window.addEventListener("scroll",hideTips,true);
function tipN(id,label,text){return '<button type="button" class="tip" aria-label="'+esc(label)+'" aria-describedby="'+id+'">'+ic("info","s16")+'<span class="tipbox end" role="tooltip" id="'+id+'">'+esc(text)+'</span></button>'}
function splitPar(v){var m=/^(.*?)\s*\((.*)\)$/.exec(v);return m?[m[1],m[2]]:[v,""]}
function longCell(v,id,label,max){return v.length>max?'<span class="lt">Details</span>'+tipN(id,label,v):esc(v)}
function viewSpecies(){var sk=Object.keys(S);
 var lib='<h2>Species library</h2><div class="tw simple nw stack" tabindex="0" role="region" aria-label="Species library, scrollable table"><table><thead><tr><th>Species</th><th>Group</th><th>Air-breather</th><th class="num">DO warn</th><th class="num">DO critical</th><th>Temp °C</th><th>pH</th><th>Note</th><th>Review</th></tr></thead><tbody>'+sk.map(function(k){var s=S[k],n=s.note||"";
  return '<tr><td data-l="Species"><b>'+s.en+'</b> <span lang="bn" class="muted">'+s.bn+'</span></td><td data-l="Group">'+s.group+'</td><td data-l="Air-breather">'+s.air+'</td><td class="num" data-l="DO warn">'+s.warn+'</td><td class="num" data-l="DO critical">'+s.crit+'</td><td data-l="Temp °C">'+s.t+'</td><td data-l="pH">'+s.ph+'</td><td data-l="Note">'+(n?(n.length>18?'<span class="lt">Note</span>'+tipN("sn-"+k,"Note about "+s.en,n):esc(n)):'<span class="muted" aria-label="No note">–</span>')+'</td><td data-l="Review"><span class="tag pend">pending</span></td></tr>'}).join("")+'</tbody></table></div>';
 var gi=0,doc='<div class="tw simple nw stack" tabindex="0" role="region" aria-label="Comparison with the research notes, scrollable table"><table><thead><tr><th>Group / species</th><th>DO good</th><th>DO stress</th><th>Temp °C</th><th>Min °C</th><th>pH</th><th>TAN limit</th><th>TAN best</th><th class="num">Warn</th><th class="num">Critical</th></tr></thead><tbody>'+D.DOC.map(function(x){gi++;
  var g=splitPar(x.doGood),tm=splitPar(x.t),tn=splitPar(x.tan),dash='<span class="muted" aria-label="Not given">–</span>';
  var tmin=tm[1]?tm[1].replace(/^min\s*/,""):"",tb=tn[1]?tn[1].replace(/^best\s*/,""):"";
  var row='<tr class="grp"><td data-l="Group"><b>'+x.g+'</b></td><td data-l="DO good">'+esc(g[0])+(g[1]?tipN("dg-"+gi,"More about DO good for "+x.g,"("+g[1]+")"):"")+'</td><td data-l="DO stress">'+longCell(x.doStress,"ds-"+gi,"DO stress for "+x.g,16)+'</td><td data-l="Temp °C">'+esc(tm[0])+'</td><td data-l="Min °C">'+(tmin?esc(tmin):dash)+'</td><td data-l="pH">'+esc(x.ph)+'</td><td data-l="TAN limit">'+esc(tn[0])+'</td><td data-l="TAN best">'+(tb?esc(tb):dash)+'</td><td class="num" data-l="Warn"></td><td class="num" data-l="Critical"></td></tr>';
  return row+x.sp.map(function(k){var s=S[k];return '<tr class="spr"><td data-l="Species" class="sp1">'+s.en+'</td><td class="e" colspan="7"></td><td class="num" data-l="Warn">'+s.warn+'</td><td class="num" data-l="Critical">'+s.crit+'</td></tr>'}).join("")}).join("")+'</tbody></table></div>';
 var mix='<div class="tw simple nw stack" tabindex="0" role="region" aria-label="Mix templates, scrollable table"><table><thead><tr><th>Template</th><th>Main species</th><th>Sets alarm level</th><th>DO warn / critical</th><th class="num">Ponds</th></tr></thead><tbody>'+D.MIXES.map(function(m){var names=m.main.map(function(x){return S[x].en}),full=names.join(", ")+(m.minor?" (+ minor: "+m.minor.map(function(x){return S[x].en}).join(", ")+")":"");
  return '<tr><td data-l="Template"><b>'+m.name+'</b></td><td data-l="Main species">'+(full.length>34?'<span class="lt">'+names.length+' species'+(m.minor?" + minor":"")+'</span>'+tipN("mx-"+m.id,"Species in "+m.name,full):esc(full))+'</td><td data-l="Sets alarm level">'+m.sets+'</td><td data-l="DO warn / critical">'+m.warn+' / '+m.crit+' mg/L</td><td class="num" data-l="Ponds">'+P.filter(function(p){return p.mix===m.id}).length+'</td></tr>'}).join("")+'</tbody></table></div>';
 return head("Species &amp; thresholds")+lib+
 '<h2 style="margin-top:var(--sp-8)">Compared with the research notes (26 Nov)</h2>'+banner("<b>Surface-layer species only.</b> This prototype lists only Catla, Silver carp and Grass carp (surface and middle water). Their alarm levels are draft values from the research notes (warn 5, critical 2 mg/L) and still need validation by a fisheries expert. Do not use them for real decisions.")+doc+
 '<h2 style="margin-top:var(--sp-8)">Mix templates</h2>'+mix}
/* ---------- pond detail (right-side drawer at every width) ---------- */
function pondMap(p){var dots=p.nodes.map(function(n,i){var s=i===0?p.state:(p.state==="critical"&&i===1?"warning":p.offline?"offline":"normal");
  return '<g><circle cx="'+(40+n.x*240)+'" cy="'+(30+n.y*130)+'" r="'+(n.role==="hub"?14:10)+'" fill="'+ST[s].c+'" stroke="var(--surface)" stroke-width="2"/><text class="pm-t" x="'+(40+n.x*240)+'" y="'+(34+n.y*130)+'" text-anchor="middle">'+(n.role==="hub"?"H":"S")+'</text><text x="'+(40+n.x*240)+'" y="'+(30+n.y*130+28)+'" text-anchor="middle">'+ST[s].l+'</text></g>'}).join("");
 return '<svg class="pondmap" data-vbw="320" viewBox="0 0 320 190" role="img" aria-label="Pond map with node status"><path d="M30,95 C20,40 90,12 170,20 C250,14 305,50 298,100 C300,155 230,178 160,172 C90,178 36,150 30,95Z" fill="var(--tinted)" stroke="var(--line-strong)" stroke-width="1.5"/>'+dots+'</svg>'}
function freshCard(p){var n=p.nodes[0],k=fresh(n.seen),sm=sampling(p);
 return '<div class="card"><h3>Data &amp; sampling</h3><dl class="dlist"><dt>Last update</dt><dd>'+fchip(k)+' <span class="muted">'+fmtAge(n.seen)+' ago</span></dd><dt>Sampling</dt><dd>'+esc(sm.l)+'</dd><dt>Upload</dt><dd>Every 15 min; at once if an alarm level is crossed</dd><dt>Buffer</dt><dd>7 days of readings are kept on the hub if the network is down</dd></dl><p class="small muted" style="margin:var(--sp-3) 0 0">'+esc(bufNote(p))+'</p></div>'}
function tamperCard(p){var t=p.tamper;if(!t)return "";var x=TK[t.k],gps=t.k==="gps";
 return '<div class="card sline s-device" role="group" aria-label="'+(gps?"Hub location alert":"Hub tamper alert")+'">'+ic(gps?"pin":"shield","s20")+'<div><b>'+(gps?"Hub location changed (optional GPS).":"Tamper alert: "+x.l+".")+'</b> <span>'+esc(tamperLine(p))+'.</span><div class="muted small" style="margin-top:var(--sp-1)">'+(gps?"GPS shows the last known location. It is a hint only: the signal is weak under metal or in a bag.":"Recorded with a timestamp"+(p.offline?", then the hub went silent":"")+". Technician for "+p.district+": "+D.TECH[p.district]+".")+' Sensors cannot tell who did it. A hub that is smashed instantly may go silent before it can send this message: the silent-hub alert follows after about 30 min at the latest.</div>'+
  '<div class="acts" style="margin-top:var(--sp-3)"><button class="btn sm" data-msg="'+p.id+'" aria-label="Message owner of '+p.id+'">Message owner</button><button class="btn sm" data-toast="Technician for '+esc(p.district)+': '+esc(D.TECH[p.district])+'">Technician contact</button></div></div></div>'}
function ngArmed(){var h=nowM()/60;return h>=18||h<6}
function guardCard(p){var g=p.guard;if(!g)return "";var armed=ngArmed(),run=g.ar&&p.state==="critical",ngl=g.ngLast,arl=g.arLast;
 return '<div class="card"><h3>'+ic("moon","s16")+' Night guard'+(g.ar?' &amp; automatic aerator':'')+'</h3><div class="muted small" style="margin:0 0 var(--sp-3)">Pilot module for ponds with a poisoning history ('+esc(g.hist)+'). Not part of the standard hub.</div>'+
 '<dl class="dlist"><dt>Night guard</dt><dd><span class="chip '+(armed?"s-normal":"s-offline")+'">'+ic(armed?"moon":"sun","s14")+(armed?"Armed":"Standby")+'</span> '+(armed?"since 18:00. Siren and light on the bank, SMS and voice call if someone walks up.":"Arms itself after dark (about 18:00 to 06:00).")+'</dd>'+
 '<dt>Last triggered</dt><dd>'+histWhen({d:ngl.d,t:ngl.t})+': siren and light on, event saved with a timestamp.</dd>'+
 (g.ar?'<dt>Auto aerator</dt><dd><span class="chip '+(run?"s-critical":"s-normal")+'">'+ic("fan","s14")+(run?"Running":"Standby")+'</span> '+(run?"Started automatically at "+hh(minutes-p.since)+" when oxygen fell below this pond's critical level ("+p.crit+" mg/L). It runs for a set time (2 h), then reports by SMS.":"Starts by itself if oxygen falls below this pond's critical level ("+p.crit+" mg/L) or falls fast, runs for a set time (2 h), then reports by SMS.")+'</dd>'+
 '<dt>Last started</dt><dd>'+histWhen({d:arl.d,t:arl.t})+' at DO '+arl.doAt+' mg/L, ran '+(arl.mins/60)+' h.</dd>':'<dt>Auto aerator</dt><dd>Not fitted. This pond has the night guard only.</dd>')+'</dl>'+
 '<div class="acts" style="margin-top:var(--sp-3)"><button class="btn sm" data-toast="Night guard paused for 2 hours">I\'m at the pond</button>'+(run?'<button class="btn sm" data-toast="Switch-off request recorded. The monitoring device has not confirmed it.">Switch aerator off</button>':"")+'</div>'+
 '<p class="small muted" style="margin:var(--sp-3) 0 0">Limits: water sensors see poison only after it is in the water and cannot tell who did it. The night guard acts before that. Expect false alarms (dogs, cattle, family) and a few weeks of tuning per site. The aerator helps with low oxygen; it does not neutralise poison. A manual override switch stays on site.</p></div>'}
function alertStatus(p){var inc=p.incs||[];
 if(!inc.length)return p.state==="offline"?"Check power and signal; technician: "+D.TECH[p.district]:"";
 if(p.needAck&&p.needAck.length)return p.needAck.length>1?p.needAck.length+" incidents need review":"Needs review";
 if(p.recovering)return "Reviewed. Recovering: still confirming";
 return inc.length>1?"All "+inc.length+" incidents reviewed":"Reviewed";}
function todoCard(p){if(p.state==="normal")return "";var a=alertType(p),ex=alertExtras(p),bn=todoOf(a.x,p,"bn"),nt=adminNote(p);
 return '<div class="card todo-card"><h3>What to do now</h3><p class="todo-t">'+esc(todoOf(a.x,p))+'</p>'+(bn?'<p class="todo-bn" lang="bn">'+esc(bn)+'</p>':"")+
  (ex.length?'<h4 class="todo-h">Also on this pond</h4><ul class="todo-l">'+ex.map(function(e){return '<li><b>'+esc(e.l)+'</b>: '+esc(todoOf(e.x,p))+'</li>'}).join("")+'</ul>':"")+
  (nt?'<p class="todo-a">Admin note, '+esc(nt.when)+'<span lang="bn">'+esc(nt.text)+'</span></p>':"")+
  '<p class="small todo-st">'+esc(alertStatus(p))+'</p><div class="acts"><button class="btn sm" data-msg="'+p.id+'" aria-label="Message owner of '+p.id+'">Message owner</button></div>'+
  '<p class="small muted todo-n">'+esc(alertCtx(p))+'. Wording is a draft pending review by BFRI / fisheries officers. Information only; nothing is changed automatically.</p></div>'}
/* ---------- incident follow-up (V2 preview): Sent, Delivered, Voice message played, Acknowledged, Reviewed and Resolved are separate records.
   Calling the farmer is simulated: the admin logs the outcome, nothing is dialled. A call never acknowledges or resolves an incident. ---------- */
var FU={open:null};
var RESPEN={handling:"I'm handling it",caretaker:"Call the caretaker",sensor:"Sensor looks wrong",admin:"Seen by admin"};
function fuWhen(t){var d=Math.floor(t/1440)-Math.floor(Core.now()/1440);return (d===0?"today ":d===-1?"yesterday ":"")+hh(t)}
function followable(i){return (i.kind==="water"&&!i.recovering&&recLevel(i)!=="watch")||(i.kind==="device"&&i.dev==="offline")}
function pendingDelivery(i){return Core.onPhone(i.pid)&&!Core.recvOf(i.id)}
function playedSeen(i){var h=Core.heardOf(i.id);return h&&h.synced?h:null}
function fuStep(k,state,label,txt){return '<li class="fu-s"><span class="fu-k">'+k+'</span><span class="fu-v"><span class="chip '+(state==="ok"?"s-normal":"s-offline")+'">'+esc(label)+'</span> '+esc(txt)+'</span></li>'}
function fuBlock(p,i){var rc=Core.recvOf(i.id),ph=Core.onPhone(p.id),h=playedSeen(i),far=Core.incAckOf(i),rev=Core.incRevOf(i),calls=Core.callsOf(i.id),st="";
 st+=fuStep("Sent","ok","Sent",fuWhen(i.start)+" · in-app alert, SMS and voice message (simulated, nothing real is sent)");
 var fm=FinSightVoice.msg(i,Core.evalPond(i.pid),p),fnum=i.pid.replace("PD-",""),qr=FinSightVoice.quiet(i,Core.evalPond(i.pid),p);
 if(fm)st+=fuStep("Voice message","ok","Sent",fuWhen(i.start)+" · the farmer reads \u201c"+FinSightVoice.text(fm.id,fnum,"en",fm.loc)+"\u201d and hears \u201c"+FinSightVoice.voice(fm.id,fnum,"en",fm.loc)+"\u201d");
 else if(qr)st+=fuStep("Voice message","no","Not sent","the farmer is not messaged: "+qr);
 st+=ph?(rc?fuStep("Delivered","ok","Delivered","reached the farmer's phone "+fuWhen(rc.at)):fuStep("Delivered","no",Core.offline()?"Pending delivery":"Delivering","the farmer's phone has no signal, so the alert has not arrived"))
  :fuStep("Delivered","no","Not tracked","delivery is only tracked for the two ponds on the pilot phone");
 st+=ph?(h?fuStep("Played","ok","Played","played on the phone "+h.n+(h.n===1?" time":" times")+", last "+fuWhen(h.at)+". Playing is not an acknowledgement"):fuStep("Played","no","Not played yet","no play reported by the phone")):fuStep("Played","no","Not tracked","");
 st+=far?fuStep("Acknowledged","ok","Acknowledged","farmer responded: "+(RESPEN[far.k]||far.k)+" · "+fuWhen(far.at)):fuStep("Acknowledged","no","Not acknowledged","the farmer has not responded yet");
 st+=rev?fuStep("Admin review","ok","Reviewed",fuWhen(rev.at)):fuStep("Admin review","no","Not reviewed","");
 st+=fuStep("Resolved","no",i.recovering?"Recovering":"Open",i.recovering?"confirming readings":"not resolved yet");
 var open=FU.open===i.id,log=calls.length?'<ul class="fu-log" aria-label="Call log">'+calls.slice().reverse().map(function(c){return '<li><b>'+(c.out==="reached"?"Reached":"No answer")+'</b> · '+fuWhen(c.at)+' · simulated call</li>'}).join("")+'</ul>':'<p class="small muted fu-nolog">No calls logged.</p>';
 return '<div class="fu" data-fu="'+esc(i.id)+'"><div class="fu-h"><b>'+esc(recIssue({i:i,p:p}))+'</b><span class="psub">'+esc(i.id)+'</span></div><div class="su-al">'+AdminSetup.devLine(p,i,fuWhen(i.start))+'</div>'+
  (!far&&!pendingDelivery(i)?'<p class="small fu-hint">The farmer has not acknowledged this yet. Call the farmer, or send a message.</p>':"")+
  '<ul class="fu-steps">'+st+'</ul>'+
  '<div class="acts"><button class="btn sm" type="button" data-fucall="'+esc(i.id)+'" aria-expanded="'+open+'" aria-controls="fup-'+esc(i.id)+'" aria-label="Call farmer about '+esc(i.id)+'">Call farmer</button></div>'+
  (open?'<div class="fu-panel" id="fup-'+esc(i.id)+'" role="group" aria-label="Simulated call"><p class="small"><b>Simulated call</b> to '+esc(p.farmer)+' ('+esc(p.phone)+'). No real call is placed. Log what happened:</p><div class="acts"><button class="btn sm" type="button" data-fuout="reached" data-finc="'+esc(i.id)+'" data-fpid="'+p.id+'">Reached</button><button class="btn sm" type="button" data-fuout="noanswer" data-finc="'+esc(i.id)+'" data-fpid="'+p.id+'">No answer</button><button class="btn sm" type="button" data-fucall="'+esc(i.id)+'">Cancel</button></div></div>':"")+
  log+'</div>'}
function followCard(p){var l=(p.incs||[]).filter(followable).sort(function(a,b){return (b.kind==="water")-(a.kind==="water")||b.start-a.start});if(!l.length)return "";
 return '<div class="card fu-card"><h3>Incident follow-up</h3><p class="small muted">Each step is recorded separately. A voice message played or a call logged never marks an incident acknowledged or resolved.</p>'+l.map(function(i){return fuBlock(p,i)}).join("")+'</div>'}
function detailBody(p){
 var r=p.r,off=p.offline,par=PAR[F.param]||PAR.do;
 function m(key,l,v,u,flag,cls,rng){return '<button class="metric" data-param="'+key+'" aria-pressed="'+(F.param===key)+'"><span class="ml">'+l+'</span><span class="mr"><b class="mv">'+(off?"—":v)+'</b>'+(u?'<span class="mu">'+u+'</span>':"")+'</span><span class="mf'+(!off&&flag?" "+(cls||""):"")+'">'+(!off&&flag?flag:"")+'</span><span class="mg">'+(rng||"")+'</span><span class="sr">'+(off?", no current reading":"")+' ('+PAR[key].full+', show trend)</span></button>'}
 var dof=r.do<p.crit?["Critical","bad"]:r.do<p.warn?["Below warn level","warnv"]:r.do-p.warn<.6?["Close to warn level","warnv"]:["",""],phf=phOK(r.ph)?["",""]:["pH out of range","warnv"];
 var mets='<div class="metrics">'+m("do","DO",r.do,"mg/L",dof[0],dof[1],"Warn below "+p.warn)+m("ph","pH",r.ph,"",phf[0],phf[1],"Range 6.5–8.5")+m("t","Temp",r.t,"°C")+m("tds","TDS ≈",r.tds,"mg/L")+'</div>';
 var ri=rinfo(RS.dr),pts=buildPts(p,F.param,ri),o={key:F.param,par:par,w:chartW(),h:170,warn:F.param==="do"?p.warn:null,bk:ri.bk,ri:ri,band:true};
 o.alt=par.full+", "+ri.label+". A text summary and a data table follow the chart.";
 var qn=pts.filter(function(x){return x.n}),d=qn.length>1?r1(qn[qn.length-1].avg-qn[0].avg):null,dir=d==null?"":d>0.049?"upr":d<-0.049?"downr":"tflat",cc=d==null?"":d<-0.049?" neg":"";
 var chartCard='<div class="card chart-card"><div class="hd"><h3>Water Quality Trend</h3>'+
  '<select class="mini" id="fparam" aria-label="Parameter">'+Object.keys(PAR).map(function(k){return '<option value="'+k+'"'+(F.param===k?" selected":"")+'>'+PAR[k].l+(PAR[k].u?" ("+PAR[k].u+")":"")+'</option>'}).join("")+'</select>'+
  (d==null?"":'<span class="chg'+cc+'" title="Change from the start to the end of the selected range">'+ic(dir,"s14")+(d>0?"+":"")+d+' '+par.u+' ('+ri.short+')</span>')+'</div>'+
  rangeCtl("dr",RS.dr)+chartH(pts,o)+'<p class="chsum">'+esc(sumTxt(pts,o))+'</p><div class="chnote">Hatched = no data · full readings kept for 1 year, then daily summaries</div>'+tblBtn("dr")+(TBL.dr?tblHtml(pts,o,"dr"):"")+'</div>';
 
 var note='<div class="card note"><div class="nic">'+ic("pulse","s24")+'</div><div class="nt"><h3>Monitoring note</h3><p>'+esc(shortNote(p))+'</p></div><button class="nbtn" data-more aria-expanded="'+F.more+'">'+(F.more?"Hide details":"View details")+'</button></div>';
 var h=mets+chartCard+todoCard(p)+followCard(p)+AdminSetup.devicesCard(p)+note+freshCard(p)+tamperCard(p)+guardCard(p);
 var ac=actions(p),crit=(p.state==="critical"||p.state==="warning");
 if(ac.length&&(p.state==='critical'||F.more))h+='<div class="card"><h3>Safe first actions</h3><ul style="margin:0;padding-left:var(--sp-5)">'+ac.map(function(a){return "<li>"+a+"</li>"}).join("")+'</ul><div class="muted small" style="margin-top:var(--sp-2)">No chemical dosing advice until approved by an expert.</div>'+(crit?'<div style="margin-top:var(--sp-3);display:flex;gap:var(--sp-2);flex-wrap:wrap"><button class="btn sm" data-ack="'+p.id+'"'+(p.ack?" disabled":"")+'>I\'m handling it</button><button class="btn sm" data-toast="Calling caretaker '+esc(p.caretaker)+'">Call caretaker</button><button class="btn sm" data-toast="Marked: sensor looks wrong">Sensor looks wrong</button></div>':"")+'</div>';
 if(F.more){
 h+='<div class="card sline s-'+p.state+'" role="status">'+ic(ST[p.state].i,"s20")+'<span><b>'+ST[p.state].l+'.</b> '+esc(line(p))+'</span></div>';
 h+='<div class="card"><h3>Stocking → alarm level</h3><div style="margin-bottom:var(--sp-2)">Template: <b>'+p.mixName+'</b> · warn '+p.warn+' / critical '+p.crit+' mg/L</div>'+p.stock.map(function(x){return '<span class="tag '+(x.role==="main"?"main":"")+'" style="margin:0 var(--sp-1) var(--sp-1) 0">'+S[x.sp].en+' <span lang="bn">'+S[x.sp].bn+'</span> · '+x.role+'</span>'}).join("")+'<div class="muted small" style="margin-top:var(--sp-2)">Main species set Warning/Critical (SMS + call). Minor species add a Watch note only.</div></div>';
 h+='<div class="card"><h3>Pond map &amp; devices</h3>'+pondMap(p)+'<div style="margin-top:var(--sp-2)">'+p.nodes.map(function(n){return '<div class="dnode"><b class="id" class="idb">'+n.id+'</b> <span class="tag">'+n.role+'</span><div class="muted small">Battery '+n.batt+'% · signal '+"▂▄▆█".slice(0,n.sig)+(n.sig?"":"none")+' · seen '+fmtAge(nodeSeen(p,n))+' ago</div></div>'}).join("")+(p.gps?'<div class="muted small">GPS (optional): last fix '+fmtAge(p.gps.fix)+' ago · about '+p.gps.m+' m from the install point</div>':"")+'</div></div>';
 var T=p.tests;function age(dd,lim){return '<b class="'+(dd>lim?"val-warn":"")+'">'+dd+' days ago'+(dd>lim?" – overdue":"")+'</b>'}
 h+='<div class="card"><h3>Periodic tests (test kit, logged by hand)</h3><div style="line-height:1.75">Ammonia (TAN): '+T.tanV+' mg/L · '+age(T.tan,7)+' <span class="muted small">(weekly; keep &lt;1)</span><br>Alkalinity: '+age(T.alk,30)+' <span class="muted small">(monthly; aim 60–150 mg/L)</span><br>pH probe calibration: '+age(T.ph,14)+' <span class="muted small">(every 1–2 weeks)</span></div><div class="muted small" style="margin-top:var(--sp-2)">Take samples at dawn and mid-afternoon. A single low reading shows “Verify”; alerts need two readings in a row.</div></div>';
 h+='<div class="card"><h3>Pond details &amp; timeline</h3><dl class="dlist"><dt>Owner</dt><dd>'+esc(p.farmer)+' ('+p.phone+')</dd><dt>Location</dt><dd>'+p.upazila+', '+p.district+'</dd><dt>Size</dt><dd>'+ha(p)+' ha · depth '+p.depth+' m · aerator '+(p.aerator?"yes":"no")+'</dd><dt>Caretaker</dt><dd>'+esc(p.caretaker)+'</dd><dt>Technician</dt><dd>'+D.TECH[p.district]+'</dd></dl><ul class="tl" style="margin-top:var(--sp-4)">'+(p.state!=="normal"?"<li><b>"+hh(minutes-p.since)+"</b> "+ST[p.state].l+" raised</li>":"")+(p.state==="critical"?"<li><b>"+hh(minutes-p.since)+"</b> SMS sent, voice call placed</li>":"")+(p.ack?"<li><b>"+hh(minutes)+"</b> Acknowledged by farmer</li>":"")+"<li><b>Yesterday 17:30</b> Aerator on (log)</li><li><b>Yesterday 08:10</b> Feeding logged</li></ul></div>";
 h+='<div class="card"><h3>Evidence-based note (full)</h3><div>'+esc(insight(p))+'</div><div class="small muted" style="margin-top:var(--sp-2)">Based on this pond\'s last 24 h of readings and thresholds that are still pending expert review. Information only; nothing is changed automatically.</div></div>'}
 return '<div class="detail">'+h+'</div>'}
var drawerId=null,drawerKind="pond",lastKey=null,pushed=false,under="ponds",firstRoute=true;
var BEHIND=["#app","#bottomnav","#more",".skip"];
function drawerInner(p){return '<header class="dhead"><div class="dtitle"><h2 id="drawerTitle">'+p.id+'</h2><div class="dsub">'+esc(speciesLine(p))+' · '+ha(p)+' ha · '+p.district+'</div></div>'+spill(p)+'<button class="iconbtn plain x" aria-label="Close pond details">'+ic("x")+'</button></header><div class="db">'+detailBody(p)+'</div>'}
function shown(e){return !!(e.getClientRects&&e.getClientRects().length)}
function focusKey(el){var as=["data-open","data-pond","data-msg","data-amenu"];for(var i=0;i<as.length;i++){var v=el.getAttribute(as[i]);if(v!=null)return el.tagName.toLowerCase()+(el.classList&&el.classList.length?"."+el.classList[0]:"")+"["+as[i]+'="'+v+'"]'}return null}
function openFarmer(el,id){lastKey='a.pname[data-fopen="'+id+'"]';if(location.hash==="#/farmer/"+id)return;pushed=true;location.hash="#/farmer/"+id}
function openFrom(el,id){var tag=el.tagName,k=(tag==="BUTTON"||(el.classList&&el.classList.contains("pin")))?focusKey(el):null;lastKey=k||'button.pname[data-pond="'+id+'"]';
 if(location.hash==="#/pond/"+id)return;pushed=true;location.hash="#/pond/"+id}
function restoreFocus(id,kind){var c=lastKey?$$("#main "+lastKey).filter(shown):[];
 if(!c.length)c=(kind==="farmer"?$$('#main a[data-fopen="'+id+'"]'):$$('#main [data-pond="'+id+'"],#main [data-open="'+id+'"]')).filter(shown).sort(function(a,b){return (b.tagName==="BUTTON")-(a.tagName==="BUTTON")});
 if(c[0]&&c[0].focus)c[0].focus({preventScroll:true});else $("#main").focus({preventScroll:true})}
function lockPage(on){var h=document.documentElement;
 if(on){var w=window.innerWidth-h.clientWidth;h.style.paddingRight=w>0?w+"px":"";h.classList.add("lock")}else{h.classList.remove("lock");h.style.paddingRight=""}
 BEHIND.forEach(function(q){var e=$(q);if(!e)return;e.inert=on;if(on)e.setAttribute("aria-hidden","true");else e.removeAttribute("aria-hidden")})}
function showDrawer(kind,id){var d=$("#drawer"),was=drawerId,wk=drawerKind;drawerKind=kind;drawerId=id;F.sel=kind==="pond"?id:null;renderDrawer();
 if(was){if(was!==id||wk!==kind){d.scrollTop=0;var x0=$(".x",d);if(x0)x0.focus({preventScroll:true})}return}
 lockPage(true);d.classList.add("on");d.setAttribute("aria-hidden","false");$("#scrim").classList.add("on");d.scrollTop=0;
 var x=$(".x",d);(x||d).focus({preventScroll:true})}
function hideDrawer(){var id=drawerId,kind=drawerKind;if(!id)return;drawerId=null;F.sel=null;var d=$("#drawer");d.classList.remove("on");d.setAttribute("aria-hidden","true");$("#scrim").classList.remove("on");lockPage(false);restoreFocus(id,kind)}
function closeDrawer(){if(!drawerId)return;if(pushed&&history.length>1)history.back();else location.hash="#/"+under}
function dkey(a){if(a.id)return "#"+a.id;if(a.classList.contains("x"))return ".x";var as=["data-param","data-more","data-ack","data-toast","data-rng","data-tbl","data-fucall","data-fuout"];
 for(var i=0;i<as.length;i++){var v=a.getAttribute(as[i]);if(v!=null)return a.tagName.toLowerCase()+"["+as[i]+'="'+(window.CSS&&CSS.escape?CSS.escape(v):v)+'"]'}return null}
function renderDrawer(){var p=drawerKind==="pond"?P.filter(function(x){return x.id===drawerId})[0]:null,html=drawerKind==="farmer"?AdminSetup.farmerDrawer(drawerId):p?drawerInner(p):null;if(!html)return;var d=$("#drawer"),sc=d.scrollTop,a=document.activeElement,key=a&&d.contains(a)?dkey(a):null;
 d.innerHTML=html;
 d.scrollTop=sc;fixSvg(d);a11yTables(d);if(key){var e=$(key,d);if(e)e.focus({preventScroll:true})}}
function trapTab(e){var d=$("#drawer"),f=$$('a[href],button:not([disabled]),select,input,textarea,[tabindex]:not([tabindex="-1"])',d).filter(shown),a=document.activeElement;
 if(!f.length){e.preventDefault();d.focus();return}
 var i=f.indexOf(a);if(i<0){e.preventDefault();f[e.shiftKey?f.length-1:0].focus();return}
 if(e.shiftKey&&i===0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}
(function(){var d=$("#drawer");d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-labelledby","drawerTitle");d.removeAttribute("aria-label");d.tabIndex=-1})();
/* ---------- chrome: rail, bottom nav, header ---------- */
var NAV=[{r:"overview",l:"Overview",i:"dash"},{r:"farmers",l:"Farmers",i:"users"},{r:"ponds",l:"Ponds",i:"fish"},{r:"history",l:"History",i:"cal"},{r:"species",l:"Species & thresholds",i:"bars"},{r:"devices",l:"Devices & field work",i:"router"},{r:"alerts",l:"Alerts",i:"bell"},{r:"messages",l:"Messages",i:"msg"},{r:"changelog",l:"Change log",i:"list"}];
function buildChrome(){
 $("#rail").innerHTML='<ul class="rail-nav">'+
  NAV.map(function(n){return '<li><a class="rail-item" href="#/'+n.r+'" data-r="'+n.r+'" data-tip="'+esc(n.l)+'">'+ic(n.i,"s26")+'<span class="lbl">'+esc(n.l)+'</span>'+(n.r==="alerts"?'<b class="count" id="alertCount"></b>':"")+'</a></li>'}).join("")+'</ul>'+
  '<div class="rail-foot"><button class="rail-item small" id="themeBtn" aria-label="Switch light or dark theme" data-tip="Switch light or dark theme"></button><button class="rail-item small" id="railToggle" aria-expanded="false" aria-label="Expand navigation" data-tip="Expand navigation">'+ic("railtoggle","s20")+'<span class="lbl">Collapse</span></button><button class="rail-item small" id="signOut" type="button" data-signout="1" aria-label="Sign out" data-tip="Sign out">'+ic("logout","s20")+'<span class="lbl">Sign out</span></button></div>';
 $("#bottomnav").innerHTML='<a href="#/overview" data-r="overview"><span class="pill">'+ic("dash","s24")+'</span>Home</a><a href="#/ponds" data-r="ponds"><span class="pill">'+ic("fish","s24")+'</span>Ponds</a><a href="#/alerts" data-r="alerts"><span class="pill">'+ic("bell","s24")+'</span>Alerts<b class="count" id="alertCount2"></b></a><button id="moreBtn" aria-controls="more" aria-expanded="false"><span class="pill">'+ic("more","s24")+'</span>More</button>';
 $("#more").innerHTML='<a href="#/farmers">'+ic("users")+'Farmers</a><a href="#/messages">'+ic("msg")+'Messages</a><a href="#/history">'+ic("cal")+'History</a><a href="#/devices">'+ic("router")+'Devices &amp; field work</a><a href="#/species">'+ic("bars")+'Species &amp; thresholds</a><a href="#/changelog">'+ic("list")+'Change log</a><button data-theme-btn="1">'+ic("moon")+'Switch theme</button><button data-signout="1">'+ic("logout")+'Sign out</button>';
 $("#searchIcon").innerHTML=ic("search","s20");setThemeIcon();
 var open=false;try{open=localStorage.getItem("aq-rail")==="open"}catch(_){}setRail(open)}
function setRail(open){$("#app").classList.toggle("rail-open",open);$("#rail").classList.toggle("open",open);var b=$("#railToggle");b.setAttribute("aria-expanded",open);var t=open?"Collapse navigation":"Expand navigation";b.setAttribute("aria-label",t);b.setAttribute("data-tip",t);try{localStorage.setItem("aq-rail",open?"open":"closed")}catch(_){}}
function setThemeIcon(){var dark=document.documentElement.dataset.theme==="dark";$("#themeBtn").innerHTML=ic(dark?"sun":"moon","s20")}
/* ---------- router ---------- */
var VIEWS={farmers:function(){return AdminSetup.viewFarmers()},overview:viewOverview,ponds:viewPonds,history:viewHistory,alerts:viewAlerts,messages:viewMessages,devices:viewDevices,species:viewSpecies,changelog:viewChangelog};
var cur="ponds",lastCur=null,pendingTop=false;
/* The hash decides what is open: #/<page> shows a page, #/pond/PD-xxx shows the drawer over whichever page was underneath (Ponds when loaded directly). */
function route(){closeAM();var h=location.hash.replace(/^#\/?/,"")||"ponds",fm=h.match(/^farmer\/(.+)$/),m=h.match(/^pond\/(.+)$/),pnd=m?P.filter(function(x){return x.id===m[1]})[0]:null,fr=fm?AdminSetup.farmerById(decodeURIComponent(fm[1])):null,r;
 if(m||fm){if(fm&&firstRoute)under="farmers";r=under.split("/")[0]}else{r=VIEWS[h]?h:"ponds";under=r}
 AdminSetup.setFarmer(fr?fr.id:null);
 cur=r;F.sel=pnd?pnd.id:null;
 if(r==="ponds"&&!m){var tq0=$("#topq");if(tq0&&tq0.value!==F.q){F.q=tq0.value;F.page=1}}
 if(pnd&&firstRoute&&r==="ponds"){if(filteredRows().indexOf(pnd)<0){F.state="all";F.district="all";F.species="all";F.q="";var tq=$("#topq");if(tq)tq.value=""}F.jump=true}
 firstRoute=false;if(!pnd&&!fr)pushed=false;
 render(true);
 if(lastCur!==r||pendingTop){window.scrollTo(0,0);pendingTop=false}lastCur=r;
 $$("[data-r]").forEach(function(a){var on=a.dataset.r===r;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 var mb=$("#moreBtn");if(mb)mb.classList.toggle("on",["farmers","messages","devices","species","history","changelog"].indexOf(r)>=0);closeMore();
 if(pnd)showDrawer("pond",pnd.id);else if(fr)showDrawer("farmer",fr.id);else hideDrawer()}
function fkey(f){if(!f||!f.closest||!f.closest("#main")||f===document.body)return null;if(f.id)return "#"+f.id;var as=["data-fk","data-amenu","data-msg","data-open","data-pond","data-kpi","data-go","data-page","data-rng","data-tbl","data-df","data-prot"];
 for(var i=0;i<as.length;i++){var v=f.getAttribute(as[i]);if(v!=null)return f.tagName.toLowerCase()+"["+as[i]+'="'+v+'"]'}
 var al=f.getAttribute("aria-label"),hr=f.tagName==="A"?f.getAttribute("href"):null;if(hr)return 'a[href="'+hr.replace(/"/g,"")+'"]';if(al&&al.indexOf('"')<0)return f.tagName.toLowerCase()+'[aria-label="'+al+'"]';return null}
function hcOn(){return document.documentElement.dataset.contrast==="high"}
function footer(){return '<footer class="pgfoot">Species limits are drafts pending expert review. <button type="button" class="linkbtn cbtn" data-contrast-btn aria-pressed="'+hcOn()+'">Accessible colours: '+(hcOn()?"On":"Off")+'</button></footer>'}
function render(force){var f=document.activeElement;closeAM();if(!force&&f&&/INPUT|TEXTAREA|SELECT/.test(f.tagName)&&f.closest("#main"))return;
 var fk=fkey(f),sc=window.scrollY,ks={};$$("[data-keep]").forEach(function(e){ks[e.dataset.keep]=[e.scrollTop,e.scrollLeft]});
 if(f&&f.id==="fparam")f=null;
 $("#main").innerHTML=VIEWS[cur]()+footer();window.scrollTo(0,sc);$$("[data-keep]").forEach(function(e){var s=ks[e.dataset.keep];if(s){e.scrollTop=s[0];e.scrollLeft=s[1]}});
 if(fk){var e2=$("#main "+fk);if(e2&&e2.focus)e2.focus({preventScroll:true})}
 var n=activeAlerts().filter(function(r){var l=recLevel(r.i);return !r.i.recovering&&(l==="critical"||l==="warning")}).length;
 ["#alertCount","#alertCount2"].forEach(function(s){var e=$(s);if(e)e.textContent=n||""});
 fixSvg($("#main"));a11yTables($("#main"));syncTitle()}
var seenAck={};
function ackToast(){P.forEach(function(p){var a=p.farmerAck,k=a?a.at+":"+a.by:"";if(seenAck[p.id]!==undefined&&k&&seenAck[p.id]!==k)toast(p.id+" acknowledged by "+p.farmer+" in the farmer app");seenAck[p.id]=k})}
var MSG0=D.MESSAGES.slice();
function fmtMsg(m){var rd=Core.readAt(m.id)!=null?m.pids.filter(function(x){return x==="PD-103"||x==="PD-142"}).length:0,pd=P.filter(function(x){return x.id===m.pond})[0],
 sc=m.scope==="all"?"All 50 ponds":m.scope==="district"?"District: "+m.district:"Pond "+m.pond+(pd?" ("+pd.district+")":"");
 return {id:m.id,d:m.at<0?-1:0,t:m.type,when:(m.at<0?"Yesterday ":"Today ")+hh(m.at),who:"Admin",scope:sc,n:m.n,text:m.text,sms:"not sent",inapp:"saved for "+m.n+" · "+rd+" read",voice:m.type==="Warning"?"not placed":"—",reply:""}}
function syncMsgs(){var cm=Core.msgs(),o=[];for(var i=cm.length-1;i>=0;i--)o.push(fmtMsg(cm[i]));D.MESSAGES=o.concat(MSG0)}
function clockTxt(){return (Core.live()?"Dhaka time ":"Clock ")+hh(minutes)}
function tick(kind){minutes=Core.now();syncMsgs();evalAll();$("#clock").textContent=clockTxt();
 if(kind!=="tick"){ackToast();render();if(drawerId)renderDrawer();return}
 if(AM.btn)return;
 var f=document.activeElement;if(f&&/INPUT|TEXTAREA|SELECT/.test(f.tagName)&&(f.closest("#main")||f.closest("#drawer")))return;
 if(f&&f!==document.body&&(f.closest("#main")||f.closest("#drawer")||f.closest("#more")))return;
 if(cur!=="messages"&&cur!=="history")render();if(drawerId)renderDrawer()}
function applyUI(){var u=Core.ui(),t=u.theme;if(t&&t!=="dark")t="light";if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;if($("#themeBtn"))setThemeIcon()}}
/* ---------- accessibility helpers ---------- */
var TT={farmers:"Farmers",overview:"Overview",ponds:"Ponds",history:"History",alerts:"Alerts",messages:"Messages",devices:"Devices & field work",species:"Species & thresholds",changelog:"Change log"};
function syncTitle(){var t=TT[cur]||"Ponds";if(cur==="alerts")t+=" ("+activeAlerts().length+")";var fo=AdminSetup.farmerId(),fn=fo&&AdminSetup.farmerById(fo);document.title=(F.sel?F.sel+" – ":fn?fn.name+" – ":"")+t+" – FinSight"}
/* SVG text and pin hit areas are sized in real pixels: --k is the scale from viewBox units to CSS pixels */
function fixSvg(root){$$("svg[data-vbw]",root||document).forEach(function(sv){var rc=sv.getBoundingClientRect(),w=rc.width,vb=(sv.getAttribute("viewBox")||"").split(" "),k=w?w/(+sv.getAttribute("data-vbw")):1;if(sv.classList.contains("map")&&vb.length===4&&rc.height)k=Math.min(w/(+vb[2]),rc.height/(+vb[3]));if(!(k>0))k=1;sv.style.setProperty("--k",k.toFixed(3));
 var hit=window.innerWidth<=767?22:12;$$(".pin-hit",sv).forEach(function(c){c.setAttribute("r",(hit/k).toFixed(1))})})}
function a11yTables(root){$$("table",root||document).forEach(function(t){$$("th",t).forEach(function(th){if(!th.hasAttribute("scope"))th.setAttribute("scope","col")});
 if(!t.querySelector("caption")){var w=t.closest("[aria-label]"),c=document.createElement("caption");c.className="sr";c.textContent=((w&&w.getAttribute("aria-label"))||"Data table").replace(/, scrollable table$/,"");t.insertBefore(c,t.firstChild)}})}
var RT;window.addEventListener("resize",function(){clearTimeout(RT);RT=setTimeout(function(){fixSvg();if(cur==="history")render(true);if(drawerId)renderDrawer()},150)});
/* the map pin that has keyboard focus is redrawn on top of its neighbours so its focus indicator is never covered (WCAG 2.4.11) */
function clearHalo(){$$(".pin-focus").forEach(function(n){n.parentNode.removeChild(n)})}
document.addEventListener("focusin",function(e){var t=e.target;clearHalo();
 var tp=t.closest&&t.closest(".tip");if(tp){tp.classList.remove("dismissed");placeTip(tp)}
 if(t.classList&&t.classList.contains("pin")&&t.ownerSVGElement){var sh=t.querySelector(".shape");if(!sh)return;var NS="http://www.w3.org/2000/svg",g=document.createElementNS(NS,"g"),bb=sh.getBBox(),h=document.createElementNS(NS,"circle");
  g.setAttribute("class","pin-focus");g.setAttribute("transform",t.getAttribute("transform"));g.setAttribute("aria-hidden","true");h.setAttribute("class","halo");h.setAttribute("r",(Math.max(bb.width,bb.height)/2+5).toFixed(1));g.appendChild(h);g.appendChild(sh.cloneNode(true));t.ownerSVGElement.appendChild(g)}});
document.addEventListener("focusout",function(e){if(e.target.classList&&e.target.classList.contains("pin"))clearHalo()});
document.addEventListener("mouseover",function(e){var tp=e.target.closest&&e.target.closest(".tip");if(tp){tp.classList.remove("dismissed");placeTip(tp)}});
/* "More" menu: focus moves in, arrow keys, Home/End, Esc returns focus to the button */
function moreItems(){return $$("#more a,#more button")}
function openMore(){var mo=$("#more");mo.classList.add("on");$("#moreBtn").setAttribute("aria-expanded","true");var i=moreItems()[0];if(i)i.focus()}
function closeMore(ret){var mo=$("#more"),was=mo.classList.contains("on");mo.classList.remove("on");var b=$("#moreBtn");if(b){b.setAttribute("aria-expanded","false");if(ret&&was)b.focus()}}
/* ---------- events ---------- */
document.addEventListener("click",function(e){var t=e.target,el;
 if((el=t.closest("[data-fopen]"))&&(el.tagName==="A"||!t.closest("button,a,input,select"))){e.preventDefault();openFarmer(el,el.dataset.fopen);return}
 if(!t.closest("button,a,input,select")&&(el=t.closest("[data-arow]"))){openFrom(el,el.dataset.arow);return}
 if((el=t.closest("[data-amenu]"))){if(AM.btn===el)closeAM(true);else openAM(el);return}
 if((el=t.closest("[data-amact]"))){var mid=AM.el.dataset.pond,mb=AM.btn;AM.inc=AM.el.dataset.inc;closeAM(false);if(el.dataset.amact==="msg")messageOwner(mid);else if(el.dataset.amact==="ack"){var ap=P.filter(function(x){return x.id===mid})[0],aid=AM.inc,ai=ap.incs.filter(function(x){return x.id===aid})[0];if(ai)reviewInc(ai);else reviewPond(ap);evalPond(ap);toast((ai?ai.id:ap.id)+" reviewed");render(true);if(drawerId)renderDrawer()}else openFrom(mb,mid);return}
 if(AM.btn)closeAM();
 $$(".tip.show").forEach(function(x){if(!x.contains(t))x.classList.remove("show")});
 if((el=t.closest(".tip"))){el.classList.toggle("show");el.classList.remove("dismissed");placeTip(el);return}
 if(t.closest("#drawer .x")||t.id==="scrim"){closeDrawer();return}
 if((el=t.closest("[data-rng]"))){var Rg=RS[el.dataset.rc];Rg.range=el.dataset.rng;if(Rg.range==="custom"&&!Rg.from){Rg.from=isoD(-13);Rg.to=isoD(0)}if(el.dataset.rc==="dr")renderDrawer();else render(true);return}
 if((el=t.closest("[data-tbl]"))){TBL[el.dataset.tbl]=!TBL[el.dataset.tbl];if(el.dataset.tbl==="dr")renderDrawer();else render(true);return}
 if((el=t.closest("[data-kdev]"))){F.dev=el.dataset.kdev;F.state="all";F.prot="all";F.page=1;location.hash="#/ponds";return}
 if((el=t.closest("[data-prot]"))){F.prot=el.dataset.prot;F.state="all";F.dev="all";F.page=1;location.hash="#/ponds";return}
 if((el=t.closest("[data-df]"))){DF.fresh=DF.fresh===el.dataset.df?"all":el.dataset.df;DF.page=1;render(true);return}
 if(t.closest("[data-dfreset]")){DF.fresh="all";DF.district="all";DF.page=1;render(true);return}
 if((el=t.closest("[data-hpage]"))){HP.page=+el.dataset.hpage;render(true);return}
 if((el=t.closest("[data-dpage]"))){DF.page=+el.dataset.dpage;render(true);return}
 if((el=t.closest("[data-ack]"))){var p=P.filter(function(x){return x.id===el.dataset.ack})[0];reviewPond(p);evalPond(p);toast(p.id+" reviewed");render(true);if(drawerId)renderDrawer();return}
 if((el=t.closest("[data-fucall]"))){FU.open=FU.open===el.dataset.fucall?null:el.dataset.fucall;if(drawerId)renderDrawer();return}
 if((el=t.closest("[data-fuout]"))){Core.logCall(el.dataset.finc,el.dataset.fpid,el.dataset.fuout);FU.open=null;toast("Call logged: "+(el.dataset.fuout==="reached"?"Reached":"No answer")+" (simulated, no call was placed). The farmer's own response is shown separately and is unchanged.");render(true);if(drawerId)renderDrawer();return}
 if((el=t.closest("[data-toast]"))){toast(el.dataset.toast);return}
 if((el=t.closest("[data-param]"))){F.param=el.dataset.param;render(true);if(drawerId)renderDrawer();return}
 if(t.closest("[data-clock]")){Core.jumpTo(nowM()<8*60?14*60:5*60+10);return}
 if(t.closest("[data-more]")){F.more=!F.more;render(true);if(drawerId)renderDrawer();return}
 if((el=t.closest("[data-msg]"))){messageOwner(el.dataset.msg);return}
 if((el=t.closest("[data-open]"))){openFrom(el,el.dataset.open);return}
 if((el=t.closest("[data-apage]"))){AP.page=+el.dataset.apage;render(true);return}
 if((el=t.closest("[data-pond]"))){openFrom(el,el.dataset.pond);return}
 if((el=t.closest("[data-kpi]"))){F.state=F.state===el.dataset.kpi&&F.state!=="all"?"all":el.dataset.kpi;F.page=1;if(cur!=="ponds")location.hash="#/ponds";else render(true);return}
 if((el=t.closest("[data-go]"))){F.state=el.dataset.state;F.page=1;location.hash="#/"+el.dataset.go;return}
 if((el=t.closest("[data-page]"))){F.page=+el.dataset.page;F.jump=false;render(true);return}
 if((el=t.closest("#ct button"))){C.type=el.dataset.t;render(true);return}
 if(t.closest("#sendCancel")){C.confirm=false;render(true);return}
 if(t.closest("#send")){send();return}
 if(t.closest("[data-contrast-btn]")){var h=document.documentElement,hn=h.dataset.contrast==="high"?"default":"high";h.dataset.contrast=hn;try{localStorage.setItem("aq-contrast",hn)}catch(_){}document.querySelectorAll("[data-contrast-btn]").forEach(function(b){b.setAttribute("aria-pressed",hn==="high");b.textContent="Accessible colours: "+(hn==="high"?"On":"Off")});toast("Accessible colours "+(hn==="high"?"on":"off"));return}
 if(t.closest("#themeBtn")||t.closest("[data-theme-btn]")){var d=document.documentElement,n=d.dataset.theme==="dark"?"light":"dark";d.dataset.theme=n;try{localStorage.setItem("pg-theme",n)}catch(_){}Core.setUI({theme:n});setThemeIcon();closeMore();return}
 if(t.closest("#railToggle")){setRail(!$("#rail").classList.contains("open"));return}
 if(t.closest("#moreBtn")){if($("#more").classList.contains("on"))closeMore(true);else openMore();return}
 if(!t.closest("#more"))closeMore()});
document.addEventListener("change",function(e){var t=e.target;
 if(t.id==="fst"){F.state=t.value;F.page=1;render(true)}
 if(t.id==="fsp"){F.species=t.value;F.page=1;render(true)}
 if(t.id==="fd"){F.district=t.value;F.page=1;render(true)}
 if(t.id==="fsort"){F.sort=t.value;F.page=1;render(true)}
 if(t.id==="fparam"){F.param=t.value;render(true);if(drawerId)renderDrawer()}
 if(t.id==="fdv"){F.dev=t.value;F.page=1;render(true)}
 if(t.id==="fpr"){F.prot=t.value;F.page=1;render(true)}
 var hm={hp:"pond",hd:"district",hs:"species",hpar:"param",hst:"state"};if(hm[t.id]){HF[hm[t.id]]=t.value;HP.page=1;render(true)}
 var am={aft:"type",afl:"level",afd:"district",afs:"species"};if(am[t.id]){AF[am[t.id]]=t.value;render(true)}
 if(t.id==="dfd"){DF.district=t.value;DF.page=1;render(true)}
 if(t.id==="mft"){MF.type=t.value;render(true)}if(t.id==="mfd"){MF.district=t.value;render(true)}
 if(t.dataset&&t.dataset.rc&&t.dataset.end){RS[t.dataset.rc][t.dataset.end]=t.value;if(t.dataset.rc==="dr")renderDrawer();else render(true)}
 if(t.id==="cs"){C.scope=t.value;render(true)}if(t.id==="cp"){C.pond=t.value;render(true)}if(t.id==="cd"){C.district=t.value;render(true)}});
var qT;
document.addEventListener("input",function(e){var t=e.target;
 if(t.id==="topq"&&cur==="ponds"){F.q=t.value;F.page=1;clearTimeout(qT);var v=t.value;qT=setTimeout(function(){var q=$("#topq");if(q&&q.value===v)render(true)},180)}
 if(t.id==="cx"){C.text=t.value;var s=$(".sms");if(s)s.textContent="[Message from Admin] "+(t.value||"…")}});
document.addEventListener("keydown",function(e){
 if((e.key==="Enter"||e.key===" ")&&e.target.dataset&&e.target.dataset.arow){e.preventDefault();openFrom(e.target,e.target.dataset.arow);return}
 if(AM.btn){var inm=e.target.closest&&e.target.closest("#amenu");
  if(e.key==="Escape"){e.preventDefault();closeAM(true);return}
  if(inm){var its=amItems(),ix=its.indexOf(e.target);
   if(e.key==="ArrowDown"){e.preventDefault();its[(ix+1)%its.length].focus()}
   else if(e.key==="ArrowUp"){e.preventDefault();its[(ix-1+its.length)%its.length].focus()}
   else if(e.key==="Home"){e.preventDefault();its[0].focus()}
   else if(e.key==="End"){e.preventDefault();its[its.length-1].focus()}
   else if(e.key==="Tab")closeAM(true)}}
 else if((e.key==="ArrowDown"||e.key==="ArrowUp")&&e.target.closest&&e.target.closest("[data-amenu]")){e.preventDefault();openAM(e.target.closest("[data-amenu]"),e.key==="ArrowUp")}
 if(e.key==="Escape"){var mon=$("#more").classList.contains("on"),tpo=$$(".tip.show,.tip:hover,.tip:focus");
  if(mon){e.preventDefault();closeMore(true)}
  else if(tpo.length){$$(".tip").forEach(function(x){x.classList.remove("show");x.classList.add("dismissed")})}
  else if(drawerId){e.preventDefault();closeDrawer()}
  if($("#toast").classList.contains("on"))hideToast()}
 if($("#more").classList.contains("on")&&e.target.closest&&e.target.closest("#more")){var its=moreItems(),ix=its.indexOf(e.target);
  if(e.key==="ArrowDown"){e.preventDefault();its[(ix+1)%its.length].focus()}
  else if(e.key==="ArrowUp"){e.preventDefault();its[(ix-1+its.length)%its.length].focus()}
  else if(e.key==="Home"){e.preventDefault();its[0].focus()}
  else if(e.key==="End"){e.preventDefault();its[its.length-1].focus()}
  else if(e.key==="Tab")closeMore()}
 if(e.key==="Tab"&&drawerId)trapTab(e);
 if(e.target.id==="topq"&&e.key==="Enter"){F.q=e.target.value;F.page=1;F.state="all";F.sel=null;if(cur==="ponds")render(true);else location.hash="#/ponds"}
 if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("pin")){e.preventDefault();openFrom(e.target,e.target.dataset.pond)}});
function messageOwner(id){var p=P.filter(function(x){return x.id===id})[0];if(!p)return;
 var tpl={critical:"আপনার পুকুরে ("+id+") অক্সিজেন খুব কম। এখনই এয়ারেটর চালু করুন এবং খাবার বন্ধ রাখুন।",
  warning:phOK(p.r.ph)?"আপনার পুকুরে ("+id+") অক্সিজেন কম। এয়ারেটর চালু করুন এবং খাবার বন্ধ রাখুন।":"আপনার পুকুরের ("+id+") পানির pH স্বাভাবিকের বাইরে। রাসায়নিক দেবেন না; মৎস্য কর্মকর্তার সাথে যোগাযোগ করুন।",
  watch:"আপনার পুকুরে ("+id+") অক্সিজেন কমে আসছে। এয়ারেটর প্রস্তুত রাখুন।",
  device:p.tamper?"আপনার পুকুরের ("+id+") যন্ত্র নাড়ানো বা খোলা হয়েছে বলে সংকেত এসেছে। পাড়ে গিয়ে দেখুন; টেকনিশিয়ান যোগাযোগ করবেন।":"আপনার পুকুরের ("+id+") যন্ত্র পরীক্ষার জন্য টেকনিশিয়ান যোগাযোগ করবেন।",
  offline:"আপনার পুকুরের ("+id+") যন্ত্র প্রায় ৩০ মিনিটের বেশি সময় ধরে তথ্য পাঠাচ্ছে না। বিদ্যুৎ ও নেটওয়ার্ক পরীক্ষা করুন; টেকনিশিয়ান যোগাযোগ করবেন।"};
 C.scope="pond";C.pond=id;C.type=(p.state==="critical"||p.state==="warning")?"Warning":(p.state==="device"||p.offline)?"Device visit":"Advice";C.text=tpl[p.state]||"";
 pendingTop=true;toast("Message to "+p.farmer+" is ready to review. Nothing is sent yet.");
 if(location.hash==="#/messages")route();else location.hash="#/messages"}
function send(){if(!C.text.trim()){toast("Write a message first");$("#cx").focus();return}var rc=recipients();
 if(!(C.confirm&&C.ck===ckey())){C.confirm=true;C.ck=ckey();render(true);return}C.confirm=false;
 Core.sendMessage({scope:C.scope,pond:C.pond,district:C.district,type:C.type,text:C.text});
 C.text="";toast("Message saved for "+rc.length+" pond"+(rc.length===1?"":"s")+" in the app. SMS and voice calls are not connected.");render(true)}
window.addEventListener("hashchange",route);
window.addEventListener("resize",function(){closeAM()});
window.addEventListener("scroll",function(){if(AM.btn&&Date.now()-AM.t>300)closeAM()},true);   /* the 300 ms guard ignores the scroll event that follows scrolling the button into view */
try{var th=localStorage.getItem("pg-theme");document.documentElement.dataset.theme=th==="dark"?"dark":"light"}catch(_){document.documentElement.dataset.theme="light"}
try{var hc=localStorage.getItem("aq-contrast");document.documentElement.dataset.contrast=(hc==="high"||hc==="default")?hc:(window.matchMedia&&matchMedia("(prefers-contrast: more)").matches?"high":"default")}catch(_){document.documentElement.dataset.contrast="default"}
applyUI();buildChrome();AdminSetup.init({esc:esc,ic:ic,head:head,banner:banner,chip:chip,ST:ST,fchip:fchip,fresh:fresh,fmtAge:fmtAge,recLevel:recLevel,toast:toast,render:function(f){render(f);if(drawerId)renderDrawer()}});syncMsgs();evalAll();$("#clock").textContent=clockTxt();route();Core.subscribe(function(k){if(k==="quiet")return;if(k==="ui"){applyUI();return}tick(k)});Core.startTicker(1000);
window.PG.debug={evalAll:evalAll,hist:function(pid,key,range){return buildPts(pById(pid),key,rinfo({range:range}))},obs24:function(pid){return obs24(pById(pid))},coverage:function(pid){var q=pById(pid);return {cov:q.cov,slots:slots24(q),n:obs24(q).length}},filterCount:function(st){var o=F.state;F.state=st;var n=filteredRows().length;F.state=o;return n},counts:counts,alertIds:function(){return activeAlerts().map(function(r){return r.i.id})},offlineDevices:offlineDevices,needAttention:function(){return P.filter(function(p){return attnLevel(p)!==null}).length},state:function(id){var p=P.filter(function(x){return x.id===id})[0];return p?{state:p.state,water:p.water,lastKnown:p.water,offline:!!p.offline,lastObs:p.lastObs,r:p.r,seen:p.nodes[0].seen,batt:p.nodes[0].batt,tamper:p.tamper,ack:p.ack,reviewed:p.ack,farmerSeen:(p.incs||[]).length>0&&p.incs.every(function(i){return !!Core.incAckOf(i)&&!Core.incEscalated(i)}),inc:(p.incs||[]).map(function(x){return x.id}),needAck:(p.needAck||[]).length,recovering:!!p.recovering,since:p.since}:null}};
})();
