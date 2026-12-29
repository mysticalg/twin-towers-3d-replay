/* Low-poly aircraft built in aircraft metres, +X forward, Y port, Z up.
   Representations of types and camera roles. No tail numbers are inferred. */
((U)=>{
'use strict';
const {T,Batch}=U;
const metal=0x74808a,hub=0x49545b,boot=0x222a30,seal=0x142630,glass=0x1c3545,white=0xe4e9e8,navy=0x13365c,brass=0xc2a364;
const gl=[1,0,0,0],lamp=[2,0,0,0],matte=[0,0,0,0];
const palette=[[0x4c5a62,0x333c43,0x727b7d],[0x173b62,0xe0e7eb,0xdeb05f],[0x16334f,0xe5edf1,0xe1a24b],[0x22577a,0xe9edf1,0x6daeae],[0x273b5a,0xd0d8df,0x9a3940],[0x23385a,0xe5e6e7,0xc05546]];
function spec(p){
 const heavy=p.kind==='rescue',utility=p.kind==='guard',police=p.crew==='police',lens=p.kind==='news';
 const what=utility?'guard':heavy?'bell412':lens?'tv':'light';
 const [a,b,c]=police?[navy,white,p.livery===2?0xc6a061:0x5295c1]:utility?[0x40483d,0x525947,0x292f2c]:p.kind==='radio'?[0x15497c,0xe6eced,0xba3a32]:palette[p.livery||0];
 const sx=utility?1.215:heavy?1:lens?.83:.759,w=utility?1.27:heavy?1.007:lens?.842:.715,h=utility?1.095:heavy?1:lens?.858:.785;
 const R=utility?8.18:heavy?7.01:lens?5.35:5.08,N=heavy||utility?4:lens?3:2;
 const rpm=utility?258:heavy?324:lens?385:394;
 return {what,key:what+'-'+a+'-'+b+'-'+c,heavy,utility,police,lens,sx,w,h,R,N,rpm,a,b,c,tail:[-8.50*sx,-w*.322,1.335*h],T:utility?1.68:heavy?1.30:lens?1.01:.833,A:utility?4:2,z:h*2.11}
}
function build(f,lod){
 const b=new Batch(),{a,b:base,c:trim,heavy,utility,police,lens,w,h,sx}=f;
 const xyz=([x,y,z])=>[x*sx,y*w,z*h],box=(x,y,z,l,d,r,c,t)=>b.box(x*sx,y*w,z*h,l*sx,d*w,r*h,c,t);
 const rod=(s,e,r,c,t,u=r)=>b.rod(xyz(s),xyz(e),r*w,c,t,u*w),tube=(s,e,r,r2,c,t,n=lod?6:12,caps=true)=>b.tube(xyz(s),xyz(e),r*w,r2*w,c,t,n,caps);
 const facet=(p,q,r,s,c,t)=>b.face(xyz(p),xyz(q),xyz(r),xyz(s),c,t);
 const edge=(p,q,r,clr)=>rod(p,q,r,clr);
 // A swept canopy, flush cabin and rising transmission deck. Separate rear cabin and cockpit frames.
 const stations=heavy||utility?
 [[-3.50,.30,-.03,.49],[-2.82,.68,-.46,.72],[-1.95,1,-.86,.98],[-1.74,1.033,-.93,1.04],[.72,1.034,-.93,1.04],[1.62,1.018,-.9,1.018],[2.72,.91,-.79,.88],[3.29,.715,-.682,.616],[3.65,.455,-.57,.266],[3.84,.182,-.447,-.092],[3.87,.049,-.38,-.23]]:
 [[-3.30,.255,.02,.56],[-2.45,.61,-.495,.797],[-1.705,.95,-.807,.924],[-1.37,1.025,-.895,1.013],[.57,1.036,-.955,1.04],[1.557,1.025,-.944,1.017],[2.38,.96,-.854,.829],[3.05,.82,-.705,.517],[3.428,.577,-.556,.196],[3.616,.34,-.421,-.018],[3.70,.08,-.314,-.167]];
 const ring=([x,r,l,u])=>[[0,1],[-.64,.982],[-.9,.899],[-.986,.79],[-1,.546],[-1,.431],[-.972,.30],[-.886,.156],[-.613,.026],[0,0],[.613,.026],[.886,.156],[.972,.30],[1,.431],[1,.546],[.986,.79],[.9,.899],[.64,.982]].map(([j,t])=>[x,r*j,l+(u-l)*t]);
 const rings=stations.map(ring);
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<18;j++){
  const k=(j+1)%18,m=Math.min(j,17-j),wind=i>=6&&i<=8&&m<=4,cockpit=i===5&&m>=2&&m<=4;
  const belt=m===5,top=m<=2;
  let paint=utility?(m>=7?0x343a31:a):m>=6?base:top&&police?base:a;
  if(belt)paint=police?navy:trim;
  if(i===9)paint=boot;
  facet(rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j],wind||cockpit?glass:paint,wind||cockpit?gl:matte)
 }
 for(let i of [0,10])for(let j=0;j<18;j++)b.tri(xyz(rings[i][j]),xyz(rings[i][(j+1)%18]),xyz([stations[i][0],0,(stations[i][2]+stations[i][3])/2]),i?boot:metal);
 for(let i=6;i<9;i++)edge(rings[i][0],rings[i+1][0],.063,seal);
 for(let j=0;j<18;j++)if(j<5||j>12)edge(rings[6][j],rings[6][(j+1)%18],.038,a);
 // A short, cambered doghouse and one or two turboshafts.
 tube([-2.30,0,.811],[-1.42,0,1.08],.36,.58,a);
 tube([-1.42,0,1.08],[.45,0,1.061],.58,.49,a);
 tube([.45,0,1.061],[1.47,0,.892],.49,.247,base);
 for(let s of heavy||utility?[-1,1]:[0]){
  const y=s*(utility?.78:.397),k=utility?.39:.325,z=utility?.96:1.20;
  tube([-2.36,y,z-.088],[.53,y,z],k*.83,k,a);
  tube([.53,y,z],[.80,y,z-.04],k,k*.83,base);
  tube([.807,y,z-.04],[.832,y,z-.04],k*.72,k*.74,boot);
  tube([-2.20,y,z+.027],[-2.62,y*1.09,z+.087],k*.709,k*.87,hub);
  tube([-2.63,y*1.09,z+.087],[-2.665,y*1.09,z+.09],k*.69,k*.714,0x161c20);
  if(!lod)for(let i=0;i<9;i++)box(-1.69+i*.114,y+(s||1)*k*.967,z,.052,.018,.24,boot)
 }
 tube([0,0,1.35],[0,0,2.16],.101,.078,metal);
 tube([0,0,1.418],[0,0,1.56],.301,.26,hub);
 tube([0,0,1.98],[0,0,2.133],.244,.256,metal);
 if(!lod)for(let j=0;j<4;j++){
  const x=Math.cos(j*Math.PI/2+.67),y=Math.sin(j*Math.PI/2+.67);
  edge([.31*x,.31*y,1.51],[.136*x,.136*y,2.026],.036,metal);
  rod([0,0,2.068],[.38*x,.38*y,2.08],.065,hub,matte,.122)
 }
 // Glazed doors stand slightly proud of the cabin on both sides.
 for(let s of [-1,1]){
  const y=s*1.047,win=(x,dx,bottom,top)=>{
   const L=x-dx/2,H=x+dx/2;
   const p=[L,y,bottom],q=[H,y,bottom],r=[H,y*.963,top],u=[L,y*.963,top];
   facet(p,q,r,u,glass,gl);
   if(!lod)for(const [v,h]of [[p,q],[q,r],[r,u],[u,p]])edge(v,h,.039,seal)
  };
  win(-.866,heavy||utility?.74:.784,.085,.715);win(.077,.725,.085,.715);win(1.067,.83,-.026,.792);
  if(!lod){
   const door=heavy||utility?-1.566:-1.319;
   for(let x of [door,.60,1.55]){edge([x,y*.914,-.475],[x,y,.127],.022,seal);edge([x,y,.127],[x,y*.931,.78],.027,seal)}
   edge([door,y*.923,-.47],[1.55,y*.923,-.47],.021,hub);
   edge([door,y*.934,.769],[.608,y*.934,.769],.033,hub);
   for(let x of [-1.32,.47,1.637])box(x,y*1.01,-.089,.17,.044,.037,metal);
   box(-.371,y*.992,-.273,1.87,.038,.234,utility?0x30382d:base);
   for(let j=0;j<7;j++)edge([-1.99+.083*j,s*1.005,.135],[-1.92+.083*j,s*.975,.434],.031,boot);
   if(police){
    // A painted door legend. The lettering follows the fuselage, never the camera.
    const chars=['1e11111e101010','0e11111111110e','1010101010101f','0e04040404040e','0f10101010100f','1f10101e10101f'];
    for(let j=0;j<6;j++)for(let i=0;i<7;i++)for(let k=0;k<5;k++)if(((parseInt(chars[j].slice(i*2,i*2+2),16)>>(4-k))&1))box(-.373+s*(.467-(6*j+k)*.0275),y,-.188-i*.027,.028,.026,.0275,navy)
   }
   edge([1.85,s*.811,-.328],[2.235,s*1.13,-.219],.036,hub);
   box(2.25,s*1.142,-.191,.153,.084,.209,metal);
   for(let j=0;j<5;j++)edge([1.88+j*.127,s*1.016,-.172],[1.88+j*.127,s*1.006,-.14],.020,metal)
  }
 }
 // Tapered boom, swept stabilizer and two-sided tailplane. Blade shaft is transverse.
 tube([-2.52,0,.202],[-8.39,0,.625],.413,.15,utility?a:heavy?navy:base);
 const fin=[[-7.568,0,.514],[-8.399,0,1.766],[-8.872,0,1.777],[-8.572,0,.358]];
 for(let s of [-1,1]){
  const F=fin.map(([x,_,z])=>[x,.079*s,z]);
  facet(...F,utility?a:heavy?base:a);
  facet([-8.147,.08*s,.556],[-8.629,.08*s,.52],[-8.371,.078*s,-.327],[-8.224,.076*s,-.346],utility?a:base);
  edge([-8.39,s*.079,1.76],[-8.866,s*.079,1.77],.092,trim);
  facet([-5.94,0,.469],[-6.644,0,.537],[-6.794,1.449*s,.58],[-6.322,1.469*s,.523],utility?a:base);
  rod([-5.94,0,.47],[-6.335,s*1.481,.523],.052,trim,matte,.108);
  box(-6.543,s*1.456,.582,.481,.039,.157,utility?a:trim);
  if(!lod)box(-6.557,s*1.486,.634,.092,.064,.055,s>0?0xde4b44:0x61ae8b,lamp)
 }
 for(let j=0;j<2;j++)facet(fin[j].map((v,i)=>i===1?.08:v),fin[j+1].map((v,i)=>i===1?.08:v),fin[j+1].map((v,i)=>i===1?-.08:v),fin[j].map((v,i)=>i===1?-.08:v),base);
 if(!utility)for(let j=0;j<3;j++)tube([-6.74-j*.31,0,.502+j*.0226],[-6.881-j*.31,0,.512+j*.0226],.237-j*.015,.23-j*.015,police?base:a,matte,10,false);
 tube([-8.5,.177,1.335],[-8.5,-.37,1.335],.076,.055,metal);
 box(-8.54,0,1.845,.118,.11,.113,0xd83f35,lamp);
 if(!utility){
  for(let s of [-1,1]){
   const y=1.185*s;
   for(let x of [-1.28,1.719])tube([x,.632*s,-.659],[x-.114,y,-1.403],.068,.064,hub);
   tube([-2.45,y,-1.43],[2.303,y,-1.43],.069,.079,boot);
   tube([2.303,y,-1.43],[2.698,y,-1.265],.079,.048,hub);
   if(heavy){
    tube([-1.993,y,-1.331],[2.096,y,-1.331],.129,.142,0x324653);
    for(let x of [-1.73,-1.1,.25,1.333,1.947])tube([x,y,-1.33],[x+.059,y,-1.33],.143,.147,metal,matte,8,false)
   }
   if(!lod){edge([-.988,s*.801,-.655],[-1.03,y,-1.037],.041,hub);edge([1.535,s*.801,-.65],[1.488,y,-1.039],.041,hub);edge([-1.204,y,-1.041],[1.609,y,-1.041],.05,metal)}
  }
 }else{
  for(let s of [-1,1]){
   box(1.133,1.10*s,-.343,.575,.319,.421,base);
   edge([1.16,.948*s,-.36],[1.027,1.445*s,-1.15],.137,metal);
   edge([.569,.856*s,-.531],[1.027,1.445*s,-1.15],.062,hub);
   tube([1,1.306*s,-1.18],[1,1.538*s,-1.18],.273,.273,boot);
   tube([1,1.541*s,-1.18],[1,1.554*s,-1.18],.155,.155,metal)
  }
  edge([-6.13,0,.424],[-6.875,0,-.87],.142,hub);
  tube([-6.875,-.122,-.867],[-6.875,.122,-.867],.214,.211,boot)
 }
 if(heavy){
  // Hoist, rescue step and chin searchlight.
  rod([.67,-.7,.819],[.67,-1.251,.9],.102,metal,matte,.195);
  tube([.48,-1.236,.809],[.895,-1.236,.809],.158,.166,base);
  rod([.82,-1.251,.748],[.831,-1.251,.518],.027,boot);
  box(.828,-1.25,.472,.063,.068,.134,brass)
 }
 if(lens||heavy||police){
  const X=lens?2.715:2.52,r=lens?.338:.205,Y=lens?0:-.44;
  tube([X,Y,-.611],[X,Y,-.955],.121,.111,hub);
  tube([X-r,Y,-.98],[X-r*.6,Y,-.98],.099,r,metal);
  tube([X-r*.6,Y,-.98],[X+r*.51,Y,-.98],r,r,seal);
  tube([X+r*.51,Y,-.98],[X+r*.796,Y,-1.01],r,r*.687,hub);
  tube([X+r*.796,Y,-1.01],[X+r,Y,-1.04],r*.635,r*.545,lens?0x0e2330:0xd8d6bc,gl)
 }
 if(!lod){
  for(let x of [-4.872,-3.93,1.329])edge([x,0,x<0?.419:.926],[x-.187,0,x<0?1.089:1.301],.019,boot);
  edge([-.65,.221,-.716],[-.732,.26,-1.419],.021,boot);
  box(1.642,.247,-.9,.222,.158,.097,0xffe9b1,lamp);
  tube([-8.571,0,.367],[-9.307,0,-.309],.026,.023,hub)
 }
 return b.geom()
}

