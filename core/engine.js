/* FinSight shared monitoring engine. Pure logic, no DOM. Used by the admin dashboard and the farmer app so both derive
   water status, incidents (with IDs), recovery, device state and thresholds from ONE implementation.
   Needs core/sim-core.js (window.FinSightCore) loaded first. Extracted unchanged from the farmer app (v21.x). */
/* ======================= ENGINE (pure logic, no DOM) =======================
   Time is absolute minutes: 0 = today 00:00 of the simulated day, negative = earlier days.
   Hub and satellites each have their own reading grid (every 15 min), outages, battery and tamper events.
   Observations are DETERMINISTIC functions of (pond, unit, time) plus a persisted scenario log that only ever
   APPENDS new observations/events from "now" forward. Nothing before the moment a scenario is applied is rewritten.
   Incidents are derived from the observations, so they are persistent, have unique IDs and lifecycle timestamps. */
var DAY=1440,STEP=15,SPAN_DAYS=30;
/* POLICIES (all UNVALIDATED, pending BFRI / fisheries / engineering review)
   - Recovery: a water incident is resolved only after CONFIRM_N consecutive normal readings AND at least CONFIRM_MIN minutes since the first normal reading
     (4 readings = about 1 hour at the 15-minute grid). Until then it is shown as "Recovering". A bad reading inside the window continues the SAME incident.
   - Recovery and gaps (V21): readings that are missing never count towards recovery. If two consecutive readings are more than GAP_MAX (30 min) apart, the confirmation count restarts from zero
     when data returns (readings from before the gap are discarded). While the data is stale (no reading for over 30 min) confirmation is paused: stale data cannot confirm recovery.
     Two times are stored: returnedAt (first normal reading of the confirming run) and confirmedAt (the reading that completed the run). The incident is open until confirmedAt.
   - Satellite vs hub (V21): a gradual, steady difference is a possible real difference across the pond; a sudden jump, a flat-lined reading or a physically impossible value is a possible faulty sensor. Impossible values are ignored for status.
   - Several units: the hub is the primary source (oxygen, pH, temperature, EC). Satellites add temperature and EC points. A fresh unit (reading within NODE_FRESH minutes)
     counts. If ANY fresh unit's temperature is outside the species range, the pond temperature status is raised (Watch). Oxygen and pH come from the hub only.
   - Disagreement: if a satellite and the hub differ by more than TEMP_TOL (temperature) or EC_TOL (EC), a "Check sensors" device incident is opened for that satellite. EC itself has no set range. */
var CONFIRM_N=4,CONFIRM_MIN=45,NODE_FRESH=30,TEMP_TOL=2,EC_TOL=60;
/* V21 placeholders (all UNVALIDATED): GAP_MAX = silence longer than this between two readings is a gap (same 30 min as the "offline" rule).
   Sensor-fault tests on a satellite: JUMP_T / JUMP_EC = change between two consecutive readings while the hub did not move by half as much; FLAT_N = this many identical
   consecutive temperature+EC readings; PHYS_T / PHYS_EC = physically possible range (a reading outside it is ignored for status); STEADY_N = this many readings above tolerance, with no jump, count as a real, gradual difference. */
var GAP_MAX=30,JUMP_T=3,JUMP_EC=150,FLAT_N=8,STEADY_N=4,PHYS_T=[0,45],PHYS_EC=[0,5000];
function implaus(o){return o.t<PHYS_T[0]||o.t>PHYS_T[1]||o.ec<PHYS_EC[0]||o.ec>PHYS_EC[1]}
/* fixed simulation epoch: simulated minute 0 = 2026-06-14 00:00 (Bangladesh local clock). Incident IDs and every displayed date derive from it, so they never depend on the real date. */
var EPOCH_MS=Date.UTC(2026,10,26);
/* absolute time: the core adds the number of whole days the clock has wrapped, so an incident ID or a date never changes when the demo day rolls over */
function absOf(m){var C=window.FinSightCore;return C&&C.absMin?C.absMin(m):m}
function isoOf(m){return new Date(EPOCH_MS+Math.round(absOf(m))*60000).toISOString().slice(0,16)}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function r1(x){return Math.round(x*10)/10}
function cosd(h,peak){return Math.cos(2*Math.PI*(h-peak)/24)}
function dayOf(m){return Math.floor(m/DAY)}
function todOf(m){return ((Math.round(m)%DAY)+DAY)%DAY}
/* --- species-derived limits: strictest-species rule as in the admin evalPond, plus pH and temperature intersections --- */
function parseRange(s){var a=String(s).split("–");return [+a[0],+a[1]]}
function stockMain(stock){return stock.filter(function(x){return x.role==="main"})}
function profileOf(stock,SPX){
 var mains=stockMain(stock).map(function(x){return {k:x.sp,s:SPX[x.sp]}});
 function maxBy(f){var v=-1e9;mains.forEach(function(m){v=Math.max(v,f(m.s))});return {v:v,by:mains.filter(function(m){return f(m.s)===v}).map(function(m){return m.k})}}
 function minBy(f){var v=1e9;mains.forEach(function(m){v=Math.min(v,f(m.s))});return {v:v,by:mains.filter(function(m){return f(m.s)===v}).map(function(m){return m.k})}}
 var w=maxBy(function(s){return s.warn}),c=maxBy(function(s){return s.crit}),
  pl=maxBy(function(s){return parseRange(s.ph)[0]}),ph=minBy(function(s){return parseRange(s.ph)[1]}),
  tl=maxBy(function(s){return parseRange(s.t)[0]}),th=minBy(function(s){return parseRange(s.t)[1]});
 return {warn:w.v,warnBy:w.by,crit:c.v,critBy:c.by,phLo:pl.v,phLoBy:pl.by,phHi:ph.v,phHiBy:ph.by,
  t:tl.v<=th.v?[tl.v,th.v]:null,tLoBy:tl.by,tHiBy:th.by,minors:stock.filter(function(x){return x.role!=="main"}).map(function(x){return x.sp})}}
