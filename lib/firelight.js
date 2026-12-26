/* Light falling on the actual bent surfaces. The small kernel is only a
   display convention for reflected light. Source slices remain unchanged. */
((U)=>{
'use strict';
const {T,mn,mx,clamp,clock}=U,n=INTERIOR.n,N=n*n;
const blurred=new WeakMap();
function fields(r){
 let old=blurred.get(r);
 if(old)return old;
 let raw=U.fireData.getField(r),p=Float32Array.from(raw),q=new Float32Array(N);
 for(let run of [3,4,4]){
  for(let step of [1,n]){
   for(let j=0;j<n;j++){
    let a=step===1?j*n:j,v=0;
    for(let u=-run;u<=run;u++)v+=p[a+step*mx(0,u)];
    for(let i=0;i<n;i++){
     q[a+step*i]=v/(2*run+1);
     v+=p[a+step*mn(n-1,i+run+1)]-p[a+step*mx(0,i-run)]
    }
   }
   let z=p;p=q;q=z
  }
 }
 old={raw,soft:Uint8Array.from(p,x=>Math.round(x))};blurred.set(r,old);return old
}
function lamps(w){
 let low=w===1?92:78,high=w===1?99:83,pair=[];
 const pixels=new Uint8Array(N*8*4),tex=new T.DataTexture(pixels,n,n*8,T.RGBAFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;tex.generateMipmaps=false;
 let weights=new Float32Array(8);
 function run(t,o){
  let cf=t-clock[w].fail;
  if(!o.floorHeat||o.floorDisplay||t<clock[w].at+900||cf>=2.95)return 0;
  let changed=false;
  const clockTime=mn(t,clock[w].fail-.001),c=U.heatCase(w,o);
  for(let fl=low;fl<=high;fl++){
   let j=fl-low,q=U.fireData.fieldAt(c,fl,clockTime,o.floorBlend,false);
   weights[j]=q.x;
   if(pair[j]?.a===q.a&&pair[j]?.b===q.b)continue;
   pair[j]=q;changed=true;
   if(!q.a){pixels.fill(0,4*j*N,4*(j+1)*N);continue}
   const a=fields(q.a),b=fields(q.b);
   for(let k=0,i=4*j*N;k<N;k++,i+=4){
    pixels[i]=a.raw[k];pixels[i+1]=b.raw[k];pixels[i+2]=a.soft[k];pixels[i+3]=b.soft[k]
   }
  }
  if(changed)tex.needsUpdate=true;
  return (o.illustrateHeat?1:.51)*(1.-U.smooth(.1,w===1?2.17:2.86,cf))
 }
 return {run,tex,weights}
}
U.deckLights=lamps
})(SiteStudy);
