/* Kinematic envelopes with a common absolute time base.
   Fitted points are immutable. Any shoulders, continuation or loose grains are illustrations.
   Effective wake widths are NOT position errors, particle diameters or mass estimates. */
((U)=>{
'use strict';
const {T,S,N,B,V,Q,H,A1,A2,C1,C2,START,END,clock,P,Z,mn,mx,abs,cos,sin,exp,rad,tau,mod,clamp,mix,smooth,pulse,color,random,gen,getTick,curve,hermite,hm,signed,faceNames,outward,left,plots,wall,bayPosition,floorAt,paramFlight,approach,pose,place,move,bands,front,baseQuality}=U;
const rr=(n,k)=>random(n*239+k*13+761);
const off=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
const njet=[];
// The first resolved cloud centre may already be several metres from the
// tower. Its radial projection misses some outlets by more than a bay.
const mouths=new Map((window.CORE_OUTLETS||[]).filter(p=>p.w===1).map(p=>[p.key,p.pos]));
function jet(key,first,pts,basis='Trace'){
 let last=first+pts.length-1;
 njet.push({key,first,last,basis,pts,at(t){return getTick(pts,t-first)}})
}
for(let [k,v] of Object.entries(N.jets))jet(k,v.first,v.points.map(p=>p.slice(0,4)));
jet('westJet',FACADE.westJet.first,FACADE.westJet.points);
jet('Upper crest',41,N.crest.map(p=>p.slice(0,4)));
const names=[...new Set(N.more.map(p=>p[0]))];
for(let k of names){
 let a=N.more.filter(p=>p[0]===k);
 jet(k,a[0][1],a.map(p=>p.slice(2,6)),'Candidate')
}
const fmarks={};
for(let [key,row] of Object.entries(N.cloud)){
 for(let [id,r] of Object.entries(row))(fmarks[id]??=[]).push([+key,...r.slice(0,3)])
}
const panelData={lo:N.panels.first,hi:N.panels.first+N.panels.samples.length-1,
 spans:N.panels.spans.map(q=>q.slice()),depthUntil:[],frames:N.panels.samples.map(q=>q.slice())};
FieldParts.addLip(panelData);
function panelPoint(t,i){
 if(i===13)return FieldParts.center(FieldParts.panelPose(panelData,t,i),i);
 return FieldParts.center(FieldParts.panelPose(panelData,t,i),i)
}
function forkTrack(key,first,row,rt,quality,lead=null){
 let stop=first+row.length-1,xyz=row.map(q=>q.slice(0,3));
 const extrapolate=(nx,ny)=>xyz[nx].map((v,i)=>30*(v-xyz[ny][i])/(nx-ny));
 let speed=extrapolate(0,8),late=extrapolate(xyz.length-1,xyz.length-9);
 return {key,first,last:stop,rt,quality,at(t){
  if(t<first){
   if(lead)return hermite(t,lead);
   let dt=(t-first)/30;
   return off(xyz[0],speed[0]*dt,speed[1]*dt-8*dt*dt,speed[2]*dt-3*dt*dt)
  }
  if(t<=stop)return getTick(xyz,t-first);
  let a=(t-stop)/30,m=2.42*(1-exp(-a/2.42));
  return off(xyz.at(-1),m*late[0],m*late[1],late[2]*a-4.3*a*a)
 }}
}
const C=N.arc;
let forks=[forkTrack('Bright tip',N.fork.first,N.fork.samples,4.1,'Fitted'),
forkTrack('Counter-arc',C.first,C.samples,3.36,'Fitted',[[290,0,51,304],[304,3,64,290],[327,9,78,278],[347,12.5,90.1,270.2],[362,...C.samples[0].slice(0,3)]])];
function addKnot(key,knots,r){
 let n=knots[0][0],rows=Array.from({length:knots.at(-1)[0]-n+1},(_,j)=>hermite(j+n,knots));
 forks.push(forkTrack(key,n,rows,r,'Approximate'))
}
// The lower-confidence moving margins from the previous study, field.js.
addKnot('Western shoulder',[[297,-24,42,298],[322,-39,64,270],[347,-49,82,247],[373,-55,97,222],[391,-59,105,204],[414,-63,113,179],[432,-66,118,158]],4.86);
let joint=[[298,69,22,293],[321,89,32,275],[347,108,43,246],[373,120,51,211],[391,126,56,185],[412,131,60,152],[430,135,63,122]];
for(let j of [-1,0,1])addKnot('East curtain '+(j+2),joint.map(([n,x,y,z])=>{
 let s=smooth(298,366,n);return [n,x+j*(2.3+5.4*s),y+j*2.3+s*(j===0?3:-1),z+s*(j===1?3.8:j===0?-1.6:1.4)]
}),3.87);
const Akey={A:A1,B:A2,S:C2,N:C1};
const matchMap=Object.fromEntries(MATCHES.paths.map(v=>[v.key,v]));
function movingPoint(k,t){
 let a=matchMap[k].keys;return curve(t,a)
}
function resolvePoint(e,time){
 let a=matchMap[e.key];
 if(a)return curve(time-Akey[a.anchor],a.keys).slice(0,3);
 if(e.xyz)return e.xyz;
 if(e.source==='North jet')return njet[e.nj].at((time-C1)*30).slice(0,3);
 if(e.source==='North fork')return forks[e.nf].at((time-C1)*30);
 if(e.source==='North panel')return panelPoint((time-C1)*30,e.np);
 if(e.source==='North front')return getTick(N.banks[e.nb].samples,(time-C1)*30-N.banks[e.nb].first).slice(0,3);
 if(e.face)return U.reportCoords(e);
 return null
}
function oldWindows(n,o,kit){
 if(!o.windows||n<60||n>407)return;
 for(let k=8;k<FACADE.outlets.length;k++){
  let f=FACADE.outlets[k],west=f.face==='W';
  let a=n-f.tick;
  if(a<0||a>97)continue;
  let sec=a/30,seed=4342+k*27;
  let power=pulse(a,0,8,18,80)*(.34+.63*rr(seed,11));
  if(f.band!=null)power*=1.66;
  if(power<.005)continue;
  let reach=(west?11.5:13.2)*(.37+rr(seed,1))*(1-exp(-sec*1.57));
  let rad=(west?.67:1.06)+sec*.9;
  let u=[f.x_m,f.y_m,f.z_m];
  let v=off(u,west?-reach:sin(seed)*sec,west?sin(seed)*sec:reach,sin(seed+1.4)*sec-1.72*sec*sec);
  let weight=power*(west?1.95:2.78);
  kit.ray(v,u,6,rad*1.18,.58,weight,.08,.14,k,sec);
  kit.ell(v,rad*1.26,rad*1.32,rad,weight*1.7,.15,0,.067)
 }
}
function northJet(t,o,kit){
 if(t<1||t>15||!o.puffs)return;
 let tick=t*30;oldWindows(tick,o,kit);
 const {folds,ell,ball,ray,mix3}=kit;
 for(let i=0;i<njet.length;i++){
  let q=njet[i],n=tick-q.first,ret=mx(0,(tick-q.last)/30);
  if(n<-.4||ret>3.65)continue;
  let candidate=q.basis==='Candidate';
  if(candidate&&!o.uncertain)continue;
  let p=q.at(tick),r=p[3],h=q.pts[0],d=mx(abs(h[0]),abs(h[1]));
  let root=mouths.get(q.key)||[h[0]*H/d,h[1]*H/d,h[2]],w=sin(t*3.5+i);
  let power=pulse(n,-.4,3,q.last-q.first,q.last-q.first+3.65*30)*(candidate?.87:1.42);
  if(ret>0){
   let c=q.at(q.last-6),k=4.25*(1-exp(-ret*1.2));
   p=off(p,(p[0]-c[0])*k+.75*ret,(p[1]-c[1])*k-1.5*ret,(p[2]-c[2])*k+.5*ret);
   r+=ret*1.94
  }
  let s=mx(.15,r*.83);
  let seed=667+i*72,t0=(tick-q.first)/30;
  folds(p,s,seed,t0,11,5.23*power,.053,0,.026);
  if(q.key!=='Upper crest'){
   let start=mix3(root,p,smooth(.60,3.7,ret)*.81);
   let m=mn(21,mx(6,Math.ceil(Math.hypot(p[0]-root[0],p[1]-root[1])/mx(.98,s*.58))));
   ray(p,start,m,s*.87,(.79+ret*.48),2.41*power,.015,.068,seed,t0);
   if(q.key==='northJet'||q.key.endsWith('Lobe')){
    for(let k=0;k<6;k++){
     let e=k*2.40+1.7,leaf=off(p,s*.68*cos(e),s*.31*sin(e),s*.7*sin(e+.19));
     ray(leaf,mix3(root,p,.4),8,s*.7,s*.19,.73*power,.015,.043,seed+k,t0);
    }
   }
  }
 }
}
function southJet(t,o,kit){
 if(!o.puffs||t<.54||t>12)return;
 if(U.eastRolls)U.eastRolls(t,o,kit);
 const {folds,ell,ball,ray,mix3}=kit;
 const jets=[
  [1.43,0,28,315,8,10,5,3.1],[1.64,1,-28,318,11,5,2,4.3],[1.77,1,-25,326,12,4,4,3.9],
  [1.82,1,-23,310,9,2,0,3.76],[2.08,1,-19,332,14,3,0,3.8],[2.27,1,-27,341,13,4,1,3.65],
  [1.96,0,-27,299,-8,10,2,4.21],[2.32,3,26,303,-10,7,3,4.14],
  [2.97,0,18.4,302,4,13,10,5.65],[3.38,0,11.,301,2,17,7,6.4],
  [4.15,1,26.5,286,9,-8,-4,4.93]
 ];
 for(let i=0;i<jets.length;i++){
  let [at,f,x,z,vx,vy,vz,r]=jets[i],a=t-at;
  if(a<=0||a>5)continue;
  if(U.cornerRolls&&(i===0||i===1||i===2||i===3||i===8||i===9))continue;
  let h=1-exp(-a/1.12),u=wall(2,f,x,z,.12),p=off(u,h*vx,h*vy,h*vz+.36*a);
  let s=r*(.14+h)+.73*mx(a-1.22,0),amp=pulse(a,0,.34,1.75,4.99);
  folds(p,s,783+i,a,11,5.01*amp,f===1?.41:f===0?.31:.52,0,.13);
  ray(p,u,9,s*.85,1.36,amp*1.95,.012,.046,107+i,a)
 }
 if(t>2.04&&t<6.89){
  // The compact patch is upright and turns as its upper edge opens.
  // Cross sections use the four measured apparent extents. The contrast
  // centre remains on the two-view fit. No resolved long connecting tube.
  let src=wall(2,0,7.6,294.26,.16),d=matchMap.S04;
  let [w,h,dx,dy,g]=curve(t,d.shape),j=d.keys[0][0],end=d.keys.at(-1)[0];
  let p=movingPoint('S04',t),a=mx(0,t-end),entry=smooth(2.04,j,t);
  if(t<j)p=mix3(src,p,entry);
  if(t>end){
   let after=1.-exp(-a*1.86);
   p=off(p,-1.35*after,5.86*after,4.77*a-.68*a*a);
   dx+=.23*after;dy+=.15*after
  }
  let fade=pulse(t,2.115,2.391,3.69,5.61),amt=fade*g;
  w=(w+4.55*a)*(.34+.66*entry);h=(h+5.39*a)*(.47+.53*entry);
  for(let i=0;i<7;i++){
   let f=i/6,r=f-.5,z=r*h*.815;
   let q=off(p,z*dx+.05*w*sin(i+1.4*t),z*dy+.038*w*cos(i+.8*t),z);
   let wide=w*(.456+.104*sin(f*3.19))*(1.-.21*smooth(.68,.99,f));
   let shade=.144+.272*(1.-f)**2;
   ell(q,wide*1.04,wide*.95,h*.236,2.39*amt,shade,0,.064+.154*(1.-f)**2);
   for(let l=0;l<3;l++){
    let k=212+i*3+l,theta=k*2.4+1.21*t;
    let leaf=off(q,cos(theta)*wide*.548,sin(theta)*wide*.565,(rr(k,4)-.45)*.11*h);
    let rad=wide*(.36+.23*rr(k,2));
    ell(leaf,rad,rad,rad*.82,1.38*amt,shade*.8,0,.049)
   }
  }
  // Narrow interior shadow, then short, irregular secondary curls.
  let root=off(p,-dx*.32*h,-dy*.32*h,-h*.35);
  let foot=mix3(root,src,1.-smooth(2.41,3.45,t));
  ray(root,foot,5,w*.4,.69,amt*.65,.288,.47,216,t)
 }
}
function southLobes(t,o,kit){
 arcs(t,o,kit);U.upperSmoke?.(t,o,kit);U.ridgeCrests?.(t,o,kit);U.returnBand?.(t,o,kit)
}
// Two rising branches have different directions and colours. The two
// fitted tips guide independent volumes. Only motion through the broad
// image landmarks is constrained. Interior and later motion are inferred.
function arcs(t,o,kit){
 if(!(o.clouds||o.trails)||t<2.97||t>48.)return;
 const {off,ell,mix3,rr}=kit;
 const point=(v,t,n)=>{
  let [x,y,z,r]=hermite(t,v),dt=mx(0,t-v.at(-1)[0]);
  let h=1.-exp(-.33*dt);
  let p=[x+(n?9.8:-8.3)*h+1.19*dt,y+(n?9.6:1.9)*h-2.17*dt,z+8.83*h-(n?.843:.518)*dt*dt];
  let early=hermite(t,n?[
   [3.61,63.,-73.,307.,4.1],[4.41,58.3,-68.2,314.2,6.1],
   [5.47,52.44,-62.5,322.3,9.04],[6.32,45.,-57.,328.6,10.7],
   [v[0][0],...v[0].slice(1,5)]
  ]:[
   [3.12,106.,-118.,309.,5.6],[4.13,112.,-122.6,318.,10.4],
   [5.24,121.4,-124.,327.6,15.1],[6.25,126.6,-124.7,337.1,19.4],
   [v[0][0],...v[0].slice(1,5)]
  ]);
  if(t<v[0][0]){p=early.slice(0,3);r=early[3]}
  return [p,r*(1.+.126*smooth(6.,8.9,t))+dt*1.04]
 };
 const fade=pulse(t,3.1,5.61,17.03,30.6);
 const pillars=smooth(5.17,8.74,t),open=smooth(7.17,10.78,t);
 const shift=mx(0.,t-8.06);
 const descent=mx(0.,t-6.41);
 const profile=hermite(t,[
  [3.06,312.,295.,284.,4.59],[3.9,323.,298.,276.,7.18],
  [4.5,327.,297.,268.,10.5],[5.4,332.,292.,254.,15.],
  [6.47,337.,284.,232.,18.72],[7.27,339.,276.,205.,21.41],
  [8.4,331.,254.,175.,22.72],[9.81,307.,220.,136.,27.12],
  [11.26,262.,183.,92.,32.58],[12.4,221.,146.,48.,37.19],
  [13.5,174.,113.,4.,41.6],[16.8,45.,23.,-18.,47.37]
 ]);
// Behind both uprights, the existing smoke rises from a deep, dark recess.
 // The sides disengage first. A drifting central trace remains after the bright
 // lower front falls out of the high views.
 let wake=pulse(t,3.72,6.91,24.8,48.);
 if(o.clouds&&wake>.0003){
  let f=mx(0.,t-6.61),sink=mn(230.,f*8.16+.62*f*f);
  for(let i=0;i<17;i++){
   let u=i/16,k=i*137+2460,q=6.28*rr(k,22);
   let z=265.+u*145.-sink*(1.-u*.63);
   let x=71.73+4.74*sin(q+.31*t)+.61*f;
   let y=-99.26-13.1*u+4.97*cos(q+t*.45)-1.3*f;
   let size=24.6+6.48*rr(k,14)+4.8*sin(u*7.2)+f*.61;
   let q0=[x,y,z];
   let amp=4.87*wake*(.55+.71*rr(k,10));
   let smoke=.61+.069*rr(k,3),dust=1.-smooth(249.,313.,z);
   ell(q0,size*1.33,size*1.28,size*1.41,amp,smoke-.245*dust,0,.32-.227*dust);
   for(let j=0;j<6;j++){
    let theta=j*2.39996+t*.12+q,s=size*(.48+.32*rr(k,3+j));
    let m=off(q0,size*.69*cos(theta),size*.64*sin(theta),s*.3*sin(theta*2.6));
    ell(m,s*1.13,s,1.38*s,amp*.67,smoke-.22*dust,0,.31-.16*dust)
   }
  }
 }
 // A small high-contrast fork in the central gap. Its bright edge moves
 // down well after the two flanks start to sweep outward.
 if(t>6.46&&t<15.8&&o.trails){
  let tab=U.matchMap.S12.keys,mid=hermite(t,tab);
  let q0=mx(0.,t-tab.at(-1)[0]),pre=mx(0.,tab[0][0]-t);
  let x=mid[0]+4.*pre-2.91*q0,y=mid[1]-pre+2.91*q0,z=mid[2]-3.3*pre-q0*(15.9+3.1*q0);
  let g=pulse(t,6.46,8.2,11.27,15.8);
  for(let j=0;j<14;j++){
   let u=j/13,r=3.71+19.6*u+1.11*q0;
   let p=[x+u*7.11+1.65*u*sin(j*1.14+t),y+u*21.1,z-u*(48.+5.6*q0)];
   let rim=smooth(7.18,8.59,t)*(1.-smooth(10.78,12.65,t));
   p=off(p,5.68*rim,6.01*rim,.33*rim);
   r*=1.-.247*rim*smooth(.1,.92,u);
   let shade=.041+.183*smooth(.41,1.,u);
   let q=off(p,-r*.05,-r*.58,2.8*(1.-u));
   ell(q,.73*r,r,1.44*r,4.13*g,.481,0,.221);
   ell(p,.83*r,.81*r,1.37*r,7.11*g,shade,0,.026);
   for(let m=0;m<5;m++){
    let θ=m*2.4+.33*t+j*.72,f=.46+.27*rr(394+j,m);
    let b=off(p,r*(.55*cos(θ)+.11),r*(.52*sin(θ)+.19),.33*r*sin(θ*.69));
    ell(b,f*r,.96*f*r,f*1.24*r,3.91*g,.034+.096*u,0,.036)
   }
  }
 }
 if(!o.clouds||t>30.6)return;
 // Layer behind the arch. The old dark material stays vertically continuous,
 // then opens at the sides before the two heads separate from it.
 const [zt,zm,zb,rs]=profile;
 const shade=pulse(t,2.97,4.62,10.1,16.76);
 if(shade>.003){
  for(let i=0;i<=13;i++){
   let u=i/13,theta=i*.94+t*.47;
   let x=mix(48.,105.+23.*pillars,u)+5.3*sin(theta);
   let y=-71.2+smooth(.0,.53,1.-u)*(6.+22.8*pillars)-u*u*(18.+6.*pillars);
   let w=(.53+rr(392,i)*.26)*rs;
   let cap=zt-7.93+3.12*sin(i*.72+t*.54)-pillars*(17.2+26.*open)*(.82+.18*sin(u*3.14159));
   let foot=zb+w*(.74+.32*sin(theta)+.29*rr(i,2));
   for(let j=0;j<9;j++){
    let v=j/8,k=19580+117*i+j;
    let bend=sin(1.28*u+3.71*v+.61*t);
    let x0=x+w*(v*.26+.093+.18*bend)+.16*w*cos(.93*t+i*2.1+j*1.08)-pillars*6.4;
    let y0=y+w*(.15+.18*sin(j+t*.72+i*1.23))+.24*w*v-pillars*(14.5+18.*(1.-v))-smooth(4.68,7.03,t)*8.46;
    let z=mix(cap,foot,v);
    let r=w*(.72+.35*rr(k,2));
    let q=[x0,y0,z];
    let valley=exp(-((u-.57)**2)*18.)*(1.-smooth(.31,.74,v));
    let upper=1.-smooth(.02,.66,v);
    let g=shade*(1.-smooth(.8,1.,u)*.34);
    let taper=1.-smooth(.58,1.,u)*.29;
    let a=g*(.79+.29*rr(k,9));
    let grey=mn(.78,.034+.457*upper+.234*valley+.051*rr(k,7));
    let dark=mn(.97-grey,.041+.154*upper+.086*valley);
    let h=mx(r*1.24,(cap-foot)/5.36);
    ell(q,1.19*r*taper,1.13*r,h,6.13*a,grey,0,dark);
    if((j%2===1||j===0)&&u>.05){
     let near=off(q,.36*r,.75*r,(.27+.48*bend)*h);
     let size=r*(.59+.28*rr(k,13));
     ell(near,size,1.04*size,1.21*size,a*4.07,grey*.82,0,dark*.68);
     let lip=off(near,.36*size,.57*size,.59*size);
     ell(lip,size*.61,size*.71,size*.46,a*2.42,grey*.77,0,.063);
    }
   }
  }
 }
 // Sun warms the crumpled ridges below the two dark, mobile caps.
 // Their changing intercepts are individual, not scaled copies of one another.
 for(let i=0;i<2;i++){
  let b=i===1,sel=U.matchMap[b?'S11':'S10'].keys;
  let [top,r]=point(sel,t,b);
  let amp=fade*smooth(b?3.58:3.07,b?5.99:5.17,t);
  let ang=b?-.7:.71,orient=b?-1.:1.;
  let w=r*(b?.594:.87),h=r*(b?.879:.464);
  let headAlpha=amp*(.42+.58*smooth(4.81,7.97,t));
  if(headAlpha<.0005)continue;
  let head=off(top,orient*r*.027,.029*r,-.02*r);
  if(b){
   let lean=smooth(6.42,9.34,t);
   head=off(head,2.27*lean,-1.81*lean,2.6*lean)
  }
  ell(head,w*1.04,w*1.06,h*1.06,9.42*headAlpha,.71,0,.28);
  for(let j=0;j<29;j++){
   let a=2.39996*j+.14*t,k=7543+i*1531+67*j;
   let u=2.*(j+.5)/29-1.,f=Math.sqrt(1.-u*u);
   let p=off(head,.82*w*f*cos(a),.81*w*f*sin(a),.87*h*u+1.71*cos(a+.37*t));
   let q=(.245+.239*rr(k,5));
   let power=headAlpha*(4.39+4.32*rr(k,4));
   let shade=.648+.147*rr(k,5);
   ell(p,q*w,q*w,q*h,power,shade,0,.986-shade);
   if(j%2===0){
    let m=off(p,q*r*cos(a)*.61,q*r*sin(a)*.69,q*h*.42);
    ell(m,.63*q*w,.77*q*w,.63*q*h,power*.73,shade,0,.993-shade)
   }
  }
  let nstep=11;
  let total=mn(238.,mx(71.,top[2]-zm+rs*2.22));
  let edge=mx(0.,t-8.76);
  for(let j=0;j<nstep;j++){
   let u=j/(nstep-1),k=78216+331*i+j*217;
   let phi=j*1.11+t*.496;
   let x=top[0]-orient*(r*((b?.28:.41)+.21*u)+u*u*(b?-5.37:12.4))+.127*r*sin(phi);
   let y=top[1]+r*(b?-.18:-.13)+(b?-28.2:6.12)*u+r*.095*cos(phi);
   let z=top[2]-(b?1.31:1.617)*h-u*total;
   if(z<-10.)continue;
   let side=off([x,y,z],(b?-1.:1.)*1.54*u,1.83*shift*u,2.71*cos(t*.51+j*.89));
   let ri=r*(b?.494:.59)*(.76+.30*rr(k,3))*(1.+u*.51);
   let rh=mx(total/7.08,r*((b?.568:.528)+.41*u));
   let dark=1.-smooth(0.,.19,u),middle=smooth(.41,.82,u);
   let grey=.30-.041*dark+.148*open-.137*middle;
   let soot=.089+.112*open+.014*dark;
   let power=amp*(1.-.91*open*smooth(.32,1.,u));
   // A bright, upturned branch in the right-hand profile is thinner than
   // the broader return at the eastern corner.
   ell(side,ri*1.14,ri*1.13,rh,power*6.31,grey,0,soot);
   for(let m=0;m<7;m++){
    let n=k+46*m,p=m*.838+.29*phi;
    let v=1.64*sin(m*3.43+j*1.54+t*.65);
    let a=off(side,ri*(.73*cos(p)+.14),ri*(.38+.52*sin(p)),rh*(-.05+.31*cos(p+.74*phi)));
    let r0=ri*(.38+.29*rr(n,4)),h0=mx(rh*.47,r0*.83);
    let b0=grey*(.58+.36*rr(n,8));
    ell(a,r0*1.12,r0,h0,power*5.82,b0,0,soot*.82);
    if(m%2===0){
     let q=off(a,.67*r0*cos(v),.49*r0,.61*h0*sin(v));
     ell(q,r0*.57,r0*.62,h0*.68,power*3.94,b0*.78,0,.053)
    }
   }
  }
 }
 // The two lips touch at first, with an increasingly deep notch between them.
 if(t<11.39){
  let rise=smooth(3.46,5.22,t),gap=smooth(6.53,9.37,t);
  let [a]=point(U.matchMap.S10.keys,t,false),[b]=point(U.matchMap.S11.keys,t,true);
  for(let j=0;j<15;j++){
   let f=(j+1)/16,arc=4.*f*(1.-f),weight=ampT(t,f);
   function ampT(time,u){return rise*(1.-smooth(7.51,9.38,time))*(1.-.951*gap*arc)}
   let q=mix3(a,b,f);
   q[0]+=arc*(4.4+2.77*pillars);
   q[1]+=arc*(10.7+6.11*pillars);
   q[2]-=11.8+5.8*pillars+arc*(1.71+11.*pillars+24.*gap)+1.21*sin(.67*t+2.03*j);
   let h=6.01+rise*5.29+2.*cos(2.74*j+t*.48);
   ell(q,h*1.1,h,h,5.11*weight,.289+.114*arc,0,.086);
   let front=off(q,.32*h,.73*h,-.43*h);
   ell(front,.83*h,h,.91*h,5.26*weight,.221+.12*arc,0,.064);
   for(let m=0;m<4;m++){
    let k=2714+17*j+m,phi=m*2.4+.47*t;
    let v=off(front,h*.54*cos(phi),h*.48*cos(phi*.71),h*.62*sin(phi));
    let r=h*(.33+.23*rr(k,1));
    ell(v,r,r,r*.84,3.41*weight,.127+.19*arc,0,.053)
   }
  }
 }
}

function nMargins(t,o,kit){
 const {folds,ell,ball,ray,mix3}=kit;
 let n=t*30;
 if(t>3.6&&t<23&&o.clouds){
  for(let [name,rows] of Object.entries(fmarks)){
   let u=rows[0][0],v=rows.at(-1)[0],k=n-v;
   if(n<u-25||k>130)continue;
   let d=mx(0,k)/30,f=d*d,p=curve(n,rows);
   let isCap=name==='cap',power=pulse(n,u-25,u+4,v+28,v+130);
   p=off(p,2*d,-2.3*d,-(isCap?7:2.6)*d-1.9*f);
   folds(p,(isCap?10:8)+d*2.6,isCap?272:311,t,11,3.73*power,isCap?.34:.286,0,.125)
  }
 }
 if(!o.trails||n<97||n>750)return;
 // Dust released along earlier panel positions. Only positions within the original
 // span are fitted. A dashed path in the inspector distinguishes extrapolation.
 for(let i=0;i<panelData.spans.length;i++){
  let [a,b]=panelData.spans[i],lo=i===1?156:a-(i===0?8:16),hi=mn(b+90,549);
  if(n<lo||n>hi+119)continue;
  let r=i===0?4.2:i===13?5.27:i>=9?3.91:i===1?1.15:2.1+rr(i,46);
  let d=mx(0,n-hi),q=pulse(n,lo,lo+18,hi,hi+118);
  let count=i===0?27:16;
  for(let j=0;j<count;j++){
   let lag=j*(i===0?3.54:4.11),at=mn(n,hi)-lag;if(at<lo)break;
   let p=panelPoint(at,i);if(!p||p[2]<.9)continue;
   let age=(lag+d)/30,seed=j*17+i*207;
   let spread=(.61+.42*rr(seed,1))*r+age*1.75;
   let wave=sin(.074*n-j*.48+i)*age*.89;
   p=off(p,age*.92+wave,-age*1.14+sin(i+j*.45-t)*.49*age,-age*(1.81+age*.81));
   let amount=(i===0?.91:.71)*q*(.9+.21*sin(j+i))*(1.-smooth(.58,3.9,age));
   ball(p,spread*1.47,amount,.054,0,.1);
   if(j%3===0)ball(off(p,cos(seed)*spread*.84,sin(seed)*spread*.73,spread*.35),spread*.69,amount*.85,.033,0,.09)
  }
 }
 for(let [i,path] of forks.entries()){
  let lo=i===1?295:path.first-24,hi=path.last+70;
  if(n<lo||n>hi+135)continue;
  let amount=pulse(n,lo,lo+20,hi,hi+132);
  let now=mn(hi,n),lag=mx(0,n-hi)/30;
  let a=path.at(now),r=path.rt;
  if(i<2&&n>=path.first&&n<=path.last){
   let track=i===0?N.fork:N.arc,marks=getTick(track.samples,n-track.first);
   for(let j=4;j<marks.length;j+=4){
    let pos=marks.slice(j,j+3),w=marks[j+3]||0;
    ball(pos,(i===0?1.62:1.16)+w*.81,amount*(i===0?.78:.59),.035,0,.058);
   }
  }
  for(let j=0;j<37;j++){
   let t0=now-j*2.56;if(t0<lo)break;
   let p=path.at(t0);if(p[2]<1)continue;
   let age=(n-t0)/30;
   let b=age*.47,f=1-exp(-age/1.3),s=r*(.82+.97*f)+age*1.23;
   let l=amount*(1-smooth(1.2,4.36,age))*(i>2?.59:.87);
   let seed=947+i*18+j;
   p=off(p,age*1.32+1.31*sin(i+j*.28-t*.64)*b,-age*2.37+.87*cos(j*.36-t+i),-age*(3.1+1.61*age));
   ball(p,s,l,.026,0,i===1?.142:.047);
   if(j%2===0){
    let leaf=off(p,s*.72*cos(.3*seed),s*.85*sin(.3*seed),sin(seed)*s*.37);
    ball(leaf,s*(.55+.25*rr(j,i)),l*.72,.061,0,.074)
   }
  }
  if(i===1&&n<hi){
   let q=smooth(326,382,n);
   for(let k=0;k<4;k++){
    let base=off(a,-[2.9,5.96,7.64,10.1][k]*q,[0,1,2,3][k]*q,-[6.93,13.18,21.8,27.4][k]*q);
    ray(base,off(a,-1.18*q,1.49*q,4.),9,2.15,2.86,.611*amount,.075,.039,k,t);
   }
  }
 }
}
function impactTrails(w,t,o,kit){
 if(!o.trails||t<.01||t>23)return;
 let {folds,ball,mix3,trans}=kit;
 for(let i=0;i<(w===1?29:54);i++){
  let seed=2361+w*113+i*17;
  let a=t-(w===1?.085:.23)-.48*rr(seed,7);if(a<.032||a>17.1)continue;
  let first=impactFragment(w,i,a);if(first[2]<-11.)continue;
  let range=w===1?4.18:2.14,power=pulse(a,.03,.42,6.44,17);
  let opacity=(.32+.65*rr(seed,2))*power*(w===1?1.:.574);
  let r=.66+1.94*rr(seed,3);
  for(let k=0;k<29;k++){
   let lag=k*range/29;if(a<lag)break;
   let p=impactFragment(w,i,a-lag);
   let s=.52*r+.103*a+.76*lag;
   p=off(p,lag*(1.33+.64*sin(k*.72-t)),-lag*2.32,lag*1.06);
   ball(p,s,opacity*(1-smooth(1.2,range,lag)),.075,0,.18)
  }
 }
}
// Reproducible arcs distributed across observed exit sectors. There is no assumed
// link from one of these marks to a named recovery. Hidden as they reach the ground.
function impactFragment(w,i,a){
 let seed=2361+w*113+i*17;
 let u=rr(seed,41),az=rr(seed,6),v=rr(seed,2);
 let source=w===1?(u<.47?0:u<.65?1:u<.93?2:3):(u<.54?0:u<.936?1:2);
 let along=source===0&&w===2?22+(az-.56)*17:(az-.50)*46;
 let from=wall(w,source,along,(w===1?357.64:302.3)+(rr(seed,18)-.44)*11-(source===0&&w===1?.44*along:0),.1);
 let speed=(.28+.72*rr(seed,31))*(source===2&&w===2?37:source===0&&w===1?32:w===1?59:91);
 let angle=(source===0&&w===2?.28:source===1&&w===2?1.04:source*Math.PI*.5)+(rr(seed,16)-.52)*1.32;
 let drag=.81+1.72*rr(seed,39),uvel=drag*(1-exp(-a/drag)),dv=2.8+2.3*v,r=dv*(1-exp(-a/dv));
 return off(from,sin(angle)*speed*uvel+1.51*(a-uvel),cos(angle)*speed*uvel-3.8*(a-uvel),(rr(seed,36)-.55)*31*r-9.81*dv*(a-r))
}
// Several independently curling rims behind the visible lower front. Their size and
// illumination are visual parameters. The compact releases are added independently.
function airborne(w,t,o,kit){
 if(!o.clouds||t<.22||t>144)return;
 const {folds,ell,ball,ray,mix3,trans}=kit;
 const isN=w===1,n=isN?t*30:0,z=isN?356:297;
 const stop=isN?12.58:12.86;
 let width=mx(0,t-1.0),dur=mn(stop,t);
 let [top,mid,low]=bands(w,mn(14,t));
 if(t>14&&isN){let s=t-14;top-=13.6*s;mid-=12*s;low-=22*s}
 if(t>20&&!isN){let s=t-20;top-=12*s;mid-=12*s;low-=22*s}
 const sides=24,drift=mx(0,t-8.15);
 for(let j=0;j<sides;j++){
  let seed=8816*w+53*j,ang=(j+.19*rr(seed,12))*tau/sides,dx=sin(ang),dy=cos(ang);
  let D=H/mx(abs(dx),abs(dy));
  let behind=.24*rr(seed,1)+.66*rr(seed,2);
  let age=t-behind-(isN?.33:1.06);
  if(age<=0)continue;
  let aim=angles(w,ang),dir=aim<0?.82:1.12;
  let velocity=(4.21+rr(seed,8)*3.85)*dir*(isN?.82:.95);
  let v=smooth(0,1.8,age),k=mx(0,age-1),f=1-exp(-age/4.9);
  
  let r1=(1.3+f*18.4)*(.78+.53*rr(seed,4))+(k>5?.89*(k-5):0);
  let opacity=pulse(t,isN?.42:1.34,isN?1.86:3.13,12.86,19.11);
  let start=isN?0:3.76+.82*rr(seed,33)+.67*mx(0,-dx)+1.55*mx(0,-dy);
  // The continuous Pollard-facing bank replaces the unsampled near side of
  // the early annulus until the downward front passes the wide-shot marks.
  const se=(1.-smooth(8.68,12.85,t))*smooth(-.31,.27,dx*.637-dy*.79);
  const ne=(1.-smooth(9.16,13.9,t))*smooth(-.15,.37,.564*dx+.81*dy);
  const region=isN||!U.wideRolls?0:mx(se,ne);
  if(!isN)opacity*=smooth(start,start+1.51,t)*(1.-region);
  let ring=D+v*1.32+velocity*mn(1.42,mx(0,t-2))*1.4;
  let baseH=low+6.8+behind*6.4+rr(seed,5)*4.6;
  let head=trans(w,[dx*ring+sin(ang*4+.51*t)*4*v,dy*ring+cos(ang*3-.52*t)*3*v,baseH]);
  if(opacity>.003){
   if(t<=8&&age<3.56){
    let depth=sin(ang*5+.42*t)*3;
    head[2]=mix(z+depth,baseH,smooth(1.27,3.11,age));
    head[0]-=dx*4*(1-v);head[1]-=dy*4*(1-v);
   }
   let radius=r1*(isN?1.01:1.09);
   folds(head,radius,seed,age,8,opacity*2.21,.037,0,.021,.97,1.01);
   let lower=off(head,dx*radius*.58,dy*radius*.59,-radius*.23);
   ball(lower,radius*.84,opacity*1.63,.013,0,.034)
  }
  // Packets separate from the changing front at absolute seconds. Follow
  // diminishing outward transport with vertical settling and local shear.
  for(let m=0;m<15;m++){
   let localSeed=seed+617*m;
   let birth=isN?.76+m*.74+behind*.49+.42*rr(localSeed,6):start-.37+m*.621+behind*.34+.26*rr(localSeed,6);
   let a=t-birth;
   if(a<=0||a>46||birth>stop)continue;
   let q=sin(.38*a+ang*3)*.67,sh=m<4?1:.81,slip=4.53+rr(localSeed,37)*2.5;
   let u=1-exp(-a/slip),push=u*slip;
   let rate=velocity*(1.48+.92*rr(localSeed,18))*(m<=2?.62:m>8?1.12:1.);
   let resistance=mn(13.8,a),stretch=(a-push)*.65;
   let s=rr(localSeed,9);
   let size=(2.8+6.37*s+(1-exp(-a*.21))*(13.4+13.31*rr(localSeed,16))+a*.68);
   size*=mix(.56,1.,smooth(1.9,5.5,t));
   let angle=ang+(.15*sin(.33*a+localSeed)+.11*q)*u;
   let x=sin(angle),y=cos(angle);
   let offset=rate*push+(.58+.21*s)*size;
   let distance=D+offset;
   let h=bands(w,birth)[2];
   let fall=(isN?1.64:1.31)+(.49+rr(localSeed,25)*.65)*mx(0,birth-1.3);
   let sink=a*fall*1.12+.63*resistance*resistance*(.57+.73*rr(localSeed,21));
   let shift=mx(0,a-2.2),rise=3.4*push;
   if(m===0||m===1){
    sink*=.57;rise+=1.07*push;
    if(!isN)sink*=.76
   }
   let zz=h+12*(s-.09)-sink+rise+sin(.46*a+.54*j)*u*8;
   if(zz< -size*1.42)continue;
   let fat=(.73+.39*s)*size;
   let p=trans(w,[x*distance+shift*1.37+sin(ang*3+t*.43)*u*4,y*distance-shift*2.53+cos(ang*5+.82*t)*u*6,zz]);
   let fade=(1.-smooth(15.,45.,a))*smooth(0,.61,a)*smooth(-size,-.34*size,zz);
   if(!isN)fade*=(1.-region)*(1.-smooth(235.,300.,zz)*smooth(4.19,7.1,t));
   if(!isN&&m<4&&dy>.3)fade*=.81;
   // The forward view constrains the exposed gap behind the descending fork.
   // Leave a wedge between the bright and counter-arc returns as the rim falls.
   if(isN&&y>0.24&&t>6){
    let uf=smooth(.24,.67,y)*smooth(6,9.5,t);
    let keep=1.-smooth(238.,305.,zz)*smooth(7.,14.,t);
    p[1]-=uf*mn(33,32*push*.22);
    p[0]+=uf*(x>0?1:-1)*mn(28,4.*push);
    fade*=1.-uf*(.23+.38*keep);
    fat*=1.-.28*uf
   }
   // Fewer high lobes as the smoke and the suspended remnants separate.
   if(isN&&t>10&&zz>180)fade*=1-smooth(11.,24.,t)*smooth(177.,250.,zz)*.94;
   if(!isN&&zz>191&&m<3){
    let f=smooth(5.7,9.25,t)*smooth(190,281,zz);
    p[0]+=(x>0?1:-1)*f*14;
    p[2]-=f*23;
    fat*=1.-.28*f;fade*=1-.51*f;
   }
   let opacity=fade*(1.13+rr(localSeed,33)*2.08);
   let sm=(m<3?.125:.012)+rr(localSeed,42)*.077,soot=.036+rr(localSeed,13)*.075;
   let torsion=sin(a*.83+localSeed)*.22;
   ell(p,fat,fat*(.91+torsion),fat*1.21,opacity,sm,0,soot);
   let pieces=4;
   for(let l=0;l<pieces;l++){
    let ang2=l*2.4+localSeed,a2=.49*a+ang2;
    let bulge=.63+.22*rr(localSeed,l+62),d=fat*bulge,rad=fat*(.4+.26*rr(localSeed,l+72));
    let b=off(p,cos(a2)*d,sin(a2)*d*.87,d*sin(ang2+.43*a));
    ball(b,rad,opacity*.64,sm,0,soot);
    if(l===0||l===2)ball(off(b,cos(ang2)*rad*.76,sin(ang2)*rad*.76,-rad*.6),rad*.65,opacity*.42,sm,0,soot)
   }
  }
 }
 let opacity=pulse(t,isN?.87:3.08,isN?3.46:5.17,11.8,21.8);
 if(opacity>.0001){
  for(let i=0;i<=11;i++){
   let u=i/11,zz=mix(low+12,top-4,u);
   let rad=(25+17*smooth(2.35,7.5,t))*(.86+.12*rr(i,1));
   let p=trans(w,[(isN?-4:12)*u+drift*1.7,(-9*u-drift*1.8),zz]);
    if(!isN){
     if(u>.79)rad*=.71;
     // Keep intact rows between the first puffs visible. A large round
     // envelope previously spilled through the wall below the break.
     const lip=(1.-smooth(7.5,10.25,t))*(1.-smooth(.11,.45,u));
     rad*=1.-.49*lip;
     p[2]+=10.7*lip
    }
   ell(p,rad,rad,rad*.95,2.84*opacity,u>.68?.26:.061,0,.055)
  }
 }
}
function angles(w,a){return w===2?sin(a-.18):cos(a+.34)}

function groundBank(w,t,o,kit){
 if(!o.clouds||t<8.17||t>1100)return;
 const {folds,ell,ball,ray,mix3,trans}=kit;
 const isN=w===1;
 let ground=isN?11.77:11.6;
 if(isN){
  // These samples describe the visible top of each moving edge at image times.
  for(let [i,bank] of N.banks.entries()){
   let n=t*30,lo=bank.first,hi=lo+bank.samples.length-1,idx=clamp(n-lo,0,hi-lo);
   if(n<lo-208||n>hi+901)continue;
   let pre=mx(0,(lo-n)/30),post=mx(0,(n-hi)/30);
   let p=getTick(bank.samples,idx),h=clamp(1-pre/8.);
   let v=post*1.87,length=Math.hypot(p[0],p[1]);
   let ext=58*(1-exp(-post*.20));
   p=off(p,(h-1)*p[0]*.58+v+ext*p[0]/length,(h-1)*p[1]*.58-v*1.71+ext*p[1]/length,(h-1)*p[2]*.92-2.62*post);
   let r=(23.13+rr(i,3)*17+h*4)*(.55+.45*h)+post*1.46;
   let power=pulse(n,lo-208,lo-8,hi+34,hi+901);
   for(let j=0;j<4;j++){
    let d=j*.16,s=r*(.86+.179*j);
    let base=off(p,-p[0]*d,-p[1]*d,-r*.76-.238*p[2]*j);
    folds(base,s,683+i*29+j,t,9,2.61*power,.017,0,.035,1.24,.96)
   }
  }
 }
 if(o.rollingDust!==false)return;
 // The bank wraps through the street grid. Which street received which density
 // cannot be recovered from distant films. Keep the ground-level extent soft.
 for(let j=0;j<36;j++){
  let id=j+621*w,ang=(j+.52*rr(id,4))*tau/36;
  let f=ground-3.29+rr(id,11)*3.79;
  let a=t-f;if(a<=0||a>276)continue;
  let length=(238+rr(id,13)*263)*(isN?1:.93);
  let dt=length/(14.+rr(id,16)*7.1),dist=length*(1.-exp(-a/dt));
  let move=mx(0,a-10.),g=smooth(0,7.69,a);
  for(let i=0;i<4;i++){
   let seed=id*52+i,jitter=1+sin(.099*a+id)*.057,k=1-i*.229;
   let r=(13+44*g+(1-exp(-a*.025))*51+move*.25)*(.71+.49*rr(seed,1));
   let d=(62+dist)*k*jitter;
   let h=(.52+.24*rr(seed,13))*(.84+.22*i);
   let up=(.27+.17*i)*(1.0-g*.12);
   let p=trans(w,[d*sin(ang)+move*1.31,d*cos(ang)-move*2.77,r*up+sin(a*.38+seed)*6.8*g]);
   let alpha=pulse(a,.05,4.46,21.,264.)*(.57+.86*rr(seed,17))*2.43/(1.+move*.045);
   if(i===0)folds(p,r,seed,a,9,alpha,.032,0,.066,1.06,h);
   else ell(p,r,r*1.17,r*h,alpha,.017,0,.068);
   if(i===1&&a<91.){
    let b=off(p,r*.22*cos(ang),-r*.36*sin(ang),h*r*.55);
    folds(b,r*.71,seed+97,a,4,.93*alpha*(1-smooth(54,91,a)),.018,0,.015)
   }
  }
 }
 // Slow residual drift, with a tail from the site after the primary fronts leave.
 let tail=mx(0,t-23);
 if(tail>0){
  let amp=smooth(0,46,tail)*(1-smooth(112,1095,tail));
  for(let i=0;i<34;i++){
   let s=rr(i,3),x=rr(i,4),y=rr(i,5),j=mx(0,tail-60);
   let dist=mn(520,mn(3.3*tail,640)*s);
   let p=trans(w,[dist*.42+224*(x-.49)+42*cos(.07*tail+i),-dist*.83+219*(y-.56)+31*sin(.05*tail+i),24+69*rr(i,2)+dist*.068+9*cos(.029*tail+i)]);
   let u=81+x*74+sin(.061*tail+i)*11;
   ell(p,u,1.24*u,u*.89,.739*amp/(1.+.0018*j),.118,0,.063)
  }
 }
}
function collapseCloud(w,t,o,kit){
 if(t<0)return;
 kit.jets(true);
 if(w===1)northJet(t,o,kit);else southJet(t,o,kit);
 kit.jets(false);
 if(w===1)nMargins(t,o,kit);
 else{
  // The smaller returns are already resolved in the close view. Keep the
  // bodies seen from a distance behind the relief of those returns.
  const far=U.recessKit?U.recessKit(t,kit):kit;
  southLobes(t,o,far);U.eastBank(t,o,kit);U.cornerRolls?.(t,o,kit);
  U.wideRolls?.(t,o,far);U.crestBank?.(t,o,far);U.upperWakes?.(t,o,far)
 }
 if(t<52)airborne(w,t,o,kit);
 groundBank(w,t,o,kit)
}
function extraClouds(t,o,kit){
 if(U.additionalClouds)U.additionalClouds(t,o,kit)
}
Object.assign(U,{njet,fmarks,panelData,panelPoint,forks,matchMap,movingPoint,resolvePoint,impactFragment,impactTrails,collapseCloud,extraClouds,Akey})
})(SiteStudy);
