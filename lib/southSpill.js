/* Shorter wake systems shed by the larger individual panels.
   The air remembers a location after its source has moved on. */
((U)=>{
'use strict';
const {abs,mn,mx,sin,cos,smooth,add,scale,random,southSpan:R}=U;
const rr=(i,k)=>random(Math.imul(i,4523)+75*k+122239),ss=smooth;
const rows=[],step=.113;
const corners=[
 [[0,.4,1.1],[6,2,.83],[12,3,1.17],[1,5.8,.72]],
 [[0,1,.93],[7,2.12,.94],[10,6.2,1.27]],
 [[.86,1.03,.32]],
 [[.3,1.46,.84],[5,.93,.74],[4,6.6,.61]]
];
function fill(){
 if(rows.length)return;
 for(const [index,panel] of R.units.entries()){
  const {t:born,until}=panel;
  let old;
  for(let i=-1,s=born-step;s<=until+.52;s=born+(++i)*step){
   const pose=R.partPose(panel,s);
   const anchors=corners[index].map(([j,k])=>pose.pt(j,k));
   if(old)for(const [j,p] of anchors.entries()){
    if(p[2]<R.deck(p[0],p[1],s)+1.44)continue;
    const v=scale(add(p,old[j],-1),1/step);
    const size=corners[index][j][2],speed=Math.hypot(...v);
    const u=ss(born,born+.61,s)*ss(5.,25.,speed);
    if(u<.004)continue;
    rows.push({p,v,index,i,j,s,size,id:index*907+j*197+i,u,speed})
   }
   old=anchors
  }
 }
 rows.sort((a,b)=>a.s-b.s)
}
function spill(t,o,kit){
 if(t<4.62||t>46.5||o.peel===false||!o.illustrated||!o.trails)return;
 fill();
 const {ell}=kit;
 const dim=o.thinBank?.61:1;
 for(const r of rows){
  const {p,v,s,size,u,speed,id,index,i,j}=r;
  const a=t-s;if(a<0)break;
  if(a>27.82)continue;
  const gain=(1-ss(9.8,27.82,a))*ss(0,.105,a);
  const tau=.48+.37*rr(id,37),w=-tau*Math.expm1(-a/tau);
  const radius=(1.47+.041*speed+.5*rr(id,1))*size;
  const rad=radius+(.77+.55*rr(id,2))*(-12.5*Math.expm1(-a/12.5))*(.6+.4*size);
  const density=dim*gain*u*(2.04+1.69*rr(id,3))*Math.pow(radius/rad,1.38+.46*ss(7.,18.,a));
  if(density<.006)continue;
  const k=(.26+.24*rr(id,4))*w;
  const spin=.21*i+2.2*j+.81*a+.441*index;
  const co=cos(spin),si=sin(spin),roll=rad*.39*mn(a,1.68);
  const x=p[0]+v[0]*k+co*roll+1.87*(a-w);
  const y=p[1]+v[1]*k+si*roll-2.31*(a-w);
  const z=p[2]+v[2]*k+.94*w-2.96*(a-w);
  const h=mx(rad*1.48,abs(v[2])*.079+rad*.61);
  const shade=(index===1?.18:index===3?.073:.105)+.096*rr(id,5);
  ell([x,y,z],rad*.91,rad,h,density,shade);
  if(a<6.5&&i%2===1){
   const u=rad*.68;
   ell([x+.94*co*rad,y+.87*si*rad,z+.23*rad],u,1.27*u,.84*h,density*.71,shade*.73)
  }
 }
}
Object.assign(R,{spill,spillRows:rows});
})(SiteStudy);
