/* Reversible population model. The people in this simulation are synthetic.
   The same time always yields the same routes. Documentary markers are separate. */
((U)=>{
'use strict';
const {A1,A2,C1,C2,START,END,random,gen,clamp,mix,curve,hm,escapeRoutes:R}=U;
const {towers,top,height,letters,centre,plan,stairs,lift,passage,outside,dist,path}=R;
const {min,max,round,floor,abs,cos,sin,PI}=Math;
const deadline={1:C1,2:C2,7:U.E7},tally={1:8960,2:8600,7:4000};
const roles=[
 ['Civilians','#a4e6ef'],['Building staff','#bba5ff'],['Security','#78a9ff'],
 ['Wardens & helpers','#8ae4aa'],['Firefighters','#ffae50'],['Police','#448dff'],
 ['Medical teams','#ff8590'],['Assisted occupants','#f3d675']
];
const knownSouth=[[103,78],[103,78],[102,78],[101,78],[100,82],[100,78],[100,78],[97,78],[97,78],[86,78],[86,78],[84,84],[84,84],[84,84],[81,81],[81,81],[79,78],[78,78]];
const caseCode=(w,k)=>w+'-'+String(k).padStart(4,'0');
const age=t=>t-A1,sec=(h,m,s=0)=>h*3600+m*60+s;
const SOUTH=sec(9,3),W7=sec(9,5),warn={1:31590,2:32579,7:35939};
function quantile(q,c){
 let i=1;while(i<c.length-1&&c[i][1]<q)i++;
 const a=c[i-1],b=c[i];return mix(a[0],b[0],clamp((q-a[1])/max(.0001,b[1]-a[1])))
}
function released(w,t){
 if(w===7)return t>=C2?3992:0;
 return round(curve(t,PEOPLE.curve[w-1])[0]*PEOPLE.survivors[w-1])
}
function save(a,to,kind,p,label,config){
 if(to<=a.time+.00001)return;
 const prev=a.pt;
 let segment={kind,start:a.time,end:to,from:prev,to:p,label};
 if(config)Object.assign(segment,config);
 a.steps.push(segment);a.pt=p;a.time=to;return segment
}
function hold(a,t,label='On floor',kind='stand'){return save(a,t,kind,a.pt,label)}
function go(a,to,p,label,via=null,kind='walk'){
 let segment=save(a,to,kind,p,label);
 if(segment&&via?.length)segment.line=path([segment.from,...via,p]);
 return segment
}
function leave(a,exit,late){
 const {w,key}=a;
 const corridor=passage(w,a.a,a.pt,key,late,true);
 if(w===7&&a.time<W7+5&&a.pt[2]>1)hold(a,min(W7+5,exit-45),'Waiting for lobby release','queue');
 go(a,exit,corridor.at(-1),w===7?(a.pt[2]<1?'West stair to Washington Street':'Stopped escalator to loading dock'):late?'Alternative exit after South collapse':a.pt[2]>3?'Mezzanine to concourse':'Through concourse',corridor.slice(1,-1),'lobby');
 a.exit=exit;
 const p=outside(w,a.pt,key,late);
 const speed=.94+random(key*73)*.46;
 if(p.door>0){
  const mall=p.slice(0,p.door+1),len=path(mall).len;
  go(a,exit+len/speed,mall.at(-1),'Through the covered mall to the street exit',mall.slice(1,-1),'out')
 }
 const street=p.slice(p.door),len=path(street).len;
 a.outdoor=a.time;
 const walk=go(a,a.time+len/speed,street.at(-1),p.street,street.slice(1,-1),'out');walk.street=true
}
function well(a,t,f,label,from=a.stairFloor){
 const r=stairs[a.w][a.a],s=r.station(from),e=r.station(f);
 const tag=label||(s>e?'Descending':'Climbing');
 const q=save(a,t,'stairs',r.gate(f),tag,{d0:s,d1:e,lo:from,hi:f});
 a.stairFloor=f;return q
}
function ride(a,t,b,f,label){
 const to=lift(a.w,b,f,a.offset);
 save(a,t,'lift',to,label||'Elevator',{bank:b})
}
function startWell(a,t,f,label='Approach to stair'){
 const q=stairs[a.w][a.a],dest=q.gate(f),via=[];
 const h=height(a.w,f),w=a.w;
 if(a.at===START&&a.steps.length<=1&&a.pt[2]===h&&dist(a.pt,dest)>19){
  const [x,y]=centre[w];
  if(abs(a.pt[0]-x)>abs(a.pt[1]-y))via.push([a.pt[0]*.62+dest[0]*.38,dest[1],h]);
  else via.push([dest[0],a.pt[1]*.62+dest[1]*.38,h])
 }
 go(a,t,dest,label,via);a.stairFloor=f
}
function place(w,f,k){
 const u=random(k*31+56),v=random(k*37+191);
 const x=w===7?38:29,y=w===7?19.7:29;
 const h=height(w,f);
 if(w!==7&&f<3)return plan(w,(u-.5)*49,(v-.5)*49,h);
 if(random(k*17+76)<.61)return plan(w,(u-.5)*x*1.94,(random(k*53)<.5?1:-1)*mix(w===7?10:15.3,y,v),h);
 return plan(w,(random(k*13+2)<.5?1:-1)*mix(w===7?24:22.6,x,u),(v-.5)*(w===7?20:30),h)
}
function queuePlace(w,k){
 const u=random(k*3121+17),v=random(k*139+78);
 if(w===7){
  const b=k%3;
  if(b===0)return plan(w,-26+u*42,-16+v*9,height(w,3));
  if(b===1)return plan(w,-24+u*44,8+v*9.5,height(w,3));
  return plan(w,(k%2?1:-1)*(12+u*15),-6.8+v*14,height(w,3))
 }
 return plan(w,-16+32*u,(k%2?1:-1)*(2+v*11.5),height(w,78))
}
function start(a,t,p){
 a.time=a.at=t;a.pt=a.home=p;a.steps=[];a.exit=null;
 a.end=deadline[a.w];a.offset=(random(a.key*29)-.5)*1.35
}
function postpone(a,reach,place,label){
 const d=dist(a.pt,place);
 let when=reach-max(2,1.05*d+1+random(a.key*97)*9);
 if(when<a.time)when=a.time;
 if(a.at===START)when=max(A1+2,when);
 a.depart=when;
 hold(a,when,label||'On starting floor')
}
function smoothTravel(stage,t,k,out){
 const d=stage.end-stage.start,u=clamp((t-stage.start)/d),len=abs(stage.d1-stage.d0);
 if(d<38){out.speed=len/d;return u}
 // Stops are distributed between stair flights and include the modelling
 // delay. The phase is shared by a queue with only slight local variation.
 const period=stage.hi>stage.lo?92:59;
 const w=PI*2/period,phase=k,mid=stage.start;
 const progress=x=>x+.76*(sin(w*x+phase)-sin(phase))/w;
 const total=progress(d);
 out.speed=len*(1+.76*cos((t-mid)*w+phase))/total;
 return progress(t-mid)/total
}
// NCSTAR 1-7 tables 6-7, 6-15 and 8-1. Fit the distribution of the
// first vertical movement separately from final exits. These are illustrative
// delays from the first hit. Awareness and individual reaction times are unknown.
function fitDepartures(people){
 const bands=[null,[[60,180,300,.90,40],[60,180,300,.943,31],[120,300,600,.87,39]],
                   [[60,240,300,.889,29],[120,300,600,.767,23],[60,180,300,1,17]]];
 for(const w of [1,2])for(let z=0;z<3;z++){
  const [q1,q2,q3,early,tail]=bands[w][z],lag=A2-A1;
  const can=[],fixed=[];
  for(const a of people){
   if(a.w!==w||a.responder||!a.exit||(a.f>76?2:a.f>42?1:0)!==z)continue;
   const [hold,approach,first]=a.steps;
   if(a.kind!=='stairs'||hold.kind!=='stand'||approach?.kind!=='walk'||first?.kind!=='stairs'){
    const gate=a.steps.find(p=>p.kind==='stairs'||p.kind==='lift'||p.kind==='lobby');
    fixed.push(gate.start-A1);continue
   }
   const duration=approach.end-approach.start;
   // No one may have to run down stairs to reach a target percentile.
   // Keep the existing impact-level crossings, queues and exit times fixed.
   const cap=first.end-A1-abs(first.d0-first.d1)/.955;
   const hi=max(first.start-A1,min(cap,w===2&&a.f>=77?lag-83:Infinity));
   const lo=min(hi,duration+4+random(a.key*63)*10);
   const priority=hi*(.53+random(a.key*409)*.94);
   can.push({a,hold,approach,first,lo,hi,priority,duration})
  }
  const n=fixed.length+can.length;
  const targets=[[lag,tail*60,early],[q3,lag,.75],[q2,q3,.50],[q1,q2,.25],[19,q1,0]];
  // Reserve the already modelled lift, lobby and upper-floor cases in each bin.
  // Assign later slots only to trips with enough time left for the descent.
  let pool=can,used=0;
  for(const [low,high,frac] of targets){
   let need=max(0,n-round(frac*n)-fixed.filter(t=>t>=low).length-used);
   const avail=pool.filter(o=>o.hi>=low&&o.lo<high);
   avail.sort((a,b)=>b.priority-a.priority);
   const pick=avail.slice(0,need).sort((a,b)=>a.hi-b.hi);
   for(let i=0;i<pick.length;i++){
    const o=pick[i],f=(i+.5)/pick.length;
    const t=mix(max(low,o.lo),high,low===lag?.53*f+.47*f*f:low===q3?f*f:f);
    o.sec=clamp(t,o.lo,o.hi);used++
   }
   pool=pool.filter(o=>o.sec==null)
  }
  for(const o of can){
   const {a,hold,approach,first,duration}=o;
   const proposed=A1+(o.sec??o.lo);
   a.depart=max(A1+1,proposed-duration);
   hold.end=approach.start=a.depart;approach.end=first.start=proposed
  }
 }
}
function catalog(){
 const people=[],byID={},bins={1:[],2:[],7:[]},rng=gen(37531299);
 const chance=(a,b)=>mix(a,b,rng()),int=(a,b)=>floor(chance(a,b+1));
 const pick=(...v)=>v[floor(rng()*v.length)];
 const ids={1:0,2:0,7:0},resID={1:0,2:0,7:0};
 const make=(w,f,a,role,kind,id=null,responder=false)=>{
  let n=responder?++resID[w]:++ids[w];
  let code=id||(responder?w+'-R'+String(n).padStart(3,'0'):caseCode(w,n));
  const key=people.length+1;
  const actor={w,a,role,kind,id:code,key,f,responder,lane:(rng()<.5?-1:1)*(a===1&&w!==7?.327:.253),seed:rng(),speed:1,source:'model'};
  if(byID[code])throw Error('Duplicate route '+code);
  people.push(actor);byID[code]=actor;bins[w].push(actor);
  start(actor,START,place(w,f,key));return actor
 };
 function job(w,f){
  const r=rng();
  if(r<(f<=3?.07:.0036))return 2;
  if(r<.028)return 1;if(r<.053)return 3;if(r<.06)return 7;
  return 0
 }
 function office(w,z){
  return w===7?int(7,47):z===0?(rng()<.077?pick(1,2,5,6):int(9,40)):z===1?int(43,74):w===1?int(77,91):int(78,107)
 }
 function buildPopulation(w){
  const n=w===7?3992:PEOPLE.survivors[w-1],routeQty=w===7?2:3;
  const target=Array.from({length:n},(_,i)=>{
   const q=(i+.5)/n;
   if(w===7)return W7+56+q*2590+sin(q*PI*2)*58;
   return quantile(q,PEOPLE.curve[w-1])
  });
  const records=[],used=new Set();
  // Reserve positions in the measured curve for the known upper-floor
  // pairs and for groups using the South Tower lifts before the strike.
  function reserve(t,lower,upper){
   let lo=0,hi=n-1;
   while(lo<hi){const j=(lo+hi)>>1;if(target[j]<t)lo=j+1;else hi=j}
   for(let j=0;j<n;j++)for(let k of [lo+j,lo-j])if(k>=0&&k<n&&!used.has(k)&&target[k]>=lower&&target[k]<=upper){used.add(k);return target[k]}
   throw Error('Insufficient slots for '+t)
  }
  if(w===2){
   for(let i=0;i<knownSouth.length;i++){
    const [f,at]=knownSouth[i];
    const a=make(2,f,0,i===12?3:0,'paired','2-A'+String(i+1).padStart(2,'0'));
    a.source='pair';a.case=i+1;a.impact=at;
    const arrival=reserve(A2+chance(i===12?2730:2130,3300),A2+1900,C2-1);
    const arrive=A2-chance(20,208),p=stairs[2][0].gate(at);
    const early=f===at?A2-83:A1+chance(125,385);
    a.depart=early;hold(a,early);
    if(i===5||i===13){
     go(a,early+32,lift(2,1,f,a.offset),'Upper elevator bank');
     if(i===5)ride(a,min(early+119,arrive),1,78,'Local elevator to sky lobby');
     hold(a,A2,'At elevator during impact','wait')
    }else if(i===4){
     startWell(a,early+33,f);well(a,A2,82,'Toward level 82')
    }else if(f>at){
     startWell(a,early+35,f);well(a,arrive,at);
     if(arrive<A2-48)go(a,arrive+44,queuePlace(2,a.key),'Enter sky lobby');
     hold(a,A2,'At sky lobby','wait')
    }else{
     go(a,A2-22,place(2,f,a.key+7122),'On initial floor');hold(a,A2,'On impact floor','wait')
    }
    const from=A2+40+i*5.1;
    if(i!==4){hold(a,from,'Delayed at impact','wait');startWell(a,from+49,at,'To Stair A')}
    if(i===12){
     well(a,A2+331,91,'Reported temporary ascent');hold(a,A2+445,'On level 91','wait')
    }
    const last=arrival-82;
    well(a,last,2,'Stair A through damaged levels');
    leave(a,arrival,false);
   }
   const counts=[318,397,555];
   for(let z=0;z<3;z++)for(let i=0;i<counts[z];i++){
    const f=office(w,z);
    const exit=reserve(A1+102+z*46+(i+.5)/counts[z]*(860-z*46),A1+85+z*46,A2-.1);
    const a=make(2,f,1,job(2,f),'express');
    const b=z,goDown=exit-38,sky=z===2?78:z===1?44:1;
    const walk=goDown-40-(sky>1?min(61,7+(f-sky)*1.06+19):0);
    const dep=max(A1+6,walk-38);
    a.depart=dep;a.floorZone=z;
    hold(a,dep);
    const start=min(dep+35,goDown-39);
    go(a,start,lift(w,b,f,a.offset),'Elevator lobby');
    if(sky>1&&f>sky+1){
     ride(a,min(start+max(10,(f-sky)*1.19),goDown-39),b,sky,'Local car to '+sky);
     go(a,min(goDown-32,a.time+18),lift(w,3,sky,a.offset),'Change at sky lobby')
    }
    hold(a,max(a.time,goDown-31),'Waiting at elevator','queue');
    ride(a,goDown,b,1,'Evacuation by elevator');leave(a,exit,false)
   }
  }
  const available=target.filter((_,i)=>!used.has(i));
  const lower=w===1?3450:w===2?3025:0;
  const upper=w===1?1330:w===2?1284:0;
  for(let i=0;i<available.length;i++){
   const zone=i<lower?0:i>=available.length-upper?2:1;
   const f=office(w,zone),lift7=w===7&&rng()<.47;
   const score=w===1?f*chance(28,55)+chance(18,703)+chance(-145,145):
    w===2?f*chance(zone===2?12:15,zone===2?24:33)+chance(40,826)+(zone===2?-236:0):
    f*chance(17,40)+chance(0,1380)-(lift7?390:0);
   records.push({f,zone,score,lift7})
  }
  records.sort((a,b)=>a.score-b.score);
  const lanes=Array.from({length:routeQty*2},(_,slot)=>({a:slot>>1,side:slot%2?-1:1,last:-1e6}));
  const weights=w===7?[.5,.5]:w===1?[.31,.355,.335]:[.382,.315,.303];
  for(let i=0;i<available.length;i++){
   const exit=available[i],early=exit-A1;
   let {f,zone,lift7}=records[i];
   let late=w===1&&exit>=C2+74;
   const lane=lanes.reduce((v,r)=>!v||(exit-r.last)*weights[r.a]>(exit-v.last)*weights[v.a]?r:v,null);
   let s=lane.a;
   const hall=w===7?(!lift7&&s===1?29:84):s===1?39:late?72:83;
   if(w!==7&&early<min(hall+21,95))f=s===1?1:2;
   if(w!==7&&f===1)s=1;if(w!==7&&f===2&&s===1)s=0;
   const stair=stairs[w][s],base=stair.bottom;
   if(w!==7&&f!==base)f=min(f,max(base,floor((early-hall-49)/14)+base));
   const a=make(w,f,s,job(w,f),lift7?'lift7':'stairs');
   a.lane=lane.side*(w!==7&&s===1?.33:.254);
   a.floorZone=zone;const bottom=exit-hall;
   a.toLobby=bottom;a.late=late;
   if(f===base||early<60){
    a.kind='lobby';a.depart=max(A1,exit-min(43,.88*early));
    if(early<55){a.home=a.pt=plan(w,32-min(22,.76*early),12.5+((a.key%17)/16-.5)*7,0);a.f=1}
    else if(a.f<3){a.home=a.pt=plan(w,chance(-4,18),chance(-13,15),height(w,a.f))}
    hold(a,a.depart);leave(a,exit,late);continue
   }
   if(lift7){
    const b=int(0,2),arrive=max(A1+78,min(bottom-4,A1+chance(85,1190)+(bottom-A1-1190)*.7));
    const reach=arrive-24-(f-3)*.64;
    postpone(a,reach,lift(w,b,f,a.offset));a.depart=max(A1+5,a.depart);
    go(a,reach,lift(w,b,f,a.offset),'Reach elevator');ride(a,arrive,b,3,'Elevator to lobby 3');
    if(bottom-a.time>39){go(a,a.time+38,queuePlace(7,a.key),'Join lobby queue');hold(a,bottom,'Waiting for directions','queue')}
    leave(a,exit,false);continue
   }
   lane.last=exit;
   const rate=w===1?.267:w===2?.412:.39;
   const length=stair.station(f);
   let t0=max(A1+47,bottom-length/rate);
   t0=min(t0,A1+(w===1?chance(240,995):w===2?chance(202,1190):chance(185,1040)));
   if(w===2&&f>=78)t0=min(t0,A1+chance(86,356));
   if(w===2&&f===77)t0=min(t0,A2-120);
   if(w===7&&bottom-t0>length/rate+180)t0=min(t0,A1+chance(120,795));
   const dest=stair.gate(f);
   postpone(a,t0,dest);
   startWell(a,t0,f);
   if(w===2&&f>=78){
    const cut=min(A2-14,t0+(bottom-t0)*(length-stair.station(77))/length);
    well(a,cut,77,'Below the impact levels before 09:03')
   }
   let land=w===7?min(bottom,a.time+stair.station(f)/rate+chance(0,140)):bottom;
   well(a,land,base);
   if(w===7&&bottom>a.time){
    if(s===0&&bottom-a.time>62)go(a,a.time+54,queuePlace(7,a.key),'Lobby 3');
    if(s===1&&bottom-a.time>42)go(a,a.time+37,plan(7,-36+random(a.key*115)*19,-13+random(a.key*82)*26,0),'By the west exit');
    hold(a,bottom,s===0?'Lobby queue':'Waiting by west exit','queue')
   }
   leave(a,exit,late)
  }
 }
 function retained(w){
  const total=tally[w]-ids[w],above=w===1?1355:619;
  for(let i=0;i<total;i++){
   const high=i<above,f=high?int(w===1?92:78,107):office(w,int(0,1));
   const g=make(w,f,int(0,2),job(w,f),'noExit');
   const hit=warn[w];
   g.unresolved=true;
   if(w===2&&high&&f>78&&rng()<.47){
    const reach=A2-chance(59,184);
    const depart=A1+chance(98,389);g.depart=depart;
    hold(g,depart);startWell(g,depart+34,f);
    well(g,reach,78,'Toward the sky lobby');
    go(g,reach+49,queuePlace(2,g.key),'Waiting near upper lifts');
    hold(g,hit,'Delayed in sky lobby','wait')
   }else if(!high&&f>10){
    const depart=A1+chance(390,1120);
    g.depart=depart;hold(g,depart);startWell(g,depart+39,f);
    well(g,min(deadline[w]-42,depart+40+f*chance(30,55)),max(4,round(f*.56)),'Incomplete exit route');
    if(w===1&&f>24&&i%4===0&&g.time<36700){
     well(g,g.time+min(abs(g.stairFloor-18)*32+9,530),18,'Toward assistance floor');
     g.role=7;g.source='assistance'
    }
   }else hold(g,hit);
   if(high){
    g.lastFloor=floorAt(w,g.pt[2]);
    U.refuge.space(g,U.floorActivity.layout(w,g.lastFloor));
   }
   g.cut=g.time;hold(g,deadline[w],high?'Last modelled floor':'Further location unknown','unknown')
  }
 }
 function laterSeven(){
  for(let i=0;i<8;i++){
   const a=make(7,i<2?23:3,0,i<2?1:i<4?2:1,'later7','7-H0'+(i+1));
   a.source=i<2?'rescue7':'late7';
   if(i<2){
    a.depart=C2;hold(a,C2,'At the level 23 offices');
    startWell(a,C2+45+i*4,23,'Elevator unavailable');
    well(a,C1,6,'Descent interrupted at 6');
    well(a,C1+119+i,8,'Back up to 8');
    go(a,C1+149,plan(7,-7+i*3,21,height(7,8)),'Toward a window');
    hold(a,C1+684+i*5,'Waiting for assistance','wait');
    startWell(a,C1+720+i*5,8,'Returning to stair');
    well(a,C1+960+i*6,3,'Escorted descent');leave(a,a.time+80,false)
   }else{
    a.depart=C2+(i-1)*77;hold(a,a.depart,'Building operations');
    leave(a,a.depart+100,false)
   }
  }
  const guard=make(7,3,1,2,'search7','7-G01',true);
  guard.source='guard7';guard.at=C2;guard.time=C2;
  guard.depart=C2+65;
  hold(guard,guard.depart);startWell(guard,C2+96,3);
  well(guard,C2+493,10);well(guard,C1,30,'Reached 30 at North collapse');
  well(guard,C1+188,23,'Checking the emergency office');hold(guard,C1+208,'Check at 23','post');
  well(guard,C1+472,7);go(guard,C1+507,plan(7,.5,21.7,height(7,7)),'North window');
  hold(guard,C1+644,'Awaiting help','wait');startWell(guard,C1+677,7);
  well(guard,C1+907,1,'Escorted down');leave(guard,C1+929,false);
  const po=make(7,3,1,5,'search7','7-P01',true);
  start(po,C2,guard.home);po.source='guard7';po.depart=C2+67;
  hold(po,C2+67);startWell(po,C2+99,3);well(po,C2+499,10);well(po,C2+855,1,'Returning to exit');leave(po,po.time+21,false);
  for(let j=0;j<7;j++){
   const r=make(7,1,1,4,'search7',null,true);
   const tm=C1+245+j*3;r.depart=tm;r.source='rescue7';
   start(r,tm,plan(7,-45,3+j*.24,0));
   startWell(r,tm+19,1,'Entering west stair');well(r,C1+578+j*4,7,'Search party reaches 7');
   if(j<3){
    hold(r,C1+678+j*4,'Helping security officer','post');well(r,C1+909+j*4,1,'Escorting down')
   }else{
    well(r,C1+651+j*4,8,'Searching above 7');hold(r,C1+732+j,'Contact with occupants','post');
    well(r,C1+1055+j*5,1,'Escorting down')
   }
   leave(r,r.time+18,false)
  }
 }
 function responder(w,role,s,t,group,j=0){
  const a=make(w,1,s,role,group,null,true);
  const at=t+j*3.1;const x=-36-(j%3)*.97,y=2-(j%7)*.8;
  const v=(j%3-1)*.84,r=random(a.key*71),door=plan(w,x,y,0);
  const points=w===1?(r<.48?[[-116+v,109,0],[-94+v,59,0],[-75,25+v,0],[-61,8+v,0],door]:
    [[-69+v,-65,0],[-74+v,-39,0],[-68,-20+v,0],[-56,-8+v,0],door]):
    (r<.54?[[-48,-157+v,0],[-21,-153+v,0],[32,-154+v,0],[52,-147+v,0],door]:
     [[174,-163+v,0],[125,-154+v,0],[96,-151+v,0],[79,-146+v,0],door]);
  const streetAt=max(A1+1,at-path(points).len/(1.62+r*.44));
  start(a,streetAt,points[0]);a.depart=streetAt;
  go(a,at,door,w===1?'West Street approach':'Liberty Street approach',points.slice(1,-1),'approach').street=true;
  go(a,at+36,plan(w,-14+j*.67,11+(j%3)*1.3,0),'Report to lobby');
  a.lane=(s===1?-.369:-.27);return a
 }
 function takeCar(a,from,to,t0,t1){
  const w=a.w;
  go(a,t0,lift(w,4,from,a.offset),'To fire service elevator');
  ride(a,t1,4,to,'Fire service elevator')
 }
 function incident(){
  // The radio calls refer to a role or group. These route IDs do not
  // assert that the same individual made all the reports.
  for(let j=0;j<6;j++){
   const a=responder(2,4,1,sec(9,10), 'advance',j);
   a.source='upper2';
   hold(a,sec(9,16,5)+j,'Staging','post');
   takeCar(a,1,40,sec(9,16,44)+j,sec(9,17,40)+j);
   startWell(a,sec(9,18,6)+j*2,40);
   well(a,sec(9,22)+5.5*j,43,'B stair · 43');
   well(a,sec(9,32)+5.5*j,55,'Reported at 55');
   well(a,sec(9,47)+5.5*j,70,'To upper levels');
   well(a,sec(9,54)+5.5*j,78,'Near 78');
   go(a,a.time+25,plan(2,7+j*.83,5,height(2,78)),'Sky lobby operations');
   hold(a,C2,'Working near 78','post')
  }
  for(let j=0;j<5;j++){
   const a=responder(2,4,1,sec(9,25,18),'equipment',j);a.source='haz';
   takeCar(a,1,40,sec(9,30)+j,sec(9,31)+j);
   startWell(a,sec(9,32)+j*2,40);well(a,sec(9,41)+j*3,48,'Equipment team on B');
   well(a,sec(9,54)+j*4,55,'Toward level 55');
   hold(a,C2,'Rest and operations','post')
  }
  for(let w of [1,2]){
   const split=w===1?42:20;
   for(let u=0;u<split;u++){
    const station=u%11===9,st=u%5===0?0:u%7===3?2:1;
    const t=(w===1?sec(8,50):sec(9,6))+u*(w===1?86:143);
    const n=u%2?5:6;
    const limit=w===1?C2+chance(45,358):C2;
    const climbRate=chance(84,141),start=t+chance(121,414);
    const goal=min(w===1?43:77,int(21,64));
    for(let j=0;j<n;j++){
     const a=responder(w,4,st,t,'company',j);
     a.group=u+1;
     const use16=w===1&&u===12,use40=w===2&&u>5&&u<13&&u%2===0;
     const launch=start+5.5*j;
     const from=use16?16:use40?40:stairs[w][st].bottom;
     if(station||launch+100>limit){hold(a,limit,'Lobby assignment','post')}
     else{
      hold(a,launch-39,'Await assignment','post');
      if(use16||use40){
       takeCar(a,1,from,launch-14,launch+39);
       a.source=use16?'lift16':'lift40'
      }
      startWell(a,a.time+(from>3?27:from===1?41:74),from,from===2?'To mezzanine stair':'To assigned stair');
      const floors=max(0,min(goal-from+(use40?36:0),floor((limit-a.time)/climbRate)));
      const dest=from+floors;
      if(floors)well(a,a.time+floors*climbRate,dest,'Search and ascent');
      hold(a,limit+j*3,'Search and assistance','post')
     }
     if(w===1&&a.time<C1-30){
      if(a.stairFloor){
       const f=a.stairFloor,b=stairs[1][st].bottom;
       if(f>b)well(a,a.time+(f-b)*(29+(u%6)*3.3),b,'Withdrawal after South collapse');
       if(a.time<C1-78)leave(a,a.time+(b===1?39:71),true)
      }else leave(a,a.time+47,true)
     }
    }
   }
   for(let i=0;i<(w===1?12:8);i++){
    const role=i<2?6:5,s=i%5===4?2:i%4===2?0:1;
    let at=(w===1?sec(8,51):sec(9,11))+i*185;
    if(i===0&&w===2)at=sec(9,29);
    for(let j=0;j<(role===6?6:5);j++){
     const a=responder(w,role,s,at,role===5?'police':'medical',j);
     const releaseAt=w===1?(C2+65+45*(i%4)+j*3):C2;
     if(role===6||i%3===1){
      const h=role===6?0:height(w,2);
      go(a,a.time+62,plan(w,role===6?-15+j:22.2,j*1.4-2,h),role===6?'Lobby triage':'Exit guidance');
      hold(a,releaseAt,role===6?'Medical assistance':'Directing evacuees','post');
      if(w===1)leave(a,a.time+76,true)
     }else{
      const b=stairs[w][s].bottom;
      startWell(a,a.time+82+j,b);
      const rate=74+3*(i%6);
      const dest=min(44,b+floor((releaseAt-a.time-26)/rate));
      if(dest>b)well(a,a.time+(dest-b)*rate,dest,'Search and assistance');
      hold(a,releaseAt,'Assisting on level','post');
      if(w===1){
       well(a,a.time+(dest-b)*32,b,'Withdrawal');
       if(a.time<C1-84)leave(a,a.time+80,true)
      }
     }
    }
   }
  }
 }
 for(const w of towers)buildPopulation(w);
 for(const w of [1,2])retained(w);
 laterSeven();incident();
 for(const a of people){
  const q=a.steps.at(-1);
  a.end=min(deadline[a.w],q?.end??a.at);
  if(a.responder&&a.exit>=deadline[a.w])a.exit=null;
  if(a.exit==null&&a.cut==null&&a.end<deadline[a.w])a.cut=a.end;
  a.depart??=a.cut??a.at
 }
 fitDepartures(people);
 const landings=U.egressQueues.arrange(people);
 U.refuge.index(people);
 const base={people,byID,bins,ids,resID,landings};
 base.morning=U.morning?.install(base);return base
}
function floorAt(w,z){
 const h=w===7?SEVEN.z:U.S.z[w];
 let lo=1,hi=top(w);
 while(lo<hi){const n=(lo+hi+1)>>1;if(h[n]<z+.085)lo=n;else hi=n-1}
 return lo
}
function current(a,t){
 if(t<a.at||t>=a.end)return null;
 let q=0;const v=a.steps;
 if(a.entryOffset&&t>=a.settled)q=a.entryOffset;
 while(q<v.length-1&&t>=v[q].end)q++;
 return v[q]
}
function state(a,t,out={},motion=true){
 if(a.record)return U.namedAccounts.sample(a,t,out);
 const p=current(a,t);if(!p)return null;
 out.p=p;out.transfer=0;out.stepNumber=null;out.d=null;out.speed=0;out.slope=0;out.lift=false;
 const k=p.kind,duration=p.end-p.start,u=clamp((t-p.start)/duration);
 if(k==='stairs'){
  const phase=(p.hi>p.lo?a.group||a.role:a.a*1.68)+.21*a.seed;
  const mov=p.times?0:smoothTravel(p,t,phase,out);
  const r=stairs[a.w][a.a];
  const d=p.times?U.egressQueues.coordinate(p,r,t,out):mix(p.d0,p.d1,mov);
  const lane=a.w!==7&&a.a===1?(p.d1>p.d0?-.465:a.lane>0?.45:0):a.lane;
  const u=clamp(min(t-p.start,p.end-t)/1.38);
  r.sample(d,lane*u*u*(3-2*u),out);
  if(p.d1<p.d0){out.yaw+=PI;out.slope*=-1;out.stepNumber*=-1;out.stepRise*=-1}
  out.floor=floorAt(a.w,out.z);
  if(out.transfer)out.floor=out.transfer;
  out.stride=out.d*(p.d1>p.d0?1:-1)
 }else{
  const v=p.from,q=p.to;
  const s=k==='lift'?u*u*(3-2*u):u;
  if(p.line){
   p.line.at(u*p.line.len,0,out);out.speed=p.line.len/duration
  }else{
   out.x=mix(v[0],q[0],s);out.y=mix(v[1],q[1],s);out.z=mix(v[2],q[2],s);
   out.yaw=v===q?a.seed*PI*2:Math.atan2(q[1]-v[1],q[0]-v[0]);
   if(k==='lift')out.lift=true;else out.speed=dist(v,q)/duration
  }
  out.stride=(t-p.start)*out.speed;
  out.floor=floorAt(a.w,out.z)
 }
 out.kind=out.transfer?'transfer':p.kind;out.agent=a;
 out.work='';out.routine=false;out.wake=0;
 if(k==='stand'&&t<A1)U.floorRoutine?.step(a,t,out);
 out.upper=out.kind==='unknown'&&!!a.lastFloor;out.action='';out.estimate=out.upper&&motion;
 if(out.estimate)U.floorActivity.sample(a,t,out)
 return out
}
function describe(o){
 if(!o)return 'Outside the modelled interval';
 const a=o.agent,r=letters(a.w)[a.a];
 if(o.routine)return o.work+' · floor '+o.floor;
 if(o.upper)return (o.action||'Last modelled area')+' · F'+o.floor;
 if(o.transfer)return 'Level '+o.transfer+' · transfer on '+r;
 switch(o.kind){
  case 'stairs':return (o.p.hi>o.p.lo?'Up':'Down')+' '+r+' · near '+o.floor;
  case 'lift':return o.p.label+' · near '+o.floor;
  case 'unknown':return 'Last modelled area · level '+o.floor;
  case 'commute':case 'out':case 'approach':return o.p.label;
  case 'lobby':return o.p.label;
  default:return o.p.label+' · '+o.floor
 }
}
let library;
function build(){return library??=catalog()}
U.egressStudy={roles,build,state,current,describe,floorAt,deadline,tally,knownSouth,sec,quantile,released}
})(SiteStudy);
