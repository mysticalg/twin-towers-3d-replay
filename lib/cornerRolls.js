/* Rolling edges in U003. Dimensions are held-plane estimates.
   Along-sight depth and the fill shaded below/behind each crest are illustrative.
   Some regions are connected parts of the same cloud. */
((U)=>{
'use strict';
const {mx,mn,clamp,mix,exp,sin,cos,hermite,smooth,pulse,matchMap}=U;
const shapes=Object.values(matchMap).filter(d=>d.region&&/^Y\d+$/.test(d.key));
const uvw=(p,x,y,z=0)=>[p[0]-.61678*x-.40738*y+.67352*z,p[1]+.78661*x-.35039*y+.5084*z,p[2]-.02888*x-.84337*y-.53656*z];
const head=(d,t)=>{
 let v=d.region;
 let [x,y,z,rx,ry]=hermite(t,v),delay=mx(0,t-v.at(-1)[0]);
 if(delay>0){
  let h=mn(v.length-1,4),a=v[v.length-h-1],b=v.at(-1);
  let f=.88*(1.-exp(-delay/.88))/(b[0]-a[0]);
  x+=clamp((b[1]-a[1])*f,-8,8)+.86*delay;
  y+=clamp((b[2]-a[2])*f,-8,8)-.82*delay;
  z+=clamp((b[3]-a[3])*f,-8,8)-2.16*delay*delay;
  rx+=(.94+.26*rx)*delay;ry+=(1.03+.33*ry)*delay
 }
 return [[x,y,z],rx,ry]
};
// Near the corner the two films separate dark material on the north
// from lighter overlapping curls on the lit side. Keep the two layers
// continuous in time and anchored to the same standing façade.
function veil(t,o,kit){
 if(!o.smoke||t< -237||t>24)return;
 const {ell,rr,folds,off}=kit;
 const exposure=pulse(t,-237,-108,7.6,20.);
 const open=smooth(.43,3.34,t),move=mx(0,t-2.33);
 // The lower boundary on the shaded wall sweeps under the bright rolls.
 for(let i=0;i<12;i++){
  let u=i/11,phase=1.72*i;
  let z0=304-3.7*sin(u*3.49)+3.5*(1.-smooth(0,.28,u));
  let drift=1.-exp(-mx(0,t-4.2)*.41);
  for(let b=0;b<6;b++){
   let height=b*6.45+1.25*sin(t*.68+phase+b);
   let z=z0+height-mn(59.,(1.7+1.65*u)*mx(0,t-4.01))-.7*open;
   let x=94.1-49.7*u+1.8*sin(.356*t+phase+b*.88)+2.2*drift;
   let y=-69.95+1.58*b+.68*sin(t*.37+i)+drift*(14.+17.*u);
   let r=(3.8+2.47*rr(120+i,b)+b*.91+drift*4.72)*(.61+.43*smooth(0,.32,u));
   let shade=rr(18+i,b)*.17+.344;
   let clear=smooth(.61,1.87,t)*(1.-smooth(5.,9.3,t))*(1.-smooth(311.,334.,z))*smooth(58.,86.,x);
   y-=clear*(2.1+3.3*u);
   let amp=exposure*(1.-.998*smooth(4.31,6.24,t))*(1.-.97*clear)*(.89+rr(i,2+b))*(.4+.6*smooth(.01,.32,u))*(1.-.73*smooth(1.84,7.3,move));
   ell([x,y,z],1.29*r,1.02*r,r*(1.39+rr(i,b)*.48),amp*2.74,shade,0,.995-shade);
   if(b<3){
    let a=sin(phase+t*.92+b*.71);
    let q=[x-r*.47,y+r*.46,z+r*(.39*a-.72)];
    ell(q,r*.77,r*.76,r,amp*1.72,.58,0,.407)
   }
  }
 }
 // Sunlit shoulder to the left of the damaged column, before and during
 // the tip. The front is drawn in the space between recorded margins.
 for(let i=0;i<11;i++){
  let age=t-.26*i;
  let q=(.69+.31*sin(.47*t+i*2.753));
  let p=[101.43+q+7.52*open-1.42*i/11,-80.79+.81*sin(1.54*t+i)+3.52*open,304.42+3.7*i+sin(t*1.38+i*.83)-1.13*move];
  let rs=4.13+i*.46+q,op=exposure*(1.-smooth(.54,2.84,age));
  ell(p,rs,1.21*rs,rs*1.46,op*3.91,.54,0,.28);
  if(i<5){
   let a=off(p,.37*rs,.14*rs,rs*(q*.38-.45));
   folds(a,rs*.78,456+i,age,8,op*2.62,.48,0,.14,1.,1.21)
  }
 }
}
function connect(t,o,kit,centers){
 if(!o.clouds||t<.34||t>11.2)return;
 const {ell,rr,mix3,off}=kit;
 kit.jets(false);
 const wall=[97.8512,-72.7988,302.4251];
 const site=(x,y,d)=>uvw(wall,x*(1.-d/542.),y*(1.-d/542.),d);
 const lift=smooth(.72,2.63,t),split=smooth(2.55,4.16,t),turn=smooth(3.1,5.3,t);
 // The two crests roll in opposite directions. The central veil thins as they
 // separate. Its base follows the falling corner for only the first seconds.
 let [xx,yy,rx,ry,dep]=hermite(t,[
 [.34,-1.3,-2.6,1.71,2.16,-1.63],[.75,-1.31,-2.81,2.1,3.11,-1.23],
 [1.13,-1.13,-2.74,2.9,3.62,-.89],[1.49,-.39,-2.35,3.41,3.98,-.63],
 [1.91,.28,-1.73,3.9,4.11,-.11],[2.4,1.19,-.73,4.4,5.17,.21],
 [2.9,2.58,.73,4.76,5.6,1.08],[3.37,3.83,2.22,5.61,5.31,2.3],
 [3.96,6.7,4.3,6.6,6.9,4.39],[4.7,9.9,6.54,8.36,7.83,6.73],
 [5.9,12.64,3.2,11.52,11.53,8.7]]);
 let centre=site(xx,yy,dep),power=pulse(t,.34,.91,2.71,4.44);
 if(power>.001){
  // Recessed material close to the moving face. Shade increases to the north.
  ell(centre,rx*.94,rx,ry*1.04,3.19*power,.27,0,.185);
  for(let j=0;j<16;j++){
   let θ=j*2.39996+.27*t,sy=sin(θ),ux=cos(θ);
   let r=.77+.16*rr(j,6),h=.28+.224*rr(j,7);
   let p=uvw(centre,rx*r*ux,ry*r*sy,-rx*(.29+.16*rr(j,12)));
   let edge=clamp(.45+.63*ux);
   let opacity=3.43*power*(.59+.44*rr(j,22))*(1.-.63*smooth(.25,.9,sy));
   ell(p,rx*h,rx*h,ry*h,opacity,.12+.23*edge,0,.041+.18*edge);
  }
 }
 // A sunlit lower shoulder slopes down across the visible east ribs.
 // Broad folds remain behind Y04, which rolls out of this layer.
 let shoulder=pulse(t,.34,1.33,2.79,5.71);
 if(shoulder>.001)for(let j=0;j<10;j++){
  let u=j/9,age=mx(0,t-.52-.32*u),w=(1.-exp(-age*1.24));
  let x=-3.3-12.*u-1.3*turn-1.4*w*u;
  let y=-3.92+u*4.27+2.35*w+1.11*sin(4*u+t*.67)-2.*split;
  let d0=-.65-.46*Math.abs(x)+.65*w;
  let p=site(x,y,d0);
  let r=(2.16+.97*w+1.67*u+.32*sin(j*2.4+t*.58))*(.82+.33*lift);
  let g=shoulder*2.84;
  ell(p,r*.94,r*1.18,r*1.35,g,.155+.14*u,0,.073+.14*u);
  for(let i=0;i<4;i++){
   let k=153+j*17+i,θ=k*2.4+.43*t;
   let h=uvw(p,r*.61*cos(θ),r*.8*sin(θ),r*(.32+.45*rr(k,2)));
   let l=r*(.36+.21*rr(k,4));
   ell(h,l,l*.93,l*.95,g*.73,.08+.16*u,0,.034+.09*u)
  }
 }
 // Recesses connecting the upper and lower crests, each at its own depth.
 // The gap over the orange trace widens first. No filled elliptical ring.
 for(let [a,b,w,h,light,below,offset] of [
  [4,6,.89,.84,.13,.1,-.29],[6,7,.86,.88,.22,.12,-.39],[7,8,.83,.77,.26,.47,-.65],
  [7,9,.86,.87,.33,.3,-.9],[2,7,.71,.79,.31,.33,-.89],[4,5,.6,.74,.15,.43,-.64],
  [6,5,.62,.67,.23,.45,-.79],[10,8,.76,.64,.42,.47,-1.12],[10,9,.67,.71,.49,.48,-.86],
  [2,13,.73,.68,.42,.36,-1.1],[13,14,.83,.98,.12,.25,-.36],[5,15,.77,.89,.25,.4,-.86],
  [13,15,.71,.92,.22,.38,-.54],[9,8,.64,.83,.24,.44,-.56]]){
  let m=centers[a],n=centers[b];if(!m||!n)continue;
  let d=mn(m[3],n[3])*smooth(.84,1.42,t);
  if(a===6&&b===7)d*=1.-.93*smooth(2.79,3.93,t);
  if(b===13&&a===2)d*=.37;
  if(a===10&&b===8)d*=smooth(4.41,5.29,t);
  if(d<.005)continue;
  for(let i=0;i<9;i++){
   let f=(i+.5)/9;
   let x=mx(1.19,mix(m[1],n[1],f))*w,y=mx(1.39,mix(m[2],n[2],f))*h;
   let v=mix3(m[0],n[0],f),s=sin(f*3.14);
   let seed=a*9+b*119+i*267;
   let dep=mx(x,y);
   let u=uvw(v,(rr(seed,4)-.5)*x*.39,y*(below-.17*s),(offset-.23*s)*dep);
   let grey=light,soot=mn(.97-grey,.087+.143*s);
   ell(u,x*1.2,x*1.19,y*1.23,2.85*d,grey,0,soot);
   if(i%2){
    let p=uvw(u,(rr(seed,7)-.5)*x*.86,-.67*y,.47*x);
    ell(p,x*.76,x*.78,y*.71,2.26*d,.68*light,0,soot*.51)
   }
  }
 }
 // Material below the right cheek. Keep the lower upright distinct until
 // it joins the much larger downward front.
 for(let a of [7,8,9,10,12,13,14,15]){
  let q=centers[a];if(!q)continue;
  let [p,x,y,f]=q,s=mx(x,y);
  let later=a>=13;
  if(a===10||a===12)f*=smooth(3.8,5.11,t);
  for(let j=0;j<5;j++){
   let u=j*.25,r=(.89+.23*u)*s;
   let b=uvw(p,x*(.16+.18*sin(j+t*.46)),y*(.85+1.46*u),-s*(.82+.67*u));
   let heat=later?.17+.22*u:.24+.29*u;
   let dark=later?.14+.19*u:.24+.19*u;
   ell(b,r*.91,r,1.23*r,f*(2.44-.71*u),heat,0,dark)
  }
 }
}
function rolls(t,o,kit){
 if(t<.34||t>10.2||!(o.clouds||o.puffs))return;
 let {ell,rr,mix3,jets,folds}=kit;
 let centers={};
 for(let d of shapes){
  let j=+d.key.slice(1),main=d.kind==='Cloud';
  if(main?!o.clouds:!o.puffs)continue;
  const v=d.region,first=v[0][0],last=v.at(-1)[0];
  let a=t-first,trail=t-last,big=j>=6&&j<=9,late=j>12;
  let span=j===1?.47:j===2||j===3?.97:j<=5?1.85:j===11?1.67:j===10||j===12?1.52:2.08;
  let f=pulse(t,first-(j===1?.033:.117),first+.061,last+.043,last+span);
  if(f<.002)continue;
  jets(!main);
  let [p,x,y]=head(d,t);
  centers[j]=[p,x,y,f];
  let low=mn(x,y),size=Math.sqrt(x*y),seed=748+j*394;
  // Separate the two local lobes and retain the dark pocket below the crowns.
  let shade=[0,.229,.251,.232,.061,.052,.198,.113,.201,.291,.047,.091,.053,.021,.028,.059][j];
  let soot=j===9?.172:j===6?.074:big?.034:j===1?.166:j===3?.15:.019;
  let gain=f*(j===1?2.93:j<=3?3.07:big?8.94:late?8.72:6.76);
  
  ell(p,x*1.06,x*1.02,y*1.14,gain*.78,shade,0,soot);
  if(j===1){
   const root=[95.41,-71.57,304.51];
   for(let i=0;i<7;i++){
    let b=i/6,u=mix3(root,p,b);
    let w=mn(.65,y)*(.41+.54*b)+.17;
    ell(u,w*1.12,w,w,gain*.61,.31,0,.085)
   }
  }
  let n=big?47:late?39:27;
  // Curvature is attached to the advancing lip and moves with it.
  for(let i=0;i<n;i++){
   let k=seed+i,q=i*2.39996+.32*a,h=(i+.5)*2/n-1,b=Math.sqrt(1.-h*h);
   let off=(.656+.208*rr(k,2)+.084*sin(q*2+.69*a))*b;
   let u=cos(q)*off,v=sin(q)*off,z=.78*h;
   if(j===8||j===10){v=h*.62;z=.74*sin(q)*b;u=cos(q)*off+.08*sin(5.*h)}
   if(j===4||j===11||j===14||j===15){v+=.27*u*(j===15?-1:.45)}
   let px=uvw(p,x*u,y*v,size*z);
   let hsize=.219+rr(k,3)*.243;
   let r=hsize*mix(low,size,.67);
   let qx=.68*r+.32*x*hsize,qy=.72*r+.28*y*hsize;
   let warm=clamp(shade-.101*mx(0,-v)+.054*rr(k,6)+.109*mx(0,v),.009,.57);
   let weight=gain*(.39+.27*rr(k,4));
   ell(px,qx,qx*.93,qy,weight,warm,0,soot);
   if(z>-.15&&x>1.5&&y>1.45){
    let at=uvw(px,r*.39*cos(q+1.54*a),r*.43*sin(q+1.54*a),r*.6);
    ell(at,qx*.51,qx*.47,qy*.42,weight*.8,shade*.66,0,soot*.85)
   }
  }
  // Each bright edge grades into a substantially darker body. Position of
  // that rear boundary is weakly constrained in the aligned recordings.
  if(main||j===8||late||j===10||j===12){
   let factor=j===6?.79:j===7?1.04:j===9?1.34:late?1.04:.96;
   let high=uvw(p,.08*x,.64*y,-.78*size),mid=uvw(p,.13*x,y*1.21*factor,-1.11*size);
   ell(high,x*1.06,x,y*1.18*factor,gain*.91,.31,0,.182);
   ell(mid,x*.91,x*.97,y*1.21*factor,gain*.77,.44,0,.414);
  }
 }
 // The lower prongs join with the upper lip once the upright widens.
 for(let [i,j,w,r,s,k] of [[2,3,.31,.34,.41,3],[8,7,.75,.72,.12,5],[8,9,.83,.73,.27,7],[10,11,.68,.54,.1,4],[10,12,.59,.54,.08,6],[13,14,.48,.53,.23,5]]){
  if(!centers[i]||!centers[j])continue;
  let [p,x,y]=centers[i],[q,u,v]=centers[j];
  jets(i!==8);
  let until=mn(matchMap['Y'+String(i).padStart(2,'0')].region.at(-1)[0],matchMap['Y'+String(j).padStart(2,'0')].region.at(-1)[0]);
  let g=(1.-smooth(until,until+1.15,t))*(i===2?.29+.68*smooth(2.23,2.79,t):1.);
  for(let m=1;m<k;m++){
   let f=m/k,a=mix3(p,q,f),rx=mix(x,u,f)*w,ry=mix(y,v,f)*r;
   let b=uvw(a,0,-.62*mn(ry,rx)*sin(f*3.14),i===8?-.46*ry:.16*ry);
   ell(b,rx,rx,ry,2.78*g,s,0,s*.41)
  }
 }
 jets(false);connect(t,o,kit,centers)
}
// The observed crests share the same advected centre for shading
// and density. Fade at the ends of each individual observation.
const crests=[6,7,8,9,10,12].map(n=>shapes.find(d=>+d.key.slice(1)===n));
U.cornerLights=function(t,o,centres,weights){
 if(t<.67||t>8.1)return;
 for(let i=0;i<crests.length;i++){
  let d=crests[i],v=d?.region;
  weights[i].set(1,0);
  if(!v||!(d.kind==='Cloud'?o.clouds:o.puffs))continue;
  let amount=pulse(t,v[0][0]-.05,v[0][0]+.41,v.at(-1)[0]-.14,v.at(-1)[0]+1.59);
  if(amount<.002)continue;
  let [p,x,y]=head(d,t);
  centres[i].set(...p,1/Math.max(.7,x*1.32));
  weights[i].set(1/Math.max(.7,y*1.22),amount);
 }
};
U.cornerVeil=veil;U.cornerRolls=rolls;
})(SiteStudy);
