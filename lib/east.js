/* The last minutes on WTC 2, then the change in the first seconds of motion.
   Coordinates in the six envelopes come from the supplied close view. Other shapes
   here are inferences from outlines, shading and occlusion in several views.
   No gas composition, cause, pressure or energy is assumed. */
((U)=>{
'use strict';
const {C2,S,wall,clamp,mn,mx,mix,exp,sin,cos,smooth,pulse,hermite,curve,matchMap}=U;
const roots=[
 // face, metres along face, lower edge, outside, width, strength
 [1,22.5,298.4,2.8,6.45,.85],[1,13.7,299.1,1.4,5.7,1.35],
 [1,7.5,300.3,2.8,4.1,.92],[1,2.6,300.5,1.9,3.7,.92],
 [1,-2.2,299.7,.9,3.3,.98],[1,-7.1,299.3,1.5,4.1,1.06],
 [1,-11.8,298.,2.05,4.95,1.02],[1,-16.8,298.2,1.41,3.25,.74],
 [1,-22.1,299.6,2.54,4.26,1.43],[1,-27.7,300.,.9,3.32,.93],
 [2,23.,295.,4.7,10.55,1.13],[2,11.2,295.7,4.3,10.,1.03],
 [2,-1.,298.,3.32,11.,1.15],[2,-13.,297.,2.8,9.5,1.06],
 [2,-23.,302.,2.55,7.4,.93],
 [0,19.34,308.4,2.3,6.3,.49],[0,7.,299.4,2.9,9.2,.74],
 [0,-4.6,301.3,2.2,10.7,.78],[0,-16.3,304.3,2.8,10.36,.64],
 [0,-25.4,308.3,1.8,7.78,.67],[3,-20,298.,5.,11.,.93],[3,11.,303.,5.,13.,.74]
];
function standing(t,o,kit){
 if(t< -402||t>46||!o.smoke)return;
 const {off,ell,folds,rr}=kit;
 // The foot of each stream goes up with the last visible release. Keep the
 // older material suspended after the tower has left it. Never rotate it with the roof.
 const vis=smooth(-402,-143,t),lower=smooth(-68,-29,t);
 for(let j=0;j<roots.length;j++){
  let [f,u,z,h,r,d]=roots[j],east=f===1,north=f===0,south=f===2;
  let seed=1945+91*j,phase=rr(seed,1)*6.283;
  let side=north?.84:east?.74:1.05;
  let tracer=7.3+.81*rr(seed,4),every=east? .54: .77;

  let i1=Math.floor((t+phase)/every),i0=Math.max(i1-41,Math.ceil((t+phase-22)/every));

  for(let i=i1;i>=i0;i--){
   let when=i*every-phase,a=t-when;
   if(a<0||when>2.73||a>22)continue;
   let k=seed+i*721,rot=when*.63+phase,m=rr(k,3),rise=tracer*a;
   let bloom=1.-exp(-a*.48),lift=1.-exp(-a*1.36);
   let height=rise+.68*sin(rot+1.3)+.91*(m-.5);
 
   let w=(r*mix(.89,1.25,lift)+mx(0.,rise-4.)*(east?.079:.093))*(.76+.4*rr(k,5));
   let spread=h+1.6*bloom+(east?.029:.018)*rise;
   let yaw=.67*sin(rot*.82)+.31*cos(rot*1.35);
   let sweep=yaw*(.63+mn(3.06,rise*.063)),v=u+sweep;
   if(east)v+=smooth(6.,92.,rise)*(1.+3.*sin(.17*when+phase));
   let p=wall(2,f,v,z+height,spread);
   let bend=smooth(27.,144.,rise);
   p[0]+=1.55*bloom*sin(rot*.37+j*.18)+5.21*bend;
   p[1]+=1.76*bloom*cos(when*.54+j*.28)-11.8*bend;
   let amp=vis*d*(.68+.39*m)*smooth(0.,east?.41:.73,a)*(1.-smooth(14.,21.7,a))*(1.-smooth(east?.14:.78,2.73,when));
   if(amp<=.002)continue;
   let grey=east?.65+.12*rr(seed,6):north?.77:.64;
   let black=east?.205+.07*rr(seed,9):north?.207:.34;
   // Local close-view releases displace the foot of the older curtain.
   let quiet=pulse(t,.44,1.69,4.46,8.15)*(1.-smooth(307.,341.,p[2]));
   let rim=north?smooth(55.,88.,p[0]):east?smooth(-100.,-80.,p[1]):0.;
   let power=amp*(east?3.1:2.66)*(1.-.956*quiet*rim);
   let width=side*w;
   let tall=(east?1.76:1.59)*w;
   ell(p,east?width:w,north?w*.77:w,tall,power,grey,0,black);
   // Uneven, vertically folded sides. Details follow emissions, so the
   // volume is stable on pause, reverse and different playback rates.
   if(a<9.3&&m>.26){
    let th=phase+i*2.19+.38*a;
    let q=off(p,cos(th)*w*.56,sin(th)*w*.58,(rr(k,5)-.5)*w);
    let scale=w*(.4+.25*rr(k,8));
    ell(q,scale,scale,scale*1.36,power*(1.-smooth(6.,9.3,a)),grey,0,black)
   }
  }
  if(east&&t<2.21){
   // Near opening, the edge is much sharper and lower than the coarse plume.
   for(let b=0;b<3;b++){
    let s=1.16+.92*rr(seed,14+b);
    let x=u+1.91*(b-1)+.33*sin(t*1.8+j);
    let a=smooth(-82.,-37.,t)*(1.-smooth(.5,2.21,t));
    let z0=z+.92+1.45*sin(phase+.5*t)+.61*sin(2.8*t+b);
    let p=wall(2,f,x,z0,.82+.4*b);
    ell(p,s,s,s*1.82,1.93*a,.64,0,.34)
   }
  }
 }
 // A dark curtain in front of the shadowed south wall, widest near its
 // western end. The upper corner is still intermittently visible through it.
 for(let j=0;j<14;j++){
  let s=j/13,phase=2.76*j;
  let birth=t-(s*18.+.95);
  let amp=vis*pulse(birth,-439,-64,1.,5.8);
  let z=302.+140*s+3.8*sin(.53*t+phase);
  let p=wall(2,2,9.+3.3*sin(birth*.58),z,6.2+19.5*s+2.26*cos(birth*.416));
  let r=14.5+10.2*s+1.24*sin(.58*t+phase);
  ell(p,1.65*r,r,r*1.4,amp*3.47,.62,0,.38);
  let a=off(p,-5.2,-.51*r,1.61*sin(t+phase));
  ell(a,r*1.14,r*.67,r*.77,amp*1.4,.62,0,.38);
 }
 // The diffuse gap between the upper portions of the two buildings.
 for(let j=0;j<15;j++){
  let h=j/14,u=1.+cos(.103*t+.72*j);
  let p=[19+45*h+2.71*u,-23-78*h+2.4*sin(.24*t+j),382.+25.*h+10.*cos(.135*t+j*1.433)];
  let r=17.3+u*4.2;
  ell(p,r,r*1.19,32.8,(.21+u*.14)*vis*(1.-smooth(18.,44.,t)),.89,0,.097);
 }
 // Low veil where the bright wall and the north-side return overlap.
 // The distant De Jong and Main & Ballou records constrain the width.
 for(let j=0;j<7;j++){
  let h=j/6,z=310+h*112;
  let power=vis*(1.-smooth(2.41+2.18*h,8.6+13*h,t));
  let p=wall(2,'N',-4+1.84*sin(.69*t+3.*j),z,6.+5.*h+1.5*cos(t*.33));
  ell(p,31.+7*h,11.+12*h,21.+7*h,power*1.43,.71,0,.25);
  if(j<5){
   let x=wall(2,'S',-10+3.6*sin(1.22*j+.57*t),307.+h*114.,6.4+8.*h);
   ell(x,24.-4*h,11.+4*h,27.,power*2.17,.63,0,.36);
  }
 }
 // Shadowed side grows down and out from the failure zone. Keep this
 // transitional part dark, unlike the illuminated east-facing curls.
 if(t<17)for(let j=0;j<10;j++){
  let i=107+j,at=.3+1.13*rr(i,71),a=mx(0,t-at),v=1.-exp(-a*.65);
  let b=mx(0.,t-3.3);
  let q=wall(2,'S',(j-4.5)*6.12,296.8+2.85*sin(j*2.)+2.57*v-4.2*b-.24*b*b,1.6+v*(3.+3.*rr(i,1)));
  let r=8.05+v*4.11+b*2.83,amp=vis*(1.-smooth(5,16,t))*(.57+.61*v);
  ell(q,r*1.28,r,r*1.74,2.82*amp,.66,.0,.324);
  let x=off(q,0,5.4,8.4+6.*v);
  ell(x,r*1.36,r*.8,r*1.96,1.75*amp,.69,.0,.297)
 }
 // The sharp vertical boundary in the close view remains distinct from
 // the dark, distant smoke drifting high behind it.
 if(t>-46&&t<12){
  for(let j=0;j<9;j++){
   let t0=t-j*.83;
   let amp=pulse(t0,-46,-22,1.78,6.)*(1.-.97*smooth(.68,1.93,t));
   let q=wall(2,1,-26.7+sin(t0*.86)*.81,307.5+j*7.46,5.2+sin(t0*.41)*1.5);
   let r=5.03+j*.47;
   ell(q,r,r*.84,r*1.93,2.21*amp,.72,0,.27);
   let b=off(q,-3.9,3.76,4.71);
   ell(b,r*1.2,r*1.46,r*1.71,1.89*amp,.62,0,.37)
  }
  for(let j=0;j<4;j++){
   let s=sin(t*.6+j*2.),b=pulse(t,-46,-19,1.03,4.8)*(1.-.89*smooth(.74,2.05,t));
   let pt=wall(2,'E',-25.6+1.05*s,302.7+5.1*j+.71*s,1.2+.91*sin(t*.48+1.2*j));
   ell(pt,4.+.43*j,3.36+.31*j,6.57,b*2.54,.63,0,.367)
  }
 }
 if(t>-28.&&t<4.7&&o.fires){
  let q=pulse(t,-28.,-19.,.68,1.6);
  let intensity=(.58+.28*sin(7.1*t+2.03)+.18*cos(3.4*t));
  let v=wall(2,1,-25.6,302.76+.31*sin(t*7.8),3.7);
  ell(v,1.3,1.65,2.2,q*mx(.18,intensity)*2.2,.19,.74,.07);
  if(t>.43&&t<1.53)ell(wall(2,1,2.74,298.92,2.76),.92,1.08,1.81,.95*pulse(t,.43,.95,1.1,1.53),.32,.67,.01)
 }
}
// Local axes across and down the steep SE sight line. A constant world
// basis keeps tops, flanks and undersides in the same place in every view.
function eastLocal(p,a,b,c){
 return [p[0]+.744275*a-.447382*b+.495887*c,
         p[1]+.662183*a+.397594*b-.635164*c,
         p[2]-.087*a-.801104*b-.592168*c]
}
function jetField(t,o,kit){
 if(t<.52||t>8.06||!o.puffs)return;
 const {off,ell,mix3,rr}=kit;
 const split=smooth(2.12,3.29,t),merge=smooth(2.83,4.46,t);
 for(let j=0;j<6;j++){
  let keys=matchMap['G0'+(j+1)]?.keys;
  if(!keys)continue;
  let first=keys[0][0],last=keys.at(-1)[0],a=t-first,d=mx(0,t-last);
  if(a<-.12||d>3.68)continue;
  let start=keys[0].slice(1,4),v=hermite(t,keys);
  let amp=pulse(t,first-.055,first+.095,last-.13,last+2.61)*(1.-smooth(3.22,5.34,t));
  if(amp<.003)continue;
  let q=1.-exp(-d*.53);
  let p=off(v,q*(12.6+.4*j),q*(-3.1+j*1.68),q*(5.6-j*.55)-d*d*1.63);
  let r=v[3]+d*(1.82+.87*rr(j,10));
  let startL=smooth(-.03,.41,a),narrow=j===0;
  const w=[.781,1.086,1.071,1.18,.88,1.08][j]*r;
  const h=[.97,1.12,1.25,.955,1.12,1.1][j]*r;
  const dark=[.037,.087,.109,.135,.279,.205][j];
  // Older dark column above the pale moving lip. The far side remains
  // visible while light material billows under it.
  const lift=[.92,2.74,3.65,3.24,2.33,3.8][j]*startL;
  let end=mix3(start,p,.22+.61*merge);
  let root=off(end,.69*r-.94*mx(0.,p[0]-end[0])*.23,.22*r,lift*.84);
  let wake=amp*(1.-smooth(2.64,4.27,a));
  let camScale=narrow?.64:1.09;
  for(let i=0;i<9;i++){
   let u=(i+.5)/9;
   let m=mix3(p,root,u);
   let ph=sin(.51*t+j*2.49+i*.43);
   let dx=-.18*u*w+.17*ph*w;
   let depth=-.64*r*camScale;
   let c=eastLocal(m,dx,-.16*u*h,depth);
   let sz=(.82-.26*u+.09*ph)*camScale*r;
   let g=wake*(.83-.53*u)*(narrow?2.28:1.92);
   ell(c,sz,sz*1.27,sz*1.59,g,dark+.201+.18*u,0,.145);
   if(!narrow&&i%2===0){
    let f=eastLocal(c,-.28*r+.39*sin(t+i),-.86*r,.49*r);
    ell(f,sz*.83,sz*.93,sz*1.61,1.36*g,dark+.16,0,.177)
   }
  }
  // A diffuse veil precedes the wider release. Reserve the resolved,
  // knotted edge for the curl left of the strip.
  let show=smooth(1.93+.1*j,2.86+.06*j,t);
  let thick=narrow?8.25:j===2?2.04+2.63*show:j===1?2.12+2.28*show:2.35+2.7*show;
  let gain=thick*amp;
  let main=eastLocal(p,.023*r,.09*r,-.19*r);
  ell(main,.93*w,.96*w,.89*h,gain*.77,dark+.079,0,.094);
  // The upper end is narrow at first, the lower edge breaks into
  // recesses. Across the top the sunlit ends run in different directions.
  const slope=[.33,-.31,.25,-.51,.29,-.23][j];
  const amount=[.022,.057,.069,.059,.13,.11][j];
  for(let i=0;i<7;i++){
   let b=i/6,u=2.*b-1.,ridge=-.30+.22*sin(i*.76+j+.74*t);
   let k=4772+j*413+i*23;
   let x=w*u*(narrow?.68:.75);
   let y=h*(ridge+.44*u*slope+.136*sin(.76*t+k));
   let z=r*(narrow?.28:.15)-.27*r*u*u;
   let rad=(.43+.145*rr(k,12))*(1.-.33*u*u);
   let body=narrow?.8:1.12;
   let a0=eastLocal(p,x,y,z);
   let g=(1.-.37*u*u)*gain;
   let shade=amount+.13*smooth(.43,1.,u)+.054*rr(k,3);
   ell(a0,w*rad*1.02,h*rad*.96,h*rad*body,g*.66,shade,0,.028);
   // Broad curtain curling over the top. The pale curl stays clear of it.
   if(!narrow){
    let m=eastLocal(p,x-.21*w,y-h*(.44+.31*rr(k,18)),z-.216*r);
    ell(m,rad*w,rad*w*1.21,rad*h*1.66,g*.62,shade+.19,0,.078);
    let q=eastLocal(m,.43*w,-.5*h,.11*r);
    ell(q,rad*w,rad*w,rad*h*1.61,g*.43,shade+.39,0,.129);
   }
   for(let b=0;b<4;b++){
    let u2=b/3.,phi=1.62*b+.69*t+.43*i+3.11*j;
    let v0=(.75+.56*rr(k,b+14));
    let dr=(.2+.15*rr(k,b+24))*r*(narrow?1.:1.21);
    let d=.54+.22*cos(phi);
    let tip=eastLocal(p,x+.144*w*sin(phi),y+u2*.75*h+.14*h*sin(phi+.58),z+d*rad*r*v0);
    let l=g*(narrow?.41+.19*rr(k,b+1):.156+.18*show+.046*rr(k,b+1));
    let sh=shade*.69+.127*u2;
    ell(tip,dr*1.15,dr,dr*1.05,l,sh,0,.033+.043*u2);
    if(narrow){
     let v=eastLocal(tip,.11*w*cos(phi),.126*h*sin(phi),.67*dr);
     ell(v,dr*.67,dr*.62,.71*dr,.59*l,.047+.21*u2,0,.057)
    }
   }
  }
  // Shading below each curl. This is a sloped tail under the leading
  // roll, not a translation of the whole front down the building.
  for(let i=0;i<7;i++){
   let k=1354+213*j+i,u=i/6;
   let x=w*(-.51+.41*u+.12*sin(t*.91+k)),y=h*(.08+.92*u);
   let z=r*(.32-.51*u)-(narrow?.03:.54)*r+.17*r*cos(i+t);
   let s=(.46+.21*rr(k,4))*(1.-.36*u);
   let b=eastLocal(p,x,y,z);
   let g=(1.-.61*u)*amp*(narrow?3.77:1.27+show*.71);
   let shade=(narrow?.46:.156)+u*.14;
   ell(b,w*s,w*s,h*s*1.27,g,shade,0,(narrow?.317:.22)+.05*u);
   if(narrow||j===1){
    let f=eastLocal(b,.44*w,.09*h,-.37*r);
    ell(f,w*s,w*s,.92*h*s,g*.72,.24+.15*u,0,.132)
   }
  }
  // A hanging torn end on the visible right of the compact curl.
  if(narrow){
   let f=pulse(t,1.38,1.91,3.5,4.19),dx=.32+.11*sin(t*1.52);
   for(let b=0;b<5;b++){
    let u=b/4,pt=eastLocal(p,w*(dx+.11*sin(t*.77+b*.83)),h*(.04+.83*u),.52*r);
    ell(pt,.21*r,.23*r,.28*r,f*(2.1-.49*u),.052+.056*u,0,.038)
   }
  }
 }
}
// Continuous banks where the early releases meet. Top and bottom are
// independent of the descending roof. Edges are deliberately asymmetric.
function bank(t,o,kit){
 if(!o.clouds||t<1.39||t>=24)return;
 const {ell,off,folds,rr,mix3}=kit;
 const rows=[
 // onset, start x/y above tower axis, approach in X and Y, height, ascent, breadth, shade
 [1.62,27,28,6,9,304,6,5.6,.65],
 [2.11,22,31,7,23,299,8,10.5,.46],
 [2.36,31,12,24,5,300,10,9.5,.37],
 [2.43,15,31,9,29,301,15,9.4,.47],
 [2.63,31,25,20,14,303,19,10.4,.46],
 [2.91,25,30,15,29,307,12,10.4,.29],
 [3.02,33,2,19,-3,301,19,10.5,.34],
 [3.08,33,18,26,13,300,9,9.1,.08],
 [3.09,7,31,15,31,299,10.8,11.,.4],
 [3.33,-6,31,3,22,302,10.3,9.3,.7],
 [3.64,34,-11,27,-3,300,19,12.6,.3],
 [3.78,28,22,24,19,306,7.8,13.7,.25],
 [3.91,31,9,32,14,295,14,16.1,.15],
 [4.21,31,-19,30,-6,297,23,14.8,.44],
 [4.32,7,31,12,26,300,17,12.6,.31],
 [4.79,22,27,29,31,296,18,14.9,.24]
 ];
 for(let j=0;j<rows.length;j++){
  let [start,x,y,vx,vy,z,rise,r,dark]=rows[j],a=t-start;
  if(a<=0)continue;
  let seed=2341+47*j,f=1.-exp(-a/2.77),v=1.-exp(-a/1.63),k=mx(0,a-1.93);
  let open=1.-smooth(8.08,10.32,t);
  let isCorner=j===0||j===1||j===3||j===4||j===5||j===8||j===9||j===11||j===14||j===15;
  let replace=(isCorner?1.-open:j===2||j===7||j===12?1.-open*.97:1.-open*.73)*(1.-smooth(5.04,7.35,t));
  let power=replace*pulse(a,0,.86,5.8,15.73)*(1.-.84*smooth(4.19,7.35,t)),size=r*(.11+1.04*v)+k*(1.11+.52*rr(seed,1));
  if(power<.002)continue;
  let p=[66.77+x+vx*f+.9*k,-103.88+y+vy*f-1.11*k,z+rise*v-.29*k*k];
  let soot=.083+.057*rr(seed,18);
  let head=off(p,1.44*f*sin(j+a*.69),2.1*v*cos(j+a*.37),3.21*f*sin(.63*a+j*.73));
  folds(head,size,seed,a,12,4.74*power,dark,0,soot,1.05,1.13);
  let foot=[66.77+x+vx*f*.56,-103.88+y+vy*f*.63,z-12*v-k*5.2-.72*k*k];
  let count=6;
  for(let b=0;b<count;b++){
   let s=b/count,l=mix3(head,foot,s);
   let w=size*(.81+.45*s),rho=power*(1.91+.71*s);
   let swirl=sin(.853*a+3.*s+seed*.5)*v;
   let q=off(l,-s*3.4*swirl,s*v*2.*cos(a*.74+j+.4*s),0);
   ell(q,w,w*1.14,w*1.38,rho,mix(dark,.063,s),0,.067);
   if(b%2===1){
    let d=off(q,w*(.47+.27*swirl),w*(.48+.28*rr(seed,b)),0.);
    let k=w*(.48+.32*rr(seed,b+1));
    ell(d,k,k*1.06,k*1.52,power*2.34,mix(dark,.063,s),0,.047)
   }
  }
 }
}
U.eastBank=bank;
U.eastCurtain=standing;
U.eastRolls=jetField
})(SiteStudy);
