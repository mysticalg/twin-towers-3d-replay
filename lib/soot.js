/* A map tied to column covers, with a separate address for each window of
   WTC 7. All entries are evaluated from their two time anchors on every seek.
   No burn state, active flame, heat, or airborne concentration is inferred. */
((U)=>{
'use strict';
const {T,clamp,smooth,random,faceNames}=U;
const X=272,Y=256;
const names={caret:'Pointed marks',deep:'Deep points',band:'Horizontal bands',mixed:'Mixed pattern',wash:'Broad darkening',glass:'Coated glass',clear:'Little or no marking'};
const building={1:'North Tower',2:'South Tower',7:'WTC 7'},side={N:'North',E:'East',S:'South',W:'West'};
function strength(r,t,o){
 if(!o.soot||r.kind==='clear')return 0;
 if(t>=r.at)return r.strength;
 if(!o.sootBlend||r.at===r.start||t<=r.start)return 0;
 return r.strength*smooth(r.start,r.at,t)
}
function map(ctx){
 const pixels=new Uint8Array(X*Y*4);
 const tex=new T.DataTexture(pixels,X,Y,T.RGBAFormat,T.UnsignedByteType);
 tex.magFilter=tex.minFilter=T.NearestFilter;tex.needsUpdate=true;
 ctx.shared.markField={value:tex};
 const slots=SOOT.map(r=>{
  let list=[],f=(r.w===7?'NEWS':faceNames).indexOf(r.side);
  let y=(r.w===7?224:r.w===2?112:0)+r.level;
  for(let [lo,hi] of r.spans)for(let i=lo;i<=hi;i++){
   let at=(y*X+f*68+i)*4;
   let variance=random(6335+at),expose=r.scope==='listed'?1:.84+.16*random(2219+at);
   let edge=.84+.16*variance,deep=r.kind==='deep',height=deep?.62+.31*variance:.25+.27*variance;
   // Position the lower edge of a few WPIX strips from the measured
   // median vertical transition. Keep the other example outlines schematic.
   let strip=r.w===1&&r.side==='E'?WPIX.traces.find(v=>v.f===r.level&&v.c===200+i):null;
   if(strip&&strip.n>580&&strip.range[2]-strip.range[0]<=4)height=clamp(1-strip.range[1]/32,.15,.79);
   list.push([at,expose*edge,height])
  }
  return list
 });
 // Reserve the top alpha value for covers reported as clear. The point
 // heights use at most 0.93. This mask only suppresses the extra wash.
 const blank=slots.flatMap((list,j)=>SOOT[j].w!==7&&SOOT[j].kind==='clear'?list.map(r=>r[0]+3):[]);
 let last='';
 return (t,o)=>{
  const levels=SOOT.map(r=>Math.round(255*strength(r,t,o)));
  const key=String.fromCharCode(...levels);
  if(key===last)return;
  last=key;pixels.fill(0);
  for(let i of blank)pixels[i]=255;
  let add=(i,n)=>{pixels[i]=Math.max(pixels[i],Math.min(255,Math.round(n)))};
  for(let j=0;j<levels.length;j++){
   if(!levels[j])continue;
   const r=SOOT[j],k=r.kind;
   for(let [i,shape,z] of slots[j]){
    let q=levels[j]*shape;
    if(r.w===7){
     // Staining above the lintel and below the next sill. Soot remains
     // on the cladding when the moving plume has moved on.
     add(i+1,q);add(i+2+4*X,q*.78);
     let u=U.sevenStudy.modules[r.side][Math.floor(i/4)%68]*255;
     for(let k of [i,i+4*X]){pixels[k]=Math.floor(u);pixels[k+3]=Math.round(255*(u-Math.floor(u)))}
     continue
    }
    if(k==='caret'||k==='deep'||k==='mixed'){
     add(i,k==='mixed'?q*.64:q);add(i+3,255*(k==='mixed'?z*.69:z))
    }
    if(k==='band'||k==='mixed')add(i+1,q);
    if(k==='glass'||k==='wash')add(i+2,q)
   }
  }
  tex.needsUpdate=true
 }
}
Object.assign(U,{makeSoot:map,sootStudy:{strength,names,side,building}})
})(SiteStudy);