/* --- levels for one hub reading: 3 critical, 2 warning, 1 watch. EC is never judged. --- */
var KEYS=["do","ph:low","ph:high","t:high","t:low"],KCODE={"do":"DO","ph:low":"PHL","ph:high":"PHH","t:high":"TH","t:low":"TL"};
function levelsOf(r,pr){var o={};
 if(r["do"]<pr.crit)o["do"]=3;else if(r["do"]<pr.warn)o["do"]=2;else if(r["do"]-pr.warn<.6)o["do"]=1;
 if(r.ph<pr.phLo)o["ph:low"]=2;else if(r.ph>pr.phHi)o["ph:high"]=2;
 if(pr.t){if(r.t>pr.t[1])o["t:high"]=1;else if(r.t<pr.t[0])o["t:low"]=1}
 return o}
var LVN={3:"critical",2:"warning",1:"watch"};
function worstLevel(o){var m=0;for(var k in o)m=Math.max(m,o[k]);return m}
/* --- simulation definitions (seeded, clearly simulated). Episodes shift the base series; outages remove readings. --- */
var SIMDEF={
 "PD-103":{doTrend:2.0,dT:-.9,phOn:-DAY+13*60+30,phAmt:1.6,
  eps:[{a:-6*DAY+255,b:-6*DAY+370,d:{"do":-4.2},resp:{k:"handling",dt:9}},
       {a:-11*DAY+900,b:-11*DAY+1060,d:{ph:1.35},resp:{k:"sensor",dt:55}},
       {a:-19*DAY+270,b:-19*DAY+360,d:{"do":-2.6},resp:{k:"handling",dt:14}}],
  skip:{H1003:[-2*DAY+510,-9*DAY+735,-13*DAY+300,-22*DAY+840,-26*DAY+60],S2007:[-DAY+400,-4*DAY+900]},
  out:{H1003:[[-5*DAY+1100,-5*DAY+1160],[-16*DAY+300,-16*DAY+385]]},
  dev:[{u:"S2007",type:"batt",t0:-8*DAY+660,t1:-7*DAY+600,pct:17,resp:{k:"caretaker",dt:35}},
       {u:"H1003",type:"tamper",k:"opened",t0:-14*DAY+1245,t1:-14*DAY+1420,resp:{k:"handling",dt:22}}]},
 "PD-142":{doTrend:0,dT:-1.3,
  eps:[{a:-4*DAY+270,b:-4*DAY+340,d:{"do":-2.4},resp:{k:"handling",dt:12}},
       {a:-9*DAY+840,b:-9*DAY+990,d:{ph:1.1},resp:{k:"sensor",dt:30}}],
  skip:{H1042:[-3*DAY+555,-12*DAY+1005,-20*DAY+120],S2124:[-DAY+300],S2125:[-6*DAY+700,-2*DAY+60]},
  out:{H1042:[[-2*DAY+130,-2*DAY+205]],S2125:[[-5*DAY+540,-5*DAY+930]]},
  dev:[{u:"H1042",type:"tamper",k:"gps",t0:298,t1:null,resp:null},
       {u:"S2124",type:"tamper",k:"moved",t0:-17*DAY+720,t1:-17*DAY+800,resp:{k:"caretaker",dt:18}}]}};
/* --- per-unit grid phase so the preview opens on the same "last reading X min ago" values as V18 --- */
function phaseOf(u){return ((310-u.seen)%STEP+STEP)%STEP}
/* --- core --- */
function Sim(D,SPX,MIXES,state){
 this.D=D;this.SPX=SPX;this.MIXES=MIXES;this.st=state; // state: {clock,adv,slog,mixPrev}
 this.cache={};
}
Sim.prototype.now=function(){return window.FinSightCore.now()};
Sim.prototype.sig=function(){return window.FinSightCore.sig()+"|"+(this.st.mixLog||[]).length};
Sim.prototype.mixAt=function(p,t){var ml=this.st.mixLog||[],m=null;for(var i=0;i<ml.length;i++){var g=ml[i];if(g.pid===p.id&&g.t0<t)m=g}return m};
Sim.prototype.stockOf=function(p,t){var g=this.mixAt(p,t==null?this.now():t);
 if(g){var m=this.MIXES.filter(function(x){return x.id===g.mix})[0];
  if(m){var s=m.main.map(function(k){return {sp:k,role:"main",pct:Math.round(100/m.main.length)}});(m.minor||[]).forEach(function(k){s.push({sp:k,role:"minor",pct:5})});return s}}
 return p.stock};
Sim.prototype.mixName=function(p,t){var g=this.mixAt(p,t==null?this.now():t);if(g){var m=this.MIXES.filter(function(x){return x.id===g.mix})[0];if(m)return m.name}return p.mixName};
/* The threshold profile (mix + limits) in effect at time t. Stored as a snapshot per time range (st.baseProf for the original mix, st.mixLog entries for later changes), never recomputed from the current table. */
Sim.prototype.profile=function(p,t){var g=this.mixAt(p,t==null?this.now():t);
 if(g&&g.prof)return g.prof;
 this.st.baseProf=this.st.baseProf||{};if(!this.st.baseProf[p.id])this.st.baseProf[p.id]=profileOf(p.stock,this.SPX);return this.st.baseProf[p.id]};
