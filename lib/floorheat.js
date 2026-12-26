/* NCSTAR 1-5F, chapter 6. Oriented in plan axes, x east, y north.
   One measured colour field per published chart. The lit floor is a projection of
   that upper gas layer. No combustion solver or assumption about fuel is added. */
((U)=>{
'use strict';
const {T,S,clock,clamp,mix,mn,mx}=U;
const bands=[[],[92,93,94,95,96,97,98,99],[78,79,80,81,82,83]];
const diagram=w=>w===1?'A':'C';
const scenario=(w,o)=>w===1?(o.altNorth?'B':'A'):(o.altSouth?'D':'C');
const unit=INTERIOR.n,width=S.half*2;
U.showHeatCut=(t,o,w=0)=>!!(o.exposeHeat&&o.floorHeat&&!o.fireCut&&!o.floorDisplay&&[1,2].some(j=>(!w||w===j)&&t>=clock[j].at+900&&t<clock[j].fail));
const vs=`
varying vec2 mapUV;
varying vec3 local;
void main(){
 local=position;
 mapUV=vec2(uv.x,1.-uv.y);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fs=`
precision highp float;
uniform sampler2D first,second,legend,markings;
uniform float k,deck,present,highlight,inner;
uniform vec4 cutPlane;
varying vec2 mapUV;
varying vec3 local;
void main(){
 vec2 q=mapUV;
 if(cutPlane.w>.5&&dot(local,vec3(cutPlane.xy,cutPlane.w-1.))>cutPlane.z+.002)discard;
 if(inner>.5&&max(abs(q.x-.5),abs(q.y-.5))>63./128.)discard;
 // Match the half-texel convention in the digitised printed panels.
 float v=mix(texture2D(first,q).r,texture2D(second,q).r,k);
 vec3 rgb=texture2D(legend,vec2((255.*v+.5)/256.,.5)).rgb;
 if(deck<.5){
  // In the intact towers, glow is restricted to the warmer parts of the plate.
  // The projected illumination and the horizontal section fade independently.
  float a=present*smoothstep(.46,.86,v);
  if(a<.007)discard;
  vec3 glow=mix(vec3(.72,.12,.027),vec3(1.,.421,.063),smoothstep(.62,.79,v));
  glow=mix(glow,vec3(1.,.828,.316),smoothstep(.797,.989,v));
  gl_FragColor=vec4(glow,a*(deck<-.5?.83:.54));
  return;
 }
 vec3 outC=present>.5?rgb:vec3(.106,.192,.241);
 vec4 m=texture2D(markings,q);
 outC=mix(outC,m.rgb,m.a);
 if(deck>1.5){
  float lines=min(abs(fract((q.x-.5)*31.33+.5)-.5),abs(fract((q.y-.5)*31.33+.5)-.5));
  vec3 tile=mix(vec3(.087,.14,.166),vec3(.37,.194,.104),smoothstep(.22,.68,v));
  outC=mix(outC,tile,.74)+vec3(.051)*smoothstep(.009,.021,lines);
  outC+=vec3(.38,.155,.035)*smoothstep(.58,.96,v);outC=mix(outC,m.rgb,.59*m.a);
 }
 float edge=min(min(q.x,q.y),1.-max(q.x,q.y));
 outC=mix(outC,mix(vec3(.32,.51,.56),vec3(.68,1.,.899),highlight),1.-smoothstep(.0015,.0049,edge));
 gl_FragColor=vec4(outC,1.);
}`;
function levels(w){return bands[w]}
function heatLayers(ctx){
 const {scene}=ctx,lib=U.fireData,motion=U.roomFloors?.(ctx);
 if(!lib)return ()=>{};
 const tex=new Map(),items=[];
 const plane=new T.PlaneGeometry(width,width),empty=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1);
 empty.needsUpdate=true;
 function dataTex(bytes,n,h,fmt){
  let d=new T.DataTexture(bytes,n,h,fmt);
  d.magFilter=d.minFilter=T.LinearFilter;d.generateMipmaps=false;
  d.needsUpdate=true;return d
 }
 const gradient=dataTex(Uint8Array.from(lib.palette.flatMap(p=>p.concat(255))),256,1,T.RGBAFormat);
 function field(frame){
  if(!frame)return empty;
  if(!tex.has(frame))tex.set(frame,dataTex(lib.getField(frame),unit,unit,T.RedFormat));
  return tex.get(frame)
 }
 function material(deck){
  return new T.ShaderMaterial({
   uniforms:{first:{value:empty},second:{value:empty},markings:{value:empty},legend:{value:gradient},k:{value:0},
    present:{value:0},cutPlane:{value:new T.Vector4()},inner:{value:0},highlight:{value:0},deck:{value:deck}},
   vertexShader:vs,fragmentShader:fs,transparent:deck<1,side:T.DoubleSide,depthWrite:deck>0,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  })
 }
 for(let w of [1,2])for(let fl of levels(w)){
  const [x,y]=S.centre[w],z=S.z[w][fl],top=S.z[w][fl+1]-.4;
  let group=new T.Group(),deck=new T.Mesh(plane,material(1)),upper=new T.Mesh(plane,material(0)),base=new T.Mesh(plane,material(-1));
  group.position.set(x,y,z);group.name='WTC '+w+' · floor '+fl;
  upper.position.z=top-z;base.position.z=.033;deck.position.z=.039;
  group.add(deck,base,upper);scene.add(group);group.visible=false;deck.userData={fl,w};
  items.push({w,fl,group,deck,base,upper,z,top,frame:null,last:''})
 }
 function apply(m,q,h){
  let u=m.material.uniforms;
  u.first.value=field(q.a);u.second.value=field(q.b);
  u.inner.value=m.material.uniforms.deck.value<.5&&m.scale.x===1.?1:0;
  u.k.value=q.x;u.present.value=q.a&&h?m.parent.userData.visibility??1:0
 }
 const byW=[null,items.filter(i=>i.w===1),items.filter(i=>i.w===2)];
 ctx.heat={items,byW};
 return function(t,o){
  let s=o.floorDisplay;
  ctx.heat.eyeLevel=null;motion?.start();
  let poses=[null,null,null];
  for(let i of items){
   let {w,fl,z,top,group,deck,upper,base}=i;
   let room=s?.w===w&&s.mode==='inside'&&s.fl===fl;
   let stack=s?.w===w&&s.mode==='stack',cut=s?.w===w&&s.mode==='cut'&&s.fl===fl;
   const cf=t-clock[w].fail,upperGroup=z>=(w===1?359.6:304);
   const close=(w===1?1.94:2.62)+(upperGroup?.235:0);
   const dim=s?1:1-U.smooth(.15,close,cf);
   let alive=t>=clock[w].at&&dim>.002;
   let real=!s&&o.floorHeat&&o.towers&&t>=clock[w].at+900&&alive&&(!o.isolate||w===o.inspect)&&!o.fireCut&&(!o.slice||w!==o.inspect||fl<=o.level);
   i.frame=null;group.visible=!!(real||stack||cut||room);
   if(!group.visible)continue;
   let q=lib.fieldAt(real?scenario(w,o):s.c,fl,real?mn(t,clock[w].fail-.001):t,real?o.floorBlend:s.blend,false);
   i.frame=q;
   group.userData.visibility=dim;
   group.quaternion.identity();
   const [cx,cy]=S.centre[w];
   group.position.set(cx,cy,z);
   if(real&&upperGroup&&cf>0){
    const p=poses[w]??=U.pose(w,cf);
    group.quaternion.copy(p.q);
    group.position.applyQuaternion(p.q).add(p.d)
   }
   const c=ctx.deckCut?.w===w?ctx.deckCut:null;
   const normal=c?new T.Vector3(c.dx,c.dy,0).applyQuaternion(group.quaternion.clone().invert()):null;
   for(let o of [base,deck,upper]){
    let h=o.material.uniforms.cutPlane.value;
    if(c)h.set(normal.x,normal.y,c.at-c.dx*(group.position.x-cx)-c.dy*(group.position.y-cy)-normal.z*o.position.z,1+normal.z);
    else h.set(0,0,0,0)
   }
   let mapped=!!q.a&&(real||s.gas);
   let spread=stack&&s.spread;
   if(room){
    let m=ctx.shared;
    m.chart0.value=field(q.a);m.chart1.value=field(q.b);
    m.chartK.value=q.x;m.chartGlow.value=mapped&&s.glow?1:0;
    m.chartOrigin.value.set(...S.centre[w])
   }
   const zz=z+(spread?(fl-levels(w)[0])*9.25:0);
   if(spread)group.position.z=zz;
   const reveal=real&&U.showHeatCut(t,o,w);
   motion?.bend(i,q,t,o,reveal);
   // The replay shades the slab and trusses directly. A second blended
   // plane over the same surface would both double the heat and flicker.
   base.visible=!!(real&&mapped&&!reveal&&!U.deckLights);
   upper.visible=!!(mapped&&(real?!U.deckLights:!room&&s.glow));
   if(real){
    base.geometry=i.swing?deck.geometry:plane;
    base.scale.setScalar(1);
    if(!i.swing)base.scale.set(.971,.971,1);
    apply(base,q,true)
   }
   if(upper.visible){
    upper.scale.set(i.swing?1:.985,i.swing?1:.985,1);
    apply(upper,q,true)
   }
   deck.visible=stack||reveal||room;
   const eye=ctx.camera.position,dxy=Math.max(Math.abs(eye.x-group.position.x),Math.abs(eye.y-group.position.y)),dz=Math.abs(eye.z-z);
   const nearby=!!ctx.deckCut||reveal||o.cutaway||o.slice||dxy<300&&dz<140;
   if(real&&mapped&&!reveal&&dxy<S.half&&eye.z>=z&&eye.z<top+.4)ctx.heat.eyeLevel=i;
   let illustrate=mapped&&(real?o.illustrateHeat&&nearby:s.example);
   if(illustrate){
    if(!i.illustration)U.fireExample(ctx,i);
    i.sync(t,q,field)
   }else if(i.illustration)i.illustration.visible=false;
   if(reveal){
    deck.material.uniforms.deck.value=illustrate?2:1;
    apply(deck,q,true);deck.material.uniforms.markings.value=empty;deck.material.uniforms.highlight.value=0
   }
   if(stack||room){
    deck.material.uniforms.deck.value=room&&illustrate?2:1;
    apply(deck,q,mapped);
    deck.material.uniforms.highlight.value=s.fl===fl?1:0;
    deck.material.uniforms.markings.value=s.ink(i,t)||empty;
    if(stack)s.decorate(i,t);else if(i.rim)i.rim.visible=false;
   }else if(i.rim)i.rim.visible=false;
  }
 }
}
Object.assign(U,{heatLayers,heatLevels:levels,heatCase:scenario})
})(SiteStudy);

/* Inspection graphics. Decks stay at the site coordinates unless separation
   is explicitly shown. Rim lights use only the window-category plates. */
((U)=>{
'use strict';
const {T,S,clock,clamp,mn,mx}=U;
const {at,bayIndex}=U.openings;
const $=k=>document.getElementById(k);
function floorInspector(player,renderSurface,select){
 const {app}=player;
 const labels=document.createElement('div');
 labels.id='fiLevelPins';$('fireDesk').append(labels);
 let registry=new Map(),lastLabels='';
 const value=new T.Color();
 function build(i){
  let g=new T.Group();i.group.add(g);i.rim=g;
  let geo=new T.BoxGeometry(S.half*2,S.half*2,.39),base=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x243e49}));
  base.position.z=-.2;g.add(base);
  let line=new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:0x83acb2,transparent:true,opacity:.73}));
  line.position.z=-.2;g.add(line);i.border=line;
  let positions=[];
  for(let f=0;f<4;f++){
   let pt=(u,h)=>[...[[u,S.half],[S.half,-u],[-u,-S.half],[-S.half,u]][f],h];
   for(let j=0;j<58;j++){
    let u=(j-28.5)*1.016,a=u-.445,b=u+.445;
    positions.push(...pt(a,.04),...pt(b,.04),...pt(b,.95),...pt(a,.04),...pt(b,.95),...pt(a,.95))
   }
  }
  let geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(positions.length),3));
  let bars=new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));g.add(bars);
  i.bars=bars;
 }
 function decorate(i,t){
  if(!i.rim)build(i);
  let {w,fl,rim,group}=i;
  rim.visible=true;
  i.rim.children[0].visible=!i.swing;
  const on=fl===this.fl,active=t>=clock[w].at&&t<clock[w].fail;
  i.border.material.color.set(on?0x92ffe6:0x70939b);i.border.material.opacity=on?1.:.47;
  let ms=[0,1,2,3].map(f=>active?at(w,f,t):null);
  let k=ms.map(m=>m?.ix??-1).join('/');
  if(i.last!==k){
   let data=i.bars.geometry.attributes.color,b=bayIndex(w,fl,1);
   for(let face=0;face<4;face++)for(let j=0;j<58;j++){
    let m=ms[face],index=b+j,state=m&&b>=0?m.fire[index]:-1;
    value.set([0x47606b,0x1a2b35,0xffde6d,0xff963b,0xff5353,0x517392][state]||0x37505c);
    for(let l=0;l<6;l++)data.setXYZ((face*58+j)*6+l,value.r,value.g,value.b)
   }
   data.needsUpdate=true;i.last=k
  }
 }
 function ink(i,t){
  let {w,fl}=i,active=fl===this.fl;
  let key=[w,fl,this.c,this.mode,this.plan,this.cores,this.impact,!!i.frame.stage,active&&JSON.stringify(this.pick)].join('/');
  let g=registry.get(i);
  if(!g){
   let cv=document.createElement('canvas');cv.width=cv.height=640;
   let tx=new T.CanvasTexture(cv);tx.flipY=false;tx.anisotropy=4;
   g={cv,tx,key:''};registry.set(i,g)
  }
  if(g.key!==key){
   renderSurface(g.cv,i.frame,t,false,true);g.tx.needsUpdate=true;g.key=key
  }
  return g.tx
 }
 function position(w,fl){
  let entry=app.ctx.heat.byW[w],k=w+'-'+fl;
  if(lastLabels!==k){
   labels.replaceChildren();lastLabels=k;
   for(let i of entry){
    let el=document.createElement('button');el.textContent=i.fl;
    el.setAttribute('aria-label','Inspect floor '+i.fl);
    el.title='Inspect floor '+i.fl;
    el.onclick=e=>{e.stopPropagation();select(i.fl)};
    el.classList.toggle('selected',i.fl===fl);
    labels.appendChild(el)
   }
  }
  let points=entry.map(i=>{
   let p=i.group.position,q=[],e=S.half;
   for(let a of [-e,e])for(let b of [-e,e])q.push(app.view.project([p.x+a,p.y+b,p.z]));
   return q.sort((a,b)=>a[0]-b[0])[0]
  });
  let maxX=labels.clientWidth,maxY=labels.clientHeight,small=maxY<500||maxX<470;
  let step=small?21:26;
  let yy=points.map(p=>p[1]),h=(entry.length-1)*step;
  let clustered=yy[0]-yy.at(-1)<h;
  let end=clamp(yy.reduce((a,b)=>a+b,0)/yy.length+h*.5,62+h,maxY-59);
  Array.from(labels.children).forEach((el,j)=>{
   let [x,y,d]=points[j];
   if(clustered)y=end-step*j;
   el.hidden=d>1||d< -1||x>maxX||x< -130||y<39||y>maxY-35;
   el.style.left=clamp(x-(small?31:50),5,maxX-41).toFixed(1)+'px';el.style.top=y.toFixed(1)+'px'
  })
 }
 function hit(ray){
  const q=app.ctx.heat.items.filter(i=>i.group.visible&&i.deck.visible).map(i=>i.deck);
  return ray.intersectObjects(q,false)[0]
 }
 function close(){
  for(let [i,{tx}] of registry){
   i.deck.material.uniforms.markings.value=null;tx.dispose()
  }
  registry.clear();labels.remove()
 }
 return {ink,decorate,position,close,hit}
}
U.floorInspector=floorInspector
})(SiteStudy);

/* Optional illustration only. A warmer chart cell can light a volume inside its
   storey. Values below the mask give no fire, and the model has no vertical data. */
((U)=>{
'use strict';
const {T,S}=U;
const vs=`
varying vec3 cell;
uniform float ext;
void main(){
 cell=position*vec3(1.,1.,ext);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fs=`
precision highp float;
uniform vec3 eye;
uniform sampler2D first,second;
uniform float k,now,h,seed,zNear,zFar,ext,visibility,refine;
uniform sampler2D bendMap;
uniform vec4 cutPlane;
varying vec3 cell;
float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
 vec3 n=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec2 ax=mix(vec2(hash(n),hash(n+vec3(0.,1.,0.))),vec2(hash(n+vec3(1.,0.,0.)),hash(n+vec3(1.,1.,0.))),f.x);
 n.z+=1.;
 vec2 bx=mix(vec2(hash(n),hash(n+vec3(0.,1.,0.))),vec2(hash(n+vec3(1.,0.,0.)),hash(n+vec3(1.,1.,0.))),f.x);
 vec2 v=mix(ax,bx,f.z);return mix(v.x,v.y,f.y);
}
float coarseHeat(vec2 xy){
 vec2 uv=.5+xy*vec2(.015710207,-.015710207);
 float a=mix(texture2D(first,uv).r,texture2D(second,uv).r,k);
 return smoothstep(.628,.897,a);
}
void main(){
 // Rasterise the EXIT face. The entry face can be behind or nearly
 // coincident with the camera when it is between slabs.
 vec3 delta=cell-eye;
 float end=length(delta);
 vec3 d=delta/max(end,.0001);
 vec3 r=vec3(31.22,31.22,h*ext*.5);
 vec3 across=(r+sign(d)*cell)/max(abs(d),vec3(.0000001));
 float path=min(end,min(across.x,min(across.y,across.z)));
 // Clip the start to this pixel's near plane, including oblique rays.
 float firstDist=max(end-path,zNear*end*gl_FragCoord.w+0.002);
 float endZ=end;
 if(cutPlane.w>.5){
  vec3 normal=vec3(cutPlane.xy,cutPlane.w-1.);
  float kx=dot(d,normal),side=cutPlane.z-dot(eye,normal);
  if(abs(kx)<.000001){if(side<0.)discard;}
  else if(kx<0.)firstDist=max(firstDist,side/kx);
  else end=min(end,side/kx);
 }
 path=end-firstDist;
 if(path<.005)discard;
 // Constant metre steps close to the camera avoid rings when grazing a slab.
 float reach=mix(1.-refine,1.,smoothstep(118.,343.,firstDist));
 float stepL=mix(clamp(path/175.,.104,.244),clamp(path/45.,.107,1.39),reach);
 stepL=max(stepL,path/207.);
 float da=hash(vec3(floor(gl_FragCoord.xy),seed));
 float t=firstDist+stepL*(.188+.624*da);
 vec3 light=vec3(0.);
 float alpha=0.,front=end;
 for(int j=0;j<208;j++){
  if(t>=end||alpha>.987)break;
  vec3 p=eye+t*d;
  float power=(abs(p.x)+abs(p.y)<61.79)?coarseHeat(p.xy):0.;
  float levelZ=.5*h+p.z,head=h;
  if(ext>1.01&&power>.006){
   vec2 uv=(.5+128.*(.5+p.xy*vec2(.015710207,-.015710207)))/129.;
   vec4 lift=texture2D(bendMap,uv);
   levelZ-=lift.r;
   head+=lift.g-lift.r;
   if(lift.b<.54||levelZ<0.||levelZ>head)power=0.;
  }
  if(power>.006){
   float level=clamp(levelZ/max(.07,head),0.,1.);
   vec3 source=vec3(p.xy+vec2(seed*.216,seed*.033),levelZ-.5*h);
   vec3 g=source*vec3(1.42,1.42,.76)-vec3(.097,.052,1.77)*now;
   float ribbon=noise3(g*.65+vec3(0.,.95,seed));
   vec3 uvw=g+vec3(1.8*ribbon+level*1.24,.78-1.5*ribbon,-.3*level);
   float column=noise3(source*vec3(.61,.61,.31)+vec3(.72*ribbon,-.91*ribbon,seed));
   float ripple=noise3(uvw);
   float tiny=noise3(uvw*2.86+vec3(.45,.67,-.57)*now);
   float edge=noise3(uvw*5.01-vec3(.32,.47,1.4)*now);
   float heat=.35+.90*power+(.91*column+.89*ripple+.39*tiny+.18*edge-.983)-level*(1.+.17*tiny);
   heat*=smoothstep(.186,.65,column);
   float plume=power*smoothstep(.42,.8,heat)*(1.-smoothstep(.8,1.,level));
   float a=1.-exp(-2.04*stepL*plume);
   vec3 amber=mix(vec3(.72,.035,.005),vec3(1.,.33,.018),smoothstep(.31,.73,heat));
   amber=mix(amber,vec3(1.,.945,.61),smoothstep(.626,1.14,heat));
   light+=(1.-alpha)*a*amber;alpha+=(1.-alpha)*a;
   if(alpha>.012)front=min(front,t);
  }
  t+=stepL*(power<.004?mix(2.4,1.,reach):1.);
 }
 if(alpha<.012)discard;
 // Test against opaque depth at the first visible part of the plume.
 // Neither the floor nor a column in front of it should disappear.
 gl_FragDepth=gl_FragCoord.z-zNear*zFar/(zFar-zNear)*gl_FragCoord.w*(endZ/front-1.);
 gl_FragColor=vec4(light/max(alpha,.001),alpha*.967*visibility);
}`;
U.fireExample=function(ctx,i){
 let height=Math.min(3.35,i.top-i.z-.28);
 let geom=new T.BoxGeometry(62.44,62.44,height);
 let uniforms={cutPlane:{value:new T.Vector4()},visibility:{value:1},refine:{value:1},bendMap:{value:null},ext:{value:1},zNear:{value:.1},zFar:{value:15000},eye:{value:new T.Vector3()},first:{value:null},second:{value:null},k:{value:0},now:{value:0},h:{value:height},seed:{value:i.fl*12+i.w*113}};
 let mat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:fs,transparent:true,side:T.BackSide,depthWrite:false});
 let fire=new T.Mesh(geom,mat);i.group.add(fire);i.illustration=fire;
 fire.renderOrder=5;fire.position.z=height*.5+.15;
 i.sync=(t,q,texture)=>{
  fire.visible=true;
  uniforms.ext.value=fire.scale.z=i.swing?3.1:1;
  uniforms.bendMap.value=i.warp||null;
  uniforms.zNear.value=ctx.camera.near;uniforms.zFar.value=ctx.camera.far;
  uniforms.visibility.value=i.group.userData.visibility??1;
  uniforms.refine.value=ctx.options.quality==='high'?1:ctx.options.quality==='draft'?.14:ctx.deckCut?.84:.64;
  uniforms.eye.value.copy(ctx.camera.position).sub(i.group.position).applyQuaternion(i.group.quaternion.clone().invert()).sub(fire.position);
  let side=uniforms.cutPlane.value.copy(i.base.material.uniforms.cutPlane.value);
  if(side.w>.5)side.z-=(side.w-1)*(fire.position.z-i.base.position.z);
  uniforms.first.value=texture(q.a);uniforms.second.value=texture(q.b);
  uniforms.now.value=t-U.clock[i.w].at;uniforms.k.value=q.x
 }
}
})(SiteStudy);

