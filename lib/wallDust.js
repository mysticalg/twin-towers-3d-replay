/* The southeast bank. Each 3D sample uses the site survey frame, in metres.
   G26D148 constrains the near surface only. Depth and volume remain estimates.
   The field has no dependency on the current camera. See docs/wall-dust.md. */
((U)=>{
'use strict';
const {T,C2,smooth}=U;
// Decode and interpolate the bands once per time change. The small target
// holds optical cover, diffuse flux, aerosol group and forward distance.
const decode=`
varying vec2 st;
uniform sampler2D study9;
uniform float tile9;
vec4 measure9(vec2 p,float slot){
 vec2 corner=vec2(mod(slot,3.),floor(slot/3.))/3.;
 vec2 xy=p;
 vec2 point=clamp(xy*vec2(720.,540.),vec2(.55),vec2(719.45,539.45));
 float light=texture2D(study9,corner+point/2160.).r;
 vec2 off=corner+(vec2(0.,540.)+clamp(xy*vec2(240.,180.),vec2(.55),vec2(239.45,179.45)))/2160.;
 vec2 stride=vec2(1./9.,0.);
 return vec4(texture2D(study9,off).r,light,texture2D(study9,off+stride).r,texture2D(study9,off+2.*stride).r);
}

void main(){
 float slot=floor(tile9);
 vec4 val=measure9(st,slot);
 if(fract(tile9)>.0001)val=mix(val,measure9(st,min(8.,slot+1.)),fract(tile9));
 gl_FragColor=val;
}`;
const field=`
uniform sampler2D wallMedium;
uniform vec2 wallCentre;
uniform float wallActive;
// The U004 survey station and axes are constant. Frame offsets remove
// transfer jitter. All directions and distances are in the model grid.
const vec3 station9=vec3(388.09595531,-341.14522566,118.86570658);
const vec3 forward9=vec3(-.67424694,.52486265,.51952889);
const vec3 right9=vec3(.6149747,.78854546,.00147586);
const vec3 down9=vec3(-.40889752,.32049221,-.85445161);
vec3 field9(vec3 site){
 vec3 v=site-station9;
 float f=dot(v,forward9);
 vec2 coords=wallCentre+vec2(2.294715*dot(v,right9),3.185769*dot(v,down9))/max(1.,f);
 return vec3(coords,f);
}
float extent9(vec3 p){
 vec2 edge=min(p.xy,1.-p.xy);
 float u=smoothstep(-.041,.13,min(edge.x,edge.y));
 float right=1.-smoothstep(.886,1.083,p.x-.096*p.y);
 float base=1.-smoothstep(.813,1.014,p.y-.252*p.x);
 return u*right*base*smoothstep(125.,186.,p.z)*(1.-smoothstep(539.,613.,p.z));
}
// A directional scattering term estimated from the recorded sunlit face.
// The actual medium, occlusion and termination surface remain three-dimensional.
vec4 sample9(vec3 p,vec3 site,vec3 dir,float phase,float share,vec3 curl){
 vec4 k=textureLod(wallMedium,p.xy,0.);
 float coverage=clamp(1.016*k.r,0.,.998);
 float Y=.0549+.88235*k.g*k.g;
 float local=clamp((Y-(1.-coverage)*mix(.424,.318,smoothstep(3.,7.8,phase)))/max(.18,coverage),.036,.983);
 float d=234.+255.*k.a;
 float w=dot(dir,normalize(site-station9));
 float narrow=smoothstep(.877,.9965,w);
 float extent=1.-smoothstep(102.,178.,abs(p.z-d+curl.x*9.));
 float strength=share*extent*narrow;
 float crag=clamp(1.74*curl.x+.46*curl.y+.27*curl.z,-1.,1.);
 local=mix(.301,local,smoothstep(.13,.76,coverage));
 return vec4(coverage,clamp(local+.026*crag,.016,.998),k.b*smoothstep(.13,.76,coverage),strength);
}
vec3 light9(vec4 air){
 vec3 hue=mix(vec3(.972,.973,1.221),vec3(1.101,1.015,.728),air.b);
 hue/=dot(hue,vec3(.299,.587,.114));
 return air.g*hue;
}`;
const first=46,last=712,intervals=8,finalPage=83;
function clock(t){
 // The same tile must win on a shared page boundary after a seek.
 const n=(t-C2)*60000/1001;
 return Math.abs(n-Math.round(n))<1.e-6?Math.round(n):n
}
function within(t){const n=clock(t);return n>40&&n<last+21}
function allowed(o){
 return !!(o.smoke&&o.clouds&&o.puffs&&o.trails&&!o.thinBank&&!o.wakeFocus&&!o.cutaway&&!o.slice);
}
function init(ctx,ray,pass,rt){
 const pages=new Map(),bad=new Set();
 const renderer=ctx.renderer,rig=U.cameras.U004;
 const fit={study9:{value:null},tile9:{value:0}};
 Object.assign(ray,{wallMedium:{value:null},wallActive:{value:0},wallCentre:{value:new T.Vector2()}});
 let layer=null,fieldMap=null,at=-1,prev=-1,drawn=false;
 const state=()=>drawn?'ready':bad.has(at)?'unavailable':at>=0?'loading':'off';
 function drop(k){
  const p=pages.get(k);if(!p)return;
  p.bmp.onload=p.bmp.onerror=null;
  if(p.texture)p.texture.dispose();
  else p.bmp.removeAttribute('src');
  pages.delete(k);
 }
 function release(){
  if(at===-1&&!drawn)return;
  at=-1;drawn=false;
  prev=-1;fit.study9.value=null;
  ray.wallActive.value=0;ray.wallMedium.value=null;
  if(fieldMap){fieldMap.dispose();fieldMap=null}
  for(const k of pages.keys())drop(k)
 }
 function page(k){
  if(k<0||k>finalPage||bad.has(k)||pages.has(k))return;
  const bmp=new Image(),p={bmp,texture:null};
  pages.set(k,p);
  function loaded(ok){
   if(pages.get(k)!==p)return;
   bmp.onload=bmp.onerror=null;
   if(ok&&bmp.naturalWidth===2160&&bmp.naturalHeight===2160){
    const map=p.texture=new T.Texture(bmp);
    map.flipY=false;map.generateMipmaps=false;
    map.minFilter=map.magFilter=T.LinearFilter;
    map.needsUpdate=true
   }else{bad.add(k);pages.delete(k)}
   if(at===k)U.player?.request?.()
  }
  bmp.onload=()=>loaded(true);bmp.onerror=()=>loaded(false);bmp.decoding='async';
  bmp.fetchPriority=k===at?'high':'low';
  bmp.src='data/wall-dust/r'+String(k).padStart(2,'0')+'.webp?v=05ecdb7505'
 }
 function apply(t,o){
  drawn=false;ray.wallActive.value=0;
  if(o.wallDustFit===false||!within(t)||!allowed(o)||!rig){
   if(at!==-1)release();
   return null
  }
  const n=clock(t),tick=Math.min(last,Math.max(first,n))-first;
  const k=Math.min(finalPage,Math.floor(tick/intervals));
  if(k!==at){
   at=k;
   for(const id of pages.keys())if(Math.abs(id-k)>1)drop(id);
   page(k);
   const dir=U.player?.state?.reverse?-1:1;
   page(k+dir);page(k-dir)
  }
  const tex=pages.get(k)?.texture;if(!tex)return null;
  if(!layer)layer=pass(decode,fit);
  if(!fieldMap)fieldMap=rt(720,540);
  if(tick!==prev||fit.study9.value!==tex){
   fit.study9.value=tex;
   fit.tile9.value=Math.max(0,Math.min(intervals,tick-k*intervals));
   renderer.setRenderTarget(fieldMap);renderer.render(layer,ctx.camera);
   prev=tick
  }
  const idx=rig.frameAtZero+(tick+first)*.5-rig.interval[0];
  const a=rig.poses[Math.floor(idx)],b=rig.poses[Math.ceil(idx)],f=idx%1;
  ray.wallMedium.value=fieldMap.texture;
  ray.wallCentre.value.set((a[5]*(1-f)+b[5]*f)/1440,(a[6]*(1-f)+b[6]*f)/1080);
  ray.wallActive.value=smooth(40,first,n)*(1-smooth(last,last+21,n));
  drawn=true;return fit
 }
 return {apply,release,state,retry(){release();bad.clear()}}
}
U.wallDust={init,allowed,within,field}
})(SiteStudy);