const vshader=`
attribute vec3 albedo;
attribute vec4 mark;
uniform vec3 Sun,Air;
varying vec3 shade;
void main(){
 vec4 wp=modelMatrix*vec4(position,1.);
 vec3 n=normalize(mat3(modelMatrix)*normal);
 vec3 eye=cameraPosition-wp.xyz;
 if(dot(n,eye)<0.)n=-n;
 vec3 v=normalize(eye);
 float lit=max(0.,dot(n,Sun));
 vec3 reflectance=vec3(.57,.608,.645)+n.z*.153+vec3(.499,.485,.414)*lit;
 vec3 c=albedo*reflectance;
 if(mark.x>.5){
  vec3 refl=reflect(-v,n);
  c+=vec3(.152,.21,.277)*smoothstep(-.19,.86,refl.z)*(.34+.66*pow(1.-abs(dot(v,n)),1.6));
  c+=vec3(.69,.60,.48)*pow(max(0.,dot(refl,Sun)),77.);
  if(mark.x>1.5)c=albedo;
 }
 shade=mix(c,Air,1.-exp(-max(0.,length(eye)-105.)*.000183));
 gl_Position=projectionMatrix*viewMatrix*wp;
}`,fshader=`
varying vec3 shade;
uniform float alpha;
void main(){
 if(alpha<.999&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>alpha)discard;
 gl_FragColor=vec4(shade,1.);
}`;
/* Integrate each blade over a fraction of a turn to keep the rotor legible during
   normal playback and avoid aliasing. The two axes and hubs are in local metres. */
