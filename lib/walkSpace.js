/* Walkable surfaces use the same plan, metres and level heights as Replay.
   The walk camera is independent of the simulation and is not a person. */
((U)=>{
'use strict';
const {S,H,T,clock,stairWalk:stairs}=U;
const {abs,min,max,round,floor,hypot,cos,sin,PI}=Math;
const eye=1.62,edge=30.57,margin=.27;
const radius=(u,v)=>max(abs(u),abs(v));
const rad=PI/180;
const gates=[[1,3,-6.096],[1,1,-9.144],[2,2,-6.096],[2,0,9.144]];
function doorway(w,x,y){
 for(const [b,k,d] of gates){
  if(w!==b)continue;
  const s=[x,-y,-x,y][k],a=[y,x,-y,-x][k];
  if(a>H-3.7&&a<H+1.5&&abs(abs(s-d)-1.524)<.73)return true
 }
 return false
}
function ringHit(p,x,y,r){
 let inside=false;
 for(let k=0,j=p.length-2;k<p.length;j=k,k+=2){
  const a=p[j],b=p[j+1],u=p[k]-a,v=p[k+1]-b;
  if((p[k+1]>y)!==(b>y)&&x<a+(y-b)*u/v)inside=!inside;
  const m=max(0,min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
  if((x-a-m*u)**2+(y-b-m*v)**2<r*r)return true
 }
 return inside
}
function stage(ctx){
 const blocks=new Map(),decks=new Map();
 const key=(i,j)=>floor(i/30)*1000+floor(j/30);
 function add(id,h,r){
  const xs=r.filter((v,i)=>!(i%2)),ys=r.filter((v,i)=>i%2);
  const x0=min(...xs)-margin,x1=max(...xs)+margin,y0=min(...ys)-margin,y1=max(...ys)+margin;
  const q={x0,x1,y0,y1,r,id,h};
  for(let i=floor(x0/30);i<=floor(x1/30);i++)for(let j=floor(y0/30);j<=floor(y1/30);j++){
   const k=1000*i+j;
   if(!blocks.has(k))blocks.set(k,[]);
   blocks.get(k).push(q)
  }
 }
 for(const [id,h,rings] of S.low)for(const r of rings)add(id,h,r);
 for(const [id,h,rings] of S.city)for(const r of rings)add(1000+id,h,r);
 // The remaining skyline meshes use surveyed vertices in decimetres.
 // Use their plan hulls to keep a walking camera out of solid shells.
 for(const [id,vertices] of S.roofs){
  const pts=[],v=vertices;let h=0;
  for(let i=0;i<v.length;i+=3){pts.push([v[i]/10,v[i+1]/10]);h=max(h,v[i+2]/10)}
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const side=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
  const hull=p=>{
   const s=[];for(const x of p){while(s.length>=2&&side(s.at(-2),s.at(-1),x)<=0)s.pop();s.push(x)}
   s.pop();return s
  };
  const ring=hull(pts).concat(hull(pts.reverse())).flat();
  if(ring.length>=6)add(id===-7?7:2000+id,h,ring)
 }
 function storey(w,f){
  const k=w*128+f;
  if(decks.has(k))return decks.get(k);
  const z=S.z[w][f],next=S.z[w][f+1]??S.roof[w];
  const slab=ctx.liveDecks?.[w].find(e=>e.f===f);
  const height=min(eye,max(.82,next-z-.77));
  const obstacles=S.cores[w].map(([n,u,v])=>{
   const d=S.cores[1].find(x=>x[0]===n),t=.5*(1.17-.58*z/S.roof[w]);
   const dx=t*min(1.2,max(.3,d[3]*.001)),dy=t*min(1.25,max(.3,d[4]*.001));
   return [u,v,margin+(w===1?dx:dy),margin+(w===1?dy:dx)]
  });
  const gaps=U.refuge?.missing(w,f).map(([u,v,a,b])=>[u,v,.5*a+margin,.5*b+margin])||[];
  const q={w,f,z,next,slab,height,obstacles,gaps};
  decks.set(k,q);return q
 }
 const slabZ=(q,u,v)=>{
  if(!q.slab||!ctx.options.deckMotion)return q.z-.035;
  const dz=U.windowExterior.surface(q.slab,u,v);
  return q.z+(Number.isFinite(dz)?dz:-.035)
 };
 function room(x,y,z,t){
  for(const w of [1,2]){
   if(t>=clock[w].fail)continue;
   const [u,v]=S.centre[w];
   if(radius(x-u,y-v)>H||z>S.roof[w]||z<-.5)continue;
   // Population routes stop at South 107. The physical model includes
   // the three additional levels above the represented stair network.
   let f=U.egressStudy.floorAt(w,z-.095);
   while(f<110&&z>=S.z[w][f+1]-.02)f++;
   return storey(w,f)
  }
 }
 function eligible(q,u,v,t){
  if(radius(u,v)>edge)return q.f===1&&doorway(q.w,u,v);
  const hits=([x,y,a,b])=>abs(u-x)<a&&abs(v-y)<b;
  return !q.obstacles.some(hits)&&!(t>=clock[q.w].at+.12&&q.gaps.some(hits))
 }
 function building(x,y,t,r=margin){
  for(const o of blocks.get(key(x,y))||[]){
   if(x<o.x0||x>o.x1||y<o.y0||y>o.y1||!ringHit(o.r,x,y,r))continue;
   if(o.id===7&&t>=U.C7+9)continue;
   return o
  }
 }
 function plaza(x,y,t){
  if(x< -202||x>382||y>304||y< -268||building(x,y,t))return false;
  if(t<U.C1+13&&hypot(x-61,y+9)<22+margin)return false;
  const u=round((x-82)/6),v=round((y+46)/9);
  if(t<U.C2+14&&u>=0&&u<6&&v>=0&&v<9&&(v>=6||u>=3)&&hypot(x-82-u*6,y+46-v*9)<.51)return false;
  for(const w of [1,2]){
   if(t>=clock[w].fail+14)continue;
   const a=x-S.centre[w][0],b=y-S.centre[w][1];
   if(radius(a,b)>H+.74)continue;
   if(t>=clock[w].fail||!eligible(storey(w,1),a,b,t)||!stairs.outside(storey(w,1),x,y,t))return false
  }
  return true
 }
 function street(x,y,t){return t>=U.C2+8?(U.groundStudy?.topAt(x,y,t)||0):0}
 function test(q,x,y,t){
  if(!q||q.f===1)return plaza(x,y,t);
  return t<clock[q.w].fail&&eligible(q,x-S.centre[q.w][0],y-S.centre[q.w][1],t)&&stairs.outside(q,x,y,t)
 }
 function level(q,x,y,t){
  if(q?.stair)return q.foot+q.height;
  if(!q||q.f===1)return street(x,y,t)+eye;
  return slabZ(q,x-S.centre[q.w][0],y-S.centre[q.w][1])+q.height
 }
 function ceiling(q){
  return q?.stair?q.cap:q?q.next-.58:Infinity
 }
 // Find a nearby walkable point on this level when leaving flight.
 function landing(x,y,z,t){
  let q=room(x,y,z,t);
  const step=stairs.land(q,x,y,z,t,storey);
  if(step)return step;
  if(q?.f===1)q=null;
  for(let n=0;n<150;n++){
   const a=2.39996*n,r=.28*n**.57,px=x+r*cos(a),py=y+r*sin(a);
   if(!test(q,px,py,t))continue;
   return {x:px,y:py,z:level(q,px,py,t),q}
  }
 }
 return {room,storey,eligible,level,ceiling,slabZ,plaza,test,landing,building}
}
// Render the current floor and adjacent stair runs. Upper-floor occupants are
// already animated by windowExterior. Every route keeps its simulation ID.
function occupants(ctx){
 const layer=new T.Group();layer.name='Walkthrough · floor occupants';layer.visible=false;
 ctx.scene.add(layer);
 let people=null,cache=null,info={count:0,spots:[]};
 const fr=new T.Frustum(),m=new T.Matrix4(),point=new T.Vector3();
 const update=(t,opt)=>{
  layer.visible=false;info.count=0;info.spots.length=0;
  const current=ctx.walk?.room||ctx.actorRoom;
  if(!current||!opt.windowPeople||!opt.towers||t>=clock[current.w].fail)return;
  const {w,f,z,slab}=current,[cx,cy]=S.centre[w];
  const E=U.egressStudy;
  if(!people)people=U.makeWalkers(layer,true);
  // Test only routes that can cross this floor in the current clock interval.
  const stamp=Math.floor(t/8),k=(stamp*512+w*128+f);
  if(!cache||cache.k!==k){
   const rows=[];
   for(const a of E.build().morning.bins[w]){
    if(a.at>stamp*8+8||a.end<=stamp*8)continue;
    rows.push(a)
   }
   cache={k,rows}
  }
  const cam=ctx.camera;
  fr.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const sway=w===2?U.windowExterior.shift(z+1,U.sway?.offsets(t,opt)):0;
  const q={};
  people.begin(0,t,ctx.view.dims[1]*.62);
  for(const a of cache.rows){
   if(a.record||ctx.actorRoom&&!ctx.actorRoom.allowSim(a))continue;
   const s=E.current(a,t);
   if(!s||s.street||s.kind==='lift')continue;
   if(s.kind!=='stairs'&&s.from&&s.to&&(min(s.from[2],s.to[2])>current.next||max(s.from[2],s.to[2])<z-.35))continue;
   if(!E.state(a,t,q,true))continue;
   const stair=q.kind==='stairs'&&!q.transfer;
   if(stair?abs(q.floor-f)>1:q.floor!==f)continue;
   if(q.estimate&&t>=a.cut&&U.windowView.allowed(w,q.floor,t))continue;
   if(q.kind!=='stairs'&&q.kind!=='transfer')stairs.clearLanding(current,q);
   const u=q.x-cx,v=q.y-cy;
   if(radius(u,v)>30.98||!stair&&abs(q.z-z)>1.35||q.kind==='unknown'&&!q.estimate)continue;
   if(abs(q.z+1-cam.position.z)<1.44&&hypot(q.x-cam.position.x,q.y-cam.position.y)<.46)continue;
   if(q.kind!=='stairs')q.z+=U.windowExterior.surface(slab,u,v);
   q.y+=sway;
   point.set(q.x,q.y,q.z+1.12);
   let nearby=true;
   for(const plane of fr.planes)if(plane.distanceToPoint(point)<-1.2){nearby=false;break}
   if(nearby){people.add(q,true,false,false);info.spots.push(a,q.x,q.y,q.z)}
  }
  people.finish();info.count=people.bodies;layer.visible=info.count>0
 };
 return {update,info,layer}
}
U.walkSpace={stage,occupants,doorway,eye}
})(SiteStudy);
