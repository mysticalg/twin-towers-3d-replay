/* Display-space intensities only. The image is projected onto the two facing
   exterior planes. It cannot constrain the depth of a hot plume or an emitter. */
((U)=>{
'use strict';
const {T,rad,H,clamp}=U,src=IRGUIDE,cam=src.location;
const frames=src.clips;
const grades=['No alignment','Lower patch anchor','Aligned by F81 edge','Upper return + edge','Upper return only'];
const params=row=>[...row.slice(1,6),422,241,462];
function axes(row){
 const [,a,e,r]=row.map(v=>v*rad);
 const ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e),cr=Math.cos(r),sr=Math.sin(r);
 const X=[-ca,sa,0],Y=[sa*se,ca*se,-ce];
 return [X.map((v,i)=>cr*v-sr*Y[i]),Y.map((v,i)=>sr*X[i]+cr*v),[sa*ce,ca*ce,se]]
}
function project(row,p){
 const q=axes(row).map(b=>b.reduce((s,v,i)=>s+(p[i]-cam[i])*v,0));
 return [422-row[4]*462*q[0]/q[2],241-row[5]*462*q[1]/q[2]]
}
for(let [id,data] of Object.entries(frames)){
 const item=U.recordings[id],{poses,indices}=data,k=indices[0],h=indices.at(-1);
 const intervals=[],table=[],origins=[];
 let j=0;
 for(let i=k;i<=h;i++){
  if(poses[i]){
   if(intervals.at(-1)?.[1]===i-1)intervals.at(-1)[1]=i;
   else intervals.push([i,i]);
   j=poses[i][6]
  }
  // Framing interpolates over a pan. No blended film or image on the wall
  // is available between measured frames, even for a one-picture gap.
  const l=indices[j],m=indices[j+1]??l,alpha=(i-l)/Math.max(1,m-l);
  let row=poses[l];
  if(alpha)row=row.map((v,d)=>v+alpha*(poses[m][d]-v));
  let vec=axes(row)[2];
  table.push(params(row));origins.push(cam.map((v,d)=>v-462*vec[d]))
 }
 U.cameras[id]={id,interval:[k,h],intervals,base:item.base,frameAtZero:item.zero,
   rate:item.rate,width:720,height:480,dar:item.sar,infra:true,params:table[0],origin:origins[0],poses:table,origins};
 item.camera=id
}
function info(t){
 const p=U.player,c=p?.compare?.current;
 if(c?.anchor!=='I'||U.rayView(p.state.camera)||!U.irWindow(t))return null;
 const data=frames[c.id],n=Math.round(U.sourceFrame(c,t)),row=data.poses[n];
 if(n<c.lo||n>c.hi)return null;
 const kind=row?.[0]||0,why=grades[kind],south=kind===2;
 return {data,id:c.id,n,row,kind,why,south,vent:data.vent[n],dim:data.dim[n]}
}
function guideImage(c,n,g,w,h){
 const data=frames[c.id],row=data?.poses[n];
 if(!row||w<20||h<20)return;
 let is2=row[0]===2,grid=U.player?.app.opt.irGrid,S=w/720,R=h/480;
 g.save();g.beginPath();g.rect(189*S,11*R,467*S,454*R);g.clip();
 const line=(a,b)=>{g.beginPath();g.moveTo(S*a[0],R*a[1]);g.lineTo(S*b[0],R*b[1]);g.stroke()};
 if(grid){
  const tower=is2?2:1,[x,y]=SITE.centre[tower];let m=H-.745;
  let levels=is2?[75,77,81,83]:row[0]===1?[62,67,71,75,77,96]:[75,77,92,96,98];
  for(let level of levels){
   const z=SITE.z[tower][level];
   let corners=[[x+m,y-m,z],[x+m,y+m,z],[x-m,y+m,z]].map(p=>project(row,p));
   if(corners.every(v=>v[1]<12)||corners.every(v=>v[1]>467))continue;
   g.setLineDash([3.4,3]);g.strokeStyle=level===75||level===77?'#b0f3eee6':'#f3ffffb5';g.lineWidth=1;
   line(corners[0],corners[1]);line(corners[1],corners[2]);g.setLineDash([]);
   let p=corners[0],m0=clamp(S*p[0]-29,190*S+2,650*S-35);
   if(p[1]<25||p[1]>461)continue;
   g.fillStyle='#0e2135db';g.fillRect(m0,p[1]*R-8,27,15);
   g.font='600 10px Segoe UI, sans-serif';g.textAlign='center';g.textBaseline='middle';
   g.fillStyle='#e5fcfc';g.fillText('F'+level,m0+13,p[1]*R)
  }
  if(data.dim[n]){
   // Outlines of the sample and its two neighbours in the screen channel test.
   for(let d of [-3,0,3]){
    const [x0,y0,z0]=src.streak;
    const rect=[[-1.7,-.75],[1.7,-.75],[1.7,.75],[-1.7,.75]].map(([u,v])=>project(row,[x0,y0+u,z0+d+v]));
    g.beginPath();rect.forEach(([x,y],i)=>i?g.lineTo(x*S,y*R):g.moveTo(x*S,y*R));g.closePath();
    g.lineWidth=d?1:1.6;g.strokeStyle=d?'#d5fff7af':'#ffc05b';g.stroke()
   }
  }
 }
 const v=data.vent[n];
 if(v){
  let [x,y,...b]=v;
  g.strokeStyle='#b1f9eb';g.lineWidth=1;g.beginPath();
  for(let j=0;j<4;j++)j?g.lineTo(S*b[2*j],R*b[2*j+1]):g.moveTo(S*b[0],R*b[1]);
  g.closePath();g.setLineDash([3.5,2.4]);g.stroke();
  line([b[8],b[9]],[b[10],b[11]]);g.setLineDash([]);
  g.beginPath();g.ellipse(x*S,y*R,Math.max(10,22*S),Math.max(8,17*R),.32,0,2*Math.PI);
  g.lineWidth=3.5;g.strokeStyle='#222637c7';g.stroke();g.lineWidth=1.6;g.strokeStyle='#ffd97d';g.stroke()
 }
 g.restore()
}
// Five by five tiles, top row first. Loaded only in thermal comparisons. The
// inlined image payload keeps file:// replay usable without a server or CORS.
const cache=new Map(),pending=new Set(),failed=new Set(),requested=[];
let active='';
function unload(){
 while(cache.size>3){
  const drop=Array.from(cache.keys()).find(k=>k!==active);if(!drop)break;
  cache.get(drop).dispose();cache.delete(drop)
 }
}
function finish(key,ok){
 pending.delete(key);
 if(!ok)failed.add(key);
 if(active===key)U.player?.request();
 pump()
}
window.thermalTiles=(key,data)=>{
 if(!pending.has(key))return;
 const image=new Image();
 image.onload=()=>{
  const tex=new T.Texture(image);
  tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  cache.set(key,tex);unload();finish(key,true)
 };
 image.onerror=()=>finish(key,false);
 image.src='data:image/webp;base64,'+data
};
function pump(){
 while(pending.size<2&&requested.length){
  const key=requested.shift();
  if(cache.has(key)||pending.has(key)||failed.has(key))continue;
  pending.add(key);const tag=document.createElement('script');tag.async=true;
  tag.onload=()=>tag.remove();tag.onerror=()=>{tag.remove();finish(key,false)};
  tag.src='data/thermal/'+key+'.js';document.head.appendChild(tag)
 }
}
function tile(s){
 const i=s.row[6],j=Math.floor(i/25),key=s.id+'-'+j;
 active=key;requested.length=0;requested.push(key);
 const offset=U.player?.state.reverse?-1:1;
 if(j+offset>=0&&(j+offset)*25<s.data.indices.length)requested.push(s.id+'-'+(j+offset));
 pump();
 let result=cache.get(key);
 if(result){cache.delete(key);cache.set(key,result)}
 return result
}
function thermalMesh(ctx,parent){
 const uniforms={boost:{value:0},pic:{value:null},orient:{value:new T.Matrix3()},focus:{value:new T.Vector2()},cell:{value:new T.Vector2()},eye:{value:new T.Vector3(...cam)}};
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms,
  vertexShader:`varying vec3 pos;
  void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 pos;
    uniform mat3 orient;
    uniform vec3 eye;
    uniform float boost;
    uniform vec2 focus,cell;
    uniform sampler2D pic;
    void main(){
      vec3 a=orient*(pos-eye);
      vec2 uv=(vec2(234.,231.)-focus*a.xy/a.z)/vec2(470.,460.);
      vec2 k=min(uv,1.-uv);
      float edge=smoothstep(.003,.037,min(k.x,k.y));
      if(edge<=0.)discard;
      vec3 rgb=texture2D(pic,(cell+uv)/5.).rgb;
      float warm=smoothstep(.525,.89,rgb.r);
      float alpha=edge*(.18+.69*warm)*smoothstep(.305,.42,rgb.r);
      if(boost>.5){
        float r=smoothstep(.358,.528,rgb.r);
        alpha=.89*edge*smoothstep(.27,.34,rgb.r);
        rgb=vec3(.06+.94*r);
      }
      if(alpha<.01)discard;
      gl_FragColor=vec4(rgb,alpha);
    }`});
 const boxes=new T.Group();parent.add(boxes);
 for(let d of [3,0,-3]){
  const [x,y,z]=src.streak;
  const ring=[[-1.7,-.75],[1.7,-.75],[1.7,.75],[-1.7,.75]].map(([u,v])=>new T.Vector3(x+.39,y+u,z+d+v));
  let frame=new T.LineLoop(new T.BufferGeometry().setFromPoints(ring),new T.LineBasicMaterial({color:d?0x89ffdf:0xffc74c,toneMapped:false}));
  frame.renderOrder=40;boxes.add(frame)
 }
 const meshes=[1,2].map((tower)=>{
  const [x,y]=SITE.centre[tower],v=[],index=[],L=H+.34,m=H-SITE.corner*.55;
  // The clipped corner receives the same perspective as the adjacent faces.
  for(let [a,b,c,d] of [[L,-m,L,m],[L,m,m,L],[m,L,-m,L]]){
   const k=v.length/3;
   v.push(x+a,y+b,161,x+c,y+d,161,x+c,y+d,SITE.roof[tower],x+a,y+b,SITE.roof[tower]);
   index.push(k,k+1,k+2,k,k+2,k+3)
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(v,3));geom.setIndex(index);
  const mesh=new T.Mesh(geom,mat);mesh.visible=false;mesh.renderOrder=37;parent.add(mesh);return mesh
 });
 return (s,on)=>{
  for(let q of meshes)q.visible=false;
  ctx.thermalState='';ctx.irCurrent=s;boxes.visible=false;
  if(!on||!s?.row)return;
  const tex=tile(s);
  if(!tex){ctx.thermalState=failed.has(active)?'unavailable':'loading';return}
  uniforms.pic.value=tex;uniforms.boost.value=ctx.options.irBoost?1:0;
  const j=s.row[6]%25;
  uniforms.cell.value.set(j%5,Math.floor(j/5));uniforms.orient.value.set(...axes(s.row).flat());
  uniforms.focus.value.set(s.row[4]*462,s.row[5]*462);
  meshes[+s.south].visible=true;
  boxes.visible=!!(s.dim&&ctx.options.irGrid&&U.player.state.camera==='irBand'&&document.getElementById('overlay').classList.contains('active'));
  ctx.thermalState='ready'
 }
}
function vent(parent){
 const group=new T.Group();parent.add(group);
 const {rgba,limits:[l,r,b,t,w,h]}=src.median;
 const tex=new T.DataTexture(Uint8Array.from(atob(rgba),v=>v.charCodeAt(0)),w,h,T.RGBAFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 let plane=new T.PlaneGeometry(r-l,t-b);plane.rotateX(Math.PI/2);plane.rotateZ(Math.PI);
 const patch=new T.Mesh(plane,new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false}));
 patch.position.set((l+r)/2,src.spot[1]+.35,(t+b)/2);patch.renderOrder=37;group.add(patch);
 const points=src.louver.map(v=>new T.Vector3(v[0],v[1]+.48,v[2]));
 const outline=new T.LineLoop(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x89ffda,toneMapped:false}));
 outline.renderOrder=38;group.add(outline);
 return (on,still)=>{group.visible=on;patch.visible=still}
}
Object.assign(U,{thermalMesh,vent,irNow:info,irGrade:(id,n)=>grades[frames[id]?.poses[n]?.[0]||0],guideImage,irProject:project})
})(SiteStudy);