Sim.prototype.profileSegments=function(p,from,to){var ml=(this.st.mixLog||[]).filter(function(g){return g.pid===p.id}).sort(function(a,b){return a.t0-b.t0}),cuts=[from],i,seg=[];
 ml.forEach(function(g){if(g.t0>from&&g.t0<to)cuts.push(g.t0)});cuts.push(to);
 for(i=0;i<cuts.length-1;i++){var a=cuts[i],b=cuts[i+1];seg.push({a:a,b:b,prof:this.profile(p,a+1),name:this.mixName(p,a+1),change:i>0})}
 return seg};
Sim.prototype.unit=function(p,uid){return p.nodes.filter(function(n){return n.id===uid})[0]};
/* outage / skip tests, including scenario silences */
Sim.prototype.silent=function(p,u,t){var sd=SIMDEF[p.id]||{},i,a;
 /* seeded stories: a hub whose data says it last reported more than 20 min before the demo day began has been silent since then (until a scenario resumes it) */
 var hb=p.nodes[0];if(hb.seen>20){var C0=window.FinSightCore,t0=C0.T0-hb.seen-C0.dayBase()*DAY;if(t>t0&&!this.resumedAfter(p,u,t0,t))return true}
 a=(sd.out||{})[u.id]||[];for(i=0;i<a.length;i++)if(t>=a[i][0]&&t<=a[i][1])return true;
 a=(sd.skip||{})[u.id]||[];for(i=0;i<a.length;i++)if(Math.abs(t-a[i])<STEP/2)return true;
 var sl=this.st.slog;for(i=0;i<sl.length;i++){var g=sl[i];if(g.type==="stopat"&&g.pid===p.id&&g.u===u.id&&t>g.t){var back=false;for(var j=0;j<sl.length;j++){var q=sl[j];if(q.type==="resume"&&q.pid===p.id&&q.u===u.id&&q.t>g.t&&q.t<t){back=true;break}}if(!back)return true}}
 return false};
Sim.prototype.resumedAfter=function(p,u,t0,t){var sl=this.st.slog;for(var j=0;j<sl.length;j++){var q=sl[j];if(q.type==="resume"&&q.pid===p.id&&q.u===u.id&&q.t>t0&&q.t<t)return true}return false};
/* readings come from the shared core (same formula and same status rules as the admin dashboard) */
Sim.prototype.baseRead=function(p,t){return window.FinSightCore.baseReading(p,t)};
/* observation of the HUB at grid time t (null = no reading). Scenario water segments only override times they cover. */
/* ---- every device has its own four sensors; the POND value is the average of the devices that reported ----
   devVals = one device's reading (its own offset, its own scenario, sensor drift). popSnap = which devices count at time t and their average:
   a device that is silent at t, or whose value is physically impossible, is left out and the snapshot says how many contributed. */
Sim.prototype.devVals=function(p,u,t,raw){var C=window.FinSightCore,v=C.devReading(p,u,t,true),k;
 this.st.slog.forEach(function(g){if(g.type==="satdrift"&&g.pid===p.id&&g.u===u.id&&t>g.t0){var m=g.mode||"step",w=clamp((t-g.t0)/(g.dur||240),0,1);
  if(m==="ramp"){v.t+=g.dT*w;v.ec+=g.dEC*w}else if(m==="flat"){v.t=g.ft;v.ec=g.fe}else if(m==="bad"){v.t=g.bt}else{v.t+=g.dT;v.ec+=g.dEC}}});
 if(raw)return v;return {"do":Math.max(.2,r1(v["do"])),ph:r1(v.ph),t:r1(v.t),ec:Math.round(v.ec)}};
Sim.prototype.popSnap=function(p,t){var self=this,sum={"do":0,ph:0,t:0,ec:0},n=0,devs=[];
 p.nodes.forEach(function(u){var d={id:u.id,name:u.name,side:u.side,in:false,why:null,r:null};
  if(self.silent(p,u,t))d.why="offline";
  else{var v=self.devVals(p,u,t,true),o={"do":Math.max(.2,r1(v["do"])),ph:r1(v.ph),t:r1(v.t),ec:Math.round(v.ec)};d.r=o;
   if(implaus(o))d.why="sensor";else{d.in=true;n++;for(var k in sum)sum[k]+=v[k]}}
  devs.push(d)});
 if(!n)return {r:null,n:0,total:p.nodes.length,devs:devs};
 return {r:{"do":Math.max(.2,r1(sum["do"]/n)),ph:r1(sum.ph/n),t:r1(sum.t/n),ec:Math.round(sum.ec/n)},n:n,total:p.nodes.length,devs:devs}};
Sim.prototype.hubVals=function(p,t){var s=this.popSnap(p,t);return s.r};
Sim.prototype.hubObs=function(p,t){if(t>this.now())return null;return this.popSnap(p,t).r};
Sim.prototype.gridTimes=function(u,from,to){var ph=phaseOf(u),a=Math.ceil((from-ph)/STEP)*STEP+ph,o=[];for(var t=a;t<=to;t+=STEP)o.push(t);return o};
/* ponds with a seeded 30-day story keep the full window; the other ponds use 10 days so 50 ponds stay cheap. The same rule runs in both apps, so incident IDs match. */
Sim.prototype.spanDays=function(p){return SIMDEF[p.id]?SPAN_DAYS:10};
Sim.prototype.presentTimes=function(p,u,from){var self=this,to=this.now(),f=from==null?to-this.spanDays(p)*DAY:from;
 return this.gridTimes(u,f,to).filter(function(t){return !self.silent(p,u,t)})};
