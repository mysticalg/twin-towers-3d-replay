/* Outside movement uses the same route IDs as the study. No positions are
   drawn on the plaza for people still inside the covered concourse. */
((U)=>{
'use strict';
const {T,escapeRoutes:R,egressStudy:E,A1,A2,C1,C2,START,END,clamp,random,mix,gen}=U;
const {sin,cos,hypot,min,max,floor,abs,PI}=Math;
const views={
 morning:['Morning · West Street',[-37.5,-6.2,1.59,259,5.1,9.9,48],29940],
 liberty:['Morning · Liberty St',[72.9,-140,1.68,151,8,12.7,46],30000],
 shift:['Morning · WTC 7',[13,138,1.85,162,9,14,46],28800],
 plaza:['Plaza',[54,-26,4,127,44,139,43],34994.48],
 fountain:['Plaza walk',[66,-40,1.45,123,13,19,47],34994.48],
 north:['North entry',[-47,2,2,227,27,38,46],33072],
 south:['South entry',[68,-146,1.9,229,18,29,47],32980],
 dey:['Church & Dey',[217,-7,2.7,165,26,41,48],32985],
 vesey:['Vesey exit',[111,113,2.3,116,23,37,49],33040],
 seven:['WTC 7',[-21,152,2.2,164,27,31,49],33880],
 west:['West Street',[-90,13,3,202,26,55,47],34994.48],
 block:['Whole site',[33,12,11,194,65,449,43],33240]
};
function itineraries(){
 const extra=[],byID={},rng=gen(921449);
 const p=(x,y,z=0)=>[x,y,z];
 function emit(points,t,speed,role,title,close=C2,wait=0,w=1){
  const line=R.path(points);
  const until=min(t+line.len/speed,close);
  if(until<=t+2)return;
  const key=31000+extra.length,id='ST-'+String(extra.length+1).padStart(5,'0');
  const a={id,key,source:'street',w,f:1,role,kind:'context',a:1,seed:rng(),responder:role>=4&&role<=6,at:t,depart:t,end:until,home:points[0],steps:[],extra:true};
  a.steps.push({from:points[0],to:points.at(-1),kind:t<A1?'commute':'out',street:true,line,start:t,end:t+line.len/speed,label:title});
  if(wait&&until<close){
   a.end=min(until+wait,close);
   a.steps.push({from:points.at(-1),to:points.at(-1),kind:'out',street:true,start:until,end:a.end,label:'Stationed outside'})
  }
  extra.push(a);byID[id]=a
 }
 // Supplementary street activity. These are illustrative inhabitants of
 // the shared street scene and are never included in the tower totals.
 for(let t=A1-475;t<C2-18;t+=t<A1?1.88:t<A2?3.15:4.7){
  const j=rng(),side=(rng()-.5)*4.22,offset=(rng()-.5)*4.1;
  const group=rng()<.58?2:rng()<.67?1:3;
  const duty=t>A1+40&&(rng()<(t<A2?.46:.74));
  for(let k=0;k<group;k++){
   const h=t+k*1.12,g=side+(k-1)*.72,b=offset+(k-1)*.67;
   const job=duty?(j<.35?5:j<.68?2:j<.89?4:6):(rng()<.12?1:0);
   const v=.95+rng()*.55+(duty?.29:0);
   let walk;
   if(j<.21){
    // Reach the north passage between 5 and 6, clear of the fountain.
    walk=[p(34.2,9+g),p(42+g,17+b),p(54+g,28),p(58+g,55),p(60+g,102),p(79,112+b),p(160,118+b)]
   }else if(j<.37){
    walk=[p(61+g,-70),p(60+g,-52),p(49+g,-43),p(40+g,-26),p(39+g,-16),p(41+g,6),p(47+g,18),p(60+g,46),p(60+g,108),p(103,115+b)]
    // Keep a clearance around the basin even on the outside lane.
    for(const a of walk)if(a[0]<48&&a[1]>-32&&a[1]<11)a[0]=min(a[0],36.75)
   }else if(j<.56){
    walk=[p(76+g,-69),p(76+g,-55),p(82+g,-51),p(117,-51+b),p(124+g,-42),p(128+g,-20),p(140,-13+b),p(201,-14+b),p(221,-15+b)]
   }else if(j<.78){
    walk=[p(64+g,-70),p(63+g,-48),p(70+g,-38),p(84,-34+b),p(98,-32+b*.58),p(115+g*.44,-32+b*.58),p(116+g*.48,-23),p(137,-16+b),p(203,-16+b),p(232,-14+b)]
   }else{
    walk=[p(34.4,-21+g),p(37+g,-30),p(36+g,-46),p(26+g,-53),p(17+g,-74),p(28+g,-114),p(32+g,-149),p(70,-153+b)]
   }
   // Before the strike, do not spawn columns of walkers from tower doors.
   // Use the perimeter to feed office arrivals or through traffic. These
   // pedestrians always remain outside the occupant model, even at 08:46:30.
   if(t<A1){
    const cross=random(Math.floor(t*100)+1001);
    if(cross<.36){
     walk=[p(159,114+b),p(87,112+b),p(60+g,104),p(59+g,51),p(53+g,29),p(43+g,18),p(35+g*.44,7),p(35+g*.44,-24),p(35+g*.44,-43),p(37+g,-52),p(53+g,-55),p(61+g,-69)];
     if(cross<.16)walk=walk.slice(0,6).concat([p(34.2,10+g)]);
     else if(cross<.24)walk=walk.slice(0,-1).concat([p(78+g,-54),p(115,-51+b),p(124+g,-40),p(128+g,-20),p(140,-13+b),p(201,-14+b),p(221,-15+b)]);
    }else walk.reverse()
   }
   if(duty&&k%3===0)walk.reverse();
   emit(walk,h,v,job,t<A1?'Morning walk · plaza':duty?'Plaza · response scenario':'Plaza pedestrian · scenario',C2+1,duty?9+rng()*18:0,j<.37?1:2)
  }
 }
 for(let t=A1-400;t<END;t+=t<A1?2.6:t<C2?3.1:t<C1+580?2.6:t<U.E7?15:21){
  const j=rng(),g=(rng()-.5)*3.2,b=(rng()-.5)*3.4;
  const after=t>C1-90,late=t>C1+420;
  const role=t<A1?0:after?[4,4,5,6][floor(rng()*4)]:[5,4,6,2,0,0,0][floor(rng()*7)];
  const count=1+floor(rng()*(late?4:3));
  for(let k=0;k<count;k++){
   const off=g+.68*k,x=b-.78*k;
   let q;
   if(j<.22){
    q=[p(219+off,-152),p(217+off,-86),p(216+off,-19),p(214+off,22),p(210+off,74),p(211+off,109),p(215+off,166),p(216+off,214)]
   }else if(j<.41){
    q=[p(188,119+x),p(104,119+x),p(48,119+x),p(-15,121+x),p(-81,120+x),p(-121,122+x),p(-157,121+x)];
    if(late)q=q.map(([u,v])=>p(u,v+5))
   }else if(j<.60){
    q=[p(-55+off,-164),p(-70+off,-105),p(-88+off,-50),p(-108+off,9),p(-128+off,64),p(-156+off,157),p(-178+off,224)]
   }else if(j<.79){
    q=[p(216,-154+x),p(157,-154+x),p(97,-153+x),p(33,-151+x),p(-20,-150+x),p(-51,-149+x)];
   }else if(j<.91&&!after){
    q=[p(-86+off,83),p(-75+off,62),p(-59+off,45),p(-53+off,18),p(-51+off,-7),p(-43+off,-43),p(-37+off,-74),p(-22+off,-131),p(-25+off,-151)]
   }else q=[p(221,207+x),p(162,207+x),p(82,208+x),p(0,212+x),p(-53,215+x),p(-134,219+x)];
   if(role>0&&rng()<.45||t<A1&&random(Math.floor(t*100)+177)>.5)q.reverse();
   const vel=(t>=C2&&t<=C2+120||t>=C1&&t<C1+180?2.1:1.04)+rng()*.55;
   if(t>=U.E7-600&&t<U.E7+120&&(j>=.22&&j<.41||j>=.79))continue;
   const job=t<A1+156&&role>=4?0:role;
   emit(q,t+k*.84,vel,job,t<A1?'Morning walk · sidewalk':job?'Street response · scenario':'Street movement · scenario',j>=.22&&j<.41||j>=.79?U.E7-90:END,0,j<.41?7:j<.60?1:2)
  }
 }
 for(let t=-131;t<A1-475;t+=(t<18300?27:t<23600?10:t<27000?7:4.35)*(.64+.78*rng())){
  const g=(rng()-.5)*3.4;
  const pp=[p(-80,120+g),p(41,120+g),p(165,119+g)],r=rng();
  const pts=r<.28?pp:r<.46?[p(-20,-153+g),p(57,-154+g),p(177,-153+g)]:
   r<.79?[p(60+g,106),p(59+g,51),p(54+g,28),p(40+g,17),p(35+.4*g,4),p(35+.4*g,-41),p(39+g,-52),p(75+g,-53),p(109+g,-39),p(120,-21+g),p(213,-16+g)]:
    [p(215+g,113),p(215+g,58),p(216+g,-99)];
  if(rng()<.5)pts.reverse();
  emit(pts,t,1.02+rng()*.57,rng()<.18?1:0,'Through pedestrian',A1,0,r<.28?7:r<.46?2:1)
 }
 return {extra,byID}
}
function indexRoutes(life){
 const {extra,byID}=itineraries(),bins=new Map();
 for(const a of [...life.people,...extra]){
  const bucket=new Set();
  for(const s of a.steps)if(s.street&&s.start<a.end){
   for(let j=floor(s.start/30);j<=floor(min(s.end,a.end)/30);++j){
    if(bucket.has(j))continue;
    bucket.add(j);if(!bins.has(j))bins.set(j,[]);
    bins.get(j).push(a)
   }
  }
 }
 return {extra,byID,bins}
}
function create(ctx){
 const {scene,camera,view,renderer}=ctx;
 const outer=new T.Group();outer.name='Street simulation';scene.add(outer);
 const actors=U.makeWalkers(outer,true);actors.cloud.material.depthTest=true;
 const c=new T.Vector3(),spots=[],shadows=new T.InstancedMesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x302e2b,transparent:true,opacity:.29,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),3800);
 shadows.frustumCulled=false;shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);outer.add(shadows);
 const stamp=new T.Object3D(),cselect=new T.Mesh(new T.RingGeometry(.58,.69,32),new T.MeshBasicMaterial({color:0xffbe4a,depthTest:false,transparent:true,opacity:.92,side:T.DoubleSide}));
 cselect.renderOrder=22;outer.add(cselect);
 const regs=[],stats={};
 // Coarse visibility for cursor picking. The GPU handles the real depth buffer.
 for(const w of [1,2]){
  const [x,y]=R.centre[w];regs.push([x-31.85,y-31.85,x+31.85,y+31.85,w===1?417:415,w])
 }
 for(const [id,h,rs] of U.S.low)for(const ring of rs){
  let xx=ring.filter((_,j)=>!(j%2)),yy=ring.filter((_,j)=>j%2);
  regs.push([min(...xx),min(...yy),max(...xx),max(...yy),h,0])
 }
 function blocked(x,y,z,t){
  const b=camera.position,dx=b.x-x,dy=b.y-y,dz=b.z-z;
  for(const [x0,y0,x1,y1,h,w]of regs){
   if(w&&t>E.deadline[w]+10||x>x0&&x<x1&&y>y0&&y<y1)continue;
   const tx=(x0-x)/(dx||.00001),nx=(x1-x)/(dx||.00001),ty=(y0-y)/(dy||.00001),ny=(y1-y)/(dy||.00001);
   const enter=max(0,min(tx,nx),min(ty,ny)),leave=min(1,max(tx,nx),max(ty,ny));
   if(enter<leave&&z+dz*enter<h)return true
  }
  return false
 }
 let items=null,chosen=null,now=null,active=true;
 function routes(){return items??=indexRoutes(E.build().morning)}
 function get(id){return routes().byID[id]||E.build().morning.byID[id]}
 function update(t,opt){
  const e=ctx.egress?.control,focus=e?.agent||chosen,limit=e?.show;
  const [W,H]=view.dims,ratio=renderer.getPixelRatio(),span=view.view[5],zoom=min(W,H)/max(1,span);
  const main=U.player?.state?.mode;
  outer.visible=!!((opt.streetPeople||e?.mode==='street'||focus)&&!ctx.deckCut&&!opt.exposeHeat&&!opt.isolate&&!opt.slice&&!opt.cutaway&&!view.fitted&&(!main||main==='replay'));
  spots.length=0;now=null;cselect.visible=false;
  let n=0,ambient=0,bodies=0,dots=0,leaving=0,arriving=0,shifts=0;
  Object.assign(stats,{active:outer.visible,n,bodies,dots,leaving,arriving,ambient,shifts});
  if(!outer.visible)return;
  const range=routes().bins.get(floor(t/30))||[];
  const p={},sun=ctx.shared.Sun.value,angle=Math.atan2(-sun.y,-sun.x);
  actors.begin(clamp(zoom*.95,2.15,5.1)*ratio,t);
  for(const a of range){
   const q=E.current(a,t);
   if(!q?.street)continue;
   if(a.extra&&!opt.streetContext&&a!==focus)continue;
   if(limit&&!limit[a.role]&&a!==focus||ctx.showStreetActor&&!ctx.showStreetActor(a))continue;
   if(a.extra)ambient++;else if(q.kind==='approach'||q.entry)arriving++;else if(!q.night)leaving++;else shifts++;
   E.state(a,t,p);
   // Street and paved area share the working zero datum in this close view.
   const z=p.z;
   c.set(p.x,p.y,z+.96).project(camera);
   const x=(c.x+1)*.5*W,y=(1-c.y)*.5*H;
   const key=a===focus;
   if(key){
    now={...p};cselect.visible=true;cselect.position.set(p.x,p.y,z+.09);
    cselect.scale.setScalar(max(1,8/zoom))
   }
   if(c.z<-1||c.z>1||x< -zoom*2||x>W+zoom*2||y< -zoom*2||y>H+zoom*2)continue;
   const depth=c.z;c.set(p.x,p.y,z+1.93).project(camera);
   const px=min(200,max(1,Math.abs(y-(1-c.y)*.5*H)*2,zoom*.85));
   const detail=(px>=4.25||key||zoom>=3.2)&&n<3300;
   actors.add(p,detail,key,false,px);
   if(detail){
    const shift=.45,dx=cos(angle)*shift,dy=sin(angle)*shift;
    stamp.position.set(p.x+dx,p.y+dy,z+.033);
    stamp.scale.set(.96,.335,1);stamp.rotation.z=angle;stamp.updateMatrix();shadows.setMatrixAt(n++,stamp.matrix)
   }
   spots.push({x,y,px,depth,a,xx:p.x,yy:p.y,z:z+.99})
  }
  shadows.count=n;shadows.visible=n>0;
  shadows.instanceMatrix.clearUpdateRanges?.();shadows.instanceMatrix.addUpdateRange?.(0,n*16);shadows.instanceMatrix.needsUpdate=true;
  actors.finish();
  Object.assign(stats,{n:spots.length,bodies:actors.bodies,dots:actors.dots,leaving,arriving,ambient,shifts})
 }
 function pick(x,y,t){
  if(!outer.visible)return null;
  let hit=null,d=Infinity;
  for(const s of spots){
   const dist=hypot(x-s.x,max(0,abs(y-s.y)-s.px*.31));
   if(dist<max(8,min(30,s.px*.23))&&(dist<d||d===dist&&s.depth<hit?.depth)&&!blocked(s.xx,s.yy,s.z,t)){hit=s;d=dist}
  }
  return hit?.a
 }
 return {update,outer,pick,blocked,spots,get,routes,stats,get now(){return now},set selected(a){chosen=a},get selected(){return chosen}}
}
U.streetViews=views;U.makeStreetFlow=create
})(SiteStudy);
