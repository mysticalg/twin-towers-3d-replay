/* Passive, constrained limb motion for anonymous trajectories only.
   The existing flight path pins the pelvis. Relative to that point, solve
   a two-link chain per shoulder and hip under inertia, drag and gravity.
   The contact plane is local and horizontal. This is illustrative motion,
   not a reconstruction of injury, impulse source or individual posture. */
((U)=>{
'use strict';
const {T,peopleDesign:D,clamp,smooth,gen}=U;
const {PI,sin,cos,max,min,exp,floor,round}=Math;
const V=T.Vector3,Q=T.Quaternion,x=new V(1,0,0),y=new V(0,1,0),z=new V(0,0,1),down=new V(0,0,-1);
const names=['armsU','armsF','legsT','legsK'];
const rate=30,substeps=3,dt=1/(rate*substeps),after=1.64,STRIDE=37;
const library=new Map();
function track(duration,index){
 const key=duration*100+index;
 if(library.has(key))return library.get(key);
 const rng=gen(key*8101+79);
 const n=Math.ceil(rate*(duration+after)),frames=new Float32Array((n+1)*STRIDE);
 const root=new Q(),inv=new Q(),temp=new Q();
 const reach=new V(),along=new V(),local=new V(),target=new V(),v=new V(),nextQ=new Q(),orient=new Q();
 const sign=rng()>.48?1:-1;
 const flip=sign*(.68+rng()*1.38),spin=(rng()-.5)*2.98,swirl=(rng()-.5)*2.77;
 const tumble=t=>flip*t/(1.+.147*t);
 const endTilt=(round(tumble(duration)/PI-.5)+.5)*PI;
 const endSpin=spin*duration/(1+.17*duration);
 const restingTwist=Math.round(endSpin/PI)*PI+(rng()-.5)*.14;
 const lean=.09+rng()*.2,twist=.24+.16*rng();
 // The root keeps the path's translation. Damped rotation tends toward
 // its nearest supported face. An independent roll preserves left/right.
 function trunk(time){
  const touch=time-duration,t=min(time,duration);
  const hit=smooth(-min(.51,duration*.73),.119,touch);
  const settle=smooth(-min(.42,duration*.68),.163,touch);
  const damp=touch>0?exp(-touch*13)*sin(25*touch):0;
  const a=.9*swirl*t/(1+.17*t)+lean*sin(t*2)*smooth(0,.42,t);
  const pitch=tumble(t)*(1-hit)+endTilt*hit+.047*damp*sign;
  let b=spin*t/(1.+.17*t)+twist*sin(2.37*t)*smooth(0,.21,t);
  b=b*(1-settle)+restingTwist*settle+.052*damp;
  root.setFromAxisAngle(z,a).multiply(temp.setFromAxisAngle(y,pitch)).multiply(temp.setFromAxisAngle(z,b));
  inv.copy(root).invert()
 }
 function pin(body,arm,s){return body.set(0,(arm?.211:.098)*s,arm?.544:0).applyQuaternion(root)}
 const chains=[];
 for(let arm of [true,false])for(let s of [1,-1]){
  const base=pin(new V(),arm,s);
  const l1=arm?.288:.391,l2=arm?.312:.425;
  const j=base.clone().add(new V(arm?-.022:.011,s*.014,-l1));
  const tip=j.clone().add(new V(arm?.048:-.011,s*.009,-l2));
  const prev=j.clone(),old=tip.clone();
  const speed=(.51+.91*rng())*(arm?1:.69);
  const vx=(rng()-.47)*2*speed,vy=s*(.17+.73*rng())*speed;
  const p=arm?(s===1?1:2):(s===1?5:6);
  chains.push({arm,s,base,j,tip,prev,old,l1,l2,vx,vy,phase:rng()*6.28,ua:new Q(),ub:new Q(),p,ankle:arm?.054:.135})
 }
 function save(q,frame,bone){
  let i=frame*STRIDE+bone*4;
  // Ensure adjacent samples choose the same quaternion hemisphere.
  const sg=frame&&q.x*frames[i-STRIDE]+q.y*frames[i+1-STRIDE]+q.z*frames[i+2-STRIDE]+q.w*frames[i+3-STRIDE]<0?-1:1;
  frames[i]=q.x*sg;frames[i+1]=q.y*sg;frames[i+2]=q.z*sg;frames[i+3]=q.w*sg
 }
 function move(pt,prev,damping,dx,dy,dz){
  v.subVectors(pt,prev).multiplyScalar(damping);
  prev.copy(pt);pt.add(v);
  pt.x+=dx*dt*dt;pt.y+=dy*dt*dt;pt.z+=dz*dt*dt
 }
 // Apply friction on contact. Keep motion tangent to the support plane.
 function touch(pt,old,level){
  if(pt.z>=level)return;
  old.x+=(pt.x-old.x)*.63;old.y+=(pt.y-old.y)*.63;
  old.z=level;pt.z=level
 }
 function quat(out,b,a){
  local.subVectors(b,a).normalize();
  // Parallel transport prevents a 180-degree roll as a limb passes
  // overhead. Ease twist back only when the reference is well defined.
  v.copy(down).applyQuaternion(out);
  nextQ.copy(out).premultiply(temp.setFromUnitVectors(v,local));
  local.applyQuaternion(inv);
  if(local.z<.78){
   orient.setFromUnitVectors(down,local).premultiply(root);
   nextQ.rotateTowards(orient,.046)
  }
  out.rotateTowards(nextQ,.327);return out.normalize()
 }
 const spinUp=.26+rng()*.32;
 for(let tick=0;tick<=n*substeps;tick++){
  const t=tick*dt,f=t-duration,drop=max(0,-f);
  trunk(t);
  const h=.164+drop*min(5.8,3.5+.32*duration);
  const ground=-h;
  const damping=f>0?.835:.977;
  const drag=7.21*smooth(.32,3.62,t);
  const accel=f>=0?-9.81:drag;
  const jolt=f>=0&&f<.048?-min(134,28+duration*12):0;
  const impulse=exp(-128*t*t);
  const speedup=smooth(.05,spinUp,t)*(1-smooth(-.53,0,f));
  let frame=tick%substeps===0?tick/substeps:-1;
  if(frame!==-1)save(root,frame,0);
  for(let c of chains){
   const {arm,s,base,j,tip,prev,old,l1,l2,vx,vy,phase,ua,ub,p,ankle}=c;
   pin(base,arm,s);
   if(tick===1){prev.x-=vx*dt;prev.y-=vy*dt;old.x-=vx*1.34*dt;old.y-=vy*1.34*dt}
   const flutter=speedup*(arm?1.34:.56);
   const ax=cos(t*4.34+phase)*flutter+impulse*vx*4,ay=sin(t*3.72+phase)*flutter+impulse*vy*5;
   move(j,prev,damping,ax,ay,accel*.54+jolt*.5);
   move(tip,old,damping,ax*1.28,ay*1.63,accel+jolt);
   const floor1=ground+(arm?.071:.081),floor2=ground+ankle;
   const planted=f>-.31;
   for(let it=0;it<(planted?7:3);it++){
    // Distance projection with the proximal joint pinned to the trunk.
    reach.subVectors(tip,j);
    const d=max(.0001,reach.length()),k=(d-l2)/d;
    j.addScaledVector(reach,.42*k);tip.addScaledVector(reach,-.58*k);
    local.subVectors(j,base).applyQuaternion(inv).normalize();
    if(arm){
     // Arms can reach overhead but pass outside the rib cage.
     local.y=s*max(local.y*s,.048);
     local.x=max(local.x,-.78);
    }else{
     local.y=s*clamp(s*local.y,-.048,.73);
     local.z=min(local.z,.043);local.x=max(-.42,local.x);
     if(local.x<0)local.z=min(local.z,-.71)
    }
    along.copy(local).applyQuaternion(root).normalize();
    j.copy(base).addScaledVector(along,l1);
    // The elbow flexes forward and the knee backward in its local hinge.
    // In-plane abduction is softer at the shoulder than at the knee.
    target.subVectors(tip,j).normalize();
    v.set(arm?1:-1,0,0).applyQuaternion(root);
    v.addScaledVector(along,-v.dot(along));
    if(v.lengthSq()<.000001)v.set(0,s,0);
    v.normalize();
    let d1=target.dot(along),d2=target.dot(v);
    target.addScaledVector(along,-d1).addScaledVector(v,-d2);
    target.clampLength(0,arm?.55:.224);
    target.addScaledVector(along,max(arm?-.77:-.62,d1)).addScaledVector(v,max(-.042,d2));
    if(target.lengthSq()<.0001)target.copy(along);
    tip.copy(j).addScaledVector(target.normalize(),l2);
    if(planted){touch(j,prev,floor1);touch(tip,old,floor2)}
   }
   if(frame!==-1){
    quat(ua,j,base);quat(ub,tip,j);
    save(ua,frame,p);save(ub,frame,p+2);
   }
  }
 }
 // Limit angular speed independently per segment. Evaluate in both
 // directions to avoid adding a phase delay at contact. Recompute minimum
 // clearance from the exact same world-space bone directions as the GPU.
 const smoothFrames=new Float32Array(frames);
 const prev=new Q(),dest=new Q(),mix=new Q(),center=new Q();
 for(let part=1;part<=8;part++){
  for(let dir of [1,-1]){
   let a=dir>0?0:n;
   prev.fromArray(frames,STRIDE*a+part*4);
   for(let l=1;l<=n;l++){
    let j=(a+dir*l)*STRIDE+part*4;
    dest.fromArray(frames,j);
    prev.rotateTowards(dest,.274).normalize().toArray(frames,j)
   }
  }
  for(let i=1;i<n;i++){
   const j=i*STRIDE+part*4;
   center.fromArray(frames,j);
   mix.fromArray(frames,j-STRIDE).slerp(dest.fromArray(frames,j+STRIDE),.5);
   center.slerp(mix,.59).normalize();let sg=1;
   if(center.dot(prev.fromArray(smoothFrames,j-STRIDE))<0)sg=-1;
   smoothFrames[j]=sg*center.x;smoothFrames[j+1]=sg*center.y;
   smoothFrames[j+2]=sg*center.z;smoothFrames[j+3]=sg*center.w
  }
  const last=n*STRIDE+part*4;
  if(prev.fromArray(smoothFrames,last-STRIDE).dot(dest.fromArray(smoothFrames,last))<0)
   for(let k=0;k<4;k++)smoothFrames[last+k]*=-1
 }
 frames.set(smoothFrames);
 for(let i=0;i<=n;i++){
  let j=i*STRIDE;
  const support=-.164-max(0,duration-i/rate)*min(51,duration*8.1);
  root.fromArray(frames,j);
  let dh=max(0,support+.105-target.set(0,0,.726).applyQuaternion(root).z,
   support+.143-target.set(0,0,.396).applyQuaternion(root).z);
  if(i/rate>duration-.46)for(let c of chains){
   const {arm,s,base,l1,l2,ua,ub,p}=c;
   pin(base,arm,s);ua.fromArray(frames,j+4*p);ub.fromArray(frames,j+4*(p+2));
   const elbow=v.set(0,0,-l1).applyQuaternion(ua).add(base);
   const toe=local.set(arm?.016:.149,0,arm?-.377:-.497).applyQuaternion(ub).add(elbow);
   const heel=reach.set(arm?-.012:-.079,0,arm?-.36:-.496).applyQuaternion(ub).add(elbow);
   dh=max(dh,support+.075-base.z,support+.078-elbow.z,support+.031-min(toe.z,heel.z))
  }
  frames[j+36]=dh
 }
 // A short approach handles a foot-first arrival. No one-frame leaps.
 for(let i=n-1;i>=0;i--){
  const j=i*STRIDE+36;
  frames[j]=max(frames[j],frames[j+STRIDE]-.055)
 }
 for(let i=1;i<=n;i++){
  const j=i*STRIDE+36;
  frames[j]=max(frames[j],frames[j-STRIDE]-.041)
 }
 const data={frames,n,duration};
 library.set(key,data);return data
}
function joints(seed,length,elapsed,out){
 const variant=Math.floor(U.random(seed*203+47)*6);
 const dur=length<.5?.375:length<1?floor(length*4)*.25:clamp(floor(length),1,12);
 const {frames,n}=track(dur,variant);
 // Stretch only the flight. The fixed-step contact response runs at
 // natural speed. Interpolate quaternions for intermediate replay times.
 const tick=clamp((elapsed<=length?dur*elapsed/max(.001,length):dur+elapsed-length)*rate,0,n);
 const a=floor(tick),b=min(n,a+1),f=tick-a;
 let i=a*STRIDE,j=b*STRIDE;
 for(let k=0;k<36;k+=4,i+=4,j+=4){
  const u=frames[i]+(frames[j]-frames[i])*f,v=frames[i+1]+(frames[j+1]-frames[i+1])*f;
  const w=frames[i+2]+(frames[j+2]-frames[i+2])*f,h=frames[i+3]+(frames[j+3]-frames[i+3])*f;
  const s=1/Math.sqrt(u*u+v*v+w*w+h*h);
  out[k]=u*s;out[k+1]=v*s;out[k+2]=w*s;out[k+3]=h*s
 }
 out[36]=frames[i]+(frames[j]-frames[i])*f;
 return out
}
Object.assign(D,{joints,bones:names})
})(SiteStudy);
