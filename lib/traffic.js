/* A report covers an area. A mesh occupies one possible space in it.
   Report intervals never interpolate through gaps. The two optional map
   indexes are mutually exclusive and never added to the main observations. */
((U)=>{
'use strict';
const D=window.VEHICLES;if(!D||!U.rigPrototype)return;
const {T,S,C1,C2,START,END,A1,A2,E7,clamp,random,color}=U;
const {min,max,PI,sin,cos,abs,floor,hypot}=Math;
const rad=PI/180;
const list=D.units,lookup=new Map(),sets=[[],[],[]];
function index(u,n){
 u.layer=n;u.group=D.scale[u.z][4];u.className=D.scale[u.z][0];
 lookup.set(u.key,u);
 for(let i=0;i<u.parts.length;i++)sets[n].push({u,g:u.parts[i],i})
}
for(const u of list)index(u,0);
for(const row of D.leads||[]){
 const [key,z,name,a,b,x,y,h,d,place,r,source]=row;
 const g={a,b,pos:[x,y,h,d],place,r,basis:'M',refs:[source===1?'map0':'map1'],act:source===1?'Map window':'Map snapshot',note:source===1?'A community plot for this part of the day. Presence at a particular second within the window is unknown.':'The public snapshot places a vehicle here around the first tower collapse. This gives no arrival or departure time.'};
 index({key,z,name,crew:[],parts:[g]},source)
}
function now(u,t){return u.parts.findIndex(p=>t>=p.a&&t<p.b)}
const vert=`
attribute vec3 albedo;
attribute vec4 mark,pose,paint,trim,extra;
uniform vec3 Sun;
varying vec3 c,n,P;
varying vec3 glyph;
varying vec2 dust;
varying float pick;
void main(){
 vec3 a=position,normal0=normal;
 float k=mark.x;
 glyph=vec3(-1.);
 vec3 m=albedo;
 if(k==1.)m=paint.rgb;
 if(k==2.)m=trim.rgb;
 if(k==3.)m=vec3(.139,.231,.279);
 if(k==4.)m=vec3(.805,.086,.071);
 if(k==5.)m=vec3(.108,.333,.641);
 if(k==6.){m=paint.rgb;glyph=vec3(mark.yz,extra.x);}
 if(mark.w>.5&&extra.z>.5){
  float span=extra.z>1.5?5.57:4.82;
  if(mark.w>1.5){
   a.x=11.87+(a.x-6.065);
   a.z+=12.12;
  }else{
   float u=(a.x+span)*(extra.z>1.5?1.535:1.894);
   float g=a.z-3.155;
   a.x=-.94+u*.722-g*.692;
   a.z=3.155+u*.692+g*.722;
   normal0.xz=mat2(.722,.692,-.692,.722)*normal0.xz;
  }
 }
 float damage=trim.w;
 if(extra.w>.5){
  float hold=a.y;a.y=1.455-a.z;a.z=hold+1.201;normal0.yz=vec2(-normal0.z,normal0.y);
 }
 if(damage>.1){
  float dx=sin(a.x*1.69+.72*a.y+pose.x)*.5+.5;
  a.z*=1.-damage*smoothstep(.4,2.65,a.z)*(.175+.32*dx);
  a.y+=damage*.135*sin(a.x*3.4+pose.y)*a.z;
 }
 float co=cos(pose.w),si=sin(pose.w);
 mat2 turn=mat2(co,si,-si,co);
 n=vec3(turn*normal0.xy,normal0.z);
 P=vec3(turn*a.xy,a.z)+pose.xyz;
 vec3 shade=vec3(.71,.729,.749)+n.z*.131+vec3(.244,.234,.188)*max(0.,dot(Sun,n));
 if(k==3.){
  vec3 V=normalize(cameraPosition-P);
  m+=vec3(.15,.19,.22)*pow(1.-abs(dot(n,V)),2.);
 }
 c=m*shade;
 dust=vec2(paint.w,damage);
 pick=extra.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
`;
const frag=`
uniform sampler2D codes;
uniform vec3 Air;
varying vec3 c,n,P;
varying vec3 glyph;
varying vec2 dust;
varying float pick;
float hash(vec2 v){
 vec3 p=fract(vec3(v.xyx)*vec3(.2131,.1177,.1393));
 p+=dot(p,p.yzx+18.3);return fract((p.x+p.y)*p.z);
}
void main(){
 vec3 outc=c;
 if(glyph.z>=0.){
  vec2 g=vec2(mod(glyph.z,8.),floor(glyph.z/8.));
  vec2 uv=(g+clamp(glyph.xy,.009,.991))/vec2(8.,32.);
  vec4 t=texture2D(codes,uv);
  outc=mix(outc,t.rgb,t.a);
 }
 if(dust.x+dust.y>.01){
  float a=hash(floor((P.xy+P.z)*17.)),b=hash(floor((P.xy+P.z)*2.5));
  float s=n.z*.2+.515+a*.22+b*.116;
  outc=mix(outc,vec3(.728,.717,.689)*s,clamp((.36+.5*n.z+a*.13)*dust.x,0.,1.));
  outc=mix(outc,vec3(.199,.184,.17)*(.68+b*.72)+s*.117,dust.y*clamp(1.13-.5*b,0.,1.));
 }
 if(pick>.5)outc+=vec3(.067,.041,.00);
 float dist=length(cameraPosition-P);
 outc=mix(outc,Air,1.-exp(-max(0.,dist-120.)*.00022));
 gl_FragColor=vec4(outc,1.);
}
`;
function printBoard(){
 const el=document.createElement('canvas');el.width=1024;el.height=1536;
 const q=el.getContext('2d'),names=new Map();
 q.textAlign='center';q.textBaseline='middle';
 for(const u of lookup.values()){
  if(names.size>=256)break;
  let word=u.badge??'';
  if(!word&&/^([EL]|HR|S|B)\d+$/.test(u.key))word=u.key.replace(/^[A-Z]+/,'');
  if(!word&&u.group==='Police'&&!['plainvan','unmarked','plainSUV'].includes(u.z))word='POLICE';
  if(!word)continue;
  if(!names.has(word)){
   const j=names.size,i=j%8,k=31-floor(j/8);
   names.set(word,j);q.fillStyle='#fff6d0';q.strokeStyle='#2c3941';
   q.lineWidth=3;q.font='bold 40px Arial, sans-serif';
   q.strokeText(word,i*128+64,k*48+26,118);
   q.fillText(word,i*128+64,k*48+26,118)
  }
  u.glyph=names.get(word)
 }
 const tex=new T.CanvasTexture(el);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 return tex
}
const palettes={
 Fire:[0xb9332a,0xf1e3c2],Police:[0xe4e9e9,0x2362a2],Medical:[0xf3f0e7,0xc43130],Military:[0x4b5441,0x212d27],Works:[0xce762d,0xf2d86a],
 Civilian:[0xc9c7ba,0x59626c]
};
const paints={concar:[0xd1d5cd,0x32576f],consuv:[0xf2f0e4,0x376fbb],conpick:[0xe6e4d9,0x365992],utility:[0xe4dfcf,0x3d6592],taxi:[0xe6ab28,0x26313d],bus:[0xdde2df,0x2a5689],service:[0xe4e3de,0x296c9f],dozer:[0xdc992f,0x333c41],loader:[0xe6a52d,0x333c41],medvan:[0xe5e6df,0x3a7697],box:[0xc6cbd0,0x8c2e26],crane:[0xe8a531,0x30383b]};
const cars=[0xe4e1d6,0x254552,0xa32821,0x5a1c1e,0x232e39,0x2e3741,0x8e978d,0x414e62,0x566471,0xb9bcb3,0x365651];
function newBatch(z,near,cap,mat,root){
 const base=U.rigPrototype(z,near),g=new T.InstancedBufferGeometry();
 for(const [k,v]of Object.entries(base.attributes))g.setAttribute(k,v);
 g.setIndex(base.index);
 for(const k of ['pose','paint','trim','extra'])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage));
 const mesh=new T.Mesh(g,mat);
 mesh.visible=false;mesh.frustumCulled=false;mesh.name=z+(near?' · detail':' · distant');
 root.add(mesh);
 return {mesh,g,cap,count:0}
}
function create(ctx){
 const {scene,shared,camera,view}=ctx,root=new T.Group();
 root.name='Street vehicles · reported areas';scene.add(root);
 const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:{Sun:shared.Sun,Air:shared.Air,codes:{value:printBoard()}},side:T.DoubleSide,toneMapped:false});
 const batches=new Map(),bounds={},spots=[],active=[],seen=new Set(),ray=new T.Raycaster();
 const v3=new T.Vector3(),p2=new T.Vector2(),p3=new T.Vector3();
 let focus=null,layer=0,filter='All',last=null;
 for(let s of sets)for(const e of s)bounds[e.u.z]=(bounds[e.u.z]||0)+(e.g.many?.length||1);
 const count=Object.values(bounds).reduce((a,v)=>a+v,0);
 const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x152023,transparent:true,opacity:.255,depthWrite:false}),count+1),p=new T.Object3D();
 shade.count=0;shade.frustumCulled=false;shade.name='Ground contact';root.add(shade);
 const halo=new T.Mesh(new T.RingGeometry(.953,1,72),new T.MeshBasicMaterial({color:0xffd48a,side:T.DoubleSide,transparent:true,opacity:.94,depthWrite:false}));
 halo.visible=false;root.add(halo);
 const area=new T.Mesh(new T.RingGeometry(.973,1,128),new T.MeshBasicMaterial({color:0xe4b371,opacity:.72,depthWrite:false,side:T.DoubleSide,transparent:true}));
 area.visible=false;root.add(area);
 let wide=false;
 const stats={};
 function put(z,near){
  const tag=z+(near?'1':'0');
  if(!batches.has(tag))batches.set(tag,newBatch(z,near,bounds[z],mat,root));
  return batches.get(tag)
 }
 function update(t,opt){
  root.visible=!!(opt.vehicles&&opt.city&&!ctx.deckCut&&!opt.exposeHeat&&!opt.isolate&&!opt.slice&&!opt.cutaway&&!view.fitted&&(!U.player||U.player.state.mode==='replay'));
  spots.length=0;active.length=0;last=null;halo.visible=area.visible=false;shade.count=0;
  Object.assign(stats,{drawn:0,vehicles:0,entries:0});
  if(!root.visible)return;
  const [width,height]=view.dims,cam=camera.position,focal=height/2*camera.projectionMatrix.elements[5];
  for(const b of batches.values())b.count=0;
  let n=0;
  for(const item of sets[layer]){
   const {u,g,i}=item,z=u.z,selected=focus===u;
   if(t<g.a||t>=g.b||filter!=='All'&&filter!==u.group&&!selected)continue;
   active.push(item);
   const [,L,W,H]=D.scale[z];
   if(selected){
    last=item;
    const [x,y,h,d]=g.pos;
    halo.visible=true;halo.position.set(x,y,h+.135);
    halo.rotation.z=d*rad;
    if(wide){area.visible=true;area.scale.set(g.r,g.r,1);area.position.set(x,y,max(.14,h+.15))}
    halo.scale.set(g.many?19:L*.708,g.many?13:W*1.14,1)
   }
   const fire=g.act==='Burned',down=g.act==='Overturned',damaged=fire?1:g.act==='Damaged'?.68:down?.26:0;
   const raised=g.act==='Aerial rescue';
   let [rgb,band]=g.colors||paints[z]||palettes[u.group];
   let part=0;
   for(const m of g.many||[g.pos]){
    const [x,y,h,a]=m,r=a*rad;
    stats.vehicles++;
    const px=v3.set(x,y,h+H*.49).project(camera);
    if(px.z< -1||px.z>1)continue;
    const dist=cam.distanceTo(p3.set(x,y,h+H*.48));
    const scale=focal/max(.1,dist),margin=scale*L*(raised?1.7:.87);
    const sx=(px.x+1)*width*.5,sy=(1-px.y)*height*.5;
    if(sx< -margin||sx>width+margin||sy< -margin||sy>height+margin||margin<.73)continue;
    const hi=margin>56||selected||raised;
    const b=put(z,hi),{pose,paint,trim,extra}=b.g.attributes;
    const id=b.count++;
    stats.drawn++;
    if(['sedan','lot','suv','van','pickup','unmarked','plainSUV','plainvan'].includes(z)&&!g.colors)rgb=cars[floor(random(x*37+y*13+part++)*cars.length)];
    const dusty=(g.dust??0)*clamp((t-C2-11)/21);
    pose.setXYZW(id,x,y,h,r);
    paint.setXYZW(id,...color(rgb),dusty);
    trim.setXYZW(id,...color(band),damaged);
    extra.setXYZW(id,u.glyph??-1,selected?1:0,raised?(z==='tower'?2:1):0,down?1:0);
    if(margin>1.4){
     p.position.set(x-shared.Sun.value.x*.45,y-shared.Sun.value.y*.45,h+.026);
     p.scale.set(L*.967,(down?H:W)*1.096,1);
     p.rotation.z=r;p.updateMatrix();shade.setMatrixAt(n++,p.matrix)
    }
    spots.push({item,x,y,z:h,r,L,W:down?H:W,H:down?W:H,sx,sy,margin,depth:dist,raised})
   }
  }
  shade.count=n;shade.visible=!!n;
  if(n)shade.instanceMatrix.needsUpdate=true;
  stats.entries=active.length;
  for(const {mesh,g,count}of batches.values()){
   mesh.visible=count>0;g.instanceCount=count;
   if(count)for(const key of ['pose','paint','trim','extra'])g.attributes[key].needsUpdate=true
  }
 }
 function pick(x,y,t,person){
  if(!root.visible||!spots.length)return null;
  const [W,H]=view.dims;ray.setFromCamera(p2.set(2*x/W-1,1-2*y/H),camera);
  const o=ray.ray.origin,d=ray.ray.direction;
  let best=null,dist=Infinity;
  if(person){
   const who=ctx.street.spots.find(q=>q.a===person);
   if(who)dist=o.distanceTo(v3.set(who.xx,who.yy,who.z))-.36
  }
  for(const s of spots){
   if(hypot(s.sx-x,s.sy-y)>max(s.margin,7)&&s.depth>s.L)continue;
   const cs=cos(s.r),sn=sin(s.r),a=o.x-s.x,b=o.y-s.y;
   const ox=a*cs+b*sn,oy=b*cs-a*sn,dx=d.x*cs+d.y*sn,dy=d.y*cs-d.x*sn;
   const z=o.z-s.z;
   let lo=0,hi=dist;
   for(const [p,v,q,t1]of [[ox,dx,-s.L/2,s.L/2],[oy,dy,-s.W/2,s.W/2],[z,d.z,.05,s.H]]){
    const j=(q-p)/(v||.00000001),k=(t1-p)/(v||.00000001);
    lo=max(lo,min(j,k));hi=min(hi,max(j,k))
   }
   if(lo>=hi)continue;
   const check=U.player?.traffic?.clearSight;
   if(check?!check(s.x,s.y,s.z+s.H*.64,o.x,o.y,o.z,D.walls||[]):ctx.street?.blocked?.(s.x,s.y,s.z+s.H*.69,t))continue;
   dist=lo;best=s.item
  }
  return best
 }
 return {root,active,spots,stats,update,pick,get area(){return wide},set area(v){wide=v},get current(){return last},get focus(){return focus},set focus(u){focus=u},get layer(){return layer},set layer(a){layer=a},get filter(){return filter},set filter(a){filter=a}}
}
U.trafficIndex={list,lookup,sets,now};U.makeTraffic=create;
})(SiteStudy);
