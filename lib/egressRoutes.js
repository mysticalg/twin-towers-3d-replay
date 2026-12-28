/* Egress geometry in site metres. Approximate stair centres read from
   NCSTAR 1-7 table 2-2. Widths describe one flight, not the whole well.
   Positions of doors, steps, turns, corridors and occupants are schematic. */
((U)=>{
'use strict';
const {S,clamp,mix}=U, {abs,min,max,hypot}=Math;
const towers=[1,2,7],centre={1:S.centre[1],2:S.centre[2],7:[31.5,165.35]};
const height=(w,f)=>(w===7?SEVEN.z:S.z[w])[f],top=w=>w===7?47:w===1?110:107;
const letters=w=>w===7?['B · East','A · West']:['A','B','C'];
const name=w=>w===7?'WTC 7':w===1?'North Tower':'South Tower';
const plan=(w,x,y,z)=>w===2?[centre[w][0]-y,centre[w][1]+x,z]:[centre[w][0]+x,centre[w][1]+y,z];
const width=(w,a)=>w===7?1.44:a===1?1.42:1.12;
const base=(w,a)=>w===7?(a?1:3):a===1?1:2;
function layout(w,a,f){
 if(w===7){
  if(f<5)return a?[-36,.8,1]:[32,-13,1];
  return a?[-24,1.7,1]:[f<23?10:2,-1.4,1]
 }
 // Keep the schematic landing clear of core 706. The centre estimates
 // have less precision than a flight width. Use the same lines in both views.
 if(a===1)return f<76?[2.94,3.65,1]:[3.8,-5.65,1];
 const right=a===0;
 if(f<42)return [right?19.5:-17.2,-6.18,0];
 if(f<48)return [right?24.5:-23.5,-12.1,1];
 if(f<76)return [right?8.75:-7.7,f>=66&&f<68?-3.32:-5.86,0];
 if(f<82)return [right?25:-23.45,9.55,1];
 return [right?8.8:-3.4,5,0]
}
function shaft(w,a,f){
 const [x,y,turn]=layout(w,a,f),flip=a===0?-1:1;
 return {x,y,turn,flip,to:(s,b,h)=>plan(w,x+flip*(turn?-b:s),y+flip*(turn?s:b),h)}
}
const dist=(a,b)=>hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
function path(pts){
 let nx=[],len=0;const v=[];
 for(const p of pts){
  if(v.length){const d=dist(p,v.at(-1));if(d<.0001)continue;len+=d}
  v.push(p);nx.push(len)
 }
 function at(s,lane=0,out={}){
  s=clamp(s,0,len);let i=1,j=v.length-1;
  while(i<j){const k=(i+j)>>1;if(nx[k]<s)i=k+1;else j=k}
  const a=v[i-1],b=v[i],u=(s-nx[i-1])/(nx[i]-nx[i-1]);
  const dx=b[0]-a[0],dy=b[1]-a[1],d=1/(hypot(dx,dy)||1);
  out.x=mix(a[0],b[0],u)-lane*dy*d;
  out.y=mix(a[1],b[1],u)+lane*dx*d;
  out.z=mix(a[2],b[2],u);
  out.yaw=Math.atan2(dy,dx);out.index=i;out.slope=(b[2]-a[2])*d;
  return out
 }
 return {v,nx,len,at}
}
// Same count in the route sampler and both rendered stairwells.
const treadCount=rise=>min(17,max(8,Math.round(rise/.184)));
function coordinates(w,a){
 const bottom=base(w,a),pts=[],flights=[],levels=[],rooms=[],segments=[];
 let len=0;
 const add=p=>{if(pts.length){const d=dist(pts.at(-1),p);if(d<.0001)return;len+=d}pts.push(p)};
 for(let f=bottom;f<=top(w);f++){
  const h=height(w,f),s=shaft(w,a,f),gate=s.to(-2.12,0,h);
  const initial=len,index=pts.length-1;
  if(f>bottom&&dist(pts.at(-1),gate)>.001){
   const from=shaft(w,a,f-1),side=a===0?1:-1;
   const put=(x,y)=>add(plan(w,x,y,h));
   if(w===7){put(from.x,from.y+side*2.12);put(s.x,from.y+side*2.12)}
   else if(a===1){put(2.01,from.y-2.12);put(2.01,s.y-2.12)}
   else if(f===42||f===48){
    const upper=f===42?s:from,lower=f===42?from:s;
    const x=side>0?21.96:-19.19;
    const connect=[[lower.x+side*2.12,lower.y+3.2],[x,lower.y+3.2],[x,upper.y+side*2.12]];
    if(f===48)connect.reverse();
    for(const [x,y]of connect)put(x,y)
   }else if(f===76||f===82){
    const inner=f===76?from:s,outer=f===76?s:from;
    const y=f===76?-.48:2.8;
    const connect=[[inner.x+side*2.12,y],[side*16.5,y],[side*16.5,6.46],[side*22.5,6.46],
     [side*22.5,outer.y+side*2.12]];
    if(f===82)connect.reverse();
    for(const [x,y]of connect)put(x,y)
   }
   add(gate);rooms.push({f,v:pts.slice(index),a,start:initial,end:len});
  }else add(gate);
  levels[f]=initial;
  if(f>=top(w))break;
  const h1=height(w,f+1),mid=(h+h1)/2,b=(width(w,a)+.08)/2;
  const begin=pts.length-1;
  for(const p of [[-2.12,b,h],[-1.4,b,h],[1.4,b,mid],[2.02,b,mid],[2.02,-b,mid],[1.4,-b,mid],[-1.4,-b,h1],[-2.12,-b,h1],[-2.12,0,h1]])add(s.to(...p));
  flights.push({f,s,h,h1,b,v:pts.slice(begin),a});
  segments.push({f,start:initial,end:len})
 }
 const p=path(pts),floors=new Uint8Array(p.nx.length),transfer=new Uint8Array(p.nx.length);
 let i=bottom;
 p.nx.forEach((v,k)=>{
  while(i<top(w)-1&&v>levels[i+1]+1e-5)i++;
  floors[k]=i
 });
 for(const r of rooms)for(let j=1;j<p.nx.length;j++)if(p.nx[j-1]>=r.start-.0001&&p.nx[j]<=r.end+.0001)transfer[j]=r.f;
 // Accumulate actual steps, keeping the phase continuous at each
 // landing. Changing speed must never make the legs cycle in reverse.
 const beats=new Float64Array(p.v.length),rises=new Float64Array(p.v.length);
 for(let j=1;j<p.v.length;j++){
  const rise=p.v[j][2]-p.v[j-1][2],span=p.nx[j]-p.nx[j-1];
  const n=abs(rise)>.01?treadCount(abs(rise)):max(1,Math.round(span/(transfer[j]?.635:.46)));
  beats[j]=beats[j-1]+n;rises[j]=rise/n
 }
 function station(f){
  f=clamp(f,bottom,top(w));const a=Math.floor(f);
  return mix(levels[a],levels[a+1]??levels[a],f-a)
 }
 const gate=f=>{const o=p.at(station(f));return [o.x,o.y,o.z]};
 function sample(d,lane=0,out={}){
  p.at(d,0,out);
  const i=out.index,a=p.v[i-1],b=p.v[i],u=(d-p.nx[i-1])/(p.nx[i]-p.nx[i-1]);
  let dx=b[0]-a[0],dy=b[1]-a[1],q=1/(hypot(dx,dy)||1);
  dx*=q;dy*=q;
  if(u<.5&&i>1||u>=.5&&i+1<p.v.length){
   const c=u<.5?p.v[i-2]:p.v[i+1],w=u<.5?a:b,g=u<.5?1:-1;
   const nx=g*(w[0]-c[0]),ny=g*(w[1]-c[1]),r=1/(hypot(nx,ny)||1);
   const f=clamp(.5-min(u,1-u)*(p.nx[i]-p.nx[i-1])/.62);
   dx=mix(dx,nx*r,f);dy=mix(dy,ny*r,f)
  }
  out.x-=dy*lane;out.y+=dx*lane;out.yaw=Math.atan2(dy,dx);
  out.floor=floors[i];out.transfer=transfer[i];out.d=d;
  const n=beats[i]-beats[i-1],r=rises[i];
  out.stepNumber=beats[i-1]+n*clamp(u);
  out.stepRise=r;out.stepRun=r?hypot(b[0]-a[0],b[1]-a[1])/n:(p.nx[i]-p.nx[i-1])/n;
  out.stepEdge=min(u,1-u)*n;
  return out
 }
 return {...p,station,gate,sample,rooms,flights,levels,bottom,w,a,beats}
}
const stairs=Object.fromEntries(towers.map(w=>[w,letters(w).map((_,i)=>coordinates(w,i))]));
function lift(w,b,f,offset=0){
 const x=w===7?5.1*b-4.6:b===3?-1.85:b===4?-8.2:-11.5+b*5.25;
 return plan(w,x+offset,w===7?6.15:b===4?-1:-.55,height(w,f))
}
function passage(w,a,from,key,late=false,busy=false){
 const side=((key%17)/16-.5),Y=w===7?7.94:height(w,2);
 const p=(x,y,h=0)=>plan(w,x,y,h);
 if(!late&&w!==7&&from[2]===0&&((w===1?from[0]:from[1]-centre[2][1])>=9.99))return [from,p(32,12.5+side*7)];
 if(w===7){
  if(from[2]<1)return [from,p(-40.7,side*2.4,0),p(-44.55,side*2.4,0)];
  const suffix=[p(17,-15+side*3,Y),p(10,-15+side*3,0),p(-15,-16+side*3),p(-19+side*4,-22.6)];
  return [from,p(18,-8+side*3,Y),...suffix]
 }
 if(late&&w===1){
  return from[2]>3?[from,p(-22+side*2,-17,Y),p(-26+side*2,18,Y),p(-26+side*2,32.32,Y)]:
   [from,p(-8,-5+side*4),p(-27,-5+side*4),p(-32.32,-6+side*4)]
 }
 const l=busy?4:3;
 return from[2]>3?[from,p(20.8,side*l-2,Y),p(24.4+side*l,-3,Y),p(24.4+side*l,10.5),p(26,15+side*5),p(32,15+side*5)]:
  [from,p(10,11+side*6),p(23,11+side*6),p(32,12.5+side*7)]
}
function outside(w,pt,key,late=false){
 // Keep the concourse route below the plaza out of the exterior pass.
 // The next turn is a schematic choice among perimeter exits, not a sighting.
 const v=(U.random(37*key+11)-.5)*4.8,route=U.random(11*key+9),v2=(U.random(43*key+3)-.5)*4.5;
 const at=(x,y,z=0)=>[x,y,z];
 let walk=[pt];
 const add=(...q)=>walk.push(...q);
 const outdoors=label=>{walk.door=walk.length-1;walk.street=label};
 if(w===7){
  outdoors('Leaving toward Washington Street');
  if(pt[1]>157)add(at(-19+v,166),at(-32+v,202));
  else add(at(-1.4+v,138.1),at(-17.5+v,134.5),at(-23+v,155),at(-36+v,201));
  // Washington Street continues north along the west side of the block
   // beyond Barclay. Move out to the sidewalk before turning up the street.
   if(route<.53)add(at(-48+v2,212),at(-83+v2,216),at(-87+v2,226),at(-96+v2,255),at(-109+v2,292));
  else add(at(-45,211+v2),at(-100,213+v),at(-147,215+v2),at(-183,215+v));
  return walk
 }
 if(late&&w===1){
  outdoors('Withdrawal toward West Street');
  if(pt[2]>3)add(at(-26+v,36,pt[2]),at(-40,37+v,1.8),at(-48,40+v,0),at(-69,54+v),at(-93,69+v));
  else add(at(-46,-4+v),at(-66,-2+v),at(-100,13+v));
  const n=walk.at(-1)[1];
  add(at(-101-.32*n,n+v2),at(-140+v2,121),at(-155+v,166),at(-175+v,214));return walk
 }
 if(w===1)add(at(51,9+v),at(73,5+v),at(103,4+v));
 else add(at(56+v,-56),at(55+v,-29),at(73,-14+v),at(103,-14+v));
 if(route<.32){
  add(at(109+v,14),at(109+v,66),at(106+v,99.6));
  outdoors('On Vesey toward Church Street');
  add(at(106+v2,110),at(130,116+v2),at(201,113+v2),at(215+v,112));
  if(key%3)add(at(231,120+v),at(293,118+v),at(370,115+v2));
  else add(at(215+v,137),at(216+v2,204),at(217+v,218),at(218+v,273));
 }else if(route<.51){
  add(at(151,-24+v),at(182+v,-33),at(185+v,-88),at(200,-89+v));
  outdoors('Church Street · Cortlandt crossing');
  add(at(218,-87+v),at(252,-89+v),at(325,-90+v2),at(362,-91+v))
 }else{
  add(at(125,-3+v),at(156,-5+v),at(196,-5+v));
  outdoors('Church Street · Dey crossing');
  add(at(219,-6+v2));
  if(key%4===0)add(at(217+v,7),at(216+v2,61),at(212+v,106),at(215.5+v2,141),at(216+v,207));
  else if(key%4===1)add(at(219+v,-15),at(221+v,-82),at(224+v2,-138),at(229.8+v,-182));
  else add(at(246,-7+v),at(310,-9+v2),at(361,-10+v));
 }
 return walk
}
U.escapeRoutes={towers,centre,height,top,letters,name,plan,width,base,layout,shaft,dist,path,treadCount,stairs,lift,passage,outside}
})(SiteStudy);
