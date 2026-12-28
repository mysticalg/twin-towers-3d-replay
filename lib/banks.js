/* Continuous volume through the widening Pollard shot, 09:59:02–09:59:08.
   Drawn at the reconstructed site. The same geometry is sampled from all cameras.
   BANKS contains relative seconds, plan XYZ and two apparent semiaxes in metres.
   A traced lobe is a region of changing appearance. Render density is optical only. */
((U)=>{
'use strict';
const {mx,mn,sin,cos,smooth,pulse,hermite,exp,clamp,mix}=U;
const cfg=[
 // Release, rise-in, fraction of standing smoke, shadow, size factors, post-fit motion.
 ['G21',4.11,.463,.119,.847,1., -3.1,-5.9, 1.3, 2.64,1.2],
 ['G22',5.02,.012,.012,1.03,1.12,-2.1,-4.3,-10.2,2.34,2.9],
 ['G23',2.08,.69,.164,1.02,1.08, -5.3,-3.8,1.42,2.13,1.8],
 ['G24',2.66,.113,.056,.817,.83,5.1,-1.64,1.7,3.54,2.5],
 ['G25',2.72,.074,.049,.873,.893,1.41,.86,-14.4,2.8,2.5],
 ['G26',3.38,.043,.037,1.03,1.19,.51,.93,-17.2,1.94,2.7],
 ['G27',2.81,.494,.18,.97,.96,.61,-3.2,2.43,1.54,1.3],
 ['G28',3.73,.241,.084,1.02,1.13,.32,-6.7,3.1,1.94,1.84]
];
function evalShape(t,i,kit){
 const [key,start,grey,soot,xscale,zscale,u,v,w,g,h]=cfg[i];
 const keys=BANKS[key],last=keys.at(-1)[0],first=keys[0][0];
 if(t<start)return null;
 const pre=smooth(start,first,t),age=mx(0,t-last);
 const next=hermite(t,keys);
 let p=next.slice(0,3);
 // Smooth post-visibility tangents into a spreading, settling wake. The
 // continuation is deliberately separate from the dated traces.
 const pen=keys.at(-2),end=keys.at(-1),dt=end[0]-pen[0];
 const lag=.62*(1-exp(-age/.62)),drag=5.44*(1-exp(-age/5.44));
 for(let j=0;j<3;j++){
  const firstSlope=(keys[1][1+j]-keys[0][1+j])/(keys[1][0]-first);
  p[j]+=mn(0.,t-first)*firstSlope+lag*(end[j+1]-pen[j+1])/dt+[u,v,w][j]*(drag-lag)
 }
 p[2]-=(i===1||i===4||i===5?1.10:.60)*age*age;
 let r=(next[3]+g*age)*xscale*(.39+.61*pre);
 let y=(next[4]+h*age)*zscale*(.38+.62*pre);
 const fade=pre*(1-smooth(10.35,16.89,t));
 return {p,r,y,grey,soot,fade,age,a:t-start}
}
function emit(t,o,kit){
 if(t<2.08||t>17||(!o.clouds&&!o.puffs))return;
 const {ell,off,rr,mix3}=kit;
 let lobes=cfg.map((v,i)=>evalShape(t,i,kit));
 // A continuous body below the visible corrugations. Only the outer
 // outline is observed. The thickness between sides is an approximation.
 for(let i=0;i<lobes.length;i++){
  if(!lobes[i])continue;
  let {p,r,y,grey,soot,fade,a,age}=lobes[i];
  let puff=i!==2&&i!==6;
  if(puff?!o.puffs:!o.clouds)continue;
  kit.jets(puff);
  let seed=4401+271*i;
  let l=mx(3.,r),h=mx(3.,y);
  // G24–25 are already the combined return, with G01–05 still
  // individually resolved in the foreground through the start of zoom.
  if(i===3||i===4){
   let wait=1.-smooth(3.49,4.41,t);
   p=off(p,-7.89*wait,8.14*wait,8.02*wait);
   l*=1.-.27*wait;h*=1.-.28*wait
  }
  let power=fade*(i===2?7.1:9.31);
  // The early crowns pass behind the dark branches as the lower bank falls.
  if(i===3||i===4||i===5){
   let age=mx(0.,t-7.52),c=age*age/(age+1.2);
   p=off(p,-c*2.59,1.62*c,-c*(i===3?18.31:11.41));
   l*=1.-.18*smooth(7.15,9.86,t);h*=1.-.24*smooth(7.23,9.74,t);
   power*=1.-smooth(8.31,11.98,t)
  }
  if(i===6||i===7){
   let n=smooth(5.35,7.74,t);
   p=off(p,-.1*l*n,-.084*l*n,-.047*h*n);
   h*=1.-n*.23;l*=1.-n*.17;
   power*=1.-smooth(7.64,9.25,t)
  }
  // G24 is the overall upper roll seen in silhouette. Once its
  // trailing side separates into the dark column and individual wakes,
  // do not count the full width a second time in front of the narrow end.
  if(i===3&&o.trails&&o.illustrated&&o.peel!==false){
   const split=smooth(5.61,8.35,t);
   p=off(p,split*11.,split*-18.,-5.5*split);
   l*=1.-.57*split;h*=1.-.37*split;
   grey=mix(grey,.813,split);soot=mix(soot,.131,split);
   power*=1.-smooth(6.82,9.13,t)
  }
  if(i<=2)power*=1.-smooth(9.16,13.15,t);
  if(i===0||i===3){p=off(p,-.11*l,.18*l,.153*l);l*=.925;h*=.967}
  let sy=i===0?1.09:i===4?1.04:1.,sx=i===2?1.13:1.01;
  let ht=mx(.66,h/l);
  ell(p,1.12*l*sx,1.13*l*sy,h*1.12,power,grey,0,soot);
  // Spiral offsets are material coordinates within an expanding envelope.
  // Ring speed is low enough to keep the shoulders attached as the tip advances.
  let count=(i===3||i===4)?44:(i===1||i===5)?21:29;
  for(let j=0;j<count;j++){
   let k=seed+j*83,n=(j+.5)*2/count-1,s=Math.sqrt(1.-n*n);
   let ph=j*2.39996+seed+.17*a*(.53+rr(k,3))+.13*sin(.86*a+seed+.5*j);
   let rad=.70+.123*rr(k,4)+.036*sin(1.44*a+.9*j);
   let stretch=.28+.17*rr(k,1);
   let u=l*rad*s*sx*cos(ph),v=l*rad*s*sy*sin(ph),z=h*n*rad;
   let q=off(p,u,v,z);
   let sz=stretch*l,sy0=stretch*h;
   let tone=grey*(.81+.31*rr(k,7)),br=soot*(.62+.63*rr(k,8));
   ell(q,sz*1.08,sz,sy0*1.08,power*(.51+.44*rr(k,5)),tone,0,br);
   // A second, thinner family of curls on the exposed side. Only their
   // envelope is constrained by the camera marks.
   if(j%2===0||i===3||i===0){
    let θ=.6*a+2.14*j;
    for(let b=0;b<3;b++){
     let ang=θ+b*2.094,leaf=.34+.30*rr(k,14+b);
     let c=off(q,.21*u+sz*.56*cos(ang),.23*v+sz*.57*sin(ang),.18*z+sy0*.54*sin(ang+ph));
     ell(c,leaf*sz,leaf*sz,leaf*sy0,power*(.27+.32*rr(k,10+b)),tone,0,br)
    }
   }
  }
 }
 kit.jets(false);
 if(!o.clouds)return;
 // The shaded material is continuous across the upper return and through
 // the back of the two overlapping banks. Vary the visible lower margin
 // separately. Hiding the compact releases still leaves their surroundings.
 for(let [i,j,sr,c,d,beg] of [
 [2,0,.83,.68,.19,3.71],[0,3,.87,.38,.084,4.23],[2,7,.96,.71,.22,3.88],
 [0,7,.94,.62,.151,4.03],[0,1,.73,.37,.112,4.82],[3,6,.82,.27,.11,2.89],
 [3,7,.81,.34,.124,3.87],[1,4,.65,.183,.063,5.33],[3,4,.91,.132,.047,2.85],
 [4,5,.84,.23,.104,3.57],[7,6,.79,.48,.14,3.74],[1,3,.64,.31,.107,5.14]]){
  const a=lobes[i],b=lobes[j];
  if(!a||!b||t<=beg)continue;
  let amp=smooth(beg,beg+.94,t)*(1-smooth(7.23,9.56,t))*mn(a.fade,b.fade);
  if(i===0||j===0||i===6||j===6||i===1||j===1)amp*=.57;
  if(amp<.005)continue;
  for(let n=1;n<=5;n++){
   const u=n/6,at=4.*u*(1.-u),p=mix3(a.p,b.p,u);
   let r=mx(4.4,mix(a.r,b.r,u))*sr*.76;
   const bridge=off(p,-at*r*.31,at*r*.35,at*r*.04);
   let h=mx(r,mix(a.y,b.y,u)*sr);
   ell(bridge,r*1.11,r,h,amp*6.4,c,0,d)
  }
 }
 // The crease between the two sunlit returns is shaded, with an unbroken
 // grey underside. The height of this skirt follows the descending lower
 // outline. It moves independently of the plume high above it.
 if(t>3.76&&t<16.2){
  const onset=pulse(t,3.76,5.28,10.36,16.2);
  const path=[
  // time, height at the south-east corner, inside width, outward shift
   [3.76,291.,4.,1.5],[4.5,284.,7.,3.4],[5.55,271.,10.7,6.8],
   [6.25,258.,13.8,9.4],[6.85,244.,17.2,11.2],[7.2072,234.6,18.1,12.6],
   [7.72,221.,20.,14.8],[8.31,201.3,22.3,16.1],[8.93,180.6,24.,18.3],
   [9.65,153.,25.2,20.2],[10.54,114.,27.,22.],[11.42,66.,29.6,24.],[12.61,9.,32.,28.],[14.41,-58.,41.,34.]
  ];
  let [z,w,d]=hermite(t,path);
  for(let j=0;j<15;j++){
   let u=(j-7)/7,r=kit.rr(1813+j,5),s=kit.rr(1813+j,9);
   let x=98.59+d*(1.22-.37*u)-mx(0.,-u)*65.8;
   let y=-135.71-d*(1.14+.12*u)+mx(0.,u)*67.3;
   let v=.81+.19*sin(t*.92+2.7*j);
   let h=z+w*(.17+s*.28)+.87*sin(2.2*j+t*.54);
   let back=pulse(t,4.61,6.7,8.93,11.61);
   let p=[x+1.7*v-w*.57*back,y+1.1*v+w*.61*back,h+w*.38*back];
   let f=(u<0?smooth(4.13+.27*-u,5.2+.84*-u,t):1.)*onset;
   if(f<.001)continue;
   let shade=.04+.36*(1.-smooth(-.71,0.,u));
   let radius=w*(.93+.28*r)*(1.-.23*back);
   ell(p,radius,radius*.97,w*1.17,8.8*f,shade,0,.058);
   let q=off(p,-w*.32,w*.44,w*1.21);
   ell(q,radius*1.21,radius*1.15,w*1.98,6.3*f,shade,0,.069);
   let middle=off(p,-w*.72,w*.71,0);
   ell(middle,radius*1.32,radius*1.31,w*1.19,5.4*f,shade,0,.051);
   for(let l=0;l<7;l++){
    let k=j*277+l,angle=k*2.4+t*.34;
    let size=radius*(.29+.26*rr(k,3));
    let b=off(p,radius*(.52*cos(angle)+.23),radius*(.57*sin(angle)-.19),radius*(.38-.96*rr(k,1)));
    ell(b,size,size,1.19*size,3.1*f,shade*.71,0,.044)
   }
  }
 }
 // From the side, the high eastern and southern heads meet darker rising
 // material that hides most of the turning upper block. The fill stops
 // above the small downward curl rather than following the floor edge.
 let cover=pulse(t,1.88,4.64,5.41,7.42);
 if(cover>.001){
  let v=smooth(2.4,8.13,t),u=mx(0.,t-9.3);
  // A short overhang continues across the moving roof. Its broken margin
  // permits the narrow sloping edge in the close early pictures.
  for(let j=0;j<7;j++){
   let y=j/6,a=smooth(2.86+.48*y,5.21+.63*y,t);
   let q=[109.2+18.8*a+1.48*sin(t*.43+j),-142.45+14.3*y,316.+73.*y-4.*mx(0,t-5.45)];
   let w=11.+8.9*a+7.6*y;
   let power=cover*(.1+2.62*a)*(1.-smooth(5.52+1.4*y,8.53+1.1*y,t));
   ell(q,w,1.29*w,w*1.44,power,.72,0,.24);
   ell(off(q,-26.66,-2.5,2.76),1.26*w,1.12*w,w*1.32,power,.67,0,.28);
   ell(off(q,1.8,26.,.33),.91*w,w*1.18,w*1.6,power,.66,0,.26);
  }
  for(let j=0;j<11;j++){
   let g=j/10,hh=301.+81.*g-1.1*u*u-.8*g*u;
   let w=14.+v*9.+3.*cos(.61*t+j*.72)+g*2.;
   let q=[96.32+g*12.+2.3*sin(t*.4+j),-123.55-g*9.7-3.1*v-2.*u,hh];
   let grey=.81-.32*v*(1.-smooth(.23,.81,g));
   let soot=.16+.043*g;
   let rho=cover*4.31*(1.-smooth(.63,1.11,g));
   ell(q,w*.84,w*1.18,w,rho,grey,0,soot);
   let z=off(q,-22.6,-13.3,2.7);
   ell(z,w*1.26,w*.86,w,rho*1.3,.68,0,.22);
   let r=off(q,5.2,23.4,1.86*sin(j*.84+t*.64));
   ell(r,w*.85,w,w,rho*.92,.69,0,.215)
  }
 }
}
U.wideRolls=emit
})(SiteStudy);
