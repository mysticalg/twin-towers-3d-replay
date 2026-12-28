/* Indexed, inspectable schematic mannequin groups. The same world-space
   functions drive tags, split motion, contact patches and exports. No
   clinical inference or actual recovery locations are rendered here. */
((U)=>{
'use strict';
const {T,smooth,landingStudy:L}=U;
const C=L.coverage,{cos,sin,max,min,abs}=Math;
const ref=new T.Vector3(),dq=new T.Quaternion(),spin=new T.Quaternion(),Z=new T.Vector3(0,0,1),Y=new T.Vector3(0,1,0);
function useBatch(b){
 // Two figures per row so that even minimum WebGL2 texture limits suffice.
 const arr=new Float32Array(24*4*Math.ceil(b.k/2));
 const texture=new T.DataTexture(arr,24,Math.ceil(b.k/2),T.RGBAFormat,T.FloatType);
 texture.minFilter=texture.magFilter=T.NearestFilter;texture.needsUpdate=true;
 const mat=b.mesh.material;
 mat.uniforms.regions={value:texture};mat.uniforms.segmentModel={value:0};
 let dirty=false;
 const finish=b.finish;
 b.finish=function(){
  mat.uniforms.segmentModel.value=dirty?1:0;
  if(dirty)texture.needsUpdate=true;
  dirty=false;finish.call(b)
 };
 b.section=(i,r,c,t,look,joints,yaw,px,py,pz)=>{
  const start=i*48;
  dirty=true;
  if(!C.on(r,c)||t<r.fit.release){arr.fill(0,start,start+48);return}
  const d=C.plan(r,c.draw);
  if(t<d.start){arr.fill(0,start,start+48);return}
  for(let k=0;k<6;k++){
   const j=start+8*k,a=d.paths[k],size=C.displayScale(d,a,t);
   const ratio=d.per[k],elapsed=max(0,min(t,a.end)-d.start);
   if(c.represented&&ratio===0&&t>=d.last){arr[j+3]=-1;continue}
   // Coverage is encoded apart from motion. Zero means unmodified rig.
   arr[j+3]=1+ratio;
   if(a.base){
    arr[j]=arr[j+1]=arr[j+4]=arr[j+5]=arr[j+6]=0;
    arr[j+2]=size<1&&t>a.end?-(1-size)*(pz-C.ground(a,t))*smooth(0,.25,t-a.end):0;
    arr[j+7]=size;
    continue
   }
   const p=C.here(a,t);
   const ang=max(0,min(1,(a.end-t)/.61));
   dq.setFromAxisAngle(Z,a.spin*elapsed/(1+.29*elapsed));
   dq.multiply(spin.setFromAxisAngle(Y,a.pitch*sin(elapsed*1.91)*.54*ang));
   C.joint(k,ref,look,joints,yaw).applyQuaternion(dq).multiplyScalar(size);
   arr[j]=p[0]-px-ref.x;arr[j+1]=p[1]-py-ref.y;arr[j+2]=p[2]-pz-ref.z-(1-size)*a.radius*smooth(0,.25,t-a.end);
   dq.toArray(arr,j+4);
   for(let u=4;u<8;u++)arr[j+u]*=size
  }
 }
}
function patches(scene){
 const maxCount=2316*6;
 const geo=new T.InstancedBufferGeometry(),src=new T.PlaneGeometry(2,2);
 geo.setIndex(src.index);geo.setAttribute('position',src.getAttribute('position'));
 const attr=name=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(maxCount*4),4);
  a.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,a);return a
 };
 const pos=attr('stamp'),info=attr('shape');
 // These 3D marks only signify simulated contact. Shape and size do
 // not encode trauma, a quantity of blood, or any reported staining.
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  vertexShader:'attribute vec4 stamp;attribute vec4 shape;varying vec3 local;varying float aged;void main(){vec2 p=position.xy;local=vec3(p,shape.x);aged=abs(shape.w)-1.;vec2 b=p*vec2(1.,.71)*stamp.w;float a=shape.x*4.,s=sin(a),c=cos(a);b=mat2(c,s,-s,c)*b;vec3 center=stamp.xyz+vec3(b,dot(b,shape.yz));gl_Position=projectionMatrix*modelViewMatrix*vec4(center,1.);if(shape.w<0.)gl_Position.z=gl_Position.z*.28-.57*gl_Position.w;}',
  fragmentShader:'varying vec3 local;varying float aged;void main(){vec2 p=local.xy;float d=length(p);float rim=.811+.072*sin(8.*p.y+local.z)*sin(p.x*6.)+.025*sin(p.y*14.-5.*p.x);float a=1.-smoothstep(rim-.174,rim+.04,d);if(a<.042)discard;gl_FragColor=vec4(mix(vec3(.37,.117,.081),vec3(.196,.132,.098),aged),.83*a);}'
 });
 const mesh=new T.Mesh(geo,mat);
 mesh.visible=false;mesh.frustumCulled=false;mesh.name='Illustrative contact patches';mesh.renderOrder=1;scene.add(mesh);
 let n=0;
 function reset(){mesh.visible=false;n=0}
 function add(r,t,c,selected){
  if(!C.eligible(c)||!c.stains||!C.ok(r)||t<r.fit.release||n>=maxCount)return;
  const d=C.on(r,c)?C.plan(r,c.draw):null;
  const groups=d?.groups||[{base:true,k:0,r,end:r.end,x:r.fit.where.x,y:r.fit.where.y}];
  for(let a of groups){
   if(t<a.end||d&&c.represented&&a.total===0&&t>=d.last)continue;
   const seed=U.random(19*r.key+1429*a.k+7*c.draw);
   const x=a.x,y=a.y,big=a.base;
   const g=C.ground(a,t),size=(big?.46:.22)*C.displayScale(d,a,t)*(1+seed*.23)*smooth(0,.38,t-a.end);
   if(size<.001)continue;
   let gx=0,gy=0;
   const f=U.groundStudy?.topAt;
   if(f&&abs(f(x,y,t)-g)<.12){
    gx=(f(x+.12,y,t)-f(x-.12,y,t))/.24;gy=(f(x,y+.12,t)-f(x,y-.12,t))/.24;
    if(abs(gx)>3||abs(gy)>3)gx=gy=0
   }
   pos.setXYZW(n,x,y,g+.021,size);
   info.setXYZW(n++,seed*9,gx,gy,(selected?-1:1)*(1+C.patina(a,t)))
  }
 }
 function finish(){
  mesh.visible=n>0;geo.instanceCount=n;
  if(n)for(let a of [pos,info]){
   a.clearUpdateRanges?.();a.addUpdateRange?.(0,n*4);a.needsUpdate=true
  }
 }
 return {add,reset,finish,get count(){return n}}
}
Object.assign(C,{useBatch,patches})
})(SiteStudy);