Sim.prototype.silentExtra=function(p,u,t){var sd=SIMDEF[p.id]||{},i,a=(sd.out||{})[u.id]||[];for(i=0;i<a.length;i++)if(t>=a[i][0]&&t<=a[i][1])return true;return false};
Sim.prototype.hubSeries=function(p,from){var self=this,hub=p.nodes[0],o=[],to=this.now(),f=from==null?to-this.spanDays(p)*DAY:from;
 this.gridTimes(hub,f,to).forEach(function(t){var r=self.hubObs(p,t);if(r)o.push({t:t,r:r})});return o};
/* ---- shared history statistics: ONE series for both apps ----
   Every number the admin history and the farmer charts show for a pond comes from the same hub observations (15-minute grid, minus the periods the hub was silent).
   stats(p,key,a,b) = count, min, max and average of the observations with a <= t < b. Complete past days are cached once per pond (all four parameters together),
   so a day, a week or a year all aggregate the same underlying readings and agree exactly. */
var HKEYS=["do","ph","t","ec"];
function newAcc(){var o={n:0},i;for(i=0;i<4;i++)o[HKEYS[i]]={s:0,mn:1e9,mx:-1e9};return o}
function addAcc(a,r){var i,k,v;a.n++;for(i=0;i<4;i++){k=HKEYS[i];v=r[k];a[k].s+=v;if(v<a[k].mn)a[k].mn=v;if(v>a[k].mx)a[k].mx=v}}
function mergeAcc(a,b){var i,k;if(!b.n)return;a.n+=b.n;for(i=0;i<4;i++){k=HKEYS[i];a[k].s+=b[k].s;if(b[k].mn<a[k].mn)a[k].mn=b[k].mn;if(b[k].mx>a[k].mx)a[k].mx=b[k].mx}}
Sim.prototype.accRaw=function(p,a,b){var self=this,acc=newAcc(),hub=p.nodes[0];
 this.gridTimes(hub,a,b-1).forEach(function(t){var r=self.hubObs(p,t);if(r)addAcc(acc,r)});return acc};
Sim.prototype.accDay=function(p,d){var sg=this.sig();if(this._hsg!==sg){this._hsg=sg;this._hd={}}var k=p.id+"|"+d,c=this._hd[k];if(c)return c;
 c=this.accRaw(p,d*DAY,(d+1)*DAY);this._hd[k]=c;return c};
Sim.prototype.accRange=function(p,a,b){var acc=newAcc(),now=this.now(),d=Math.floor(a/DAY),d1=Math.floor((b-1)/DAY),x,s,e;
 for(x=d;x<=d1;x++){s=Math.max(a,x*DAY);e=Math.min(b,(x+1)*DAY);
  if(s===x*DAY&&e===(x+1)*DAY&&e<=now)mergeAcc(acc,this.accDay(p,x));else mergeAcc(acc,this.accRaw(p,s,e))}
 return acc};
Sim.prototype.stats=function(p,key,a,b){var c=this.accRange(p,a,b),q=c[key];return c.n?{n:c.n,min:q.mn,max:q.mx,avg:q.s/c.n}:{n:0,min:null,max:null,avg:null}};
/* buckets of length bk (minutes) from a: [{t,n,min,max,avg}] */
Sim.prototype.statSeries=function(p,key,a,b,bk){var o=[],t,e,s;for(t=a;t<b;t+=bk){e=Math.min(t+bk,b);s=this.stats(p,key,t,e);s.t=t;o.push(s)}return o};
/* satellite observation (temperature and EC). Follows the hub's scenario values plus a fixed per-unit offset; a "satdrift" scenario entry adds an offset from its start time forward only. */
Sim.prototype.satObs=function(p,u,t){var o=this.devVals(p,u,t);return {t:o.t,ec:o.ec}};
/* device events: seeded + scenario, per unit. state at "now" */
Sim.prototype.devEvents=function(p){var sd=SIMDEF[p.id]||{},o=(sd.dev||[]).map(function(e){return e}),sl=this.st.slog;
 /* the tamper record that comes with the pond data is a device event too, so the device list, the counts and the incidents all see it */
 var bt=window.FinSightCore.baseTamper(p.id);if(bt&&!o.some(function(e){return e.u===p.nodes[0].id&&e.type==="tamper"&&e.t1==null}))o.push({u:p.nodes[0].id,type:"tamper",k:bt.k,t0:bt.t0-window.FinSightCore.dayBase()*DAY,t1:null,resp:null});
 sl.forEach(function(g){if(g.type==="dev"&&g.pid===p.id)o.push({u:g.u,type:g.dtype,k:g.k,pct:g.pct,t0:g.t0,t1:null,resp:null,seedFlag:true})});
 // scenario "device OK": closes events
 var closes=sl.filter(function(g){return g.type==="devclose"&&g.pid===p.id});
 return o.map(function(e){var t1=e.t1;closes.forEach(function(c){if((c.u==="*"||c.u===e.u)&&e.t0<=c.t&&(t1==null||t1>c.t))t1=c.t});return {u:e.u,type:e.type,k:e.k,pct:e.pct,t0:e.t0,t1:t1,resp:e.resp,seed:!!e.resp||!!e.seedFlag}})};
