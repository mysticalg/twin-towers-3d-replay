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
function current(t,w,f){
 const g=sources[w][f];
 return states(w,f,t,23)||{a:g.frames[0],b:g.frames[0],q:1}
}
function loft(w,time,o,kit){
 const {ell,off,rr}=kit,main=w===1,building=clock[w],age=time-building.at,fall=time-building.fail;
 if(age<1.3||fall>280||(!o.smoke&&!o.fires))return;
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
    if(main&&f===0&&n>=4)oil*=1.28;
    let pressure=(.81+.14*sin(birth*.093+f*2.5)+.114*cos(.21*birth+.63*n+id*.11));
    let strength=initial*(1-smooth(116,lifetime,a))*smooth(0.,1.3,a)*pressure*mask*oil;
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
     ell(p,sz,sz,sz*1.49,amount*grey*scale*1.17,main?.89:.79,0,.049)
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
U.plume=loft
})(SiteStudy);

