/* Air traffic. A sight line constrains an angle, not a unit ID or a GPS position.
   Local metres and seconds. The scene, links and inspector use the same poses. */
((U)=>{
'use strict';
const {paths,cues}=U.airBook,byId=new Map(),saturate=v=>Math.max(0,Math.min(v,1)),step=q=>saturate(q)**2*(3-2*saturate(q));
const tau=2*Math.PI,unwrap=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
const diff=(a,b,k)=>(b[k]-a[k])/(b[0]-a[0]);
function prepare(p){
 const rows=p.pts.map(row=>row.slice()),end=rows.length-1;
 let prev;
 for(let i=0;i<=end;i++){
  const a=rows[Math.max(0,i-1)],b=rows[Math.min(i+1,end)],m=rows[i];
  const vx=diff(a,b,1),vy=diff(a,b,2),speed=Math.hypot(vx,vy),fly=Math.atan2(vy,vx),look=Math.atan2(-48-m[2],32-m[1])+(p.crew==='news'?.96:p.livery===2?-.85:.784);
  // Helicopters can hold a side-on view while hovering. Avoid a flip as ground speed passes zero.
  const course=prev==null?fly:unwrap(prev,fly),nose=prev==null?unwrap(fly,look):unwrap(prev,look);
  let q=p.crew==='seen'?1:step((speed-3)/16);
  let theta=nose+(unwrap(nose,course)-nose)*q;
  if(prev!=null){
   const limit=Math.min(2.85,.43*(m[0]-rows[i-1][0]));
   theta=prev+Math.min(limit,Math.max(-limit,unwrap(prev,theta)-prev))
  }
  m.push(theta);prev=theta
 }
 const slopes=rows.map((m,i)=>{
  const a=rows[i-1],b=rows[i+1],v=[1];
  for(let k=1;k<5;k++){
   if(!a||!b){v.push(diff(a||m,b||m,k));continue}
   const l=m[0]-a[0],r=b[0]-m[0],v0=diff(a,m,k),v1=diff(m,b,k);
   v.push((r*v0+l*v1)/(l+r))
  }
  return v
 });
 const path={...p,end:p.t+rows[end][0],rows,slopes};
 byId.set(p.id,path);return path
}
const tracks=paths.map(prepare);
function at(p,t){
 let a=p.rows,v=p.slopes,i=0,n=a.length-1,s=t-p.t;
 while(i+1<n&&s>a[i+1][0])i++;
 const span=a[i+1][0]-a[i][0],u=saturate((s-a[i][0])/span),L=1-u,w=u*u*(3-2*u),pt=[],vel=[];
 for(let k=1;k<=4;k++){
  const travel=a[i+1][k]-a[i][k],left=v[i][k],right=v[i+1][k];
  pt.push(a[i][k]+w*travel+span*L*u*(L*left-u*right));
  vel.push(6*u*L*travel/span+L*(1-3*u)*left+u*(3*u-2)*right)
 }
 return {pt,vel}
}
function evaluate(id,t){
 const p=typeof id==='string'?byId.get(id):id;
 if(!p||!Number.isFinite(t)||t<p.t||t>p.end)return null;
 const k=at(p,t),a=Math.max(t-1.15,p.t),b=Math.min(t+1.15,p.end),l=at(p,a),r=at(p,b);
 const [x,y,z,yaw]=k.pt,[vx,vy,vz]=k.vel,ax=(r.vel[0]-l.vel[0])/(b-a),ay=(r.vel[1]-l.vel[1])/(b-a);
 const sn=Math.sin(yaw),co=Math.cos(yaw);
 const bank=Math.atan2(ax*sn-ay*co,9.81),tilt=Math.atan2(.48*(ax*co+ay*sn),9.81)+.00225*(vx*co+vy*sn)-.013*vz;
 return {id:p.id,point:[x,y,z],v:[vx,vy,vz],yaw,bank:.50*Math.tanh(bank/.5),tilt:.24*Math.tanh(tilt/.24),speed:Math.hypot(vx,vy),opacity:step(Math.min(t-p.t,p.end-t)/(p.crew==='seen'?.35:2.3))}
}
function members(t,mode=''){
 return tracks.filter(p=>(mode==='edit'?p.edit:!p.edit&&(!p.broad||mode==='survey'))&&t>=p.t&&t<=p.end)
}
const riverEye=[-2428.51783,2273.94774,9.89335];
function fromRiver(target=[0,0,206],fov=15){
 const dx=riverEye[0]-target[0],dy=riverEye[1]-target[1],dz=riverEye[2]-target[2];
 return [...target,Math.atan2(dx,dy)*360/tau,Math.atan2(dz,Math.hypot(dx,dy))*360/tau,2*Math.hypot(dx,dy,dz)*Math.tan(fov*tau/720),fov]
}
function framing(q,style,layout=1){
 // Correct for the portrait compensation used by the orbit tool. For
 // an onboard view the observer must stay with the airframe.
 const aspect=Math.max(1,layout);

 const [x,y,z]=q.point,r=Math.hypot(x-25,y+40),az=Math.atan2(x-25,y+40)*360/tau,el=Math.atan2(z-266,r)*360/tau;
 if(style==='river'){
  const a=fromRiver();a[6]=720/tau*Math.atan(aspect*Math.tan(a[6]*tau/720));return a
 }
 if(style==='aboard'){
  const p=byId.get(q.id),s=(p.t+p.end)*.5;
  const b=s>=37400?[0,0,s<38200?285:80]:s>35500?[66.77,-103.88,265]:[8,-20,342];
  const dx=x-b[0],dy=y-b[1],dz=z-b[2],d=Math.hypot(dx,dy,dz);
  const span=Math.min(549,Math.max(76,d*.745));
  return [...b,Math.atan2(dx,dy)*360/tau,Math.atan2(dz,Math.hypot(dx,dy))*360/tau,span,Math.min(133,720/tau*Math.atan(aspect*span/(2*d)))]
 }
 if(style==='wide'){
  const scale=Math.min(1800,Math.max(420,r*.88)),weight=Math.max(.5,1-760/r);
  return [25+weight*(x-25),-40+weight*(y+40),260+(z-260)*weight,az+53,18,scale,26]
 }
 // Looking past the aircraft towards the site. Retain the model's ordinary orbit and zoom.
 return [x,y,z,az+(r>1300?1.2:5),Math.min(22,Math.max(-5,el*.63)),r>1300?23:19.5,r>1300?10:23]
}
function makeAirTraffic(ctx){
 const {scene,camera}=ctx,models=new Map(),pool=new Map(),visible=[];
 const root=new U.T.Group();root.name='Air traffic · estimated';scene.add(root);
 function update(t,o){
  for(const m of visible)m.group.visible=false;
  visible.length=0;
  root.visible=!!o.helicopters&&!o.isolate&&!o.peopleOnly&&!o.section&&!o.line&&!o.framing&&!o.slice&&!o.floorDisplay&&!ctx.steelStudy&&!ctx.deckCut;
  if(!root.visible)return;
  let time=t;
  const mode=o.flightStudy||'';
  if(mode==='edit')time=o.flightClip;
  if(!Number.isFinite(time))return;
  for(const p of members(time,mode)){
   const q=evaluate(p,time),[x,y,z]=q.point,cam=camera.position,d=Math.hypot(x-cam.x,y-cam.y,z-cam.z);
   if(d<3||(p.id===o.aboardAircraft&&d<26)||d>camera.far+12||q.opacity<.015)continue;
   let m=models.get(p.id);
   if(!m){
    m=U.airCraft.make(p,ctx,pool);
    models.set(p.id,m);root.add(m.group)
   }
   const pixels=12/(2*Math.max(1,d)*Math.tan(camera.fov*tau/720))*ctx.renderer.domElement.height;
   m.pose(q,time,pixels);m.group.visible=true;visible.push(m)
  }
 }
 return {update,root,models,visible}
}
U.airTracks={tracks,byId,cues,at:evaluate,members,fromRiver,framing};
U.makeAirTraffic=makeAirTraffic
})(SiteStudy);
