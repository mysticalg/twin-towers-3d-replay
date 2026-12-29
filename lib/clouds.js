/* Time-resolved visual envelopes. The measured traces are not density samples.
   Earlier packet positions feed every trail regardless of seek direction. */
((U)=>{
'use strict';
const {T,S,N,B,V,Q,H,A1,A2,C1,C2,START,END,clock,P,Z,mn,mx,abs,cos,sin,exp,rad,tau,mod,clamp,mix,smooth,pulse,color,random,gen,getTick,curve,hermite,hm,signed,faceNames,outward,left,plots,wall,bayPosition,floorAt,paramFlight,approach,pose,place,move,bands,front,baseQuality}=U;
const off=(p,a,b,c)=>[p[0]+a,p[1]+b,p[2]+c];
const mix3=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const trans=(w,v)=>off(v,S.centre[w][0],S.centre[w][1],0);
const rr=(n,k)=>random(n*127+k*7);
const pre=REPORTS.filter(e=>e.kind==='Puff'||e.kind==='Jet'||e.kind==='Dust'||e.kind==='Smoke'||e.kind==='Flash');
function coords(e){
 let f=faceNames.indexOf(e.face),lv=parseInt(e.levels),k=parseInt(e.windows);
 if(f<0||e.face.length!==1)return null;
 if(!lv)lv=e.wtc===2?79:96;
 let u=0;if(!Number.isNaN(k))u=(k%100-29.5)*1.016;
 return wall(e.wtc,f,u,S.z[e.wtc][lv]+1.75,.36)
}
function cloudModel(ctx){
 let emit=null,jetPass=false,density=1;
 function jets(active){jetPass=active}
 function ell(p,rx,ry,rz,a,sm=0,fl=0,dk=0){
  if(a<=.0003)return;
  let d=mx(.43,Math.cbrt(rx*ry*rz));
  emit(p[0],p[1],p[2],rx,ry,rz,a/d*(jetPass?density:1),sm,fl,dk,jetPass)
 }
 function ball(p,r,a,sm=0,fl=0,dk=0){ell(p,r,r,r,a,sm,fl,dk)}
 function folds(p,r,seed,t,n,opacity=3.1,dark=.03,fire=0,soot=0,wide=1,h=1){
  if(r<.15||opacity<.001)return;
  ell(p,r*wide,r,r*h,opacity,dark,fire,soot);
  for(let j=0;j<n;j++){
   let i=j+seed*331,θ=i*2.399963,φ=(j+.5)*2/n-1;
   let a=θ+.08*t*(rr(i,2)-.53),s=Math.sqrt(1-φ*φ),f=.36+rr(i,3)*.34;
   let d=r*(.54+.17*rr(i,4)+.043*sin(t*.7+θ));
   let x=off(p,wide*s*cos(a)*d,s*sin(a)*d,φ*d*h);
   let light=fire>0?clamp(fire*(.6+.78*rr(i,7)),0,1-dark-soot):0;
   ell(x,r*f*wide,r*f,r*f*h,opacity*(.32+rr(i,9)*.4),dark,light,soot+(fire-light)*.25)
  }
 }
 function ray(a,b,n,r,s,amount,soot=0,smoke=0,k=11,ta=0){
  for(let j=0;j<n;j++){
   let u=j/(n-1),v=mix3(a,b,u),w=mix(r,s,u);
   v[0]+=w*.11*sin(ta*1.66+j*.9+k);
   v[1]+=w*.18*cos(ta+j*.73+k);
   v[2]+=w*.12*sin(ta*.57+j*.877+k);
   ball(v,w*(.82+.4*rr(k+j,1)),amount*(.45+.55*(1-u)),smoke,0,soot)
  }
 }
 function releases(time,o){
  if(!o.puffs)return;
  for(let e of pre){
   let t=time-e.at;
   if(t<0||t>(e.until?e.until-e.at:0)+17)continue;
   if(e.at-clock[e.wtc].at<1.25)continue;
   let f=faceNames.indexOf(e.face);if(f<0||e.face.length>1)continue;
   let p=coords(e),id=Number(e.key.slice(1)),jet=e.kind==='Jet',fire=e.kind==='Flash'||/flame jet|jet of flame|jet visible/i.test(e.title),vent=e.kind==='Smoke';
   if(!p||!o.reports||(fire&&!o.fires))continue;
   if(e.title.includes('Alternative')||e.title.includes('in narrative')||e.title.includes('Longer-range'))continue;
   let broad=!e.windows,dur=e.until?e.until-e.at:fire?.63:jet?.86:vent?4:1.95;
   let a=mx(0,t-dur),v=1.-exp(-t/(jet?.51:1.4));
   let angle=outward[f],ax=left[f],pale=e.kind==='Dust'||/pale|dust|mechanical|77-355/i.test(e.title);
   let reach=fire?4.4:jet?17.2:vent?10:broad?12+5*rr(id,4):8.4;
   let middle=/centre|center/i.test(e.title),paired=/two /i.test(e.title);
   let n=broad?(middle?2:paired?2:4):2;
   let power=pulse(t,0,fire?.11:.45,dur+.63,dur+(fire?1.7:12));
   for(let j=0;j<n;j++){
    let i=(j-(n-1)*.5)*(broad?(middle?3.12:paired?23.9:4.21):1.18),k=id*7+j;
    let u=(reach*(.56+.53*rr(k,2))*v+1.7*a),rise=fire?1.9*t:jet?.53*t+.48*a*a:1.6*mn(t,4)+2.62*a;
    let h=off(p,i*ax[0]+1.3*a,i*ax[1]-1.93*a,rr(k,7)*2.-1.);
    let tip=off(h,u*angle[0],u*angle[1],rise);
    let r=jet?1.18+v*1.2+.45*a:fire?1.56+.13*t:2.09+v*(1.54+1.11*rr(k,9))+1.06*a;
    if(!fire){
     ray(tip,off(h,0,0,mn(rise*.79,rise*a*.26)),jet?9:7,r*.87,(jet?.83:1.34)+a*.40,power*1.92,pale?.05:.12,pale?.04:.52,k,t);
     folds(tip,r,k,t,9,4.44*power,pale?.08:.37,0,.083)
    }else{
     ell(tip,r,r,r*1.46,power*.89,0,.98,0)
    }
   }
  }
 }
 const kit={jets,ball,ell,folds,ray,off,mix3,trans,rr};
 return (t,o,put,detail=null)=>{
  const back=U.separateCorner(t-C2,o,put);
  let body=U.southBank?.(t-C2,o,back)||back;
  let outer=U.limitWest?U.limitWest(t-C2,body):body;
  let lower=U.underBank?U.underBank(t-C2,outer):outer;
  emit=U.limitEast?U.limitEast(t,lower):lower; jetPass=false; density=clamp(o.puffDensity??1,.25,4);
  for(let w of [1,2]){
   let i=t-clock[w].at,c=t-clock[w].fail;
   if(i>=0){(w===1?U.impactAA:U.impactUA)(i,o,kit);if(w===1&&detail?.gain&&o.smoke){
     const outerEmit=emit;
     // Thin only the overlapping part of the active column. Keep the
     // long wind-borne stream, fire vents and other towers independent.
     emit=(x,y,z,rx,ry,rz,v,sm,fl,dk,jet)=>{
      const inColumn=(1-smooth(86,242,Math.hypot(x,y)))*smooth(262,358,z)*(1-smooth(490,659,z));
      outerEmit(x,y,z,rx,ry,rz,v*(1-inColumn*detail.gain*.94),sm,fl,dk,jet)
     };
     U.plume(w,t,o,kit);emit=outerEmit
    }else U.plume(w,t,o,kit)}
   if(U.collapseCloud&&c>=-1&&c<1100)U.collapseCloud(w,c,o,kit,detail);
   if(U.impactTrails&&i>=0&&i<27)U.impactTrails(w,i,o,kit)
  }
  jets(true);releases(t,o);jets(false);
  if(U.eastCurtain)U.eastCurtain(t-C2,o,kit);
  U.cornerVeil?.(t-C2,o,kit);
  U.shoulders?.(t-C2,o,kit);
  U.colourAir?.(t-C2,o,kit);
  if(U.extraClouds)U.extraClouds(t,o,kit);
  emit=back;jets(false);U.towerWind(t,o,kit);U.southAir?.(t-C2,o,kit);U.districtAir(t,o,kit);U.steelRoutes?.air(t,o,kit);
  emit=put;U.cornerShelves(t-C2,o,kit);U.cornerRidge(t-C2,o,kit);
  if(o.puffs){jets(true);U.cornerWisp(t-C2,o,kit);U.upperReturn(t-C2,o,kit);jets(false)}
 }
}
Object.assign(U,{cloudModel,reportCoords:coords})
})(SiteStudy);