Sim.prototype.unitState=function(p,u){var now=this.now(),pr=this.presentTimes(p,u,now-this.spanDays(p)*DAY),lr=pr.length?pr[pr.length-1]:null,seen=lr==null?9999:now-lr,
 ev=this.devEvents(p).filter(function(e){return e.u===u.id&&e.t0<=now&&(e.t1==null||e.t1>now)}),
 bt=ev.filter(function(e){return e.type==="batt"})[0],tm=ev.filter(function(e){return e.type==="tamper"})[0],
 batt=bt?bt.pct:(u.role==="hub"&&this.st.slog.some(function(g){return g.type==="devclose"&&g.pid===p.id&&g.t<=now})?Math.max(u.batt,80):u.batt),st=seen>30?"offline":(batt<20||tm)?"device":"ok",
 fr=seen<=20?"fresh":seen<=30?"delayed":"stale";
 return {u:u,id:u.id,role:u.role,lr:lr,seen:seen,batt:batt,sig:u.sig,tamper:tm?{k:tm.k,min:now-tm.t0,t0:tm.t0}:null,st:st,fr:fr,
  obs:u.role==="hub"?null:(lr==null?null:this.satObs(p,u,lr)),dev:lr==null?null:this.devVals(p,u,lr)}};
/* --- incidents --- */
function incId(p,code,start){return "INC-"+p.id.replace("PD-","")+"-"+code+"-"+isoOf(start).replace(/[-:]/g,"")}
Sim.prototype.incidents=function(p){var sg=this.sig(),key=p.id;if(this._sg!==sg){this._sg=sg;this.cache={}}var self=this;if(this.cache[key])return this.cache[key];
 var obs=this.hubSeries(p),list=[],sd=SIMDEF[p.id]||{},now=this.now(),hubU=p.nodes[0];
 /* generic tracker: opens on the first abnormal point, escalates, and resolves only after CONFIRM_N normal points spanning CONFIRM_MIN minutes */
 function track(pts,mk){var cur=null,clear=0,firstClear=null,prevT=null;
  pts.forEach(function(o){
   if(prevT!=null&&o.t-prevT>GAP_MAX&&cur&&clear>0){cur.evs.push({t:o.t,type:"restart",gap:Math.round(o.t-prevT),had:clear});clear=0;firstClear=null;cur.recovering=false;cur.paused=false}
   prevT=o.t;
   if(o.lv>0){if(!cur){cur=mk(o);list.push(cur)}
    else{if(o.lv>cur.peak){cur.peak=o.lv;cur.evs.push({t:o.t,type:"escalated",lv:o.lv})}cur.lvNow=o.lv;if(o.src&&cur.src&&cur.src.indexOf(o.src)<0)cur.src.push(o.src)}
    if(o.dT!=null)cur.dT=Math.max(cur.dT||0,o.dT);if(o.dE!=null)cur.dE=Math.max(cur.dE||0,o.dE);
    if(o.fl){cur.fl=cur.fl||{};for(var q in o.fl)if(o.fl[q])cur.fl[q]=true}if(o.tol)cur.nTol=(cur.nTol||0)+1;
    cur.end=null;cur.returnedAt=null;cur.recovering=false;cur.paused=false;clear=0;firstClear=null}
   else if(cur){clear++;if(clear===1)firstClear=o.t;
    if(clear>=CONFIRM_N&&o.t-firstClear>=CONFIRM_MIN){cur.end=firstClear;cur.returnedAt=firstClear;cur.confirmedAt=o.t;cur.recovering=false;cur.paused=false;cur=null;clear=0;firstClear=null}
    else{cur.recovering=true;cur.clearFrom=firstClear;cur.returnedAt=firstClear;cur.clearN=clear}}});
  if(cur&&cur.recovering&&prevT!=null&&now-prevT>GAP_MAX)cur.paused=true}
 // oxygen and pH: hub only
 ["do","ph:low","ph:high"].forEach(function(K){
  track(obs.map(function(o){return {t:o.t,lv:levelsOf(o.r,self.profile(p,o.t))[K]||0}}),function(o){return {id:incId(p,KCODE[K],o.t),pid:p.id,kind:"water",key:K,start:o.t,peak:o.lv,lvNow:o.lv,end:null,evs:[{t:o.t,type:"opened",lv:o.lv}]}})});
 // temperature and sensor agreement: every unit with a fresh reading counts (hub primary, satellites additional points)
 var pt={},ix={},val={},all=[];
 p.nodes.forEach(function(u){pt[u.id]=self.presentTimes(p,u);ix[u.id]=-1;pt[u.id].forEach(function(t){all.push(t)})});
 all.sort(function(a,b){return a-b});all=all.filter(function(t,i){return i===0||t!==all[i-1]});
 function v(u,t){var k=u.id+"|"+t;if(!val[k]){val[k]=self.satObs(p,u,t)}return val[k]}
 var hiPts=[],loPts=[],dis={},prevS={};
 all.forEach(function(T){var fresh=[],pr=self.profile(p,T);
  p.nodes.forEach(function(u){var a=pt[u.id];while(ix[u.id]+1<a.length&&a[ix[u.id]+1]<=T)ix[u.id]++;var i=ix[u.id];if(i>=0&&T-a[i]<=NODE_FRESH){var o=v(u,a[i]);if(o)fresh.push({u:u,rt:a[i],t:o.t,ec:o.ec,bad:u.role!=="hub"&&implaus(o)})}});
  var hi=0,lo=0,sh=[],sl=[];if(false&&pr.t)fresh.forEach(function(f){if(f.bad)return;if(f.t>pr.t[1]){hi=1;sh.push(f.u.role==="hub"?"hub":f.u.id)}else if(f.t<pr.t[0]){lo=1;sl.push(f.u.role==="hub"?"hub":f.u.id)}});
  hiPts.push({t:T,lv:hi,src:sh[0]});loPts.push({t:T,lv:lo,src:sl[0]});
  var hf=fresh.filter(function(f){return f.u.role==="hub"})[0];
  p.nodes.forEach(function(u){if(u.role==="hub")return;var sf=fresh.filter(function(f){return f.u===u})[0];if(!sf)return;
   var ps=prevS[u.id];
   if(!ps||ps.rt!==sf.rt){var jump=false,run=1;
    if(ps&&sf.rt-ps.rt<=GAP_MAX){var ds=Math.abs(sf.t-ps.t),de=Math.abs(sf.ec-ps.ec),hd=hf&&ps.ht!=null?Math.abs(hf.t-ps.ht):0,he=hf&&ps.he!=null?Math.abs(hf.ec-ps.he):0;
     jump=(ds>=JUMP_T&&hd<ds/2)||(de>=JUMP_EC&&he<de/2);run=(sf.t===ps.t&&sf.ec===ps.ec)?((hf&&ps.ht!=null&&(hf.t!==ps.ht||hf.ec!==ps.he))?ps.run+1:ps.run):1}
    ps=prevS[u.id]={rt:sf.rt,t:sf.t,ec:sf.ec,ht:hf?hf.t:null,he:hf?hf.ec:null,run:run,jump:jump}}
   var dT=hf?Math.abs(sf.t-hf.t):0,dE=hf?Math.abs(sf.ec-hf.ec):0,tol=!!hf&&(dT>TEMP_TOL||dE>EC_TOL),fl={bad:sf.bad,flat:ps.run>=FLAT_N,jump:ps.jump};
   (dis[u.id]=dis[u.id]||[]).push({t:T,lv:(tol||fl.bad||fl.flat||fl.jump)?1:0,dT:r1(dT),dE:Math.round(dE),tol:tol,fl:fl})})});
 /* oxygen and pH of EACH device (ponds with more than one device): a device in the warning or critical range raises its own alert naming that device and side,
    even when the pond average looks fine. When the pond average is already at the same level the pond alert covers it, so no second alert is opened. */
 if(p.nodes.length>1){var popL={};function popLv(t){var k=t,c=popL[k];if(!c){var o=self.hubObs(p,t);c=popL[k]=o?levelsOf(o,self.profile(p,t)):{}}return c}
  p.nodes.forEach(function(u){var pts=self.presentTimes(p,u),dl={"do":[],"ph:low":[],"ph:high":[]};
   pts.forEach(function(t){var o=self.devVals(p,u,t),bad=implaus(o),lv=bad?{}:levelsOf(o,self.profile(p,t)),pl=popLv(t);
    ["do","ph:low","ph:high"].forEach(function(K){var d=lv[K]||0;dl[K].push({t:t,lv:(d>=2&&d>(pl[K]||0))?d:0})})});
   ["do","ph:low","ph:high"].forEach(function(K){
    track(dl[K],function(o){return {id:incId(p,KCODE[K]+"-"+u.id,o.t),pid:p.id,kind:"water",scope:"device",u:u.id,role:u.role,key:K,start:o.t,peak:o.lv,lvNow:o.lv,end:null,evs:[{t:o.t,type:"opened",lv:o.lv}]}})})})}
 [["t:high",hiPts],["t:low",loPts]].forEach(function(x){track(x[1],function(o){return {id:incId(p,KCODE[x[0]],o.t),pid:p.id,kind:"water",key:x[0],start:o.t,peak:o.lv,lvNow:o.lv,end:null,evs:[{t:o.t,type:"opened",lv:o.lv}],src:[o.src]}})});
 p.nodes.forEach(function(u){if(u.role==="hub"||!dis[u.id])return;track(dis[u.id],function(o){return {id:incId(p,u.id+"-SENS",o.t),pid:p.id,kind:"device",dev:"sensorcheck",u:u.id,role:u.role,start:o.t,end:null,peak:1,lvNow:1,evs:[{t:o.t,type:"opened"}]}})});
 // responses seeded on episodes (simulated)
 list.forEach(function(inc){(sd.eps||[]).forEach(function(ep){if(inc.start>=ep.a-45&&inc.start<=ep.b&&ep.resp&&inc.start<now-DAY/2&&inc.kind==="water")inc.seedResp={k:ep.resp.k,t:inc.start+ep.resp.dt}})});
 // device: offline per unit from reading gaps, battery and tamper from events
 p.nodes.forEach(function(u){var pts=pt[u.id],i,a,b,last=pts.length?pts[pts.length-1]:null;
  for(i=1;i<pts.length;i++){a=pts[i-1];b=pts[i];if(b-a>30)list.push({id:incId(p,u.id+"-OFF",a+30),pid:p.id,kind:"device",dev:"offline",u:u.id,role:u.role,start:a+30,end:b,peak:0,evs:[{t:a+30,type:"opened"}]})}
  if(last!=null&&now-last>30)list.push({id:incId(p,u.id+"-OFF",last+30),pid:p.id,kind:"device",dev:"offline",u:u.id,role:u.role,start:last+30,end:null,peak:0,evs:[{t:last+30,type:"opened"}]})});
 self.devEvents(p).forEach(function(e){if(e.t0>now)return;
  var inc={id:incId(p,e.u+(e.type==="batt"?"-BATT":"-TMP"),e.t0),pid:p.id,kind:"device",dev:e.type==="batt"?"battery":(e.k==="gps"?"gps":"tamper"),u:e.u,role:self.unit(p,e.u).role,start:e.t0,end:e.t1,peak:0,evs:[{t:e.t0,type:"opened"}],pct:e.pct,k:e.k};
  if(e.resp&&e.t1!=null)inc.seedResp={k:e.resp.k,t:e.t0+e.resp.dt};list.push(inc)});
 list.forEach(function(inc){inc.active=inc.end==null;if(inc.recovering)inc.evs.push({t:inc.clearFrom,type:"recovering"});
  if(inc.dev==="sensorcheck"){var f=inc.fl||{};inc.cls=f.bad?"bad":f.flat?"flat":f.jump?"jump":(inc.nTol||0)>=STEADY_N?"pond":"early"}
  if(inc.end!=null){if(inc.confirmedAt!=null){inc.evs.push({t:inc.returnedAt,type:"returned"});inc.evs.push({t:inc.confirmedAt,type:"confirmed"})}else inc.evs.push({t:inc.end,type:"resolved"})}});
 list.sort(function(a,b){return b.start-a.start});
 this.cache[key]=list;return list};
