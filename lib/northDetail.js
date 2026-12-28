// Shared, perspective-aware North Tower cloud and outlet renderer.
// The same fields, trajectories and optical integrator are used by the
// standalone North study. No camera-dependent imagery enters this pass.
((U)=>{
'use strict';
const {T,C1,smooth,clamp}=U;
let shape;
function source(){
 if(shape)return shape;
 const d=NORTH_DETAIL();
 for(const name of ['profiles','ridges','hanging','outflow','crown']){
  const str=atob(d[name]),bytes=new Uint8Array(str.length);
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
  d[name]=bytes
 }
 d.scene.crown=new Uint16Array(d.crown.buffer);
 d.scene.fork=d.ground.fork;d.scene.counterArc=d.ground.counterArc;
 d.sections=FallingSections.prepare(NORTH_RELEASES,{columns:CORE_SECTIONS.stock});
 FieldParts.addLip(d.parts);
 OriginFit.assemble(d.parts,[],d.scene,Graphics.leadingPieces(d.scene),{columns:CORE_SECTIONS.stock});
 shape=d;return d
}
// The enclosing renderer owns the WebGL context. Track only allocations
// made by this study, so large atlases can be freed after the event.
function allocation(gl){
 const saved=[],methods=new Map();
 const proxy=new Proxy(gl,{get(g,key){
  let f=g[key];if(typeof f!=='function')return f;
  if(methods.has(key))return methods.get(key);
  const drop=key.startsWith('create')&&g['delete'+key.slice(6)];
  const cb=drop?function(...args){
    const a=f.apply(g,args);saved.push([drop,a]);return a
  }:f.bind(g);
  methods.set(key,cb);return cb
 }});
 return {gl:proxy,dispose(){
  while(saved.length){const [release,ob]=saved.pop();release.call(gl,ob)}
 }}
}
function connect(ctx,rt){
 const R=ctx.renderer,gl=R.getContext(),cam=ctx.camera;
 let pass=null,target=null,failed=false,age=0,framebuffer=null;
 const limited=(navigator.deviceMemory||8)<=3||gl.getParameter(gl.MAX_TEXTURE_SIZE)<7040;
 function drop(){
  pass?.dispose();pass=null;framebuffer=null;target?.dispose();target=null;age=0
 }
 function create(compact){
  const group=allocation(gl),canvas={width:1,height:1};
  try{
   const config={gl:group.gl,compact,cells:compact?121:196};
   const job=Graphics.prepare(canvas,config);
   const field=Graphics.setup(canvas,source(),undefined,job);
   return {field,canvas,compact,dispose:group.dispose}
  }catch(e){group.dispose();throw e}
 }
 function reset(){
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  R.resetState()
 }
 gl.canvas?.addEventListener?.('webglcontextrestored',()=>{drop();failed=false});
 function prepare(t,opt){
  const dt=t-C1;
  if(failed||dt<.96||dt>34.7||!(opt.puffs||opt.clouds)){
   if(pass&&++age>36)drop();
   return null
  }
  const gain=opt.clouds?smooth(1.20,2.15,dt)*(1-smooth(23,34.7,dt)):0;
  if(gain===0&&(!opt.puffs||dt>15))return null;
  age=0;
  const compact=opt.quality==='draft'||opt.quality==='low'||limited;
  if(!pass||pass.compact!==compact){
   R.setRenderTarget(null);drop();reset();
   try{
    pass=create(compact);
    target=rt(1,1,T.UnsignedByteType,true)
   }catch(e){
    console.error('North detail unavailable',e);failed=true;drop();return null
   }finally{reset()}
  }
  return {dt,gain,jet:opt.puffs&&dt<=15}
 }
 function draw(state,opt,solid,rayMatrix,view){
  const {field,canvas}=pass,{dt,gain,jet}=state;
  const {width:w,height:h}=solid;
  if(target.width!==w||target.height!==h)framebuffer=null;
  target.setSize(w,h);target.depthTexture.image.width=w;target.depthTexture.image.height=h;
  R.setRenderTarget(target);
  framebuffer??=gl.getParameter(gl.FRAMEBUFFER_BINDING);
  const scene=[solid.texture,solid.depthTexture].map(t=>R.properties.get(t).__webglTexture);
  R.setRenderTarget(null);
  reset();
  try{
   canvas.width=w;canvas.height=h;
   const span=2*Math.max(25,cam.position.distanceTo(new T.Vector3(0,0,Math.max(90,375-2.87*dt*dt))))/cam.projectionMatrix.elements[5];
   field.draw({t:dt*30,span,flags:3,scene,framebuffer,
    rayMatrix:rayMatrix.elements,eye:cam.position.toArray(),axis:view.toArray(),near:cam.near,far:cam.far,
    hideJets:!jet,windows:opt.windows!==false&&!opt.onlyOutlets?.length,
    candidates:!!opt.uncertain&&!opt.onlyOutlets?.length,onlyOutlets:opt.onlyOutlets,trails:opt.trails,
    jetGain:clamp(opt.puffDensity??1,.25,4),
    bankMix:gain*(opt.thinBank?.31:1),smokeMix:opt.smoke?gain:0,rayStride:pass.compact?1.23:1});
  }finally{reset()}
  return target
 }
 return {prepare,draw,drop,get stats(){return pass?{body:pass.field.volume.dim,
  jets:pass.field.jets.dim,light:pass.field.resolution}:null}}
}
function geometry(n,opts,mesh){
 const parts=source().parts,{panels,edges}=parts.assembly;
 for(let k=0;k<panels.length;k++){
  const [a,b]=parts.spans[k];
  if(n<=panels[k].start||!opts.illustrated&&(n<a||n>b))continue;
  const row=FieldParts.panelPose(parts,n,k);
  if(row)FieldParts.build(row,k,!!opts.colorParts,mesh,true)
 }
 const rows=[];
 for(const q of edges){
  if(n<=q.start||q.id==='Fork1'&&!opts.tip)continue;
  if(!opts.illustrated&&(q.firstSeen==null||n<q.firstSeen||n>q.lastSeen))continue;
  if(q.draw)q.draw(q.pose(n),mesh);
  else rows.push(...Graphics.edgeRows(q,n))
 }
 if(rows.length)SmallParts.emit(rows,n,mesh,[],false,null,true)
}
U.northDetail={source,connect,geometry}
})(SiteStudy);
