/* Fine trails from the edges of the falling sheet. The birth positions
   follow the same moving geometry as the visible members. Once released,
   the parcels retain a fraction of its velocity, then move with the air.
   The rates and dwell times are estimates, not measured airflow. */
((U)=>{
'use strict';
const {mx,mn,abs,mix,add,scale,smooth,sin,cos,random,southSpan:R}=U;
const step=.071,first=6.61,history=[];
// Rib, distance in storeys from the torn end, X/Y spread, width, sunward fraction.
const feeds=[
 [-27.6,3.28, 1.94,-3.83,1.23,1],
 [-26.3,11.1, 1.72,-2.74,.83,.38],
 [-25.7,22.8, 1.34,-4.26,1.21,.91],
 [-18.2,1.15, 2.31,-1.33,.88,.5],
 [-7.1,.92,   2.81,.19,1.14,1],
 [2.3,1.84,   2.96,-1.24,.81,.29],
 [13,2.91,    3.33,.76,.89,.86],
 [27.9,3.64,  2.43,3.81,1.21,1]
];
const rr=(i,q=0)=>random(Math.imul(i,589)+38137*q+531097);
const relax=(a,d)=>-d*Math.expm1(-a/d);
function prime(){
 if(history.length)return;
 let last;
 for(let i=-1;i<143;i++){
  const s=first+step*i,g=R.axes(s);
  const now=feeds.map(([j,k])=>R.surface(g,j,k));
  if(last)for(const [lane,p]of now.entries()){
   const [j,k,dx,dy,size,sun]=feeds[lane],index=lane*191+i;
   const height=p[2]-R.deck(p[0],p[1],s);
   if(height<1.)continue;
   const v=scale(add(p,last[lane],-1),1/step),speed=Math.hypot(...v);
   const h=smooth(6.61,8.27,s)*smooth(5,24,speed)*smooth(1.,7.,height);
   if(h<.001)continue;
   const boost=smooth(8.69,11.17,s);
   const power=(.51+.49*sun)*h*(.43+1.12*boost)*(.91+.17*cos(2.82*s+lane*13)+.115*sin(7.29*s+lane));
   const rad=(1.29+mn(63,speed)*.032)*size;
   history.push({lane,s,p,v,dx,dy,sun,power,rad,i,index,boost})
  }
  last=now
 }
}
function plume(q,t){
 const {p,v,lane,s,dx,dy,boost}=q;
 const age=t-s,d=relax(age,.58+.16*sin(lane*2.19+1.024*s));
 const carry=(.41+.083*sin(1.17*s+lane))*d;
 const throwTime=relax(age,1.14);
 const reach=(1.63+2.74*boost)*throwTime+.071*age;
 const breadth=relax(age,2)*(.79+.56*boost)+.15*age;
 const phase=1.51*s+.71*lane-.49*age;
 // The shorter upwind tines stay narrow. A swirling outer layer
 // slowly replaces the nearly straight jet at the moving edge.
 const x=p[0]+v[0]*carry+dx*reach+1.92*(age-d)+breadth*(sin(phase)+.18*sin(5.63*s));
 const y=p[1]+v[1]*carry+dy*reach-2.23*(age-d)+breadth*.83*cos(phase+.86);
 const z=p[2]+v[2]*carry-(age-d)*(2.16+.39*cos(lane*2.46))+.88*breadth*cos(phase+.53);
 // Coarse material on the outside of each shaft keeps descending.
 const mature=mx(0,age-3.21),draft=mature-relax(mature,3.52);
 const along=lane<3?-1:lane>5?.54:.07;
 return [x+.49*draft,y+2.22*along*draft,z-(4.98+boost*1.74+.44*sin(lane*5.36))*draft-R.downdraft(t,age,x,z)]
}
function shafts(t,o,kit){
 if(!o.trails||!o.illustrated||o.peel===false||t<first||t>45.1)return;
 prime();
 const {ell}=kit;
 for(const q of history){
  const {s,rad,v,lane,power,sun,i,index,boost}=q;
  const a=t-s;
  if(a<=0)break;
  if(a>28.1)continue;
  const f=(1-smooth(10.18,28.1,a))*smooth(0,.103,a);
  const B=power*f*(o.thinBank?.41:1)*(1-.75*smooth(4.7,14.6,a));
  const [x,y,z]=plume(q,t);
  const roughness=.87+.25*rr(index,8);
  const radius=rad*(.94+.116*rr(index,12))+relax(a,5.15)*(1.23+1.15*sun)*roughness;
  const r=radius*(.76+.24*smooth(1.72,5.37,a));
  const strength=B*(2.41+1.63*sun)*Math.pow(rad/radius,1.19+.63*smooth(3.,16.,a));
  if(strength<.004||z< -r)continue;
  const h=mx((.073*abs(v[2])+.47*r),r*(1.76-.53*smooth(2.5,9.94,a)));
  const shade=.008+.217*(1-sun)+.026*smooth(2,9,a);
  ell([x,y,z],r,r*.93,h,strength,shade);
  if(a<8.55&&i%2===0){
   // Asymmetrical rolling margins. Keep the centre continuous.
   const d=1-smooth(5.9,8.55,a),phase=.74*a+.46*i+lane*2.4;
   const co=cos(phase),si=sin(phase),edge=.84*radius;
   const w=r*(.39+.38*rr(index,3));
   ell([x+edge*co,y+edge*si,z+.58*r*cos(phase*.77)],w*1.22,w,w*1.48,
       strength*d*(.73+.26*boost),shade*.74);
   if(a<4.5){
    const core=strength*(1-smooth(2.,4.5,a));
    ell([x-.79*r*si,y-.77*r*co,z+.8*r],.51*r,.61*r,.72*h,core,.024+shade*.62)
   }
  }
 }
}
Object.assign(R,{shafts,shaftHistory:history,primeShafts:prime,shaftMotion:plume});
})(SiteStudy);
