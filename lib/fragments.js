/* Re-use the local North Tower study's actual panel axes and post fits.
   Released fragments, wake grains and falling flecks without a track are schematic.
   No solid piece is labelled with a physical recovery identity. */
((U)=>{
'use strict';
const {T,S,N,B,V,Q,H,A1,A2,C1,C2,clock,P,Z,mn,mx,abs,cos,sin,exp,rad,tau,mod,clamp,mix,smooth,pulse,color,random,gen,getTick,curve,hermite,hm,signed,faceNames,outward,left,plots,wall,bayPosition,floorAt,paramFlight,approach,pose,place,move,bands,front,Batch,X,Y,up,add,scale,cross,unit,shader,panelData,panelPoint,njet,forks}=U;
const rr=(i,n)=>random(Math.imul(i,127)+n*79);
const off=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
const beams=Spire.decode(UPRIGHT);
function posts(ctx){
 const raw=Spire.members(beams.levels),state=Spire.state(beams,0),limit=state.length/3;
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
  vec2 undo=1.-smoothstep(291.-.56*max(vec2(0.),heights.xy-186.),vec2(382.),vec2(frame))*smoothstep(vec2(74.),vec2(185.),heights.xy);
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
  gl_FragColor=vec4(mix(c,Air,haze),1.);
 }`;
 let u={...ctx.shared,frame:{value:0},axis:{value:state}};
 let mat=new T.ShaderMaterial({defines:{NSLOTS:limit},uniforms:u,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide});
 let mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;ctx.scene.add(mesh);
 let last=-1;
 return (time,o)=>{
  let k=clamp((time-C1)*30,0,1210);
  mesh.visible=k>196&&o.towers&&o.core&&(!o.isolate||o.inspect===1);
  if(!mesh.visible||last===k)return;
  u.frame.value=k;Spire.state(beams,k,true,state);last=k
 }
}
function panels(ctx){
 const g=new T.BufferGeometry(),capacity=112000;
 let attr=new T.InterleavedBuffer(new Float32Array(capacity*9),9);attr.setUsage(T.DynamicDrawUsage);
 for(let [n,start] of [['position',0],['normal',3],['albedo',6]])g.setAttribute(n,new T.InterleavedBufferAttribute(attr,3,start));
 let mat=shader(ctx);mat.defaultAttributeValues.mark=[0,0,0,0];
 let mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;ctx.scene.add(mesh);
 let last=-1,clr=false,include=true;
 let vertices=[];
 return (time,o)=>{
  let k=clamp((time-C1)*30,0,553);mesh.visible=o.debris&&k>68;
  if(!mesh.visible||k===last&&clr===o.colorParts&&include===o.illustrated)return;
  vertices.length=0;
  for(let i=0;i<panelData.spans.length;i++){
   let [a,b]=panelData.spans[i],start=i===1?139:i===13?146:i===0?73:a-75;
   if(k<start||(!o.illustrated&&(k<a||k>b)))continue;
   let r=FieldParts.panelPose(panelData,k,i);
   if(r)FieldParts.build(r,i,!!o.colorParts,vertices,false)
  }
  if(vertices.length>attr.array.length)throw Error('Panel vertex buffer capacity exceeded');
  if(vertices.length){
   attr.array.set(vertices);attr.clearUpdateRanges();attr.addUpdateRange(0,vertices.length);attr.needsUpdate=true
  }
  g.setDrawRange(0,vertices.length/9);last=k;clr=o.colorParts;include=o.illustrated;
 }
}
// Points are oriented fragments. A separate, depth-tested luminous billboard marks
// a photographed brightening, without suggesting its energy release or duration.
function instances(ctx,max,lit=true){
 let g=new Batch();g.box(0,0,0,1,1,1,0xffffff);
 let mesh=new T.InstancedMesh(g.geom(),shader(ctx,lit?'':'UNLIT'),max);mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*max),3).setUsage(T.DynamicDrawUsage);
 ctx.scene.add(mesh);
 let n=0,mat=new T.Matrix4(),q=new Q(),e=new T.Euler(),a=new V(),b=new V();
 function push(p,dx,dy,dz,ax,ay,az,c){
  if(n>=max||dx<.009||dy<.009||dz<.009||p[2]<.09||p[2]>600)return;
  q.setFromEuler(e.set(ax,ay,az,'ZXY'));
  mat.compose(a.fromArray(p),q,b.set(dx,dy,dz));mesh.setMatrixAt(n,mat);mesh.instanceColor.setXYZ(n,c[0],c[1],c[2]);n++;
 }
 function start(){n=0}
 function finish(){
  mesh.count=n;mesh.visible=n>0;
  if(n)for(let b of [mesh.instanceMatrix,mesh.instanceColor]){
   b.clearUpdateRanges();b.addUpdateRange(0,n*b.itemSize);b.needsUpdate=true
  }
 }
 return {push,start,finish}
}
function lightSpots(ctx,max){
 const g=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(2,2);
 g.index=base.index;g.setAttribute('position',base.attributes.position);
 const center=new T.InstancedBufferAttribute(new Float32Array(4*max),4).setUsage(T.DynamicDrawUsage);
 const tint=new T.InstancedBufferAttribute(new Float32Array(4*max),4).setUsage(T.DynamicDrawUsage);
 g.setAttribute('place',center);g.setAttribute('hue',tint);
 const vert=`
 attribute vec4 place,hue;
 varying vec2 coord;varying vec4 light;
 void main(){
  coord=position.xy;
  light=hue;
  vec4 q=viewMatrix*vec4(place.xyz,1.);
  q.xy+=coord*place.w;
  q.z+=min(.96,place.w*.43);
  gl_Position=projectionMatrix*q;
 }`;
 const frag=`varying vec2 coord;varying vec4 light;
 void main(){
  float r=dot(coord,coord);
  if(r>1.)discard;
  float f=exp(-6.4*r)*.69+exp(-19.*r)*1.31+exp(-1.9*r)*.19;
  gl_FragColor=vec4(light.rgb,clamp(f*light.a,0.,1.));
 }`;
 let mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true});
 let mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;ctx.scene.add(mesh);
 let n=0;
 function push(p,r,v,c=[1.,.893,.687]){
  if(n>=max||v<.01||r<.01||p[2]<.12)return;
  center.setXYZW(n,p[0],p[1],p[2],r);
  tint.setXYZW(n,c[0],c[1],c[2],v);++n;
 }
 function start(){n=0}
 function finish(){
  g.instanceCount=n;mesh.visible=n>0;
  if(n)for(let b of [center,tint]){
   b.clearUpdateRanges();b.addUpdateRange(0,n*4);b.needsUpdate=true
  }
 }
 return {push,start,finish}
}
const colors=[[.41,.43,.45],[.68,.69,.69],[.27,.265,.25],[.545,.529,.49],[.87,.85,.81],[.125,.14,.165]];
function fragment(w,i,t){
 let seed=i*107+7003*w,kind=i%13,energy=rr(seed,42);
 let q=rr(seed,2),delay=(w===1?.69:1.57)+11.4*q**1.1;
 let age=t-delay;
 if(age<0||age>26)return null;
 let ang=tau*rr(seed,1),x=sin(ang),y=cos(ang);
 let d=H/mx(abs(x),abs(y)),addr=mx(0,delay-1.3);
 let speed=(6.2+21*rr(seed,8))*(kind===0?1.12:1.)*(.64+.36*smooth(.68,4.9,delay));
 let radius=(kind===0||kind===9)?.35+.87*energy:.068+.386*energy;
 let drag=kind===0?6.89:1.55+6.2*rr(seed,6),b=drag*(1.-exp(-age/drag));
 let h=mx(1.15,bands(w,delay)[2]+4.+rr(seed,9)*18);
 let z=h-(.15+2.38*addr)*b-9.81*drag*(age-b)+b*7*(rr(seed,7)-.38);
 if(z<.4)return null;
 let fly=age-b;
 let p=[S.centre[w][0]+x*(d+speed*b)+fly*1.82,S.centre[w][1]+y*(d+speed*b)-fly*3.92,z];
 return [p,radius,seed,age,kind]
}
const coeffs=[1,.3,.2];
function flows(time,o,hot,flare,grain){
 U.colourPoints?.(time-C2,o,hot,flare);
 U.leadStream?.(time,o,hot,flare,grain);
 if(!o.reports||!o.illustrated||time<35914||time>C2+13)return;
 if(o.debris)for(let [at,until] of [[35914,35917],[35929,C2]]){
  let dt=time-at;if(dt<0||time>until+13)continue;
  for(let i=0;i<144;i++){
   let j=i+Math.floor(at),a=dt-rr(j,1)*(until-at);if(a<=0||a>12)continue;
   let p=wall(2,1,(1.4+rr(j,6)*17-29.5)*1.016,S.z[2][80]+rr(j,3)*5.6,.72);
   p=off(p,a*(1.5+2.19*rr(j,5)),a*(rr(j,7)*3.5-2.82),-4.3*a*a);
   let r=.1+.52*rr(j,11);
   grain(p,r*.48,r*.84,r,2.4*a+j,a*4.71,j,colors[i%5])
  }
 }
}
const dimFlashes=new Set(FACADE.faint);
const photos=REPORTS.filter(x=>['Flash','Fire'].includes(x.kind)&&x.face);
const lamp=OBS.find(r=>r.key==='S03'),rise=MATCHES.series.find(r=>r.key==='S03').series;
function flashes(time,o,glow,hot){
 if(!o.flash)return;
 let s=time-C2,n=(time-C1)*30;
 if(s>=1.47&&s<2.76){
  let bright=clamp((curve(s,rise)[0]-13)/112,0,1.44);
  let p=off(lamp.xyz,0,.52,0);
  glow(p,4.58,bright,[1.,.61,.165]);
  glow(off(p,.54,.15,.72),2.19,1.18*bright,[1.,.88,.59]);
  hot(p,1.18*bright,.24,1.57*bright,0,0,0,[1.,.575,.155])
 }
 if(o.reports){
  for(let e of photos){
   let dt=time-e.at;
   if(abs(dt)>1.9||!e.face)continue;
   let p=U.reportCoords(e);
   if(!p){
    if(e.face==='NE')p=[S.centre[e.wtc][0]+H-.59,S.centre[e.wtc][1]+H-1,S.z[e.wtc][parseInt(e.levels)||81]];
    else continue
   }
   let contact=abs(e.at-clock[e.wtc].at)<.065;
   let v=contact?pulse(dt,-.024,-.003,.018,.075):pulse(dt,-.07,.079,.31,.96);
   if(v<=0)continue;
   if(contact)p=approach(e.wtc,0).impact;
   p[2]=p[2]||S.z[e.wtc][81];
   glow(p,contact?5.54:3.68,v*1.14,contact?[1.,.905,.717]:[1.,.546,.125])
  }
 }
 if(n< -87||n>1192)return;
 let index=-1;for(let [frame,cam,x,y,z] of N.flashes){
  index++;if(!o.faint&&dimFlashes.has(index))continue;
  let d=n-frame;if(d< -1.42)break;
  if(d>1.42||o.glintView>0&&cam!==o.glintView)continue;
  let v=1-smooth(.1,1.42,abs(d));
  glow([x,y,z],2.16,v*1.09,[.963,.976,1.]);
  if(v>.33)hot([x,y,z],v*.65,v*.5,v*.56,0,0,0,[1.,1.,.98]);
 }
 if(n>=N.turn.first&&n<N.turn.first+N.turn.rows.length){
  let p=getTick(N.turn.rows,n-N.turn.first);
  let v=mx(p[6],p[7]);
  if(!o.glintView||N.turn.views.includes(o.glintView))glow(p,3.46,v,[1.,.963,.834])
 }
}
function makeFragments(ctx){
 let body=instances(ctx,11700),inc=instances(ctx,2490,false),flash=lightSpots(ctx,4140);
 let structural=posts(ctx),objects=panels(ctx),grain=body.push,hot=inc.push,flare=flash.push;
 function pushArc(p,r,key,age,thin=false){
  let s=key%11,twist=rr(key,7)*5.1+.37;
  let a=age*twist,ratio=1+rr(key,5)*1.3;
  grain(p,r*.52,r*.29,r*ratio,a+key*.35,a*.61+cos(a),a*.86,colors[key%6])
 }
 function release(w,t){
  if(t<=0||t>28)return;
  for(let i=0;i<1540;i++){
   let key=2361+w*113+i*17;
   let a=t-(w===1?.085:.23)-.48*rr(key,7);if(a<=0)continue;
   let p=U.impactFragment(w,i,a);
   if(p[2]<.31)continue;
   let r=i<51?.56+1.04*rr(key,1):.05+.47*rr(key,2);
   pushArc(p,r,key,a)
  }
 }
 function dispersed(w,t,o){
  if(t<.6||t>39)return;
  let n=t*30;
  if(w===1&&n>256&&n<661&&o.trails){
   for(let [i,q] of forks.entries()){
    let lo=i===1?298:q.first-17;
    if(n<lo||n>q.last+104)continue;
    if(i===0&&!o.tip)continue;
    let a=q.at(n);
    if(i===0)grain(a,.87,1.3,4.03,.26*cos(.1*n),sin(.07*n)*.36,.1*n,[.27,.28,.29]);
    for(let b=0;b<38;b++){
     let u=b/38,j=b+i*53,f=rr(j,6),p=q.at(n-u*27);
     p=off(p,(rr(j,2)-.5)*5.6*(1+u),(rr(j,3)-.5)*6.3*(1+u),-2.8*f-3.96*u);
     pushArc(p,(.20+.79*f)*(1.-.53*u),618+j,n*.02)
    }
   }
  }
  for(let i=0;i<2740;i++){
   let q=fragment(w,i,t);if(!q)continue;
   let [p,r,seed,a,kind]=q;pushArc(p,r,seed,a);
   if(kind===0&&o.trails)for(let j=1;j<9;j++){
    let lag=j*.054,v=fragment(w,i,t-lag);if(!v)break;
    let x=rr(i,j)-.5,y=rr(j,i)-.5;
    let a0=off(v[0],x*j*.49,y*j*.58,-lag*lag*4.61);
    pushArc(a0,r*(.46-j*.042),seed+j,a-lag,true)
   }
  }
 }
 function paper(w,time){
  let ai=time-clock[w].at,cf=time-clock[w].fail;
  if(ai<.57||cf>69)return;
  let n=Math.floor(ai*10);
  for(let k=n;k>=mx(0,n-636);k--){
   let id=k+993495*w,dt=ai-(k+rr(id,1))/10;
   if(dt<0||dt>63.6||cf>dt+4)continue;
   let f=Math.floor(4*rr(id,3)),d=rr(id,4)*57.4-28.7;
   let h=(w===1?357:301)+12*(rr(id,2)-.57);
   let src=wall(w,f,d,h,.27);
   let u=1.-exp(-dt/4.2),drag=dt-4.2*u;
   let fall=5.2+rr(id,5)*16.33,offset=mn(1.,dt*1.4),rot=dt*(1.3+rr(id,6)*5);
   let reach=10.41+rr(id,7)*21;
   let p=off(src,outward[f][0]*reach*u+drag*(1.96+rr(id,8)*1.6)+u*(2*sin(.62*dt+id)+cos(dt*2.21+id)),outward[f][1]*reach*u-drag*(3.68+rr(id,9)*2.75)+2.72*u*cos(.78*dt+id),-(dt-1.45*(1-exp(-dt/1.45)))*fall+sin(1.9*dt+id)*u);
   if(p[2]<.26)continue;
   let size=(.14+.39*rr(id,11))*offset;
   grain(p,size,size*1.28,.022,rot+1.71*sin(dt),rot*.74,id*.4+sin(rot),colors[k%9===1?1:4])
  }
 }
 return (time,o)=>{
  structural(time,o);objects(time,o);
  flash.start();inc.start();body.start();
  flashes(time,o,flare,hot);flows(time,o,hot,flare,grain);
  if(o.debris&&o.illustrated)for(let w of [1,2]){
   release(w,time-clock[w].at);
   dispersed(w,time-clock[w].fail,o);
   paper(w,time)
  }
  if(U.drawPollard)U.drawPollard(time,o,grain);
  if(U.addTrackedFragments)U.addTrackedFragments(time,o,grain,hot,flare);
  if(U.measures)U.measures.draw(time,o,grain,hot,flare);
  flash.finish();inc.finish();body.finish()
 }
}
Object.assign(U,{beams,fragment,makeFragments});
})(SiteStudy);

