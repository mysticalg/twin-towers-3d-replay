/* South Tower west and south faces. Distances in site metres.
   R5192 constrains the projected strip and wakes. Rotation in depth,
   releases, subdivision and ground contact are illustrative. */
((U)=>{
'use strict';
const {C2,H,mn,mx,abs,cos,sin,exp,clamp,mix,smooth,color,random,add,scale,unit,cross,up,southSpan:R}=U;
const {cx,cy,pitch,deck,offset,rotate,free}=R,panels=window.WEST_FORKS;
const floor=3.6576,step=.08;
const sub=(a,b)=>add(a,b,-1),mix3=(p,q,k)=>add(p,sub(q,p),k);
const rnd=(i,n=0)=>random(811478+Math.imul(461,i)+Math.imul(283,n));
const fade=(a,b,t)=>1-smooth(a,b,t);
const active=o=>R.active(o);
const alloy=color(0xd6d6c6),silver=color(0xf0ebdd),steel=color(0x4b4b49),interior=color(0x332f2e),
  red=color(0x8e533c),buckled=color(0x706459),slate=color(0x484a4c);
// The long piece rotates edge-on across the background tower. The
// neighboring wakes need separate heading, speed, release and roll.
const twist=[
 [.503,.031,-.054,.031],[-.293,.095,-.123,.27],[.328,-.063,.079,-.41],
 [.29,.083,.169,.12],[-.272,-.051,.101,.32],[.43,-.12,-.079,-.25],
 [-.355,.083,-.101,.19],[.62,-.206,.11,.21],[.278,-.04,.187,-.29]];
function centre(e,t){
 const d=mx(0,t-e.t),stop=e.hit||99;
 const k=mx(0,t-stop),q=mn(d,stop-e.t)+.105*(-Math.expm1(-k/.105));
 let p=free(e.p,e.v,q,e.r);
 const early=fade(0,1.1,d);
 if(early>0)p=add(p,e.shift,early);
 if(e.i===6)p[1]=mx(p[1],-213.6-.07*smooth(11,13,t));
 if(k>0)p[2]=mix(p[2],deck(p[0],p[1],t)+.9,smooth(0,.65,k));
 return p
}
function pose(e,t){
 const c=centre(e,t),d=mx(0,t-e.t),fall=mx(0,t-(e.hit||99));
 const u=d-.193*(-Math.expm1(-d/.193))-fall+.166*(-Math.expm1(-fall/.166));
 const [spin,yaw,cant,bow]=twist[e.i],turn=u*spin,soft=smooth(.08,2.8,d);
 const er=rotate(e.N,up,yaw*u),across=rotate(e.A,up,yaw*u);
 const h=add(scale(up,cos(turn)),er,sin(turn)),n=add(scale(er,cos(turn)),up,-sin(turn));
 const height=rotate(h,n,cant*u),side=rotate(across,n,cant*u);
 const flatten=smooth(0,.54,fall);
 const bend=bow*soft;
 function point(j,k,r=0){
  const s=(j-(e.cols-1)*.5)*pitch,b=(.5*e.bays-k)*floor;
  const g=Math.floor(j/3),sign=g%2?1:-1;
  const split=smooth(2.21,5.42,d),tip=smooth(e.bays*.14,e.bays,k);
  const curve=b*(b*.026+s*.021)*bend+sign*split*tip*.44+split*.115*sin(1.4*j-.4*k);
  const q=add(add(add(c,side,s+sign*split*tip*.19),height,b),n,r+curve);
  // One-sided collision. Keep a short runout while the sheet folds down.
  if(e.i===6&&q[0]>6.&&q[0]<51.&&q[2]<100)q[1]=mx(q[1],-224.6);
  const dz=deck(q[0],q[1],t),z0=dz+.26+.35*rnd(47*e.i+g)+.11*sin(1.51*s+.22*b);
  q[2]=mx(z0,mix(q[2],z0+.62+.47*cos(.25*b+e.i)+abs(r)*.32,flatten));
  return q
 }
 return {c,n,height,side,point,turn,d,soft,flatten}
}
function setUp(e,i){
 e.i=i;e.west=e.face===3;
 e.N=e.west?[-1,0,0]:[0,-1,0];e.A=e.west?[0,1,0]:[-1,0,0];
 const mid=(e.col0+(e.cols-1)*.5)*pitch;
 e.shift=sub(e.west?[cx-H,cy+mid,e.p[2]]:[cx-mid,cy-H,e.p[2]],e.p);
 // First contact at the local support height, including the hotel.
 const height=t=>{const p=centre(e,t);return p[2]-deck(p[0],p[1],t)-1.28};
 let f=e.t;
 while(f<17&&height(f)>.0)f+=.04;
 e.hit=R.contact(height,f-.04,f);
 e.torn=Array.from({length:e.cols},(_,j)=>{
  const seed=i*137+j;
  const ragged=e.i===0?.16:.24+1.38*rnd(71*i+Math.floor(j/3),13);
  return [(.09+.62*rnd(seed,1))*(i===0?.32:1),e.bays-ragged*(.65+.35*rnd(seed,5))]
 })
}
panels.forEach(setUp);
function sheet(e,t,batch){
 const {point:p,n,side,d,soft,flatten}=pose(e,t);
 const rib=batch.member,one=e.i===0,shade=one?.72:1.-flatten*.27;
 const peeled=smooth(.08,1.47,d);
 const end=j=>e.bays-(e.bays-e.torn[j][1])*peeled;
 for(let j=0;j<e.cols;j++){
  const first=e.torn[j][0]*peeled,last=end(j);
  for(let k=0;k<last;k++){
   const seed=137*e.i+13*j+k,r=rnd(seed,1);
   const a=mx(first,k),b=mn(k+1,last);
   if(b<=a)continue;
   const p0=p(j,a),p1=p(j,b);
   const raw=unit(cross(sub(p0,p1),side));
   const normal=raw[0]*n[0]+raw[1]*n[1]+raw[2]*n[2]<0?scale(raw,-1):raw;
   rib(p0,p1,.373,.39,r<.4?red:steel,normal,-.205,shade*(.83+.28*r));
   if(r>(one?.68:.16+.37*soft))rib(p0,p1,.471,.074,r>.72?alloy:silver,normal,.006,shade);
   else if(!one&&r<.23)rib(p0,p(j,mix(a,b,.53),.28*soft),.24,.054,alloy,normal,.03,shade);
   // Spandrels stop at real group breaks. Short back returns catch the light
   // independently of the broad covers on the front.
   if(j+1<e.cols && k>0 && k<end(j+1)){
    const q=p(j+1,k),odd=(j+1)%3===0 && soft>.78 && k>=e.bays-1;
    if(!odd){
     rib(p0,q,.95,.117,one?interior:red,normal,-.28,shade);
     rib(p0,q,.155,.125,r>.63?alloy:steel,normal,-.11,shade);
     if(k%2===0)rib(p0,q,.13,.156,interior,normal,-.41,shade)
    }
   }
   if((j%3===1 || j===e.cols-1)&&k>0&&r>.23&&!one){
    const v=mn(2.61,.42+2.5*r)*soft,z=.21*soft*(rnd(seed,5)-.45);
    const q=p(j+.28*soft,k+z,-.28-v);
    rib(p(j,k,-.23),q,.175,.137,steel,side,0,shade);
    if(r>.51)rib(p(j,mn(k+.22,last),-.31),q,.067,.07,red,side,0,shade);
    if(r>.69&&j>=3)rib(q,p(j-2,k+z,-.33-v),.09,.128,buckled,normal,0,shade)
   }
  }
  for(const l of [first,last]){
   const tip=l===first?-1:1;
   const seed=e.i*47+j;
   for(let h=0;h<2;h++){
    const w=rnd(seed,19+h),s=(h-.5)*.31;
    rib(p(j+s,l,-.17),p(j+s+(w-.61)*soft,l+tip*(.047+.31*w)*soft,(w-.65)*.65),.081,.097,w<.38?alloy:red,n,0,shade)
   }
  }
 }
}
const shed=[];
function scatter(e){
 const n=19+e.cols*3;
 for(let k=0;k<n;k++){
  const id=e.i*137+k;
  const f=e.t+.33+4.61*rnd(id,0),j=Math.floor(e.cols*rnd(id,1)),b=k%3===1?.18:e.bays-1-rnd(id,2)*.5;
  const p0=pose(e,f).point(j,b),p1=pose(e,f-.03).point(j,b);
  const v=offset(scale(sub(p0,p1),1/.03),(rnd(id,4)-.5)*9.7,(rnd(id,8)-.5)*9.8,3.4-rnd(id,9)*4.8);
  const r=1.81+6.17*rnd(id,11);
  const gap=z=>{const q=free(p0,v,z,r);return q[2]-deck(q[0],q[1],f+z)-.4};
  const u=R.contact(gap,.0,24.);
  const s=rnd(id,7);
  shed.push({f,p:p0,v,r,u,id,size:.25+3.61*s*s,w:.08+.31*s,axis:unit([.23-rnd(id,16),.12-rnd(id,17),.49-rnd(id,18)]),color:[red,alloy,silver,slate][k%4]})
 }
}
function chips(t,b){
 for(const e of shed){
  if(t<e.f)continue;
  const d=mn(e.u,t-e.f),p=free(e.p,e.v,d,e.r),spin=(.34+rnd(e.id,20)*3.31)*d;
  const a=rotate(up,e.axis,spin),x=rotate([1,0,0],e.axis,spin),q=add(p,a,e.size*.5),r=add(p,a,-e.size*.5);
  for(const v of [q,r])v[2]=mx(deck(v[0],v[1],t)+.35,v[2]);
  b.member(q,r,e.w,mn(.19,e.w*.58),e.color,x,0,.85+.47*rnd(e.id,12))
 }
}
function make(ctx){
 const b=R.frameBatch(ctx,4080,'South • west rakes and southern prongs');let previous=-2;
 return (time,o)=>{
  const t=time-C2;
  const at=active(o)&&t>3.66?(t<31?t:t<=1771?31:mn(1782,t)):-1;
  if(at===previous)return;
  b.start();
  if(at>=0){
   if(!shed.length)panels.forEach(scatter);
   for(const e of panels)if(t>=e.t)sheet(e,t,b);
   chips(t,b)
  }
  b.finish();previous=at
 }
}

// Sample the deforming cut edges at emission time. Only this history is
// retained. Every subsequent position is an explicit function of the clock.
const streams=[];
function prepare(){
 if(streams.length)return;
 for(const e of panels){
  const minor=e.i===0||e.i===7,heavy=e.i===2||e.i===4||e.i===6;
  const count=minor?1:heavy?3:2;
  for(let l=0;l<=Math.floor((e.hit-e.t)/step);l++){
   const s=e.t+l*step,frm=pose(e,s);
   const crossWind=sin(e.i*7.22+l*.184);
   for(let j=0;j<count;j++){
    const seed=893*e.i+163*j+l;
    const t=(j+.31+.32*rnd(seed,7))/count;
    const k=.24+.45*rnd(773*e.i+j,41)+.074*crossWind;
    const rib=(e.cols-1)*t;
    const p=frm.point(rib,k*e.bays,-.38);
    const v=scale(sub(p,pose(e,s+.025).point(rib,k*e.bays,-.38)),-40);
    const width=minor?(e.i===7?.91:1.49):heavy?1.57:1.33;
    const splay=(j-.5*(count-1))*.88;
    const speed=Math.hypot(...v);
    const r0=width*(1.39+.024*speed+.67*rnd(seed,4));
    const d=smooth(.1,.93,s-e.t)*(.77+.68*rnd(seed,3))*(.79+.49*e.weight);
    const a=.5*sin(e.i*17.3+s*3.57+j*2.8)+.41*sin(s*6.3+j*4.66);
    const grow=(1.47+.43*rnd(seed,8)+.27*a)*(minor?.75:1.18);
    const hue=e.west?.36+.22*rnd(seed,5):.046+.22*rnd(seed,2);
    streams.push({e,s,j,p,v,r0,d,grow,seed,hue,minor,wind:1.8*splay+1.77*a,
      drag:.208+.105*rnd(seed,11),phase:j*1.2+e.i*7.62+.141*l})
   }
  }
 }
 streams.sort((a,b)=>a.s-b.s)
}
function advect(q,age){
 // Drag damps the downward velocity. Each roll elongates, spreads and
 // lifts in the return flow. Dispersal starts at the tip, never at a seek.
 const hold=q.drag*(-Math.expm1(-age/q.drag)),spread=-2.9*Math.expm1(-age/2.9);
 const a=q.phase+age*(.97-.31*smooth(0,6.,age));
 const u=1.39*spread*sin(a),v=1.1*spread*cos(a);
 const w=(q.e.west?1.:.45)*spread;
 return [q.p[0]+q.v[0]*hold+(age-hold)*1.65-w*1.16+q.wind*spread*.62+u,
  q.p[1]+q.v[1]*hold-(age-hold)*2.47+q.wind*w*.84+v,
  mx(.51,q.p[2]+q.v[2]*hold-3.61*spread+1.48*age+1.03*u-1.56*v)]
}
// Two offset curtains are visible behind the high falling section. Leave
// the western slot open below the release and let each lobe roll over it.
function folds(t,o,{ell}){
 if(t<4.21||t>31||o.wakeFocus||!o.clouds||!o.illustrated||o.peel===false||!R.show(o))return;
 const a=smooth(4.21,6.44,t)*fade(16,30.5,t)*(o.thinBank?.009:1);
 const d=clamp(t-4.4,0,10.),fall=d*d;
 const u=smooth(5.61,10.7,t);
 // This is the return behind the east crest. It is low and behind the tips
 // from Wall Street, backlit against the shoulder in the helicopter view.
 for(let i=0;i<7;i++){
  const q=i/6.,late=smooth(9,14,t),recede=smooth(5.32,8.59,t);
  const x=88+8.19*d+q*(14+4.1*d)-.22*fall+q*6*sin(.62*d+i*.65);
  const y=-84.-24*q+7*cos(.88*d+i*1.89)+8*late-22*recede;
  const z=308.-d*5.8-.99*fall-44*q*(.53+.47*u)-late*54.-recede*(11+27*(1.-q))+sin(i*2.05+d)*5.7;
  const s=14.+3.41*d+4.5*late;
  const r=(1.08-.39*q)*s*(1.-.39*recede);
  const m=.96+.69*rnd(i,16);
  const strength=a*m*smooth(4.2+q*.66,6.16+q*.84,t);
  ell([x,y,z],1.14*r,r,1.37*r,strength*1.65,.17+.23*(1.-q));
  for(let l=0;l<11;l++){
   const j=237*i+l,theta=l*.589+i*.63;
   const phi=theta+.45*t+.64*sin(i*.92);
   const k=r*(.29+.41*rnd(j,1));
   const p=[x+r*.9*cos(theta),y+r*.83*sin(theta),z+r*(.61*sin(phi)+.84*rnd(j,3)-.51)];
   ell(p,k*1.26,k,k*1.37,strength*(.84+.46*rnd(j,8)),.05+.24*rnd(j,3));
   if(l%2===0){
    const v=offset(p,k*.87*cos(phi),-.65*k,k*.87*sin(phi));
    ell(v,k*.68,k*.66,k*.78,strength*.94,.13)
   }
  }
 }
 // Left-hand dust curling into longer wakes. The outer contour follows
 // past positions rather than a horizontal expansion around the tower.
 for(let i=0;i<6;i++){
  const e=panels[i],at=t-e.t;
  if(at<.65)continue;
  for(let k=1;k<=12;k++){
   const u=k/12,s=mx(e.t,mn(t-.26,e.hit)-u*mn(at*.89,4.1));
   const g=centre(e,s),f=clamp(t-s,0,7.);
   const r=(2.72+f*3.1+4.36*u)*(.82+.44*rnd(i*57+k,2));
   const x=g[0]+1.-.32*f-2.4*u+2.87*sin(3.59*u+1.38*i-.79*t);
   const y=g[1]+.27*r*cos(i+u*7.3+.42*t)-f*1.09;
   const z=g[2]-1.07*f+.43*r*cos(i+u*9.75+t*.6);
   const w=a*smooth(.67,2.19,at)*(i===0?.61:1.18)*fade(e.hit+1.6,e.hit+8.21,t);
   ell([x,y,z],r*.95,1.36*r,1.26*r,w*.98,.38+.17*rnd(i*7+k,5));
   ell([x-.46*r,y-.62*r,z+.57*r],r*.64,.79*r,.89*r,w*.81,.44)
  }
 }
}
function air(t,o,{ell}){
 folds(t,o,{ell});
 if(t<3.71||t>48.4||!o.trails||!o.illustrated||o.peel===false||!R.show(o))return;
 prepare();
 const thin=o.thinBank?.112:1;
 for(const q of streams){
  const u=t-q.s;if(u<0)break;
  if(u>34||q.d<.02)continue;
  const late=smooth(8.94,12.61,q.s),haze=smooth(1.61,8.2,u);
  const fill=(1.51+.51*late)*smooth(.01,.158,u)*fade(13,34,u);
  const dr=q.grow*(mn(u,3.04)-4.18*Math.expm1(-mx(0,u-3.04)/4.18))+.58*Math.sqrt(u);
  const r=q.r0+dr,mixIn=Math.pow(q.r0/r,1.14+haze*.61);
  const a=q.d*fill*mixIn*thin*(q.e.i===0?2.15:q.minor?1.18:1.31);
  if(a<.0034)continue;
  const p=advect(q,u),w=q.phase+u*1.264,soot=q.e.west?.066:.014;
  const h=q.hue*(q.e.i===0?.59:.99)*(1.-haze*.33);
  ell(p,r*.97,r*1.03,r*(1.24-.21*haze),a,h,0,soot);
  // Leading curls and the secondary scales keep their own centres. The
  // darker return is always behind the paler crest in the site grid.
  if(a>.019&&u<9.7){
   const arm=offset(p,r*.79*sin(w),r*.84*cos(w),.48*r*sin(w-.36));
   const rad=r*(.52+.21*rnd(q.seed,40));
   ell(arm,rad*1.11,rad,rad*1.22,a*.84*fade(6.2,9.7,u),h*.59);
   if(u<3.8&&!q.minor){
    const curl=offset(p,r*.74*cos(2.4*w),-r*.83*sin(w*2.4),.49*r*cos(.71*w));
    ell(curl,r*.51,r*.43,r*.62,a*.69*fade(2.72,3.8,u),h*.71,0,soot*.48)
   }
  }
 }
 // Contact near a roof or street produces a short, spreading return.
 for(const e of panels){
  const age=t-e.hit;
  if(age<=0||age>22.)continue;
  const run=mn(3.5,age),strength=thin*smooth(0,.184,age)*fade(3.4,21,age);
  const p=centre(e,e.hit),r=2.7+2.5*run+age*.41;
  for(let k=0;k<7;k++){
   const a=(k+.21*e.i)*6.2831853/7;
   const m=offset(p,1.4*r*cos(a)+age*.95,1.32*r*sin(a)-1.12*age,.46*r+.27*r*cos(a*3.));
   ell(m,r*1.13,r*1.04,r*.86,strength*(.91+.86*rnd(k+e.i*14)),.19)
  }
 }
}
U.westFork={panels,active,centre,pose,air,advect,prepare,streams,make};
})(SiteStudy);
