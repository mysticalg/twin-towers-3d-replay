/* Batches are expressed in metres. No world coordinates depend on the observer. */
((U)=>{
'use strict';
const {T,S,N,V,Q,H,A1,A2,C1,C2,clock,P,Z,mn,mx,abs,cos,sin,exp,rad,tau,mod,clamp,mix,smooth,pulse,color,random,gen,getTick,curve,hermite,hm,signed,faceNames,outward,left,plots,wall,bayPosition,floorAt,paramFlight,approach,pose,place,move,bands,front}=U;
const add=(v,w,k=1)=>[v[0]+k*w[0],v[1]+k*w[1],v[2]+k*w[2]];
const scale=(v,k)=>[v[0]*k,v[1]*k,v[2]*k],cross=(v,w)=>[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]];
const unit=v=>scale(v,1/(Math.hypot(...v)||1));
const X=[1,0,0],Y=[0,1,0],up=[0,0,1],tag0=[0,0,0,0];
class Batch{
 constructor(){this.pos=[];this.nrm=[];this.rgb=[];this.tag=[];this.idx=[]}
 face(a,b,c,d,clr,t=tag0,n){
  let j=this.pos.length/3,co=typeof clr==='number'?color(clr):clr;
  if(!n)n=unit(cross(add(b,a,-1),add(c,a,-1)));
  for(let p of d?[a,b,c,d]:[a,b,c]){this.pos.push(...p);this.nrm.push(...n);this.rgb.push(...co);this.tag.push(...t)}
  this.idx.push(j,j+1,j+2);if(d)this.idx.push(j,j+2,j+3)
 }
 quad(a,b,c,d,co,t){this.face(a,b,c,d,co,t)}
 tri(a,b,c,co,t){this.face(a,b,c,null,co,t)}
 rect(p,u,v,c,t){
  let s=add(add(p,u,-.5),v,-.5);
  this.face(s,add(s,u),add(add(s,u),v),add(s,v),c,t)
 }
 cuboid(p,x,y,z,c,t){
  for(let [a,b,d] of [[x,y,z],[y,z,x],[z,x,y]]){
   this.rect(add(p,d,.5),a,b,c,t);
   this.rect(add(p,d,-.5),b,a,c,t)
  }
 }
 box(x,y,z,u,v,h,c,t){this.cuboid([x,y,z],[u,0,0],[0,v,0],[0,0,h],c,t)}
 rod(a,b,thick,c,t,wide=thick){
  let d=add(b,a,-1),z=unit(d),v=unit(cross(z,abs(z[2])>.94?X:up)),u=cross(v,z);
  this.cuboid(add(a,d,.5),scale(u,wide),scale(v,thick),d,c,t)
 }
 tube(a,b,ra,rb,c,t,count=10,caps=true){
  let z=unit(add(b,a,-1)),v=unit(cross(z,abs(z[2])>.94?X:up)),u=cross(v,z);
  for(let j=0;j<count;j++){
   let k=j*tau/count,f=(j+1)*tau/count;
   let d=add(scale(u,cos(k)),v,sin(k)),e=add(scale(u,cos(f)),v,sin(f));
   let p=add(a,d,ra),q=add(a,e,ra),r=add(b,e,rb),s=add(b,d,rb);
   this.face(p,q,r,s,c,t);if(caps){this.tri(a,q,p,c,t);this.tri(b,s,r,c,t)}
  }
 }
 geom(){
  let g=new T.BufferGeometry();
  for(let [key,a,n] of [['position',this.pos,3],['normal',this.nrm,3],['albedo',this.rgb,3],['mark',this.tag,4]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
  g.setIndex(this.idx);g.computeBoundingSphere();return g;
 }
 mesh(mat){return new T.Mesh(this.geom(),mat)}
}
/* Observation diagrams 7-7 and 7-9. A trace through broken bays, not a member schedule.
   The dashed extremities and shaded unresolved patches are rendered as scuffing. */
const outlines=[null,
 {cx:402,cy:310,p:8.96,h:96,outline:[[202,378],[281,355],[313,352],[331,346],[331,329],[361,329],[362,266],[389,266],[389,287],[414,291],[417,266],[443,266],[445,292],[475,284],[478,266],[487,265],[489,275],[526,259],[529,232],[550,232],[551,222],[571,221],[592,201],[570,228],[526,265],[503,276],[493,282],[505,289],[501,307],[473,315],[472,330],[445,330],[443,362],[418,362],[416,340],[394,340],[385,362],[364,363],[363,371],[342,371],[336,356],[314,361],[269,366]],tips:[[202,378,281,359],[366,229,381,253],[591,202,560,226]]},
 {cx:357.5,cy:323,p:8.28,h:81,outline:[[262,424],[306,407],[322,406],[321,372],[345,372],[350,379],[352,360],[372,359],[388,356],[393,349],[394,337],[402,336],[402,303],[439,304],[445,302],[446,281],[472,281],[471,251],[497,251],[497,260],[510,257],[508,273],[505,273],[505,313],[481,313],[480,330],[474,338],[470,341],[454,368],[447,369],[446,351],[423,352],[420,367],[407,379],[397,384],[389,394],[378,393],[371,382],[371,404],[346,404],[345,396],[340,390],[340,412],[322,410],[305,410]],tips:[[262,424,312,402],[376,262,408,291],[494,261,574,191]]}];
function damageMask(w){
 let r=outlines[w],canvas=document.createElement('canvas');canvas.width=canvas.height=768;
 let g=canvas.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,768,768);g.translate(384,384);g.scale(12*1.016/r.p,12*1.016/r.p);g.translate(-r.cx,-r.cy);
 g.fillStyle='#fff';g.beginPath();for(let a of r.outline)g.lineTo(...a);g.closePath();g.fill();
 g.strokeStyle='#888';g.lineWidth=4;for(let [a,b,x,y] of r.tips){g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke()}
 let tx=new T.CanvasTexture(canvas);tx.flipY=false;tx.generateMipmaps=true;return tx
}
function levelTexture(w){
 let res=4096,m=new Uint8Array(res*4);
 for(let i=0;i<res;i++){
  let z=i*420/res,f=floorAt(w,z),lo=S.z[w][f],hi=S.z[w][f+1];
  m[4*i]=f;m[4*i+1]=Math.round(255*clamp((z-lo)/(hi-lo)));
  m[4*i+2]=[7,8,41,42,75,76,108,109].includes(f)?255:0;
  m[4*i+3]=Math.round(255*clamp((z-lo)/1.42));
 }
 let tex=new T.DataTexture(m,res,1,T.RGBAFormat,T.UnsignedByteType);
 tex.magFilter=tex.minFilter=T.NearestFilter;tex.needsUpdate=true;return tex
}
const VS=`
attribute vec3 albedo;
attribute vec4 mark;
#ifdef GARDEN
 attribute vec4 finalNode;
 uniform float northTime;
#endif
varying vec3 W,L,N,C;
varying vec4 M;
#if defined(RELEASE) || defined(RETURN_WALL)
 uniform float cf,loose,fr;
 uniform vec2 site;
 // Share the shortening between the floors below the contact and the
 // rotating wall above it. This covers exterior steel and the deck rims.
 vec3 lowerReturn(vec3 p,float t){
  float h=p.z-304., u=smoothstep(-17.41,0.,h);
  if(h< -17.41 || t<.84 || t>5.26)return vec3(0.);
  vec2 d=p.xy-site;
  float zone=smoothstep(13.8,27.5,max(abs(d.x),abs(d.y)));
  float e=smoothstep(-25.,28.,d.x),s=1.-smoothstep(-29.,-6.,d.y);
  float opening=s*(1.-smoothstep(7.,21.,abs(d.x-7.04)));
  float begin=smoothstep(.94,3.72,t)*(1.-smoothstep(4.04,5.26,t));
  float tilt=sin(.094*d.y+.5)*e;
  float crush=.08+e*(8.85+.36*s+.55*tilt)+.94*opening;
  // The last few intact bays turn at different heights. Some of the
  // negative space on the south face is the opening that already existed.
  float turn=max(0.,1.-abs(h+4.92-.87*tilt)/5.48);
  vec2 shift=vec2(-1.26*e+.29*opening-.58*tilt,-.3*e+opening)*u;
  shift+=vec2(1.27*e-.47*s,.78*opening-.61*s)*turn;
  return begin*zone*vec3(shift,-crush*u);
 }

#endif
 #ifdef RELEASE
 attribute vec4 restBlock,atBlock,stepBlock,rotBlock,turnBlock;
 varying vec2 releaseT;
 vec3 applyRot(vec3 x,vec4 q){return x+2.*cross(q.xyz,q.w*x+cross(q.xyz,x));}
 // SE return. Residual changes in the slope of the eastern ribs, after
 // accounting for the rotation of the roof. Height is the original height
 // on the frame. Depth and the development in time are estimates.
 vec3 upperKnee(vec3 p,float t){
  if(t<=2.26||p.z<=367.||p.z>=399.97)return vec3(0.);
  vec2 offset=p.xy-site.xy;
  float bay=max(0.,(max(31.8262-offset.x,31.8262+offset.y)-2.28)/1.016);
  if(bay>=19.)return vec3(0.);
  float m=smoothstep(.75,11.3,bay);
  float knee=mix(394.64,393.18,m);
  float start=399.94;
  float first=mix(.046,.012,m)*min(start-p.z,start-knee);
  float second=mix(.062,.049,m)*max(0.,knee-p.z);
  float bend=max(-.48,first-second);
  float held=smoothstep(2.26,3.79,t)*smoothstep(367.,384.,p.z);
  held*=1.-smoothstep(10.,19.,bay);
  return vec3(-.70710678,.70710678,0.)*(bend*held);
 }


 // Local return at the lower edge of the upper South Tower. The roof
 // transform stays independent. The 2002 illustration guides shape only.
 // Nothing in this displacement depends on a camera or an image texture.
 vec3 perimeterFold(vec3 p,vec3 base,float t){
  float h=max(0.,p.z-304.);
  float dr=1.-smoothstep(3.78,4.85,t);
  if(h>=44.)return upperKnee(p,t);
  if(dr<=.0001)return vec3(0.);
  float x=p.x-site.x, y=p.y-site.y;
  float radius=max(abs(x),abs(y));
  float zone=smoothstep(13.8,27.5,radius);
  float east=smoothstep(-17.,25.,x);
  float south=1.-smoothstep(-29.,1.,y);
  float north=smoothstep(-9.,25.,y);
  float bend=smoothstep(1.38,3.15,t);
  // At the rooted end, keep contact through the initial tilt. Measure
  // against the same material point in the stamped pose after detachment.
  vec3 close=vec3(p.xy,304.)-base+lowerReturn(vec3(p.xy,304.),t);
  close.z=clamp(close.z,-2.5,17.4);
  float down=1.-smoothstep(0.,32.2+1.4*north,h);
  // There are three broad regions. The top of the opening folds back.
  // The tightest change of slope sits lower near the south-east corner
  // than on the west. Other sides are weakly constrained.
  float opening=1.-smoothstep(10.,23.,abs(x-7.04));
  float lip=south*opening;
  float west=(1.-east)*(.27+.73*south);
  float uneven=.58*sin(.26*x+.09*y)+.32*sin(.5*x-.18*y);
  float elbow=7.16+3.04*west+1.71*north+1.35*lip+uneven*.87;
  float rise=h/elbow;
  float crest=min(max(0.,rise),1.)*(1.-clamp((h-elbow)/9.4,0.,1.));
  float shoulder=clamp((h-elbow*.86)/8.7,0.,1.)*(1.-smoothstep(17.,36.,h));
  float lengthZ=32.+8.*west+3.*north;
  float ramp=clamp((h-elbow*.53)/(lengthZ-elbow*.53),0.,1.);
  float side=1.-mix(smoothstep(0.,lengthZ,h),ramp,.42+.42*east);
  vec3 offset=close*vec3(side,side,down);
  float knuckle=3.21*crest+.33*shoulder;
  vec2 turn=vec2(west*knuckle,south*(1.-.84*east)*knuckle*.59);
  float dip=clamp(close.z/8.,0.,1.);
  vec2 face=vec2(sign(x)*smoothstep(6.,29.,abs(x)),sign(y)*smoothstep(9.,31.,abs(y)));
  float foldIn=1.52+1.38*north+.48*uneven;
  turn+=face*((.26+.42*uneven)*crest-foldIn*shoulder)*dip;
  turn+=vec2(.36*uneven,.99*uneven+1.81)*lip*crest;
  // A short set of kinked bays cuts the light on the east face.
  // Hold their folds at the spandrel levels while they accelerate.
  float band=abs(h-9.3979)-.29*uneven;
  float ridge=max(0.,1.-abs(band)/4.71);
  float skirt=1.-smoothstep(0.,6.78,abs(h-16.7131));
  float endBay=east*south;
  turn.x+=dip*east*(1.19*ridge*(.68-.26*uneven)-(.5+.24*uneven)*skirt);
  turn.y-=dip*endBay*(.62*skirt+.63*shoulder-.56*crest);
  offset.xy+=turn*bend;
  offset.z+=bend*(-.72*west*shoulder+(.73*lip+.33*uneven)*crest);
  return dr*zone*offset;
 }




#endif
#ifdef TOWER
 uniform vec3 sways;
 float shiftAt(float z){
  if(z<262.)return sways.x*pow(max(0.,z/262.),1.42);
  if(z<344.)return mix(sways.x,sways.y,(z-262.)/82.);
  return mix(sways.y,sways.z,(z-344.)/46.);
 }
#endif
void main(){
 L=position; C=albedo; M=mark;
 vec3 p=position;vec3 n=normal;
 #ifdef GARDEN
  if(finalNode.w>0.){
   float f=clamp((northTime-finalNode.w)/(mark.x==42.?.87:1.17),0.,1.);
   p=mix(p,finalNode.xyz,f*f*(2.-f));
  }
 #endif
 #ifdef TOWER
  p.y+=shiftAt(p.z);
 #endif
 #ifdef USE_INSTANCING
  p=(instanceMatrix*vec4(p,1.)).xyz;
  n=mat3(instanceMatrix)*n;
  #ifdef USE_INSTANCING_COLOR
   C*=instanceColor;
  #endif
 #endif
 W=(modelMatrix*vec4(p,1.)).xyz;
 N=normalize(mat3(modelMatrix)*n);
 #ifdef RETURN_WALL
 if(mark.x<17. && cf>.84 && cf<5.26 && position.z>286.5){
  vec3 contact=lowerReturn(p,cf);
  W+=contact;
  vec3 tangent=vec3(0.,0.,.31)+contact-lowerReturn(p-vec3(0.,0.,.31),cf);
  if(abs(N.z)<.92)N=normalize(N-vec3(0.,0.,dot(N,tangent)/max(.02,tangent.z)));
 }
 #endif
 #ifdef RELEASE
  float dt=cf-restBlock.w;
  releaseT=vec2(dt,turnBlock.w);
  vec3 crease=vec3(0.);
  if(mark.x<17. && cf>0. && position.z<402. && dt<1.3){
   vec3 foot=vec3(p.xy,304.);
   vec3 axis=mat3(modelMatrix)[2];
   vec3 heel=dt<=0.?(modelMatrix*vec4(foot,1.)).xyz:atBlock.xyz+applyRot(foot-restBlock.xyz,rotBlock);
   if(dt>0.)axis=applyRot(vec3(0.,0.,1.),rotBlock);
   crease=perimeterFold(p,heel,min(cf,restBlock.w));
   if(dt<=0.)W+=crease;
   // Reorient the light response with the actual member direction.
   float dz=.29;
   vec3 rise=perimeterFold(p+vec3(0.,0.,dz),heel,min(cf,restBlock.w));
   vec3 tangent=axis*dz+rise-crease;
   float along=max(.023,dot(axis,tangent));
   vec3 priorN=dt<=0.?N:applyRot(n,rotBlock);
   if(abs(priorN.z)<.92)N=normalize(priorN-axis*dot(priorN,tangent)/along);
  }
  if(dt>0.){
   float drag=atBlock.w,l=drag*(1.-exp(-dt/drag));
   vec3 gravity=vec3(1.67,-2.48,-9.81*drag);
   vec3 centre=atBlock.xyz+stepBlock.xyz*l+gravity*(dt-l);
   float ang=.5*stepBlock.w*(dt-.23*(1.-exp(-dt/.23)));
   vec4 spin=vec4(sin(ang)*turnBlock.xyz,cos(ang));
   // When the front reaches a group, compact the trapped part into
   // the lowered deck. Outer groups continue past the perimeter.
   float radius=max(abs(centre.x-site.x),abs(centre.y-site.y));
   float freeEdge=smoothstep(28.8,42.,radius);
   float contact=smoothstep(-8.,28.,centre.z-fr);
   float life=turnBlock.w;
   float settle=mix(.14+.86*contact,1.,freeEdge);
   // Do not shrink a whole panel on the frame that it detaches.
   settle=mix(1.,settle,smoothstep(.0,.34,dt));
   float fragment=settle*(1.-smoothstep(life*.73,life,dt));
   fragment*=1.-(.27+.42*freeEdge)*smoothstep(.69,2.9,dt);
   W=centre+applyRot(applyRot((p-restBlock.xyz)*fragment,rotBlock),spin);
   float held=1.-smoothstep(.0,1.3,dt);
   W+=applyRot(crease*held,spin);
   vec3 launchN=applyRot(n,rotBlock);
   N=applyRot(normalize(mix(launchN,N,held*step(.00001,dot(crease,crease)))),spin);
  }
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
}`;
// Wall bands cut at the same release times and column centre lines as the
// moving meshes. These are partial sheets, not a second skin over the first.
const westCuts=(window.WEST_FORKS||[]).map((e,i)=>{
 const w=i<6,mid=(w?e.p[1]-S.centre[2][1]:S.centre[2][0]-e.p[0])/1.016;
 const j0=clamp(Math.round(mid-.5*(e.cols-1)),-29,30-e.cols);
 e.col0=j0;e.face=w?3:2;
 return 'if(abs(f-'+e.face+'.)<.47 && cf>='+e.t.toFixed(6)+' && j>='+j0+'. && j<'+(j0+e.cols)+'. && abs(L.z-'+e.p[2].toFixed(5)+')<'+(e.bays*1.8288).toFixed(4)+')discard;'
}).join('\n');
const FS=`
precision highp float;
varying vec3 W,L,N,C;
varying vec4 M;
uniform vec3 Sun,Air;
uniform float skyline7;uniform vec3 morningLight;
uniform float ai,cf,ts,fr,scanZ;
uniform vec2 site;
uniform float westActive,routeActive;
#ifdef WFC_SITE
 uniform vec4 wfcStage;
#endif
uniform float base,band,wtc,section,peel,standing,crossMarks,walkView;
#ifdef TOWER
 uniform vec4 walkSlots[12];
 uniform vec4 inspectBody;
 uniform float walkFirst;
#endif
uniform vec4 options;
uniform float northTime,southTime,entry,damage,edge;
#ifdef SITE_GROUND
uniform sampler2D siteAtlas;
uniform vec4 groundStep;
float siteZ(vec2 p){
 vec2 uv=(p+vec2(112.,253.))/vec2(352.,476.);
 return dot(groundStep,texture2D(siteAtlas,uv))*175.86207;
}
#endif
#ifdef RELEASE
 varying vec2 releaseT;
 uniform float loose;
#endif
uniform sampler2D levels,bitten,firemap,markField;
#ifdef TOWER
uniform sampler2D chart0,chart1,coreMap,lights;
uniform float weights[8],lantern;
uniform vec4 cutPlane,overhang;
uniform float chartK,chartGlow;
uniform sampler2D matterGrid;
uniform vec3 matterScale,matterLow,matterDims;
uniform float casting;
float massTowardLight(vec3 p){
 vec3 s=(p-matterLow)/matterScale;
 if(max(s.x,max(s.y,s.z))>=matterDims.x-1.51||min(s.x,min(s.y,s.z))<.6)return 0.;
 vec2 layer=floor(s.z-.5)+vec2(0.,1.);
 vec2 lo=vec2(mod(layer.x,matterDims.y),floor(layer.x/matterDims.y));
 vec2 hi=vec2(mod(layer.y,matterDims.y),floor(layer.y/matterDims.y));
 vec2 uv=s.xy/matterDims.x;
 vec4 m=mix(texture2D(matterGrid,(lo+uv)/matterDims.yz),texture2D(matterGrid,(hi+uv)/matterDims.yz),fract(s.z-.5));
 return dot(m,vec4(.61,1.,.53,.9));
}
float castVolume(vec3 p){
 float m=0.;
 float t=1.15;
 for(int i=0;i<10;i++){
  float r=1.92+.316*t;
  m+=r*massTowardLight(p+Sun*t);
  t+=r;
 }
 return exp(-min(7.,m*.582));
}
#endif
uniform vec2 clipLine;
uniform float clipD;
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float filmPatch(vec2 p){
 vec2 i=floor(p),r=fract(p);r=r*r*(3.-2.*r);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),r.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),r.x),r.y);
}
float wire(float p,float scale,float width){
 float q=p/scale;float k=max(.01,fwidth(q));float d=abs(fract(q+.5)-.5);
 return mix(1.-smoothstep(width-.5*k,width+.5*k,d),width*2.,smoothstep(.58,1.33,k));
}
void main(){
 vec3 n=gl_FrontFacing?N:-N;
 vec3 v=normalize(cameraPosition-W);
 float id=floor(M.x+.5),f=M.y;
 vec3 c=C;
 float heat=0.,black=0.,light=0.,fire=0.;
 float lamps=0.,unitWarm=.6;
 float amDay=morningLight.x,amDawn=morningLight.y,amShift=morningLight.z;
 vec3 t=L-vec3(site,0.);
 // tower envelope and physical cut planes
 #ifdef TOWER
  if(W.z<0.||L.z>scanZ+.012)discard;
  // The People lens opens a small inspection cut only between the viewer
  // and the selected figure. Leave all geometry behind that person intact.
  if(inspectBody.w>0.){
   vec3 axis=inspectBody.xyz-cameraPosition;
   vec3 front=W-cameraPosition;
   float a=dot(front,axis)/max(.0001,dot(axis,axis));
   if(a<.96&&a>.0){
    vec3 d=front-a*axis;
    d.z*=.48;
    if(dot(d,d)<.48*a*a)discard;
   }
  }
  if(walkView>.5&&walkFirst>-.5&&(id==14.||id==15.||id==16.)){
   float offset=floor(M.w+.5)-walkFirst;
   if(offset>=0.&&offset<4.){
    for(int stair=0;stair<3;stair++){
     vec4 slot=walkSlots[int(offset)*3+stair];
     if(all(lessThan(abs(t.xy-slot.xy),slot.zw)))discard;
    }
   }
  }
  vec3 relative=cf>0.?W-vec3(site,0.):t;
  if(cutPlane.w>.5&&relative.z>(wtc<1.5?341.2:289.4)&&relative.z<(wtc<1.5?372.25:313.55)&&dot(cutPlane.xy,relative.xy)>cutPlane.z+.002)discard;
  if(overhang.w>.5&&section>1.5&&(id==14.||id==17.||id==18.)){
   float h=dot(t.xy,overhang.xy)+overhang.z;
   if(id!=18.)h-=min(wtc<1.5?4.16:3.12,max(0.,base-h)*.52);
   if(W.z>h)discard;
   black+=.27*smoothstep(h-4.,h,W.z);
  }
  float s=f<.5?t.x:f<1.5?-t.y:f<2.5?-t.x:t.y;
  vec4 lv=texture2D(levels,vec2(L.z/420.,.5));
  float floorNo=floor(lv.x*255.+.5);
  float j=floor(s/1.016+.5);
  // In walkthrough the two recessed lobby doors are open. Leave their
  // actual side rails, lintels and thresholds in place.
  if(walkView>.5&&id==19.&&L.z<2.87&&max(abs(t.x),abs(t.y))<29.66)discard;
  if(L.z<2.9&&id<2.5){
   float side=floor(f+.5);
   float gate=wtc<1.5?(side==3.?-6.096:side==1.?-9.144:100.):(side==2.?-6.096:side==0.?9.144:100.);
   if(abs(abs(s-gate)-1.524)<1.043)discard;
  }
  vec2 tile=vec2(floor((j+29.)/3.)+f*25.,floor(floorNo/3.));
  float rr=hash(tile);
  float seed=hash(vec2(j+60.*f,floorNo));
  float closeness=1.-smoothstep(.3,1.2,fwidth(s));
  float rise=lv.g;
  float mechanical=lv.b;
  if(cf>=0.){
   float edgeDist=(rr-.48)*mix(0.,15.,smoothstep(.1,4.,cf))+(hash(vec2(j,f))-.4)*3.*smoothstep(.25,3.,cf);
   if(section<.5){
    // The seated wall and its first bend still meet at the joint.
    // Let individual ragged ends separate with the exterior panels.
    if(wtc>1.5 && id<10.)edgeDist=mix(304.-fr,edgeDist,smoothstep(3.33,4.52,cf));
    if(L.z>fr+edgeDist)discard;
    if(routeActive>.5&&id<10.){
     ${U.steelRoutes?.cuts||''}
    }
    // Same three-bay split as southSpan.seam. The intact glazing and the
    // steel underneath it never change material ahead of the moving break.
    if(westActive>.5&&id<10.&&f>1.51&&cf>3.6&&L.z>247.){
     ${westCuts}
    }
    if(peel>0.&&id<10.&&abs(f-1.)<.5&&abs(s)<28.956){
     float group=floor((28.-j)/3.);
     float offset=(3.46*sin(group*.79)+2.36*sin(group*1.976))*smoothstep(0.,17.,peel);
     if(L.z>=max(178.0667,304.44-peel+offset))discard;
    }
    black+=.52*smoothstep(fr-10.,fr+3.,L.z)*smoothstep(.2,2.,cf);
   }else if(section<1.5){
    #ifdef RELEASE
     if(releaseT.x>releaseT.y || (loose<.5 && releaseT.x>0.))discard;
     black+=.61*smoothstep(.11,1.24,releaseT.x);
    #else
     float vanish=(wtc<1.5?4.6:5.36)+rr*.95+(L.z-base)*.024+.4*seed;
     if(cf>vanish)discard;
    #endif
   }else if(section<2.5&&L.z>fr+4.+edgeDist)discard;
  }
  if(id==18.){
   if(standing>.5&&section>1.5&&section<2.5&&cf>=5.68)discard;
   if(ai>.135&&abs(L.z-entry)<29.5){
    vec4 span=texture2D(coreMap,vec2((f+.5)/64.,(floorNo+.5)/112.));
    if(span.r>.5){
     if((span.g>.5||rise>.081)&&(span.b>.5||rise<.920))discard;
     black+=.67;
    }
   }
   float planeShadow=.36+.64*smoothstep(18.,28.,max(abs(t.x),abs(t.y)));
   c*=mix(vec3(.665,.719,.775),vec3(.91,.89,.86),planeShadow);
  }
  if(amDay<1.&&id<10.&&abs(s)<30.15&&abs(n.z)<.55){
   // A bank of windows shares circuits. Variation is anchored to geometry,
   // so the same group remains lit during camera moves and backwards seeks.
   vec2 office=vec2(floor((j+30.)/5.)+f*24.+wtc*111.,floorNo);
   float group=hash(office),shift=hash(office+vec2(317.,91.));
   float lighted=smoothstep(group-.025,group+.025,.275+.498*amShift);
   if(floorNo<4.)lighted=.98;
   float pane=id<1.5?1.:0.;
   float blur=smoothstep(.24,1.36,fwidth(s));
   pane=mix(pane,.42,blur);
   float up=mix(smoothstep(.20,.32,rise)*(1.-smoothstep(.89,.98,rise)),.62,smoothstep(1.4,3.9,fwidth(W.z)));
   lamps=lighted*pane*up*(1.07+.36*shift+.16*hash(vec2(j,floorNo*8.+f)))*(1.-mechanical*.96);
   unitWarm=shift;
  }
  if((id==14.||id==15.||id==16.)&&abs(t.x)+abs(t.y)>62.12)discard;
  if(id==15.||id==16.){
   n=normalize(cross(dFdx(W),dFdy(W)));
   if(id==15.&&cutPlane.w>.5&&abs(dot(cutPlane.xy,relative.xy)-cutPlane.z)<.012)light=.62;
   float reach=wtc<1.5?t.y:-t.y;
   if(ai>.14&&reach>30.87&&abs(L.z-entry)<28.){
    vec2 point=vec2(wtc<1.5?-t.x:t.x,entry-L.z);
    float voidAtWall=texture2D(bitten,.5+point/64.).r;
    if(id==16.&&reach>31.02&&voidAtWall>.66)discard;
    black+=.31*voidAtWall;
   }
   if(options.y>.5&&abs(L.z-edge)<.54)light=.8;
  }
  if(id<10.){

   if(options.z>1.&&L.z>options.z&&L.z<options.w)discard;
   vec2 dt=vec2(-s,entry-L.z);
   bool mainFace=abs(f-damage)<.25;
   bool affected=mainFace&&ai>0.&&abs(dt.y)<31.;
   float timeIn=ai-.002-.0048*abs(s-(wtc<1.5?-.61:-7.04))-.0057*abs(dt.y);
   if(affected){
    vec2 uv=dt/64.+.5;float loss=texture2D(bitten,uv).r;
    float edge1=texture2D(bitten,uv+vec2(0.,.019)).r;
    float edge2=texture2D(bitten,uv-vec2(0.,.022)).r;
    float edge3=texture2D(bitten,uv+vec2(.025,0.)).r;
    float edge4=texture2D(bitten,uv-vec2(.025,0.)).r;
    if(timeIn>0.&&loss>.66)discard;
    black+=clamp(max(loss,max(max(edge1,edge2),max(edge3,edge4)))*(.42+.55*seed)*smoothstep(-.015,.08,timeIn),0.,.97);
    heat+=options.x*smoothstep(-.02,.02,timeIn)*(1.-smoothstep(.04,.28,timeIn))*loss*1.35;
   }
   float dp=abs(L.z-entry);
   bool vent=ai>.15&&dp<69.;
   if(vent){
    vec2 uv=vec2((s/1.016+30.5+64.*floor(f+.5)+.5)/256.,(floorNo+.5)/112.);
    vec4 fireData=texture2D(firemap,uv);
    float flames=options.x*fireData.r;
    float fuel=seed*.58+.45;
    float life=clamp((cf<0.?1.:1.-smoothstep(.3,4.,cf)),0.,1.);
    float pulse=.84+.17*sin(ts*11.+seed*80.+s*.79)+.17*cos(ts*24.+L.z);
    fire=flames*life*fuel*pulse;
    if(id<1.5){
     if(fireData.b>.62&&timeIn>.33&&rise>.24&&rise<.95)discard;
     heat+=fire*(.32+.94*(1.-rise))*smoothstep(.08,.32,rise);
    }
    if(id>1.5)heat+=max(0.,fire-.41)*.36;
   }
   if(id<1.5){
    float crossbar=.5+.5*sign(.219-rise);
    float window=clamp(.78-crossbar*.58,0.,1.);
    c=mix(vec3(.40,.424,.428),vec3(.141,.187,.231),window);
    c+=vec3(.15,.14,.12)*seed*(.2+window);
    c+=vec3(.065,.083,.103)*(1.-abs(n.z))*pow(1.-abs(dot(v,n)),3.);
    c=mix(c,vec3(.19,.22,.25)+.067*wire(L.z,.31,.18),mechanical*.94);
    c+=.037*wire(L.z,.079,.14)*closeness;
   }
   if(id>=1.5 && id<3.1){
    float pane=wire(s+.501,1.016,.155);float knee=wire(s,1.016,.27);
    c*=1.-.12*mechanical;
    c*=1.-.075*wire(L.z+rr*2.,11.,.018);
    c*=1.-(.12*closeness*abs(sin(s*5.3)));
    c+=.03*(hash(vec2(j,f))-.5);
    c=mix(c,c*.91,1.-closeness);
   }
   if(id==9.)c*=.70;
   // The coordinates below stay on the original panel through bending,
   // upper-body motion and release. WTC 1 and 2 use different plate rows.
   if(vent&&mechanical<.5&&floorNo>=77.&&floorNo<=105.){
    float post=floor(s/1.016+.5);
    // Continuous floor coordinates avoid quantizing steep points to the
    // 10 cm steps of the broad mechanics and glazing lookup table.
    float indexZ=L.z<298.7675?79.+(L.z-294.9575)/3.81:80.+(L.z-298.7675)/3.6576;
    if(L.z<294.9575)indexZ=L.z<290.8427?77.+(L.z-286.5882)/4.2545:78.+(L.z-290.8427)/4.1148;
    float row=floor(indexZ);
    vec2 addr=vec2((post+30.5+68.*floor(f+.5))/272.,(row+.5+112.*floor(wtc-.5))/256.);
    vec4 stain=texture2D(markField,addr);
    vec4 below=texture2D(markField,addr-vec2(0.,1./256.));
    float cover=id<1.5?0.:1.;
    float lateral=clamp(abs(s-post*1.016)/.246,0.,1.);
    float grain=hash(floor(vec2(50.*s,37.*L.z)));
    float d=1.-fract(indexZ)+.016*(grain-.5);
    float soft=clamp(fwidth(L.z)*.145,.015,.12);
    // The lighter metal forms a point below the deposit. Variation in
    // depth and broken horizontal edges are visual interpolation.
    float edge=stain.a+(.087+.031*seed)*(lateral-.55)+.008*sin(s*35.+L.z*7.);
    float caret=1.-smoothstep(edge-soft,edge+soft,d);
    caret=max(caret,.34*(1.-smoothstep(edge-.02,edge+.124,d)));
    float rim=.86+.14*smoothstep(.014,.146,d);
    float band=1.-smoothstep(.098+seed*.043,.15+seed*.043+soft,d);
    band=max(band,.68*(1.-smoothstep(.019,.039+soft,abs(d-.226+.016*seed))));
    float mark=max(stain.r*caret*rim,stain.g*band);
    float spill=max(.73*below.r,.58*below.g)*(1.-smoothstep(.0,.21+.12*seed,1.-d));
    float soot=max(spill,mark)*mix(.49+.32*smoothstep(.69,.95,rise),1.,cover);
    // Estimated film on the cover and the recess at the head of a
    // window. It is keyed to two neighbouring bays in object space.
    // The window texture carries accumulated exposure in green.
    vec2 sump=vec2((post+30.5+64.*floor(f+.5))/256.,(row+.5)/112.);
    vec2 dx=vec2(1./256.,0.),dy=vec2(0.,1./112.);
    float leftDose=texture2D(firemap,sump).g,rightDose=texture2D(firemap,sump+dx).g;
    float lower=max(texture2D(firemap,sump-dy).g,texture2D(firemap,sump+dx-dy).g);
    float dose=mix(leftDose,rightDose,smoothstep(-.28,.28,s-post*1.016));
    dose=mix(dose,max(leftDose,rightDose),.67*cover);
    if(stain.a<.98&&dose+lower>.003){
     float rib=hash(vec2(floor(s*19.),f*73.+row));
     float spatter=filmPatch(vec2(s*.184+f*82.+.079*L.z,L.z*.293));
     float streak=filmPatch(vec2(s*1.76+wtc*41.+L.z*.117,L.z*.406));
     float trailing=.38+.23*seed+.12*lateral+.31*(spatter-.26)+.134*(streak-.5)+.046*(rib-.5)+.021*sin(s*12.7+L.z*2.2);
     float wash=(.24+.64*(1.-smoothstep(trailing-.41,trailing+.16,d)))*dose;
     wash=max(wash,lower*(.16+.58*smoothstep(.57,1.,d)));
     wash*=mix(.54+.32*smoothstep(.66,.97,rise),1.,cover);
     wash*=.48+.13*grain+.081*rib+.11*seed+.38*spatter+.24*streak;
     soot=max(soot,wash);
    }
    // The two diffuse records are a coated area of glazing on 93
    // and a broad dark region on the west side of the south face.
    float coating=stain.b*(floorNo==93.?mix(1.,.22,cover):.91)*(.74+.26*rise);
    soot=max(soot,coating);
    black+=(1.-min(black,1.))*clamp(soot*(1.04+.1*grain),0.,.97);
    heat*=1.-soot*mix(.34,.82,cover);
   }
   if(cf>=0.)black+=.16*smoothstep(.3,3.5,cf)*(wtc>1.5?.32:1.);
   if(options.y>.5&&abs(L.z-edge)<.38)light=.8;
  }
  if(section>1.5&&id>=10.&&L.z>fr+1.&&cf>0.)black+=.25;
 #endif
 #ifdef AIRCRAFT
  if(dot(clipLine,W.xy)<clipD-.14)discard;
  float q=dot(reflect(-Sun,n),v);c+=vec3(.95,.90,.78)*pow(max(0.,q),24.)*.65;
 #endif
 #ifdef ENVIRONMENT
  #ifdef CUSTOMS_GARAGE
   // Open the ground, shore and water sheets under the garage only.
   if(id>=23. && id<=25. && customsOpen>.5 && W.z<.06 &&
      W.x> -42.87 && W.x<9.87 && W.y>43.13 && W.y<99.87)discard;
  #endif
  if(id==21.){
   vec2 vw=vec2(n.y,-n.x);
   float u=dot(W.xy,vw);
   float height=M.w;
   float hz=wire(W.z,3.67,.145),vert=wire(u,2.15+mod(M.z,4.)*.16,.108);
   float pane=1.-max(hz,vert);
   if(amDay<1.&&abs(n.z)<.21){
    vec2 block=vec2(floor(u/6.45)+M.z*88.,floor(W.z/3.67));
    unitWarm=hash(block+13.);
    float on=smoothstep(.65-.28*amShift,.70-.28*amShift,hash(block));
    lamps=on*mix(pane,.56,smoothstep(1.1,4.,fwidth(u)))*(.24+.44*hash(block+31.));
   }
   c*=1.-pane*(.27+.26*hash(vec2(floor(u/2.5),floor(W.z/3.65))));
   c+=.035*wire(u,9.,.16);
   if(abs(n.z)>.55){c=C*.91+hash(floor(W.xy/5.))*.037;}
  }
  if(id==22.)c+=.044*hash(floor(W.xy/4.))-.022;
  #ifdef WFC_SITE
   if(id==21.){
    // This is the existing surveyed 3 WFC shell. Mask only the corner
    // bay and octagonal projection. State follows the arriving steel.
    bool three=abs(M.z-299.)<.1;
    bool se=three&&W.x> -179.12&&W.y<45.33;
    bool wing=three&&W.z<40.26&&W.y<45.15&&W.x> -185.72&&(W.y<38.16||W.x> -172.32);
    if(wing&&W.z>mix(40.21,8.04,wfcStage.y))discard;
    float u=abs(n.y)>abs(n.x)?W.x+172.3:W.y-38.2;
    vec2 g=vec2(u/3.1,(W.z-6.2)/3.68);
    vec2 cell=floor(g);
    vec2 tile=abs(fract(g)-vec2(.5,.47));
    float jitter=hash(cell+vec2(19.,1.));
    if(se&&W.z<98.18&&W.z>=wfcStage.x&&W.x> -177.8-.86*jitter&&W.y<43.5+.56*jitter)discard;
    float stripe=wire(W.z-6.2,3.68,.019);
    float sill=wire(u,3.1,.013);
    float k=clamp(max(fwidth(g.x),fwidth(g.y))*.5,.004,.13);
    float glass=1.-smoothstep(-k,k,max(tile.x-.265,tile.y-.32));
    float broken=three&&W.z<107.&&W.z>=wfcStage.x-4.&&W.x> -200.&&W.y<78.&&wfcStage.x<107.?1.:0.;
    float missing=step(.67,hash(cell*41.))*broken;
    vec3 tint=mix(vec3(.095,.157,.178)*(.78+.45*jitter),vec3(.019,.021,.018),missing);
    c=mix(vec3(.534,.492,.446)*(.96+.08*jitter)*(1.-.16*stripe-.095*sill),tint,glass);
    if(three&&W.z>98.12)c*=vec3(.81,.87,.94);
    if(wing)c*=1.-wfcStage.y*.25;
   }
   if(id==22.&&abs(M.z-299.)<.1&&W.z<40.26&&W.z>8.&&W.x> -185.72&&W.y<45.15&&(W.y<38.16||W.x> -172.32)&&wfcStage.y>.005)discard;
  #endif
  #ifdef GARDEN
   if(M.y<0.&&northTime< -M.y)discard;
   if(id==42.){
    float fres=pow(1.-abs(dot(n,v)),2.);
    float glaze=hash(floor(W.xy*.153)+floor(W.z*.17));
    vec3 reflected=reflect(-v,n);
    float sheen=smoothstep(-.2,.57,reflected.z);
    float highlight=pow(max(0.,dot(reflected,Sun)),40.);
    c=mix(c*.74,vec3(.34,.52,.54),.12+.24*sheen+.18*fres);
    c*=.83+.23*M.y+.05*glaze;
    c+=.14*pow(fres,3.)+.19*highlight;
    float shock=smoothstep(12.1,12.69,northTime);
    vec2 loc=(W.xy-vec2(-206.6,-.12))/vec2(6.1,2.83);
    float rim=1.-smoothstep(.8,1.57,length(loc));
    float soil=hash(floor(W.xy*4.3)+floor(W.z*1.5));
    c*=1.-rim*shock*(.23+.14*soil);
    c=mix(c,c*.59+vec3(.16,.14,.126),smoothstep(13.,17.,northTime)*(.54+.28*soil));
   }
  #endif
  if(id==23.)c*=1.-.074*max(wire(W.x,5.,.025),wire(W.y,5.,.025));
  if(id==24.)c+=.023*hash(floor(W.xy/3.));
  if(id==25.){
   c=mix(vec3(.28,.46,.585),vec3(.72,.8,.819),pow(1.-abs(v.z),3.));
   c+=.035*(hash(floor(W.xy*vec2(.13,.52)))-.5);
  }
  if(id==27.){
   float u=dot(W.xy,vec2(n.y,-n.x));
   c*=.83+.17*hash(floor(W*vec3(3.5,3.5,2.9)).xy+floor(W.z*3.));
   if(M.y<.5&&abs(n.z)<.08){
    float rib=wire(u,.94,.079);
    float rail=max(wire(W.z,8.,.074),wire(W.z,7.93,.071));
    c*=.66+.21*rib+.35*rail;
   }
   c*=mix(.47,.91,smoothstep(.017,.65,dot(n,Sun)));
  }
  if(id==32.||id==33.){
   float d=length((W.xy-vec2(-16.5,66.5))/vec2(22.,17.));
   float dl=1.-smoothstep(.52,1.41,d);
   float floorLight=mix(.78,1.34,dl);
   c*=mix(floorLight,.82,smoothstep(-1.,6.,W.z));
   c*=.94+.12*hash(floor(W.xy*4.5)+floor(W.z*2.));
  }
  if(id==29.){
   // Broken concrete, dust and dark recesses. Fade grains before
   // they alias. No texture animation on the deposited material.
   float fine=1.-smoothstep(.12,.63,fwidth(W.x)+fwidth(W.y));
   float mat=hash(floor(W.xy*1.83)+floor(.62*W.z));
   float chips=hash(floor(W.xy*6.8)+floor(W.z));
   float seam=hash(floor(W.xy*.72)+floor(.3*W.z));
   c*=.906+.179*seam+.223*(mat-.5)*fine+.269*(chips-.5)*fine;
  }
  if(id==30.||id==31.){
   float wear=hash(floor(W.xy*2.)+floor(W.z*.88));
   c*=.96+.082*wear;
   if(id==30.)c+=.081*pow(max(.0,dot(reflect(-Sun,n),v)),7.);
  }
  if(id==28.){c*=1.-.08*wire(W.x,1.8,.19);c*=1.-.11*wire(W.y,1.8,.19);}
 #endif
 float occ=1.;
 #if defined(ENVIRONMENT) || defined(TOWER)
 for(int i=0;i<2;i++){
  vec2 ori=i==0?vec2(0.):vec2(66.77,-103.88);
  vec2 p=W.xy-ori;
  float fail=i==0?northTime:southTime;
  float h=(i==0?417.:415.)*(1.-smoothstep(1.15,11.3,fail));
  float d=clamp(-dot(p,Sun.xy)/max(.01,dot(Sun.xy,Sun.xy)),0.,max(0.,h-W.z)/Sun.z);
  vec2 q=abs(p+Sun.xy*d);
  float high=max(q.x,q.y);
  float o=smoothstep(28.,34.,high);
  if(max(abs(p.x),abs(p.y))>32.6||W.z<.04)occ*=mix(.27,1.,o);
  if(W.z<2.&&h>0.)occ*=mix(.79,1.,smoothstep(26.,66.,length(p)));
 }
 #endif
 // Optical low pass where individual ribs approach the width of a display pixel.
 // Evaluate all sub-faces on the common outer plane. A box integral preserves
 // the mean width of aluminium and window slots, including while the camera moves.
 float normalBlend=0.;
 #ifdef TOWER
 if(crossMarks>.5&&section<.5&&id<10.&&abs(f-1.)<.5&&southTime>8.94&&L.z>208.&&L.z<249.){
  float run=clamp((26.44-s)/19.38,0.,1.);
  float gap=abs(L.z-(239.15-21.58*run))+.72*abs(j-26.+19.*run);
  float tear=(1.-smoothstep(.61,2.74,gap))*(1.-smoothstep(26.51,27.85,s))*smoothstep(5.24,7.,s);
  float dent=(1.-smoothstep(.7,2.7,length((vec2(s,L.z)-vec2(30.1,243.))/vec2(.75,1.35))))+
    (1.-smoothstep(.6,1.8,length((vec2(s,L.z)-vec2(7.,218.))/vec2(1.04,5.8))));
  float peelTime=smoothstep(8.94,9.15,southTime-1.75*run);
  float broken=.24+.76*smoothstep(.34,.82,hash(vec2(j,floor(L.z*.34))));
  float chip=clamp(tear*broken+dent*.77,0.,1.)*peelTime*(.21+.47*hash(vec2(j,floor(L.z*1.62))));
  c=mix(c,vec3(.145,.135,.119),chip);black+=chip*.43;
 }
 #endif
 #ifdef TOWER
 if(id<10. && L.z>14.7 && abs(s)<30.1){
  vec2 axial=f<.5?vec2(0.,1.):f<1.5?vec2(1.,0.):f<2.5?vec2(0.,-1.):vec2(-1.,0.);
  float faceView=max(.07,dot(axial,v.xy));
  float local=s+(31.8262-dot(t.xy,axial))*dot(v.xy,vec2(axial.y,-axial.x))/faceView;
  float sigma=max(.045,fwidth(local)*.93);
  float q=local/1.016+.27;
  float x0=q-sigma*.5,x1=q+sigma*.5;
  float coverage=((floor(x1)-floor(x0))*.54+min(.54,fract(x1))-min(.54,fract(x0)))/sigma;
  coverage=mix(coverage,.54,smoothstep(.35,.92,sigma));
  float lightness=mix(.385,.816,coverage);
  float damp=smoothstep(.22,.40,sigma);
  vec3 wall=vec3(lightness)*vec3(1.,1.017,1.028);
  wall*=1.-.205*mechanical;
  wall+=vec3(.004,.005,.005)*(hash(vec2(j,f))-.5);
  wall+=.017*wire(L.z,3.66,.18)*(1.-mechanical);
  wall+=.013*wire(local,3.048,.13);
  c=mix(c,wall,damp);
  n=normalize(mix(n,vec3(axial,0.),damp));
  normalBlend=damp;
 }
 #endif
 #ifdef TOWER
 if(casting>.5&&W.z>155.&&id<10.){
   float diffuse=wtc>1.5&&f>.51&&f<1.51?smoothstep(1.82,4.6,cf)*(1.-smoothstep(7.1,9.7,cf)):0.;
   float solar=castVolume(W);
   occ*=.085+.915*mix(solar,.72+.28*solar,diffuse);
  }
 #endif
 float nd=max(0.,dot(n,Sun));
 #ifdef TOWER
  if(wtc>1.5&&id<10.&&f>.51&&f<1.51){
   // Low east sun catches the narrow returns beside each window.
   float last=smoothstep(2760.,3300.,ai)*(1.-smoothstep(5.56,8.9,cf));
   float glint=last*smoothstep(199.,283.,W.z);
   if(id<1.5)c=mix(c,vec3(.357,.333,.319),glint*.64);
   if(id==9.)c=mix(c,vec3(.541,.492,.461),glint*.74);
   if(id>=1.5&&id<3.)c+=glint*vec3(.067,.04,.026);
   c*=vec3(1.)+vec3(.051,.022,.003)*glint;
  }
  if(wtc>1.5&&f>1.51&&f<2.5){
   float w=smoothstep(271.,307.,W.z)*smoothstep(2200.,3180.,ai);
   c*=mix(vec3(1.),vec3(.54,.63,.74),w*.69);
  }
 #endif
 float shade=.5630+.131*max(0.,n.z)+.126*clamp(W.z/245.,0.,1.)+.036*max(0.,dot(n,vec3(-.4,.89,0.)));
 #ifdef SITE_GROUND
 // Crevice darkening from adjacent support surfaces and low-angle
 // light passing through the broken frames. Reuse the four-state atlas.
 if(southTime>8.&&W.x> -110.&&W.x<238.&&W.y> -251.&&W.y<220.&&W.z<112.){
  vec3 p=W+n*.35;
  vec3 sun=Sun/max(.14,length(Sun.xy));
  float low=1.-smoothstep(56.,99.,W.z);
  if(W.y< -172.)low*=.19;
  if(id==21.)low*=.55;
  float seen=0.;
  float stride=.79;
  for(int j=0;j<8;j++){
   vec2 point=p.xy+sun.xy*stride;
   float gap=siteZ(point)-p.z-stride*sun.z;
   seen=max(seen,smoothstep(.34+.023*stride,1.19+.12*stride,gap)*(1.-.008*stride));
   stride*=1.667;
  }
  float rim=0.;
  for(int j=0;j<4;j++){
   vec2 uv=j==0?vec2(1.,0.):(j==1?vec2(0.,1.):(j==2?vec2(-1.,0.):vec2(0.,-1.)));
   rim+=smoothstep(.25,3.26,siteZ(p.xy+uv*1.26)-p.z)*.155;
   rim+=smoothstep(1.36,7.18,siteZ(p.xy+uv*4.5)-p.z)*.121;
  }
  float under=clamp(.65*rim+.13*seen,.0,.675);
  float local=low*smoothstep(8.,14.,southTime);
  shade*=1.-under*local;
  occ*=1.-.81*seen*local;
  if(id==29.)c*=.882+.075*n.z;
  #ifdef CUSTOMS_GARAGE
   // The height atlas only sees roofs. Add sky entering the open shaft,
   // with a weaker bounce inside the sheltered parking decks.
   if(customsOpen>.5 && id>=29. && W.z<32.12 &&
      W.x> -43.1 && W.x<10.1 && W.y>43. && W.y<100.){
    float voidLight=1.-smoothstep(.48,1.34,length((W.xy-vec2(-16.5,66.5))/vec2(23.,19.)));
    float skylight=mix(.22,.7,voidLight);
    float bounce=.14+.06*n.z+.09*max(0.,n.y);
    if(id==33.)bounce+=.218;
    shade=max(shade,bounce+skylight*.71);
    c*=mix(vec3(.81,.96,1.14),vec3(1.),smoothstep(-8.,8.,W.z));
   }
  #endif
 }
 #endif
 vec3 lit=c*(shade*vec3(.846,.928,1.047)+nd*occ*vec3(.91,.79,.603));
 #ifdef TOWER
  if(wtc>1.5&&f>.51&&f<2.51&&id<10.){
   float dust=smoothstep(2.5,5.13,cf)*(1.-smoothstep(8.,10.52,cf))*smoothstep(139.,235.,W.z);
   if(f>1.51)lit=mix(lit,vec3(.264,.31,.393),dust*.37);
   else lit=mix(lit,lit*.905+vec3(.162,.152,.13),dust*.77);
  }
 #endif
 lit=mix(lit,vec3(.074,.064,.059),clamp(black,0.,.87));
 if(heat>.01){
  vec3 flame=mix(vec3(.87,.195,.028),vec3(1.34,.779,.21),min(1.,heat));
  lit+=flame*heat*1.4;
 }
 #ifdef TOWER
  if(id==15.||id==16.){
   float d=31.4-max(abs(t.x),abs(t.y));
   float reach=wtc<1.5?t.y:-t.y;
   float inlet=ai>.06?smoothstep(13.,31.,reach):0.;
   float rim=1.-smoothstep(.25,5.,d);
   float occl=max(.11,.32*rim+.53*inlet);
   float deck=step(.52,n.z);
   float beam=step(15.5,id);
   float facing=1.-smoothstep(.36,.78,abs(n.z));
   vec2 uv=t.xy/2.032;
   float joints=max(wire(uv.x,1.,.0038),wire(uv.y,1.,.0038));
   float lines=wire(wtc<1.5?t.x:t.y,.157,.175);
   float hue=.25*hash(floor(t.xy*vec2(1.5,1.8)))+.39*hash(floor(t.xy*36.))-.32;
   vec3 ambient=vec3(.435,.488,.564)+.11*max(0.,n.z);
   float bounce=clamp(occl*.64+.135*dot(n,normalize(vec3(.61,-.62,-.4))),.0,.83);
   ambient+=vec3(.48,.44,.35)*(bounce+.146*hue);
   vec3 rgb=c*ambient;
   rgb*=1.-.16*joints*deck-.096*lines*step(n.z,-.7);
   rgb*=1.-.22*facing;
   rgb+=vec3(.079,.067,.046)*step(.5,beam)*max(.0,n.z);
   rgb+=vec3(.071,.074,.077)*pow(1.-abs(dot(n,v)),3.);
   lit=mix(rgb,lit,.16*rim+.43*smoothstep(.5,3.8,cf));
  }
  if(lantern>.001&&(id==14.||id==15.||id==16.||id==18.)){
   float storey=id==18.?floorNo:floor(M.w+.5)-(id==16.||n.z<-.35?1.:0.);
   float ix=storey-(wtc<1.5?92.:78.);
   if(ix>=0.&&ix<(wtc<1.5?8.:6.)){
    vec2 uv=clamp(.5+t.xy*vec2(.015710207,-.015710207),.004,.996);
    vec4 lv=texture2D(lights,vec2(uv.x,(uv.y+ix)*.125));
    float c0=weights[int(ix)];
    float temp=mix(lv.r,lv.g,c0),soft=mix(lv.b,lv.a,c0);
    float own=smoothstep(.38,.95,temp),glow=smoothstep(.13,.83,soft);
    float flick=.94+.046*sin(ts*7.42+t.x*.92+t.y)+.045*cos(ts*12.31+t.y*.55+t.x*.23);
    float heat=lantern*flick*(.108*own+.412*glow);
    vec3 warm=mix(vec3(.81,.178,.037),vec3(1.,.54,.143),glow);
    vec3 ash=vec3(.62,.665,.711)+.117*smoothstep(17.,29.,max(abs(t.x),abs(t.y)));
    float facing=(id==14.||id==15.)&&n.z>.6?.74:1.;
    lit*=mix(vec3(1.),ash,lantern);
    // Keep the floor study and nearby interior fully lit. In an
    // exterior view, deep oblique sight lines attenuate the reflected
    // orange glow. This never changes the charted field on the slab.
    float outside=smoothstep(43.,86.,length(cameraPosition.xy-site))*(1.-step(.5,cutPlane.w))*(1.-step(1.,options.z));
    float intoRoom=31.8262-max(abs(t.x),abs(t.y));
    float passLight=1.-outside*(.22+.52*smoothstep(.8,12.,intoRoom));
    lit+=passLight*(warm*heat*(.5+facing*.48)+vec3(.302,.103,.014)*lantern*own);
   }
  }
  if(chartGlow>.0){
   vec2 uv=.5+t.xy*vec2(.0157102,-.0157102);
   float field=mix(texture2D(chart0,uv).r,texture2D(chart1,uv).r,chartK);
   float warm=smoothstep(.31,.902,field)*(.93+.053*sin(ts*6.45+W.x*.38+W.y*.39));
   lit*=vec3(.57,.61,.656);
   lit+=vec3(.838,.32,.07)*warm*(.84-.24*n.z);
  }
 #endif
 if(amDay<1.||amDawn>.001){
  vec3 dusk=c*vec3(.159,.218,.313)*(.75+.16*n.z+.15*n.y);
  #ifdef ENVIRONMENT
  if(id==23.||id==24.||id==28.){
   float fac=min(max(abs(W.x),abs(W.y)),max(abs(W.x-66.77),abs(W.y+103.88)));
   float pools=exp(-.057*abs(fac-35.))*(.21+.49*pow(.5+.5*cos(.45*(W.x+W.y)),3.));
   float broad=exp(-.065*abs(W.y-120.))+exp(-.07*abs(W.y+152.));
   dusk+=vec3(.32,.218,.092)*(pools+broad*.34);
  }
  if(id==25.)dusk+=vec3(.007,.024,.046);
  #endif
  #ifdef TOWER
  if(id==19.)dusk+=c*vec3(.76,.63,.41);
  if(id<10.&&W.z<15.)dusk+=vec3(.135,.093,.03);
  if(id<10.)dusk+=vec3(.034,.044,.064)*(.61+.39*dot(n.xy,vec2(.97,-.23)));
  if(id==9.)dusk+=vec3(.086,.108,.144);
  #endif
  dusk+=lamps*mix(vec3(.576,.754,.87),vec3(1.,.738,.383),unitWarm);
  lit=mix(dusk,lit,amDay);
  lit+=vec3(.52,.174,.028)*amDawn*nd*occ*c;
 }
 lit+=light*vec3(.05,.77,.85);
 float distance=length(cameraPosition-W);
 // A long lens over the harbour resolves nearer rooflines. Opaque
 // foreground blocks must not turn sky blue while still masking the dust.
 float harbour=smoothstep(2860.,4820.,-cameraPosition.y)*(1.-smoothstep(1340.,2890.,abs(cameraPosition.x)));
 // Atmospheric distance relative to the site for the long northern lens.
 float longNorth=smoothstep(3900.,6100.,cameraPosition.y);
 float realRange=distance;
 distance=mix(distance,clamp(1020.+distance-length(cameraPosition),370.,3230.),longNorth);
 distance=mix(distance,clamp(680.+distance-length(cameraPosition),310.,3650.),harbour);
 float haze=1.-exp(-.000185*max(0.,distance-195.));
 haze=min(.265,haze);
 if(id==25.)haze=mix(.22,1.,smoothstep(850.,3800.,distance));
 if(id==21.||id==22.||id==23.)haze=mix(haze,.94,smoothstep(2400.,5800.,distance));
 if(id==25.)lit=mix(lit,Air,.25);
 if(id==21.||id==22.){
  lit*=vec3(.90,.931,.967)*(.77+.23*smoothstep(-6.,80.,W.z));
  lit=mix(lit,Air,(1.-skyline7)*smoothstep(960.,4920.,distance)*(.68+.21*(1.-smoothstep(0.,55.,W.z))));
 }
 if(id==23.||id==24.)lit=mix(lit,vec3(.333,.383,.414),.53*smoothstep(670.,2200.,distance));

 if(skyline7>.5 && (id==21.||id==22.)){
  haze=clamp(.084+.000127*(distance-4200.),.033,.67);
  lit*=vec3(.86,.767,.698);
 }
 if(harbour>.0){
  float farCity=smoothstep(-105.,705.,realRange-length(cameraPosition));
  float m=mix(.14,.66,farCity)*harbour;
  vec3 river=vec3(.563,.656,.683);
  lit=mix(lit,river,m);haze*=1.-harbour*.61;
  if(id==36.){
   float k=smoothstep(1450.,8500.,W.y);
   float depth=dot(C,vec3(.252,.573,.175))-.42;
   float v=clamp(.296+.204*k+.325*depth+.057*dot(n,Sun),.254,.74);
   v*=.963+.023*cos(1.58*W.z)+.022*hash(floor(vec2(W.x+W.y,W.z)*.41));
   lit=mix(v*vec3(.912,1.007,1.042),C,.156);
   haze=.033+.18*k;
  }
  if(id==25.){lit=mix(lit,vec3(.64,.669,.653),harbour);haze=.06;}
  if(id<10.||id==21.||id==22.){
   vec3 smokeShade=mix(vec3(.127,.213,.252),vec3(.342,.391,.405),farCity);
   float mid=dot(lit,vec3(.29,.59,.12));
   float shade=clamp(.46+.76*(mid-.45),.12,.93);
   float warm=smoothstep(66.,199.,W.x)*smoothstep(230.,510.,W.z);
   lit=mix(lit,smokeShade+(shade-.39)*vec3(.45,.39,.35)+warm*.074,harbour*.69);
   haze*=1.-.71*harbour;
  }
 }
 // A low sightline into the morning light exposes the sky and
 // sunlit rims. Keep relief in the shaded masonry and metal below.
 vec3 look=normalize(W-cameraPosition);
 float intoSun=smoothstep(.24,.59,dot(look,Sun));
 float lowSky=1.-smoothstep(.17,.49,abs(look.z));
 float longShade=amDay*lowSky*smoothstep(886.,2360.,realRange)*intoSun;
 if(longShade>.0 && (id<10.||id==21.||id==22.||id==23.||id==24.||id==36.)){
  float rangeLayer=smoothstep(-55.,740.,realRange-length(cameraPosition));
  float faceLight=clamp(dot(n,Sun),0.,1.);
  float mid=dot(lit,vec3(.28,.58,.14));
  float skyGlow=.11*smoothstep(218.,389.,W.z);
  vec3 tint=vec3(.056,.106,.16)+vec3(.49,.51,.59)*mid*(.57+.57*faceLight)+skyGlow;
  tint+=min(1.,rangeLayer)*vec3(.064,.093,.10);
  lit=mix(lit,tint,longShade*.89);
  haze*=1.-longShade*(.89-.27*rangeLayer);
 }
 #ifdef ENVIRONMENT
 if(id==25.){
  // Chop and broader swells in world metres. Integrate wave contrast
  // over the footprint of each pixel so the horizon doesn't crawl.
  vec2 uv=vec2(dot(W.xy,vec2(.928,.372)),dot(W.xy,vec2(-.372,.928)));
  float t=mod(ts,1256.637061);
  float stripe=.37*sin(.054*uv.y+.204*uv.x+sin(uv.y*.128-t*.055)-.205*t)
             +.21*cos(.433*uv.x+.04*uv.y+.31*t)
             +.19*sin(.701*uv.x-.131*uv.y-.525*t);
  float envelope=cos(.013*uv.y+.016*uv.x-.06*t)+.48*sin(.025*uv.x-.004*uv.y-.105*t);
  float lengthM=length(fwidth(W.xy));
  stripe*=1.-smoothstep(8.,58.,lengthM);
  float wave=.043*stripe+.014*envelope;
  float refl=pow(max(0.,dot(normalize(look.xy),normalize(Sun.xy+vec2(.001)))),12.);
  float skyBand=1.-smoothstep(.02,.16,abs(look.z));
  vec3 shadowWater=vec3(.182,.253,.316)+vec3(.114,.116,.138)*refl;
  shadowWater+=vec3(.108,.175,.208)*skyBand;
  shadowWater+=wave*(1.+.6*refl);
  float marine=smoothstep(103.,502.,-W.x-.31*W.y);
  float bay=amDay*marine;
  lit=mix(lit,shadowWater,bay);
  haze=mix(haze,.053+.098*smoothstep(620.,3280.,realRange),bay);
 }
 #endif

 lit=mix(lit,Air,haze);
 #ifdef UNLIT
  lit=C;
 #endif
 gl_FragColor=vec4(lit,1.);
}`;
function shader(ctx,def='',extra={}){
 let uniforms={...ctx.shared};
 for(let [key,value] of Object.entries(extra))uniforms[key]={value};
 return new T.ShaderMaterial({defines:def?{[def]:1}:{},vertexShader:VS,fragmentShader:FS,uniforms,side:T.DoubleSide,toneMapped:false})
}
Object.assign(U,{Batch,X,Y,up,add,scale,cross,unit,shader,damageMask,levelTexture,outlines})
})(SiteStudy);
