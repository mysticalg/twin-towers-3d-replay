/* Traces through the visible parts of the east-side strips. Assumed depth is
   recorded per endpoint. A track stops at loss of sight. */
((U)=>{
'use strict';
const {C2,clamp,smooth,cos,sin,hermite,curve,mn,mx}=U;
const parts=Object.entries(POLLARD.strips);
function draw(time,opt,grain){
 if(time<C2-21.38||time>C2+2.72||!opt.towers||!opt.debris||
    opt.isolate&&opt.inspect!==2||opt.inspect===2&&(opt.cutaway||opt.slice))return;
 let t=time-C2;
 for(let [code,part] of parts){
  let {w,b,color,keys}=part,earlier=keys[0][0]<-3;
  if(!earlier&&t<keys[0][0]-.11||t>keys.at(-1)[0]+.31)continue;
  let f=smooth(earlier?-21.38:keys[0][0]-.11,earlier?-21.06:keys[0][0]+.04,t)*
   (1.-smooth(keys.at(-1)[0],keys.at(-1)[0]+.31,t));
  if(f<=.012)continue;
  const q=curve(t,keys);
  let a=q.slice(0,3),c=q.slice(3),v=a.map((x,i)=>c[i]-x),l=Math.hypot(...v);
  let mid=a.map((x,i)=>.5*(x+c[i]));
  // An oriented section, seen end-on during part of the rotation.
  let pitch=Math.atan2(-v[1],v[2]),yaw=Math.asin(clamp(v[0]/mx(.01,l),-1,1));
  const k=code==='G09'?1.-smooth(1.21,1.54,t)*.39:1.;
  let tone=color*k;
  grain(mid,w*f,b*f,l*f,pitch,yaw,0,[.98*tone,.94*tone,.88*tone]);
  let s=sin(pitch),co=cos(pitch),y=sin(yaw),r=cos(yaw);
  function side(x,z){
   return [mid[0]+x*r,mid[1]+s*y*x+co*z,mid[2]-co*y*x+s*z]
  }
  grain(side(-w*f*.51,0),.075*f,b*f*1.13,l*f,pitch,yaw,0,[.22,.212,.205]);
  grain(side(w*f*.46,b*.45*f),.081*f,.073*f,l*f,pitch,yaw,0,[tone*1.24,tone*1.21,tone*1.17]);
  // Small, darker return close to the bottom of the horizontal piece.
  if(code==='G07'){
   let k=.5*(1.-smooth(1.08,2.05,t));
   if(k>.02)grain([a[0]+.05,a[1]-.05,a[2]-1.19*k],.29,.47,2.47*k,.074,-.045,.19,[.237,.219,.204])
  }
 }
}
U.drawPollard=draw
})(SiteStudy);
