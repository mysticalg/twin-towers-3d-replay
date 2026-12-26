/* Floor study. Ordinal time is minutes after the respective impact.
   The subsystem displacements, the discrete global-model inputs and the
   photographic readings are three independent datasets. */
((U)=>{
'use strict';
const {T,H,S,mn,mx,clamp,mix,abs,clock}=U;
const {n,fields}=DEFLECTION, floorSet=[[],[93,94,95,96,97,98,99],[79,80,81,82,83]];
const arrays=new Map(),loaded=new Map(),zero=new Float32Array(n*n);
const transfer=(v)=>Math.round(clamp(v,0,n-1)),ind=(x,y)=>transfer((.5-y/(2*H))*(n-1))*n+transfer((.5+x/(2*H))*(n-1));
const atIndex=(j,i)=>[(j/(n-1)-.5)*H*2,(.5-i/(n-1))*H*2];
function data(frame){
 if(!frame)return zero;
 if(!arrays.has(frame)){
  let bytes=atob(frame.grid),g=new Float32Array(n*n);
  for(let j=0;j<g.length;j++){
   let v=bytes.charCodeAt(2*j)+256*bytes.charCodeAt(2*j+1);
   g[j]=(v===32768)?NaN:(v>=32768?v-65536:v)*.001
  }
  arrays.set(frame,g)
 }
 return arrays.get(frame)
}
// The large drop local to a reported seat loss is blended only over the
// late part of its interval. This is a drawing convention. Its width and
// feathering are not a new set of measurements or structural results.
const delayMap=new Map();
const lateSeat={B97:[80,100,-12.2,5.1],B98:[80,100,-6.1,7.2],C82:[50,60,21.34,8.13],C83:[50,60,1.02,4.07]};
function gateWeight(frame){
 if(!frame)return null;
 if(delayMap.has(frame))return delayMap.get(frame);
 const id=Object.keys(lateSeat).find(s=>fields[s].includes(frame)&&frame.t===lateSeat[s][1]);
 if(!id){delayMap.set(frame,null);return null}
 let [start,end,ctr,rad]=lateSeat[id],a=new Float32Array(n*n);
 for(let i=0;i<a.length;i++){
  const [x,y]=atIndex(i%n,(i/n)|0),north=id[0]==='B';
  const v=north?-y:x,u=north?x:y;
  a[i]=U.smooth(12.5,18.8,v)*(1-U.smooth(rad+1.8,rad+7.2,abs(u-ctr)))
 }
 let rule={start,end,a};delayMap.set(frame,rule);return rule
}
function texture(frame){
 let k=frame||null;
 if(!loaded.has(k)){
  let a=data(k),b=new Uint8Array(n*n*4),gate=gateWeight(k)?.a;
  // Use bias and a fixed-point scale so sampling works with WebGL 1 and 2.
  for(let i=0;i<a.length;i++){
   let h=a[i];
   if(!Number.isFinite(h)){
    // Values at the margins are only used to interpolate up to an open boundary.
    for(let j=1;j<9;j++){
     let b1=[i-j,i+j,i-n*j,i+n*j].map(p=>p>=0&&p<a.length&&abs(p%n-i%n)<=j?a[p]:NaN).find(Number.isFinite);
     if(Number.isFinite(b1)){h=b1;break}
    }
   }
   let v=32768+Math.round((Number.isFinite(h)?h:0)*1000);
   b[4*i]=v>>8;b[4*i+1]=v%256;b[4*i+2]=Number.isFinite(a[i])?255:0;b[4*i+3]=gate?Math.round(gate[i]*255):0
  }
  let t=new T.DataTexture(b,n,n,T.RGBAFormat,T.UnsignedByteType);
  t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
  loaded.set(k,t)
 }
 return loaded.get(k)
}
const tower=c=>c==='A'||c==='B'?1:2;
const limit=w=>(clock[w].fail-clock[w].at)/60;
const end=w=>w===1?100:60;
function stage(c,f,min,blend=true,late=true){
 const w=tower(c),list=fields[c+f]||[],first=list[0],last=list.at(-1),at0=min<0;
 let a=null,b=null,k=0;
 for(let r of list){
  if(!late&&r.t>=limit(w))continue;
  if(r.t<=min+.00004)a=r;else if(!b)b=r
 }
 if(!blend||!b||at0)b=a;
 const exact=!!a&&abs(a.t-min)<.00004;
 if(a===b||exact)b=a;else if(b&&!at0)k=clamp((min-(a?.t||0))/(b.t-(a?.t||0)));
 const mode=at0?'before':exact?'chart':a!==b&&k>0?'blend':a?'hold':'zero';
 const text=mode==='before'?'Before impact':mode==='chart'?'Published contours · +'+a.t+' min':mode==='blend'?'Interpolated · +'+(a?.t||0)+' to +'+b.t+' min':mode==='hold'?'Holding +'+a.t+' min':'Level reference';
 const mask=mode==='blend'?gateWeight(b):null;
 const delay=mask?clamp((min-mask.start)/(mask.end-mask.start)):k;
 return {c,w,f,min,a,b,k,mode,mask,delay,first,last,list,text,post:!!b&&b.t>=limit(w),ga:data(a),gb:data(b)}
}
function value(g,x,y){
 const u=clamp((.5+x/(2*H))*(n-1),0,n-1.00001),v=clamp((.5-y/(2*H))*(n-1),0,n-1.00001);
 let i=Math.floor(u),j=Math.floor(v),dx=u-i,dy=v-j,k=j*n+i;
 let w=0,h=0;
 for(let b=0;b<2;b++)for(let c=0;c<2;c++){
  let z=g[k+b*n+c],s=(b?dy:1-dy)*(c?dx:1-dx);
  if(Number.isFinite(z)){w+=s;h+=z*s}
 }
 return w>.35?h/w:NaN
}
const raw=(q,j)=>{
 let a=q.ga[j],b=q.gb[j];
 if(Number.isFinite(a)&&Number.isFinite(b))return mix(a,b,q.mask?mix(q.k,q.delay,q.mask.a[j]):q.k);
 return q.k<.5?a:b
};
function read(q,x,y,missing=null){
 let j=ind(x,y);
 if(!q||(!Number.isFinite(data(q.first)[j])&&q.min>=0))return missing;
 let a=value(q.ga,x,y),b=value(q.gb,x,y);
 if(!Number.isFinite(a))a=b;
 if(!Number.isFinite(b))b=a;
 return Number.isFinite(a)?mix(a,b,q.mask?mix(q.k,q.delay,value(q.mask.a,x,y)):q.k):missing
}
function extreme(q){
 let lo=1e5,hi=-1e5,p=0,r=0,i=0;
 const first=data(q.first);
 for(;i<n*n;i++){
  if(!Number.isFinite(first[i]))continue;
  let m=raw(q,i);
  if(m<lo){lo=m;p=i}
  if(m>hi){hi=m;r=i}
 }
 const pos=p=>atIndex(p%n,(p/n)|0);
 if(lo===hi){
  const idx=(q.b||q.first)?.minAt||[64,64];
  p=idx[1]*n+idx[0]
 }
 return {lo,hi,point:pos(p),high:pos(r),index:p}
}
const regimes=['Connected','Disconnected','Walk-off','Vertical support retained','Inward pull','Impact damage'];
const color=['#80a2ab','#ff624d','#ed5661','#94cb76','#e3a548','#c277b5'];
const faceOrder=['','NESW','WNES'];
function aspect(c,column){return faceOrder[tower(c)][Math.floor(column/100)-1]}
function xy(c,column,d=H-.44){
 let f=aspect(c,column),s=(column%100-30)*1.016;
 return f==='N'?[s,d]:f==='S'?[-s,-d]:f==='E'?[d,-s]:[-d,s]
}
function states(c,f,min,full=false){
 const w=tower(c),load=SUPPORT.globalSettings[c],i=clamp(Math.floor(min/10),0,(load?.length||1)-1);
 let isGlobal=!!load&&!full,final=full||min>=end(w)-.0001;
 let rows=(isGlobal?load[i]:SUPPORT.fullFloor[c]).filter(([fl,a,b,m])=>fl===f);
 if(!isGlobal&&!final){
  // Only air-impact locations are timed in the end diagrams. The text gives
  // a 50 minute loss of support at selected Ci east-wall positions.
  rows=rows.filter(([fl,a,b,m])=>m===5||c==='C'&&min>=50&&m===1&&a>=301&&a<=333)
 }
 if(min<0&&!full)rows=[];
 const out={},ref=isGlobal?(w===1?105:118)+i:199+'ABCD'.indexOf(c);
 for(let [fl,a,b,m] of rows)for(let id=a;id<=b;id++)out[id]=m;
 return {out,rows,isGlobal,full,ref,i,refID:isGlobal?101366:101043,
  label:isGlobal?'Global inputs · '+i*10+'–'+(i+1)*10+' min':final?'Floor study · +'+end(w)+' min':'Timed marks · '+c+'i',
  note:isGlobal?'Conditions imposed on the whole-building model for this interval. The floor contours come from a separate calculation.':final?'End conditions of the full-floor analysis. The symbols apply to its final state even when the player is earlier.':'Only the impact marks and losses with an explicit time in the report are included here.'}
}
function status(code,global){
 return code===1?(global?'Disconnected':'Vertical shear failure'):code===2?'Truss walked off seat':code===3?'Plate and bolts · still supported':regimes[code]
}
function floorPoint(q){let key=q.first?.minAt;return key?atIndex(...key):[0,0]}
const signed=(v,suffix=' m')=>v==null||!Number.isFinite(v)?'No contour':(v<-.005?'−':v>.005?'+':'')+abs(v).toFixed(2)+suffix;
const short=(v,d=2)=>Number(v.toFixed(d)).toString();
U.bending={n,floorSet,ind,atIndex,data,texture,stage,read,raw,extreme,floorPoint,states,status,aspect,xy,colors:color,signed,short,tower,end,limit}
})(SiteStudy);
