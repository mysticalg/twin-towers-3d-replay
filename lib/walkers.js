/* A single instanced mesh uses a shared articulated figure. All poses are
   evaluated from distance travelled, including when stepping backwards. */
((U)=>{
'use strict';
const {T,egressStudy:E,clamp,random}=U;
const PI=Math.PI;
const vert=`
attribute vec4 atYaw;
attribute vec4 dress;
attribute vec4 gait;
attribute vec4 waiting;
#ifdef LANDING
attribute vec4 settle;
#endif
attribute vec3 joint;
attribute vec2 trim;
varying vec3 tint;
varying float dim;
mat2 turn(float t){float s=sin(t),c=cos(t);return mat2(c,s,-s,c);}
void main(){
 float role=gait.w;
 bool crew=role>3.5&&role<4.5;
 bool uniformed=abs(role-2.)<.25||abs(role-5.)<.25;
 bool vest=abs(role-3.)<.25||abs(role-6.)<.25;
 float item=trim.y;
 if((item==1.&&!crew)||(item==2.&&!uniformed)||(item==3.&&!(vest||crew||uniformed))||(item==4.&&crew)){
   gl_Position=vec4(3.,3.,3.,1.);return;
 }
 float stride=gait.x,amp=gait.y,slope=gait.z;
 float move=cos(stride),foot=sin(stride);
 vec3 p=position;
 vec3 n=normal;
 float side=joint.y;
 float reach=joint.x;
 float scale=dress.w;
 float lean=(crew?.078:.015)+amp*.063+max(0.,slope)*.086+waiting.x;
 float turnSide=side*move;
 // Arm swing is opposed to the leading leg. Shoulders pivot with the torso.
 if(reach==1.||reach==2.){
  float swing=amp*turnSide;
  float bend=max(0.,side*foot)*amp;
  float factor=clamp(abs(slope),0.,1.);
  float flex=.05+bend*(.57+.47*factor)+factor*amp*.14;
  float angle=swing*(.36+.072*factor)+flex*.5;
  if(reach==2.){
    p.xz=turn(-flex)*(p.xz-vec2(.019,.53))+vec2(.019,.53);
    n.xz=turn(-flex)*n.xz;
  }
  p.xz=turn(angle)*(p.xz-vec2(0.,.928))+vec2(0.,.928);
  n.xz=turn(angle)*n.xz;
  p.z+=slope*p.x*.74;
 }else{
  if(reach==3.||reach==4.){
   if(reach==4.){
    float beta=crew?.60:.27+amp*.29+(side>0.?waiting.y:waiting.z);
    p.xz=turn(beta)*(p.xz-vec2(-.06,1.18))+vec2(-.06,1.18);
    n.xz=turn(beta)*n.xz;
   }
   float armAngle=-amp*turnSide*(crew?.19:.315)+(crew?.40:0.)+(side>0.?waiting.y:waiting.z)*.26;
   p.xz=turn(armAngle)*(p.xz-vec2(0.,1.46))+vec2(0.,1.46);
   n.xz=turn(armAngle)*n.xz;
  }
  if(reach==0.&&position.z>1.545){
   p.xy=turn(waiting.w)*p.xy;
   n.xy=turn(waiting.w)*n.xy;
  }
  p.xz=turn(-lean)*(p.xz-vec2(0.,.945))+vec2(0.,.945);
  n.xz=turn(-lean)*n.xz;
 }
 p.z-=amp*(.018+.020*cos(stride*2.));
 #ifdef LANDING
 // Motion is anchored at the pelvis. Pose parameters freeze at contact.
 float relax=settle.z;
 if(reach==3.||reach==4.){
  float abduction=side*relax;
  p.yz=turn(abduction)*(p.yz-vec2(side*.23,1.46))+vec2(side*.23,1.46);
  n.yz=turn(abduction)*n.yz;
 }
 if(reach==1.||reach==2.){
  float opening=side*.36*relax;
  p.yz=turn(opening)*(p.yz-vec2(side*.101,.928))+vec2(side*.101,.928);
  n.yz=turn(opening)*n.yz;
 }
 p.z-=.93;
 p.xy=turn(settle.y)*p.xy;n.xy=turn(settle.y)*n.xy;
 p.xz=turn(settle.x)*p.xz;n.xz=turn(settle.x)*n.xz;
 #endif
 float a=atYaw.w;
 p.xy=turn(a)*p.xy;n.xy=turn(a)*n.xy;
 vec3 cloth=dress.rgb,body=vec3(.130,.176,.217);
 vec3 col=cloth;
 if(trim.x==1.)col=crew?vec3(.186,.216,.240):mix(body,cloth,.15);
 if(trim.x==2.)col=vec3(.088,.127,.16);
 if(trim.x==3.)col=vec3(.777,.63,.498);
 if(trim.x==4.)col=crew?vec3(.93,.954,.59):vec3(.825,.91,.927);
 if(trim.x==5.)col=vec3(.237,.265,.25);
 if(trim.x==6.)col=vec3(.85,.905,.887);
 if(trim.x==7.)col=vec3(.255,.33,.36);
 if(trim.x==8.)col=vec3(.135,.204,.259);
 if(trim.x==9.)col=vec3(.863,.484,.121);
 if(trim.x==10.)col=crew?vec3(.258,.248,.221):cloth;
 if(trim.x==11.)col=crew?vec3(.971,.739,.199):mix(vec3(.155,.215,.295),cloth,.32);
 vec3 L=normalize(vec3(-.35,-.55,.86));
 float key=.77+.29*max(dot(n,L),0.)+.09*n.z;
 tint=col*key+.045*pow(1.-abs((normalMatrix*n).z),2.)*vec3(.45,.82,.94);
 #ifdef LANDING
 tint=mix(tint,tint*.86+.14*vec3(.69,.68,.64),.92);
 #endif
 dim=clamp(scale*1.75,0.,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(atYaw.xyz+p*scale,1.);
 #ifdef LANDING
 if(settle.w>.5){
  gl_Position.z=gl_Position.z*.28-.57*gl_Position.w;
  tint=mix(tint,vec3(.98,.79,.47),.10)+.087*pow(1.-abs((normalMatrix*n).z),2.);
 }
 #endif
}`;
const frag=`varying vec3 tint; varying float dim; void main(){gl_FragColor=vec4(tint*dim,1.);}`;
const dotVertex=`attribute vec4 tone;varying vec4 col;uniform float size;
void main(){
 col=tone;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_PointSize=max(1.35,size*tone.a);
}`;
const dotFrag=`varying vec4 col;void main(){
 float d=length(gl_PointCoord-.5);
 if(d>.50)discard;
 gl_FragColor=vec4(col.rgb*(.8+.20*smoothstep(.0,.45,1.-d*2.)),(1.-smoothstep(.32,.50,d))*.97);
}`;
function body(){
 const geometry=new T.InstancedBufferGeometry(),pos=[],norm=[],joint=[],trim=[],indices=[];
 function band(x,y,z,rx,ry,height,shade,part=0,side=0,item=0,ratio=.86,tilt=0,sides=7){
  const start=pos.length/3;
  for(let j=0;j<2;j++)for(let i=0;i<sides;i++){
   const a=(i+.5)/sides*PI*2,cs=Math.cos(a),sn=Math.sin(a),k=j?ratio:1;
   pos.push(x+rx*cs*k+tilt*(j-.5),y+ry*sn*k,z+(j-.5)*height);
   norm.push(cs*.927,sn*.927,j?.38:-.38);joint.push(part,side,0);trim.push(shade,item);
  }
  for(let i=0;i<sides;i++){
   const k=start+i,r=start+(i+1)%sides;
   indices.push(k,r,k+sides,r,r+sides,k+sides);
   if(i>0&&i<sides-1)indices.push(start,r,k,start+sides,k+sides,r+sides)
  }
 }
 for(let s of [-1,1]){
  const l=.101*s,r=.23*s;
  band(.015,l,.722,.089,.081,.448,1,1,s,0,1.19,-.019);
  band(.01,l,.321,.08,.071,.444,1,2,s,0,1.09,.022);
  band(.04,l,.082,.143,.075,.136,2,2,s,0,.88,-.011);
  band(.002,l,.22,.086,.076,.049,4,2,s,1,1);
  band(-.025,r,1.33,.083,.075,.345,10,3,s,0,1.08,.036);
  band(-.036,r,1.062,.064,.06,.299,10,4,s,0,1.18,-.035);
  band(-.024,r,.892,.062,.053,.153,3,4,s);
  band(-.015,r,1.015,.074,.066,.058,4,4,s,3,1);
  band(-.009,r,1.382,.091,.079,.071,0,3,s,1,1)
 }
 band(0,0,.939,.14,.198,.182,1,0,0,0,.94);
 band(0,0,1.214,.139,.184,.572,10,0,0,0,1.09,-.014,9);
 band(.001,0,1.03,.154,.205,.05,2);
 band(-.005,0,1.154,.15,.21,.077,4,0,0,3,1);
 band(-.009,0,1.442,.153,.216,.08,0,0,0,1,1);
 band(0,0,1.514,.073,.074,.121,3);
 band(.005,0,1.632,.107,.089,.196,3,0,0,0,1.1,.006,9);
 band(-.009,0,1.73,.118,.109,.123,5,0,0,4,.65,0,9);
 band(.014,0,1.721,.17,.12,.046,8,0,0,2,1,0,8);
 band(.001,0,1.773,.124,.112,.10,11,0,0,2,.82);
 band(-.03,0,1.711,.184,.163,.043,2,0,0,1,1);
 band(-.004,0,1.79,.154,.143,.158,11,0,0,1,.65,0,8);
 band(.142,0,1.788,.019,.055,.103,4,0,0,1,.8);
 band(-.182,0,1.232,.078,.163,.485,2,0,0,1);
 band(-.255,0,1.29,.085,.086,.49,6,0,0,1,.925,-.01);
 band(-.258,0,1.33,.085,.085,.079,7,0,0,1,1);
 band(-.262,0,1.531,.073,.075,.072,5,0,0,1,.46);
 for(let [name,v,d]of [['position',pos,3],['normal',norm,3],['joint',joint,3],['trim',trim,2]])geometry.setAttribute(name,new T.Float32BufferAttribute(v,d));
 geometry.setIndex(indices);return geometry
}
function makeWalkers(scene,exterior=false){
 const cap=22750,k=3800,geo=body();
 const arr=(g,key,size,len,inst=false)=>{
  const c=inst?T.InstancedBufferAttribute:T.BufferAttribute;
  const a=new c(new Float32Array(size*len),size);
  a.setUsage(T.DynamicDrawUsage);g.setAttribute(key,a);return a
 };
 const wait=arr(geo,'waiting',4,k,true);
 const pos=arr(geo,'atYaw',4,k,true),shirt=arr(geo,'dress',4,k,true),phase=arr(geo,'gait',4,k,true);
 const actors=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag}));
 actors.frustumCulled=false;scene.add(actors);
 const g=new T.BufferGeometry(),dot=arr(g,'position',3,cap),shade=arr(g,'tone',4,cap);
 const size={value:3.2};
 const cloud=new T.Points(g,new T.ShaderMaterial({uniforms:{size},vertexShader:dotVertex,fragmentShader:dotFrag,transparent:true,depthWrite:false,depthTest:false}));
 cloud.renderOrder=14;cloud.frustumCulled=false;scene.add(cloud);
 const ink=E.roles.map(([,h])=>U.color(parseInt(h.slice(1),16)));
 const office=(exterior?['7e928f','86b3c8','435567','624842','a1b2bd','b59172','536472','75829b','405468','bcb9b1','7d665a','728896']:['b4dbe3','96d8d4','d0e2e5','78bcca','95bed4','a0c2ce','e0d7c4','e2eaf1']).map(k=>U.color(parseInt(k,16)));
 const sand=[[.93,.74,.49],[.94,.83,.64],[.86,.611,.371],[.84,.685,.495],[.985,.796,.503],[1,.86,.602]];
 let n=0,p=0;
 function add(o,detail,selected,focus){
  const a=o.agent,id=a.key,u=a.seed;
  const [r,g,b]=ink[a.role],blank=o.kind==='unknown'&&!o.estimate;
  if(detail&&!blank&&n<k){
   const c=o.estimate?sand[id%sand.length]:a.role===0?office[id%office.length]:[r,g,b];
   const scale=.925+u*.108;
   const amp=clamp(o.speed*1.46,0,1);
   const freq=2*PI/(o.kind==='stairs'?1.035:1.355);
   const lift=o.kind==='stairs'?.049:0;
   pos.setXYZW(n,o.x,o.y,o.z+lift,o.yaw);
   shirt.setXYZW(n,...c,scale);
   phase.setXYZW(n,o.stride*freq+u*6.28,amp,clamp(o.slope,-.75,.75),a.role);
   // Only anonymous people waiting near windows. Slow turns, small
   // adjustments and resting arms, with no change to either foot.
   if(o.estimate&&o.waitTime!=null&&o.still>.001){
    const t=o.waitTime-a.cut,q=t*(.22+.13*u)+u*197.4;
    const gap=clamp((o.still||0)*(1-amp));
    const far=clamp((Math.max(Math.abs(o.x-U.escapeRoutes.centre[a.w][0]),Math.abs(o.y-U.escapeRoutes.centre[a.w][1]))-26)*.19);
    const turn=(.19+.34*u)*Math.sin(.82*q+.47*Math.sin(.69*q))+Math.sin(.26*q)*.12;
    const support=.56+.28*Math.sin(q*1.13+id)+.16*Math.cos(1.49*q);
    const raised=gap*(.15+.57*far)*(.85+.14*support);
    const lean=gap*(.023+.15*far*(.31+u*.71)+.023*Math.sin(q));
    wait.setXYZW(n,lean,id%5===0||id%5===3?raised:gap*.18*support,id%7<3?raised*.78:gap*.11*support,turn*gap)
   }else wait.setXYZW(n,0,0,0,0);
   n++
  }else{
   let sc=blank?.56:a.role>=4?1.33:1;
   if(focus)sc*=1.25;
   dot.setXYZ(p,o.x,o.y,o.z+(blank?.38:.96));
   if(selected)shade.setXYZW(p,1,.97,.63,1.96);
   else if(o.upper)shade.setXYZW(p,1,.774,.469,1.08);
   else if(blank)shade.setXYZW(p,.57,.61,.66,.88);
   else shade.setXYZW(p,r,g,b,sc);
   p++
  }
 }
 function begin(px){size.value=px;n=0;p=0}
 function finish(){
  geo.instanceCount=n;g.setDrawRange(0,p);actors.visible=n>0;cloud.visible=p>0;
  for(let a of [pos,shirt,phase,wait,dot,shade]){
   a.clearUpdateRanges?.();a.addUpdateRange?.(0,(a===dot||a===shade?p:n)*a.itemSize);a.needsUpdate=true
  }
 }
 return {begin,add,finish,actors,cloud,get bodies(){return n},get dots(){return p}}
}
U.landingGeometry=()=>({geometry:body(),vertexShader:vert,fragmentShader:frag});
U.makeWalkers=makeWalkers
})(SiteStudy);
