/* Fine window-scale smoke. A source is a smoke mark in the window
   observation table. At close range the main plume grid is too coarse to
   resolve a bay, so a second grid covers the first few metres of travel.
   Neither the inferred speed nor density is an instrument reading. */
((U)=>{
'use strict';
const {T,H,S,clock,openings:O,smooth,clamp}=U;
const {min,max,abs,sin,exp,sqrt,ceil,floor,round,PI}=Math;
const dx=.508,dy=.27,dz=.29,ny=32,nz=28,dist=dx*2;
const y0=-.54,z0=-1.74;
const materials=new Map(),charts=new WeakMap();
const sideWind=[3.52,3.62,-2.62,-4.02];
function pattern(frame,w,fl){
 let index=charts.get(frame);
 if(!index)charts.set(frame,index=new Map());
 if(index.has(fl))return index.get(fl);
 const offset=O.bayIndex(w,fl,1),edges=[];
 if(offset>=0)for(let j=0;j<58;j++){
  const sm=frame.smoke[offset+j];
  if(sm===1||sm===2)edges.push([j+1,sm===1?1:.29])
 }
 index.set(fl,edges);return edges
}
// Precompute a sparse volume for one opening. The tangent and outward
// velocities change as the emerging smoke meets the crosswind. A widening
// kernel downstream represents mixing. Reuse it across adjacent windows.
function template(side,hot){
 const id=2*side+(hot?1:0);
 if(materials.has(id))return materials.get(id);
 const lee=side===1||side===2,vel=abs(sideWind[side]);
 const nx=68,split=6,buf=new Float32Array(nx*ny*nz);
 for(let a=0;a<6.2;a+=.085){
  const settle=1-exp(-1.96*a),release=a-settle/1.96;
  const x=vel*release,y=(lee?1.21:.87)*settle+release*(lee?.862:.152);
  const z=(hot?.32:.07)*a+release*(hot?.42:.063)+(hot?.026:.013)*release*release;
  const ax=.586+.238*a+.33*smooth(0,1.14,a),
        ay=.54+.162*a+(lee?.112*a:0),az=.52+.185*a;
  const weight=(.94+.16*settle)*exp(-.297*a)*(1-smooth(3.45,6.1,a));
  const lo=max(0,floor((x-ax*1.52)/dx)+split),hi=min(nx-1,ceil((x+ax*1.52)/dx)+split);
  const b=max(0,floor((y-ay*1.52-y0)/dy)),end=min(ny-1,ceil((y+ay*1.52-y0)/dy));
  const bottom=max(0,floor((z-az*1.52-z0)/dz)),top=min(nz-1,ceil((z+az*1.52-z0)/dz));
  for(let k=bottom;k<=top;k++)for(let j=b;j<=end;j++){
   let m=(((k+.5)*dz+z0-z)/az)**2+(((j+.5)*dy+y0-y)/ay)**2;
   if(m>2.25)continue;
   for(let i=lo;i<=hi;i++){
    const r=m+(((i-split)*dx-x)/ax)**2;
    if(r<2.25)buf[(k*ny+j)*nx+i]+=weight*exp(-1.78*r)
   }
  }
 }
 const list=[];let low=0,high=0,depth=0,levels=0;
 for(let i=0;i<buf.length;i++)if(buf[i]>.0108){
  const x=i%nx-split;low=min(low,x);high=max(high,x);
  const p=floor(i/nx);
  depth=max(depth,p%ny+2);levels=max(levels,floor(p/ny)+2);
  list.push(x,p,max(1,round(min(255,buf[i]*64))))
 }
 // Keep a one-texel empty border for clamped interpolation.
 depth=min(depth,ny);levels=min(levels,nz);
 for(let i=1;i<list.length;i+=3)list[i]=list[i]%ny+floor(list[i]/ny)*depth;
 const result={list:new Int32Array(list),low,high,depth,levels};
 materials.set(id,result);return result
}
function layout(w,fl,side,pair){
 const a=pattern(pair.a,w,fl),b=pattern(pair.b,w,fl);
 if(!a.length&&!b.length)return;
 const k=template(side,fl<(w===1?101:90)),sign=Math.sign(sideWind[side]);
 let lo=Infinity,hi=-Infinity;
 const index=j=>(j-29.5)*2*sign;
 for(let row of [a,b])for(let [j]of row){
  const v=index(j);lo=min(lo,v+k.low);hi=max(hi,v+k.high)
 }
 lo-=2;hi+=2;
 const {depth:ny,levels:nz}=k;
 const nx=hi-lo+1,raster=new Uint8Array(nx*ny*nz*2);
 const source=k.list;
 for(let c=0;c<2;c++){
  if(c&&pair.a===pair.b)continue;
  for(let [j,strength]of c?b:a){
   const x=index(j)-lo;
   for(let i=0;i<source.length;i+=3){
    const v=2*(x+source[i]+nx*source[i+1])+c;
    const ink=round(source[i+2]*strength);
    raster[v]=min(255,max(ink,raster[v])+round(.36*min(ink,raster[v])))
   }
  }
 }
 return {nx,ny,nz,raster,sign,centre:(lo+hi)*.5*dx*sign,shift:(lo+hi)*.5*dx,
  height:nz*dz*.5+z0,deep:ny*dy*.5+y0,n:a.length+b.length}
}
function flow(w,fl,f,t){
 const at=min(t,clock[w].fail-.001),pair=O.states(w,f,at,11.2);
 if(!pair)return;
 // Keep the two images of a transition in the same texture. Interpolate
 // on the GPU. Holding a frame only requires one channel.
 const blend=pair.a===pair.b?0:pair.q;
 const gain=pair.b.ix?1:smooth(pair.b.at,pair.b.at+5.6,t);
 if(!gain||!pattern(pair.a,w,fl).length&&!pattern(pair.b,w,fl).length)return;
 return {pair,gain,blend}
}
const vs=`
 varying vec3 pt;
 void main(){
  pt=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
 }`;
const fs=`
 varying vec3 pt;
 uniform vec3 eye,halfBox,origin;
 uniform vec2 nearFar,pixel;
 uniform highp sampler3D vent,draft;
 uniform sampler2D depthImage,air;
 uniform float k,t,seed,travel,wind,outflow,weight,budget,fire,fill;
 float jitter(vec2 p){
  vec3 n=fract(p.xyx*.1031);n+=dot(n,n.yzx+33.33);
  return fract((n.x+n.y)*n.z);
 }
 float pressure(vec3 uv){
  vec2 a=texture(vent,uv).rg;
  return mix(a.x,a.y,k);
 }
 void main(){
  vec3 delta=pt-eye;
  float end=length(delta),s=end*gl_FragCoord.w;
  vec3 ray=delta/max(end,.0001);
  vec3 tail=(halfBox+sign(ray)*pt)/max(abs(ray),vec3(.0000001));
  float start=max(s*nearFar.x,end-min(tail.x,min(tail.y,tail.z)));
  vec2 screen=gl_FragCoord.xy*pixel;
  float z=texture2D(depthImage,screen).r;
  end=min(end,s*nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x)));
  float len=end-start;
  if(len<.012)discard;
  // The large plume buffer is intentionally sampled below screen
  // resolution. Filter its transmission before reducing this finer pass,
  // or its ray offsets show as a regular pattern on the narrow jets.
  vec2 d=1./vec2(textureSize(air,0));
  vec2 dx=d*vec2(1.25,.57),dy=d*vec2(-.57,1.25);
  float veil=.2*(texture2D(air,screen).a+
     texture2D(air,screen+dx).a+texture2D(air,screen-dx).a+
     texture2D(air,screen+dy).a+texture2D(air,screen-dy).a);
  float remain=1.-smoothstep(.51,.99,veil);
  if(remain<.01)discard;
  float cnt=clamp(ceil(len*7.84*budget),6.,min(46.,44.*budget));
  float ds=len/cnt;
  float offset=jitter(gl_FragCoord.xy);
  vec3 p=eye+ray*start;
  vec4 sum=vec4(0.);
  vec3 stepUV=.5/halfBox;
  for(int i=0;i<46;i++){
   if(float(i)>=cnt||sum.a>.975)break;
   vec3 u=p+ray*((float(i)+.304+.392*fract(offset+.618034*float(i)))*ds);
   vec3 cell=u*vec3(travel,1.,1.);
   vec3 q=cell+origin;
   if(q.y<-.07)continue;
   vec3 uv=.5+cell*stepUV;
   if(pressure(uv)<.002)continue;
   // Roll up the underside and shear eddies down the facade. The
   // coordinates remain in the tower frame when the camera moves.
   float r=smoothstep(.0,1.44,q.y);
   vec3 g=q-vec3(wind,outflow,.18+.22*fire)*t+vec3(seed,0.,seed*.75);
   vec3 swell=texture(draft,g*(.611/32.)).rgb-.5;
   vec4 v=texture(draft,g*(1.59/32.))-.5;
   vec3 roll=vec3(v.r,v.a,v.g);
   vec3 fine=texture(draft,(g*4.16+roll*1.09+vec3(.47,.22,-.66)*t)/32.).rgb-.5;
   vec3 bias=roll*(.39+.69*r)+fine*(.23+.24*r)+vec3(.58,1.04,1.29)*swell*r;
   bias.z+=r*.14*sin(seed*.39+t*.91+q.x*.43);
   bias.x*=.48+.69*r;
   float density=pressure(uv+bias*stepUV)*2.78+.293*v.b+.193*fine.b;
   density*=smoothstep(-.07,.24,q.y);
   if(density<.055)continue;
   float grains=texture(draft,(g*6.85+fine*1.41-vec3(-.61,.15,.53)*t)/32.).b-.5;
   float cloud=clamp((density-.095+grains*.148)*1.8,0.,2.45)*smoothstep(.097,.416,density)*(.96+v.r*.48+fine.b*.52+grains*.51+.49*swell.x);
   float light=pressure(uv+(bias+vec3(.14,.13,.356))*stepUV);
   float flank=clamp(.25+1.07*(density*.36-light)+.49*v.g+.238*fine.b+.232*grains-.311*swell.g,.04,.99);
   float lit=clamp(1.06*flank+.113+.287*fill-.152*fire-.06*cloud,0.,1.);
   vec3 rgb=mix(vec3(.305,.323,.378),vec3(1.08,1.06,1.06),lit);
   rgb=mix(rgb,vec3(.276,.257,.246),fire*(.47+.34*min(cloud,1.)));
   float alpha=1.-exp(-cloud*ds*weight);
   sum+=(1.-sum.a)*alpha*vec4(rgb,1.);
  }
  if(sum.a<.002)discard;
  gl_FragColor=vec4(sum.rgb/sum.a,sum.a*remain);
 }`;
function make(ctx){
 const {renderer:R,camera,view}=ctx;
 const pixel=new T.Vector2(),nearFar=new T.Vector2();
 const scene=new T.Scene(),rows=new Map(),stats=[];
 const inv=new T.Quaternion(),planes=new T.Frustum(),vp=new T.Matrix4(),box=new T.Box3();
 let tick=0;
 function drop(k){
  const a=rows.get(k);if(!a)return;
  scene.remove(a.mesh);a.mesh.material.dispose();a.mesh.geometry.dispose();a.tex.dispose();
  rows.delete(k)
 }
 function create(key,w,fl,f,pair){
  const tab=layout(w,fl,f,pair);if(!tab)return;
  const {nx,ny,nz,sign,raster}=tab;
  const tex=new T.Data3DTexture(raster,nx,ny,nz);
  tex.format=T.RGFormat;tex.minFilter=tex.magFilter=T.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true;
  const halfBox=new T.Vector3(nx*dx*.5,ny*dy*.5,nz*dz*.5);
  const u={},origin=new T.Vector3(tab.shift,tab.deep,tab.height);
  const values={eye:new T.Vector3(),nearFar,pixel,vent:tex,draft:U.roomSmoke.noise(),depthImage:null,
   air:null,k:0,t:0,seed:fl*3.43+f*18.1+w*14.7,travel:sign,wind:abs(sideWind[f])*.84,
   outflow:f===0||f===3?.14:.74,weight:1,budget:1,fire:0,fill:0,halfBox,origin};
  for(let [k,v]of Object.entries(values))u[k]={value:v};
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,transparent:true,toneMapped:false,depthTest:false,depthWrite:false,side:T.BackSide});
  const mesh=new T.Mesh(new T.BoxGeometry(nx*dx,ny*dy,nz*dz),mat);
  mesh.name='Smoke vents · WTC '+w+' · '+fl+' · '+'NESW'[f];mesh.visible=false;
  mesh.rotation.z=-f*PI*.5;
  scene.add(mesh);
  const item={u,tex,mesh,tab,a:pair.a,b:pair.b,tick};
  rows.set(key,item);return item
 }
 function select(t,o){
  tick++;stats.length=0;
  for(let a of rows.values())a.mesh.visible=false;
  if(!o.smoke||!o.smokeFill||!o.towers||o.floorDisplay||o.fireCut||o.exposeHeat||view.fitted||ctx.deckCut||
    o.peopleOnly||o.section||o.cutaway||o.isolate||o.slice||t<U.A1||t>U.C1+1.8)return false;
  const p=camera.position,v=view.view;
  if(p.z<176||p.z>517||!ctx.walk&&v[5]>122)return false;
  const active=[];
  planes.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(let w of [1,2]){
   const [cx,cy]=S.centre[w],dx=p.x-cx,dy=p.y-cy,dist=max(abs(dx),abs(dy));
   if(t<=clock[w].at||t>clock[w].fail+1.8||dist>218)continue;
   const gain=(1-smooth(.03,1.77,t-clock[w].fail))*(1-smooth(124,218,dist))*(1-smooth(77,122,v[5]));
   if(gain<.002)continue;
   for(let f=0;f<4;f++){
    const [nx,ny]=U.outward[f];
    const eye=nx*dx+ny*dy;
    if(eye<H-32||dist>H&&eye<1.5)continue;
    for(const fl of O.sources[w][f].levels){
     const z=U.mix(S.z[w][fl],S.z[w][fl+1],.728);
     if(abs(z-v[2])>13+v[5]*.87)continue;
     const a=flow(w,fl,f,t);if(!a)continue;
     const bias=abs(z-v[2])+.15*abs(eye-H);
     active.push({w,fl,f,z,a,bias,gain})
    }
   }
  }
  if(!active.length)return false;
  active.sort((a,b)=>a.bias-b.bias);
  const d=U.sway?.offsets(t,o);
  for(let {w,fl,f,z,a,bias,gain}of active){
   if(stats.length>=14)break;
   const {pair,blend}=a;
   const key=w*512+fl*4+f;
   let r=rows.get(key);
   if(r&&(r.a!==pair.a||r.b!==pair.b)){drop(key);r=null}
   if(!r){
    const src=pattern(pair.a,w,fl).concat(pattern(pair.b,w,fl));
    const xs=src.map(([b])=>(b-29.5)*dist);
    const lo=min(...xs)-2+min(0,sideWind[f]*6.5),hi=max(...xs)+2+max(0,sideWind[f]*6.5);
    const l=U.wall(w,f,lo,z-2,-.5),h=U.wall(w,f,hi,z+6.8,8.9);
    box.min.set(min(l[0],h[0]),min(l[1],h[1]),z-2);
    box.max.set(max(l[0],h[0]),max(l[1],h[1]),z+6.8);
    if(!planes.intersectsBox(box))continue;
    r=create(key,w,fl,f,pair);if(!r)continue
   }
   r.tick=tick;
   const {u,mesh,tab}=r;
   mesh.position.fromArray(U.wall(w,f,tab.centre,z+tab.height,tab.deep));
   if(w===2)mesh.position.y+=U.windowExterior.shift(z,d);
   mesh.updateMatrixWorld();box.setFromObject(mesh);if(!planes.intersectsBox(box))continue;
   const [nx,ny]=U.outward[f],sun=ctx.shared.Sun.value;
   u.fill.value=.344+.656*max(0,sun.x*nx+sun.y*ny);
   const hot=fl<(w===1?101:90);
   u.fire.value=hot?.81:.025;
   u.eye.value.copy(p).sub(mesh.position).applyQuaternion(inv.copy(mesh.quaternion).invert());
   u.t.value=t-clock[w].at;u.k.value=blend;
   u.weight.value=(hot?1.45:2.7)*gain*a.gain;
   u.budget.value=(o.quality==='draft'||ctx.pixelCap<800000)?.76:o.quality==='high'?1.16:1;
   mesh.visible=true;stats.push({w,fl,f,age:t-clock[w].at})
  }
  if(rows.size>19){
   for(let [k,a]of rows)if(a.tick!==tick&&rows.size>19)drop(k)
  }
  return !!stats.length
 }
 function draw(depth,air){
  if(!depth||!air||!stats.length)return;
  pixel.set(1/R.domElement.width,1/R.domElement.height);nearFar.set(camera.near,camera.far);
  for(let {mesh,u}of rows.values())if(mesh.visible){u.depthImage.value=depth;u.air.value=air}
  const auto=R.autoClear;R.autoClear=false;
  try{R.render(scene,camera)}finally{R.autoClear=auto}
 }
 return {select,draw,stats}
}
U.ventFlow={template,layout,make,flow}
})(SiteStudy);
