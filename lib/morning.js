/* Reversible arrivals. Census workplace areas supply weights, not an attendance register.
   The intervention stops at first impact. Civilian/responder totals stay separate. */
((U)=>{
'use strict';
const {A1,random,gen,escapeRoutes:R}=U,{height,plan,path,lift,dist,centre}=R;
const {max,min,round,floor,abs}=Math, totals={1:8960,2:8600,7:4000};
const shift=9*3600;  // illustrative work duration for the previous evening
const index={},towers=[1,2,7],split= A1-shift;
function schedule(w){
 const seed=gen(20210911+w*357),p=ARRIVALS.profiles[ARRIVALS.group[w]],n=totals[w];
 // Split the previous evening at 23:46:30. Only the later entries are in
 // the first-impact cohort. Each quantile has a fixed jitter on the time axis.
 const bins=(lo,hi)=>p.bins.flatMap(([a,b,f])=>{
  const start=max(lo,a),end=min(hi,b);
  return end>start?[[start,end,f*(end-start)/(b-a)]]:[]
 });
 const live=bins(split,A1),left=bins(-18000,split);
 const weight=r=>r.reduce((s,v)=>s+v[2],0);
 function dates(list,count){
  const o=[];let j=0,s=0,total=weight(list);
  for(let i=0;i<count;i++){
   const f=(i+.12+seed()*.76)*total/count;
   while(j<list.length-1&&f>=s+list[j][2])s+=list[j++][2];
   const [a,b,v]=list[j];o.push(a+(f-s)*(b-a)/v)
  }
  return o
 }
 return {entries:dates(live,n),ends:dates(left,round(n*weight(left)/weight(live))).map(t=>t+shift)}
}
for(const w of towers)index[w]=schedule(w);
function atMost(arr,t){let lo=0,hi=arr.length;while(lo<hi){const mid=(lo+hi)>>1;if(arr[mid]<=t)lo=mid+1;else hi=mid}return lo}
function counts(w,t){
 const {entries,ends}=index[w],n=atMost(entries,min(t,A1)),left=atMost(ends,t),night=ends.length-left;
 const crossed=atMost(entries,0);
 return {entered:n-crossed,opening:crossed+ends.length,night,left,inside:n+night,due:entries.length-n,reference:entries.length,cohort:n}
}
function group(w,t){
 const out={};for(const i of w?[w]:[1,2,7])for(const[k,v]of Object.entries(counts(i,t)))out[k]=(out[k]||0)+v;
 return out
}
// Routes in site coordinates. The mall approaches stay off the exterior ground pass.
function gate(w,k,seed){
 const jitter=(seed()-.5)*3.4,b=(seed()-.5)*4.2,h=(seed()-.5)*5.4,j=seed(),p=(x,y,z=0)=>[x,y,z];
 if(w===7){
  if(j<.45){
   const y=165+b,x=-5.2-(y-144)*14/44.8;
   return ['Washington Street',true,[p(-41+h,213),p(-28+jitter,201),p(-22+b,181),p(-17.5,y),p(x,y)]]
  }
  const x=13+h,y=144-1.4*(x+5.2)/75.4;
  return ['Vesey Street',true,[j<.71?p(-68,123+b):p(91,123+b),p(16+jitter,125+b),p(x,135),p(x,y)]]
 }
 const [x,y]=centre[w],pair=(b<0?-1:1)*1.524+.23*h;
 if(j<.32){
  // Lobby and concourse share this model's zero datum.
  return w===1?['Covered concourse',false,[p(94,-9+b),p(64,4+h),p(47,12+b),p(31.83,12+b)]]:
   ['Covered concourse',false,[p(139,-8+h),p(90+jitter,-38),p(60+b,-57),p(x-12+b,y+31.83)]]
 }
 if(w===1){
  if(j<.54)return ['North plaza',true,[p(61+b,82),p(57+b,54),p(49+b,26),p(39+jitter,10+b),p(31.83,9.144+pair)]];
  const ys=-6.096+pair;
  return ['West Street',true,[j<.78?p(-82+jitter,29):p(-55+jitter,-75),j<.78?p(-60+jitter,12):p(-47+jitter,-37),p(-41+jitter,ys+h*.3),p(-31.83,ys)]]
 }
 if(j<.56)return ['South plaza',true,[p(146,-13+h),p(121+jitter,-29),p(114+jitter,-39),p(83+b,-47),p(76+jitter,-62),p(x+9.144+pair,y+31.83)]];
 return ['Liberty Street',true,[j<.78?p(-2,-155+h):p(156,-153+h),j<.78?p(44+jitter,-153+b):p(93+jitter,-153+b),p(x+6.096+pair,-142),p(x+6.096+pair,y-31.83)]]
}
function inbound(a,enter){
 const {w,f,key,offset}=a,k=key*1931+71,seed=gen(k),[street,open,course]=gate(w,key,seed);
 const speed=1.12+.43*seed(),home=a.steps[0].from;
 const trace=path(course),door=course.at(-1);
 const at=enter-trace.len/speed;
 const prefix=[{from:course[0],to:door,label:street+' · arriving',kind:'commute',street:open,entry:true,start:at,end:enter,line:trace}];
 let clock=enter,pos=door,carEnd=0;
 const step=(to,label,d=0,kind='walk')=>{
  const n=d||dist(pos,to)/speed;if(n<.015)return;
  prefix.push({from:pos,to,label,kind,entry:true,start:clock,end:clock+n});
  pos=to;clock+=n
 };
 const hold=(label,d)=>step(pos,label,d,'wait');
 const cab=(b,dest,label,express=false)=>{
  const to=lift(w,b,dest,offset);
  // Acceleration and deceleration are evaluated by state() in the same
  // coordinate frame as the later lifts. Times include a door allowance.
  step(to,label,6+abs(pos[2]-to[2])/(express?6.3:3.85),'lift');carEnd=clock
 };
 const local=f<42?0:f<76?1:2;
 if(open&&w!==7)step([door[0]+(w===1?(door[0]<0?2:-2):0),door[1]+(w===2?(door[1]<centre[w][1]?2:-2):0),0],'Crossing the threshold');
 if(f===1){
  step(home,'Entering the lobby')
 }else if(f===2&&w!==7){
  const a=plan(w,24.4+offset*2,10.5,0),b=plan(w,24.4+offset*2,-3,height(w,2));
  step(a,'Lobby · to mezzanine');step(b,'Up to the mezzanine',19);step(home,'Mezzanine')
 }else{
  const sky=w===7?0:f>=78?78:f>=44?44:0;
  const bank=w===7?key%3:sky?3:local;
  const stop=lift(w,bank,1,offset);
  step(stop,'Lobby · walking to lifts');hold('Waiting for a car',3+seed()*13);
  if(sky){
   cab(3,sky,'Express up to '+sky,true);
   if(f>sky){step(lift(w,local,sky,offset),'Change at the sky lobby');hold('Waiting for a local car',2+seed()*9)}
  }
  if(f>sky)cab(w===7?bank:local,f,'Local car up to '+f);
  step(home,'Arriving on floor '+f)
 }
 return {at,prefix,street,open,clock,carEnd}
}
// Keep the first-impact cohort intact. Reserve a physically reachable lobby
// or mezzanine route if an office trip would extend past the first impact.
function assign(list,w){
 const working=list.filter(a=>!a.responder);
 const slots=index[w].entries;
 if(working.length!==slots.length)throw Error('Morning population mismatch for WTC '+w);
 const available=working.map(a=>{
  const journey=inbound(a,0),s=a.steps[0];
  const latest=min(s.end-.08,w!==7&&a.f>2?A1-.05:Infinity)-journey.clock;
  let rank=random(a.key*9123+71);
  if(a.role===1||a.role===2)rank*=.82;
  if(w===1&&(a.f===104||a.f===106||a.f===107))rank*=.88;
  return {a,journey,latest,rank}
 }).sort((a,b)=>a.rank-b.rank);
 for(let i=available.length-1;i>=0;i--){
  const enter=slots[i];
  let j=i;
  while(j>=0&&available[j].latest<enter)j--;
  if(j<0)throw Error('No feasible morning route '+w+' at '+enter);
  const {a,journey:q}=available[j];
  available[j]=available[i];
  a.enter=enter;a.settled=q.clock+enter;
  const phase=a.steps[0],phaseCount=a.steps.length;
  phase.start=max(0,a.settled);
  if(a.settled<=0){a.at=0;continue}
  a.at=max(0,q.at+enter);
  for(const step of q.prefix){step.start+=enter;step.end+=enter}
  a.steps=q.prefix.filter(p=>p.end>0).concat(a.steps);
  a.entryOffset=a.steps.length-phaseCount;
  a.entrance=q.street;a.surfaceEntry=q.open
 }
}
// A separate group of possible overnight departures, never included in
// evacuation, loss, unresolved or landing calculations. No responder roles.
function shiftRoute(w,key,i,off){
 const seed=gen(61*key+3031),role=seed()<.38?1:seed()<.35?2:0;
 let f=w===7?8+floor(seed()*39):9+floor(seed()*99);
 if(w===1&&i<6)f=i<3?110:104;
 if(w===1&&off>=25200&&off<28800&&seed()<.18)f=106;
 const offset=seed()*1.3-.65;
 const [street,open,course]=gate(w,key,seed);
 const speed=1.09+seed()*.42,trace=path(course.slice().reverse());
 const end=off+trace.len/speed;
 const id=w+'-N'+String(i+1).padStart(3,'0'),door=course.at(-1);
 const home=plan(w,(seed()-.5)*(w===7?54:46),(seed()<.5?-1:1)*(w===7?12+seed()*5:15+seed()*12),height(w,f));
 const a={w,key,f,role,offset,kind:'overnight',shift:true,source:'night',seed:seed(),a:key%R.letters(w).length,id,home,
  responder:false,lane:0,at:0,enter:off-shift,off,end,exit:null,steps:[],speed:1};
 let t=off,place=door;
 const back=(from,label,kind='walk',time=0)=>{
  const d=time||dist(from,place)/speed;
  if(d<.005)return;
  a.steps.push({from,to:place,start:t-d,end:t,kind,label,night:true});
  t-=d;place=from
 };
 const sky=w===7?0:f>=78?78:f>=44?44:0;
 const bank=w===7?key%3:f<42?0:f<76?1:2;
 if(open&&w!==7)back([door[0]+(w===1?(door[0]<0?2:-2):0),door[1]+(w===2?(door[1]<centre[w][1]?2:-2):0),0],'Leaving the lobby');
 back(lift(w,sky?3:bank,1,offset),'End of shift · lobby');
 if(sky){
  back(lift(w,3,sky,offset),'Express down to the lobby','lift',6+height(w,sky)/6.3);
  if(f>sky)back(lift(w,bank,sky,offset),'Transfer at '+sky)
 }
 if(f>sky)back(lift(w,bank,f,offset),'End of shift · local car','lift',6+(height(w,f)-height(w,sky||1))/3.85);
 back(place,'Waiting for a car','wait',4+seed()*12);
 back(home,'Leaving work');a.depart=t;
 back(home,'On the night shift','stand',t);
 a.steps.reverse();
 a.steps.push({from:door,to:course[0],kind:'commute',night:true,label:street+' · shift over',line:trace,start:off,end,street:open});
 return a
}
function install(base){
 const people=base.people.slice(),bins={},byID={...base.byID};
 for(const w of towers){
  assign(base.bins[w],w);
  bins[w]=base.bins[w].slice();
  index[w].ends.forEach((t,i)=>{
   const a=shiftRoute(w,people.length+1,i,t);
   people.push(a);bins[w].push(a);byID[a.id]=a
  })
 }
 return {...base,people,bins,byID}
}
U.morning={counts,group,index,install,totals,shift};
})(SiteStudy);
