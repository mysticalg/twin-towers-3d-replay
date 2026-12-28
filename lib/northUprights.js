/* The same outline fit serves both Replay and Core sections. */
((U)=>{
'use strict';
const {T,Batch,clamp}=U;
const beams=Spire.decode(UPRIGHT);
function posts(ctx){
 // Only the vertical stock and its flanges use the detailed rail mesh.
 // The same floor beams and braces stay on their seats for the entire shot.
 // Below the ninth level, independent low sections and their hinges
 // now replace the old continuous rail. Filter once when building the mesh.
 const stock=Spire.verticals(beams),cut=U.coreSections.foundation.cut;
 const state=Spire.state(beams,0),limit=state.length/3;
 const tmp=new Float32Array(stock.length);
 let used=0;
 for(let i=0;i<stock.length;i+=25){
  if(Math.min(stock[i+18],stock[i+19])<cut-.002)continue;
  tmp.set(stock.subarray(i,i+25),used);used+=25
 }
 const raw=tmp.subarray(0,used);
 const cube=new Batch();cube.box(0,0,0,1,1,1,0xffffff);
 const g=new T.InstancedBufferGeometry().copy(cube.geom());
 let data=new T.InstancedInterleavedBuffer(raw,25);
 g.instanceCount=raw.length/25;
 for(let [name,k,s] of [['jointA',3,0],['shiftA',3,3],['jointB',3,6],['shiftB',3,9],['size',3,12],['tint',3,15],['heights',3,18],['toPlan',4,21]])g.setAttribute(name,new T.InterleavedBufferAttribute(data,k,s));
 const vert=`
 attribute vec3 jointA,shiftA,jointB,shiftB,size,tint,heights;
 attribute vec4 toPlan;
 uniform float frame;
 uniform vec3 axis[NSLOTS];
 varying vec3 dc,nr,pt;
 vec3 at(float v){int k=int(v);return mix(axis[k],axis[k+1],fract(v));}
 vec3 joint(vec3 j){return mix(at(j.x),at(j.y),j.z);}
 void main(){
  vec3 a=joint(jointA)+shiftA,b=joint(jointB)+shiftB;
  vec2 undo=1.-smoothstep(291.-.56*max(vec2(0.),heights.xy-186.),vec2(382.),vec2(frame))*smoothstep(vec2(74.),vec2(185.),heights.xy)*smoothstep(vec2(195.),vec2(216.),heights.xy);
  a.xy+=toPlan.xy*undo.x;b.xy+=toPlan.zw*undo.y;
  vec3 t=b-a;float len=length(t);t=len<.0001?vec3(0.,0.,1.):t/len;
  vec3 q=vec3(cos(size.z),sin(size.z),0.);
  if(size.z< -9.&&length(t.xy)>.02)q=normalize(vec3(-t.y,t.x,0.));
  if(abs(dot(q,t))>.96)q=abs(t.z)<.8?vec3(0.,0.,1.):vec3(1.,0.,0.);
  vec3 v=normalize(cross(t,q)),u=cross(v,t);
  mat3 rot=mat3(u,v,t);
  pt=.5*(a+b)+rot*(position*vec3(size.x,size.y,len+.024));
  nr=rot*normal;
  dc=tint*vec3(.67,.64,.62);
  gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
 }`;
 const frag=`varying vec3 dc,nr,pt;uniform vec3 Sun,Air;
 void main(){
  if(pt.z<.03)discard;
  vec3 n=gl_FrontFacing?nr:-nr;
  float haze=min(.34,1.-exp(-.00019*max(0.,distance(cameraPosition,pt)-195.)));
  vec3 c=dc*(vec3(.51,.59,.63)+max(0.,dot(n,Sun))*vec3(.97,.88,.76));
  #ifdef STUDY
   c=(dc*.95+vec3(.09,.23,.28))*(.79+.62*max(0.,dot(n,Sun))+.16*abs(n.z));
   haze=0.;
  #endif
  gl_FragColor=vec4(mix(c,Air,haze),1.);
 }`;
 let u={...ctx.shared,frame:{value:0},axis:{value:state}};
 let mat=new T.ShaderMaterial({defines:{NSLOTS:limit,...(ctx.sectionStudio?{STUDY:1}:{})},uniforms:u,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide});
 let mesh=new T.Mesh(g,mat);mesh.name='North • tracked residual frame';mesh.frustumCulled=false;ctx.scene.add(mesh);
 let last=-1;
 return (seconds,visible)=>{
  const k=clamp(seconds*30,0,1210);
  mesh.visible=visible;
  if(last!==k){u.frame.value=k;Spire.braceTiers(beams,k,Spire.state(beams,k,true,state));last=k}
  return state
 }
}
Object.assign(U,{beams,northUprights:posts});
})(SiteStudy);
