/* South Tower • positions in the lower tower's site coordinates (metres).
   The two-view constraint is ONE moving contrast feature, not an identification
   or a rigid-body solution. See docs/south-span.md and data/south-edge.csv.
   Evaluate from the clock on every seek. The view never enters these functions. */
((U)=>{
'use strict';
const {S,H,mn,mx,abs,cos,sin,exp,clamp,mix,smooth,hermite,random,add,scale,unit,cross}=U;
const [cx,cy]=S.centre[2],E=cx+H,pitch=1.016,top=81,bottom=48,K=top-bottom;
const level=k=>S.z[2][top-k];
const start=4.14,origin=[E,cy-20*pitch,level(0)],a=7.574233333333334,b=8.775433333333334,tc=8.174833333333334;
const p0=[153.776325,-132.537121,276.421796],v0=[17.404693,-5.045064,-20.432815],acc=[-2.3,.1,-7.9];
function observed(t){
 const d=t-tc;
 return add(add(p0,v0,d),acc,.5*d*d)
}
function rate(t){return add(v0,acc,t-tc)}
const begin=observed(a),enter=rate(a),end=observed(b),exit=rate(b);
function free(p,v,d,r){
 // Linear air resistance relative to the same background wind as the upper tiles.
 const l=-r*Math.expm1(-d/r);
 return add(add(p,v,l),[1.67,-2.48,-9.81*r],d-l)
}
const drag=9.5;
function edge(t){
 if(t<a){
  const u=clamp((t-start)/(a-start));
  return origin.map((v,i)=>{
   const f=(a-start)*enter[i]/(begin[i]-v);
   // A power curve avoids a small upward step on the way into the measured fall.
   return mix(v,begin[i],f>3?u**f:u*u*(3-2*u)+f*u*u*(u-1))
  })
 }
 if(t<=b)return observed(t);
 return free(end,exit,t-b,drag)
}
function contact(fn,l,h){
 for(let k=0;k<26;k++){
  const middle=.5*(l+h);
  if(fn(middle)>0)l=middle;else h=middle
 }
 return .5*(l+h)
}
const hit=contact(t=>edge(t)[2]-.64,13,17),ground=edge(hit);
const offset=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
function lead(t){
 if(t<=hit)return edge(t);
 // Bounded horizontal slide after first contact. Contact and runout are estimates.
 const d=t-hit;
 return offset(ground,1.28*(-Math.expm1(-d/.17)),-.45*(-Math.expm1(-d/.15)),
               2.8*d*exp(-5.7*d)*sin(15*d))
}
// Approximate the rendered roof footprints, including the changing roof heights.
// A thin transition lets the longer members fold over the parapets.
function deck(x,y,t){
 let roof=.28;
 if(x>=102&&x<201&&y>-143&&y<-40){
  const s=mx(mn(x-104,199-x,y+133,-90-y),mn(x-104,165-x,y+141,-90-y),mn(x-131,177-x,y+92,-42-y));
  roof=mx(roof,.28+36*(1-.59*smooth(8,15,t))*smooth(-2,0,s))
 }
 if(x>-21&&x<29&&y>=-147&&y<-36){
  const east=mn(1.7+.02*(-y-38)+.42*mx(0,-y-77),18+.25*(-y-113));
  const west=mx(-18,-18+.324*(-y-83),-6+.44*(-y-120));
  const s=mn(east-x,x-west,y+145,-38-y);
  roof=mx(roof,.28+73*(1-.36*smooth(8,15,t)-.55*smooth(1763+9,1763+16,t))*smooth(-2,0,s))
 }
 return roof
}
// Estimate the orientation of the visible tips from their horizontal throw.
 // This curve provides tangents for the upper panel only. Its continuation
 // below the break is a mathematical reference, never a connecting member.
const L=level(0)-level(K),reach=Array.from({length:K+1},(_,k)=>level(0)-level(k));
function aim(t){
 const p=edge(t),x=p[0]-origin[0],y=origin[1]-p[1],h=Math.hypot(x,y);
 const yaw=h<1e-6?0:Math.atan2(y,x);
 let angle=Math.asin(clamp(h/L)),bend=1.58*angle;
 for(let i=0;i<4&&angle>1e-5;i++){
  angle=Math.asin(clamp(h/L*(.5*bend)/sin(.5*bend)));bend=angle*1.58
 }
 return [angle,bend,yaw]
}
const release=9.14;
const fold=[[release-.18,...aim(release-.18)],[release,...aim(release)],[10,.83,.98,.214],
 [11.5,1.156,.82,.248],[12.74,1.486,.64,.262],[14,1.817,.54,.274],
 [hit,2.037,.47,.28],[15.76,1.99,.64,.255],[16.55,1.97,.66,.249]];
// R27 two exposed three-rib heads, f34649–34702. The two tracks constrain
// screen motion. Depth is a separate assumption near the L430/R5214 feature.
// The observed pitch suggests about nine bays between the two head centres.
const firstRib=233*1001/30000,lastRib=286*1001/30000;
const vblend=(a,b,x)=>[mix(a[0],b[0],x),mix(a[1],b[1],x),mix(a[2],b[2],x)];
function crest(t){
 const w=smooth(6.14,firstRib,t)*(1-smooth(lastRib,11.81,t));
 if(w===0)return null;
 const d=t-8.641966666666667;
 // Limit extrapolation smoothly at both ends, preserving the measured tangents.
 const s=d<-.88?-.88-.35*Math.tanh((-d-.88)/.35):d>.91?.91+.45*Math.tanh((d-.91)/.45):d;
 function poly(a,b,c,x=0){return a+s*(b+s*(c+s*x))}
 const delta=[poly(3.41546265,2.16648241,-.80455179,.15950570),
  poly(2.65717313,1.36554382,-.28923537,-.12146694),poly(1.39036793,1.18319946,-.75555224,.46771367)];
 const u=unit([poly(.11903039,.09411248,-.0063535),poly(.97988881,-.0019817,-.00970645),poly(.16013248,-.05184871,.02706895)]);
 const y=[poly(.58118493,-.09020078,.04766904),poly(-.19915413,-.01884753,-.00700006),poly(.78864188,.06589731,-.04488344)];
 const f=unit(cross(cross(u,y),u)),a=add(observed(t),delta);
 return {a,b:add(a,u,9*pitch),u,f,w,top:add(a,u,-3*pitch)}
}
function axes(t){
 t=mn(t,16.78);
 const [ang,bend,yaw]=t<=release?aim(t):hermite(t,fold);
 const part=smooth(7.07,12.78,t),twist=smooth(5.1,11.83,t);
 const chains=[[],[],[]],rib=crest(t);
 // The three upper tongues turn at different rates. Sample this guide
 // for the shape of the fork above the transverse split only.
 function step(k,side){
  const u=(reach[k]+reach[k+1])/(2*L),open=part*clamp((.625-u)/.36);
  const q=ang+(.5-u)*bend+.021*twist*sin(14*u+.21*t);
  const tilt=q-(side===1?.29:side===2?.49:0)*open;
  const az=yaw-(side===1?.14:side===2?.32:0)*open;
  const dir=[cos(az)*sin(tilt),-sin(az)*sin(tilt),cos(tilt)];
  if(!rib||side!==0)return dir;
  return unit(vblend(dir,rib.f,rib.w*(1-smooth(.118,.349,u))))
 }
 const p=chains[0];
 p[0]=rib?vblend(lead(t),rib.top,rib.w):lead(t);
 // After contact the fold continues down the length, rather than
 // translating the entire sheet through the ground with the tip.
 const timer=mx(0,t-hit);
 const chord=[];
 for(let k=0;k<K;k++){
  const dir=step(k,0);
  chord.push(dir);p[k+1]=add(p[k],dir,reach[k]-reach[k+1])
 }
 if(rib&&t<11.4){
  // Bound the curvature of the guide well below the sighted area.
  // Actual lower strips have independent positions and orientations.
  const fade=1-smooth(9.45,11.4,t),aimX=mix(p[K][0],E+.18,fade),aimY=mix(p[K][1],origin[1],fade);
  let u=0,v=0;
  for(let pass=0;pass<5;pass++){
   let dx=p[K][0]-aimX,dy=p[K][1]-aimY;
   if(dx*dx+dy*dy<.00001)break;
   let w=0,y=0,m=0;
   for(let k=7;k<K;k++){
    const f=chord[k],z=smooth(7,13,k)*(reach[k+1]-reach[k]);
    w+=(1-f[0]*f[0])*z;y+=(1-f[1]*f[1])*z;m-=f[0]*f[1]*z
   }
   const den=mx(8,w*y-m*m);
   u+=clamp((y*dx-m*dy)/den,-.21,.21);
   v+=clamp((w*dy-m*dx)/den,-.21,.21);
   for(let k=7;k<K;k++){
    const w=smooth(7,13,k),q=unit(offset(chord[k],u*w,v*w,0));
    p[k+1]=add(p[k],q,reach[k]-reach[k+1])
   }
  }
 }
 for(let s=1;s<3;s++){
  const a=chains[s];a[K]=p[K];
  for(let k=K-1;k>=0;k--)a[k]=add(a[k+1],step(k,s),reach[k+1]-reach[k])
 }
 const nodes=chains.map((a,s)=>a.map((v,k)=>{
  const u=reach[k]/L,f=unit(add(a[mx(k-1,0)],a[mn(k+1,K)],-1));
  const normal=unit(cross([sin(yaw),cos(yaw),0],f)),across=cross(f,normal);
  const tear=part*clamp((.63-u)/.42),tw=(.078*sin(5.2*u+.21*t)+.12*(1-u))*twist+tear*(s===2?-.39:s===1?.17:.15);
  let side=add(scale(across,cos(tw)),normal,sin(tw));
  if(rib&&s===0)side=unit(vblend(side,rib.u,rib.w*(1-smooth(.108,.413,u))));
  const out=cross(side,f);
  const sink=timer*mx(0,46+19*u)*(u**.53+(1-u)*(s===2?.88:s===1?.52:.08));
  return {v:offset(v,0,0,-sink),side,out,tear}
 }));
 return {nodes,part,twist,t,rib}
}
function coord(g,j,k,side=j< -4?0:j<6?1:2){
 const {v,side:u,out:n,tear}=g.nodes[side][k],{t,twist}=g;
 const d=(j+20)*pitch,dx=j+20;
 // Curl the two free edges back. Retain a dark split between adjacent strips.
 const curl=twist*(.18*sin(.29*dx+.38*k)+.37*sin(.15*dx-.08*k))*mn(1,abs(dx)/5)
       +tear*(side===2?.014*(j-14)**2:side===0?-.015*(j+20)**2:.025*j*j);
 const uneven=curl*(1-(side===0&&g.rib?g.rib.w*(1-smooth(0,4,k)):0));
 let x=v[0]+d*u[0]+uneven*n[0],y=v[1]+d*u[1]+uneven*n[1],z=v[2]+d*u[2]+uneven*n[2];
 const drag=mx(0,t-hit);
 if(t>12.5){
  const crush=1-smooth(.01,7,z),seat=deck(x,y,t);
  const pile=(.2+1.35*abs(sin(k*.77+j*.12))+.47*cos(j*1.4+k))*(.26+.74*smooth(0,6,k));
  x+=crush*mn(1,drag*3,abs(dx)) *(.42*sin(.43*k+.61*j)+.34*sin(.18*j));
  y+=crush*mn(1,drag*3,abs(dx)) *.49*cos(.39*k+.1*j);
  z=mx(z,seat+mx(0,pile),j===-20&&k===0?lead(t)[2]:0)
 }
 return [x,y,z]
}
// Independent torn mid-strip. Its end separates at the interrupted crossband.
const tearAt=8.23,km=13;
function sample(g,j,k,side){
 const m=clamp(k,0,K),lo=Math.floor(m),hi=mn(K,lo+1);
 const p=coord(g,j,lo,side);
 return m===lo?p:add(p,add(coord(g,j,hi,side),p,-1),m-lo)
}
const at=t=>sample(axes(t),0,6,1),stripStart=at(tearAt),stripV=scale(add(at(tearAt+.001),at(tearAt-.001),-1),500);
const stripBasis=axes(tearAt);
function rotate(p,axis,angle){
 const c=cos(angle),s=sin(angle),d=(p[0]*axis[0]+p[1]*axis[1]+p[2]*axis[2])*(1-c);
 return add(add(scale(p,c),cross(axis,p),s),axis,d)
}
const spin=unit([.18,-.75,.62]);
const centre=t=>free(stripStart,stripV,clamp(t-tearAt,0,8),6.2);
function torn(g,j,k){
 if(g.t<tearAt)return sample(g,j,k,1);
 const d=clamp(g.t-tearAt,0,7.62),r=.61*(d-.37*(-Math.expm1(-d/.37)));
 const q=rotate(add(sample(stripBasis,j,k,1),stripStart,-1),spin,r);
 const p=add(centre(g.t),q);
 if(p[2]<26)p[2]=mx(deck(p[0],p[1],g.t)+1.34+.84*sin(k*.94),p[2]);
 return p
}
// The transfer from the intact east wall follows a descending tear. This
// transition is estimated. Keep the original node at the join and ease out
// of the restraint before the visible upper ends enter their measured path.
function unzip(t){
 const d=mx(0,t-start);
 return d*(21.78+1.052*d)+6.89*smooth(5.76,6.31,t)*(1-smooth(6.74,8.63,t))
}
function seam(g,j){
 const group=Math.floor((j+28)/3),depth=unzip(g.t);
 return 304.44-depth+(3.46*sin(group*.79)+2.36*sin(group*1.976))*smooth(0,17,depth)
}
function datum(k){
 const i=clamp(Math.floor(k),0,K);
 return i===K?level(i):mix(level(i),level(i+1),k-i)
}
// The upper fork pulls completely free across its width. Each side of
// the cut has its own endpoint. No connection or impulse is established
// by the film. The split height, instant and hidden motion are estimated.
const split=6.31;
const sideOf=j=>j< -4?0:j<6?1:2;
function upper(g,j,k,s=sideOf(j)){
 const p=s===1&&k<=km?torn(g,j,k):sample(g,j,k,s);
 const q=U.southSpan?.displaced?.(g,j,k,s,p)||p;
 const t=g.t;
 if(t>10.64)return q;
 const z=datum(k),dist=z-seam(g,j);
 const release=smooth(split,split+.82,t);
 const w=mix(smooth(0,36,dist)*smooth(0,4.71,km-k),1,release);
 let r=w>=1?q:[mix(E,q[0],w),mix(cy+j*pitch,q[1],w),mix(z,q[2],w)];
 // The broken underside follows a shorter, steeper arc as it clears.
 // Rotate about the top bands. The measured ends stay on their tracks.
 if(k>3.01&&release>0){
  const swing=release*(1-smooth(s===1?7.32:8.35,s===1?8.21:10.62,t));
  if(swing>.00001){
   const a=upper(g,j,3,s);
   r=add(a,rotate(add(r,a,-1),g.nodes[s][3].side,-(.317-.043*s)*swing))
  }
 }
 return r
}
// The lower part moves on a shorter path, with no reference to the
// position, pitch or velocity of the fork once the two have parted.
function lowerPose(g,s){
 if(!g.low)g.low=[];
 if(g.low[s])return g.low[s];
 const t=g.t,delay=s===0?0:s===1?.23:.41;
 const d=mx(0,t-split-delay),release=mx(0,t-9.04-delay*.49);
 const turn=d-.73*(-Math.expm1(-d/.73)),flight=release-.28*(-Math.expm1(-release/.28));
 const bend=1-Math.exp(-.28*turn),fling=smooth(9.24,14.89,t);
 const A=(.37+.034*s)*bend+(.43-.047*s)*fling;
 const psi=(s===0?-.21:s===1?.047:.28)*bend,roll=(s-1)*.29*fling;
 const axis=[sin(A)*cos(psi),sin(A)*sin(psi),cos(A)];
 const side=rotate([-sin(psi),cos(psi),0],axis,roll);
 const out=cross(side,axis);
 const x=E+flight*(2.32+.52*s),y=cy+(s===0?-16.5:s===1?.5:17)*pitch+(s-1)*flight*.77;
 const sink=mx(0,t-8.72-.33*delay);
 const drop=9.81*9.31*(sink+9.31*Math.expm1(-sink/9.31));
 const o=[x,y,level(K)-drop-12.7*flight];
 return g.low[s]={axis,side,out,o,bend,fling}
}
function lower(g,j,k,s=sideOf(j)){
 const v=lowerPose(g,s),{axis,side,out,o,bend,fling}=v;
 const z=datum(k),h=z-level(K),f=h/(level(km)-level(K));
 const u=(j-(s===0?-16.5:s===1?.5:17))*pitch;
 const deflect=bend*(2.3*sin(f*Math.PI)+.0154*u*u+.27*sin(.49*k+j*.54));
 const a=add(add(add(o,axis,h),side,u),out,deflect);
 const t=g.t;
 const w=smooth(0,17.8,z-seam(g,j));
 const x=mix(E,a[0],w),y=mix(cy+j*pitch,a[1],w);
 const dz=mix(z,a[2],w);
 const ground=deck(x,y,t);
 const layer=.31+abs(.74*sin(.986*k+j*.52)+.23*cos(2.*j));
 return [x,y,mx(ground+layer,dz)]
}
function surface(g,j,k,s=sideOf(j)){
 return k<km?upper(g,j,k,s):lower(g,j,k,s)
}
function show(o){return o.towers&&(!o.isolate||o.inspect===2)&&!(o.cutaway&&o.inspect===2)&&!o.slice}
function active(o){return show(o)&&o.debris&&o.illustrated&&o.peel!==false}
U.southSpan={cx,cy,E,pitch,start,release,a,b,tc,hit,ground,lead,edge,rate,level,K,km,axes,sample,coord,show,active,
 firstRib,lastRib,crest,observed,origin,free,contact,offset,deck,rotate,torn,surface,unzip,seam,datum,tearAt,split,upper,lower,lowerPose};
})(SiteStudy);
