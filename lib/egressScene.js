/* Draw the released floor geometry as a cutaway on the replay's WebGL
   canvas. Shells and atmospheric effects are parked while it is active. */
((U)=>{
'use strict';
const {T,V,S,clamp,escapeRoutes:R,egressStudy:E}=U;
const {centre,letters,height,stairs,plan,top}=R;
const {abs,min,max,floor,round,sin,cos,atan2,hypot}=Math;
const stepInk=[0x62dbc0,0xf6c172,0x8abfff],wallInk=[0x438e87,0x976f4a,0x5476a1];
const outline=(w,z)=>w===7?[[80.6,187.2,z],[-19.2,188.8,z],[-5.2,144,z],[70.2,142.6,z]]:
 [[-31.826,31.826],[31.826,31.826],[31.826,-31.826],[-31.826,-31.826]].map(([x,y])=>plan(w,x,y,z));
const plain=(n,a=1,opt={})=>new T.MeshBasicMaterial({color:n,transparent:a<1,opacity:a,depthWrite:a===1,side:T.DoubleSide,...opt});
function pen(root){
 const lines=new Map(),boxes=[];
 function line(p,col,opacity=.64,loop=false,depth=true){
  const key=[col,opacity,depth].join('/');
  if(!lines.has(key))lines.set(key,{col,opacity,depth,v:[]});
  const arr=lines.get(key).v;
  for(let j=1;j<p.length;j++)arr.push(...p[j-1],...p[j]);
  if(loop)arr.push(...p.at(-1),...p[0])
 }
 function box(x,y,z,w,b,h,col,angle=0){boxes.push([x,y,z,w,b,h,col,angle])}
 function bar(a,b,width,thick,col,z=0){
  box((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5+z,hypot(a[0]-b[0],a[1]-b[1])+.009,width,thick,col,atan2(b[1]-a[1],b[0]-a[0]))
 }
 function finish(){
  for(let {col,opacity,depth,v} of lines.values()){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
   const mesh=new T.LineSegments(geo,new T.LineBasicMaterial({color:col,opacity,transparent:true,depthWrite:false,depthTest:depth}));
   mesh.renderOrder=depth?1:9;root.add(mesh)
  }
  if(boxes.length){
   const inst=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),boxes.length);
   const m=new T.Matrix4(),v=new V(),c=new T.Color();
   boxes.forEach(([x,y,z,w,b,h,col,a],i)=>{
    m.makeRotationZ(a);m.scale(v.set(w,b,h));m.setPosition(x,y,z);
    inst.setMatrixAt(i,m);inst.setColorAt(i,c.set(col))
   });inst.frustumCulled=false;root.add(inst)
  }
 }
 return {line,box,bar,finish}
}
function free(root){
 root.traverse(q=>{q.geometry?.dispose();q.material?.dispose();q.dispose?.()});
 root.clear()
}
function maps(){
 const b=new T.Group(),q=pen(b);b.name='Site';
 const y=new T.GridHelper(1500,100,0x274857,0x203e4d);y.rotation.x=Math.PI/2;y.position.z=-2.3;
 y.material.transparent=true;y.material.opacity=.5;b.add(y);
 const from=(a,z)=>Array.from({length:a.length/2},(_,i)=>[a[2*i],a[2*i+1],z]);
 for(let [n,w,p]of S.roads){
  const a=from(p,-1.25);
  for(let j=1;j<a.length;j++){
   let [x,y]=a[j-1],[dx,dy]=[a[j][0]-x,a[j][1]-y],d=1/(hypot(dx,dy)||1);
   for(let k of [-1,1])q.line([a[j-1],a[j]].map(([u,v,h])=>[u+dy*d*k*w*.48,v-dx*d*k*w*.48,h]),0x568092,.46)
  }
 }
 for(const [k,h,rings]of [...S.city,...S.low])for(const r of rings){
  const a=from(r,-.95);q.line(a,0x568495,.47,true);
  if(S.low.some(row=>row[0]===k)){
   q.line(from(r,h*.17),0x466e7e,.43,true);
   for(const [x,y]of a)q.line([[x,y,-1],[x,y,h*.17]],0x4d7684,.4)
  }
 }
 q.finish();return b
}
function wideModel(w,cut){
 const g=new T.Group(),q=pen(g),h=height(w,top(w)),roof=w===7?h+4:S.z[w][111];
 const last=outline(w,roof);
 q.line(outline(w,0),0x8cb4be,.88,true);
 if(!cut){
  for(let p of last)q.line([p,[p[0],p[1],0]],0x95c7ca,.82);
  for(let f=2;f<=top(w);f++){
   const z=height(w,f),isSky=w!==7&&[44,78].includes(f),stripe=w===7?f%5===0:[7,41,42,75,76,108].includes(f);
   q.line(outline(w,z),isSky?0x91dedb:0x9bcfd8,isSky?.72:stripe?.4:.134,true)
  }
  q.line(last,0xc3e2df,.85,true);
  for(const r of stairs[w]){
   const a=r.levels.slice(r.bottom).map((x,i)=>r.gate(i+r.bottom));
   q.line(a,stepInk[r.a],.93);
   for(let {v}of r.rooms)q.line(v,stepInk[r.a],.84);
   const n=w===7?2.1:1.45;
   q.line(a.map(([x,y,z])=>[x+n,y,z]),stepInk[r.a],.45)
  }
 }
 q.finish();return g
}
function cutModel(w,lv,rad,mini){
 const g=new T.Group(),q=pen(g);
 const z=height(w,lv),lo=max(1,lv-rad),hi=min(top(w),lv+rad+1);
 const {line,box,bar}=q;
 const low=height(w,lo),high=height(w,hi)+(hi===lv?3.7:0),deck=outline(w,z);
 const shape=new T.Shape(deck.map(([x,y])=>new T.Vector2(x,y)));
 for(let f=lo;f<=hi;f++){
  const corners=outline(w,height(w,f));
  line(corners,f===lv?0xcbe4e4:0x6f99ac,f===lv?.85:.3,true);
  for(let j=0;j<4;j++){
   const p=corners[j],b=corners[(j+1)%4];
   if(f===lv)bar(p,b,.14,.23,0x72939d,-.12)
  }
 }
 for(const p of deck)line([[p[0],p[1],low],[p[0],p[1],high]],0xa8c4c9,.63);
 if(w!==7){
  for(let j=-30;j<=30;j+=5){
   line([plan(w,j,-31.8,z+.016),plan(w,j,31.8,z+.016)],0x739bad,.24);
   line([plan(w,-31.8,j,z+.016),plan(w,31.8,j,z+.016)],0x739bad,.24)
  }
  for(let j=-30;j<=30;j+=3){
   for(const k of [-31.6,31.6]){
    const h=mini?.65:1.15;
    box(...plan(w,j,k,z+h*.5),.205,.205,h,0x68828d);
    box(...plan(w,k,j,z+h*.5),.205,.205,h,0x68828d)
   }
  }
 }else{
  for(let j=-30;j<33;j+=5)line([plan(w,j,-21.3,z+.015),plan(w,j,21.8,z+.015)],0x739bad,.24)
 }
 const wells=[];
 for(const r of stairs[w]){
  const a=r.a,wide=R.width(w,a),tone=stepInk[a];
  for(let {f,s,h,h1,b,v}of r.flights){
   if(f<lo-1||f>hi-1)continue;
   const dims=(x,y,z,dx,dy,dz,col)=>box(...s.to(x,y,z),s.turn?dy:dx,s.turn?dx:dy,dz,col);
   const count=Math.max(8,round((h1-h)/.368));
   const n=Math.min(count,17),rise=.5*(h1-h)/n;
   const mid=(h1+h)/2,width=b*2+wide+.12;
   const em=f===lv||f+1===lv;
   for(let side of [1,-1]){
    const start=side===1?h:mid;
    for(let j=0;j<n;j++){
     const off=((j+.5)/n-.5)*2.8*side,bot=start+j*rise;
     dims(off,side*b,bot+.5*rise,2.8/n+.005,wide,rise,em?(j%2?0x8b9999:0xafbab6):0x536570);
     if(em)line([s.to(off,side*b-wide*.47,bot+rise+.008),s.to(off,side*b+wide*.47,bot+rise+.008)],0xd0d2c5,.62)
    }
    for(let edge of [0,1]){
     const y=side*(edge?b+wide*.5:b-wide*.5);
     const startp=s.to(-1.39*side,y,start+.94),endp=s.to(1.39*side,y,start+.94+.5*(h1-h));
     line([startp,endp],tone,.9);
     for(let j=0;j<=3;j++)dims((j/3-.5)*2.78*side,y,start+(h1-h)*.5*j/3+.44,.033,.033,.93,wallInk[a])
    }
   }
   dims(1.99,0,mid-.075,1.24,width,.153,0x637987);
   dims(-2.04,0,h-.087,1.34,width,.175,wallInk[a]);
   const path=v.map(([x,y,h])=>[x,y,h+.09]);
   line(path,tone,em?.9:.55,false);
   if(f===lv||f+1===lv){
    const outline=[[-2.68,-width*.5],[2.68,-width*.5],[2.68,width*.5],[-2.68,width*.5]].map(([x,y])=>s.to(x,y,z));
    const [x,y]=s.to(0,0,z);
    if(!wells.some(([u,v])=>hypot(u-x,v-y)<1.5)){
     shape.holes.push(new T.Path(outline.map(([x,y])=>new T.Vector2(x,y))));wells.push([x,y])
    }
    line(outline,tone,.92,true)
   }
  }
  for(const {f,v}of r.rooms)if(f>=lo&&f<=hi){
   const h=height(w,f);
   for(let j=1;j<v.length;j++)bar(v[j-1],v[j],wide*1.55,.11,wallInk[a],-.03);
   line(v.map(([x,y])=>[x,y,h+.072]),tone,.93)
  }
 }
 // The two sets of columns already carry their tower rotations.
 if(w!==7&&lv>=2)for(let [n,x,y,ax=460,ay=650]of S.cores[w]){
  x+=centre[w][0];y+=centre[w][1];
  if(wells.some(([u,v])=>abs(x-u)<3.1&&abs(y-v)<2.2))continue;
  box(x,y,z+.285,min(.49,ax*.00075),min(.62,ay*.00075),.63,0x52727f);
  line([[x,y,low],[x,y,high]],0x698b97,.35)
 }
 const floor=new T.Mesh(new T.ShapeGeometry(shape),plain(0x345664,mini?.58:.75,{depthWrite:false}));
 floor.position.z=z-.05;floor.renderOrder=-2;g.add(floor);
 if(lv<=3){
  const mark=w===7?[18,-14]:[24,-3],pivot=plan(w,...mark,w===7?height(w,3):height(w,2));
  for(let i=-1;i<=1;i++)for(let j=0;j<35;j++){
   let f=j/35,p=w===7?plan(w,17-7*f,-15+i*1.45,(1-f)*pivot[2]):plan(w,24.4+i*1.43,-3+13.5*f,(1-f)*pivot[2]);
   const length=w===7?.22:.4;
   box(...p,...(w===2||w===7?[length,1.3]:[1.3,length]),.19,0x789096)
  }
 }
 for(let j=0;j<5;j++){
  const p=R.lift(w,j,lv);
  if(w===7&&j>2)continue;
  const [x,y]=p;
  const ring=[[-1.38,-.99],[1.38,-.99],[1.38,.99],[-1.38,.99]].map(([u,v])=>[x+u,y+v,z+.053]);
  line(ring,0xad9ac8,.83,true);
  for(const [x,y] of ring)line([[x,y,low],[x,y,high]],0x978fbf,.37)
 }
 q.finish();return g
}
// Schematic B1 context for the maintenance account. The metric distances
// here are illustrative and should never be used as survey control.
function basement(){
 const group=new T.Group(),p=pen(group),z=-4.5;
 p.box(0,0,z-.15,62,62,.28,0x345765);
 for(let n=-30;n<=30;n+=3){
  p.line([[-30,n,z],[30,n,z]],0x6b99aa,.31);
  p.line([[n,-30,z],[n,30,z]],0x6b99aa,.31)
 }
 const wall=(x,y,u,v,col)=>p.bar([x,y,z+.46],[u,v,z+.46],.16,.92,col);
 for(const s of [-1,1]){
  wall(-30,30*s,30,30*s,0x4d7081);wall(-30*s,-30,-30*s,30,0x4d7081)
 }
 for(let i=-24;i<=24;i+=8)for(let j=-24;j<=24;j+=8)if(abs(i)>16||abs(j)>10){
  p.box(i,j,z+.68,.65,.65,1.36,0x648795);p.line([[i,j,z+1.37],[i,j,z+3.85]],0x8aadbc,.46)
 }
 const sw=0x699790;
 for(const [x,y,u,v]of [[-18,4,-7,4],[-7,4,-7,6],[-7,9,-7,12],[-7,12,-18,12],[-18,12,-18,4]])wall(x,y,u,v,sw);
 for(let i=0;i<3;i++){
  const x=4+i*4;
  wall(x-1.6,-2,x-1.6,1,0x9187a4);wall(x+1.6,-2,x+1.6,1,0x9187a4);
  wall(x-1.6,1,x+1.6,1,0x9187a4);
  p.line([[x-1.6,-2,z],[x+1.6,-2,z]],0xcebcff,.95);
  for(let y of [-1.85,1])p.line([[x+1.6,y,z],[x+1.6,y,z+4]],0xcab9fb,.56)
 }
 p.finish();return group
}

function make(ctx,control){
 const {camera,view,renderer}=ctx;
 const scene=new T.Scene(),life=E.build().morning,base=maps(),wide={},details=new T.Group();
 scene.background=new T.Color(0x102732);scene.add(base,details);
 for(const w of R.towers){
  const a=wideModel(w,false),b=wideModel(w,true);wide[w]={a,b};scene.add(a,b)
 }
 const contacts=U.popContacts.build(ctx,scene,control);
 const hemi=new T.HemisphereLight(0xf9fdff,0xa6bfcd,1.58);
 hemi.position.set(0,0,1);
 const key=new T.DirectionalLight(0xffedd9,1.49);key.position.set(-70,-100,170);scene.add(hemi,key);
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthWrite:false,depthTest:false,vertexShader:`
 varying vec2 st;void main(){st=position.xy;gl_Position=vec4(st,.998,1.);}`,
 fragmentShader:`varying vec2 st;
 void main(){vec2 d=st-vec2(.12,.09);
 vec3 base=mix(vec3(.038,.094,.131),vec3(.112,.245,.289),exp(-1.29*dot(d,d)));
 gl_FragColor=vec4(base+.002*fract(25.2*fract(st.x*518.8392+st.y*174.936)),1.);}`}));
 sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);
 const car=new T.Group(),frame=pen(car);
 car.name='Selected elevator trip · illustrative cab';scene.add(car);car.visible=false;
 frame.box(0,0,-.085,2.71,1.94,.16,0x687e8b);
 frame.box(0,0,.004,2.56,1.84,.035,0x778387);
 for(const i of [-1,1]){
  frame.box(0,i*.95,2.39,2.72,.054,.085,0x9cadb2);
  frame.box(i*1.33,0,2.39,.064,1.9,.085,0x9cadb2);
  for(const j of [-1,1]){
   frame.box(1.31*i,.927*j,1.18,.05,.05,2.37,0xacc1c5);
   frame.box(1.31*i,.927*j,2.35,.112,.112,.085,0xffcf81);
  }
 }
 frame.line([[-1.3,.91,1.03],[1.3,.91,1.03]],0xcbd9dd,.84);
 frame.line([[-1.3,-.91,.063],[-1.3,.91,.063],[1.3,.91,.063],[1.3,-.91,.063]],0xffcc72,.93,true);
 frame.finish();
 const people=U.makeWalkers(scene),conditions=U.windowView.layer(scene);
 const ring=new T.Mesh(new T.RingGeometry(.76,.97,32),plain(0xffe088,.96,{depthTest:false}));ring.renderOrder=16;scene.add(ring);
 const trail=new T.Group();scene.add(trail);
 const ink=[0x84efcb,0xffd184],ptr=new T.Vector3();
 let lastCut='',lineKey='',memo,visible=[],prev=null;
 const scratch={},stats={};let index=new Map();
  // A diamond denotes a reported area or a point along an estimated
 // connection. These are independent map markers, never extra occupants.
 const pins=[],markerGeometry=new T.OctahedronGeometry(1);
 const markers=new T.InstancedMesh(markerGeometry,new T.MeshBasicMaterial({transparent:true,opacity:.98,depthTest:false,depthWrite:false}),96);
 markers.frustumCulled=false;markers.renderOrder=17;scene.add(markers);
 const matrix=new T.Matrix4(),shade=new T.Color();
 function reports(t,c,level,wideShot,wideAll,W,H,scale){
  pins.length=0;
  function add(point,ink,story,entry,chosen,off,priority){
   const i=pins.length;
   if(i>=96)return;
   const [x,y,z]=point;
   const d=max(.28,(chosen?7:5)/scale);
   const above=z+max(1.21,d*1.58);
   ptr.set(x,y,above).project(camera);
   const sx=(ptr.x+1)*W*.5,sy=(1-ptr.y)*H*.5;
   if(ptr.z<-1||ptr.z>1||sx<0||sy<0||sx>W||sy>H)return;
   matrix.makeScale(d,d,d*1.64);matrix.setPosition(x,y,above);
   markers.setMatrixAt(i,matrix);markers.setColorAt(i,shade.set(off?'#91a3b2':ink));
   pins.push({story,entry,chosen,off,priority,x:sx,y:sy,point:[x,y,above+max(.91,d*1.38)],ink})
  }
  if(c.person||c.ground){markers.visible=false;markers.count=0;return}
  if(c.anchor?.point?.kind!=='U'&&c.anchor&&abs(c.anchor.t-t)<=1)add(c.anchor.p,'#9bf1e1',null,c.anchor,true,false,0);
  for(const a of U.namedAccounts.records){
   const chosen=c.agent===a;
   if(!chosen&&(!c.labels||!wideAll&&a.w!==c.w||!c.show[a.role]))continue;
   const q=U.namedAccounts.sample(a,t);
   if(!q||!chosen&&(q.away&&(!q.earlier||!c.priorReports)||c.moving&&q.speed<=.015||(!wideShot&&(q.basement!==!!c.subgrade||abs(q.z-level)>2.55))))continue;
   add([q.x,q.y,q.z],a.color,a,null,chosen,q.away,1)
  }
  if(c.labels&&!c.subgrade&&c.sources&&(!c.moving||c.anchor)){
   for(const row of c.sources){
    if(!row.w||(!wideAll&&row.w!==c.w)||c.anchor?.key===row.key||!c.show[row.role])continue;
    if(!wideShot&&(row.f>c.floor||row.g<c.floor))continue;
    if(abs(row.t-t)>row.range)continue;
    add(row.p,'#92dccc',null,row,false,false,2)
   }
  }
  markers.count=pins.length;markers.visible=!!pins.length;
  if(markers.visible){
   markers.instanceMatrix.needsUpdate=true;markers.instanceColor.needsUpdate=true
  }
 }

 function laneTrail(a,t,span){
  const k=[a?.key,t.toFixed(2),control.route,control.floorMotion,control.anchor?.key].join('/');
  if(k===lineKey)return;lineKey=k;free(trail);
  if(!control.route||!a)return;
  const q=pen(trail);
  let pp=[[],[]],previous,cSlot=-1;
  const left=span>75?450:span>28?180:48;
  const start=max(t-left,a.at),end=min(t+left,a.end-.02);
  if(end<=start)return;
  for(let at=start;at<=end+.001;at+=min(2,left/135)){
   const x=E.state(a,at,scratch,control.floorMotion);if(!x)continue;
   if(a.record&&(x.away||x.row.i!==cSlot)){
    for(let j=0;j<2;j++)if(pp[j].length>1)q.line(pp[j],ink[j],.97,false,false);
    cSlot=x.row.i;pp=[[],[]];previous=null;if(x.away)continue
   }
   const next=[x.x,x.y,x.z+.16],j=at>t?1:0;
   if(!pp[j].length&&previous)pp[j].push(previous);
   pp[j].push(next);previous=next
  }
  for(let j=0;j<2;j++)if(pp[j].length>1)q.line(pp[j],ink[j],.97,false,false);
  q.finish()
 }
 function display(t){
  const c=control,wideShot=c.mode==='tower'||c.mode==='site',wideAll=c.mode==='site',w=c.w;
  const span=view.view[5],under=wideShot?1:max(1,c.floor-(c.mode==='well'||c.mode==='follow'?1:0));
  const over=wideShot?top(w):min(top(w),c.floor+(c.mode==='well'||c.mode==='follow'?1:0));
  const record=c.agent?.record?E.state(c.agent,t):null;
  c.subgrade=!!(record?.basement&&!wideShot);
  const level=c.subgrade?-4.5:height(w,c.floor);
  conditions(c,t,wideShot);
  base.visible=wideShot||!c.subgrade&&level<15;
  for(const n of R.towers){
   const visible=wideShot&&(wideAll||n===w);
   wide[n].a.visible=visible&&t<E.deadline[n];wide[n].b.visible=visible&&t>=E.deadline[n]
  }
  const cut=[w,c.floor,c.mode,under,c.subgrade].join('-');
  details.visible=!wideShot;
  if(!wideShot&&cut!==lastCut){
   free(details);details.add(c.subgrade?basement():cutModel(w,c.floor,c.mode==='floor'?0:1,c.mode!=='floor'));lastCut=cut
  }
  const [W,H]=view.dims;
  const scale=min(W,H)/max(span,1);
  people.begin(clamp(scale*1.36,1.82,5.2)*renderer.getPixelRatio(),t,scale*1.74);
  let alive=0,out=0,responders=0,ascending=0,descending=0,queue=0,unknown=0,greys=0,areas=0,inView=0,civ=0,lift=0;
  let present=new Uint32Array(8);
  visible.length=0;index.clear();
  const a=c.agent;
  const set=wideAll?life.people:life.bins[w];
  const localTime=E.deadline[w],near=span<110,few=c.show.filter(Boolean).length<5;
  let selected=null;
  const o={};
  for(const v of set){
   if(!v.responder&&v.exit!=null&&t>=v.exit)out++;
   if(!v.responder&&!v.shift)civ++;
   if(t<v.at||t>=v.end)continue;
   E.state(v,t,o,c.floorMotion&&(wideShot||!v.lastFloor||v.lastFloor===c.floor||v===a));
   const changed=o.kind==='out'||o.kind==='commute';
   if(!changed){
    if(v.responder)responders++;else alive++;
    if(o.kind==='unknown')unknown++;
    if(o.kind==='queue'||o.kind==='wait')queue++;
    if(o.kind==='lift')lift++;
    if(o.d!=null){if(o.p.hi>o.p.lo)ascending++;else descending++}
   }
   if(c.subgrade)continue;
   if(!wideShot&&v!==a){
    if(o.floor<under||o.floor>over)continue;
    if(o.upper&&o.floor!==c.floor)continue;
    if(c.mode==='floor'&&o.kind!=='transfer'&&abs(o.z-level)>1.78)continue;
   }
   present[v.role]++;
   if(v!==a&&(!c.show[v.role]||c.moving&&!((o.estimate||o.routine)&&o.speed>.015)&&!['stairs','transfer','walk','lift','out','lobby','commute'].includes(o.kind)||o.kind==='unknown'&&!c.unknown))continue;
   const chosen=v===a;
   ptr.set(o.x,o.y,o.z+.93).project(camera);
   const x=(ptr.x+1)*.5*W,y=(1-ptr.y)*.5*H;
   if(chosen)selected={...o};
   if(ptr.z<-1||ptr.z>1||x< -scale*2||x>W+scale*2||y< -scale*2||y>H+scale*2)continue;
   const detailed=near&&scale>5.3&&(!wideShot||span<77);
   if(o.upper)areas++;else if(o.kind==='unknown')greys++;
   people.add(o,detailed,chosen,few);
   visible.push(v.key,x,y,ptr.z,o.floor);inView++
  }
  car.visible=!!(selected?.lift&&!record&&!wideShot);
  if(car.visible){
   const shift=selected.agent.offset||0;
   car.position.set(selected.x-(w===2?0:shift),selected.y-(w===2?shift:0),selected.z);
   car.rotation.z=w===2?Math.PI/2:0
  }
  if(record)selected=record;
  reports(t,c,level,wideShot,wideAll,W,H,scale);
  people.finish();memo=selected;
  const anchor=c.anchor;
  ring.visible=!!(anchor||selected&&!record);
  if(ring.visible){
   const xyz=anchor?anchor.p:[selected.x,selected.y,selected.z];
   const radius=anchor?max(anchor.radius||1.46,7/scale):max(.62,8.75/scale);
   ring.position.set(xyz[0],xyz[1],xyz[2]+.105);ring.scale.setScalar(radius);
   ring.material.color.setHex(anchor?0xffbd86:0xffdf85)
  }
  laneTrail(a,t,span);
  contacts.show(t,W,H);
  renderer.setRenderTarget(null);renderer.render(scene,camera);
  Object.assign(stats,{civ,alive,out,responders,ascending,descending,queue,lift,unknown,areas,greys,inView,present,bodies:people.bodies,dots:people.dots});
  return stats
 }
 function pick(x,y){
  let pick=null,distance=17;
  for(const k of pins){
   const d=hypot(x-k.x,y-k.y);
   if(d<distance){pick=k;distance=d}
  }
  if(pick)return pick.story||{report:pick.entry};
  const candidates=[];
  for(let i=0;i<visible.length;i+=5){
   const d=hypot(x-visible[i+1],y-visible[i+2]);
   if(d<=clamp(.72*min(...view.dims)/view.view[5],11,46))candidates.push([d,visible[i],visible[i+3]])
  }
  let others=15;
  for(const a of candidates)others=min(others,a[0]);
  const target=contacts.pick(x,y,others);if(target)return target;
  if(!candidates.length)return null;
  candidates.sort((a,b)=>a[0]-b[0]||a[2]-b[2]);
  const key=candidates[0][1];return life.people[key-1]
 }
 function clear(){contacts.clear();if(lastCut){free(details);lastCut=''}free(trail);lineKey='';visible.length=0}
 return {display,stats,pick,clear,life,scene,contacts,pins,get now(){return memo},get visible(){return visible}}
}
U.makeEgress=make
})(SiteStudy);
