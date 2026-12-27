/* Visible smoke sources are grouped along a wall rather than tiled around a ring.
   All transport away from a marked opening is a graphic reconstruction.
   The age of every emission is a function of the replay time, including in reverse. */
((U)=>{
'use strict';
const {S,clock,mn,mx,abs,exp,sin,cos,mix,clamp,pulse,smooth,tau,curve,getTick,wall,outward,left}=U;
const {at,states,sources,sections,ft,st}=U.openings;
function visibility(t,n){
 if(t<0||t>667)return 1;
 const a=t>=587?VEIL[1]:VEIL[0];
 if(t>544&&t<587)return 1;
 const r=clamp((n+.5)*.5-.5,0,3),k=Math.floor(r),v=mn(3,k+1);
 const opacity=1.-mix(getTick(a,t-a[0][0],4-k),getTick(a,t-a[0][0],4-v),r-k);
 return clamp(.45+1.61*(opacity-.47),.38,1.39)
}
// A short lull is reported at the north openings after the South fall
// (NCSTAR 1-5A, vol. 1, printed p. 235). Apply it at emission time,
// never to the smoke already moving away or to the other three faces.
const flowScale=(w,f,t)=>w===1&&f===0?1.-.93*pulse(t-U.C2,5.,10.,44.,51.):1.;
function current(t,w,f){
 const g=sources[w][f];
 return states(w,f,t,23)||{a:g.frames[0],b:g.frames[0],q:1}
}
// Small near-wall rolls link the marked openings to the downwind plume.
// They are graphic estimates. Keep their first metres outside the wall
// even on the windward face, then let the crosswind take the rising air.
// WPIX Dub 3 51. The transition in image contrast is a soft constraint,
// not a measured smoke surface. Retain a clearer south edge where the
// eighth strip lacks a stable dark band. See wpix-wall-contrast.csv.
const dimEdge=[
 [94,95,95,93.25,93,94.875,94.75],
 [94,95,95,93.25,93.125,94.875,94.75],
 [94,95,94.875,93.25,93,94.875,94.75],
 [94,95,94.875,93.125,92.875,94.875,94.75],
 [94,94.75,94.875,93.125,92.875,94.875,94.75],
 [95.125,94.25,94.875,93.125,93,94.875,94.625],
 [94,94.25,93.875,93.25,93,94.875,94.75],
 [94,94.875,93.875,93.125,93.125,94.875,94.75],
 [94,94.75,94.875,93,93.125,94.875,94.75],
 [94,94.875,93.875,93.125,93,94.875,94.625],
 [94,95,94.875,93.125,93,94.875,94.625],
 [95.25,95.125,94.875,93.125,93,94.5,94.5],
 [95.25,95.125,95,93.25,93,94.625,94.625],
 [95.125,95,94.875,93.25,93.125,94.875,94.625],
 [95.125,94.875,94.625,93.125,93,94.875,94.625],
 [94,94.75,94.875,93.125,92.875,94.875,94.625],
 [94,93.875,94.875,93.125,92.875,94.875,94.625]
];
const pixWeight=t=>pulse(t-34724.,-88.,-9.75,17.46,95.);
function eastFold(t,kit){
 const gain=pixWeight(t);
 if(gain<=0)return;
 const {ell}=kit,sec=t-34724.,j=(327+sec*30000/1001-58.5)/48;
 for(let n=0;n<7;n++){
  const level=getTick(dimEdge,j,n),floor=Math.floor(level);
  const z=mix(S.z[1][floor],S.z[1][floor+1],level-floor);
  const phase=.91*n+.43*sec,swing=.82*sin(phase)+.58*cos(.77*sec+n);
  const side=(((n+.5)/8)-.5)*58.93;
  let power=gain*(.97+.18*cos(phase))*(n===5?.93:1.6);
  const p=wall(1,1,side+.98*sin(.63*phase),z+3.6+.73*swing,5.7+.78*swing);
  const q=wall(1,1,side+1.84*cos(phase),z+9.1+.93*swing,8.2+1.53*cos(phase));
  ell(p,6.36,6.92,6.19,power,.29,0,.7);
  ell(q,8.8,8.4,9.1,power*.86,.34,0,.638)
 }
}
function wallFlow(w,time,kit){
 const {ell,rr}=kit,main=w===1,building=clock[w],age=time-building.at,fall=time-building.fail;
 // The last South sequence has its own close-up field from filmed outlines.
 const gain=main?1.-smooth(.38,5.8,fall):smooth(8,216,age)*(1.-smooth(-413,-169,fall));
 if(gain<.001||age<4)return;
 const last=mn(age,building.fail-building.at),period=1.46;
 for(let f=0;f<4;f++){
  const lee=f===1,shelter=f===2;
  const amount=main?[.78,1.53,1.02,.44][f]:[.41,.86,.58,.23][f];
  const normal=outward[f],across=left[f];
  for(let n=0;n<sections;n++){
   const id=w*73933+f*9929+131*n,offset=rr(id,9)*period;
   let start=mx(0,Math.ceil((age-25.-offset)/period));
   for(let k=Math.floor((last-offset)/period);k>=start;k--){
    const birth=k*period+offset,a=age-birth;
    if(birth<4||a>=25)continue;
    const frame=states(w,f,building.at+birth,24);
    if(!frame)continue;
    const L=frame.a.roots[n],R=frame.b.roots[n],u=frame.q;
    const load=mix(L.memory,R.memory,u);
    if(load<.055)continue;
    const obsc=mix(L.extra,R.extra,u)/load;
    const key=id+13007*k,phase=birth*.22+.82*n+f*1.79;
    const side=mix(mix(L.x,R.x,u),((n+.5)/sections-.5)*58.93,obsc);
    const late=main?smooth(2570,4340,birth):smooth(700,1650,birth);
    let z=mix(L.base,R.base,u);
    // A hanging edge beneath the obscured east face is a curtain in
    // the air, not a second row of inferred openings on the lower floors.
    const skirt=main&&lee?late*mx(smooth(.06,.59,obsc),smooth(3980,4610,birth)*.87):0;
    z=mix(z,349.6+1.46*cos(.69*n+.037*birth),.79*skirt);
    const release=1.-exp(-.65*a),roll=smooth(0.,6.6,a);
    const speed=(main?6.37:6.94)*(.97+.068*sin(.12*birth+n*.61)+.067*rr(key,7));
    const rise=speed*(a-1.36*(1.-exp(-.68*a)));
    const roof=smooth(389.,452.,rise+z);
    const shift=mn(a,12.5),carry=mx(0,a-10.);
    const drift=shift*(lee?.91:.55)+carry*4.73*roof;
    const eddy=(.66*sin(phase+.17*a)+.34*cos(.66*phase-.3*a));
    const spread=(lee||shelter?6.6:3.71)*release+1.2;
    const offsetWall=spread+release*(lee?shift*.62:(shelter?.58:.09)*shift)+roll*2.52*eddy;
    const along=side+(rr(key,1)-.5)*3.35+release*(1.85+shift*.23)*sin(phase*.59+.08*a);
    const windAcross=(across[0]*.44-across[1])*(drift*.75)+(f===0?shift*.96*release:0.);
    const windAway=(normal[0]*.44-normal[1])*drift*roof;
    const h=z+rise+(rr(key,2)-.5)*4.7+3.55*roll*cos(phase*.74+.17*a);
    const pos=wall(w,f,along+windAcross,h,offsetWall+windAway);
    const rad=(.88+.27*rr(key,3)+.078*eddy);
    const cross=(6.8+shift*.87+carry*.91)*rad;
    const depth=(lee?5.71+shift*1.08:4.48+shift*.76)*rad+carry*1.2;
    const height=(6.57+shift*1.17+carry*.88+skirt*4.7*(1.-roll))*rad;
    const preserve=main&&lee?1.-pixWeight(time)*[.21,.34,.34,.19,.11,.06,.11,.83][n]:1.;
    const strength=preserve*flowScale(w,f,building.at+birth)*gain*amount*(1.-exp(-load/4.23))*smooth(0.,.91,a)*(1.-smooth(11.,25.,a));
    // Slowly rolling underside. The wind carries the windward eddies
    // along the wall and draws a wider veil across the east corner.
    if(a<10.9&&(lee||main&&f===0)){
     const low=lee?skirt:late;
     const base=lee?z-2.85*skirt:z-1.92*late;
     const angle=.64*a+.72*phase,strap=.66*sin(.081*birth+f+.48*n)+.34*cos(angle);
     const sep=1-exp(-.43*a);
     const x=side+(lee?1.05:1.48)*a*sep+1.93*strap;
     const h0=base+(.66+1.63*sep)*a+2.57*strap+3.15*(rr(key,15)-.52);
     const push=1.6+sep*((lee?8.3:4.95)+2.*cos(angle));
     const center=wall(w,f,x,h0,push);
     const radius=rad*(.82+.21*rr(key,19)),wide=(8.41+.88*a)*radius;
     const out=(4.8+.89*a)*radius,v=(5.8+.79*a+2.6*low)*radius;
     const alpha=strength*(lee?.57+.46*skirt:.84+1.06*late)*(.72+.29*strap)*(1.-smooth(5.15,10.9,a));
     ell(center,lee?out:wide,lee?wide:out,v,alpha,.53,0,.44);
     const curl=wall(w,f,x+wide*.41*sin(angle),h0-v*(.49+.2*strap),push+out*.48);
     ell(curl,wide*.58,out*.72,v*.62,alpha*.71,.48,0,.49)
    }
    const power=strength*(.78+.28*rr(key,4)+.19*sin(phase))*(1.-.48*roof);
    const ink=(.26+.14*rr(key,5)+.083*late)*(1.-.62*roof),light=(main?.025:.105)+.054*roof;
    const soot=1.-light-ink;
    ell(pos,f%2?depth:cross,f%2?cross:depth,height,power,soot,0,ink);
    if(a<16.5&&((lee||shelter)||k%2===0)){
     const angle=.42*a+phase*1.5,front=depth*(.51+.19*cos(angle));
     const p=wall(w,f,along+windAcross+cross*.48*sin(angle),h+height*.47*cos(angle*.86),offsetWall+windAway+front);
     ell(p,cross*.58,depth*.62,height*.66,power*.74*(1.-smooth(10.,16.5,a)),soot,0,ink)
    }
   }
  }
 }
}
// Three overlapping paths through the same wind shear over the east
// parapet. Windward shoulders form close to the corner. Downwind lobes
// stretch and merge with the long plume. This is a broad visual fit.
function parapet(t,kit){
 const {ell,rr}=kit,{at,fail}=clock[1],age=t-at,end=mn(fail-at,age),period=3.3;
 if(age<96||t>fail+41)return;
 for(let j=Math.max(0,Math.floor((age-41)/period));j<=Math.floor(end/period);j++){
  for(let lane=0;lane<3;lane++){
   const id=60377+j*431+lane*711,release=j*period+period*rr(id,8),a=age-release;
   if(release>end||a<4.4||a>41)continue;
   const frame=states(1,1,at+release,23);
   if(!frame)continue;
   const load=m=>m.roots[lane*2].memory+m.roots[lane*2+1].memory+.5*m.roots[lane*2+2].memory;
   const flow=1.-exp(-mix(load(frame.a),load(frame.b),frame.q)/11);
   const pressure=(.24+.76*smooth(1310,4360,release))*smooth(86,257,release)*flow;
   if(pressure<.008)continue;
   const over=mx(0,a-9),travel=over*(1.-exp(-over*.23)),up=1.-exp(-.159*mx(0,a-4.4));
   const wobble=.105*release+lane*1.74;
   const x=38+lane*5.3+1.93*travel+4.76*sin(wobble)-up*(lane===0?23.:6.);
   const y=19.8-18.1*lane-4.12*travel+5.7*cos(wobble*1.53);
   const z=385+(59+12*rr(id,1))*up+7.6*sin(wobble*.74)+1.35*over;
   const r=(12+up*(16+rr(id,2)*9)+travel*.67)*(.9+.15*cos(wobble));
   const k=pressure*pulse(a,4.4,9.4,20,41)*(2.83+rr(id,3))*(1.-smooth(4.,16.,t-fail));
   const smoke=.76-.095*up;
   ell([x,y,z],r,r*1.04,r*.91,k,smoke,0,.133);
   for(let n=0;n<5;n++){
    const angle=n*2.39996+.153*release+.236*a;
    const u=x+r*.65*cos(angle),v=y+r*.66*sin(angle),h=z+r*(.31*sin(angle*1.6)+.32*cos(angle+.16*a));
    const p=r*(.43+.23*rr(id,n+4));
    ell([u,v,h],p,p*1.06,p*.97,k*(.56+.36*rr(id,n+14)),smoke,0,.13)
   }
  }
 }
}
function loft(w,time,o,kit){
 const {ell,off,rr}=kit,main=w===1,building=clock[w],age=time-building.at,fall=time-building.fail;
 if(age<1.3||fall>280||(!o.smoke&&!o.fires))return;
 const fill=o.smoke&&o.smokeFill!==false;
 if(fill){wallFlow(w,time,kit);if(main){parapet(time,kit);eastFold(time,kit)}}
 const seed0=39521*w;
 const growth=main?1:smooth(142,338,age);
 const vertical=(main?6.52:7.33);
 const period=main?1.49:1.56;
 const lifetime=251,lastBirth=mn(age,building.fail-building.at+1.06);
 const sectorWeight=(em,n,v,q)=>{
  let a=em.a.sector[n],b=em.b.sector[n];
  return mix(a[v],b[v],q)
 };
 // The large drift is shared by adjacent streams. It bends across the upper floors
 // into the stronger wind above the parapet. Small crosswinds shear the rim.
 if(o.smoke)for(let f=0;f<4;f++){
  for(let n=0;n<sections;n++){
   let id=(f*sections+n)*91+seed0;
   let clockStep=period*(.934+.131*rr(id,1)),offset=rr(id,3)*clockStep;
   const start=mx(0,Math.ceil((age-lifetime-offset)/clockStep)),end=Math.floor((lastBirth-offset)/clockStep);
   for(let j=end;j>=start;j--){
    let birth=offset+j*clockStep,a=age-birth;
    if(birth<(main?3.6:4.1)||a<0.||a>=lifetime||a>80.&&j%4!==0||a>34.&&j%2!==0)continue;
    const frame=current(building.at+birth,w,f);
    const q=frame.q;
    let weight=sectorWeight(frame,n,'wt',q);
    let heavy=sectorWeight(frame,n,'b',q);
    let missing=sectorWeight(frame,n,'miss',q);
    let x=sectorWeight(frame,n,'x',q),z=sectorWeight(frame,n,'z',q);
    if(fill&&main){
     const a0=frame.a.roots[n],b0=frame.b.roots[n],extra=mix(a0.extra,b0.extra,q);
     if(extra>.002){
      let frac=extra/(weight+extra);
      z=mix(z,mix(a0.base,b0.base,q),frac);
      x=mix(x,((n+.5)/sections-.5)*58.93,frac);
      weight+=extra;heavy+=extra*.64
     }
    }
    if(weight<=.02)continue;
    let mask=main?[.24,1.46,.56,.216][f]:[.47,1.12,.44,.23][f];
    // Periods of obscuration can leave very few visible emissions under a large
    // canopy. Keep transport from earlier packets and scale the visible sources.
    let obsc=clamp(missing/95);
    let active=main?1.:smooth(130,349,birth);
    let later=main?smooth(2575,4420,birth):smooth(690,1470,birth);
    let initial=main?smooth(3.,18.,birth):smooth(4.,22.,birth);
    let oil=main?(f===1?1.26:.68):(f===1?.166+.97*active+later*.59:.26+.61*later);
    if(!main&&f===1){
     oil*=visibility(birth,n);
     // More transparent at the corners. The central section becomes a continuous column.
     let axis=3.14+.44*sin(.038*birth)+.26*cos(birth*.088);
     let compact=exp(-.33*(n-axis)**2);
     oil*=mix(.85,.18+1.92*compact,smooth(170,298,birth)*(1-later));
    }
    if(main&&f===1)oil*=.72+.62*smooth(6,2.5,n);
    if(main&&f!==1)oil*=.73;
    if(fill&&main)oil*=[1.45,1.17,1.31,1.18][f];
    if(main&&f===0&&n>=4)oil*=1.28;
    let pressure=(.81+.14*sin(birth*.093+f*2.5)+.114*cos(.21*birth+.63*n+id*.11));
    let strength=flowScale(w,f,building.at+birth)*initial*(1-smooth(116,lifetime,a))*smooth(0.,1.3,a)*pressure*mask*oil;
    strength*=clamp(weight/5.3,.055,1.8)*(1.+obsc*.7);
    if(main&&f===1&&n<3)strength*=1.5;
    if(!main)strength*=1.-.87*smooth(-402.,-143.,fall)*(1.-smooth(4.21,12.,a))*(1.-smooth(28,47,fall));
    if(strength<.004)continue;
    let key=id+j*7919;
    let source=wall(w,f,x+(rr(key,3)-.5)*4.41,z+(rr(key,4)-.55)*4.9,.6);
    let wind=6.28+.43*cos(.005*birth+w)+.68*sin(.034*birth)+.54*rr(id,8);
    let climb=vertical*(main?1.146:1.018)*(.92+.12*rr(id,6)+.094*cos(.061*birth+f*.58)+.065*sin(.16*birth+n*.6));
    let top=main?413+sin(.047*birth)*9.:416+sin(.038*birth)*8.;
    let over=clamp((top-z)/climb+(main?4.34:.82),6.2,24.);
    let turnTime=a-over,breadth=main?5.75:4.47;
    let after=.5*(turnTime+Math.hypot(turnTime,breadth)+over-Math.hypot(over,breadth));
    let before=a-after;
    let distance=wind*((main?.112:.071)*before+after);
    let h=before*climb+78*(1.-exp(-after*.054))+.259*after;
    const curl=(.59*sin(.431*birth+w)+.41*sin(.23*birth+1.6*w))*smooth(.2,15.,a);
    const vane=.408+.061*sin(.008*birth+w)+.046*cos(.0131*birth-.047*a);
    let out=1-exp(-a*.59),size=(.74+.33*rr(key,11)+.104*cos(.16*birth+n*.71));
    let radius=(4.36+mn(before,5.)*1.035+mx(0.,before-5.)*.651+mn(30,after)*1.19+mx(0.,after-30)*.407)*size;
    radius*=1+.103*curl;
    if(fill&&main)radius*=1.+.163*smooth(4.,14.,a)*(1.-smooth(32.,72.,a));
    let facade=(main?5.22:4.16)*(.86+.35*rr(id,7))*out+1.25*sin(.66*a+j)*out;
    if(!main&&f===1)facade+=2.4*active*out;
    let drift=(.77+.23*sin(.061*birth))*out;
    let cross=(1.94+mn(32,a*.37))*out;
    let along=(1.84+mn(54,a*.53))*out;
    let alongWind=mn(a,over)*mn(a,over)/over;
    let Q=off(source,outward[f][0]*facade+distance*vane+cross*sin(.105*birth+.2*f+1.26*w),outward[f][1]*facade-distance*(.90+.058*cos(.0064*birth))+along*cos(.142*birth+.63*f)+.11*alongWind,h);
    let roll=smooth(.045,1.7,a);
    let ripple=mn(22.,.44*a+2.76)*roll;
    let α=.473*birth+.69*n+f*2.16+.075*a;
    Q[0]+=ripple*(.57*sin(α)+.42*cos(.56*α+1.2))+.034*distance*cos(.031*birth);
    Q[1]+=ripple*(.83*cos(.78*α)+.44*sin(.16*birth))+.028*distance*sin(.043*birth);
    Q[2]+=ripple*1.12*curl+.048*distance*sin(.044*birth+1.64);
    // Additional travel accumulates smoothly. Keep the large, old
    // expanse inside the outer grid as the far trail dissipates.
    const highWind=(after-4.63*(1.-exp(-after/4.63)));
    const reach=63.*(1.-exp(-highWind/63.));
    Q[0]+=3.17*reach;
    Q[1]-=2.97*reach;
    Q[2]-=1.21*reach*(1.-smooth(14.,47.,after));
    Q[2]+=19.*smooth(113.,279.,distance)*(1.-smooth(332.,637.,distance));
    let hmix=heavy/(weight+1.e-3);
    let pale=main?.032+.123*(1.-hmix):mix(.235,.042,later)+.136*(1-hmix)*(1-later);
    if(!main&&f===1)pale+=.353*active*(1-later);
    let haze=clamp(pale+.19*smooth(32,174,a)+.093*(rr(key,5)-.54),.012,.717);
    let shade=mx(0.,.094+.1*rr(key,8)-.044*haze);
    let smoke=1.-haze-shade;
    let opacity=strength*(2.64+1.27*hmix)*(.82+.43*rr(key,9))/(1.+a*.029);
    opacity*=1.+smooth(25,34,a)*(j%2?-1:1);
    opacity*=1.+smooth(62,80,a)*(j%4?-1:1);
    const handover=smooth(0.,9.,after),high=1.07+.38*handover;
    if(a>24)opacity*=1.-.29*smooth(24,45,a);
    let stretchZ=(main?1.77:1.69)-.29*handover;
    let width=f===1?.85+.13*handover:.94;
    ell(Q,radius*width,radius*high,radius*stretchZ,opacity,smoke,0,shade);
    if(a<34&&j%2===0){
     let angle=α+.33*a;
     let size=radius*(.42+.27*rr(key,16));
     let p=off(Q,radius*.571*cos(angle),radius*.67*sin(angle),radius*.63*sin(.181*a+.55*j));
     ell(p,size,size*1.07,size*1.18,opacity*.88*(1.-smooth(17.,34.,a)),smoke,0,shade)
    }
   }
  }
 }
 if(fall>=3.4)return;
 const cut=(1.-smooth(-.12,3.33,fall));
 const scale=main?1.:.34+.66*growth;
 for(let f=0;f<4;f++){
  const stage=states(w,f,time,4.5);
  if(!stage)continue;
  const {a,b,q}=stage;
  const near=smooth(main?5:1.2,main?23:8.2,age)*cut;
  if(!near)continue;
  for(let pass=0;pass<2;pass++){
   let m=pass===0?a:b,amount=near*(pass===0?1.-q:q);
   if(amount<.002)continue;
   let j=0;
   for(let [i,fl,bay,x,z,l,grey,h] of m.emissions){
    let seed=seed0+i+f*5701;
    let slow=.5+.28*cos(.76*age+fl*2.46+x*.36)+.21*sin(1.92*age+x*.64);
    if(o.smoke&&grey&&j++%2===0){
     let sz=(1.83+slow*1.23)*(.78+rr(seed,21)*.63);
     let p=wall(w,f,x+.53*sin(.77*age+i),z+1.46+slow*1.7,1.665+1.05*slow);
     ell(p,sz,sz,sz*1.49,amount*grey*scale*1.17*flowScale(w,f,time),main?.89:.79,0,.049)
    }
    if(o.fires&&h===4){
     let power=amount*(.71+.29*cos(age*2.64+.43*i));
     if(!main&&f===1)power*=1.-.92*smooth(-61.,-14.,fall);
     let l=1.4+slow*.97;
     let p=wall(w,f,x-.27,z+.32+slow,1.17+1.63*slow);
     ell(p,l,l,l*1.25,power*2.38,.035,.963,0)
    }
   }
   if(o.smoke){
    let k=0;
    for(let [X,Z,amt] of m.vents){
     if(k++%4)continue;
     let p=wall(w,f,X,Z+1.41,1.6+.6*cos(.27*age+X));
     ell(p,2.28,2.42,3.54,amount*amt*.77,.79,0,.05)
    }
   }
  }
 }
}
U.eastDimEdge=dimEdge;U.plume=loft
})(SiteStudy);

