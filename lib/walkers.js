/* Common rig used by floors, stairs, streets, windows and the optional
   trajectory study. Every instance has a persistent silhouette and outfit. */
((U)=>{
'use strict';
const {T,egressStudy:E,clamp,peopleDesign:D}=U;
const vert=`
attribute vec4 atYaw;
attribute vec4 dress;
attribute vec4 swatch;
attribute vec4 style;
attribute vec4 joint;
#ifdef LANDING
attribute vec4 rootQ;
attribute vec4 surfaceState;
varying vec4 finishState;
varying vec3 modelPoint;
uniform highp sampler2D regions;
uniform float segmentModel;
attribute vec4 armsU;
attribute vec4 armsF;
attribute vec4 legsT;
attribute vec4 legsK;
// Two signed 12-bit values per float. All integer codes are exactly
// representable in single precision. Normalize after decoding.
vec4 decodeQ(vec4 v,float s){
 vec2 d=s>0.?v.xy:v.zw;
 vec2 hi=floor(d/4096.),lo=d-hi*4096.;
 return normalize((vec4(hi.x,lo.x,hi.y,lo.y)-2048.)/2047.);
}
vec3 rot(vec4 q,vec3 a){return a+2.*cross(q.xyz,q.w*a+cross(q.xyz,a));}
#else
attribute vec4 gait;
attribute vec4 feet;
attribute vec4 waiting;
attribute vec4 leftA;
attribute vec4 rightA;
#endif
varying vec3 tint;
varying vec3 linen;
varying vec4 lapel;
varying vec4 outfit;
mat2 turn(float t){float s=sin(t),c=cos(t);return mat2(c,s,-s,c);}
vec3 rgb(float v){
 vec3 b=floor(v/vec3(65536.,256.,1.));
 return mod(b,256.)/255.;
}
void main(){
 float code=style.x;
 float kind=mod(code,16.),hair=mod(floor(code/16.),16.);
 bool glasses=mod(floor(code/256.),2.)>.5;
 bool beard=mod(floor(code/512.),2.)>.5;
 bool narrow=mod(floor(code/1024.),2.)>.5;
 float weave=mod(floor(code/2048.),4.);
 bool elder=mod(floor(code/8192.),2.)>.5;
 #ifdef LANDING
 float role=mod(floor(code/16384.),8.);
 bool shut=true;
 #else
 float role=floor(gait.w),planted=fract(gait.w)*2.;
 bool shut=gait.z>4.;
 #endif
 bool crew=role==4.,service=role>0.&&role<7.;
 bool cap=role==2.||role==5.;
 bool reflective=role==3.||role==6.||crew;
 bool collar=kind<5.||kind==6.||kind==8.||kind==12.;
 bool jacket=kind==2.||kind==6.||kind==8.;
 bool shortSleeve=kind==3.||kind==4.||kind==7.||kind>=10.;
 bool skirt=kind==7.||kind==8.||kind==9.||kind==11.;
 bool tie=kind==1.||kind==2.||kind==3.;
 bool top=!cap&&!crew,covered=hair==2.||hair==8.;
 float bone=joint.x,side=joint.y,c=joint.z,item=joint.w;
 // Omit equipment and cuts absent from this silhouette.
 if(item>0.){
  if((item==1.&&!crew)||(item==2.&&!cap)||(item==3.&&!reflective)||
     (item==4.&&!skirt)||(item==5.&&(!shortSleeve||kind==11.))||
     (item==6.&&(shortSleeve||crew))||(item==7.&&(side<0.||service||!glasses))||
     (item==8.&&(jacket||skirt||crew))||(item==9.&&role!=6.)||
     (item==10.&&!collar)||(item==11.&&!jacket)||(item==12.&&!tie)||
     (item==13.&&(!collar||jacket||tie||service))||(item==14.&&(!service||crew))||
     (item==15.&&(!top||covered))||(item==16.&&shut)||
     (item==17.&&!glasses)||(item==18.&&!beard)||
     (item==20.&&hair==2.)||(item==21.&&(!top||hair!=1.))||
     (item==22.&&(!top||hair!=3.))||(item==23.&&(!top||hair<4.||hair>5.))||
     (item==24.&&(!top||hair!=5.))||(item==25.&&hair!=8.)||
     (item==26.&&(!top||hair!=6.))||(item==27.&&(!top||hair!=7.))){
    gl_Position=vec4(3.,3.,3.,1.);return;
  }
 }
 vec3 p=position,n=normal;
 float shoulder=style.y,waist=style.z,hips=style.w;
 bool arm=bone==3.||bone==4.,leg=bone==1.||bone==2.;
 float level=smoothstep(1.055,1.445,p.z);
 if(bone==0.){
  float swell=mix(mix(hips,waist,smoothstep(.913,1.103,p.z)),shoulder,level);
  p.y*=swell;
  p.x*=mix(1.,swell,.82);
  if(jacket&&c==0.){p.z-=.093*(1.-smoothstep(.96,1.25,p.z));p.xy*=1.05+.175*(1.-smoothstep(.96,1.119,p.z));}
  if(narrow&&p.x>.0)p.x+=.021*smoothstep(1.19,1.324,p.z)*(1.-smoothstep(1.34,1.425,p.z));
  if(crew&&item==0.&&p.z<1.50)p.xy*=1.067;
 }
 if(bone==5.){p.y*=narrow?.966:1.;p.z+=elder?-.008:0.;}
 float originY=side*(arm?.211:.098);
 float station=originY*(arm?shoulder:hips);
 if(leg||arm){
  float width=arm?mix(1.,shoulder,.83):mix(1.,hips,.74);
  width*=crew?1.13:1.;
  if(skirt&&leg&&item==0.&&c==1.)width*=.736;
  p.y=station+(p.y-originY)*width;
  if(c!=2.)p.x*=width;
  if(leg&&item==0.)p.xy*=1.-(jacket?.155:.08)*smoothstep(.79,.947,p.z);
 }
 vec3 anchor=vec3(0.,station,arm?1.46:.916);
 vec3 mid=vec3(0.,station,arm?1.172:.525);
 float scale=dress.w;
 #ifdef LANDING
 vec3 pelvis=vec3(0.,0.,.916);
 if(arm||leg){
  vec4 upper=decodeQ(arm?armsU:legsT,side);
  vec4 lower=decodeQ(arm?armsF:legsK,side);
  bool farEnd=bone==4.||bone==2.;
  p=rot(rootQ,anchor-pelvis)+(farEnd?rot(upper,mid-anchor)+rot(lower,p-mid):rot(upper,p-anchor));
  n=rot(farEnd?lower:upper,n);
 }else{p=rot(rootQ,p-pelvis);n=rot(rootQ,n);}
 #else
 float stride=gait.x,amp=max(0.,gait.y),crouch=max(0.,-gait.y),slope=gait.z-(shut?8.:0.);
 float walk=amp*cos(stride),stepLift=amp*max(0.,-side*sin(stride));
 if(leg){
  float factor=min(1.,abs(slope));
  float bend=.036+crouch+stepLift*(.709+.52*factor)+factor*amp*.14;
  float angle=walk*side*(.357+.053*factor)+bend*.48+crouch*.36;
  vec2 joints=side>0.?feet.xy:feet.zw;
  angle=mix(angle,joints.x,planted);
  bend=mix(bend,joints.y,planted);
  if(bone==2.){
   p.xz=turn(-bend)*(p.xz-mid.xz)+mid.xz;
   n.xz=turn(-bend)*n.xz;
   if(c==2.||c==7.){
    vec2 ankle=vec2(-.008,.116);
    vec2 bent=turn(-bend)*(ankle-mid.xz)+mid.xz;
    p.xz=turn(bend-angle+.18*stepLift*(1.-planted))*(p.xz-bent)+bent;
    n.xz=turn(bend-angle+.18*stepLift)*n.xz;
   }
  }
  p.xz=turn(angle)*(p.xz-anchor.xz)+anchor.xz;
  n.xz=turn(angle)*n.xz;
  p.z+=slope*p.x*.68*(1.-planted);
 }else{
  if(arm){
   vec4 a=side>0.?leftA:rightA;
   if(bone==4.){
    p.yz=turn(-side*a.w)*(p.yz-mid.yz)+mid.yz;
    n.yz=turn(-side*a.w)*n.yz;
    p.xz=turn(a.z)*(p.xz-mid.xz)+mid.xz;
    n.xz=turn(a.z)*n.xz;
   }
   p.yz=turn(side*a.y)*(p.yz-anchor.yz)+anchor.yz;
   n.yz=turn(side*a.y)*n.yz;
   p.xz=turn(a.x)*(p.xz-anchor.xz)+anchor.xz;
   n.xz=turn(a.x)*n.xz;
  }
  if(bone==5.){
   vec2 neck=vec2(.0,1.536);
   p.xz=turn(-waiting.z)*(p.xz-neck)+neck;
   n.xz=turn(-waiting.z)*n.xz;
   p.xy=turn(waiting.w)*p.xy;n.xy=turn(waiting.w)*n.xy;
  }
  float ang=waiting.y*((arm||bone==5.)?1.:level);
  p.xy=turn(ang)*p.xy;n.xy=turn(ang)*n.xy;
  p.xz=turn(-waiting.x)*(p.xz-vec2(0.,.916))+vec2(0.,.916);
  n.xz=turn(-waiting.x)*n.xz;
 }
 // Pin both soles through knee flexion. The middle and lower leg
  // rotate in opposite directions about their own joints.
  if(crouch>0.){
   float b=.036+crouch,u=b*.48+crouch*.36;
   p.x-=.391*sin(u)+.409*sin(u-b);
   p.z-=.391*(1.-cos(u))+.409*(1.-cos(u-b));
  }
  p.z-=amp*(.019+.021*cos(stride*2.))*(1.-planted);
 #endif
 p.xy=turn(atYaw.w)*p.xy;n.xy=turn(atYaw.w)*n.xy;
 #ifdef LANDING
 float coverage=-1.;
 if(segmentModel>.5){
  int section=bone==0.?0:bone==5.?1:(arm?2:4)+(side<0.?1:0);
  ivec2 key=ivec2((gl_InstanceID%2)*12+section*2,gl_InstanceID/2);
  vec4 place=texelFetch(regions,key,0);
  if(place.w<0.){gl_Position=vec4(3.,3.,3.,1.);return;}
  if(place.w>.5){
   vec4 rq=texelFetch(regions,key+ivec2(1,0),0);
   // Section extent shares the quaternion length. Undo it before rotation.
   float extent=max(.0001,length(rq));rq/=extent;
   p=rot(rq,p)*extent+place.xyz/scale;n=rot(rq,n);
   coverage=place.w-1.;
  }
 }
 #endif
 vec3 cloth=dress.rgb,skin=rgb(swatch.x),hairCol=rgb(swatch.y),pants=rgb(swatch.z),accent=rgb(swatch.w);
 vec3 leather=mix(vec3(.098,.092,.098),pants,.139);
 vec3 col=cloth;
 if(c==1.)col=leg&&skirt&&item!=4.?mix(skin,pants,.21):pants;
 if(c==2.)col=leather;
 if(c==3.)col=crew&&arm?leather:skin;
 if(c==4.)col=crew?vec3(.93,.956,.53):role==3.?vec3(.79,.92,.50):vec3(.89,.925,.93);
 if(c==5.)col=hairCol;
 if(c==6.)col=vec3(.755,.80,.82);
 if(c==7.)col=vec3(.107,.124,.131);
 if(c==8.)col=vec3(.125,.169,.223);
 if(c==9.)col=accent;
 if(c==10.)col=jacket?vec3(.86,.891,.895):cloth*1.08;
 if(c==11.)col=vec3(.952,.933,.907);
 if(c==12.)col=vec3(.08,.073,.071);
 if(c==13.)col=mix(hairCol,vec3(.107,.074,.055),.42);
 if(c==14.)col=skin*vec3(.72,.5,.51);
 if(c==15.)col=skin*.8;
 if(c==17.)col=cloth*.71;
 if(c==18.)col=shortSleeve?skin:cloth;
 if(c==19.)col=cap?vec3(.957,.756,.322):vec3(.169,.234,.29);
 if(c==0.&&bone==3.&&((shortSleeve&&position.z<1.305)||kind==11.))col=skin;
 float light=.79+.255*max(dot(n,normalize(vec3(.51,-.34,.8))),0.)+.083*n.z;
 float rim=pow(clamp(1.-abs((normalMatrix*n).z),.0,1.),2.);
 float ao=(bone==5.&&position.z<1.563)?.86:(bone==0.&&position.z>1.481?.81:1.);
 tint=col*light*ao+rim*vec3(.036,.047,.059);
 linen=vec3(position.y,position.z,c==0.&&bone==0.?weave:0.);
 lapel=vec4(position.xyz,bone==0.&&c==0.&&item==0.&&collar&&!service?(tie?(jacket?3.:1.):(jacket?2.:4.)):0.);
 outfit=vec4(accent,light);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(atYaw.xyz+p*scale,1.);
 #ifdef LANDING
 tint=mix(tint,tint*.86+.14*vec3(.69,.68,.64),.87);
 finishState=surfaceState;
 modelPoint=position.xyz;
 if(coverage>=0.){
  // Solid, schematic grouping colours with no injury detail.
  vec3 matt=coverage>.999?vec3(.31,.827,.737):coverage>.0?vec3(.946,.729,.336):vec3(.58,.658,.731);
  // The palette is an alternative display. A recovery statistic is
  // never used to set the amount, timing or colour of the dark finish.
  if(surfaceState.w<.5)tint=matt*(.56*light+.365)+.088*rim;
  else tint=mix(tint,vec3(.206,.198,.182)*light,min(.48,surfaceState.x));
  lapel.w=0.;linen.z=0.;
 }
 if(code>131071.){
  gl_Position.z=gl_Position.z*.28-.57*gl_Position.w;
  tint=mix(tint,vec3(.98,.79,.47),.057)+.061*rim;
 }
 #endif
}`;
const frag=`
#ifdef LANDING
varying vec4 finishState;
varying vec3 modelPoint;
#endif
varying vec3 tint;
varying vec3 linen;
varying vec4 lapel;
varying vec4 outfit;
void main(){
 float line=0.;
 #ifdef DETAIL
 if(linen.z>.1){
  vec2 coord=linen.xy*vec2(61.,32.);
  vec2 rate=fwidth(coord);
  vec2 thread=(1.-smoothstep(vec2(.042),vec2(.13)+rate,abs(fract(coord)-.5)))*(1.-smoothstep(vec2(.015),vec2(.5),rate));
  line=thread.x+(linen.z>1.5?thread.y:0.);
 }
 #endif
 vec3 col=tint*(1.+.134*line);
 if(lapel.w>.5&&lapel.x>.049){
  float y=abs(lapel.y),z=lapel.z;
  bool jacket=lapel.w>1.5&&lapel.w<3.5;
  bool tie=lapel.w<1.5||(lapel.w>2.5&&lapel.w<3.5);
  float v=(z-1.227)*.317;
  if(jacket){
   if(y<v)col=vec3(.875,.902,.937)*outfit.w;
   else if(y<v+.043&&z>1.209&&z<1.46)col*=y<v+.01?.62:1.18;
   else if(y<.004&&z<1.264)col*=.59;
   if(y>.053&&y<.125&&abs(z-1.343)<.004&&lapel.y>0.)col*=.49;
  }
  float a=1.512-z;
  if(a>.0&&a<.09&&y>a*.34&&y<.078-.56*a)col*=jacket?1.051:1.19;
  if(tie){
   float wid=a<.048?.027-.27*a:.014+a*.035;
   if(y<wid&&z>1.055+.95*y&&(!jacket||y<v))col=outfit.rgb*outfit.w*(1.+.072*sin(175.*z-87.*y));
  }else if(!jacket&&z>1.03&&y<.0035)col*=.73;
  if(!tie&&!jacket&&z<1.45&&y<.006&&abs(fract((z-.029)*12.)-.5)<.062)col=vec3(.94);
 }
 float air=1.;
 #ifdef LANDING
 // The solid pass is opaque. Its unused alpha channel tags only pixels
 // that survived the ordinary depth test for the optional dust view.
 if(finishState.z>.5)air=.073;
 if(finishState.x>.0001){
  vec3 m=modelPoint*vec3(14.,13.,10.)+finishState.y*19.4;
  float h=sin(m.x+sin(1.34*m.y)+2.*cos(m.z))*.46+
    .32*sin(2.51*m.z+.7*sin(m.y*3.)-m.x)+.22*sin(dot(m,vec3(5.9,7.1,4.6)));
  float age=finishState.x,coat=smoothstep(.03,.92,age*(1.15+.27*h));
  float grit=.068+.021*h+.098*smoothstep(.65,1.09,outfit.w);
  vec3 matte=vec3(grit*1.028,grit,grit*.965)*mix(vec3(1.14,.967,.84),vec3(.85),age);
  col=mix(col*(1.-.54*age),matte,coat);
 }
 #endif
 gl_FragColor=vec4(col,air);
}`;
const geometry=(detail=false)=>D.form(detail);
const fill=(g,name,k)=>{
 const a=new T.InstancedBufferAttribute(new Float32Array(k*4),4);
 a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a
};
const upload=(attrs,count)=>{
 for(let a of Object.values(attrs)){
  a.clearUpdateRanges?.();a.addUpdateRange?.(0,count*4);a.needsUpdate=true
 }
};
const surface=(d,landing=false)=>new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,defines:{...(landing?{LANDING:1}:{}),...(d?{DETAIL:1}:{})}});
function batch(scene,k,detail,land){
 const geo=geometry(detail),attrs={};
 for(let name of ['atYaw','dress','swatch','style',...(land?['rootQ','surfaceState','armsU','armsF','legsT','legsK']:['gait','feet','waiting','leftA','rightA'])])attrs[name]=fill(geo,name,k);
 const mesh=new T.Mesh(geo,surface(detail,land));
 mesh.frustumCulled=false;scene.add(mesh);
 mesh.name=(land?'Trajectory simulations':'Evacuation')+(detail?' · detailed figures':' · silhouettes');
 mesh.visible=false;
 return {mesh,k,attrs,count:0,finish(){
  geo.instanceCount=this.count;mesh.visible=this.count>0;
  if(this.count>0)upload(attrs,this.count)
 }}
}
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
function makeWalkers(scene,exterior=false){
 const cap=22750,k=3800;
 const far=batch(scene,k,false,false),near=batch(scene,414,true,false),actors=far.mesh;
 const pose=D.pose();
 let time=0,enabled=true,px=0;
 const arr=(g,key,size,len,inst=false)=>{
  const c=inst?T.InstancedBufferAttribute:T.BufferAttribute;
  const a=new c(new Float32Array(size*len),size);
  a.setUsage(T.DynamicDrawUsage);g.setAttribute(key,a);return a
 };
 const g=new T.BufferGeometry(),dot=arr(g,'position',3,cap),shade=arr(g,'tone',4,cap);
 const size={value:3.2};
 const cloud=new T.Points(g,new T.ShaderMaterial({uniforms:{size},vertexShader:dotVertex,fragmentShader:dotFrag,transparent:true,depthWrite:false,depthTest:false}));
 cloud.renderOrder=14;cloud.frustumCulled=false;scene.add(cloud);
 const ink=E.roles.map(([,h])=>U.color(parseInt(h.slice(1),16)));
 let n=0,p=0;
 function add(o,detail,selected,focus,resolution=px){
  const a=o.agent,[r,g,b]=ink[a.role],blank=o.kind==='unknown'&&!o.estimate;
  if(detail&&!blank&&n<k){
   const design=D.wardrobe(a),q=D.motion(a,o,time,design,enabled,pose);
   const group=(selected||resolution>23)&&near.count<near.k?near:far;
   const i=group.count++,f=group.attrs;
   const amp=q.amplitude,stride=q.phase;
   let height=0,plant=0;
   if(o.stepNumber!=null&&o.stepRise&&!q.crouch){
    D.feet(o,design.height,q);plant=q.lock;
    height=.049*(1-plant)+q.rise*plant;
    f.feet.setXYZW(i,q.lThigh,q.lBend,q.rThigh,q.rBend)
   }else f.feet.setXYZW(i,0,0,0,0);
   f.atYaw.setXYZW(i,o.x,o.y,o.z+height,o.yaw);
   f.dress.setXYZW(i,...design.dress);f.style.setXYZW(i,...design.style);f.swatch.setXYZW(i,...design.colors);
   f.gait.setXYZW(i,stride,q.crouch?-q.crouch:amp,clamp(o.slope,-.75,.75)+q.blink*8,a.role+.5*plant);
   f.waiting.setXYZW(i,...q.body);f.leftA.setXYZW(i,...q.left);f.rightA.setXYZW(i,...q.right);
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
 function begin(sizePx,t,resolution=0){
  size.value=sizePx;time=t;px=resolution;
  enabled=U.player?.opt?.gestures!==false;
  n=p=near.count=far.count=0
 }
 function finish(){
  near.finish();far.finish();g.setDrawRange(0,p);cloud.visible=p>0;
  if(p)for(let a of [dot,shade]){
   a.clearUpdateRanges?.();a.addUpdateRange?.(0,p*a.itemSize);a.needsUpdate=true
  }
 }
 return {begin,add,finish,actors,cloud,near,far,get bodies(){return n},get dots(){return p}}
}
Object.assign(D,{batch,geometry});
U.makeWalkers=makeWalkers;
})(SiteStudy);
