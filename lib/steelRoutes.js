/* A destination is a constraint, not an identification. All dimensions are
   site metres and all times are on the replay clock. No film frames are
   sampled here. See docs/steel-routes.html for surveys and assumptions. */
((U)=>{
'use strict';
const {S,T,C1,C2,faceNames,wall,smooth,clamp,mix}=U;
const {sin,cos,abs,min,max,hypot,PI,expm1}=Math;
const pitch=1.016,up=[0,0,1],wallY=-183.2;
const bankZ=f=>28.1+3.7084*(f-6-(f>=14?1:0));
const plus=(p,q,d=1)=>[p[0]+q[0]*d,p[1]+q[1]*d,p[2]+q[2]*d];
const minus=(p,q)=>plus(p,q,-1);
const scaled=(p,d)=>[p[0]*d,p[1]*d,p[2]*d];
const lerp=(p,q,x)=>plus(p,minus(q,p),x);
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
const wind=[1.67,-2.48,0],g=9.81;
const defs=[];
function add(id,title,w,area,f,j,floor,cols,rise,x,y,angle,slope,info={}){
 const side=faceNames.indexOf(f),z=S.z[w][floor],base=w===2?C2:C1;
 const origin=wall(w,side,j*pitch,z,-.16),normal=[...U.outward[side],0];
 // Match a bay on the still-standing part of the lower wall. The time
 // at which the descending model front reaches it is itself an estimate.
 let lo=0,hi=14;
 for(let i=0;i<34;i++){
  const m=(lo+hi)/2;
  if(U.facadeFront(w,m)>z+rise*.5+6.4)lo=m;else hi=m
 }
 const claim=(lo+hi)/2;
 // When a sheet ends up in the footprint it can be clear of the panel
 // above and still attached at its foot. Keep the same frame in place
 // until the descending front can clear it. No inwards flight into a wall.
 const rel=info.kind?claim:solve(t=>U.facadeFront(w,t)-z+rise*.5+2.5,claim,14);
 defs.push({id,title,w,area,f,j,floor,side,cols,rise,x,y,angle,slope,origin,normal,
  tangent:[...U.left[side],0],base,claim,rel,index:defs.length,first:j-(cols-1)/2,
  width:(cols-1)*pitch+.36,tau:9.6,vz:-6.8,kind:'layout',...info})
}
// Bankers Trust. Two different terminal observations. Floor 29 is not
// the start of the long cut. Fig. 6-5 uses the building's own floor numbers.
add('B5','130 Liberty · large wall section',2,'bank','S',19,69,9,12.18,94.33,-181.88,0,0,
 {kind:'breach',at:10.93,tau:9.55,point:[94.3,wallY+.92,bankZ(23)+6.78],
  seat:[94.33,wallY+1.31,bankZ(8)+2.22],duration:2.52,
  span:[-1,0,-.19],axis:[-.115,-.43,1],cite:'FEMA 403 · 6-4 to 6-6',
  note:'The survey points to one or more pieces of the south wall. The opening begins above floor 23. A large section hung over the debris at floor 8.'});
add('B4','130 Liberty · floor 29 column',2,'bank','S',-8,73,1,5.55,96.25,-182.66,0,0,
 {kind:'column',at:10.54,tau:11.7,point:[95.89,wallY+.52,bankZ(29)+2.48],
  seat:[96.25,wallY+.54,bankZ(29)+2.335],duration:.38,
  span:[-1,0,0],axis:[2.5,1.68,4.67],cite:'FEMA 403 · 6-4',
  note:'A separate WTC 2 column was embedded in the north edge of the slab at floor 29. Its original wall and exact position along that edge are uncertain.'});
add('W90','90 West Street · lower façade',2,'west90','S',10.5,67,8,10.98,20.8,-223.34,0,0,
 {kind:'base',tau:10.9,point:[21.6,-223.94,6.26],seat:[20.8,-223.62,5.4],duration:.71,
  span:[-1,-.02,.08],axis:[.09,-.28,1],cite:'MCEER · figure 3.23',
  note:'A photograph shows a large piece of WTC 2 façade at the base of 90 West Street. The street corner and orientation here are approximate.'});
// West Street. FEMA 403 §§7.2.1–2 and the later aerial are recorded
// separately. Their geometry constrains the end conditions only.
const wfcZ=f=>6.2+(f-2)*3.68;
const axis20=[-.21,.78,.59],corner=[-172.93,38.2,wfcZ(20)];
const outside=7.62,rise20=3*3.6576;
const seat20=plus(corner,axis20,(rise20/2-outside)/hypot(...axis20));
add('F20','3 WFC · floor 20 tree',1,'wfc','W',19,83,3,rise20,seat20[0],seat20[1],0,0,
 {kind:'corner',tau:10.76,point:[-171.27,37.68,wfcZ(26)+1.38],seat:seat20,duration:1.14,
  span:[.95,.28,-.16],axis:axis20,hitAxis:[-.18,.27,1],anchor:corner,
  cite:'FEMA 403 · pp. 7-5 to 7-7 · MCEER 3.20',
  note:'A three-story section from WTC 1 hung from floor 20 at the southeast corner. About 25 ft (7.6 m) projected beyond the wall. The survey puts the corner damage on floors 17–26.'});
add('F17','3 WFC · floor 17 fragment',1,'wfc','W',14,78,1,4.86,-171.51,38.16,0,0,
 {kind:'fragment',tau:8.7,point:[-171.6,38.79,wfcZ(17)+1.93],seat:[-171.51,38.16,wfcZ(17)+.76],duration:.32,
  span:[0,1,0],axis:[-.83,.26,.49],hitAxis:[-.33,.12,.94],
  cite:'FEMA 403 · p. 7-7',note:'Smaller steel from the North Tower penetrated floor 17. This example is separate from the assembly that hung higher up the corner.'});
add('WG','Winter Garden · roof opening',1,'garden','W',-5,86,3,10.97,-206.6,-.12,0,0,
 {kind:'aerial',tau:12.6,point:[-206.11,.21,36.08],seat:[-206.6,-.12,33.83],duration:.62,
  span:[0,1,.42],axis:[-.975,-.043,.224],hitAxis:[-.991,-.041,.124],bare:true,
  cite:'NOAA · 23 September · FEMA 403 §7.2.1',
  note:'The aerial shows a rust-coloured object across an opening on the south slope of the stepped roof. This reconstruction tests a WTC 1 outer-wall panel. Its identification and the flight are uncertain.'});
add('GE','Winter Garden · east face',1,'garden','W',2.5,76,12,29.42,-158,14.8,0,0,
 {kind:'east',tau:12.1,point:[-155.34,14.08,28.92],seat:[-157.6,18.2,10.4],duration:1.25,
  span:[.05,.97,-.18],axis:[-.764,.19,.584],hitAxis:[-.48,.16,.86],
  cite:'FEMA 403 · figures 7-3 and 7-4 · MCEER 3.21',
  note:'North Tower exterior steel accumulated against the east face near the pedestrian bridge. This large section represents the leaning, folded mass. Its original extent is unknown.'});
add('GS','Winter Garden · WFC 3 setback',1,'garden','W',14.5,74,10,26.82,-163.5,28.1,0,0,
 {kind:'setback',tau:10.44,point:[-169.54,31.1,48.12],seat:[-165.2,30.7,18.1],duration:1.51,
  span:[.79,.59,.21],axis:[-.55,.60,.58],hitAxis:[-.64,.34,.71],
  cite:'FEMA 403 · §7.2.2 and figure 7-4',
  note:'Large exterior sections rested on the setback and leaned against 3 WFC. Eight upper stories of its ten-story octagonal extension collapsed. The sequence and individual panel shapes are estimated.'});
add('GN','Winter Garden · east arch',1,'garden','W',-13,78,5,12.58,-194,13.8,0,0,
 {kind:'arch',tau:11.06,point:[-194.1,14.13,34.26],seat:[-194.9,13.48,9.61],duration:.98,
  span:[1,.03,-.15],axis:[-.16,.87,-.51],hitAxis:[-.43,.49,-.75],bare:true,
  cite:'FEMA 403 · figure 7-3 · NOAA · 23 September',
  note:'The larger gap opens on the north side of the next arch. This panel illustrates a possible penetration. Its further descent into the hall is conjectural.'});
// Building-scale evidence. One representative assembly for each damage
// area, not a count of incoming pieces and not a recovered sample code.
add('B6','Hotel · first opening',2,'hotel','W',7,58,9,18.29,1.3,-97,-.92,-.19,{kind:'area',cite:'FEMA 403 · ch. 3',note:'The first collapse tore through the middle of the hotel. The North Tower collapse later lowered this part of the wreckage again.'});
add('B7','WTC 4 · south roof',2,'four','E',-6,42,11,22,129,-99,.29,-.11,{kind:'area',cite:'FEMA 403 · ch. 4',note:'Exterior wall debris from WTC 2 damaged the southern portion of WTC 4. Its exact position in the heap is uncertain.'});
add('A3','Hotel · second collapse',1,'hotel','S',4,70,9,22,-3,-71,.81,.15,{kind:'area',cite:'FEMA 403 · ch. 3',note:'The second collapse hit the hotel again. The two passes through the roof follow different parts of the replay clock.'});
add('A4','WTC 5 · roof opening',1,'five','E',-18.5,77,8,17.96,112,54,.07,.21,{kind:'area',cite:'FEMA 403 · ch. 4',note:'Perimeter debris from WTC 1 struck WTC 5. This is one of the impact openings in the model, separate from the later fire damage.'});
add('A5','WTC 6 · interior opening',1,'six','N',-14,65,9,23,-16,65,-.1,-.36,{kind:'area',cite:'FEMA 403 · ch. 4',note:'The opening in the Customs House received debris from WTC 1. The roof opening constrains this example. The exact depth of burial is unknown.'});
// Retain the broad, previously static sheets of the old aftermath model
// in their plan positions. They are scenery with no per-piece source data.
add('S1','South · inner west pile',2,'south','W',-2,47,13,22,46,-103,.44,.24);
add('S2','South · plaza side',2,'south','E',16,39,9,32,108,-88,-.33,-.19);
add('S3','South · hotel apron',2,'south','W',-22.5,55,12,26,32.4,-131,1.54,.295);
add('S4','South · north edge',2,'south','N',-22.5,57,8,30,40,-64,-.92,.24);
add('N1','North · West Street side',1,'north','W',19.5,66,10,29,-44,20,-.35,-.43);
add('N2','North · inner north pile',1,'north','N',21,54,11,37,23,29,.21,-.24);
add('N3','North · plaza side',1,'north','E',-5.5,53,8,24,54,11,-.31,.18);
add('N4','North · southwest edge',1,'north','S',23.5,58,10,21,-32,-32,-1,-.58);
const byID=Object.fromEntries(defs.map(e=>[e.id,e]));
const zone=id=>defs.filter(e=>e.area===id);
const enabled=(w,o)=>o.illustrated&&o.debris&&o.towers&&!o.slice&&(!o.isolate||o.inspect===w)&&!(o.cutaway&&o.inspect===w);
// Exclude the exact donor bay from the intact skin when it begins to move.
// The cuts use the same coordinates and clock as the corresponding meshes.
const cuts=defs.map(e=>{
 const low=e.origin[2]-e.rise/2,high=e.origin[2]+e.rise/2;
 return 'if('+(e.axis?'routeActive>1.5 && ':'')+'abs(wtc-'+e.w+'.)<.25 && abs(f-'+e.side+'.)<.47 && cf>='+e.claim.toFixed(6)+' && abs(s-('+(e.j*pitch).toFixed(4)+'))<'+(e.cols*pitch/2).toFixed(4)+' && L.z>='+low.toFixed(4)+' && L.z<'+high.toFixed(4)+')discard;'
}).join('\n');
function solve(fn,lo,hi){
 for(let k=0;k<46;k++){
  const m=(lo+hi)*.5;
  if(fn(m)>0)lo=m;else hi=m
 }
 return (lo+hi)*.5
}
function support(e,time){
 // The hotel is hit twice. Avoid suspending a piece over the later void.
 const f=U.groundStudy.surface(e.x,e.y,time);
 return max(e.id==='A5'?-15:.06,Number.isFinite(f)?f:0)
}
// dv/dt = gravity - (v-wind)/tau. Invert the flight equation between
// the chosen start and contact, never treat that velocity as measured.
function flight(e,d){
 const l=-e.tau*expm1(-d/e.tau);
 return plus(plus(e.origin,e.v,l),[wind[0],wind[1],-g*e.tau],d-l)
}
function velocity(e,d){
 const k=Math.exp(-d/e.tau);
 return lerp([wind[0],wind[1],-g*e.tau],e.v,k)
}
const axes=(across,along)=>{
 const z=new T.Vector3(...along).normalize(),x=new T.Vector3(...across);
 x.addScaledVector(z,-x.dot(z)).normalize();
 const y=new T.Vector3().crossVectors(z,x);
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
};
const spin=(v,a)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(...v).normalize(),a);
let started=false;
function prepare(){
 if(started)return;
 for(const e of defs){
  const {origin:p,rel,tau}=e;
  const s=e.slope,a=e.angle;
  const z=e.axis||[cos(a)*cos(s),sin(a)*cos(s),sin(s)];
  const x=e.span||[-sin(a),cos(a),0];
  if(!e.span&&dot(x,e.tangent)<0)x.splice(0,3,...scaled(x,-1));
  e.begin=axes(e.tangent,up);e.end=axes(x,z);
  // First contact is not the same pose as the caught or buried object.
  e.bearing=e.hitAxis?axes(x,e.hitAxis):e.kind==='breach'?axes([-1,0,-.06],[-.064,.102,1]):
   e.kind==='column'?axes([-1,0,0],[.46,.262,1]):
   e.kind==='base'?axes([-1,-.03,.14],[.137,-.19,1]):
   e.end.clone().multiply(spin([1,0,0],.09*sin(e.index*3.2)));
  let fixed=!!e.point;
  if(!fixed){
   const floor=support(e,e.base+26);
   e.sink=e.id==='A5'?4.25:e.id==='A3'?.19:.83;
   e.seat=[e.x,e.y,floor+e.sink];
   const dz=Math.abs(new T.Vector3(0,0,1).applyQuaternion(e.bearing).z);
   const dx=Math.abs(new T.Vector3(1,0,0).applyQuaternion(e.bearing).z);
   e.clearance=.34+e.rise*.5*dz+e.width*.5*dx;
   e.clearance=max(1.41,e.clearance);
   e.point=[e.x,e.y,floor+e.clearance];
   e.duration=.61+.14*abs(cos(e.index))
  }
  if(!e.at){
   e.v=[0,0,e.vz];
   e.at=rel+solve(d=>flight(e,d)[2]-(fixed?e.point[2]:support(e,e.base+rel+d)+e.clearance),.1,15);
   if(!fixed)e.point[2]=support(e,e.base+e.at)+e.clearance
  }
  const d=e.at-rel,l=-tau*expm1(-d/tau);
  e.v=scaled(minus(minus(e.point,p),scaled([wind[0],wind[1],-g*tau],d-l)),1/l);
  e.incoming=velocity(e,d);e.stop=e.at+e.duration
 }
 started=true
}
function center(e,t){
 prepare();
 if(t<=e.rel)return e.origin;
 if(t<=e.at)return flight(e,t-e.rel);
 const u=clamp((t-e.at)/e.duration),h=smooth(0,1,u);
 const p=lerp(e.point,e.seat,h);
 if(e.kind==='breach'){
  // The wall arrests the horizontal movement. The assembly cuts downward
  // and folds back at the lower ledge. Descent remains strictly monotone.
  p[0]+=4.26*sin(PI*u)*(1-.21*u);
  p[1]-=5.95*sin(PI*u)*(1.1-.25*u);
  const z=e.point[2]-e.seat[2];
  p[2]=e.point[2]-z*(1-(1-u)**2.12)
 }else if(e.axis){
  if(e.kind==='corner'){
   p[0]-=.53*sin(u*PI);p[1]+=.95*sin(u*PI)
  }
  p[2]=mix(e.point[2],e.seat[2],1-(1-u)**2.32)
 }else{
  const sink=mix(e.clearance,e.sink,1-(1-u)**2.5);
  p[2]=support(e,e.base+t)+sink
 }
 return p
}
function pose(e,t){
 const p=center(e,t),v=clamp((t-e.rel)/(e.at-e.rel)),u=smooth(e.at,e.stop,t);
 const q=e.begin.clone().slerp(e.bearing,v*(.76+.24*v)).slerp(e.end,u);
 if(v>0&&v<1){
  const wave=sin(v*PI);
  q.multiply(spin([0,1,0],wave*(e.axis?.16:.31)*sin(e.index*2.75+v*2.96)));
  q.multiply(spin([0,0,1],wave*(e.axis?.17:.64)*cos(1.2+e.index)))
 }
 const dir=(a,b,c)=>new T.Vector3(a,b,c).applyQuaternion(q).toArray();
 const x=dir(1,0,0),y=dir(0,1,0),z=dir(0,0,1);
 const bend=smooth(.22,1.,v)*.24+u*.76;
 return {p,x,y,z,q,u,v,bend,point:(i,l,d=0)=>{
  const curl=e.kind==='corner'||e.kind==='aerial'?0:e.axis?.078:.23;
  const crumple=e.kind==='east'||e.kind==='setback';
  // Fold the outer lengths about a break instead of pulling their ends
  // sideways, which would extend the individual columns by metres.
  const tail=crumple?max(0,abs(l)-7):0;
  const angle=tail?u*(.88+.19*sin(.29*i+1.23))*(l<0?1:-1):0;
  const fold=tail*sin(angle)+(crumple?u*.24*cos(i*1.12+l*.54):0);
  const warp=bend*(i*l*.012+i*i*.009+curl*sin(i*.54+l*.33))+fold;
  return plus(plus(plus(p,x,i),z,l-Math.sign(l)*tail*(1-cos(angle))),y,d+warp)
 }}
}
function lineOfImpact(f){
 const e=byID.B5;
 // Height of the leading lower edge while crossing this bank floor.
 const drop=clamp((e.point[2]-bankZ(f)-6.78)/(e.point[2]-e.seat[2]));
 return e.at+e.duration*(1-(1-drop)**(1/2.12))
}

// All members use the same rigid frame. Limited curling of the torn edges
// accumulates only after separation. Every stiffener survives seeking.
function truss(e,t,b,light){
 const {y,point:P,bend}=pose(e,t),h=e.rise*.5,w=(e.cols-1)*pitch*.5;
 const rand=(i,j)=>U.random(e.index*1193+i*37+j*7+21);
 const c=n=>U.color(n);
 const row=(a,f,width,depth,col,lift=0,bright=1)=>b.member(a,f,width,depth,c(col),y,lift,light*bright);
 const edge=e.id==='B5'||e.id==='W90';
 const plate=edge?0xd6cdc0:e.area==='garden'?0x9a7f6e:0xbeb7aa;
 for(let i=0;i<e.cols;i++){
  const u=-w+i*pitch;
  const rag=e.anchor?0:bend*(e.kind==='east'||e.kind==='setback'?3.25:1);
  const low=-h+rag*(.76*rand(i,2)-.24),high=h-rag*(1.03*rand(i,4)-.31);
  const a=P(u,low),f=P(u,high);
  const k=.84+.2*rand(i,1);
  const tone=e.bare?0x69392b:e.anchor?0x502b21:edge?0x97897a:e.area==='garden'?0x673524:0x897362;
  if(e.kind==='east'||e.kind==='setback'){
   const pts=[a,P(u,-7),P(u,0),P(u,7),f];
   for(let i=0;i<4;i++)row(pts[i],pts[i+1],.366,.402,tone,0,k)
  }else row(a,f,e.cols===1?.48:.364,e.cols===1?.50:.402,tone,0,k);
  if(e.bare||e.anchor){
   // Oxide faces with torn jackets and open dark box ends. Model
   // splices and peeled strips in the panel's frame, including on orbit.
   row(a,f,.25,.03,e.anchor?0x43271e:0x884c38,.208,k);
   row(a,f,.274,.036,0x633725,-.217,k);
   for(const sign of [-1,1]){
    const tip=sign<0?low:high;
    row(P(u-.142,tip),P(u+.142,tip),.03,.306,0x261b17);
    const off=.12*sign;
    row(P(u+off,tip-sign*.33),P(u+off-bend*.021,tip+sign*bend*(.1+.25*rand(i,5))),.07,.03,0x936859,.22);
    const v=3.66*sign;
    if(v>low&&v<high){
     row(P(u-.20,v),P(u+.20,v),.114,.036,0x907768,.233);
     row(P(u-.20,v),P(u+.20,v),.114,.036,0x886150,-.232)
    }
   }
   const z0=low+.95+rand(i,102)*2.36,len=1.8+2.91*rand(i,93);
   row(P(u-.12,z0,.23),P(u-.12+.051*bend,z0+len,.25+.152*bend),.076,.027,0xb6ada1);
   row(P(u+.19,z0),P(u+.19,z0+len),.042,.18,0x95684d);
   continue
  }
  if(e.cols===1){
   row(a,f,.48,.054,0xbdb2a1,.26);
   row(P(u-.41,-.12),P(u+.75,-.12),.28,.29,0x735340);
   row(P(u-.22,high),P(u+.24,high),.13,.49,0x604633);
   continue
  }
  // Open ends, exposed rust, some strips of the aluminium jacket missing.
  const skin=rand(i,6),loss=e.kind==='east'||e.kind==='setback'?bend*(high-low)*skin*.86:skin<.24?bend*(high-low)*(.26+skin):0;
  if(e.kind==='east'||e.kind==='setback'){
   const marks=[low+.12+loss,...[-7,0,7].filter(k=>k>low+.12+loss),high-.08];
   for(let i=1;i<marks.length;i++)row(P(u,marks[i-1]),P(u,marks[i]),.343,.037,plate,.214,k)
  }else row(P(u,low+.12+loss),P(u,high-.08),.343,.037,plate,.214,k);
  if(loss>0)row(P(u,low+loss,.217),P(u+.17*bend,low+loss-1.38,.24+bend*.42),.29,.032,plate);
  if(i%3===1||i===0||i===e.cols-1){
   const sign=i===0?-1:1;
   row(P(u,high-.2),P(u+sign*bend*.33,high+bend*(.43+rand(i,7)*.81),-bend*.51),.16,.14,0x9e8f7d);
   row(P(u,low-.04),P(u+.14,low-.04),.11,.44,0x393330)
  }
 }
 const stories=Math.max(1,Math.round(e.rise/3.6576));
 if(e.cols===1)return;
 for(let k=0;k<stories;k++){
  const z=(k-(stories-1)/2)*3.6576;
  for(let i=0;i<e.cols;i+=3){
   const l=-w+i*pitch-.497,r=Math.min(w+.49,l+3.026);
   const a=P(l,z),f=P(r,z);
   row(a,f,1.08,.122,e.bare||e.anchor?(k%2?0x854436:0x653626):rand(i,k+29)<.5?0x875b43:0x654939,-.071);
   row(P(l,z+.5),P(r,z+.5),.125,.294,0x978471,-.15);
   row(P(l,z-.47),P(r,z-.47),.064,.219,0xb6b1a7,-.15);
   if(rand(i,k+41)<.32)row(a,P(l-1.73*bend,z-.58*bend,-.79*bend),.149,.124,0x755243,-.19)
  }
  const j=(k*3+1)%e.cols*pitch-w;
  row(P(j,z,-.25),P(j+.61*bend,z-.87*bend,-.24-1.46*bend),.21,.17,0x735344);
 }
}
function make(ctx){
 prepare();
 const b=U.southSpan.frameBatch(ctx,3000,'Perimeter steel · source to deposit');
 let last='';
 return (t,o)=>{
  const s=t-C2,n=t-C1;
  // No per-frame geometry allocation while inspecting the completed site.
  let key='';
  if(s>=5&&enabled(2,o))key+=s<18?'S'+s:'S';
  if(n>=3&&enabled(1,o))key+=n<18?'N'+n:'N';
  else if(n>=8&&n<18&&key)key+='h'+n;
  if(key)key+=+!!o.city+':'+(o.traceSteel||'');
  if(key===last)return;
  last=key;b.start();
  if(key)for(const e of defs){
   const at=t-e.base;
   if(at<e.claim||!enabled(e.w,o)||e.axis&&!o.city)continue;
   truss(e,at,b,o.traceSteel===e.id?1.12:1)
  }
  b.finish()
 }
}
// Release from the moving frame, not its destination. The samples stay
// in site coordinates and lose the velocity of the metal as they spread.
// A fixed history makes reverse scrubs independent of the previous frame.
let wakes;
function air(t,o,kit){
 if(!o.trails||!o.clouds||!((t>=C2+4&&t<C2+36)||(t>=C1+2&&t<C1+36)))return;
 prepare();
 if(!wakes){
  wakes=[];
  for(const e of defs){
   if(e.kind==='column'||e.kind==='layout')continue;
   const len=e.at-e.rel,n=Math.ceil(17*len);
   const big=e.rise>15;
   const radius=e.bare?2.78:big?4.45:3.47;
   const weight=big?1.23:e.bare?.84:1;
   for(let j=0;j<n;j++){
    const dt=len*(j+.5)/n,d=e.rel+dt;
    const q=pose(e,d),a=sin(.225*j)*e.width*.28;
    const k=.84+.21*sin(j*.42)+.18*U.random(314+j*71+e.index);
    const p=q.point(a,e.rise*(.24+.09*cos(.23*j)));
    const v=velocity(e,dt);
    // Faster descent needs more material per packet to keep optical
    // depth roughly constant per metre. Break up the outer edge.
    const step=hypot(...v)*len/n;
    wakes.push({e,at:e.base+d,p,v,j,r:radius*k,w:weight*step/radius*2.7});
    if((j&3)===0){
     const b=q.point(-a*1.46,.41*e.rise);
     wakes.push({e,at:e.base+d,p:b,v,j:j+147,r:radius*.76*k,w:1.31*weight})
    }
   }
   // The contact plume originates at the receiving structure. At
   // Liberty the last part of the cut is a second moving source.
   const strip=e.id==='B5',count=strip?57:big?20:11;
   for(let j=0;j<count;j++){
    const d=e.at+e.duration*(j/count)*(strip?1:.43);
    const b=strip?center(e,d):pose(e,d).point(.45*e.width*cos(1.8*j),-.35*e.rise);
    const p=strip?[b[0]+sin(4*j)*3.6,wallY+.75,b[2]-3.9]:b;
    const v=strip?[sin(j)*17,27,-14]:[27*cos(2.4*j),28*sin(2.4*j),8+16*cos(j)];
    wakes.push({e,at:e.base+d,p,v,j,r:radius*(1.09+.4*sin(j*4)),w:big?2.8:1.91,entry:true})
   }
  }
 }
 for(const {at,p,v,j,r,w,entry,e} of wakes){
  const age=t-at;
  if(age<0||age>=17||!enabled(e.w,o)||e.axis&&!o.city)continue;
  const u=1-Math.exp(-age*.97);
  const a=plus(plus(p,v,(entry?.35:.135)*u),wind,age-.83*u);
  a[0]+=sin(j*.85+age)*1.56*u;
  a[1]+=cos(j*.51+age*.65)*1.24*u;
  a[2]+=age*(entry?.72:1.12)-.77*u;
  const size=r+u*(entry?3.2:1.48)+age*(entry?1.01:.71);
  const density=w*smooth(0,.094,age)*(1-smooth(2.4,17,age))**2*(r/size)**.61;
  kit.ell(a,size,.94*size,size*(entry?1.11:1.33),density,j%3?.13:.27,0,.037)
 }
}
U.steelRoutes={defs,byID,zone,enabled,cuts,prepare,flight,velocity,center,pose,bankZ,wfcZ,wallY,lineOfImpact,wind,g,make,truss,air};
})(SiteStudy);
