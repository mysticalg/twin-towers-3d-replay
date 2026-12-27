/* A short, depth-limited ray through a storey. This layer is an illustration,
   independent of the exterior plume. The clock drives all transport, so a
   paused camera move or reverse seek cannot leave stale smoke behind. */
((U)=>{
'use strict';
const {T,S,H,clock,roomField:F,smooth}=U;
const {abs,max,min}=Math;
let eddies;
function repeatVolume(){
 if(eddies)return eddies;
 const n=32,a=new Uint8Array(n*n*n*4);let k=13258581;
 for(let j=0;j<a.length;j++){
  k^=k<<13;k^=k>>>17;k^=k<<5;
  a[j]=k>>>24
 }
 const tex=new T.Data3DTexture(a,n,n,n);
 tex.magFilter=tex.minFilter=T.LinearFilter;
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.needsUpdate=true;
 eddies=tex;return tex
}
const vs=`
 varying vec3 box;
 void main(){
  box=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(box,1.);
 }`;
const fs=`
 uniform sampler2D field,slab,depthImage;
 uniform highp sampler3D eddies;
 uniform vec4 section;
 uniform vec3 eye,extent;
 uniform vec2 pixel,clipZ;
 uniform float age,height,backgroundAir,strength,scale,twist,hasSlab,exterior;
 varying vec3 box;
 // A repeatable subpixel offset avoids bands and crawling noise on pause.
 float scatter(vec2 p){return fract(52.982*.99999*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
  vec3 diff=box-eye;
  float farSide=length(diff);
  vec3 ray=diff/max(farSide,.0001);
  vec3 across=(extent+sign(ray)*box)/max(abs(ray),vec3(.0000001));
  float lengthIn=min(across.x,min(across.y,across.z));
  float radial=farSide*gl_FragCoord.w;
  float nearSide=max(farSide-lengthIn,clipZ.x*radial+.0002);
  float opaque=texture2D(depthImage,gl_FragCoord.xy*pixel).r;
  float stop=clipZ.x*clipZ.y/(clipZ.y-opaque*(clipZ.y-clipZ.x));
  farSide=min(farSide,stop*radial);
  if(section.w>.5){
   vec3 normal=vec3(section.xy,section.w-1.);
   float k=dot(ray,normal),gap=section.z-dot(normal,eye);
   if(abs(k)<.000001){if(gap<0.)discard;}
   else if(k<0.)nearSide=max(nearSide,gap/k);
   else farSide=min(farSide,gap/k);
  }
  float segment=farSide-nearSide;
  if(segment<.007)discard;
  float count=clamp(ceil(segment*3.1*scale),6.,min(59.,47.*scale));
  float ds=segment/count;
  float a=nearSide+ds*(.235+.53*scatter(floor(gl_FragCoord.xy)));
  vec4 sum=vec4(0.);
  vec3 drift=age*vec3(.34,-.58,.066);
  for(int k=0;k<59;k++){
   if(float(k)>=count||sum.a>.981)break;
   vec3 p=eye+ray*(a+ds*float(k));
   p.z+=height*.5;
   vec2 uv=.5+p.xy*vec2(.015710207,-.015710207);
   float head=height-.12;
   if(hasSlab>.5){
    vec4 move=texture2D(slab,(vec2(.5)+128.*uv)/129.);
    p.z-=move.x;head+=move.y-move.x;
   }
   if(p.z<0.||p.z>=head)continue;
   vec4 zone=texture2D(field,uv);
   float z=p.z/max(head,.03);
   float thick=clamp(backgroundAir+zone.r*.85,0.,1.);
   // Slowly overturning layer under the slab, with buoyant streams rising
   // locally from the hotter areas. Four uncorrelated channels share a fetch.
   vec3 q=vec3(p.xy,p.z*1.23+twist);
   vec3 adv=q-drift;
   vec4 roll=texture(eddies,adv*(.488/32.))-.5;
   vec3 curl=vec3(roll.rg*1.88,roll.b*1.26);
   vec3 flow=adv+curl;
   vec4 fine=texture(eddies,(flow*1.29+vec3(.12,-.14,-.39)*age)/32.)-.5;
   vec3 small=texture(eddies,(flow*3.22+fine.rbg*.87+vec3(.18,-.21,-.59)*age)/32.).rgb-.5;
   float ridge=.21-abs(roll.r+.46*fine.r);
   float ripple=roll.a*.96+fine.a*.51+roll.b*.42+small.g*.27+ridge*.51;
   float lower=.735-.32*thick-.092*zone.r-.129*zone.a;
   float ceiling=smoothstep(-.11,.126,z-lower-ripple*.65)*smoothstep(.06,.47,z);
   float up=0.;
   if(zone.b>.01){
    vec3 stem=vec3(p.xy+roll.rg*.86,p.z*.79-age*1.22);
    float structure=texture(eddies,(stem+vec3(.0,twist,0.))/32.).r;
    up=zone.b*smoothstep(.18,.81,structure+roll.b*.34)*smoothstep(.05,.76,z);
   }
   float turb=clamp(1.1-1.59*ripple+.91*fine.g,.33,1.96);
   float fog=(.012*backgroundAir+.011*zone.r)*(.36+z);
   float core=(.38*sqrt(thick)+.174*zone.r+.38*zone.a)*ceiling;
   float mass=fog+(core+up*.4)*turb;
   float rim=zone.a*.85+smoothstep(24.,31.78,max(abs(p.x),abs(p.y)))*.49;
   float light=clamp(.62+rim*.44-.41*thick-.27*up-.167*z+.37*ripple+.13*fine.b+.10*small.x,0.,1.);
   vec3 shade=mix(vec3(.087,.078,.075),vec3(.775,.815,.85),light);
   float glow=clamp(zone.g*.9+up*.37,0.,1.);
   shade+=glow*(.78-.56*z+.51*fine.r+.31*roll.r)*vec3(.66,.334,.107);
   float stepA=1.-exp(-ds*mass*strength);
   sum+=(1.-sum.a)*stepA*vec4(shade,1.);
  }
  // From sunlit exteriors the unlit room behind the rim falls away
  // quickly. The first metre remains clear at every perimeter opening.
  if(exterior>.01){
   float recess=smoothstep(.68,4.7,segment)*strength*exterior;
   float shadow=.82*recess;
   sum.rgb=mix(sum.rgb,vec3(.055,.061,.08)*sum.a,.54*shadow);
   sum+=(1.-sum.a)*shadow*vec4(.071,.076,.084,1.);
  }
  if(sum.a<.002)discard;
  gl_FragColor=vec4(sum.rgb/sum.a,sum.a);
 }`;
function make(ctx){
 const {camera,renderer:R,view}=ctx;
 const canvas=R.domElement,scene=new T.Scene(),rows=new Map(),stats=[];
 const pixel=new T.Vector2(),clipZ=new T.Vector2(),inv=new T.Quaternion();
 const near=new T.Frustum(),proj=new T.Matrix4();
 function create(w,fl){
  const z=S.z[w][fl],h=S.z[w][fl+1]-z;
  const extent=new T.Vector3(H-.22,H-.22,h*.5+1.86);
  const a=new Uint8Array(4*F.n*F.n),field=new T.DataTexture(a,F.n,F.n);
  field.minFilter=field.magFilter=T.LinearFilter;
  const u={};
  const params={extent,field,pixel,clipZ,height:h,eye:new T.Vector3(),age:0,twist:fl*11.29,
   eddies:repeatVolume(),section:new T.Vector4(),depthImage:null,exterior:0,backgroundAir:0,strength:1,scale:1,slab:field,hasSlab:0};
  for(let key in params)u[key]={value:params[key]};
  const material=new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,
    depthWrite:false,depthTest:false,transparent:true,toneMapped:false,side:T.BackSide});
  const mesh=new T.Mesh(new T.BoxGeometry(extent.x*2,extent.y*2,extent.z*2),material);
  mesh.name='Indoor smoke · WTC '+w+' · '+fl;
  mesh.visible=false;scene.add(mesh);
  const entry={w,fl,mesh,field,a,u,h,z};
  rows.set(128*w+fl,entry);return entry
 }
 const clear=()=>{
  stats.length=0;for(const row of rows.values())row.mesh.visible=false
 };
 function select(t,o){
  clear();
  const fd=o.floorDisplay;
  if(fd?fd.mode!=='inside'||!fd.indoor:!o.roomAir||!o.towers||o.fireCut||view.fitted||o.peopleOnly||ctx.landing?.enabled&&ctx.landing.clear)return false;
  const pos=camera.position,v=view.view;
  if(!fd&&(t<clock[1].at||t>clock[1].fail+3||pos.z<187||pos.z>518||!ctx.walk&&v[5]>136))return false;
  const candidates=[];
  for(let w=1;w<3;w++){
   const c=clock[w],dt=t-c.fail;
   if(fd?fd.w!==w:o.isolate&&o.inspect!==w)continue;
   if(t<c.at||dt>2.98)continue;
   const [x,y]=S.centre[w],d=max(abs(pos.x-x),abs(pos.y-y));
   if(!fd&&d>196)continue;
   const zRef=d<H&&!ctx.deckCut?pos.z:v[2];
   for(let fl=77;fl<=109;fl++){
    if(fd?fl!==fd.fl:o.slice&&w===o.inspect&&fl>o.level)continue;
    if(floorAbsent(w,fl))continue;
    const z=S.z[w][fl],hi=S.z[w][fl+1];
    const rise=abs((z+hi)*.5-zRef);
    if(!fd&&rise>(d<H&&!ctx.deckCut?5.42:min(52,9+v[5]*.82)))continue;
    candidates.push({w,fl,rise,dt,d})
   }
  }
  if(!candidates.length)return false;
  proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  near.setFromProjectionMatrix(proj);
  candidates.sort((a,b)=>a.rise-b.rise);
  const offsets=U.sway?.offsets(t,o);
  for(const {w,fl,dt,d}of candidates){
   if(stats.length>=(ctx.deckCut?9:6))break;
   const ob=F.measure(w,fl,t,o);
   if(!ob.q.a&&!ob.faces.some(Boolean))continue;
   const r=rows.get(w*128+fl)||create(w,fl),{z,h,u,mesh}=r;
   if(r.last!==ob.stamp){
    r.info=F.raster(ob,r.a);r.field.needsUpdate=true;r.last=ob.stamp
   }
   if(!r.info.visible)continue;
   const heat=ctx.heat?.byW[w]?.find(a=>a.fl===fl&&a.group.visible);
   const [x,y]=S.centre[w],upper=z>=(w===1?359.6:304);
   mesh.position.set(x,y,z);mesh.quaternion.identity();
   if(!fd&&upper&&dt>0){
    const p=U.pose(w,dt);mesh.quaternion.copy(p.q);mesh.position.applyQuaternion(p.q).add(p.d)
   }
   mesh.translateZ(h*.5);
   if(!fd&&w===2)mesh.position.y+=U.windowExterior.shift(z+h*.5,offsets);
   mesh.updateMatrixWorld();
   if(!near.intersectsObject(mesh))continue;
   inv.copy(mesh.quaternion).invert();
   u.eye.value.copy(pos).sub(mesh.position).applyQuaternion(inv);
   const full=fd||ctx.deckCut?1:(1-smooth(96,196,d))*(ctx.walk?1:1-smooth(84,136,v[5]));
   u.strength.value=full*smooth(0,7,t-clock[w].at)*(1-smooth(.22,(w===1?1.94:2.62)+(upper?.235:0),dt));
   if(u.strength.value<.001)continue;
   const c=ctx.deckCut?.w===w?ctx.deckCut:null;
   if(c){
    let n=new T.Vector3(c.dx,c.dy,0).applyQuaternion(inv);
    u.section.value.set(n.x,n.y,c.at-c.dx*(mesh.position.x-x)-c.dy*(mesh.position.y-y),1+n.z)
   }else u.section.value.set(0,0,0,0);
   u.hasSlab.value=heat?.swing?1:0;u.slab.value=heat?.warp||r.field;
   u.age.value=t-clock[w].at;
   u.backgroundAir.value=r.info.mix;
   u.exterior.value=fd||ctx.deckCut?0:smooth(H+1,H+9,d)*(1-smooth(-.1,1.1,dt));
   u.scale.value=o.quality==='high'?1.22:((o.quality==='draft'||ctx.pixelCap<800000)?.64:1);
   mesh.visible=true;stats.push(r.info)
  }
  return stats.length>0
 }
 function floorAbsent(w,fl){
  return !U.heatLevels(w).includes(fl)&&U.openings.bayIndex(w,fl,1)<0
 }
 function draw(depth){
  if(!depth||!stats.length)return;
  for(const {mesh,u}of rows.values())if(mesh.visible)u.depthImage.value=depth;
  pixel.set(1/canvas.width,1/canvas.height);clipZ.set(camera.near,camera.far);
  const auto=R.autoClear;
  R.autoClear=false;
  try{R.render(scene,camera)}finally{R.autoClear=auto}
 }
 return {stats,select,draw,clear}
}
U.roomSmoke=make;U.roomSmoke.noise=repeatVolume
})(SiteStudy);
