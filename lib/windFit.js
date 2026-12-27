/* Fit from the outline of dense smoke. Shared scene coordinates in metres.
   This is a smooth estimate of visible shape, not an instrument reading.
   Interpolate whole fields before drawing. Only one small texture is sampled. */
((U)=>{
'use strict';
const {T,smooth}=U;
const n=20;
function unpack(row){
 const m=row[2].length,bytes=atob(row[5]);
 const values=new Int8Array(n*n*n*m*4);
 let p=0;
 for(let j=0;j<bytes.length;){
  const count=bytes.charCodeAt(j++),end=p+4*(count&127);
  if(count<128)p=end;
  else while(p<end){
   values[p++]=bytes.charCodeAt(j++);
   values[p++]=bytes.charCodeAt(j++);
   values[p++]=bytes.charCodeAt(j++);
   p++
  }
 }
 if(p!==values.length)throw Error('Incorrect smoke grid length');
 return values
}
// Round the corners of the piecewise-linear time curve over 17% of
// neighbouring intervals, without overshoot or state from a prior frame.
function weights(times,t){
 const last=times.length-1;
 for(let i=0;i<=last;i++){
  const a=i>0?times[i]-times[i-1]:Infinity;
  const b=i<last?times[i+1]-times[i]:Infinity;
  const d=t-times[i],r=.17*Math.min(a,b);
  if(Math.abs(d)<r){
   const u=(r-d)*(r-d)/(4*r*a),v=(r+d)*(r+d)/(4*r*b);
   return [Math.max(0,i-1),i,Math.min(last,i+1),u,1-u-v,v]
  }
  if(d<=0){
   const w=i?-d/a:0;
   return [Math.max(0,i-1),i,i,w,1-w,0]
  }
 }
 return [last,last,last,0,1,0]
}
let half;
U.windFit=u=>{
 const origin=new T.Vector4(),scale=new T.Vector3();
 const samples=new Uint16Array(n*n*n*4);
 const tex=new T.Data3DTexture(samples,n,n,n);
 tex.type=T.HalfFloatType;tex.format=T.RGBAFormat;
 tex.magFilter=tex.minFilter=T.LinearFilter;
 tex.wrapR=tex.wrapT=tex.wrapS=T.ClampToEdgeWrapping;
 tex.generateMipmaps=false;tex.needsUpdate=true;
 Object.assign(u,{windKnots:{value:tex},windLow:{value:origin},windScale:{value:scale}});
 const cache=new Map();
 let stamp,prev;
 function interpolate(row,t){
  if(!half){
   half=new Uint16Array(16385);
   for(let i=0;i<=16384;i++)half[i]=T.DataUtils.toHalfFloat((i-8192)/64)
  }
  if(!cache.has(row))cache.set(row,unpack(row));
  const data=cache.get(row),length=samples.length;
  const [a,b,c,x,y,z]=weights(row[2],t);
  const i=a*length,j=b*length,k=c*length;
  for(let q=0;q<length;q+=4)for(let e=q;e<q+3;e++){
   const f=data[i+e]*x+data[j+e]*y+data[k+e]*z;
   samples[e]=half[(8192.5+64*f)|0]
  }
  tex.needsUpdate=true
 }
 return (t,opt)=>{
  origin.w=0;
  if(!opt.smoke&&!opt.clouds&&!opt.siteSmoke&&!opt.sevenDust)return;
  for(const row of U.flowKnots){
   const [start,pitch,keys,range,peak]=row;
   if(t<=range[0]||t>=range[1])continue;
   const time=U.clamp(t,keys[0]-.17*(keys[1]-keys[0]),keys.at(-1)+.17*(keys.at(-1)-keys.at(-2)));
   if(stamp!==time||prev!==row){
    interpolate(row,time);prev=row;stamp=time
   }
   const amount=smooth(range[0],keys[0],t)*(1-smooth(keys.at(-1),range[1],t));
   origin.set(...start,peak*amount/127);
   scale.set(1/(pitch[0]*n),1/(pitch[1]*n),1/(pitch[2]*n));
   return
  }
 }
}
})(SiteStudy);
