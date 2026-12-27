/* WTC 2. Each plume is released into site coordinates at the instant
   the corresponding member passed through it. No view-space smoke cards. */
((U)=>{
'use strict';
const {mn,mx,abs,sin,cos,exp,add,scale,unit,mix,smooth,clamp,random,southSpan:R}=U;
const {offset,surface}=R;
const ss=smooth,rr=(i,n=0)=>random(Math.imul(479,i)+n*173+531821);
const fall=(a,b,t)=>1-ss(a,b,t);
const win=(a,b,c,d,t)=>ss(a,b,t)*fall(c,d,t);
const dim=(t,o)=>o.thinBank?win(.4,2.9,38,61,t):0;
function southBank(t,o,put){
 if(t<.4||t>61)return put;
 const isolate=o.wakeFocus?win(2.9,4.31,36.,49.6,t):0;
 const strip=dim(t,o),edge=win(4.09,6.8,16,29,t),late=win(13.1,21.7,26.8,40,t);
 // Avoid counting the old radial lobe and the new ribbed edge twice.
 // The upper front keeps receding even where pieces have already gone by.
 const x0=106+8.8*clamp(t-5.4,0,5.6);
 if(isolate+strip+edge+late===0)return put;
 return (x,y,z,rx,ry,rz,d,sm=0,fl=0,dk=0,jet=false)=>{
  if(y>80+ry||x< -163-rx||z>575+rz||fl>.2)return put(x,y,z,rx,ry,rz,d,sm,fl,dk,jet);
  let scale=1;
  const touch=ss(40,105,z+rz*.65);
  if(edge>0&&x+rx>60&&y-ry< -48&&z+rz>34){
   const outer=ss(x0-36,x0+16,x+.64*rx)*fall(-112,-64,y-.42*ry);
   const side=ss(81,132,x+.5*rx)*fall(-146,-99,y-.51*ry);
   const wedge=mx(outer,side)*ss(28,145,z+.51*rz)*fall(318,390,z-.4*rz);
   scale*=1-.999*edge*wedge
  }
  if(late>0&&z+rz>58){
   // Upper dust is in descending streaks and a trailing column at this time.
   const fan=ss(34,73,x+.61*rx)*fall(-104,-32,y-.39*ry);
   const crown=ss(85,189,z+.68*rz)*fall(341,464,z-.2*rz);
   scale*=1-late*(.86+.139*fan)*crown
  }
  // Pull back the former, almost uniform southeast curtain behind the
  // measured crests. The same release remains when seen from the back.
  if(z>135&&z<438&&x>39&&y<-28&&edge>0&&!jet){
   const here=ss(84,142,x+.64*rx)*fall(-98,-41,y-.45*ry);
   const height=ss(168,257,z)*fall(339,429,z);
   const recede=here*height*edge*fall(11.7,19.6,t);
   scale*=1-.89*recede;
   x-=18.82*recede;y+=4.71*recede
  }
  if(isolate>0)scale*=1.-isolate*fall(345,390,z-rz*.52);
  if(strip>0&&!jet)scale*=1-strip*(.968+.025*touch);
  if(d*scale>.00004)put(x,y,z,rx,ry,rz,d*scale,sm,fl,dk,jet)
 }
}
function southAir(t,o,kit){
 if(t<0||t>61)return;
 R.flow(t,o,kit);
 R.spill(t,o,kit);
 R.shafts?.(t,o,kit);
 if(!o.wakeFocus)R.rising?.(t,o,kit)
}
Object.assign(U,{southAir,southBank});
})(SiteStudy);
