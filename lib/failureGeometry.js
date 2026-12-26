/* Site-scale truss and slab inspection. The deck bends on the registered
   displacement grid. Webs, bridging and fittings are schematic geometry.
   Supports are coloured separately and never inferred from temperature. */
((U)=>{
'use strict';
const {T,S,H,clock,Batch,clamp,mn,mx,abs,add,scale}=U,F=U.bending;
const {n}=F;
const vert=`
 attribute vec4 mark;
 attribute vec3 albedo;
 uniform sampler2D defA,defB,validMap,supports,injury,exterior;
 uniform float part,seatPart,zoom,after,lower,top,inside,clipped,along;
 uniform vec2 slice;
 varying vec3 pt,orig,coat;
 varying vec4 info;
 varying float drop,good;
 float pull(sampler2D tex,vec2 uv){
  vec2 rg=texture2D(tex,uv).rg;
  return (dot(rg,vec2(65280.,255.))-32768.)*.001;
 }
 void main(){
  orig=position;coat=albedo;info=mark;
  float id=mark.x;
  vec3 p=position;
  if(clipped>.5){
   float face=slice.x+(along>.5?1.:-1.)*(slice.y-.006);
   p.xy=along>.5?vec2(face,p.x):vec2(p.x,face);
   orig=p;
  }
  float fixedPoint=step(2.99,id);
  vec2 samplePos=p.xy;
  vec2 uv=(vec2(.5)+clamp(.5+samplePos*vec2(1.,-1.)/63.6524,0.,1.)*128.)/129.;
  float a=pull(defA,uv),b=pull(defB,uv);
  drop=mix(a,b,mix(part,seatPart,texture2D(defB,uv).a));
  good=texture2D(validMap,uv).b;
  if(fixedPoint<.5){
   p.z+=drop*zoom;
  }
  if(id>2.5&&id<7.5){
   float code=floor(.5+255.*texture2D(supports,vec2((mark.y+.5)/256.,.5)).r);
   info.y=code;
   if(id<3.5){
    p.z=position.z<0.?position.z*lower:position.z*top;
    if(texture2D(exterior,vec2((mark.y+.5)/256.,.5)).r>.5&&after>.5){
     p.z=position.z<0.?position.z*lower*.26:position.z*.26;
    }
   }
   if(id>6.5){
    float group=floor(.5+255.*texture2D(injury,vec2((mark.y+.5)/64.,.5)).r);
    info.y=group;
    p.z=position.z<0.?position.z*lower:position.z*top;
    if(group>=4.&&after>.5)p.z=position.z<0.?-.33:.22;
   }
  }
  pt=p;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;
const frag=`
 varying vec3 pt,orig,coat;
 varying vec4 info;
 varying float drop,good;
 uniform sampler2D validMap,heatA,heatB,hotA,hotB,planFields;
 uniform float showInitial;
 uniform float hotWeight,hotK,roomShade;
 uniform vec2 slice;
 uniform float along,cutting,showBasis,maxDrop,showStatus,ink,after,inside,shine,chartMix,heatOn,backdrop;
 float line(float s,float w){
  float a=max(.0004,fwidth(s));
  return 1.-smoothstep(w-a*.4,w+a*.67,abs(fract(s+.5)-.5));
 }
 vec3 colour(float code){
  if(code<.5)return vec3(.43,.56,.62);
  if(code<1.5)return vec3(1.,.206,.145);
  if(code<2.5)return vec3(.99,.21,.35);
  if(code<3.5)return vec3(.574,.794,.383);
  if(code<4.5)return vec3(.985,.638,.165);
  return vec3(.773,.401,.693);
 }
 vec3 structural(float h){
  if(h>0.)return mix(vec3(.396,.675,.739),vec3(.22,.57,.92),clamp(h/.19,0.,1.));
  float v=clamp(-h/max(.18,maxDrop),0.,1.);
  vec3 a=mix(vec3(.4,.677,.727),vec3(.52,.814,.669),smoothstep(.01,.26,v));
  a=mix(a,vec3(1.,.796,.392),smoothstep(.205,.52,v));
  a=mix(a,vec3(.98,.34,.146),smoothstep(.464,.804,v));
  return mix(a,vec3(.855,.111,.157),smoothstep(.804,.97,v));
 }
 void main(){
  float k=info.x,code=info.y;
  float x=mix(pt.x,pt.y,along);
  float d=mix(pt.y,pt.x,along);
  if(cutting>.5&&abs(d-slice.x)>slice.y)discard;
  vec2 uv=vec2(.5)+pt.xy*vec2(1.,-1.)/63.6524;
  float sheet=0.;
  if(showInitial>.5&&after>.5&&(k<2.5||k>7.5)){
   float bits=floor(texture2D(planFields,uv).r*255.+.5);
   if(showInitial<1.5)sheet=mod(bits,2.);
   else if(showInitial<2.5)sheet=2.*floor(bits*.5);
   else sheet=bits;
  }
  if((k<2.5||k>7.5)&&after>.5){
   float v=texture2D(validMap,(uv*128.+.5)/129.).b;
   if(k>7.5){
    if(v>=.47||sheet<.5||fract((pt.x+pt.y)*.97)>.42)discard;
   }else if(v<.47)discard;
  }
  vec3 N=normalize(cross(dFdx(pt),dFdy(pt)));
  float edgeLight=.21*max(dot(N,normalize(vec3(-.51,-.24,.75))),0.);
  float rim=clamp(.795+dot(N,normalize(vec3(.78,-.22,.64)))*.192+edgeLight,.5,1.19);
  vec3 base=coat;
  vec3 heat=structural(drop);
  vec3 finalC;
  if(k<.5){
   float g=max(line(pt.x/2.032,.006),line(pt.y/2.032,.006));
   float axis=max(line(pt.x/10.16,.0023),line(pt.y/10.16,.0023));
   base=mix(vec3(.597,.654,.656),heat,ink);
   if(showInitial>.5)base=vec3(.405,.484,.527);
   if(heatOn>.5){
    float v=mix(texture2D(heatA,uv).r,texture2D(heatB,uv).r,chartMix);
    vec3 t=mix(vec3(.151,.36,.45),vec3(.978,.732,.287),smoothstep(.08,.51,v));
    t=mix(t,vec3(.89,.174,.07),smoothstep(.52,.91,v));
    base=mix(base,t,.91);
   }
   base*=1.-.102*g-.07*axis;
   float contours=line(drop/.2,.027)*smoothstep(.045,.14,abs(drop));
   base=mix(base,base*.55,contours*ink*(1.-.94*heatOn)*.49);
   if(N.z<-.4)base*=.78+.085*line((pt.x+.05*pt.y)/.17,.139);
   else if(abs(N.z)<.25)base*=.76;
   finalC=base*rim;
   if(inside>.5)finalC+=.061;
  }else if(k<2.5){
   float metal=k>.5&&k<1.5?.64:.34;
   base=mix(base,heat,(showInitial>.5?0.:ink)*metal*clamp(.25+1.77*abs(drop),.14,.83));
   if(orig.z>-.27)base*=.858;
   finalC=base*(.82*rim+edgeLight*.87)+vec3(.063,.072,.072);
   if(k>1.5)finalC*=.84;
  }else if(k<3.5){
   base*=.81+.084*max(line(pt.y/.23,.256),line(pt.x/.23,.256));
   float tint=code>.2&&showStatus>.5?(abs(pt.z)<.87?.72:.21):0.;
   finalC=mix(base,colour(code),tint)*rim;
   if(abs(pt.z)<.011)finalC+=.33;
  }else if(k<4.5){
   if(showStatus<.5||code<.5)discard;
   finalC=colour(code)*(.9+.18*rim)+.027;
  }else if(k<5.5){
   if(showBasis<.5)discard;
   if(fract((x+132.)*1.16)>.65)discard;
   finalC=vec3(.87,.984,.998);
  }else if(k<6.5){
   if((code>0.5&&code<2.5||code>4.5)&&after>.5)discard;
   finalC=mix(vec3(.49,.563,.584),colour(code),code>.5?showStatus*.89:0.)*rim;
  }else{
   float mark=after*showStatus;
   if(code>.5)base=mix(base,(code>=3.5?vec3(.824,.302,.35):code>=2.5?vec3(.913,.496,.27):code>=1.5?vec3(.875,.71,.35):vec3(.416,.719,.642)),mark*.91);
   finalC=base*(.85*rim+.034);
  }
  if(sheet>.5){
   vec3 c=sheet<1.5?vec3(.33,.875,.91):sheet<2.5?vec3(1.,.335,.29):vec3(1.,.77,.276);
   float u=clamp(rim*.88+.14,.68,1.13);
   if(k>7.5)finalC=c*.82;
   else finalC=mix(finalC,c*u,k<.5?.86:.88);
  }
  if(roomShade>.5){
   float h=mix(texture2D(hotA,uv).r,texture2D(hotB,uv).r,hotK);
   float lit=hotWeight*smoothstep(.28,.925,h);
   vec3 ember=mix(vec3(.46,.079,.015),vec3(1.0,.5,.15),smoothstep(.64,.98,h));
   float structure=k>.5&&k<2.5?1.:0.;
   vec3 steel=mix(vec3(.126,.18,.216),vec3(.245,.298,.323),structure);
   finalC=steel*(rim+.035)+lit*ember*(.55+.14*structure);
   if(k<.5)finalC*=.805+.163*line((pt.x+.05*pt.y)/.17,.139);
  }
  if(cutting>.5){
   float fade=1.-.245*smoothstep(.6,1.,abs(d-slice.x)/slice.y);
   finalC*=fade;
  }
  float f=clamp(.4-backdrop*.4,.0,.43);
  finalC=mix(finalC,vec3(.139,.208,.246),f);
  gl_FragColor=vec4(clamp(finalC*shine,.0,1.),1.);
 }`;
function surface(){
 const g=new T.BufferGeometry(),pos=[],idx=[],tags=[];
 let layers=n*n;
 for(let h of [0,1])for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  pos.push((2*j/(n-1)-1)*H,(1-2*i/(n-1))*H,-h*.126);
  tags.push(0,0,0,0);
  if(i<n-1&&j<n-1){
   let a=i*n+j+h*layers;
   if(!h)idx.push(a,a+n,a+1,a+1,a+n,a+n+1);else idx.push(a,a+1,a+n,a+1,a+n+1,a+n)
  }
 }
 for(let i=0;i<n-1;i++)for(let [a,b] of [[i,i+1],[layers-n+i,layers-n+i+1],[i*n,(i+1)*n],[i*n+n-1,(i+1)*n+n-1]]){
  idx.push(a,b,b+layers,b+layers,a+layers,a)
 }
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('mark',new T.Float32BufferAttribute(tags,4));
 g.setAttribute('albedo',new T.Float32BufferAttribute(new Float32Array(pos.length).fill(.72),3));
 return g
}
const tag=(k,v=0)=>[k,v,0,0];
const mapIndex=k=>64*(Math.floor(k/100)-1)+k%100;
function supports(w){
 let a=new Batch(),b=new Batch();
 for(let face=1;face<=4;face++)for(let j=1;j<=59;j++){
  let k=face*100+j,p=F.xy(w===1?'A':'C',k),u=mapIndex(k);
  a.box(...p,0,.391,.391,2,0x8599a1,tag(3,u));
  let [x,y]=F.xy(w===1?'A':'C',k,H-.83);
  if(j%2===1){
   b.box(x,y,-.27,.39,.42,.137,0xa4b3af,tag(6,u));
   b.box(x,y,-.18,.29,.29,.092,0xa4b3af,tag(6,u))
  }
  b.box(...p,.46,.522,.522,.245,0xf7c767,tag(4,u));
  b.box(...p,-.61,.5,.5,.129,0xf7c767,tag(4,u))
 }
 for(let [i,[id,x,y]] of S.cores[w].entries()){
  a.box(x,y,0,.455,.459,2,0x839fa4,tag(7,i));
  for(let d of [-1,1])a.box(x+d*.235,y,0,.034,.518,2,0x9eb1b2,tag(7,i))
 }
 return {columns:a.geom(),seats:b.geom()}
}
function frame(w){
 let beams=new Batch(),cross=new Batch();
 // The long axis of the primary trusses is north/south in 1 and east/west in 2.
 const loc=(u,v,h)=>w===1?[v,u,h]:[-u,v,h];
 const dark=0x80949b,steel=0xabc3c9,edge=0xbeced0;
 const P=tag(1),Q=tag(2);
 function truss(arr,L,main){
  const h=main?.878:.714;
  let a=-.169,b=-h-.102;
  let r=main?.072:.044,dim=main?.085:.049;
  const step=main?Math.ceil(L/.956):Math.ceil(L/1.27);
  let B=main?beams:cross;
  const pt=(f,h)=>arr(f,h);
  for(let j=0;j<step;j++){
   let f=j/step,l=(j+1)/step;
   B.rod(pt(f,a),pt(l,a),dim,edge,main?P:Q,r);
   B.rod(pt(f,b),pt(l,b),dim*.89,steel,main?P:Q,r*.9);
   B.rod(pt(f,j%2?b:a),pt(l,j%2?a:b),r*.73,steel,main?P:Q,r*.73);
   if(main&&j%4===0)B.rod(pt(f,a),pt(f,b),.043,dark,P)
  }
  B.rod(pt(1,a),pt(1,b),r,dark,main?P:Q)
 }
 for(let side of [-1,1]){
  const L=30.96,cu=13.13,cv=19.8;
  for(let j=-14.5;j<=14.5;j++){
   let v=j*2.032;
   truss((f,h)=>loc(side*(cu+(L-cu)*f),v,h),L-cu,true)
  }
  for(let j=-5.5;j<=5.5;j++){
   let u=j*2.032;
   truss((f,h)=>loc(u,side*(cv+(L-cv)*f),h),L-cv,true)
  }
  for(let j=-3;j<3;j++){
   let mid=j*10.16;
   beams.rod(loc(side*cu,mid,-.387),loc(side*cu,mid+10.16,-.387),.206,edge,Q,.496);
   for(let d of [16.28,20.33,24.42,28.46])truss((f,h)=>loc(side*d,mid+10.16*f,h),10.16,false)
  }
  for(let i=0;i<12;i++){
   let u=-cu+2*cu*i/12;
   beams.rod(loc(u,side*cv,-.354),loc(u+2*cu/12,side*cv,-.354),.195,steel,Q,.428)
  }
  for(let j=0;j<4;j++){
   let a=-30+j*15,b=a+15;
   beams.rod(loc(L*side,a,-.235),loc(L*side,b,-.235),.186,steel,Q,.214);
   beams.rod(loc(a,L*side,-.235),loc(b,L*side,-.235),.186,steel,Q,.214)
  }
 }
 for(let x=-4;x<=4;x++)beams.rod(loc(x*3.23,-19.9,-.261),loc(x*3.23,19.9,-.261),.144,steel,Q,.28);
 for(let y=-6;y<=6;y++)beams.rod(loc(-13.13,y*3.16,-.274),loc(13.13,y*3.16,-.274),.155,steel,Q,.28);
 return {main:beams.geom(),bridge:cross.geom()}
}
function sliceStrip(){
 let b=new Batch();
 for(let j=0;j<n-1;j++){
  let a=2*H*j/(n-1)-H,c=a+2*H/(n-1);
  b.quad([a,0,0],[c,0,0],[c,0,-.126],[a,0,-.126],0xd0e1e5,tag(0));
  b.quad([a,0,.023],[c,0,.023],[c,0,-.018],[a,0,-.018],0xd8ffff,tag(5))
 }
 return b.geom()
}
function red(bytes,w,h){
 let t=new T.DataTexture(bytes,w,h,T.RedFormat,T.UnsignedByteType);
 t.magFilter=t.minFilter=T.NearestFilter;t.needsUpdate=true;return t
}
function assemble(host=null){
 const stage=host?new T.Group():new T.Scene(),layers=[],memo=new Map(),heatCache=new Map();
 const pixel=red(new Uint8Array([0]),1,1);
 function field(frame){
  if(!frame)return pixel;
  if(!heatCache.has(frame)){
   let t=red(U.fireData.getField(frame),INTERIOR.n,INTERIOR.n);
   t.minFilter=t.magFilter=T.LinearFilter;
   heatCache.set(frame,t)
  }
  return heatCache.get(frame)
 }
 let back=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,.99,1.);}`,
  fragmentShader:`varying vec2 st;
  void main(){
   float v=clamp(1.04-1.62*length((st-vec2(.51,.47))*vec2(.9,1.2)),0.,1.);
   vec3 col=mix(vec3(.047,.084,.109),vec3(.152,.232,.268),v);
   col+=.014*(1.-st.y);
   gl_FragColor=vec4(col,1.);
  }`
 }));
 back.frustumCulled=false;back.renderOrder=-50;if(host)host.add(stage);else stage.add(back);
 function BatchInitial(){
  let a=new Batch();a.rect([0,0,.014],[H*2,0,0],[0,H*2,0],0x637680,tag(8));return a.geom()
 }
 function shapes(w){
  if(!memo.has(w))memo.set(w,{...frame(w),...supports(w),deck:surface(),slice:sliceStrip(),initial:BatchInitial()});
  return memo.get(w)
 }
 function drawLayer(w){
  let geom=shapes(w),group=new T.Group(),items={},exterior=red(new Uint8Array(256),256,1),columns=red(new Uint8Array(256),256,1),core=red(new Uint8Array(64),64,1);
  const uni={defA:F.texture(null),defB:F.texture(null),part:0,seatPart:0,zoom:1,slice:new T.Vector2(0,3),along:0,cutting:0,
    hotA:pixel,hotB:pixel,hotWeight:0,hotK:0,roomShade:0,
    exterior,planFields:pixel,showInitial:0,showBasis:1,supports:columns,injury:core,after:1,validMap:F.texture(null),lower:3.69,top:.72,showStatus:1,ink:1,
    maxDrop:1,inside:0,shine:1,backdrop:1,chartMix:0,heatA:pixel,heatB:pixel,heatOn:0,clipped:0};
  let uniforms=Object.fromEntries(Object.entries(uni).map(([k,v])=>[k,{value:v}]));
  let m=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide});
  let a=new T.ShaderMaterial({uniforms:{...uniforms,clipped:{value:1}},vertexShader:vert,fragmentShader:frag,side:T.DoubleSide});
  for(let [key,g] of Object.entries(geom)){
   let mesh=new T.Mesh(g,key==='slice'?a:m);mesh.frustumCulled=false;group.add(mesh);items[key]=mesh
  }
  stage.add(group);
  let prev='';
  return {w,group,items,m,a,columns,core,exterior,set(q,display,z,active,under,near,top){
   let {c,f,min,first}=q,{zoom,axis,mode,frame,showBasis,showStatus,showHeat}=display;
   group.visible=true;group.position.set(...S.centre[w],z);
   let clip=mode==='section',room=mode==='inside',stack=mode==='stack',edge=display.depth;
   let key=[w,c,f,q.min<0?'-':Math.floor(q.min/10),display.final].join('/');
   if(prev!==key){
    prev=key;
    let st=F.states(c,f,min,display.final);
    columns.image.data.fill(0);
    for(let [id,n] of Object.entries(st.out))columns.image.data[mapIndex(+id)]=n;
    columns.needsUpdate=true;core.image.data.fill(0);
    let state=U.initialDamage.cores(c,f-1);
    if(min>=0)for(let [j,[id]] of S.cores[w].entries())core.image.data[j]=state[id]===5?2:state[id]||0;
    exterior.image.data.fill(0);
    if(min>=0)for(let [,id,isBeam,severed] of U.initialDamage.edge(w,f-1))if(!isBeam&&severed)exterior.image.data[mapIndex(id)]=255;
    exterior.needsUpdate=true;
    core.needsUpdate=true
   }
   let heat=showHeat?U.fireData.fieldAt(c,f,Math.min(clock[w].fail-.01,clock[w].at+min*60),true,w===2&&min>=60):null;
   let aU={
    showInitial:display.initial||0,planFields:display.initial?U.initialDamage.pixels(c,f).tex:pixel,
    hotA:field(display.hot?.a),hotB:field(display.hot?.b),hotWeight:display.hot?.a?1:0,hotK:display.hot?.x||0,roomShade:+!!display.embedded,
    defA:F.texture(q.a),defB:F.texture(q.b),part:q.k,seatPart:q.delay,zoom:room||stack?1:zoom,
    validMap:F.texture(first),after:+(min>=0),lower:under?.19:(near||3.62),top:under?.003:room?.04:clip?.81:stack?.12:.77,
    along:axis,cutting:+clip,maxDrop:display.scale,showBasis:+showBasis,showStatus:+showStatus,ink:+display.tint,
    inside:+room,shine:room?.985:1.06,backdrop:active?1:under?.18:.255,heatOn:+!!heat?.a,
    heatA:field(heat?.a),heatB:field(heat?.b),chartMix:heat?.x||0
   };
   for(let [k,v] of Object.entries(aU))uniforms[k].value=v;
   uniforms.slice.value.set(display.cross,edge);
   items.main.visible=items.bridge.visible=frame&&!under;
   items.deck.visible=display.deck||under;
   items.columns.visible=!under&&display.columns;
   items.seats.visible=!under&&(display.columns||showStatus);
   items.initial.visible=!!display.initial&&min>=0&&!under;
   items.slice.visible=clip&&display.deck
  }}
 }
 function reset(){
  for(let i of layers){stage.remove(i.group);i.m.dispose();i.a.dispose();i.columns.dispose();i.exterior.dispose();i.core.dispose()}
  layers.length=0
 }
 function render(ctx,t,display){
  let {w,c,f,q,mode}=display;
  if(layers.length&&layers[0].w!==w)reset();
  let floors=mode==='stack'?F.floorSet[w]:mode==='inside'?[f,f-1]:[f];
  let used=0;
  for(let fl of floors){
   let v=fl===f?q:F.stage(c,fl,q.min,display.blend,true);
   if(!layers[used])layers.push(drawLayer(w));
   let h=S.z[w][fl],space=h-S.z[w][fl-1],gap=mode==='stack'&&display.spacing?(fl-f)*3.74:0;
   layers[used++].set(v,display,h+gap,fl===f,mode==='inside'&&fl===f-1,space)
  }
  for(let i=used;i<layers.length;i++)layers[i].group.visible=false;
  ctx.renderer.setRenderTarget(null);ctx.renderer.render(stage,ctx.camera);
  return {floors:used,study:'deflection'}
 }
 function hide(){stage.visible=false}
 function room(ctx,q,t,bends,inside,opts){
  let {a,b}=bends,w=a.w,z=S.z[w][a.f],top=S.z[w][b.f];
  stage.visible=true;
  if(layers.length&&layers[0].w!==w)reset();
  let display={w,f:a.f,mode:'inside',embedded:true,hot:opts.glow&&opts.gas?q:null,zoom:1,frame:true,
   columns:false,deck:true,tint:false,showStatus:false,showHeat:false,axis:0,cross:0,depth:3,showBasis:false,scale:1,final:false};
  if(!layers[0])layers[0]=drawLayer(w);
  layers[0].set(a,display,z,true,false,3.67);
  if(inside){
   if(!layers[1])layers[1]=drawLayer(w);
   layers[1].set(b,display,top,true,false,top-z)
  }else if(layers[1])layers[1].group.visible=false
 }
 function dispose(){
  if(host)host.remove(stage);
  reset();
  for(let a of memo.values())for(let b of Object.values(a))b.dispose();
  for(let h of heatCache.values())h.dispose();
  back.geometry.dispose();back.material.dispose();pixel.dispose()
 }
 return {render,dispose,room,hide}
}
U.makeFloorFailure=assemble
})(SiteStudy);