((U)=>{
'use strict';
const {S,clock,heatCase,heatLevels,showHeatCut,clamp}=U;
function liveLevels(player){
 const world=document.getElementById('world');
 const layer=document.createElement('div');layer.id='fireLevelLabels';layer.hidden=true;
 world.append(layer);
 const {app,state:s}=player,o=app.opt;
 const pins=[null,{},{}];
 function open(w,fl){
  player.workspace('fires',{case:heatCase(w,o),floor:fl,map:'cut',t:s.t,glow:'1',flame:o.illustrateHeat?'1':'0',blend:o.floorBlend?'1':'0'})
 }
 for(let w of [1,2]){
  const range=heatLevels(w);
  for(let k of [...range,0]){
   let el=document.createElement('button');
   el.textContent=k?k:clock[w].name+' · '+range[0]+'–'+range.at(-1);
   el.type='button';el.className=k?'firePin':'fireGroup';
   el.addEventListener('click',e=>{e.stopPropagation();open(w,k||(w===1?94:81))});
   layer.append(el);pins[w][k]=el
  }
 }
 return t=>{
  const show=s.scene==='replay'&&!player.fire&&showHeatCut(t,o);
  layer.hidden=!show;if(!show)return;
  let [W,H]=app.view.dims;
  for(let w of [1,2]){
   for(let b of Object.values(pins[w]))b.hidden=true;
   if(!showHeatCut(t,o,w)||!o.towers||o.isolate&&w!==o.inspect)continue;
   const rows=app.ctx.heat.byW[w].filter(x=>x.group.visible&&x.frame?.a);
   if(!rows.length)continue;
   const cp=app.view.project;
   let [x,y]=S.centre[w],p=cp([x,y,rows[0].z]),q=cp([x,y,rows.at(-1).z]);
   const side=app.view.view[3],pts=[];
   for(let dx of [-S.half,S.half])for(let dy of [-S.half,S.half]){
    let v=cp([x+dx,y+dy,(rows[0].z+rows.at(-1).z)*.5]);
    pts.push([...v,x+dx,y+dy])
   }
   const [x0,y0,d,u,v]=pts.sort((a,b)=>a[0]-b[0])[0];
   let minX=x0,maxX=pts.at(-1)[0];
   if(d< -1||d>1||minX>W||maxX<0)continue;
   const group=Math.abs(p[1]-q[1])<20*(rows.length-1);
   const display=(n,at,txt)=>{
    const b=pins[w][n];
    if(at[2]<-1||at[2]>1||at[1]<36||at[1]>H-39)return;
    const pos=clamp(at[0]-(group?71:47),9,W-(group?120:45));
    if(pos<(W<745?160:235)&&at[1]<(W<745?87:145))return;
    b.hidden=false;b.style.left=Math.round(pos)+'px';b.style.top=Math.round(at[1])+'px';
    b.title=txt+' · Open 3D cutaway';b.setAttribute('aria-label',b.title)
   };
   if(group)display(0,cp([x,y,rows.at(-1).top]),clock[w].name+' Tower • Case '+heatCase(w,o));
   else for(let i of rows)display(i.fl,cp([u,v,i.z]),clock[w].name+' '+i.fl+' · Case '+i.frame.c+' · '+i.frame.label)
  }
 }
}
U.liveLevels=liveLevels
})(SiteStudy);




