/* The first fire cloud is reconstructed from the near and lateral image contours
   in the two Naudet transfers. Depth, colour, shear, obscured sides and continuation
   are artistic estimates. A motion key is a contour, never a parcel identity. */
((U)=>{
'use strict';
const {mn,mx,clamp,cos,sin,exp,smooth,pulse,random,mix,curve,hermite,matchMap,movingPoint,off}=U;
const front=matchMap.A04.keys,side=matchMap.A05.keys;
const lastF=front.at(-1),lastS=side.at(-1);
const high=[[.08,-.6,32,357.8],[.24,2,33.4,361],front[0]];
const endHigh=[lastF,[4.25,1,55,407],[5.3,6.2,58,422],[6.4,12,58,435],[7.9,20,55,456],[9.5,28,51,472],[11,37,46,497],[14,50,37,546],[17,69,21,583],[21,87,1,625],[30,122,-53,678],[51,193,-173,731],[75,258,-291,752]];
const east0=[[.615,31,2,353],[.81,38,2,355],side[0]];
const east1=[lastS,[4.55,82,-1,357],[6.4,86,-8,364],[9.45,100,-26,380],[15,126,-60,415],[26,169,-130,463],[45,226,-244,494],[72,285,-391,523]];
function track(t,row,b,e){
 if(t<row[0][0])return hermite(t,b).slice(0,3);
 if(t>row.at(-1)[0])return hermite(t,e).slice(0,3);
 return curve(t,row).slice(0,3)
}
function First(t,o,k){
 if(t<=.06||t>78)return;
 let {ell,ball,folds,off,mix3,ray,rr}=k;
 const age=mx(0,t-4.1),late=mx(0,t-9.7);
 let tip=track(t,front,high,endHigh),east=track(t,side,east0,east1);
 // Evaluate all times from the same marks, including during frame step and reverse.
 const wind=mx(0,t-3.9),hop=1.-exp(-t*.89),jolt=smooth(.085,.23,t);
 let warm=o.fires?pulse(t,3.72,6.25,7.48,10.13):0;
 let glow=warm*.595+.066*(o.fires?pulse(t,1.17,2.16,4.9,6.7):0),flame=o.fires?1:0;
 // Lobes are recessed into an irregular rim. The branches have different turn
 // frequencies so the head rolls past the dark column as it lifts.
 function roll(p,r,h,seed,opacity,hot=0,soot=0,yStretch=.97,number=19,grey=.03){
  if(r<.14||opacity<.004)return;
  let fire=hot*flame,factor=o.clouds?1:o.smoke?smooth(2.,10.,t):0;
  let strength=opacity*mx(factor,fire);
  if(strength<.001)return;
  let black=o.smoke?soot:0,shade=grey*o.smoke;
  ell(p,r,r*yStretch,h,strength,shade,fire,mn(1-fire,black));
  for(let j=0;j<number;j++){
   let id=seed*1679+j,θ=j*2.39996+.48*seed+.18*cos(t*.98+4*rr(id,2));
   let z=(j+.5)*2/number-1,f=Math.sqrt(1-z*z),w=.38+rr(id,3)*.47;
   let elev=z*.84+.094*sin(j+t*.6);
   let bend=cos(θ)*f,bow=sin(θ)*f;
   let q=off(p,r*bend*(.66+.22*rr(id,1)),r*yStretch*bow*(.61+.23*rr(id,2)),h*elev);
   let rad=(.214+.292*rr(id,4))*(1.+.08*sin(seed+j*1.8+t*1.95));
   let hot1=clamp(fire*(.055+1.55*rr(id,8)+.26*cos(1.83*t+θ)),0,.996);
   ell(q,r*rad,r*yStretch*rad,h*rad*(.85+.38*w),strength*w,shade*.5,hot1,mn(1-hot1,black*.76));
   if(t>=18||rad*r<2)continue;
   let sparks=clamp((hot1-.18)*1.19+.05*sin(id+.8*t)),omega=.54*t+θ*2;
   let q1=off(q,.25*r*rad*cos(omega)+.34*r*rad*bend,.57*r*rad*bow,h*rad*(.44*sin(omega)+.19*z));
   ball(q1,r*rad*(.63-.11*w),strength*w*.68,shade*.25,sparks,mn(.14,black))
  }
 }
 if(o.clouds&&t<9){
  for(let j=0;j<30;j++){
   let u=(j-14.5)*1.54,seed=j+22,a=t-.086-.088*(Math.abs(u)/23)-.044*rr(seed,1);
   if(a<0)continue;
   let r=(.58+3.1*rr(seed,8))*smooth(.0,.29,a)+.91*a;
   let f=1-exp(-a*(.76+rr(seed,2)*.7));
   let p=[u+f*(rr(seed,7)-.31)*4.6+wind*1.97,32+f*(5+rr(seed,3)*17),358-.442*u+f*(rr(seed,4)-.4)*6+age*1.52];
   let amp=pulse(a,0,.075,2.35+rr(seed,5),7.5)*2.45;
   ball(p,r,amp,.02,0,.085);
   if(t<3.75)ray(p,[u,31.95,358-.437*u],6,r*.80,r*.57,amp*.58*(1.-smooth(1.,3.73,t)),.025,.05,seed,t)
  }
 }
 if(t>.175){
  let rad=hermite(t,[[.17,.3],[.43,3.7],[.93,9.6],[1.85,13.3],[2.79,14.2],[3.46,15.96],[4.37,18.5],[5.87,22],[7.75,27.8],[9.8,32],[13.9,39.9],[18.1,43.7],[24,48],[41,62],[72,93]])[0],ht=rad*(1.16+.06*sin(t*.5));
  let axial=off(tip,1.3+.082*rad,1.4,-ht*.98);
  let base=hermite(t,[[.2,5,32.7,357],[1.4,13,41.9,356],[3.6,18,47.8,354.7],[5.8,19,50.9,360],[8.1,26,49.6,377],[11,37,41,398],[15,54,28,464],[20,78,7,509],[29,110,-38,548],[65,209,-208,604]]);
  let scale=pulse(t,.185,.49,23,69),w0=.087+smooth(6.4,16,t)*.25;
  roll(axial,rad,ht,47,5.5*scale,glow,w0,.93,41,.006);
  let throat=rad*(1.08-.27*smooth(2,11,t));
  for(let j=0;j<7;j++){
   let a=.16+j*.128,seed=619+j;
   let p=mix3(axial,base,a);
   p=off(p,rad*.17*sin(4.1*a+.39*t),rad*.152*cos(4.58*a+.2*t),2*sin(7.5*a)*jolt);
   let r=throat*(.66+.19*rr(seed,3)+.19*sin(5.9*a+.75*t));
   let power=clamp(glow*(.78+.49*rr(seed,8)))*(1.-smooth(5.5+a,8.6+a,t));
   roll(p,r,r*1.09,seed,2.9*scale*(1-smooth(21,42,t)),power,.114+.14*smooth(5,15,t),.98,13,.012)
  }
  // Shadowed lower flank, peripheral orange regions and the bright curl.
  let lower=off(mix3(axial,base,.72),-rad*.65,-4.,-.27*rad);
  roll(lower,.73*rad,.87*rad,70,pulse(t,.28,.94,7.42,16.2)*2.8,clamp(warm*1.19),.29,1.09,21,.03);
  if(t<16.2)for(let j=0;j<17;j++){
   let f=j/16,seed=877+j,s=sin(f*5.6-.83*t),p=mix3(axial,base,f);
   p=off(p,rad*(-.19+.34*s),rad*(.68+.21*cos(f*6.8+t*.6)),rad*(.36*cos(f*5.2-t*.6)-.52*f));
   let a=warm*(.58+.26*rr(seed,3)),r=rad*(.22+.22*rr(seed,4));
   roll(p,r,r*(1.2+.32*s),seed,pulse(t,2.3,4,7.,11.2)*1.62,a,.06,1.1,6,.005);
  }
  if(t<24&&o.clouds){
   // Downward tube below the rolling cap. A curve of dust, without a solid assignment.
   for(let j=0;j<37;j++){
    let f=j/36,k=828+j,lag=f*3.42,a=t-.33-lag*.46;
    if(a<=0)break;
    let z=355.-f*(6+4.20*a*a)-4.1*age+.81*age*age*(1.-f);
    if(z<1.5)continue;
    let grain=(.34+.65*f)*Math.sqrt(a*1.25),curl=.93*t+6.57*f;
    let x=11+16*hop+wind*3.56+sin(curl)*3.22+grain*cos(12.14*f+t);
    let y=32+18.1*hop-wind*4.46+cos(curl)*3.;
    let rad=(2.21+7.72*smooth(.39,3.27,a)+6.15*smooth(2.55,9.2,a))*(1.+.32*rr(k,3));
    let amp=pulse(a,.55,2.96,12.4,21.5)*(1.-smooth(.43,1.07,f));
    if(amp<.002)continue;
    ell([x,y,z],rad,rad,rad+f*a*.61,amp*1.17,.085,0,.074);
    for(let l=0;l<3;l++){
     let φ=curl+l*2.0944+.47*rr(k,l+4);
     ball([x+cos(φ)*.81*rad,y+sin(φ)*.81*rad,z-rad*.5],rad*(.39+.32*rr(k,j+l)),.66*amp,.035,0,.08)
    }
   }
  }
 }
 if(t>.61){
  let a=t-.608,h=mx(0,t-4.25);
  let r=(1.-exp(-a*.59))*(13.8+mn(15,a)*1.2)+.77*mx(0,a-15.);
  let e=[east[0]-.96*r,east[1],east[2]-.04*r],a1=[32+3.8*h,1.1-4.63*h,353+2.39*h];
  let power=pulse(t,.635,.868,9.7,23.1);
  let hot=flame*pulse(t,4.11,4.79,5.27,6.28);
  // Illuminated connection between the lateral plume and the lower near-side bank.
  for(let j=0;j<8;j++){
   let f=j/7,v=1.-exp(-a*.7);
   let x=(33.6+.9*h)+(11.2+1.48*h)*f;
   let y=37.+9.4*v-40.*f-4.1*h;
   let z=350.9+4.3*f+1.31*sin(j*1.27-.41*t)+.66*h;
   let radius=(9.4+3.7*rr(299,j))*v+.43*h;
   roll([x,y,z],radius,radius*(1.02+.74*f),556+j,power*2.13,.49*hot*(.3+.7*f),.052,1.27,13,.001)
  }
  roll(e,r*.967,r*.93,31,power*3.75,.045*hot,.052,.97,31,.007);
  for(let j=0;j<9;j++){
   let v=(j+.33)/9,g=mix3(a1,e,v);
   let q=off(g,1.9*sin(t+j),4.1*sin(v*6.8+t*.88)+.14*r,3.2*cos(v*5.38+t*.62));
   let rr1=r*(.43+.19*rr(9,j)+.28*v);
   roll(q,rr1,rr1*1.23,182+j,power*2.05,hot*(1-v)**3,.081,1.73,10,.018);
  }
  if(t<18){
   let side=pulse(t,1,2.75,8.95,17.9),u=1.-exp(-a/1.2);
   roll([31+10*u+2.85*h,18.-4.3*h,353+2*sin(a)+2*h],8*u+.7*h,11*u+h,582,side*2.,hot*.3,.08,1.2,14);
   roll([32+10*u+2.36*h,-8.-4.86*h,351+1.67*h],9*u+.92*h,10*u+h,89,2.17*side,hot*.88,.02,1.8,16)
  }
 }
 // The far side is weakly constrained. Only the narrow glimpse by the SE corner
 // and subsequent photographs guide this part of the visualisation.
 if(t>.44&&t<51){
  let h=mx(0,t-3.37),f=1-exp(-(t-.44)/1.74);
  let rad=(5.9+8.37*f+1.8*h),hot=pulse(t,2.32,3.85,5.3,9.23);
  let p=[1.6+7*f+2.23*h,-31-16*f-4.08*h,352+2.4*f+4.86*h];
  roll(p,rad,rad*1.13,992,pulse(t,.48,2.14,14.,43.)*3.3,hot,.17,.91,21,.075);
  let small=pulse(t,3.2,3.66,4.57,8);
  roll([18.6+1.24*h,-37-2.13*h,348+2.6*h],7.76,12.55,974,small*2.97,hot*.97,.15,1.04,15);
 }
 // Residual orange tongue by the opening as the exterior cloud lifts.
 if(o.fires&&t>5.3&&t<33){
  let val=pulse(t,5.47,7.87,11.38,26),dark=pulse(t,10.37,13,25,33);
  for(let i=0;i<16;i++){
   let id=914+i,u=i/15,l=Math.sin(i*.34+3.57*t);
   let x=-17.2+u*31.56+.93*l,dy=(3.+rr(id,1)*5.)*val+.71*sin(t+i);
   let h=357.4-.30*x+1.3*sin(i+t*2.2);
   let sz=2.8+val*(3.47+2.15*rr(id,2)),lift=(3.4+6.2*rr(id,7))*(.76+.26*l);
   let flame=pulse(t,5.97,8.14,11.81,21.74);
   roll([x,33.1+dy,h+lift],sz,sz*1.25,id,2.11*val,flame*.995,.3*dark,1.18,6,0);
   let rise=lift*(1.+.42*val);
   roll([x+1.5*l,33.+.82*dy,h+1.86*rise],sz*.63,sz*1.45,id+116,1.8*val,.9*flame,.33*dark,1.,5,.032)
  }
 }
}
U.impactAA=First;
})(SiteStudy);