Sim.prototype.invalidate=function(){this.cache={}};
/* --- evaluation of one pond at "now" --- */
Sim.prototype.evalPond=function(p){var now=this.now(),pr=this.profile(p),hub=p.nodes[0],self=this,
 units=p.nodes.map(function(u){return self.unitState(p,u)}),hs=units[0],obs=this.hubSeries(p,now-3*DAY),lastObs=obs.length?obs[obs.length-1]:null,
 r=lastObs?lastObs.r:null,lv=r?levelsOf(r,pr):{},issues=[],tinfo=null;
 delete lv["t:high"];delete lv["t:low"];
 /* several units: every unit with a fresh reading counts for temperature; if none is fresh the hub's last known value is used (shown as last known) */
 var temps=[];units.forEach(function(us){if(us.lr!=null&&now-us.lr<=NODE_FRESH){var o=self.satObs(p,us.u,us.lr);if(o&&!(us.role!=="hub"&&implaus(o)))temps.push({u:us.id,role:us.role,t:o.t,ec:o.ec})}});
 if(!temps.length&&r)temps.push({u:hub.id,role:"hub",t:r.t,ec:r.ec,last:true});
 if(false&&pr.t&&temps.length){var hi=temps.reduce(function(a,b){return b.t>a.t?b:a}),lo=temps.reduce(function(a,b){return b.t<a.t?b:a});
  if(hi.t>pr.t[1]){lv["t:high"]=1;tinfo={K:"t:high",n:hi}}else if(lo.t<pr.t[0]){lv["t:low"]=1;tinfo={K:"t:low",n:lo}}}
 KEYS.forEach(function(K){if(lv[K]){var k=K.split(":")[0],dir=k==="do"?(lv[K]===1?"near":"low"):K.split(":")[1],isT=tinfo&&tinfo.K===K;
  issues.push({key:K,k:k,lv:LVN[lv[K]],dir:dir,v:isT?tinfo.n.t:r[k],src:isT?tinfo.n.role:"hub",node:isT?tinfo.n.u:hub.id,act:k==="do"?(lv[K]===3?"do_critical":lv[K]===2?"do_low":"do_watch"):k==="ph"?"ph":(dir==="high"?"temp_high":"temp_low")})}});
 var W={critical:0,warning:1,watch:2};issues.sort(function(a,b){return W[a.lv]-W[b.lv]});
 var state=issues.length?issues[0].lv:"normal",incs=this.incidents(p),open=incs.filter(function(i){return i.active}),dst={};
 units.forEach(function(u){if(open.some(function(i){return i.dev==="sensorcheck"&&i.u===u.id})){u.sensor=true;if(u.st==="ok")u.st="device"}});
 units.forEach(function(u){if(u.st!=="ok")dst[u.st]=1});
 var devs=[];if(dst.offline)devs.push("offline");if(dst.device)devs.push("device");
 var fu=units.reduce(function(a,b){return b.seen<a.seen?b:a},units[0]),seen=fu.seen,fr=fu.fr,snap=lastObs?this.popSnap(p,lastObs.t):{n:0,total:p.nodes.length,devs:[]};
 return {p:p,now:now,pr:pr,r:r,contrib:{n:snap.n,total:snap.total},devReads:snap.devs,last:fu.lr,seen:seen,fr:fr,issues:issues,state:state,units:units,devs:devs,dev:devs.length?devs[0]:"ok",incs:incs,open:open,temps:temps,
  recovering:open.filter(function(i){return i.kind==="water"&&i.recovering}),
  stale:seen>20,risk:this.stockOf(p).filter(function(x){return x.role==="main"&&self.SPX[x.sp].warn>(r?r["do"]:99)}).map(function(x){return self.SPX[x.sp]})}};


