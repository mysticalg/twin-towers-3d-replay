/* A ground-hugging advancing head, lofted wake and residual suspension.
   All lengths and attenuation below are illustration controls in site
   space. They are not personal exposure estimates or measured speeds. */
((U)=>{
'use strict';
const {C1,C2,E7,S,smooth,mix,pulse,curve,clamp}=U;
const {min,max,sin,cos,exp,hypot,PI}=Math;
const sources={1:[0,0,C1],2:[...S.centre[2],C2],7:[31,165,E7]};
// Relative seconds, nominal outer distance from origin, head depth,
// above-ground crest scale, weight and residual interior opacity.
const twins=[
 [8.6,34,8,8,0,0],[10,52,15,19,.31,.22],[12.5,91,22,42,.8,.72],
 [17,166,31,70,1,1],[23,246,42,92,1,1],[35,363,55,106,.99,1],
 [51,488,67,96,.94,1],[74,617,83,87,.88,.96],[103,720,97,77,.77,.91],
 [149,822,116,66,.59,.85],[226,911,140,62,.33,.72],
 [353,969,165,57,.12,.58],[535,1008,190,52,0,.41],
 [835,1033,211,47,0,.25],[1185,1055,221,43,0,.15],
 [1920,1074,243,39,0,.066],[2850,1088,260,34,0,0]
];
// WTC 7 timing uses the east penthouse reference, seven seconds before
// the first visible descent of the north roof in this replay.
const seven=[
 [8.55,21,7,7,0,0],[10.8,46,14,23,.33,.35],[13,78,19,47,.88,.77],
 [17,121,23,62,1,1],[22,167,29,66,.96,1],[29,222,36,65,.91,.99],
 [42,293,44,57,.81,.94],[65,366,58,47,.68,.88],
 [105,428,75,41,.49,.73],[168,471,89,36,.29,.55],
 [260,496,108,31,.11,.4],[386,521,119,29,0,.31],
 [681,540,139,26,0,.22],[1022,557,154,24,0,.138],
 [1600,566,170,21,0,.079],[2490,573,183,18,0,.026]
];
// Corridors in the same plan grid as the displayed streets. Last points
// past the detailed blocks are only for tapering the cloud into the haze.
const lanes=[
 ['Greenwich St N',[1,7],1.14,[[22,193],[20,212],[0,282],[-22,349],[-40,424],[-67,500],[-91,566],[-155,750]]],
 ['West Broadway',[1,7],1.02,[[90,179],[90,209],[95,278],[98,347],[100,421],[103,494],[107,559],[114,774]]],
 ['Barclay St W',[7],.91,[[-5,210],[-41,214],[-149,216],[-300,222]]],
 ['Barclay St E',[7],1.02,[[61,211],[90,209],[221,205],[377,199],[490,195]]],
 ['Vesey St W',[1,7],.99,[[7,129],[-130,132],[-166,132],[-268,134],[-371,136]]],
 ['Vesey St E',[1,2,7],1.05,[[23,130],[70,128],[222,125],[372,120],[519,113]]],
 ['Church St N',[1,2],1.05,[[230,-7],[227,57],[222,125],[221,205],[226,344],[231,490],[238,698]]],
 ['West St N',[1,2],1.1,[[-92,-58],[-135,104],[-149,216],[-187,301],[-229,429],[-285,595],[-349,786]]],
 ['West St S',[1,2],1.09,[[-58,-130],[-47,-157],[-24,-219],[-9,-290],[14,-384],[42,-436],[60,-523],[127,-797]]],
 ['Liberty St W',[1,2],.95,[[15,-162],[-36,-160],[-76,-157],[-168,-158],[-321,-151]]],
 ['Liberty St E',[1,2],1.11,[[99,-166],[236,-172],[349,-177],[436,-180],[465,-182],[594,-223],[681,-239],[785,-278]]],
 ['Fulton St E',[1,2],1.06,[[208,58],[227,57],[365,52],[498,41],[631,30],[801,18]]],
 ['Cortlandt St E',[2],1,[[212,-87],[233,-88],[355,-91],[462,-99]]],
 ['Greenwich St S',[1,2],1.1,[[139,-168],[149,-217],[162,-282],[188,-418],[206,-516],[229,-632],[269,-852]]],
 ['Broadway S',[1,2],1.045,[[350,-163],[346,-224],[339,-361],[332,-490],[325,-607],[365,-692],[399,-799]]]
];
const lines={};
for(let w of [1,2,7]){
 const [x,y]=sources[w];lines[w]=[];
 for(let [name,ids,v,pts] of lanes){
  if(!ids.includes(w))continue;
  let prev=[x,y],d=0;
  let path=pts.map(([a,b])=>{d+=hypot(a-prev[0],b-prev[1]);prev=[a,b];return [d,a,b]});
  lines[w].push({name,path,v})
 }
}
function front(w,time){
 const t=time-sources[w][2],s=+w===7,table=s?seven:twins;
 if(t<=table[0][0]||t>table.at(-1)[0])return null;
 const [d,r,h,a,b]=curve(t,table);
 return {t,d:d*(w===1?1.036:1),r,h:h*(w===1?1.065:1),a,b}
}
function outline(w,phi){
  let f=1+.053*sin(3*phi+1.44*w)+.056*sin(5*phi-1.72*w)+.038*sin(9*phi+.67*w)+.023*sin(16*phi-.8*w);
  if(w===7)f*=.84+.165*Math.abs(cos(phi))+.124*cos(phi)+.064*sin(2*phi);
  else f*=.96+.045*sin(phi)-.079*cos(phi)-.05*sin(2*phi);
  return f
 }
// Inverse of the broad front, without the small animated lobes.
// Use absolute model time so a backward seek restores the original colour.
function arrival(x,y){
 let first=Infinity;
 for(const w of [2,1,7]){
  const [sx,sy,onset]=sources[w],dx=x-sx,dy=y-sy;
  const dist=hypot(dx,dy)/outline(w,Math.atan2(dx,dy))/(w===1?1.036:1);
  const table=w===7?seven:twins;
  if(dist<=table[0][1]){first=min(first,onset+table[0][0]);continue}
  for(let j=1;j<table.length;j++){
   if(dist>table[j][1])continue;
   const a=table[j-1],b=table[j];
   first=min(first,onset+mix(a[0],b[0],(dist-a[1])/(b[1]-a[1])));break
  }
 }
 return first
}
function roll(w,time,kit){
 const {ell,rr}=kit,[x,y]=sources[w],small=w===7;
 const setup=front(w,time);if(!setup)return;
 const {t,d,r,a,b}=setup;
 const roofBelt=w===1?pulse(t,12,27,86,237):0;
 const h=setup.h*(1.-.18*roofBelt);
 const m=small?.62:1,n=small?51:78;
 const away=1-exp(-max(0,t-12)/(small?46:65));
 // The dense front initially spreads in all directions. Wind acts
 // preferentially on the lofted dust and late dilute banks.
 const dx=m*(away*min(151,t*.56)),dy=-m*away*min(193,t*.78);
 const settle=smooth(62,235,t),advance=smooth(13,66,t);
 const settled=m*max(0,t-122);
 const nearD=min(590,settled*.30),open=small?9:12;
 const shape=phi=>outline(w,phi);
 if(a>.0001)for(let j=0;j<n;j++){
  const seed=113299+w*851+j,phi=2*PI*(j+.31*rr(seed,3))/n;
  const vx=sin(phi),vy=cos(phi),turn=phi+.011*.5*sin(t*.082+seed);
  const broken=.073*sin(2*phi+.91*w)+.091*sin(6*phi+.15*w)+.073*sin(11*phi+1.2*w);
  const wall=shape(turn)+(.51+.51*advance)*broken,distance=d*wall;
  const phase=rr(seed,6)*6.28+(t-open)*(.33-.22*advance);
  const height=h*clamp(.97+.29*sin(6*phi+w)+.22*cos(14*phi+3)+.34*(rr(seed,2)-.38),.64,1.62);
  const width=r*(.89+.23*rr(seed,5));
  const cx=x+dx+(distance-.49*width)*vx,cy=y+dy+(distance-.49*width)*vy;
  const dz=.305*height,amp=a*(3.32+rr(seed,17)*1.75)*(1.-.33*settle);
  // Overlapping rollers form the opaque lower lip. High lobes turn
  // back over it while smaller scallops spill outward at the pavement.
  ell([cx,cy,dz],width*1.31,width*1.34,.72*height,amp,.035,0,.019);
  let head=t<215?3:2;
  for(let k=0;k<3;k++){
   const f=seed*7+k,alpha=k===2?1-smooth(128,215,t):1;
   if(k>=head||alpha<.002)continue;
   const angle=phase+k*2.094;
   const tang=(.63*rr(f,4)-.315)*width;
   const fwd=width*(.28+.338*cos(angle));
   const zj=height*(.392+.285*sin(angle)+.087*rr(f,10));
   const size=width*(.48+.26*rr(f,8));
   ell([cx+vx*fwd+vy*tang,cy+vy*fwd-vx*tang,zj],size*1.25,size*1.19,height*(.26+.21*rr(f,6)),amp*(.66+.18*rr(f,9))*alpha,.036,0,.014)
  }
  const inner=distance-min(distance*.36,width*1.58);
  const shaft=height*(1.06+.44*rr(seed,11));
  ell([x+vx*inner+dx,y+vy*inner+dy,shaft*(.34+.11*sin(phase))],1.94*width,1.93*width,shaft*.76,amp*.84,.052,0,.026);
 }
 // Channelled runs project beyond the main edge on long streets.
 if(a>.002)for(let [j,line]of lines[w].entries()){
  const path=line.path,k=8181+197*w+31*j;
  const lead=d*line.v*(small&&j===0?1.08:1.035),at0=path[0][0];
  const span=r*(.62+.18*rr(k,2));
  for(let i=0;i<7;i++){
   let l=lead-i*span*.82;if(l<at0-span)break;
   const mask=smooth(at0-span,at0+.3*span,l)*(1-smooth(path.at(-1)[0]-span,path.at(-1)[0]+span,l));
   if(mask<.002)continue;
   const [u,v]=curve(l,path);
   const wide=span*(.86+.21*i),rise=h*(.35+.29*rr(k+i,4)+.046*i);
   const low=.18*rise+.08*rise*sin(t*.35+k+i),am=mask*a*(3.92-.31*i);
   ell([u,v,low],wide,wide,rise,am,.053,0,.041);
   if(i<3){
    const phase=t*.38+k+i*1.3;
    ell([u+.35*wide*cos(phase),v+.41*wide*sin(phase),rise*(.65+.21*cos(phase))],wide*.72,wide*.77,rise*.58,am*.8,.04,0,.028)
   }
  }
 }
 // A broad, connected wake fills the footprint left by the head. It
 // settles gradually instead of being carried off with the leading edge.
 const main=b*(1.14+.09*settle),lim=small?423:774;
 const D=min(d,lim)*(1.-.17*settle),height=min(h,small?64:123)*(1.-.21*roofBelt);
 // Slower large billows linger above the tightly rolling leading wall.
 // Bias the high ground surge away from the more open river side.
 if(t<716)for(let j=0;j<33;j++){
  const k=59937+w*235+j,theta=j*2.39996,rate=.56+.37*rr(k,1);
  const lift=small?.67:1.-.194*roofBelt;
  const amp=pulse(t,small?10.5:11,small?16:18.8,small?50:122,small?357:716);
  const rad=lift*(21+60*smooth(11,35,t)+min(45,.28*t))*(.72+.43*rr(k,2));
  const delta=min(d*rate,rad*3.11)*(.73+.29*sin(k*.43));
  const crest=(.7+.57*rr(k,4))*height*(.92+.47*max(0,sin(theta)))+min(48,max(0,t-14)*2.1)*lift;
  let pos=[x+delta*sin(theta)+dx*.49,y+delta*cos(theta)+dy*.39,crest*(.53+.32*rr(k,7))];
  ell(pos,1.19*rad,1.24*rad,rad*1.21*(1.-.19*roofBelt),amp*3.06,.047,0,.021);
  for(let i=0;i<3;i++){
   let s=k*11+i,p=theta+i*2.09+t*.038,sz=rad*(.48+.25*rr(s,1));
   let u=[pos[0]+rad*.81*sin(p),pos[1]+rad*.78*cos(p),pos[2]+rad*(.42+.33*sin(k+t*.076+i))];
   ell(u,sz*1.17,sz,sz*1.21,amp*2.48,.062,0,.021)
  }
 }
 for(let j=0;j<44;j++){
  const k=8991+103*w+j,phi=j*2.399963+1.07*w;
  const q=Math.sqrt((j+.61)/44)*.865,dd=q*D*shape(phi)*(.88+.17*rr(k,6));
  const lift=1+.22*sin(phi*3+.002*t)+.09*sin(t*.04+k);
  const rad=min(D*.342+6,m*228)*(.86+.29*rr(k,1));
  const z=height*lift*(.25+.37*(1-q)+.18*rr(k,4)),thick=height*(1.16-.35*q+.37*rr(k,10));
  const xx=x+dd*sin(phi)+dx*.69+nearD*(.33+.59*rr(k,7));
  const yy=y+dd*cos(phi)+dy*.73-nearD*(.37+.51*rr(k,11));
  let power=main*(1.18-.45*q)*(1.52+.63*rr(k,3));
  ell([xx,yy,z],rad*1.18,rad*1.2,thick*1.19,power,.079,0,.03);
  const crest=pulse(t,11,20,small?62:102,small?245:589)*smooth(0,30,dd);
  if(crest>.001){
   let u=rad*(.57+.2*rr(k,3)),up=height*(.68+.79*rr(k,8))*(1.25-.63*q);
   ell([xx+.41*rad*sin(k+t*.021),yy+.36*rad*cos(k+t*.032),up],u,u,thick*.82,crest*power*1.41,.063,0,.02)
  }
 }
}
function loft(w,time,kit){
 const {ell,rr}=kit,[x,y,start]=sources[w],age=time-start,is7=w===7;
 if(age<=18)return;
 const f=is7?.65:1;
 const spread=is7?.7:1;
 const cover=pulse(age,18,is7?81:105,is7?263:391,is7?1004:2030);
 if(cover>.001){
  // Dust still rises over the first few blocks as the ground cloud slows.
  for(let j=0;j<31;j++){
   const k=11191+j+w*131,a=rr(k,7),p=2.4*j+sin(age*.008+k)*.26;
   const r=spread*(94+62*rr(k,5))*smooth(16,69,age);
   const rise=clamp((age-17)/(66+55*rr(k,3)));
   const h=f*rise*(82+164*rr(k,1)+28*sin(.026*age+k));
   let dist=spread*(121+231*rr(k,9))*rise;
   let d=(1.-exp(-age*.00185))*min(age*1.28,1340)*a*spread;
   ell([x+dist*sin(p)+.88*d,y+dist*cos(p)-d,h],r*1.35,r*1.21,r*1.13,cover*(1.33+rr(k,4)*1.06),.104,0,.022)
  }
 }
}
// A lower continuous supply beneath the detached upper plume. Each
// packet uses the site's wind at birth, so turns travel downstream.
function downstream(w,t,q){
 const [x,y,t0]=sources[w],age=t-t0;
 const {ell,rr}=q,small=w===7;
 const scale=small?.69:1;
 const every=small?16.13:13.74,life=small?815:1190;
 let high=small?1:w===1?1:1-.51*smooth(20,327,t-C1);
 for(let i=max(0,Math.floor((age-life)/every));i*every<age;i++){
  const key=i*913+41671*w,when=i*every,a=age-when;
  if(a>life)continue;
  const [low,column,e,s,lift,dark]=curve(t0+when,U.siteProfile);
  const ramp=smooth(18,93,when)*pulse(a,0,24,life*.59,life);
  if(ramp<.001)continue;
  const travel=a*(2.77+.33*rr(key,4)),rise=1.-exp(-a*.0053);
  const tilt=sin(.008*(t0+when))*.14+sin(.017*when)*.078;
  const windX=e+s*tilt,windY=s-e*tilt;
  const rr0=scale*(47+110*rise+.178*a);
  const v=rr0*(.90+.32*rr(key,5));
  const wiggle=(rr(key,9)-.5)*v*1.98;
  const swirl=sin(.022*a+key);
  const z=scale*(22+lift*rise*(123+161*rr(key,11))+a*.157+swirl*16);
  const p=[x+windX*travel+wiggle*s+15*swirl,y+windY*travel-wiggle*e+24*cos(key+a*.013),z];
  const opacity=high*scale*(.51+.61*column+low*.28)*ramp*(1.22-.41*rise);
  ell(p,v*1.46,v*1.21,v*1.12,opacity,.21+dark*.46,0,.044);
  const l=.83*v;
  ell([p[0]-.51*v,p[1]+.4*swirl*v,z+.61*v],l*1.31,l,l*1.28,opacity*.71,dark*.89,0,.042)
 }
 // Broad, low smoke rising from different parts of the damaged site.
 for(let j=0;j<11;j++){
  const seed=876+116*w+j,theta=j*2.403,amp=.34+.66*rr(seed,2);
  const radius=scale*(27+48*amp),offset=scale*amp*91;
  let p=[x+offset*cos(theta)+7*sin(t*.021+j),y+offset*sin(theta)+8*cos(t*.017+j),17+8*cos(t*.024+seed)];
  let power=high*scale*smooth(35,134,age)*(.68+.45*exp(-age*.0016))*(.38+.35*rr(seed,11));
  ell(p,radius*1.47,radius*1.4,radius*1.07,power,.26,0,.04)
 }
}
// Carry the older, dark, high plume out of frame as it disperses.
function exhaust(w,t,q){
 const [x,y,start]=sources[w],age=t-start;
 if(age>661||age< -65)return;
 const {rr,ell}=q;
 const ramp=smooth(-65,9,age)*(1.-smooth(47,245,age));
 for(let j=-102;j<1;j++){
  const a=age-6.13*j;
  if(a<90||a>658)continue;
  const k=548578+w*825+j,d=(a-6.1)*(6.24+.42*sin(j*.18+.11*w));
  let s=(a-90)*.0046;
  let r=106+min(278,(a-90)*.61);
  let u=x+d*(.417+.06*sin(.084*j+w))+.57*r*(rr(k,6)-.51);
  let v=y-d*(.909+.032*cos(.2*j));
  let z=483+a*.29+r*.49*(rr(k,19)-.57);
  let a0=pulse(a,90,189,278,658)*(.34+.35*rr(k,2))*ramp/(1.+s*.48);
  ell([u,v,z],r*1.15,1.39*r,1.06*r,a0,.57-.23*smooth(95,542,a),0,.06)
 }
}
// WTC 2. These are centres of evolving envelopes, not the motion
// of a single particle. The dark fork wakes, a paler detached curl
// and the later rising banks above the roofs have distinct clocks.
// Compare the long Woolworth view, the open Hudson view and the
// second northeast view. Depth, obscured motion and dispersal are
// interpolated. No field is rotated toward a particular camera.
const southernLoft=[
 // Dark roll filling the upper channel for a few seconds after release.
 [[8.1,70,-92,297,17,18,23,0],[13,79,-96,306,30,36,32,.57],
  [18,93,-112,303,38,52,41,.93],[25,114,-126,294,50,55,46,.72],
  [33,136,-146,287,64,68,46,.56],[44,159,-189,298,73,75,59,.18],
  [73,234,-256,344,88,93,76,0]],
 // Detached shoulder by the upright. Drift is shared with the wake.
 [[12,65,-44,284,12,18,15,0],[16,71,-31,289,19,27,23,.36],
  [22,80,-16,298,30,38,33,.79],[29,89,-6,310,35,39,38,1],
  [38,91,2,315,51,56,49,.76],[51,100,1,319,60,61,54,.33],
  [70,115,-3,324,70,72,68,.16],[86,161,-18,338,89,94,74,0]],
 // The central curtain sinks and rolls away, leaving a temporary gap.
 [[11,79,-101,259,18,21,25,0],[16,85,-100,264,26,33,38,.74],
  [21,99,-108,273,32,39,54,.97],[29,114,-118,265,44,48,53,.89],
  [41,134,-141,247,52,48,65,.29],[65,176,-204,221,69,62,78,0]],
 // Sunlit fold crossing the lower half first.
 [[17,97,-80,113,23,34,33,0],[24,109,-73,157,32,43,52,.24],
  [34,126,-58,209,44,41,48,.88],[43,154,-52,228,58,54,49,1],
  [56,199,-54,230,71,68,51,.99],[66,236,-68,224,78,76,59,.99],
  [94,342,-143,249,118,102,69,.82],[127,437,-225,270,141,123,71,.49],
  [177,475,-344,364,174,175,96,.35],[268,676,-536,399,233,242,127,0]],
 // A second pale return grows above the lower roofs well after the
 // first one has moved on. Its top reaches the older smoke stream.
 [[34,74,-42,109,42,41,25,0],[58,74,-23,162,52,49,48,.43],
  [74,83,-16,220,56,60,58,.67],[93,96,-21,263,63,64,71,.82],
  [111,114,-18,288,67,67,81,.93],[134,142,-31,302,82,84,85,.98],
  [161,194,-63,308,87,97,91,.89],[187,246,-106,311,104,114,98,.84],
  [229,345,-189,336,138,140,109,.59],[321,486,-310,403,171,189,134,.26],
  [483,771,-520,497,276,260,175,0]],
 // Later pulses overtake the slower part of the ground cloud.
 [[86,136,-72,165,52,55,48,0],[110,164,-81,221,56,61,60,.46],
  [131,189,-103,266,67,71,73,.93],[154,209,-128,292,70,72,80,1],
  [177,260,-201,307,89,97,94,1],[205,343,-272,308,106,112,99,.84],
  [281,502,-405,359,137,165,109,.4],[411,701,-594,398,241,204,139,0]],
 [[139,67,-42,162,39,41,31,0],[168,83,-32,209,51,54,50,.36],
  [192,87,-29,265,65,67,61,.94],[214,100,-16,290,71,69,78,1],
  [255,181,-63,315,108,113,87,.94],[348,274,-143,370,142,167,104,.61],
  [512,568,-409,394,238,215,145,0]]
];

// The broad cloud reaching the streets and the columns left above it
// move independently. Centres are in site metres, with no lens terms.
// Each row is seconds from the selected onset, centre XYZ, two horizontal
// radii, a vertical radius and a relative optical weight. Tops are clipped
// in early close shots. Depth and the continuation into haze are estimates.
const columnPath=[
 // The upper column bends southeast and merges with the older plume.
 [[14,28,-12,380,50,51,65,0],[20,52,-29,394,60,67,76,.32],
  [26,79,-43,412,73,80,78,.76],[33.57,117,-72,459,96,99,87,1],
  [41,158,-98,490,126,124,99,1],[61,244,-164,533,158,164,119,1],
  [89,367,-245,583,201,210,143,.93],[120,512,-357,659,223,244,157,.88],
  [154,660,-476,714,231,248,153,.81],[207,806,-701,699,310,365,212,.43],
  [272,1040,-966,732,354,407,218,.14],[395,1445,-1395,786,420,475,255,0]],
 // Brighter intermediate collar below the upper plume.
 [[16,22,-10,287,43,50,60,0],[20,45,-14,296,47,51,62,.22],
  [25,66,-27,319,56,61,64,.72],[33.57,92,-47,331,83,84,69,1],
  [41,121,-71,341,97,102,76,1],[61,192,-132,358,125,121,86,.98],
  [89,286,-195,384,150,170,106,.9],[120,387,-240,415,169,195,96,.93],
  [154,482,-312,441,207,211,101,.82],[219,666,-520,479,260,265,161,.39],
  [315,903,-729,514,310,367,178,0]],
 // The waist stays narrow for longer than either rolling head.
 [[14,12,-4,218,44,45,102,0],[19,26,-10,231,43,42,95,.12],
  [24,43,-14,241,47,46,91,.58],[33.57,74,-32,238,66,67,109,1],
  [41,97,-48,245,68,71,98,1],[61,162,-86,252,89,99,95,.99],
  [89,214,-116,274,119,129,108,.94],[120,263,-158,303,155,166,107,.89],
  [154,322,-200,325,187,219,109,.75],[223,445,-269,364,214,243,130,.44],
  [331,599,-391,417,240,306,153,0]],
 // The lower column and the slowly rising western shoulder are distinct.
 [[15,7,-8,93,48,56,97,0],[21,12,-17,126,51,59,102,.7],
  [33.57,42,-29,143,76,74,93,1],[50,72,-44,152,90,95,111,.94],
  [82,110,-72,177,129,149,120,.9],[125,176,-129,212,164,182,133,.72],
  [172,240,-187,246,184,204,131,.66],[251,327,-251,255,216,234,144,.27],
  [369,460,-393,261,278,287,179,0]],
 [[18,-55,-12,117,63,52,73,0],[26,-70,-23,156,82,86,68,.71],
  [33.57,-69,-34,176,83,91,53,1],[49,-59,-49,194,90,103,67,.97],
  [67,-48,-76,213,99,133,94,.87],[86,-16,-93,241,118,141,119,.92],
  [115,38,-136,264,134,146,116,.84],[154,112,-175,291,156,173,117,.69],
  [226,203,-268,296,189,222,110,.43],[351,411,-410,321,278,288,141,0]]
];
// Angular motion slows as each head expands. The outer folds travel
// upward along the stem and back over the cap. Never integrate per frame.
function standingColumn(dt,i,w=1){
 const track=(w===1?columnPath:southernLoft)[i];
 if(!track)return null;
 if(dt<=track[0][0]||dt>=track[track.length-1][0])return null;
 const row=U.hermite(dt,track);
 return row[6]>.0003?row:null
}
function columns(w,time,q){
 const {ell,rr}=q,a=time-sources[w][2];
 const south=w===2,arr=south?southernLoft:columnPath;
 if(south?(a<=8.1||a>=512):(a<=14||a>=395))return;
 if(south){
  // Diffuse material trails across the gap long after the dense lead
  // has descended. Preserve separate drift near the upper smoke.
  const before=pulse(a,7.85,16,35,92),near=pulse(a,13,34,94,186);
  const z=clamp(a-11,0,81);
  // Rising folds meet the smoke in front of the older tower. At the
  // far side the stream lies higher and fans out into more diffuse haze.
  const link=pulse(a,10.,20.,31.,114.);
  if(link>.001){
   const tilt=clamp(a-18,0,82);
   ell([82+.78*tilt,-44-.61*tilt,359+tilt*.24],102+tilt*.72,101+tilt*.46,71,1.73*link,.62,0,.154);
   ell([141+tilt*1.48,-96-tilt,374+.43*tilt],91+tilt*.57,120+tilt,67+tilt*.46,2.26*link,.51,0,.13);
   ell([92,-10,331],71+tilt*.55,68+tilt*.48,97,1.06*link,.43,0,.113)
  }
  if(before>.001){
   ell([92+.61*z,-79-.43*z,308+z*.54],79+1.13*z,74+.83*z,58+z*.37,3.12*before,.49,0,.112);
   ell([117+.54*z,-31,266+.55*z],43+z,46+z*.7,63+z*.5,2.22*before,.25,0,.058)
  }
  // A curtain remains to the south of the standing roofline as
  // the lower bank spreads. Its upper end bends with the dark smoke.
  // These centres describe the visible envelope, not individual particles.
  const join=pulse(a,17,26,166,320);
  if(join>.001){
   const t=clamp(a-22,0,181);
   for(let j=0;j<5;j++){
    const u=j*.25;
    const x=45+u*81+t*(.34+u*.49);
    const y=-166-u*103-t*(.47+u*.77);
    const z=186+u*188+t*.21;
    const r=26+u*17+t*.3,h=54+u*19+t*.22;
    const v=(1.95+2.26*u)*join;
    ell([x,y,z],r,1.16*r,h,v,.282+u*.184,0,.089);
    for(let p=0;p<8;p++){
     const id=j*78+711+p,theta=p*2.39+t*.007,scale=.31+.3*rr(id,4);
     ell([x+.7*r*cos(theta),y+.68*r*sin(theta),z+h*(rr(id,5)-.5)],
      r*scale,r*scale*1.03,h*scale,1.4*v,.22+u*.24,0,.09)
    }
   }
  }
  if(near>.001){
   ell([126+1.13*z,-136-.53*z,418+.28*z],95+z,91+z,61+z*.47,
    3.21*pulse(a,24.,53.,124.,186.),.61,0,.087);
   ell([91,28,270],75,87,93,1.57*near,.201,0,.029);
   ell([31,32,290],63,54,109,.48*pulse(a,16,28,54,112),.14,0,.033);
   ell([66+z*.52,-86,372-.37*z],83+z,86+z*.73,69,2.61*near,.459,0,.102)
  }
 }
 for(let i=0;i<arr.length;i++){
  const row=standingColumn(a,i,w);if(!row)continue;
  const [x,y,z,u,v,h,p]=row;
  const sm=south?[.5,.264,.233,.078,.101,.054,.043][i]:[.387,.164,.161,.121,.315][i];
  const dk=south?[.128,.053,.061,.019,.022,.016,.012][i]:[.105,.06,.067,.048,.142][i];
  const weight=(south?[4.33,1.41,3.04,8.14,5.38,5.41,6.88][i]:[5.01,6.24,7.91,5.06,5.66][i])*p;
  const size=i===2?(south?.605:.48):.692,phase=(south?2.12:1.63)*Math.log1p((a-(south?8:14))/21);
  ell([x,y,z],u,v,h,weight,sm,0,dk);
  if(south){
   // Bridge the staggered curls without making them a rigid column.
   ell([x-.26*u,y+.06*v,z-h*.49],1.36*u,v*1.22,1.44*h,weight*.39,sm+.056,0,dk);
   ell([x+.2*u,y-.31*v,z-h*.8],1.18*u,v*1.47,1.33*h,weight*.37,sm,0,dk)
  }
  // Coherent large rolls. Smaller folds share the parent's movement
  // but shear and move along a different part of its rim.
  const count=i===2?15:22;
  for(let j=0;j<count;j++){
   const k=(south?5722:71911)+i*181+j*53,b=2.4*j+.36*rr(k,8)+.28*phase;
   const angle=(j+.5)*1.979+phase*(.76+.24*rr(k,6));
   const s=sin(angle),c=cos(angle),radius=size*(.64+.56*rr(k,2));
   const f=(i===2&&!south?.635:.728)+.065*sin(b*2.3)+.12*c,wide=.61+.38*cos(s*1.61);
   const ax=cos(b),ay=sin(b);
   const xx=x+u*ax*wide*f,yy=y+v*ay*wide*f,zz=z+h*s*.657;
   const r=u*radius*.84,l=v*radius*.807,m=h*radius*.91;
   const soot=clamp(sm+.135*rr(k,7)-.097-.052*ax,.031,.68);
   ell([xx,yy,zz],r,l,m,weight*.76,soot,0,dk);
   for(let n=0;n<4;n++){
    const seed=k*7+n,arc=angle+1.57*n+phase*.83;
    const theta=b+sin(arc*.84+k)*1.23,ri=.36+.31*rr(seed,7);
    const fl=.62+.20*cos(arc);
    ell([xx+r*fl*cos(theta),yy+l*fl*sin(theta),zz+m*.69*sin(arc)],
     r*ri,l*ri,m*ri*1.11,weight*(.29+.45*rr(seed,4)),soot*.84,0,dk)
   }
  }
 }
}
U.standingColumn=standingColumn;


function districtAir(t,o,q){
 if(o.clouds&&!o.isolate){columns(1,t,q);columns(2,t,q)}
 if(o.isolate||t<C2+8.55||o.rollingDust===false)return;
 if(o.smoke&&o.siteSmoke){exhaust(1,t,q);exhaust(2,t,q)}
 for(let w of [2,1,7]){
  if(t<sources[w][2]+8.55)continue;
  if(w===7&&(!o.seven||!o.sevenDust))continue;
  if(o.smoke&&o.siteSmoke&&t>sources[w][2]+24)downstream(w,t,q);
  if(!o.clouds)continue;
  roll(w,t,q);if(o.siteSmoke||w===7)loft(w,t,q)
 }
}
U.districtAir=districtAir;
U.dustFront={front,arrival,outline,twins,seven,sources,lanes}
})(SiteStudy);
