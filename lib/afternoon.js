/* Persistent site dust and smoke • local optical model.
   The dated views constrain the presence, side, broad direction and relative
   opacity of the plume. All amplitudes, plume depths and travel times below
   are rendering choices. No concentration, composition or exposure is inferred.
   Geometry is sampled in world space, including on reverse seeks. */
((U)=>{
'use strict';
const {C2,C1,E7,END,P,sevenStudy:study,clamp,exp,sin,cos,mn,mx,abs,mix,curve,smooth,pulse}=U;
// Low layer, rising plume, drift in the site axes, vertical expansion, dark fraction.
// The two initial surges and street fronts come from groundBank in paths.js.
// The last two rows extrapolate beyond the last timed collapse views.
const profile=[
 [C2+45,0,0,.62,-.81,.91,.17],
 [C2+250,.78,.40,.67,-.78,.98,.22],
 [C2+715,.55,.52,.72,-.77,1.08,.25],
 [36900,.32,.53,.73,-.79,1.01,.34],
 [C1+23,.27,.51,.76,-.75,.98,.35],
 [C1+165,1.27,1.02,.78,-.67,1.14,.23],
 [38340,1.18,1.14,.84,-.64,1.02,.28],
 [38940,.99,1.25,.87,-.61,1.09,.32],
 [39720,.63,1.09,.89,-.60,.99,.40],
 [41295,.45,1.06,.83,-.65,1.16,.49],
 [43740,.39,1.02,.74,-.81,1.24,.45],
 [45780,.40,1.01,.81,-.75,1.24,.51],
 [48600,.29,.97,.76,-.68,1.10,.50],
 [51000,.31,.81,.82,-.64,1.21,.49],
 [53760,.30,.86,.79,-.69,1.13,.50],
 [57120,.25,.80,.77,-.70,1.16,.41],
 [59880,.29,.74,.76,-.70,1.02,.39],
 [61440,.26,.66,.89,-.64,1.12,.36],
 [E7,.23,.71,.91,-.59,1.15,.38],
 [E7+180,.34,.76,.87,-.55,1.18,.38],
 [63600,.29,.74,.85,-.60,1.01,.35],
 [END,.23,.69,.88,-.63,1.09,.34]
];
// Continuous births at the site. A moving packet remembers its release and
// changes radius and transparency with age. No random frame regeneration.
function births(t,seed,period,life,rr,step){
 let n=Math.floor(t/period);
 for(let j=n;j>=n-Math.ceil(life/period)-1;j--){
  let k=seed+j*37,a=t-(j+.62*rr(k,3))*period;
  if(a>0&&a<life)step(a,k,t-a)
 }
}
// Dust passing the North Tower after WTC 2. The upper fire floors on
// the south face remain visible at 10:00:53, disappear shortly after,
// then reappear intermittently from 10:06:20. The east side starts to
// clear around 10:06:25 (NCSTAR 1-5A v1 pp. 235, 241–242).
// Height, width, optical depth and the paths between these views are
// estimates in the world volume. No extra window emissions or marks.
const shroud=[
 // seconds after WTC 2, upper level, low bank, upper cover
 [45,88,0,0],[77,194,.56,.34],[114,299,.93,.72],[140,377,1.02,1.04],
 [210,392,1.13,1.17],[386,390,.96,.89],[446,379,.85,.56],[495,355,.78,.34],
 [623,319,.59,.23],[715,262,.46,.145],[953,192,.19,.03],[1152,123,0,0]
];
function risingDust(t,q){
 const age=t-C2;
 if(age<=45||age>=1152)return;
 const {rr,ell}=q,[height,bank,veil]=curve(age,shroud);
 for(let lane=0;lane<4;lane++){
  const [cx,cy]=[[82,-7],[52,-76],[-12,-87],[161,-142]][lane];
  const drift=mx(0,age-446)*.17;
  const x=cx+drift+(lane===3?age*.16:0),y=cy-1.3*drift;
  const cap=height*(lane===3?.84:1);
  const broad=lane===3?1.62:1.;
  // Overlap the earlier street front. The lower part stays longer as
  // the top thins. Slowly rising lobes cross the changing upper edge.
  for(let i=0;i<7;i++){
   const id=8604+281*lane+i,phase=.014*age+rr(id,3)*6.28;
   const u=(i+.26)/6.56,spread=1.-.35*u;
   const z=32+(cap-32)*u+sin(phase)*12;
   const energy=mix(bank,veil,smooth(.23,.84,u));
   const driftY=13*cos(phase)+24*(rr(id,12)-.5);
   const p=[x+17*sin(phase)+27*(rr(id,5)-.5),y+driftY,z];
   const r=(74+26*rr(id,2))*spread*broad;
   const strength=energy*(1.46+.43*rr(id,4))*(1.-.21*u);
   const shade=.041+.053*rr(id,7);
   ell(p,r*1.06,r*1.14,r*1.3,strength,shade,0,.018);
   for(let j=0;j<4;j++){
    let k=6*id+j,angle=phase*.71+j*2.4;
    let size=r*(.43+rr(k,6)*.37),tilt=(.54+.23*rr(k,1))*r;
    let point=[p[0]+tilt*cos(angle),p[1]+tilt*sin(angle),z+r*.48*sin(angle+.017*age)];
    ell(point,size*1.18,size,size*1.19,strength*(.51+.43*rr(k,8)),shade,0,.024)
   }
  }
  births(age,77567+lane*117,13.02,177,rr,(a,k,born)=>{
   if(born<34)return;
   const z=34+a*(1.96+.67*rr(k,5)),fade=1.-smooth(cap-30,cap+12,z);
   const amp=fade*pulse(a,0,17,132,177)*mix(bank,veil,smooth(107,283,z));
   const size=broad*(27+.14*a);
   const p=[x+37*(rr(k,4)-.37)+.42*a,y+62*(rr(k,3)-.64)-.24*a,z];
   ell(p,size*1.41,size*1.14,size*1.45,amp*1.31,.053,0,.017)
  })
 }
}
function afterTower(t,o,q){
 if(t<C2+45||!o.siteSmoke||(!o.smoke&&!o.clouds))return;
 const {rr,ell,folds}=q;
 let [low,high,x,y,lift,dark]=curve(t,profile);
 let age=t-C1,w=smooth(34,166,age),rise=smooth(38,260,age);
 let east=x+.021*sin(t*.0052),south=y+.039*sin(t*.0031);
 // A descending cloud settles in and drains out of the street canyons.
 // The high northward shoulder is transient, even while the plume persists.
 if(o.clouds){
  risingDust(t,q);
  let mass=low*(.94+.04*cos(t/179)+.038*sin(t/61));
  for(let j=0;j<17;j++){
   let i=j+681,north=j<7,wide=60+rr(i,1)*85;
   let u=rr(i,4),v=rr(i,7),phase=t*.008+3*i;
   let bank=north?mix(0,1,w)*(1.-.75*smooth(1250,3290,age)):1;
   let level=16+14*rr(i,11)+5.1*sin(phase);
   let p=[(north?15:64)+(u-.5)*(north?350:451)+14*sin(phase),
     (north?146:mix(-184,-104,w))+(v-.5)*(north?221:299)+16*cos(phase*.73),
     level];
   let h=67+32*rr(i,6)+30*smooth(.36,1.04,mass);
   ell(p,wide*1.29,wide,h,bank*mass*(.31+.61*rr(i,14)),.085,0,.034)
  }
  // An early lofted remnant from each collapse travels beyond the local volume.
  for(let j=0;j<2;j++){
   let a=t-(j?C1:C2),life=pulse(a,50,176,422,986);
   if(!life)continue;
   for(let n=0;n<16;n++){
    let k=n+204*j+40,sp=a*(.78+.92*rr(k,5)),z=39+(50+.35*a)*rr(k,9);
    let p=[(j?0:P[0])+east*sp+273*(rr(k,1)-.53),(j?0:P[1])+south*sp+242*(rr(k,2)-.57),z];
    ell(p,121+sp*.132,127+sp*.14,79+sp*.062,life*.42,.12,0,.027)
   }
  }
 }
 if(!o.smoke)return;
 // Two separate source areas feed the overlapping stream. At the late
 // skyline camera, the upper axis leans to screen left past the roof.
 for(let j=0;j<2;j++){
  let start=j?C1:C2;
  if(t<start+35)continue;
  let ax=j?0:P[0],ay=j?0:P[1];
  let amp=high*(j?.92*rise:1-.43*w);
  births(t,41000+703*j,9.56,421,rr,(a,k,born)=>{
   let ramp=smooth(30,146,born-start)*pulse(a,0,11,291,421);
   if(ramp<=.001)return;
   let turn=rr(k,4)*6.28319,r=rr(k,6)*57;
   let d=a*(2.49+.38*rr(k,1))*(1.-.49*exp(-a*.027));
   let z=8+lift*(a*.62+(1-exp(-a*.017))*(107+108*rr(k,7)))+d*.11;
   let spread=22+.356*a+29*(1-exp(-a*.052));
   let u=(rr(k,13)-.5)*spread*1.44;
   let core=14*sin(a*.027+k)+19*cos(born*.011+2*j)+26*sin(born*.0047);
   let p=[ax+r*cos(turn)+east*d+south*u+core,ay+r*sin(turn)+south*d-east*u+17*sin(a*.041+k),z+9*sin(a*.11+k)];
   const hour=smooth(59400.,61900.,t)*(1.-smooth(62820.,64440.,t));
   p[0]-=hour*18.*smooth(66.,168.,d);
   p[2]+=hour*(57.*smooth(220.,312.,d)+17.*smooth(268.,439.,d));
   let radius=spread*(.78+.42*rr(k,2));
   let alpha=ramp*amp*(.72+.49*rr(k,5))/(1+a*.0033);
   let shade=clamp(dark*(.66+.41*rr(k,19)),.08,.65);
   ell(p,1.42*radius,1.23*radius,1.45*radius,alpha,shade,0,.054);
   folds([p[0]+.42*radius,p[1],p[2]+.49*radius],radius*.78,k,a*.33,a<98?5:2,alpha*.67,shade*.91,0,.047,1.12,1.25)
  });
  for(let i=0;i<7;i++){
   let k=341+j*7+i,ang=rr(k,1)*6.28,u=45*rr(k,3),r=19+rr(k,8)*24;
   let p=[ax+u*sin(ang)+7*cos(t*.024+i),ay+u*cos(ang)+5*sin(t*.014+i),13+5*cos(t*.05+i)];
   ell(p,r*1.46,r*1.12,r*1.49,amp*.61,dark*.63,0,.048)
  }
 }
}
// Additional, locally visible smoke lanes. Sources are kept broad where
// intervening roofs or smoke prevent a reliable origin from being assigned.
const vents=[
 // Clock, side, height, peak strength, dark fraction, width, location
 [40200,41295,41880,45000,'NE',12,1.04,.61,18,105,211],
 [43020,43800,44920,45980,'SW',86,.44,.49,7,-5,142],
 [44100,44850,45110,46290,'SW',111,.67,.52,10,-5,147],
 [43950,46740,52200,56600,'W',29,.76,.44,12,-13,162],
 [47700,49500,60000,62515,'S',37,.89,.49,18,35,139],
 [49590,51240,52200,55300,'E',45,.99,.56,11,76,150],
 [53700,56400,59400,61500,'E',52,.61,.53,13,84,162],
 [55170,56880,61020,62475,'W',47,.57,.46,9,-19,178],
 [59700,60540,62445,62487,'E',42,1.59,.66,19,90,157],
 [60120,60910,62445,62490,'SE',78,1.28,.74,22,70,136],
 [61180,61880,62445,62486,'N',24,.29,.38,12,46,202]
];
function lowerLane(t,q){
 let {ell,rr}=q;
 let amp=pulse(t,60900,62160,62490,62870);
 if(!amp)return;
 births(t,9084,10.97,226,rr,(a,k,born)=>{
  let p=[52+2.13*a+17*cos(k),135-a*1.64+53*sin(k+a*.026),44+.58*a+53*rr(k,1)];
  let r=44+.42*a;
  ell(p,r*1.47,r*1.39,r*1.17,.47*pulse(a,0,13,152,226)*amp,.386,0,.054)
 })
}
function coils7(t,o,q){
 if(t<40200||!o.seven||!o.sevenFires||t>E7+352)return;
 const {rr,ell,folds}=q;
 if(o.smoke){
  lowerLane(t,q);
  for(let [j,row] of vents.entries()){
   let [begin,inTime,outTime,end,side,h,density,dark,r,x,y]=row;
   if(t<begin||t>end+291)continue;
   let thin=side==='N',low=side==='NE',phase=t-E7;
   if(side==='W'){
    for(let m=0;m<10;m++){
     const time=t*.132+m,h=79.+11.21*m+2.7*sin(time);
     const x=-24.+.033*(h-106.)+4.1*cos(.41*time);
     const y=136.-.24*(h-106.)+3.6*sin(.55*time);
     const e=pulse(phase,-1105.,-320.,9.,20.)*(1.-smooth(162.,198.,h));
     if(e>.001)ell([x,y,h],13.9,18.7,21.1,e*1.64,.43,0,.086)
    }
   }
   births(t,3828+j*1776,thin?5.2:6.17,thin?53:288,rr,(a,k,born)=>{
    let weight=pulse(born,begin,inTime,outTime,end)*pulse(a,0,6,thin?26:177,thin?53:288)*(1.-smooth(3.,12.,born-E7));
    if(weight<.001)return;
    let local=(side==='E'||side==='SE')?1:0;
    let s=mx(0,a-25),flow=(.32*a+2.67*s)*(1+.12*sin(born*.022+k));
    let ry=r*(.71+.56*rr(k,2))+.39*a;
    let z=h+(thin?1.23*a:(1.04+.36*rr(k,8))*a+(43+41*rr(k,9))*(1-exp(-a*.033)));
    let p=[x+flow+.61*ry*(rr(k,7)-.5)+7*sin(k+.063*a)+local*8*cos(born*.075),
           y-(thin?.16:.42)*flow+.91*ry*(rr(k,11)-.5)+5*cos(k+a*.064),z+4*sin(k+a*.101)];
    const late=smooth(59900,62100,t),away=smooth(73.,206.,flow);
    p[2]+=late*away*(47.+.211*mn(324.,flow-73.));
    p[0]-=late*61.*smooth(71.,294.,flow);
    p[2]-=late*17.2*smooth(166.,292.,flow);
    ry*=1.+late*.245*smooth(76.,191.,flow);
    let v=weight*(.7+.4*rr(k,13))*density*(1./(1.+.008*a));
    folds(p,ry,k,a*.49,a<72?5:1,v,dark*(.84+.15*rr(k,8)),0,.067,1.28,1.65);
    if(a<122)ell([p[0]+ry*.49,p[1]-ry*.42,p[2]+ry*.61],ry*1.4,ry,ry,v*.46*(1.-smooth(85,122,a)),dark*.74,0,.089)
   })
  }
 }
 // Only chart cells explicitly coded external produce tongues beyond the facade.
 if(o.fires&&t>50640&&t<62100){
  for(let f of ['N','E','W']){
   let v=study.between(f,t);
   if(!v.w)continue;
   for(let l=6;l<=15;l++)for(let k=0;k<study.modules[f].length;k++){
    let a=study.stateAt(f,l,k,v)[2];if(a<.012)continue;
    let u=study.modules[f][k],h=study.z[l]+1.83,s=k*29+l;
    let d=sin(t*11.32+s)+.33*cos(t*16.7-s);
    let p=study.point(f,u,h+.62+.29*d,1.05+.18*d);
    ell(p,1.11,1.05,2.6+.53*d,1.67*a,.027,.93,.022);
    let e=study.point(f,u+.002*sin(t*5.7+s),h+2.29+.37*d,1.82);
    ell(e,1.28,1.24,2.1+.48*d,.76*a,.072,.76,.095)
   }
  }
 }
}

function dust7(t,o,q){
 let dt=t-E7;
 if(dt< -3.2||!o.seven||!o.sevenDust)return;
 let {rr,ell,folds,jets}=q;
 if(o.puffs&&dt<29){
  jets(true);
  // A change in the existing veil across West Broadway precedes the
  // east penthouse. No material identification or trigger is assumed.
  let u=dt+3.2,v=pulse(u,0,2.7,6.9,16);
  if(v>0)for(let j=0;j<4;j++)folds([84+2.8*u+3*j,193-9*j,12+2*j+u],7.6+u,7132+j,u,4,.93*v,.36,0,.05,1.24,1.34);
  // North openings near 55, then on the east side. Each emission starts
  // at the descending facade. Once detached, it lags the moving openings.
  for(let j=0;j<74;j++){
   let west=j<44,k=j+2955,l=west?Math.round(40+9*(rr(k,1)-.5)):Math.round(42+7*(rr(k,1)-.5));
   let u=west?.787+.121*rr(k,2):.061+.24*rr(k,3);
   let when=west?7.99+abs(42-l)*.111+rr(k,5)*1.82:9.16+rr(k,6)*1.55;
   let age=dt-when;
   if(age<=0||age>4.1)continue;
   let f=pulse(age,0,.47,1.29,3.57);
   let d=study.down(when-6.9),h=study.z[l]+1.62-d;
   let drift=(1-exp(-age*1.8))*(2.44+rr(k,4)*4.72);
   let p=study.point('N',u,h,drift+.3);
   p[0]+=.93*age+3.9*(rr(k,7)-.5)*mn(1,age);
   p[2]-=3.15*age+1.87*age*age; p[1]+=1.39*age;
   let r=.57+1.72*(1-exp(-age*2))+.45*age;
   folds(p,r,k,age,3,f*(.33+.57*rr(k,9)),.59,0,.202,1.19,1.24)
  }
  jets(false)
 }
 if(o.clouds){
  // The earliest base view is already obscured. Grow the low layer
  // separately, then let the upper mass pass behind the rising rolls.
  if(dt>1.84&&dt<535){
   for(let j=0;j<27;j++){
    let k=62562+j,a=dt-1.88-rr(k,1)*3.2;
    if(a<=0)continue;
    let v=pulse(a,0,2.4,18,93),xx=rr(k,5),yy=rr(k,17);
    if(v>.001)folds([-22+114*xx+1.3*a,132+70*yy+(yy-.46)*mn(a,16)*5,3+rr(k,3)*5+1.22*a],5+mn(25,a*1.36),k,a,4,1.56*v,.115,0,.079,1.33,1.06);
   }
   if(o.rollingDust===false)for(let j=0;j<62;j++){
    let k=j+72771,theta=j*2.3999632,dx=cos(theta),dy=sin(theta);
    let a=dt-7.99-2.17*rr(k,2);if(a<=0)continue;
    let lead=1.-exp(-a*.124),radial=lead*(77+68*rr(k,3))+.79*mn(239,a);
    let r=(10+lead*27+mn(40,.64*a))*(.68+.56*rr(k,7)),loft=smooth(0.,7.4,a);
    let h=(9+loft*(42+49*rr(k,10))+lead*21)*(1.-.45*smooth(25,177,a));
    let v=pulse(a,0,2.21,14,246)/(1.+.024*a);
    let x=31+dx*(34+radial)+mx(0,a-7)*1.17,y=166+dy*(7+.83*radial)-mx(0,a-12)*1.35;
    let z=mx(2,h*(.24+.22*rr(k,8)));
    folds([x,y,z],r,k,a*.67,a<42?6:2,1.97*v,.09,0,.082,1.17,h*.69/r);
    if(a<42)folds([x-dx*r*.8,y-dy*r*.81,z+h*.39],r*.75,k+333,a*.54,4,v*2*(1-smooth(19,42,a)),.106,0,.055,1.16,1.36)
   }
   // The roofline remains visible until late. Roll an opaque shoulder
   // up the sides; leave the central line open as it descends into it.
   for(let j=0;j<32;j++){
    let k=j+919,u=rr(k,2),a=dt-(9.92+1.63*rr(k,1)-.69*abs(u-.54));
    if(a<=0||a>120)continue;
    let r=(7+36*smooth(.28,5.1,a)+.49*mn(a,42))*(.89+.41*rr(k,8));
    let z=8+(67+41*rr(k,11))*smooth(.15,4.7,a)+mn(55,a*.881);
    let p=[-24+113*u+.88*a,141+57*rr(k,7)-.56*a,z];
    folds(p,r,k,a,6,pulse(a,0,2.61,10,115)*2.3,.103,0,.078,1.31,1.47)
   }
  }
  // Thin out to a lingering bank feeding a broader, fading tail.
  if(dt>12)for(let j=0;j<18;j++){
   let k=j+1336,q=rr(k,7),low=.2+.81*exp(-dt*.00232);
   let cap=mn(440,dt*1.74)*q,x=33+cap*.76+(rr(k,5)-.48)*191,y=152-cap*.72+(rr(k,3)-.53)*172;
   let p=[x+17*sin(t*.013+j),y+19*cos(t*.009+j),11+45*rr(k,8)+.081*cap];
   let r=53+rr(k,6)*71;
   ell(p,1.37*r,r,.81*r,smooth(12,57,dt)*.64*low,.19,0,.061)
  }
 }
 if(o.smoke&&dt>21){
  births(dt,61643,8.32,307,rr,(a,k,born)=>{
   let d=a*(2.12+.63*rr(k,7)),z=9+1.15*a+121*(1-exp(-a*.019));
   let p=[23+.88*d+34*sin(k+a*.031),161-.64*d+36*cos(k+a*.016),z+7*sin(k+a*.043)];
   let r=(22+.37*a)*(.81+.43*rr(k,9));
   let x=pulse(a,0,16,212,307)*smooth(21,65,born)*(.64+.31*exp(-dt*.002));
   folds(p,r,k,a*.47,3,x,.31,0,.06,1.29,1.25)
  })
 }
}
function additionalClouds(t,o,q){
 if(t<C2+45||o.isolate)return;
 afterTower(t,o,q);coils7(t,o,q);dust7(t,o,q)
}
Object.assign(U,{additionalClouds,siteProfile:profile,siteVents:vents,dustProfile:shroud})
})(SiteStudy);
