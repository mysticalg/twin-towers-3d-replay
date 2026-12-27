/* Reversible upper-floor scenarios. Thermal values are indices from the
   modelled gas layer, never exposure measurements or individual records. */
((U)=>{
'use strict';
const {min,max,abs,hypot,round,floor}=Math;
const {H,clock,escapeRoutes:R,openings:O,fireData:F,clamp,random}=U;
const cache=new Map(),spacing=1.016;
const faceName=['North','East','South','West'];
const floorKey=(w,f)=>1000*w+f;
const groups=new Map(),ranks=new Map(),stops=new Map(),initial=new Map();
// Conservative footprint for the activity layer. The replay omits a triangle
// where a contour vertex is missing. Skip the adjacent cells in either case.
// These are gaps in the model coverage, not proof of the physical void outline.
const gaps=new Map();
function missing(w,f){
 const id=floorKey(w,f);if(gaps.has(id))return gaps.get(id);
 const B=U.bending,out=[];gaps.set(id,out);
 if(!B?.floorSet[w]?.includes(f))return out;
 const {n}=B,dd=H*2/(n-1),maps=(w===1?['A','B']:['C','D']).map(c=>B.data(B.stage(c,f,0).first));
 let prev=new Map();
 for(let i=1;i<n-2;i++){
  const next=new Map();
  const invalid=j=>{
   const k=i*n+j;
   for(const a of maps)if(!Number.isFinite(a[k]+a[k+1]+a[k+n]+a[k+n+1]))return true;
   return false
  };
  for(let j=1;j<n-2;j++){
   if(!invalid(j))continue;
   const lo=j;while(j<n-3&&invalid(j+1))j++;
   const key=lo*n+j,old=prev.get(key);
   if(old){old[1]-=dd*.5;old[3]+=dd;next.set(key,old)}
   else{
    const box=[(lo+j+1)*dd*.5-H,H-(i+.5)*dd,(j+1-lo)*dd,dd];
    next.set(key,box);out.push(box)
   }
  }
  prev=next
 }
 return out
}
function brokenEdge(w,f,x,y){
 // Approximate clearance for the torn central section on the north wall.
 // A clearance for the staging of the figures, not a surveyed void outline.
 return w===1&&f>=94&&f<=97&&y>(f===94?28.04:26.9)&&x> -5.4&&x<(f===94?9.18:8.04)
}
function space(a,m){
 const id=floorKey(a.w,a.lastFloor),pt=a.pt;
 let cohort=initial.get(id);
 if(!cohort){cohort=[];initial.set(id,cohort)}
 const [x,y]=m.local(pt);
 for(let j=0;j<1650;j++){
  const angle=j*2.39996+random(a.key)*6.28,d=j===0?0:.71+.36*Math.sqrt(j);
  const u=x+Math.cos(angle)*d,v=y+Math.sin(angle)*d;
  if(max(abs(u),abs(v))>30.92||!m.safe(u,v)||brokenEdge(a.w,a.lastFloor,u,v)||cohort.some(k=>(k[0]-u)**2+(k[1]-v)**2<.585))continue;
  const dst=R.plan(a.w,u,v,pt[2]);pt[0]=dst[0];pt[1]=dst[1];cohort.push([u,v]);return
 }
}
const index=people=>{
 groups.clear();cache.clear();ranks.clear();stops.clear();initial.clear();
 for(const a of people)if(a.lastFloor){
  const id=floorKey(a.w,a.lastFloor);
  const k=groups.get(id)||0;groups.set(id,k+1);a.rank=k;
  if(!ranks.has(id)){ranks.set(id,[]);stops.set(id,new Map())}
  ranks.get(id).push(a)
 }
 // Reserve adjacent space for the pair before placing the larger groups.
 ranks.get(1094)?.sort((a,b)=>Number(b.id==='1-7821')-Number(a.id==='1-7821'));
 ranks.get(1103)?.sort((a,b)=>Number(!!gathering(b))-Number(!!gathering(a)));
};
function zone(w,f,t){
 const start=clock[w].at,minute=max(0,floor((t-start)/60));
 const now=start+60*minute,facets=[0,1,2,3].map(j=>O.at(w,j,t));
 const step=facets.map(p=>p?.at||0).join('-');
 const sliced=!!INTERIOR.maps[(w===1?'A':'C')+f]&&minute>=15;
 const key=[w,f,sliced||w===1&&f===95?minute:0,step].join(':');
 if(cache.has(key))return cache.get(key);
 const gas=F.fieldAt(w===1?'A':'C',f,now,true,false);
 const span=2*H,activeArea=!!gas.a,hasEdges=O.bayIndex(w,f,1)>=0;
 const faces=[];
 const offset=O.bayIndex(w,f,1)-1;
 for(let face=0;face<4;face++){
  const q=facets[face],fc=new Uint8Array(60),sm=new Uint8Array(60),risk=new Float32Array(60);
  if(q&&hasEdges)for(let i=1;i<=58;i++){
   const fire=fc[i]=q.fire[offset+i],smoke=sm[i]=q.smoke[offset+i];
   risk[i]=max(fire===4?1:fire===3?.94:fire===2?.62:0,smoke===1?.79:smoke===2?.33:0)
  }else{fc.fill(5);sm.fill(5)}
  faces.push({fc,sm,risk,at:q?.at})
 }
 const field=(x,y)=>activeArea?F.temperature(gas,.5+x/span,.5-y/span):-1;
 function exposure(x,y){
  const a=abs(x),b=abs(y),d=H-max(a,b);
  let heat=activeArea?clamp((field(x,y)-100)/111):0;
  if(!hasEdges||d>9.2)return heat;
  const side=a>b?x>0?1:3:y>0?0:2,face=faces[side];
  const s=(side===0?x:side===1?-y:side===2?-x:y)/spacing+29.5;
  const k=clamp(round(s),1,58);
  let near=face.risk[k];
  for(let j=max(1,k-4);j<=min(58,k+4);j++)near=max(near,face.risk[j]*(1-.195*abs(j-k)));
  return max(heat,near*clamp((9.2-d)/6.4))
 }
 const local=(x,y)=>w===1?exposure(x,y):exposure(-y,x);
 function position(face,bay,depth){
  const d=H-depth,u=(bay-29.5)*spacing;
  return face===0?[u,d]:face===1?[d,-u]:face===2?[-u,-d]:[-d,u]
 }
 const banks=[];
 const fixed=w===1&&f===95&&now>=32310&&now<32730;
 // Group around runs of open windows. An opening on its own does not
 // establish anyone's presence. Unknown glass is never scored as open.
 for(let i=0;i<4;i++){
  const {fc,sm}=faces[i];
  const weight=new Float32Array(59);
  for(let j=1;j<=58;j++)weight[j]=exposure(...position(i,j,1.05))+.56*exposure(...position(i,j,3.1));
  for(let b=4;b<=55;b++){
   let access=0,danger=0,light=0;
   for(let j=b-3;j<=b+3;j++){
    danger+=weight[j];
    const open=fc[j]===1&&sm[j]!==1;
    if(open)access+=sm[j]===0?1:.56;
    if(fc[j]===5||sm[j]===5)light+=.08;
   }
   const typed=fixed&&i===3&&b===44;
   const score=(typed?18:0)+access*.92-danger*2.7-light+random(floorKey(w,f)*1703+i*217+b)*.55;
   banks.push({face:i,bay:b,open:access,threat:danger/10.92,score,typed})
  }
 }
 banks.sort((a,b)=>b.score-a.score);
 const best=[];
 for(const bank of banks){
  if(best.some(k=>k.face===bank.face&&abs(k.bay-bank.bay)<7))continue;
  best.push(bank);if(best.length===18)break
 }
 const obj={w,f,now,faces,gas,activeArea,hasEdges,exposure,position,field,best,local,step,minute};
 cache.set(key,obj);return obj
}
// The Observer describes 104 around 09:01 and 09:35 and 103/106 at 09:35.
// The room
// outlines, staggered arrivals, subsequent moves and individual positions
// are model choices. Allocate only existing anonymous routes on this floor.
function gathering(a){
 if(a.w!==1)return null;
 const f=a.lastFloor,n=f===106?70:f===104?51:f===103?2:0;
 if(!n)return null;
 const total=groups.get(floorKey(1,f)),rank=(43*a.rank+7)%total;
 if(rank>=n)return null;
 const start=f===106?32640:f===104?31780:34190;
 const finish=f===104?32485:34336;
 const u=random(16225+a.key*157),v=random(9011+a.key*621);
 return {n,rank,start:start+(finish-start)*u,until:34593+1111*v}
}
function cornerGoal(a,nav,t,q,x,y,i){
 const c=gathering(a);
 if(!c||t<c.start||t>c.until)return;
 const f=a.lastFloor,r=c.rank;
 const room=f===104,pair=f===103;
 // One zone beside the west wall on 106. Farther inside on 104.
 // Smoke or a blocked bay shifts a destination within the same zone.
 const tier=pair?0:floor(r/(room?9:14)),place=pair?r:r%(room?9:14);
 const d=(room?1.10:.963)+(room?.997:.812)*tier;
 const along=pair?27.66-.95*place:(room?29.59:28.92)-place*(room?.963:.858);
 const j=random(19721+a.key*929),k=random(7751+a.key*145);
 const U=along+(j-.5)*.24+(tier%2)*.28;
 const V=H-d+(k-.5)*.19;
 let u=room?-U:-V,v=room?V:U;
 const current=q.local(x,y);
 const within=x< -19.8&&y>(room?21:15.3);
 if(within&&current<.36&&t>c.start+124){
  // Keep the group together, but let someone a row or two back
  // approach when a neighbouring opening clears for the first time.
  const side=room?0:3,s=room?y:-x;
  if(!pair&&s>27.2&&s<31.12){
   const near=room?x:y,j=round(near/spacing+29.5);
   const {fc,sm}=q.faces[side];
   for(let d of [0,-1,1,-2,2]){
    const k=j+d;
    if(k<1||k>58||fc[k]!==1||sm[k]!==0)continue;
    const target=q.position(side,k,.61);
    const risk=q.local(...target);
    if(risk>.275||!nav.safe(...target))continue;
    return {target,label:'Toward an opening by the group',q,risk,current,inward:s}
   }
  }
  return null
 }
 // Two anonymous routes use one bay in this scenario. Pick a charted
 // opening with little adjacent smoke. Fall back if the window is unsafe.
 if(pair){
  const west=q.faces[3];
  let best=Infinity,choice;
  for(let k=48;k<=58;k++){
   if(west.fc[k]!==1||west.sm[k]!==0)continue;
   const mid=(k-29.5)*spacing,b=-H+.91,e=mid+(r?-.378:.378);
   const risk=max(q.local(b,mid-.378),q.local(b,mid+.378));
   if(risk>.29||risk>=best||!nav.safe(b,e))continue;
   best=risk;choice=[b,e]
  }
  if(choice)return {target:choice,label:'Toward the northwest windows',q,risk:best,current}
 }
 let best=Infinity,target;
 for(let l=0;l<53;l++){
  const mag=l===0?0:.87*min(8,1+floor((l-1)/7));
  const angle=l*2.39996+6.283*j;
  const b=u+mag*Math.cos(angle),e=v+mag*Math.sin(angle);
  if(b> -19.85||e<(room?21.5:15.8)||max(abs(b),abs(e))>30.92||!nav.safe(b,e))continue;
  const h=q.local(b,e);
  if(h>.51&&h>=current-.05)continue;
  const score=mag*.026+h;
  if(score<best){best=score;target=[b,e]}
  if(best<.03)break
 }
 if(!target)return;
 const risk=q.local(...target);
 const label=current>.46&&risk<current-.15?'Away from smoke toward the group':room?'Toward the northwest room':'Toward the northwest windows';
 return {target,label,q,risk,current}
}
function endpoint(a,nav,t,x,y,i){
 const w=a.w,f=a.lastFloor,q=zone(w,f,t);
 const anchor=cornerGoal(a,nav,t,q,x,y,i);
 if(anchor!==undefined)return anchor;
 // A front-rank person keeps the opening while usable. Moving an
 // entire group to a new random row each review made bays empty in turn.
 if(i>0&&max(abs(x),abs(y))>31.12){
  const X=w===2?-y:x,Y=w===2?x:y;
  const side=abs(X)>abs(Y)?X>0?1:3:Y>0?0:2;
  const j=round([X,-Y,-X,Y][side]/spacing+29.5),win=q.faces[side];
  const hold=win.fc[j]===1&&win.sm[j]===0&&q.local(x,y)<.275;
  if(hold&&!(w===1&&f===95&&side!==3&&t>=32310&&t<32730))return null
 }
 const n=groups.get(floorKey(w,f)),rank=a.rank;
 const divisor=n>155?22:n>30?15:9;
 const nBanks=max(1,Math.ceil(n/divisor)),group=rank%nBanks,seat=floor(rank/nBanks);
 const r=random(12773+a.key*1261),adjust=random(31201+a.key*70+i*23);
 let bank=q.best[group];
 if(!bank)return null;
 // A modest number stay deeper in the room or close to the core.
 const inside=r<.16,drift=inside?5.5+adjust*5.2:0;
 const tier=floor(seat/6);
 let b=bank.bay+(seat%6-2.5)*.97+(adjust-.5)*.32;
 if(bank.typed)b=[41,43,44,45,46,47][seat%6];
 const depth=min(14,1.02+tier*.87+drift+adjust*.49);
 const local=(v)=>w===1?v:[v[1],-v[0]];
 let target=local(q.position(bank.face,b+(adjust-.5)*.36,depth));
 const current=q.local(x,y);
 // Keep settled groups together while the window run remains usable.
 // Re-evaluate if a face becomes smoky or a warm region moves in.
 if(i>0&&current<.24&&!bank.typed&&max(abs(x),abs(y))>26.2&&
    (bank.open<.6||hypot(x-target[0],y-target[1])>9&&adjust<.77)){
  const across=(adjust-.5)*2.35;
  if(abs(x)>abs(y))target=[clamp(x+(r-.5)*.45,-30.93,30.93),clamp(y+across,-29,29)];
  else target=[clamp(x+across,-29,29),clamp(y+(r-.5)*.45,-30.93,30.93)];
 }
 let risk=q.local(...target);
 if(risk>.35||!nav.safe(...target)){
  for(let j=0;j<9;j++){
   const k=q.best[(group+3*j+1)%q.best.length];
   const cand=local(q.position(k.face,k.bay+(seat%6-2.5)*.92,1.1+(.95*tier)+adjust*.62));
   const v=q.local(...cand);
   if(nav.safe(...cand)&&v<risk){target=cand;risk=v}
  }
 }
 if(!nav.safe(...target)||risk>.53&&risk>current-.05)return null;
 const goal=max(abs(target[0]),abs(target[1]));
 const label=current>.45&&risk<current-.15?'Moving away from a warmer or smoky area':goal<26.2?'Regrouping inside':goal>27&&max(abs(x),abs(y))>26.2?'Moving along the windows':'Toward a window group';
 return {target,label,q,risk,current}
}
// Avoid warmer regions on a chart where an alternate path exists.
// Cost is a visual heuristic. It is not a tenability threshold.
function route(nav,q,x,y,u,v){
 const regular=nav.route(x,y,u,v);if(!regular.length)return regular;
 if(!q.activeArea&&!q.hasEdges)return regular;
 let a=x,b=y,highest=0;
 function segment(x0,y0,x1,y1){
  const n=max(1,Math.ceil(hypot(x1-x0,y1-y0)*1.35));let worst=0;
  for(let i=0;i<=n;i++)worst=max(worst,q.local(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n));
  return worst
 }
 for(const [c,d] of regular){highest=max(highest,segment(a,b,c,d));a=c;b=d}
 if(highest<.32)return regular;
 const {xy,edges,N,nearest,clear}=nav,origin=nearest(x,y),dest=nearest(u,v);
 if(origin<0||dest<0||dest===origin)return regular;
 const n=N*N,expense=new Float32Array(n),prev=new Int16Array(n);expense.fill(Infinity);prev.fill(-1);
 const visited=new Uint8Array(n),open=[],cellRisk=q.cost??=new Float32Array(n).fill(-1);
 const end=xy(dest);
 const put=(k,cost)=>{
  const [a,b]=xy(k),h=cost+hypot(a-end[0],b-end[1]);
  let i=open.length;
  while(i>0&&open[(i-1)>>1].h>h){open[i]=open[(i-1)>>1];i=(i-1)>>1}
  open[i]={k,h}
 };
 const pop=()=>{
  const first=open[0],p=open.pop();
  if(open.length){
   let i=0;
   while(i*2+1<open.length){
    let j=i*2+1;if(j+1<open.length&&open[j+1].h<open[j].h)j++;
    if(open[j].h>=p.h)break;
    open[i]=open[j];i=j
   }
   open[i]=p
  }
  return first.k
 };
 put(origin,0);expense[origin]=0;
 while(open.length){
  const k=pop();if(visited[k])continue;
  visited[k]=1;if(k===dest)break;
  for(const j of edges[k]){
   if(visited[j])continue;
   const d=abs(k-j),p=cellRisk[j]<0?cellRisk[j]=q.local(...xy(j)):cellRisk[j];
   const e=expense[k]+(d===1||d===N?1:1.414214)*(1+24*p*p);
   if(e<expense[j]){expense[j]=e;prev[j]=k;put(j,e)}
  }
 }
 if(!visited[dest])return regular;
 const path=[[u,v]];
 for(let i=dest;i!==-1;i=prev[i])path.push(xy(i));
 path.push([x,y]);path.reverse();
 const out=[];let at=0;
 while(at<path.length-1){
  let b=at+1;
  if(!clear(...path[at],...path[b]))return regular;
  let tolerance=max(.21,q.local(...path[at])+.025);
  for(let j=at+2;j<path.length;j++){
   if(!clear(...path[at],...path[j])||segment(...path[at],...path[j])>tolerance)break;
   b=j
  }
  out.push(path[b]);at=b
 }
 return out
}
// Reserve standing space in chronological intervals. Build in a fixed
// order within the floor so seeking, filtering and camera changes agree.
const roster=a=>ranks.get(floorKey(a.w,a.lastFloor));
const hash=(x,y)=>Math.floor(x/2)*64+Math.floor(y/2);
function reserve(a,nav,legs,p){
 const b=stops.get(floorKey(a.w,a.lastFloor));
 for(let i=0;i<=legs.length;i++){
  const [x,y]=nav.local(i?legs[i-1].line.v.at(-1):p.from);
  const start=i?legs[i-1].end:p.start,end=legs[i]?.start??p.end;
  const k=hash(x,y);
  if(!b.has(k))b.set(k,[]);
  b.get(k).push({x,y,start,end})
 }
}
// Align near-wall stops to actual bays. One front position and a staggered
// second rank in each opening. The route solver, not the camera, places them.
// Reject windows with fire, heavy smoke, missing slab or a blocked approach.
function rankAt(a,q,x,y,good){
 const radius=max(abs(x),abs(y));
 if(radius<27.6||!q.hasEdges)return;
 const X=a.w===2?-y:x,Y=a.w===2?x:y;
 const side=abs(X)>abs(Y)?X>0?1:3:Y>0?0:2;
 const target=[X,-Y,-X,Y][side]/spacing+29.5;
 const {fc,sm}=q.faces[side],j=round(target),sgn=a.seed<.5?-1:1;
 const r=random(a.key*29+101);
 let winner,price=1000;
 for(let i=0;i<13;i++){
  const b=j+sgn*(i%2?1:-1)*Math.ceil(i*.5);
  if(b<1||b>58||fc[b]!==1||sm[b]!==0&&sm[b]!==2)continue;
  const base=abs(b-target)*.79+(sm[b]===2?.41:0);
  if(base>=price)continue;
  for(let row=0;row<4;row++){
   const ds=row===0?.598+.026*r:row===1?1.067+.061*r:row===2?1.566+.081*r:2.118+.1*r;
   const stagger=row===0?(r-.5)*.083:(row%2?1:-1)*sgn*(.152+.091*r);
   const [u,v]=q.position(side,b+stagger,ds);
   const xy=a.w===2?[v,-u]:[u,v];
   const score=base+[0,.73,1.42,2.46][row]+q.local(...xy)*2.58;
   if(score>=price||!good(...xy,true))continue;
   price=score;winner=xy;
  }
 }
 return winner
}
function spot(a,nav,q,x,y,t,inward=0){
 const b=stops.get(floorKey(a.w,a.lastFloor));
 const clustered=a.w===1&&a.lastFloor>=103&&a.lastFloor<=106&&a.lastFloor!==105&&x< -15&&y>11;
 // Anticipate a long wait here. A short reservation lets a later arrival
 // occupy the same space when the first waits through several reviews.
 const meet=clustered&&gathering(a),together=meet&&meet.start<=t&&t<meet.until;
 const through=together?meet.until+319:clustered?min(t+690,meet&&t<meet.start?meet.start+3:37702):t+376;
 const threshold=max(.27,q.local(x,y)+.05);
 const good=(u,v,sill=false)=>{
  if(brokenEdge(a.w,a.lastFloor,u,v))return false;
  if(max(abs(u),abs(v))>(sill?31.24:30.98)||!nav.safe(u,v)||q.local(u,v)>(sill?min(.36,max(threshold,.32)):threshold))return false;
  if(together&&(u> -19.4||v<(a.lastFloor===104?20.6:15.7)))return false;
  const k=hash(u,v);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const ll=b.get(k+j+i*64);if(!ll)continue;
   for(const p of ll)if(p.start<=(sill||max(abs(u),abs(v))>=29.5?clock[a.w].fail:through)&&p.end>=t&&((p.x-u)**2+(p.y-v)**2)<(sill?.233:together?.461:.525))return false
  }
  return true
 };
 const opening=rankAt(a,q,x,y,good);
 if(inward&&(!opening||max(abs(opening[0]),abs(opening[1]))<=inward+.18||hypot(opening[0]-x,opening[1]-y)>3.1))return null;
 if(opening)return opening;
 if(good(x,y))return [x,y];
 const k=random(a.key*1067)*6.28;
 for(let j=0;j<(clustered?134:42);j++){
  const theta=k+2.39996*j,r=.84+Math.floor(j/(clustered?13:7))*.58;
  const u=x+Math.cos(theta)*r,v=y+Math.sin(theta)*r;
  if(good(u,v))return [u,v]
 }
 if(together){
  // In a crowded corner prefer the nearest available space just behind
  // the people at the glass. Never bypass the obstacle or smoke checks.
  let choice=null,cost=Infinity;
  for(let row=0;row<23;row++)for(let i=0;i<18;i++){
   const u=-30.92+i*.67,v=30.87-row*.69;
   const d=(x-u)**2+(y-v)**2;
   if(d>=cost||!good(u,v))continue;
   choice=[u,v];cost=d
  }
  if(choice)return choice
 }
 return null
}
U.refuge={gathering,missing,zone,endpoint,index,route,faceName,groups,cache,roster,reserve,spot,space}
})(SiteStudy);
