/* World and camera. The same command produces the same state on pause and reverse. */
((U)=>{
'use strict';
const {T,S,N,B,V,Q,H,A1,A2,C1,C2,START,END,clock,P,Z,mn,mx,abs,cos,sin,exp,rad,tau,mod,clamp,mix,smooth,pulse,color,random,gen,getTick,curve,hermite,hm,signed,faceNames,outward,left,plots,wall,bayPosition,floorAt,paramFlight,approach,pose,place,move,bands,front,baseQuality}=U;
U.cameras=Object.assign({},SOUTH.cameras,Object.fromEntries([...SOUTH.cameras,...(window.RIGS||[])].map(c=>[c.id,c])));
const opts={recordingTone:false,roomAir:true,gestures:true,fallFigures:true,throughDust:false,charcoal:true,schematicParts:true,contactMarks:true,rollingDust:true,vehicles:true,streetPeople:true,windowPeople:true,streetContext:true,thermal:true,irBoost:false,irProject:true,irGrid:false,irClear:true,rayAngle:0,people:false,personIndex:0,keepFigures:true,showCourse:true,peopleOnly:false,wpAssumption:false,showPeopleCount:false,pathIndex:0,lightId:0,soot:true,sootWash:true,wallView:0,wallWindow:0,sootBlend:true,sootIndex:0,sootClear:true,strip:0,seven:true,siteSmoke:true,sevenDamage:true,sevenFires:true,sevenDust:true,towers:true,sway:true,swayBoost:false,ground:true,city:true,planes:true,helicopters:true,clouds:true,smoke:true,smokeFill:true,fires:true,floorHeat:true,deckMotion:true,deckBlend:true,deckContact:true,deckCut:0,deckSide:-1,deckAt:0,deckDatum:true,coreGaps:true,exposeHeat:false,illustrateHeat:true,floorBlend:true,altNorth:false,altSouth:false,ribPoints:false,wakeFocus:false,peel:true,standing:true,crossMarks:true,thinBank:false,puffs:true,puffDensity:1,windows:true,faint:false,flash:true,trails:true,debris:true,illustrated:true,colorParts:false,tip:false,glintView:0,reports:true,uncertain:false,core:true,slabs:true,framing:false,line:false,section:false,cutaway:false,isolate:false,slice:false,inspect:2,level:75,quality:'regular',graphics:true,tracks:false,measured:true};
const choices={
 irVent:[83.48,-72.05,286,8,6,32,32],
 irNorth:[31.83,-4,303,86,-5,181,22],
 irBand:[31.83,-18,278.73,90,0,23,25],
 irSouth:[80,-72.05,303,29,-10,75,24],
 irLow:[31.8,-9.86,247.74,90,0,67,17],
 irContext:[31,-5,298,58,-12,209,24],
 irRay:[63,-42,278,51,-7,153,29],
 irEnd:[94,-72,307,-30,47,26,27],
 irAngle:[31.83,-9.86,289,44.63,-38.55,153,18.84],
 seven:[30,170,99,-9,20,237,25],
 sevenRoof:[38,173,181,-14,22,75,16],
 sevenFront:[31,188,46,1,3,81,59],
 sevenEast:[75,165,46,103,0,38,110],
 sevenWest:[-11.5,163,41,-107,0,46,124],
 sevenHigh:[-6,148,106,-122,2,51,101],
 sevenSW:[17,148,103,-159,21,227,49],
 sevenStreet:[31,188,143,-28,-13,126,10],
 dayPlume:[187,-104,147,24,28,896,30],
 lateSky:[265,-135,221,12,17,1034,30],
 skyline:[36,-50,242,35,3,628,20],
 elevation:[34,-56,219,-7,1,590,18],
 east:[34,-56,230,91,1,590,19],
 south:[46,-59,212,156,-4.5,558,24],
 skylineWest:[32,-47,246,-93,2,595,17],
 river:[15,-24,164,-118,4,816,21],
 aerial:[28,-50,158,47,52,636,30],
 street:[33,-54,242,51.0847,-40.5478,375.7467,54],
 nOpening:[.1,31.,357.3,0,2.,30.9,18],
 nSection:[-4,20.1,356.76,-9,3.2,24.7,22],
 sSection:[75.67,-117.4,301.19,173.3,3.1,19.9,24],
 sOpening:[73.05,-135.3,301.9,180,1.75,29.5,19],
 nInterior:[-1.8,21,355.2,89,.7,10.22,72],
 sInterior:[87.221,-118.294,303.291,125,2,10.59,67],
 nHit:[0,0,358,-21,2,188,22],
 sHit:[66.77,-103.88,301,144,-3,190,22],
 sEast:[67,-103,297,71,-4,192,18],
 sFall:[67,-104,302,36,-3.5,276,17],
 trail:[68,-108,172,48,-4,405,13.8],
 nFall:[0,0,315,-19,-4,314,19],
 nFork:[-6,105,244,-12.1,-.2,157,15],
 spire:[-6,6,221,-16.2,-5.65,187,15],
 mouth:[53,-72,296,12,0,62,13],
 band:[95,-77,295,44,-4,80,15],
 plume:[30,-180,260,72,8,1058,22],
 nSmoke:[4,0,354,27,-4,212,11.8],
 nDust:[23,-24,327,27,-4.2,454,10.8],
 nScars:[1,27,356,0,-1,62,17],
 sSmoke:[72,-104,316,34,-6,183,18],
 sScars:[94,-104,300,90,-2,61,17],
 roof:[35,-50,127,-6,80,565,26],
 plan:[54,-44,0,180,89.99,1000,10],
 floor:[66.77,-103.88,278.7,37,48,110,24]
};
const vertex=`varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`;
const sky=`varying vec2 st; uniform vec3 Air;uniform vec3 Sun;uniform mat4 ip;uniform float interior,skyline7,ts;uniform vec3 morningLight;
 void main(){
 vec4 q=ip*vec4(st*2.-1.,.7,1.);
 vec3 dir=normalize(q.xyz);
 float z=clamp(dir.z*.92+.032,0.,1.);
 vec3 low=Air+vec3(.014,.009,-.02);
 vec3 col=mix(low,vec3(.155,.288,.564),pow(z,.53));
 float glow=pow(max(0.,dot(dir,Sun)),8.);
 col+=vec3(.165,.152,.104)*glow;
 float afternoon=smoothstep(23100.,31145.,ts);
 float softness=exp(-max(0.,dir.z)*4.38);
 col+=afternoon*(.062+.196*softness)*vec3(.778,.434,.162);
 // Hazy horizon and exposure of the existing skyline camera only.
 col=mix(col,vec3(.997,.939,.909),skyline7*(.71+.16*softness));
 if(morningLight.x<.9999||morningLight.y>.001){
   float d=morningLight.x,r=morningLight.y;
   float east=pow(clamp(dot(normalize(dir.xy+vec2(.00001)),normalize(Sun.xy)),0.,1.),5.);
   vec3 night=mix(Air*vec3(1.23,1.,.97),vec3(.021,.045,.10),pow(z,.44));
   night+=vec3(.085,.047,.021)*pow(1.-z,7.);
   col=mix(night,col,d);
   col+=r*vec3(.64,.271,.039)*(.16+.84*east)*exp(-max(0.,dir.z)*5.1);
   col+=r*vec3(.93,.68,.33)*pow(max(0.,dot(dir,Sun)),160.)*smoothstep(.18,.51,d);
  }
  if(morningLight.x<.9999||morningLight.y>.001)col=mix(Air,col,smoothstep(-.026,.077,dir.z));
  float dither=fract(52.982*fract(st.x*475.231+st.y*1711.517));
 if(interior>.5)col=mix(vec3(.042,.095,.134),vec3(.128,.234,.273),clamp(1.-length((st-.5)*vec2(1.33,1.64)),0.,1.));
 gl_FragColor=vec4(col+(dither-.5)/255.,1.);
 }`;
function makeSky(ctx){
 let uni={...ctx.shared,interior:{value:0},ip:{value:new T.Matrix4()}};
 let mat=new T.ShaderMaterial({uniforms:uni,depthWrite:false,depthTest:false,vertexShader:vertex,fragmentShader:sky});
 let q=new T.Mesh(new T.PlaneGeometry(2,2),mat);q.renderOrder=-500;q.frustumCulled=false;ctx.scene.add(q);
 return ()=>{uni.interior.value=ctx.options.floorDisplay?.mode==='stack'?1:0;uni.ip.value.extractRotation(ctx.camera.matrixWorld).multiply(ctx.camera.projectionMatrixInverse)}
}
function viewSetup(camera,width,height){
 let walk=false;
 let lock=null,v=choices.skyline.slice(),cached=null,followKey=null;
 const set=(what,rig=null)=>{lock=rig;cached=null;followKey=!rig&&typeof what==='string'&&Object.hasOwn(U.southStudy.byName,what)?what:null;v=(typeof what==='string'?choices[what]:what).slice()};
 function resize(w,h){width=w;height=h}
 let crop=null;
 function fitBox(box){crop=box}
 function effectiveSpan(){return v[5]*mx(1,1.02*height/width)}
 function lockParams(time){
  let frame=lock.frameAtZero+(time-(lock.base??C2))*(lock.rate??(30000/1001));
  let fit=lock.visits?.find(q=>frame>=q.interval[0]-.5&&frame<q.interval[1]+.5)||lock;
  let {params,origin,flow,interval,id}=fit;
  if(fit.origins)origin=getTick(fit.origins,frame-interval[0]);
  let [a,e,r,sx,sy,u,k,d]=fit.poses?getTick(fit.poses,frame-interval[0]):params;
  if(flow&&frame>=interval[0]&&frame<=interval[1]){
   let q=getTick(flow,frame-interval[0]);u+=q[1];k+=q[2]
  }
  let ar=lock.width|| (id==='L462'?640:720),hh=lock.height||480;
  let dar=lock.dar||4/3;
  let xmin=mx(0,(width-height*dar)/2),ymin=mx(0,(height-width/dar)/2);
  cached=[a,e,r,sx,sy,u,k,d,origin];
  let rw=width-xmin*2,rh=height-ymin*2;
  if(crop){
   let sc=mn(1,width/crop.w,height/crop.h);
   rw=sc*crop.w;rh=sc*crop.h;xmin=(width-rw)/2;
   ymin=clamp(crop.cy-rh*.5,0,height-rh)
  }
  let px=rw/ar,py=rh/hh;
  return {a,e,r,d,origin,u:u*px+xmin,k:k*py+ymin,sx:sx*px,sy:sy*py,xmin,ymin,rw,rh}
 }
 function update(time){
  if(followKey)v=U.southStudy.lens(followKey,time-C2);
  let [x,y,z,a,e,span,fov]=v,roll=0;
  let h=walk?span:effectiveSpan(),d=h/(2*Math.tan(.5*fov*rad)),near=clamp(.008*d,.13,3.4),far=mx(15000,4*d);
  let cal=lock?lockParams(time):null;
  if(cal){({a,e,r:roll,d}=cal);[x,y,z]=cal.origin;near=mx(lock.fitid==='Myers-East'?110:lock.id==='U004'?65:1,d-515);far=mx(10000,d+(lock.id==='R5192'?10400:6000))}
  if(!walk&&!cal&&y>130&&span<96&&h>span){
   // Keep close cameras in the street corridor also in a portrait viewport.
   d=span/(2*Math.tan(.5*fov*rad));fov=mn(143,2*Math.atan(.5*h/d)/rad);
   near=clamp(.008*d,.13,3.4)
  }
  if(!walk&&!cal&&e<0&&z>2.25&&z+d*sin(e*rad)<2.21){
   // Keep the street sightline in portrait layouts. Widen the lens before
   // moving the camera underground. Matched film poses remain untouched.
   d=mn(d,(z-2.25)/-sin(e*rad));
   fov=mn(104.,2*Math.atan(.5*h/d)/rad);near=clamp(.008*d,.13,3.4)
  }
  if(walk)near=.047;
  a*=rad;e*=rad;
  camera.position.set(x+d*sin(a)*cos(e),y+d*cos(a)*cos(e),z+d*sin(e));
  // A distant matched camera normally crops nearer streets. When
 // its eye is offshore, keep the river in the depth buffer too.
 // Otherwise the ground cloud hangs below the horizon in empty space.
 if(cal){
  const coast=-camera.position.x-.36*camera.position.y;
  near=mix(near,mn(near,mx(12,d*.015)),smooth(506,716,coast))
 }
 camera.up.set(0,0,1);camera.lookAt(x,y,z);if(cal)camera.rotateZ(roll*rad);
  camera.near=mn(near,d-.15);camera.far=far;camera.aspect=width/height;camera.fov=fov;
  camera.updateProjectionMatrix();
  if(cal){
   let {u,k,sx,sy}=cal;
   camera.projectionMatrix.makePerspective(-near*u/(sx*d),near*(width-u)/(sx*d),near*k/(sy*d),-near*(height-k)/(sy*d),near,far);
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  camera.updateMatrixWorld(true)
 }
 function seedManual(){
  followKey=null;
  if(!lock)return;
  let [a,e,r,sx,sy,u,k,d]=cached||lock.params,o=cached?.[8]||lock.origin;
  let ww=lock.width||(lock.id==='L462'?640:720),hh=lock.height||480;
  let h=hh/sy,fov=2*Math.atan(h/(2*d))/rad;
  let q=new V((ww/2-u)/sx,(k-hh/2)/sy,0).applyQuaternion(camera.quaternion).add(new V(...o));
  v=[...q.toArray(),a,e,h,clamp(fov,3,62)];lock=null
 }
 function adjust(dx,dy,pan){
  seedManual();
  if(pan){
   let cross=new V(-dx,dy,0).applyQuaternion(camera.quaternion).multiplyScalar(effectiveSpan()/height);
   const panRange=U.player?.air?.enabled||Math.max(Math.abs(v[0]),Math.abs(v[1]))>2700?10500:2700;v[0]=clamp(v[0]+cross.x,-panRange,panRange);v[1]=clamp(v[1]+cross.y,-panRange,panRange);v[2]=clamp(v[2]+cross.z,-10,2600);
  }else{v[3]=mod(v[3]-dx*.225+180,360)-180;v[4]=clamp(v[4]+dy*.18,-86,89.99)}
 }
 function zoom(d){seedManual();v[5]=clamp(v[5]*d,4.6,3600)}
 function project(p){
  let q=new V(...p).project(camera);return [(1+q.x)*width/2,(1-q.y)*height/2,q.z]
 }
 return {get walk(){return walk},set walk(on){walk=!!on},resize,set,update,adjust,project,zoom,lockParams,fitBox,get fitted(){return lock},get view(){return v.slice()},get dims(){return [width,height]}}
}
function lighting(t){
 // September 11, UTC−4. Low-order solar ephemeris for colour and shadows only.
 const lat=40.712*rad,decl=4.47*rad,ha=((t/3600-13)*15+1.77)*rad;
 const east=-cos(decl)*sin(ha),north=cos(lat)*sin(decl)-sin(lat)*cos(decl)*cos(ha),z=sin(lat)*sin(decl)+cos(lat)*cos(decl)*cos(ha);
 return new V(east*cos(29*rad)-north*sin(29*rad),east*sin(29*rad)+north*cos(29*rad),z).normalize()
}
// In sections several transparent fire volumes can meet one edge. Resolve
// from a single, slightly denser grid rather than blending MSAA samples at
// different depths. This also keeps reverse scrubbing deterministic.
function sectionRenderer(ctx){
 const {renderer:R,camera,scene}=ctx;
 let target=null,quad=null,canvas=R.domElement;
 let source=new T.Scene(),spread=new T.Vector2();
 function render(quality){
  const scale=mn(quality==='high'?1.75:quality==='draft'?1:1.375,Math.sqrt((quality==='high'?5300000:2800000)/(canvas.width*canvas.height)));
  const w=mx(1,Math.round(scale*canvas.width)),h=mx(1,Math.round(scale*canvas.height));
  if(!target){
   target=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false,generateMipmaps:false});
   target.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
   let material=new T.ShaderMaterial({uniforms:{rgb:{value:target.texture},spread:{value:spread}},
    vertexShader:vertex,fragmentShader:`uniform sampler2D rgb;uniform vec2 spread;varying vec2 st;
    void main(){
     vec3 a=texture2D(rgb,st).rgb;
     vec2 v=vec2(spread.x,-spread.y);
     vec3 b=.25*(texture2D(rgb,st-spread).rgb+texture2D(rgb,st+spread).rgb+
       texture2D(rgb,st+v).rgb+texture2D(rgb,st-v).rgb);
     gl_FragColor=vec4(mix(a,b,.79),1.);
    }`,depthTest:false,depthWrite:false,toneMapped:false});
   quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;source.add(quad)
  }
  target.setSize(w,h);
  spread.set(.303/canvas.width,.303/canvas.height);
  R.setRenderTarget(target);R.setClearColor(0x000000,1);R.render(scene,camera);
  R.setRenderTarget(null);R.render(source,camera);return target.depthTexture
 }
 return render
}
function makeScene(canvas,options={}){
 let o=Object.assign({},opts,options);
 let renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'default',preserveDrawingBuffer:false,stencil:false});
 renderer.autoClear=true;
 let scene=new T.Scene(),camera=new T.PerspectiveCamera(28,16/9,.5,9500),w=1,h=1,ratio=1;
 const shared={morningLight:{value:new V(1,0,1)},chart0:{value:null},chart1:{value:null},chartK:{value:0},chartGlow:{value:0},chartOrigin:{value:new T.Vector2()},Sun:{value:new V()},Air:{value:new V(.743,.823,.863)},ts:{value:0},northTime:{value:0},southTime:{value:0},matterGrid:{value:null},matterScale:{value:new V()},matterLow:{value:new V()},matterDims:{value:new V()},skyline7:{value:0},casting:{value:0}};
 const ctx={renderer,camera,scene,shared,options:o};
 let view=viewSetup(camera,w,h);ctx.view=view;
 const prepSky=makeSky(ctx),renderSection=sectionRenderer(ctx);
 const updateMarks=U.makeSoot?.(ctx);
 const modules=[U.district(ctx),U.makeTower(ctx,1),U.makeTower(ctx,2),U.makePlane(ctx,1),U.makePlane(ctx,2)];
 if(U.makeSeven)modules.push(U.makeSeven(ctx));
 if(U.makeInfra)modules.push(U.makeInfra(ctx));
 if(U.heatLayers)modules.push(U.heatLayers(ctx));
 if(U.makeFragments)modules.push(U.makeFragments(ctx));
 if(U.makeSouthSteel)modules.push(U.makeSouthSteel(ctx));
 if(U.steelRoutes&&U.southSpan?.frameBatch)modules.push(U.steelRoutes.make(ctx));
 if(U.westFork)modules.push(U.westFork.make(ctx));
 if(U.southTrace)modules.push(U.southTrace.make(ctx));
 if(U.makePeople)modules.push(U.makePeople(ctx));
 ctx.landActors=U.landingStudy.make(ctx);modules.push(ctx.landActors.update);
 ctx.sills=U.windowExterior.make(ctx);modules.push(ctx.sills.update);
 ctx.stairActors=U.stairWalk.make(ctx);modules.push(ctx.stairActors.update);
 ctx.roomActors=U.walkSpace.occupants(ctx);modules.push(ctx.roomActors.update);
 if(U.makeStreetFlow){ctx.street=U.makeStreetFlow(ctx);modules.push(ctx.street.update)}
 if(U.makeTraffic){ctx.traffic=U.makeTraffic(ctx);modules.push(ctx.traffic.update)}
 if(U.makeAirTraffic){ctx.airTraffic=U.makeAirTraffic(ctx);modules.push(ctx.airTraffic.update)}
 ctx.floorSmoke=U.roomSmoke(ctx);
 ctx.ventFlow=U.ventFlow.make(ctx);
 let volume=null;
 let m={};
 function resize(width,height,force=false){
  let r=mn(window.devicePixelRatio||1.0,baseQuality[o.quality][0]);if(o.renderScale)r=o.renderScale;
  else if(ctx.pixelCap&&width>0&&height>0)r=mn(r,Math.sqrt(ctx.pixelCap/(width*height)));
  if(!force&&width===w&&height===h&&r===ratio)return;
  ratio=r;w=mx(1,Math.floor(width));h=mx(1,Math.floor(height));
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);view.resize(w,h);if(volume)volume.resize(canvas.width,canvas.height)
 }
 function draw(t){
  t=clamp(t,START,END);
  shared.Sun.value.copy(lighting(t));shared.ts.value=t-(A1-300);shared.northTime.value=t-C1;shared.southTime.value=t-C2;
  const trueSun=shared.Sun.value;
  const day=smooth(-.115,.24,trueSun.z),dawn=smooth(-.15,-.025,trueSun.z)*(1-smooth(.005,.30,trueSun.z));
  const rooms=smooth(5*3600,8.8*3600,t);
  shared.morningLight.value.set(day,dawn,rooms);
  shared.Air.value.set(mix(.103,.743,day)+dawn*.215,mix(.154,.823,day)+dawn*.106,mix(.225,.863,day)+dawn*.075);
  if(trueSun.z<=.014){trueSun.z=.014;trueSun.normalize()}
  shared.casting.value=0;shared.chartGlow.value=0;
  view.update(t);shared.skyline7.value=view.fitted?.id==='R2142'?1:0;
  ctx.actorRoom=ctx.inspectFloor?.(t)||null;
  if(ctx.egress){return ctx.egress.display(t)}
  if(o.floorFailure){m=o.floorFailure(ctx,t);return m}
  ctx.deckCut=U.liveCut?.(t,o)||null;
  let study=U.sootActive?.(t,o);
  let active=study&&(study.wide?o.wallView<0:o.sootClear)?{...o,smoke:false,puffs:false,trails:false,fires:false,clouds:false,illustrateHeat:false,floorHeat:false}:o;
  if(o.thermal&&U.irWindow?.(t)&&(U.rayView?.(U.player?.state.camera)||(o.irClear&&(U.irNow?.(t)||U.player?.state.camera==='irVent'))))active={...active,smoke:false,clouds:false,fires:false,puffs:false,trails:false,illustrateHeat:false};
  if(view.fitted?.infra&&active.city&&o.thermal)active={...active,city:false};
  active=U.landingStudy.optics(ctx,active);
  active=U.groundStudy.optics(ctx.siteView,active);
  if(ctx.steelStudy)active=U.steelRoutes.optics(ctx.steelStudy,active);
  prepSky();updateMarks?.(t,active);
  for(let update of modules)update(t,active);
  let reveal=U.showHeatCut?.(t,active),depth=null;
  let indoor=!reveal&&!(study&&active!==o)&&ctx.floorSmoke.select(t,active);
  if(!indoor)ctx.floorSmoke.clear();
  if(U.makeVolume&&!reveal&&!ctx.deckCut&&(active.clouds||active.smoke||active.puffs||active.fires||active.trails)&&t>=A1){
   if(!volume){volume=U.makeVolume(ctx);volume.resize(canvas.width,canvas.height)}
   m=volume.draw(t,active);depth=volume.depth
  }
  else if(ctx.deckCut||reveal||indoor){depth=renderSection(ctx.deckCut||reveal?o.quality:"draft");m={}}
  else{renderer.setRenderTarget(null);renderer.render(scene,camera);m={}}
  const nearWall=ctx.ventFlow.select(t,active)&&volume;
  const inside=indoor&&(active.floorDisplay||ctx.floorSmoke.stats.some(r=>{
   const [x,y]=U.S.centre[r.tower];
   return Math.max(Math.abs(camera.position.x-x),Math.abs(camera.position.y-y))<U.H
  }));
  if(nearWall&&inside)ctx.ventFlow.draw(depth,volume.air);
  if(indoor)ctx.floorSmoke.draw(depth);
  if(nearWall&&!inside)ctx.ventFlow.draw(depth,volume.air);
  return m
 }
 return {view,renderer,camera,scene,opt:o,resize,draw,ctx,get stats(){return m}}
}
Object.assign(U,{opts,choices,lighting,makeScene})
})(SiteStudy);