/* ======================================================================
   Shared instance. The admin and the farmer app both read incidents and statuses from here,
   and Core.status() uses the same species-based limits, so one reading can never be judged two ways.
   ====================================================================== */
(function(){
 var Core=window.FinSightCore,PGd=window.PG;if(!Core||!PGd)return;
 var SPXs={};Object.keys(PGd.SPECIES).forEach(function(k){var x=PGd.SPECIES[k];SPXs[k]={en:x.en,bn:x.bn,warn:x.warn,crit:x.crit,t:x.t,ph:x.ph}});
 var MIX=PGd.MIXES.map(function(m){return {id:m.id,name:m.name,main:m.main,minor:m.minor||[],warn:m.warn,crit:m.crit}});
 var eng=null,state={clock:Core.T0,adv:0,baseProf:{}};
 Object.defineProperty(state,"slog",{get:function(){return Core.log()},set:function(){}});
 Object.defineProperty(state,"mixLog",{get:function(){return Core.mixLog()},set:function(){}});
 /* the engine works on its own copy of the ponds: the admin overwrites live fields (seen, batt, ...) on PG.PONDS every second, which would shift the reading grid */
 var PONDS0={};PGd.PONDS.forEach(function(p){PONDS0[p.id]=JSON.parse(JSON.stringify(p))});
 function pond0(pid){return PONDS0[pid]}
 function engine(){if(!eng)eng=new Sim({},SPXs,MIX,state);return eng}
 /* the one rule: oxygen levels and pH limits of the strictest main species in the stocked mix; temperature never changes status */
 function waterOf(p,r){var lv=levelsOf(r,engine().profile(pond0(p.id)||p));delete lv["t:high"];delete lv["t:low"];var w=worstLevel(lv);return w?LVN[w]:"normal"}
 var hubC={sig:null,m:{}};
 /* the hub's observation state for status(): one entry per pond and per minute */
 function hubOf(p){var e=engine(),sg=e.sig();if(hubC.sig!==sg){hubC.sig=sg;hubC.m={}}var h=hubC.m[p.id];if(!h){var pp=pond0(p.id)||p,us=Core.units(pp.id),best=us.reduce(function(a,b){return b.seen<a.seen?b:a},us[0]),
  sn=best.lr==null?null:e.popSnap(pp,best.lr);h=hubC.m[p.id]={seen:best.seen,lr:best.lr,r:sn?sn.r:null,n:sn?sn.n:0,total:pp.nodes.length,devs:sn?sn.devs:[]}}return h}
 Core.hook({waterOf:waterOf,hub:hubOf});
 /* every unit of a pond as an individual device record (offline, battery, tamper, freshness): the counts in both apps are made from these */
 var unC={sig:null,m:{}};
 Core.units=function(pid){var e=engine(),sg=e.sig();if(unC.sig!==sg){unC.sig=sg;unC.m={}}var pp=pond0(pid);if(!pp)return [];return unC.m[pid]||(unC.m[pid]=pp.nodes.map(function(u){return e.unitState(pp,u)}))};
 Core.engine=engine;Core.SPX=SPXs;Core.MIXES=MIX;
 /* ponds and devices added in the admin after load (core/setup.js): the engine keeps its own copy of every pond, so new ones are copied in here */
 Core.registerPond=function(p){PONDS0[p.id]=JSON.parse(JSON.stringify(p));Core.resetEngine()};
 Core.registerNode=function(pid,n){var q=PONDS0[pid];if(!q)return;if(!q.nodes.some(function(x){return x.id===n.id}))q.nodes.push(JSON.parse(JSON.stringify(n)));Core.resetEngine()};
 Core.profileOf=function(pid){var p=pond0(pid);return p?engine().profile(p):null};
Core.incidents=function(pid){return engine().incidents(pond0(pid))};
 Core.evalPond=function(pid){return engine().evalPond(pond0(pid))};
 /* Three separate events per incident, each with its own record: the farmer SAW it (incAckOf), the admin REVIEWED it (incRevOf), and it was RESOLVED (the incident gets an end).
    Nothing is ever acknowledged at pond level, so one incident can never acknowledge another, and an admin review never clears the farmer's own unread alert.
    A worse peak after an acknowledgement needs a new one (escalation). */
 function recOk(a,inc){return !!a&&a.lv>=(inc.kind==="water"?inc.peak:0)}
 Core.incAckOf=function(inc){var a=Core.incAckGet(inc.id);return recOk(a,inc)?a:null};
 Core.incRevOf=function(inc){var a=Core.incRevGet(inc.id);return recOk(a,inc)?a:null};
 Core.incEscalated=function(inc){var a=Core.incAckGet(inc.id);return !!(a&&inc.kind==="water"&&inc.peak>a.lv)};
 Core.incRevEscalated=function(inc){var a=Core.incRevGet(inc.id);return !!(a&&inc.kind==="water"&&inc.peak>a.lv)};
 Core.incNeedsAck=function(inc){return !Core.incAckOf(inc)||Core.incEscalated(inc)};
 Core.incNeedsReview=function(inc){return !Core.incRevOf(inc)||Core.incRevEscalated(inc)};
 function recFor(i,by,k,now){return {id:i.id,o:{k:k||"handling",by:by,at:now,lv:i.kind==="water"?i.peak:0,pid:i.pid}}}
 /* the farmer marks incidents as seen */
 Core.ackIncs=function(list,by,k){if(!list.length)return 0;var now=Core.now(),m=list.map(function(i){return recFor(i,by||"farmer",k,now)});
  if(by==="admin")Core.incRevMany(m);else Core.incAckMany(m);return list.length};
 /* the admin marks incidents as reviewed (does not touch the farmer's record) */
 Core.reviewIncs=function(list,k){if(!list.length)return 0;var now=Core.now();Core.incRevMany(list.map(function(i){return recFor(i,"admin",k||"admin",now)}));return list.length};
 Core.openIncs=function(pid){return Core.incidents(pid).filter(function(i){return i.active})};
 Core.resetEngine=function(){hubC.sig=null;hubC.m={};unC.sig=null;unC.m={};if(eng){eng.cache={};eng.pc={}}};
 Core.subscribe(function(k){if(k==="reset")Core.resetEngine()});
})();
