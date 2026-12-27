/* The evacuation and collapse layers use different instanced meshes. Transfer
   the actual final walking pose into the articulated rig, in site coordinates.
   Routes in this handoff are anonymous scenarios only. */
((U)=>{
'use strict';
const {T,peopleDesign:D,S,smooth}=U;
const {min,max,sin,cos,abs}=Math;
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
const out=new T.Quaternion(),temp=new T.Quaternion(),pivot=new T.Quaternion(),part=new T.Quaternion(),align=new T.Quaternion();
const base=new T.Vector3(),parts=D.pose();
const initial=new WeakMap();
function rot(q,v,k){return q.multiply(temp.setFromAxisAngle(v,k))}
function transfer(ctx){
 const poses=[null,{t:-1},{t:-1}],landing=new Map();
 function moving(w,time){
  if(poses[w].t!==time)poses[w]={t:time,...U.pose(w,time)};
  return poses[w]
 }
 function apply(r,t,look,yaw,joints,p,depth){
  const a=r.agent,dt=t-r.fit.release;
  if(!a?.lastFloor||a.record||dt>=.33)return;
  const at=min(t,r.begin-.0001),phase=smooth(-.012,.33,dt);
  let b=initial.get(a);
  if(!b||t<r.begin){
   b=U.egressStudy.state(a,at);
   if(t>=r.begin&&b)initial.set(a,b)
  }
  if(!b?.estimate)return;
  const {w}=a,age=max(0,min(t,r.fit.release)-r.begin);
  const motion=D.motion(a,b,at,look,ctx.options.gestures!==false,parts);
  const {left,right,body,crouch}=motion;
  // When the whole upper assembly rotates, the feet retain their contact
  // with the tilted deck. A crouched person's hips start lower.
  const q=r.fit.top?moving(w,age).q:null;
  const flex=.036+crouch,u=flex*.48+crouch*.36;
  const pull=crouch?(.391*sin(u)+.409*sin(u-flex))*look.height:0;
  const dz=.916*look.height-.93-(crouch?(.391*(1-cos(u))+.409*(1-cos(u-flex)))*look.height:0);
  const [cx,cy]=S.centre[w];
  let h=0,dy=0;
  if(depth&&ctx.liveDecks){
   const id=w*128+a.lastFloor;
   if(!landing.has(id))landing.set(id,ctx.liveDecks[w].find(e=>e.f===a.lastFloor));
   const row=landing.get(id);
   h=U.windowExterior.surface(row,b.x-cx,b.y-cy);
   if(!Number.isFinite(h))h=0;
   if(w===2)dy=U.windowExterior.shift(b.z+1,U.sway?.offsets(at,ctx.options));
  }
  base.set(-pull*cos(b.yaw),dy-pull*sin(b.yaw),h+dz);
  if(q)base.applyQuaternion(q);
  // p is a private copy. Never alter the trajectory's stored origin.
  p[0]+=base.x*(1-phase);p[1]+=base.y*(1-phase);p[2]+=(base.z-(.916*look.height-.93))*(1-phase);
  align.setFromAxisAngle(Z,-yaw);
  if(q)align.multiply(q);
  rot(align,Z,b.yaw);
  pivot.copy(align);rot(pivot,Y,body[0]);rot(pivot,Z,body[1]);
  function put(k,q){
   if(phase>0)out.copy(q).slerp(temp.fromArray(joints,k),phase).toArray(joints,k);
   else q.toArray(joints,k)
  }
  put(0,pivot);
  const stride=b.stride*4.637/look.height+6.283*a.seed,speed=U.clamp(b.speed*1.46);
  for(let i=0;i<2;i++){
   const d=i?right:left,s=i?-1:1,j=4*i;
   part.copy(pivot);rot(part,Y,-d[0]);rot(part,X,s*d[1]);put(4+j,part);
   rot(part,Y,-d[2]);rot(part,X,-s*d[3]);put(12+j,part);
   const bend=.036+crouch+.709*speed*max(0,s*sin(stride));
   const angle=.357*speed*cos(stride)*s+bend*.48+crouch*.36;
   part.copy(align);rot(part,Y,-angle);put(20+j,part);rot(part,Y,bend);put(28+j,part)
  }
  joints[36]=joints[36]*phase-speed*(.019+.021*cos(stride*2.))*(1-phase)
 }
 return apply
}
U.windowTransfer=transfer
})(SiteStudy);