((U)=>{
'use strict';
const {$,esc,link}=U.ui;
function irMenu({go,act,player}){
 const c5='R3154',c6='R3155',jump=(id,n,cam='match',grid=true)=>{
  go(U.sourceTime(U.recordings[id],n),cam,.25,id,n,false,{irProject:true,irGrid:grid,irClear:true,irBoost:cam==='irBand',thermal:true})
 };
 const loop=(id,f,g,cam,grid=true)=>{
  jump(id,f,cam,grid);
  player.setLoop(U.sourceTime(U.recordings[id],f),U.sourceTime(U.recordings[id],g+.46));player.play()
 };
 return `<h3 id="southIrHeading">South Tower · North wall</h3>
 <p>A smaller bright area lies under the main return, near an exhaust louver on floors 75–76. It appears on five passes. The camera shows a signal here. It does not establish open flames or whether the fans were running.</p>
 <div class="studyActions">`+
 act('Look at the louver',()=>jump(c6,821,'irVent'),'Tape 6 · f 821 · close view','hot')+
 act('Follow the pan',()=>loop(c6,795,829,'match'),'Tape 6 · 0.25× · loop')+
 act('Earlier view',()=>jump(c5,445),'Tape 5 · f 445 · from the street')+
 act('Face the north wall',()=>jump(c5,1440,'irSouth'),'Tape 5 · f 1440 · WTC 2')+
 `</div><p>Gold marks the smaller signal. The four-sided guide spans columns 242–258 and both mechanical floors. The projected centre falls near column 246 on floor 76. Shifting the reference at the upper edge by a floor can move the estimate by about a floor.</p>
 <h3 id="irLevelsHeading">Project the recordings</h3>
 <p><b>On wall</b> puts the recorded screen colours on the building as the tape plays. Drag to orbit. <b>Follow</b> returns to the camera. <b>Levels</b> adds an approximate floor grid to the recording. <b>Detail</b> stretches the red channel in grey to reveal weaker contrast. <b>Smoke</b> restores the model’s airborne layers.</p>
 <div class="studyActions">`+
 act('North · Lower patch',()=>jump(c5,53),'Tape 5 · f 53 · follows the patch')+
 act('North · Upper region',()=>jump(c5,135),'Tape 5 · f 135 · upper guide')+
 act('North · Faint streak',()=>jump(c6,191,'irBand'),'Tape 6 · f 191 · red channel')+
 act('South · Whole view',()=>jump(c6,884),'Tape 6 · f 884 · WTC 2')+
 act('Watch both towers',()=>loop(c5,73,520,'match',false),'Tape 5 · upper views')+
 act('Follow the lower patch',()=>loop(c5,593,710,'match',false),'Tape 5 · follows the patch')+
 `</div><p>There are 1,595 frames with a guide. The North Tower lower views use the patch itself as an anchor. The upper views depend on the assumed height of a bright edge. During gaps only the framing moves. Smoke in front of a wall can look like heating of the wall in this projection.</p>
 <p>In the North Tower grid, three boxes compare a faint streak near floor 75 with areas above and below it. The middle box has more red on the display in 599 of 608 usable pictures. The values beside <b>R</b> give the mean red channel on a scale of 0–255. The comparison measures contrast only.</p>
 <div class="dayLinks">`+link('docs/infrared.html#south','South Tower study')+link('data/infrared-wtc2.csv','370 centres')+link('data/infrared-faint-band.csv','Faint band')+link('data/infrared-camera.csv','Camera guides')+'</div>'
}
function irTools(player,open,place){
 const {state:s,view,app}=player,o=app.opt;
 const bar=document.createElement('div'),vent=document.createElement('button'),band=document.createElement('button');
 const world=$('world');
 const samples=[0,1,2].map((i)=>{
  const b=document.createElement('button');b.className='irSample'+(i===1?' irSampleCore':'');b.type='button';b.hidden=true;
  b.setAttribute('aria-haspopup','dialog');b.onclick=()=>details('irLevelsHeading');world.append(b);return b
 });
 bar.id='irPlate';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','Thermal projection controls');
 bar.innerHTML='<button id="irGrade" aria-haspopup="dialog"></button><button id="irFollow" title="Follow the estimated camera pan">Follow</button><button id="irPaint" title="Toggle the recording on the 3D surfaces">On wall</button><button id="irGrid" title="Show estimated floor lines on the tape">Levels</button><button id="irBoost" title="Display red-channel contrast in grey">Detail</button><button id="irAir" title="Show the reconstruction’s simulated smoke and flames">Smoke</button>';
 vent.id='ventMark';band.id='bandMark';vent.innerHTML='<b>IR</b> <span>Louvers · F75–76</span>';band.textContent='Faint band';
 vent.title='Signal at the north-wall ventilation louvers on WTC 2';band.title='Compare a faint line above the lower feature on WTC 1';
 for(let b of [vent,band]){b.type='button';b.hidden=true;b.setAttribute('aria-haspopup','dialog')}
 world.append(bar,vent,band);
 const read=$('irGrade'),boost=$('irBoost'),follow=$('irFollow'),paint=$('irPaint'),grid=$('irGrid'),air=$('irAir');
 const details=(target='')=>{
  open('ir');
  if(target){const block=$(target);if(block)block.scrollIntoView({block:'start'})}
 };
 read.onclick=()=>details(app.ctx.irCurrent?.south?'southIrHeading':'');
 vent.onclick=()=>details('southIrHeading');band.onclick=()=>details('irLevelsHeading');
 follow.onclick=()=>{
  const c=player.compare.current;if(!c)return;
  if(s.camera==='match'){view.zoom(1);player.camera('custom')}
  else player.camera('match',null,c.id)
 };
 paint.onclick=()=>player.change('irProject',!o.irProject);
 grid.onclick=()=>{
  if(!o.irGrid&&!$('overlay').classList.contains('active'))$('overlay').click();
  player.change('irGrid',!o.irGrid)
 };
 boost.onclick=()=>{if(!o.irProject)player.change('irProject',true);player.change('irBoost',!o.irBoost)};
 air.onclick=()=>player.change('irClear',!o.irClear);
 const active=(b,v)=>{if(b.getAttribute('aria-pressed')!==String(v))b.setAttribute('aria-pressed',String(v))};
 let old='';
 return (t,visible)=>{
  const q=app.ctx.irCurrent,show=!!(visible&&q);
  if(show===bar.hidden){bar.hidden=!show;world.classList.toggle('inTherm',show)}
  vent.hidden=band.hidden=true;samples.forEach(b=>{b.hidden=true});
  if(!visible||U.rayView(s.camera))return;
  const [w,h]=view.dims;
  if((q?.south&&q.vent||!q&&['irVent','irSouth'].includes(s.camera))&&app.camera.position.y>IRGUIDE.spot[1]){
   place(vent,IRGUIDE.spot,w,h,Math.max(14,.048*h),-Math.max(33,h*.092))
  }
  if(q?.kind===1&&q.dim&&o.irGrid&&o.irProject&&$('overlay').classList.contains('active')&&app.camera.position.x>31.8&&w>288&&s.camera!=='irLow'){
   if(s.camera==='irBand'&&app.ctx.thermalState==='ready'){
    samples.forEach((b,i)=>{
     const value=q.dim[3+i].toFixed(1),pt=IRGUIDE.streak.slice();pt[1]+=1.7;pt[2]+=3*(1-i);
     b.textContent='R '+value;
     b.title=['Upper reference','Middle strip','Lower reference'][i]+' · mean red channel out of 255. Select for details.';
     place(b,pt,w,h,7,-12)
    })
   }else place(band,IRGUIDE.streak,w,h,30,-Math.max(36,h*.113))
  }
  if(!show)return;
  active(boost,o.irBoost&&o.irProject);active(follow,s.camera==='match');active(paint,o.irProject);active(grid,o.irGrid&&$('overlay').classList.contains('active'));active(air,!o.irClear);
  let txt=o.irProject?(!q.row?'Pan · gap':app.ctx.thermalState==='unavailable'?'No image':app.ctx.thermalState==='loading'?'Loading…':o.irBoost?'Red channel':q.kind===1?'WTC 1 · Patch':q.kind===2?'WTC 2 · Edge':q.kind===3?'WTC 1 · Edge':'WTC 1 · Est.'):'Composite';
  if(old!==txt){
   old=txt;read.textContent=txt;read.title=q.why+'. Open the infrared study.'
  }
 }
}
Object.assign(U,{irTools,irMenu})
})(SiteStudy);
