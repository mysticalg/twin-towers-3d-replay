/* Overlapping late plumes. The rising crown and descending curtains are
   different flows. The source frames constrain apparent positions only. */
((U)=>{
'use strict';
const {mn,mx,abs,exp,sin,cos,mix,smooth,clamp,pulse,hermite,random,southSpan:R}=U;
const rr=(i,n=0)=>random(Math.imul(671,i)+n*179+420181);
const ss=smooth;
const upturn=[
 [13.7,114,-121,55,6],[15.5,123,-125,78,14],[18.55,144,-129,102,27],
 [21.35,164,-130,110,31],[23.22,179,-147.2,127.6,33],[24.11,189,-162.8,130,34],
 [24.65,195,-169.3,129,35.5],[25.1,201,-181,131.5,36.4],[25.82,209,-192.7,130.3,38.1],
 [26.42,216,-202,129.4,40.3],[29.2,236,-224,130.6,48],[34.8,270,-261,108,67],[48,326,-319,70,87]];
function crest(t){const [x,y,z,r]=hermite(t,upturn);return [x,y,z+1.04*r]}
function rising(t,o,kit){
 if(t<8||t>48||!o.clouds)return;
 const {ell}=kit;
 const fog=(1-.985*(o.thinBank?1:0))*(o.wakeFocus?ss(36,48.7,t):1);
 function lump(id,x,y,z,r,s,dark,n=8,w=1,h=1,sw=.38){
  if(s<.008||r<1)return;
  const local=t-23.5;
  ell([x,y,z],r*w,r,r*h,s,dark,0,dark*.13);
  for(let i=0;i<n;i++){
   const m=id*93+i,k=rr(m,1);
   const a=2.405*i+id*1.186+.078*local;
   const e=.35+.52*rr(m,2),rise=-1.02+rr(m,5)*2.17+sw*local;
   const k1=.34+.91*abs(cos(rise));
   const px=x+r*e*w*cos(a)*k1,py=y+r*e*sin(a)*k1,pz=z+.72*h*r*sin(rise);
   const b=(.29+.22*k)*r;
   ell([px,py,pz],b,b*1.11,b*1.14,s*(.37+.54*rr(m,7)),dark*(.54+.54*k));
   if(i%3===1)ell([px+.4*b,py-.24*b,pz+.74*b],b*.53,b*.6,b*.52,s*.43,dark*.82)
  }
 }
 const rear=pulse(t,10.37,16.82,26.3,38.7)*fog*.74;
 if(rear>.001){
  // Sootier material behind the moving tears. Let it drift past the core.
  const d=t-23.23;
  const back=[
   [23,-124,252,42,.43],[38,-99,213,34,.28],[32,-65,218,36,.37],
   [29,-39,260,26,.46],[29,-81,316,65,.45],[66,-103,342,51,.38],
   [59,-101,280,24,.22],[51,-134,276,28,.24],[77,-109,261,25,.3],
   [47,-75,180,36,.13],[73,-125,163,36,.13]
  ];
  for(let j=0;j<back.length;j++){
   const [x,y,z,r,shade]=back[j];
   const wind=mx(-9,mn(11,d));
   lump(370+j,x+wind*1.89,y-wind*2.23,z-3.02*wind,r,2.21*rear,shade,7,1.14,1.32,.21)
  }
  // A crown of dust banks over the upper ends and then runs down.
  for(let i=0;i<6;i++){
   const v=i-2.5;
   lump(612+i,84.9+v+1.7*d,-111.8+v*11-2.3*d,254.1-4.56*d+.87*v*v,14.8+2*sin(1.5*i+d*.31),1.2*rear,.24,8,1.14,1.41,.36);
   lump(634+i,98.7+v+.88*d,-118+v*7-1.1*d,176.1+.73*d+.41*v*v,19.6+3*cos(i+d*.57),1.7*rear,.101,9,1.23,1.37,.73)
  }
  // The narrow pale and shaded streaks either side of upright A. A small
  // amount of air spans the gap, so the framing never reads as a cut-out.
  const stacks=[[69,-139,20.6,.22,1.73],[67,-122,15.3,.14,2.11],
    [79,-119.4,9.6,.048,2.15],[83,-105,6.45,.105,1.16],[86,-93,10.6,.27,1.21],
    [75,-65,14.6,.21,.64],[65,-41,19,.12,.56],[92,-114,24,.18,.171],
    [67,-100,31,.18,.26],[71,-64,46,.16,.17],[43,-120,29,.24,1.26],
    [58,-164,19,.54,1.46],[71,-158,23,.42,1.29],
    [67,-91,22,.18,.504],[56,-73,26,.22,.53],
    [86,-86,18,.072,.19],[91,-67,24,.072,.23],[82,-51,23,.079,.257]];
  for(let i=0;i<stacks.length;i++){
   const [x,y,r,shade,opacity]=stacks[i];
   const local=d*(i<3?1.56:1.18);
   for(let j=0;j<12;j++){
    const id=200*i+j;
    const h=143+14.2*j-4.6*d,mag=1+.55*ss(237,293,h)+.29*(1-ss(163,217,h));
    const gap=ss(167,196,h)*(1-ss(234,253,h));
    const dx=3.6*sin(i*.67+j*.913-d*.21)+1.44*cos(.4*d-j);
    const dy=2.8*cos(j*.538+d*.23+i)+.12*(h-204);
    const k=r*(.86+.32*rr(id,1))*mag;
    const a=opacity*rear*(.75+.31*rr(id,9))*(1-gap*(i>=3&&i<11?.915:i>=13?.79:.25));
    ell([x+local+dx,y-.68*local+dy,h],k*1.02,k,k*1.4+9,a,shade);
    if(i<6){
     ell([x+local+dx+.56*k,y-.68*local+dy-.31*k,h+4.7],.7*k,.73*k,1.09*k,a*.54,shade*.65)
    }
   }
  }
 }
 const up=pulse(t,13.7,17.8,27.88,47.82)*fog;
 if(up>.0001){
  const d=t-23.22,[x,y,z,r]=hermite(t,upturn);
  // Two ridgelines overlap in the 14 Wall Street view. The lower one turns
  // over the top of the larger return as it moves down the street.
  const side=clamp(d,-4.1,6.24);
  const line=[
   [x,y,z,r,1,.11],[x-8,y+27+3.11*side,z+5.3-side*3.43,r*.97,.98,.067],
   [x-21,y+57+5.61*side,z+2.1-side*2.63,r*.93,.83,.126],
   [x-25,y-15+2.18*side,z-4.32,r*.87,.9,.145],
   [x-43,y+12+2.91*side,z+9.31-side*2.61,r*.92,.82,.11],
   [x-44,y+36+3.28*side,z-2.73,r*1.21,.84,.11],
   [x+3,y-2,z-36,r*1.22,.94,.233],[x+13,y-8,z-61,r*1.14,.92,.194],
   [x-15,y+56,z-43,r*1.44,.79,.11],[x-31,y-31,z-18,r*.84,.79,.22],
   [x-23,y-45,z-48,r*.86,.96,.32],[x-29,y-78,z-47,r*.82,.85,.088],
   [x-19,y-91,z-63,r*1.19,.87,.156],[x-30,y+13,z-93,r*1.94,.91,.19]
  ];
  for(let i=0;i<line.length;i++){
   const [a,b,c,s,g,dark]=line[i];
   lump(180+i,a,b,c,s,up*g*2.42,dark,i<6?17:8,.99,1.01,.28)
  }
  // Overturning scallops, each with a narrower leading wisp.
  for(let i=0;i<21;i++){
   const along=i/20,h=(along-.5)*1.44,spin=h*2.53+.37*d;
   const r1=r*(.23+.13*rr(i,9)),dz=.63+.35*sin(spin);
   const ax=x+r*(.21+.8*cos(spin))+.67*r1*sin(8*h);
   const ay=y+r*h*1.54-.5*r1*cos(1.74*spin);
   const az=z+r*(dz-.25-.66*h*h)+.46*r1*rr(i,11);
   lump(98+i,ax,ay,az,r1,up*1.5,.041+.126*rr(i,43),5,1.11,1.29,.64)
  }
 }
 const footing=pulse(t,14.61,16.2,19.96,27.1)*fog;
 if(footing>0){
  // Contact vortices share the estimated ground positions. No separate
  // ground strike or exact landing is inferred from the recorded view.
  const d=t-R.hit;
  for(let j=0;j<5;j++){
   const delay=[0,.19,.51,.98,.63][j],q=d-delay;
   if(q<0)continue;
   const p=R.surface(R.axes(R.hit+delay),[-20,-9,-1,19,26][j],0);
   const r=mx(1,3+5.36*q);
   lump(250+j,p[0]+3.63*q,p[1]-2.87*q,2+q*(6.42-.16*q),r,ss(0,.39,q)*footing*2.52,.212,7,1.21,1.18,.51)
  }
 }
}
Object.assign(R,{rising,risePoint:crest});
})(SiteStudy);