const rotorV=`
attribute vec4 mark;
varying vec3 vector;
varying float path;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 vector=mark.xyz;
 path=length(cameraPosition-p.xyz);
 gl_Position=projectionMatrix*viewMatrix*p;
}`,rotorF=`
varying vec3 vector;
varying float path;
uniform float alpha,spin,sweep;
uniform vec3 Air;
uniform vec2 blades;
void main(){
 float r=length(vector.xy),tail=vector.z;
 if(r>1.||r<.044)discard;
 float ratio=mix(blades.x,blades.y,tail);
 float theta=atan(vector.y,vector.x)*.15915494-mix(spin,-spin*4.65,tail);
 float d=abs(fract(theta*ratio+.5)-.5);
 float blur=clamp(mix(.098,.26,tail)*sweep,.019,.41);
 float width=clamp(mix(.00384,.0095,tail)*ratio/max(.08,r),.005,.23);
 float fine=clamp(fwidth(d),.002,.18);
 float shape=1.-smoothstep(max(.001,blur+width*.42-fine),blur+width+fine,d);
 float exposure=min(.66,width*1.03/(blur+width)+.035);
 shape*=.23+.77*exp(-.91*d*d/(width*width+.14*blur*blur));
 float tip=smoothstep(.907,.932,r);
 vec3 col=mix(vec3(.116,.149,.169),vec3(.84,.795,.63),tip);
 col=mix(col,Air,1.-exp(-max(0.,path-105.)*.000183));
 float opa=(.041+shape*exposure)*(1.-smoothstep(.977,1.,r))*smoothstep(.045,.07,r)*alpha;
 gl_FragColor=vec4(col,opa);
}`;
function discs(f){
 const b=new Batch();
 for(let j=0;j<2;j++){
  const [x,y,z]=j?f.tail:[0,0,f.z],R=j?f.T:f.R;
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  b.face(...corners.map(([u,v])=>j?[x+u*R,y,z+v*R]:[x+u*R,y+v*R,z]),white);
  corners.forEach(([u,v],i)=>b.tag.splice(16*j+4*i,4,u,v,j,0))
 }
 return b.geom()
}
function make(p,ctx,pool){
 const f=spec(p);
 if(!pool.has(f.key))pool.set(f.key,{simple:build(f,true),rotor:discs(f)});
 const shapes=pool.get(f.key),group=new T.Group(),uniforms={Sun:ctx.shared.Sun,Air:ctx.shared.Air,alpha:{value:1},spin:{value:0},sweep:{value:1},blades:{value:new T.Vector2(f.N,f.A)}};
 const material=(v,s,clear)=>new T.ShaderMaterial({uniforms,vertexShader:v,fragmentShader:s,toneMapped:false,transparent:clear,side:T.DoubleSide,depthTest:true,depthWrite:!clear});
 const body=new T.Mesh(shapes.simple,material(vshader,fshader,false)),rotors=new T.Mesh(shapes.rotor,material(rotorV,rotorF,true));
 rotors.material.forceSinglePass=true;
 group.add(body,rotors);group.name=p.label;
 function pose(q,t,pixels){
  group.position.set(...q.point);
  group.rotation.set(q.bank,q.tilt,q.yaw,'ZYX');
  if(pixels>54&&!shapes.full)shapes.full=build(f,false);
  body.geometry=pixels>54?shapes.full:shapes.simple;
  rotors.visible=pixels>2.35;
  uniforms.alpha.value=q.opacity;
  uniforms.spin.value=(t*f.rpm/60+p.t*.011)%20;
  uniforms.sweep.value=Math.max(.11,Math.min(2.55,Math.abs(U.player?.state.speed??1)))
 }
 return {group,pose}
}
U.airCraft={make,spec};
})(SiteStudy);
