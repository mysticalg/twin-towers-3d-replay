// The small falling edge to the left of the upright in Main & Ballou.
// Distances are metres in site coordinates. Only the rim is triangulated.
// For the darker marks, one folded return is a convenient proxy. The
// number of pieces, their depth, the earlier motion and the seat are open.
const EastWake=(()=>{
 const {plus,blend,scale,cross}=FieldParts;
 const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
 const ramp=(t,a,b)=>ease((t-a)/(b-a));
 // Rims from seven views. The last column is the estimated full width.
 const rims=[[376,40,36,266,3],[394,44,39,264.5,4.2],
  [412,47.07,42.22,259.35,7.2],[426,48.58,43.69,254.07,9.8],
  [440,51.52,46.22,247.97,12.8],[454,54.86,47.65,240.35,16.4],
  [468,57.63,48.54,231.44,21.3],[484,61,50,220,26],
  [500,64,51.6,207,30],[540,72,53,168,37],[584,78,55,112,41]];
 const rim=t=>knot(rims,t);
 // One possible seat just inside the NE corner, below floor 71.
 // The first resolved interval is 405..471. A gravity fit to that
 // interval passes close to this corner, but its continuation *back*
 // through the dust is poorly constrained. Ease out with the bank and
 // allow the end to roll over before the first measured descent.
 const home=[30.48,29.464,263.1507];
 const path=[[222,...home],[260,31.6,30.3,262.3],[323,35,33,260],
  [367,38.8,36.8,258.3],[392,42.4,40,257.55],
  [405,45.76,42.49,256.69],[412,47.86,43.76,255.19],[426,51.8,46.4,250.06],
  [440,55.38,49.14,242.06],[454,58.63,51.98,231.21],[468,61.54,54.93,217.53],
  [475,62.86,56.44,209.63],[482,64.15,57.96,201.21]];
 // Inferred runout with linear drag. The projecting leg turns flat
 // at first contact. Its length is preserved even under the bank.
 const drop=s=>{const u=-Math.expm1(-.069*s)/.069;return [u,36.43*u+9.81*(s-u)/.069]};
 let a=0,b=8;
 for(let j=0;j<40;j++){let mid=(a+b)*.5;if(drop(mid)[1]<209.63-.75)a=mid;else b=mid}
 const touch=475+30*b;
 function head(t){
  if(t<=222)return home.slice();
  if(t<=475)return knot(path,t<247?222+(t-222)*ramp(t,222,247):t);
  const [s,h]=drop((Math.min(t,touch)-475)/30);
  const skid=1-Math.exp(-Math.max(0,t-touch)/12.);
  return [62.86+5.54*s+1.87*skid,56.44+6.5*s+2.21*skid,209.63-h]
 }
 function pose(t){
  const p=head(t),q=(Math.min(475,Math.max(400,t))-440)/30;
  const yaw=ramp(t,270,402)*(.026-.28*q+.18*q*q)-.52*ramp(t,475,touch);
  const tilt=2.13*ramp(t,324,450)-.38*ramp(t,454,480)+.47*ramp(t,480,touch);
  const v=p[2]>=6.25?tilt:Math.max(tilt,Math.PI-Math.asin(Math.max(0,(p[2]-.75)/5.5)));
  const x=[Math.sin(yaw),-Math.cos(yaw),0];
  const y=[-Math.cos(yaw)*Math.cos(v),-Math.sin(yaw)*Math.cos(v),-Math.sin(v)];
  const elbow=plus(p,x,5.48),toe=plus(elbow,y,5.5);
  // At grade, let the projecting leg finish rolling onto the ground.
  return {p,elbow,toe,x,y,normal:cross(x,y)}
 }
 // Continue the stock above the existing C506 end. A nearly stationary
 // shorter upright is resolved behind the descending mark. Its identity
 // and motion after obscuration are estimated.
 const postBase=231.6,postTop=264.35;
 function post(d,t){
  const k=Math.min(t,497),start=Spire.tip(d,506,k);
  const dt=Math.max(0,(t-497)/30),s=1.-Math.exp(-dt*.19);
  const pivot=plus(start,[30,20,0],s);
  pivot[2]=Math.max(.85,pivot[2]-4.905*dt*dt);
  const angle=.014*ramp(t,388,450)+.77*ramp(t,448,481)+(Math.PI/2-.784)*ramp(t,481,694);
  const axis=[.799*Math.sin(angle),Math.sqrt(1-.799*.799)*Math.sin(angle),Math.cos(angle)];
  return {pivot,end:plus(pivot,axis,postTop-postBase)}
 }
 // Two narrow rails with a short return. Use the same endpoints to draw
 // the proxy, shed the wake and label the film fit. No camera offsets.
 function emit(t,mesh,draws,bar,inspection){
  const from=mesh.length/9,{p,elbow,toe,x,y,normal}=pose(t);
  const steel=inspection?[.65,.58,.39]:[.209,.206,.203];
  const line=(a,b,w)=>bar([[...a,...b],0,0,0,0,w/1.06],0,mesh,steel);
  line(p,elbow,.48);
  line(elbow,toe,.47);
  for(const [edge,axis,sign] of [[p,x,1],[elbow,y,1],[toe,y,-1]]){
   const base=plus(edge,axis,.52*sign);
   line(plus(edge,axis,-.52*sign),base,1.03);
   line(plus(edge,normal,-.69),plus(base,normal,.67),.6);
  }
  draws.push([from,mesh.length/9-from,1,true]);
 }
 // A parcel has the velocity of the point at release. Its slip relative
 // to the slower dust decreases with age. The observed upper rim limits
 // the height reached by the largest rolls. The small root stays narrow
 // even as older material spreads out. Fixed emission ticks make scrubbing
 // and playback in either direction identical.
 function wake(t,puff,diffuse){
  if(t<=382||t>=558)return;
  const gain=ramp(t,382,406)*(1-ramp(t,491,558));
  const late=ramp(t,409,483),[x,y,z,width]=rim(t);
  const span=14+late*15;
  for(let j=0;j<3;j++){
   const cord=[];
   const length=j===2?span*.78:span;
   const end=j===2?gain*ramp(t,391,413):gain;
   if(!end)continue;
   const start=Math.ceil(t-length);
   for(let i=start;i<t;i++){
    const q=pose(i),a=t-i,u=a/length;
    const center=j===0?q.p:j===1?q.elbow:q.toe;
    const prev=head(i-1);
    const lag=3.7*(1-Math.exp(-a/3.7));
    const roll=1.5*j+.65*i+.22*a,swirl=roll+.46*Math.sin(i*.29);
    const blend=ramp(u,0,.92);
    const loss=1.-ramp(u,.7,1);
    const r=(2.91+(.35*width-1.37)*Math.pow(blend,.67))*(j===2?.94:1);
    const dx=(q.p[0]-prev[0])*lag,dy=(q.p[1]-prev[1])*lag;
    const h=center[2]+(q.p[2]-prev[2])*lag-.0028*a*a;
    const X=center[0]+dx+blend*(x-center[0]-dx+(j===0?-.18:.07)*width);
    const Y=center[1]+dy+blend*(y-center[1]-dy+(j===0?.09:-.08)*width);
    const Z=Math.min(h+.29*r,z-r*(.71+.1*Math.sin(roll))-(j===2?3:0));
    const radius=r*end*loss*(1.+.09*Math.sin(swirl));
    const ox=.21*r*Math.cos(swirl),oy=.24*r*Math.sin(swirl);
    puff(X+ox,Y+oy,Z,radius,cord);
    if((i+j)%2===0){
     puff(X+ox*2.75,Y+oy*2.96,Z+.3*r*Math.cos(roll*.85),radius*.58);
     if(diffuse&&i%4===0)diffuse(X,Y,Z,r*1.62,.11*end*loss);
    }
   }
  }
 }
 // The arched leading roll seen nearly side-on by ABC and de Jong.
 // The upper curl lags the small moving edge. It then rolls over a
 // substantially deeper shaded underside. Its far part merges with
 // the settling NE shoulder. Widths between views are approximate.
 function curl(t,puff,diffuse){
  if(t<=379||t>=572)return;
  const [x,y,z,w]=rim(t);
  const a=ramp(t,379,405)*(1.-ramp(t,492,572));
  const late=ramp(t,396,477);
  const p=head(t),age=(t-411)/30;
  // The dense part fans backwards across the last half second of
  // travel. In the east view the two ends foreshorten into one crest.
  const dx=p[0]-x,dy=p[1]-y,dz=p[2]-z,depth=3.6+late*3.2;
  for(let k=0;k<3;k++){
   const path=[];
   const sigma=k-1;
   for(let j=0;j<=18;j++){
    const u=j/18,roll=4.3*u-.51*age+.26*k,tip=ramp(u,.5,1);
    const theta=u*2.44;
    const X=x+w*(-.35*(1.-u)+.286*Math.sin(theta))+.27*sigma*depth;
    const Y=y+sigma*depth*.47-1.27+.59*Math.cos(roll);
    const turn=ramp(u,.34,1);
    const xx=X+turn*(dx+.03*w)-w*.09*tip;
    const yy=Y+turn*(dy+.015*w)-depth*.54*tip;
    const at=z+dz*turn-.7*(1-turn);
    const phase=1.31*j+roll*1.81+1.42*k-.8*age;
    const R=(w*(.15+.13*Math.sin(Math.PI*u))+.91)*(1.-.54*tip)*(k===1?1:.81);
    const r=R*(1.+.081*Math.sin(phase)+.072*Math.sin(1.69*roll+u*7));
    const zz=at-(1.-turn)*R+.59*Math.cos(u*7.5+roll);
    puff(xx,yy,zz,r*a,path);
    if(j%2===0){
     const phi=phase*1.15;
     puff(xx+.68*r*Math.sin(phi),yy+.82*r*Math.cos(phi),zz+.53*r*Math.cos(roll*1.3+phi),r*a*.51);
    }
   }
  }
  // Tapered skirt feeds the larger bank, keeping the crest continuous
  // as its upper surface widens and the lower edge steepens.
  const line=[];
  for(let j=0;j<=17;j++){
   const u=j/17,spin=.5*j+.77*age;
   const h=4.+u*(37+late*27);
   const s=ramp(u,0,.64);
   const r=(3.8+2.9*late+10.*u)*a;
   const xx=x+dx*s+u*12+.48+1.78*Math.sin(spin),yy=y-1.-1.6*Math.sin(spin*.85)-u*4;
   puff(xx,yy,z-h,r,line);
   if(j%3===1)puff(xx-1.5,yy+r*.63,z-h-1,r*.7);
   if(diffuse&&j%4===0)diffuse(xx,yy,z-h,r*1.54,.2*a);
  }
  // Dense return behind the shaded side. Broaden the last few metres
  // into the descending shoulder. The east view sees the narrow edge.
  for(let k=0;k<2;k++){
   const bank=[];
   for(let j=0;j<=16;j++){
    const u=j/16,phase=.64*j+.83*age+1.3*k;
    const d=1.-Math.cos(1.48*u);
    const X=x+2.5+(9.+4.*late)*u-7.*d+1.7*Math.cos(phase);
    const Y=y-5.7+5.*k+3.7*u-14.*d+.96*Math.sin(phase);
    const h=6.+u*(28.+late*14.)+d*6.2;
    const r=(4.1+2.6*late+8.9*u)*(1.+.11*Math.cos(phase*1.73))*a;
    puff(X,Y,z-h,r,bank);
    if(j%2===1)puff(X+.53*r,Y+.67*r,z-h+.28*r*Math.sin(phase),r*.6);
   }
  }
 }
 // The bright rib behind the curved lip. The folded strip stays
 // nearly vertical while small marks descend along its east margin.
 // Positions at 262 m from ABC, de Jong, Damas and Main & Ballou.
 function stem(t,z){
  const u=t-461;
  const x=50.15+.238*u+(u<0?.0005:-.00067)*u*u-.065*(z-262);
  const y=16.37-.101*u+.126*(z-262);
  return [x,y,z]
 }
 // Start tick, stop, time centre, height, observed downward component
 // and estimated offset from the bright central fold. Each is an edge
 // of local contrast. These could be folds within a single wake.
 const teeth=[[425,458,438.2,248.6,17.66,3.5],[433,483,458,247.85,18.01,3.95],
  [446,487,466.4,249.4,14.86,4.9],[455,490,471.2,250.23,12.03,4.8],
  [495,532,513.9,231.44,13.66,5.35]];
 function ridge(t,i){
  const [lo,hi,at,h,v,d]=teeth[i];
  const z=h-v*(t-at)/30;
  const [x,y]=stem(t,z);
  return [x+d,y,z,ramp(t,lo-13,lo+5)*(1-ramp(t,hi-5,hi+18))]
 }
 function upright(t,puff,diffuse){
  if(t<=386||t>=635)return;
  const old=ramp(t,439,572);
  const a=ramp(t,386,424)*(1.-ramp(t,556,635));
  const top=267+49*ramp(t,413,507)-.135*Math.max(0,t-504);
  const end=252-.633*(t-414),chain=[];
  const radius=4.29+old*1.93;
  // Keep the upper folds distinct as each older curl drops away.
  for(let k=0;k<95;k++){
   const fall=(t-443)*.44;
   const h=364-2.08*k-fall;
   if(h<end-5||h>top)continue;
   const [x,y]=stem(t,h);
   const nr=ramp(top-h,0,8)*ramp(h-end,-5,12);
   const phase=k*1.53+.04*t,turn=.77*k+.029*t;
   const r=a*radius*nr*(1.+.13*Math.cos(phase)+.06*Math.sin(turn));
   const X=x+.81*Math.sin(turn),Y=y+.79*Math.cos(phase*.89)+1.8*ramp(268-h,0,26);
   puff(X,Y,h,r,chain);
   const tuck=turn+.064*t;
   if(k%2===0){
    puff(X+.46*r*Math.sin(tuck),Y+.55*r,h+.24*r*Math.cos(phase),.73*r);
    puff(X-.79*r,Y+.05*r,h-.14*r,.69*r);
   }
   if(diffuse&&k%3===0)diffuse(X,Y,h,r*1.7,.21*a*nr);
  }
  for(let i=0;i<teeth.length;i++){
   const [x,y,z,s]=ridge(t,i);
   if(!s)continue;
   const line=[];
   for(let j=0;j<7;j++){
    const u=j/6,phase=2.17*i+t*.18-u*3.81;
    const r=(1.53+u*1.43+.17*Math.cos(phase))*s;
    puff(x-3.2*u+.32*Math.sin(phase),y+1.57+.36*Math.cos(phase),z+4.1*u,r,line);
   }
  }
 }
 // The fan between the exposed outward arm and its former positions.
 // The dense shoulder below and the thinner, backlit sheets above it
 // overlap in ABC. Emit both from the same history in world space.
 function armHistory(track){
  if(!track)return;
  const path=[];
  for(let i=352;i<=566;i++){
   const row=FallingSections.sample([track],i,true)[0];
   if(row)path[i]={p:row.p,x:row.x}
  }
  return path
 }
 function arm(t,path,puff,seed){
  if(!path||t<=378||t>=563)return;
  const fade=ramp(t,378,410)*(1.-ramp(t,499,563));
  const fall=ramp(t,435,507);
  const tail=ramp(t,418,462);
  const dense=ramp(t,419,472)*(1.-ramp(t,517,560));
  const clock=(t-422)/30;
  // Integrate slip with exponential decay. All times refer to release
  // ticks, including when seeking to a fractional tick in reverse.
  const parcel=(i,len,a,drag)=>{
   const v=path[i],prev=path[i-1],s=-Math.expm1(-a/drag)*drag;
   const p=plus(v.p,v.x,len),b=plus(prev.p,prev.x,len);
   return p.map((x,k)=>x+(x-b[k])*s)
  };
  if(seed){
   for(let i=Math.ceil((t-42)/2)*2;i<=t;i+=2){
    if(!path[i-1])continue;
    const a=t-i,u=a/42;
    const old=ramp(a,0,17);
    const release=fade*ramp(a,0,3)*(1.-ramp(a,23,42));
    const stream=1.+.5*Math.cos(i*.461)+.19*Math.cos(i*.26);
    for(let j=0;j<=26;j++){
     const len=1.27*j+.55;
     const [x,y,z]=parcel(i,len,a,4.7);
     const turn=.41*j-.261*i+.134*a,wobble=turn-.5*Math.cos(i*.45-j*.32);
     const edge=1-ramp(j,22,27),near=1.-ramp(j,0,5);
     const r=(1.06+1.88*old+.57*Math.sin(turn*.7)+.51*near)*(1.+.14*Math.cos(wobble));
     const k=old*(.64+.36*tail);
     const dx=k*(1.47*Math.sin(wobble)-.055*a);
     const dy=k*(1.73*Math.cos(turn)+.073*a);
     const dz=k*(1.17*Math.cos(wobble*.82)+a*(.118-.0024*a));
     const alpha=release*stream*edge*(.071+.064*(1.-tail)+.031*near+.035*old)*(1.-.19*fall);
     const f=.299+.041*Math.cos(turn*.65)+.077*Math.cos(i*.461)-.097*old+.15*fall+.035*near;
     seed([x+dx,y+dy,z+dz],r*1.29,alpha,turn,[f*.942,f*.96,f*1.06],.93);
     if(j%2===0)seed([x-dx*.7,y+dy*1.22,z+dz*1.29],r*.83,alpha*.93,turn+.7,[.242,.254,.278]);
    }
   }
   return;
  }
  if(!dense)return;
  // A tight neck at the outboard end and a broader, rolling shoulder
  // spreading along the underside as the tip enters the lower bank.
  for(let k=0;k<3;k++){
   const row=[];
   for(let j=0;j<=19;j++){
    const a=1.+.83*j+.93*k,i=Math.floor(t-a);
    if(!path[i-1])continue;
    const u=j/19,inside=ramp(u,.04,.73);
    const len=2.3+u*26.4;
    const pos=blend(parcel(i,len,t-i,6.),parcel(i+1,len,t-i-1,6.),t-a-i);
    const theta=u*6.83+1.65*k-clock*1.42;
    const spin=theta*1.74+.44*j-.24*k;
    const r=(2.79+6.5*inside)*(1.+.108*Math.sin(spin)+.093*Math.cos(theta))*(k===1?1.:.84);
    const h=(.51+inside)*(.82+.18*k);
    const x=pos[0]+(5.05+inside*1.44)*(k-1)*inside+Math.cos(theta)*1.64*h+2.;
    const y=pos[1]-(3.7+inside*4.3)+2.79*h*Math.sin(spin);
    const z=pos[2]-3.31-8.67*inside+(2.-k)*.65+Math.cos(spin)*1.29*h;
    const gain=dense*ramp(u,-.19,.19)*(1-ramp(u,.8,1.24));
    puff(x,y,z,r*gain,row);
    if(j%2===0)puff(x+.53*r*Math.cos(spin),y+.72*r,z+.52*r*Math.sin(theta),r*.68*gain);
   }
  }
 }
 return {rim,pose,touch,post,postTop,postBase,emit,wake,curl,upright,stem,ridge,armHistory,arm}
})();
