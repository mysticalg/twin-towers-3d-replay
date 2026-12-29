/* South upper section. The common motion is estimated from film. Breakup
   after a surface passes into the cloud is an animation, not a measured
   failure schedule. No physical identity is assigned to any of these groups. */
((U)=>{
'use strict';
const {T,V,S,Batch,add,scale,random,mn,mx,clamp,pose,move,abs,smooth}=U;
const anchor=S.centre[2],H=S.half;
const state=new Map(),packets=new Map();
function launch(t){
 let key=Math.round(t*750),value=state.get(key);
 if(!value)state.set(key,value={a:pose(2,key/750),p:pose(2,key/750-.016),q:pose(2,key/750+.016)});
 return value;
}
function stamp(p,slot,batch){
 const x=p[0]-anchor[0],y=p[1]-anchor[1],h=clamp((p[2]-304)/111);
 let seed=slot+43477,rr=j=>random(Math.imul(seed,2347)+j*1821);
 const swing=.5+x/64,side=.5+y/64;
 // Retain the late sliver of roof, while the already obscured lower
 // surfaces separate progressively. Highest point fit ends near +5.27 s.
 const at=Math.round(750*(3.47+h*2.98-.63*swing-.19*side+
     (batch!==2 ? .62*(1.-smooth(.08,.39,h)):0.)+
     .62*rr(3)+.11*Math.sin(x*.287+y*.09-3.6*h)))/750;
 let {a,p:before,q:after}=launch(at);
 let atWorld=move(a,p),l=move(before,p),r=move(after,p);
 const wt=clamp((Math.hypot(x,y)-13)/16.);
 const drift=(.61+2.23*rr(31))*(.23+.77*wt);
 let vx=(r[0]-l[0])/.032+drift*x/31.+(rr(7)-.5)*2.17;
 let vy=(r[1]-l[1])/.032+drift*y/31.+(rr(17)-.5)*2.48;
 let vz=(r[2]-l[2])/.032-1.16*rr(4);
 const drag=4.84+rr(43)*4.81;
 let axis=new V(rr(19)-.5,rr(21)-.5,rr(23)-.5).normalize();
 let spin=(.36+rr(2)*1.78)*(.61+.39*wt);
 return [[...p,at],[...atWorld,drag],[vx,vy,vz,spin],a.q.toArray(),[axis.x,axis.y,axis.z,5.84+2.32*rr(37)]]
}
const names=['restBlock','atBlock','stepBlock','rotBlock','turnBlock'];
const interval=3.048;
class UpperBatch extends Batch{
 constructor(key){
  super();this.key=key;this.tags=new Map();this.anchors=[];this.hold=null;
 }
 packet(p,meta){
  let x=p[0]-anchor[0],y=p[1]-anchor[1],z=p[2];
  let ax,ay,az,ix,iy,iz,slot;
  if(this.key===1&&meta[0]<10){
   const f=meta[1],s=f===0?x:f===1?-y:f===2?-x:y;
   ix=Math.floor((s+.508*30.)/interval);
   iz=Math.floor((z-304.)/10.908+.17);
   const c=(ix+.5)*interval-.508*30.;
   ax= f===0?c:f===1?H:f===2?-c:-H;
   ay= f===0?H:f===1?-c:f===2?-H:c;
   az=z;slot=1000+iz*200+f*40+ix;
  }else{
   ix=Math.floor((x+31.86)/6.372);iy=Math.floor((y+31.86)/6.372);
   iz=Math.floor((z-304.+.01)/5.5);
   ax=(ix+.5)*6.372-31.86;ay=(iy+.5)*6.372-31.86;az=z;
   slot=20000+this.key*6103+iz*187+iy*13+ix;
  }
  let s=this.tags.get(slot);
  if(!s){
   s=stamp([anchor[0]+ax,anchor[1]+ay,az],slot,this.key);this.tags.set(slot,s);
   if((this.key===1&&slot<20000&&(ix+2*iz)%3===0)||(this.key===1&&slot>=20000&&slot%4===0))packets.set(slot,s)
  }
  return s
 }
 face(a,b,c,d,clr,t,n){
  let k=this.pos.length/3;
  super.face(a,b,c,d,clr,t,n);
  let p=this.hold||scale(add(a,c),.5);
  this.anchors.push([k,this.pos.length/3,this.packet(p,t)])
 }
 cuboid(p,x,y,z,c,t){
  // Split long members and decking at several transverse stations. Each
  // resulting box keeps all six of its faces together in flight.
  let v=[x,y,z],counts=v.map(d=>Math.max(1,Math.ceil(Math.hypot(...d)/10.95)));
  if(counts[0]+counts[1]+counts[2]===3){
   this.hold=p;super.cuboid(p,x,y,z,c,t);this.hold=null;return
  }
  let [nx,ny,nz]=counts;
  let x0=scale(x,1/nx),y0=scale(y,1/ny),z0=scale(z,1/nz);
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(let k=0;k<nz;k++){
   let m=add(add(add(p,x0,i+.5-nx/2),y0,j+.5-ny/2),z0,k+.5-nz/2);
   this.hold=m;super.cuboid(m,x0,y0,z0,c,t)
  }
  this.hold=null
 }
 geom(){
  const g=super.geom(),n=this.pos.length/3;
  let rows=names.map(()=>new Float32Array(n*4));
  for(let [i,j,block] of this.anchors)
   for(let k=0;k<names.length;k++)for(let v=i;v<j;v++)rows[k].set(block[k],v*4);
  for(let k=0;k<names.length;k++)g.setAttribute(names[k],new T.BufferAttribute(rows[k],4));
  return g
 }
}
// Tile a trapezoid between a perimeter edge and the centre of the roof.
// At rest the triangles lie exactly on the original plane.
function lid(b,p,a,c,shade,t){
 const mix=(x,y,k)=>add(scale(x,1.-k),y,k),n=mx(1,Math.ceil(Math.hypot(...add(a,c,-1))/6.42));
 for(let j=0;j<n;j++){
  let u=mix(a,c,j/n),v=mix(a,c,(j+1)/n);
  for(let i=0;i<5;i++){
   let x=mix(p,u,(i+1)/5),y=mix(p,v,(i+1)/5);
   if(i===0)b.tri(p,x,y,shade,t);
   else b.face(mix(p,u,i/5),x,y,mix(p,v,i/5),shade,t)
  }
 }
}
// A short, co-moving dusty wake around the groups. Its thickness and
// persistence are inferred, especially once the last roof edge is obscured.
function wakes(t,o,kit){
 if(t<4.3||t>16.6||!o.clouds)return;
 const {ell,rr,off}=kit;
 const catchUp=smooth(4.31,6.16,t)*(1.-smooth(12.1,16.57,t));
 for(let [slot,record] of packets){
  let [[u,v,h,ts],[x,y,z,drag],[a,b,c]]=record;
  const age=t-ts;
  if(age<-.45||age>8.16)continue;
  let j=slot*11+341,fade=catchUp*smooth(-.45,.77,age)*(1.-smooth(4.51,8.14,age));
  if(fade<.001)continue;
  let dt=mx(0.,age-.066),l=drag*(1.-Math.exp(-dt/drag));
  let pos=[x+a*l+1.67*(dt-l),y+b*l-2.48*(dt-l),z+c*l-9.81*drag*(dt-l)];
  if(pos[2]< -12.)continue;
  let east=smooth(72.,110.,pos[0]),upper=smooth(256.,332.,pos[2]);
  let g=.046+.289*(1.-east)+.14*upper;
  let r=5.13+mx(0.,age)*1.61+3.84*rr(j,6);
  let power=fade*(3.18+1.43*rr(j,2));
  ell(pos,1.05*r,r,1.22*r,power,g,0,.068);
  let trail=off(pos,-.17*a,-.2*b,-.31*c+1.72*dt);
  ell(trail,r*.83,r*.89,r*1.29,power*.74,g+.103,0,.103);
  for(let i=0;i<3;i++){
   let theta=2.31*i+slot+dt*.31,scale=(.38+.29*rr(j,4+i))*r;
   let q=off(pos,r*.76*Math.cos(theta),r*.74*Math.sin(theta),r*.52*Math.sin(theta*1.91));
   ell(q,scale,scale,scale*1.24,power*.64,g*.79,0,.043)
  }
 }
}
U.upperWakes=wakes;
U.UpperBatch=UpperBatch;U.upperLid=lid
})(SiteStudy);
