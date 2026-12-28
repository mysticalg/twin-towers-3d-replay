/* Live thematic views for the free 3D camera. Draw at projected model
   coordinates, including through walls. Never rewrite the layer switches. */
((U)=>{
'use strict';
const {S,clock,C1,C2,E7,fireData:F,egressStudy:E,sevenStudy:W}=U;
const {min,max,abs,round}=Math;
const roleGroup=a=>a.role===0||a.role===7?0:a.responder||a.role>=4&&a.role<=6?1:2;
const modes=[
 ['scene','cube','Scene','Return to the ordinary 3D scene'],
 ['people','crowd','People','Inspect people and responders through walls'],
 ['fire','flame','Fire','Show window fire and charted interior heat'],
 ['damage','fracture','Damage','Show façade openings and calculated structural damage']
];
const keys={
 people:[['Civilians','#8febf6'],['Responders','#ffb343'],['Staff','#c0a1ff']],
 fire:[['Warm','#ffd665'],['Hot','#ff693c'],['Window fire','#ff98bb']],
 damage:[['Opening','#ff6b59'],['Core','#ffc652'],['Slab','#bcafff'],['WTC 7','#84f0dd']]
};
const notes={
 people:'Simulation · Select a dot to inspect',
 fire:'Floor estimates and window reports',
 damage:'Impact openings, calculated damage and WTC 7 zones'
};
const towerFire=(w,t,o,mark)=>{
 const {at,fail}=clock[w];
 if(t<at||t>=fail)return;
 const c=U.heatCase(w,o),[cx,cy]=S.centre[w],levels=S.z[w];
 if(t>=at+900){
  const n=INTERIOR.n,step=4,side=2*S.half/n;
  for(const f of U.heatLevels(w)){
   const q=F.fieldAt(c,f,t,o.floorBlend,false);if(!q.a)continue;
   const a=F.getField(q.a),b=F.getField(q.b),z=levels[f+1]-.4;
   // Match the warm / hot bands in the floor inspector. Sample each cell
   // near its centre and use the same north-up chart orientation.
   for(let j=step/2;j<n;j+=step){
    for(let i=step/2;i<n;i+=step){
     const k=i+j*n,h=round(a[k]+(b[k]-a[k])*q.x);
     if(h>=132)mark(h>=176?1:0,cx+(i-n/2)*side,cy-(j-n/2)*side,z,side*step*.78)
    }
   }
  }
 }
 for(let face=0;face<4;face++){
  const src=U.openings.sources[w][face],frame=U.openings.at(w,face,t);
  if(!frame)continue;
  for(let j=0;j<frame.fire.length;j++){
   if(frame.fire[j]<2||frame.fire[j]>4)continue;
   const f=src.levels[Math.floor(j/58)],bay=j%58+1;
   mark(2,...U.wall(w,face,(bay-29.5)*1.016,levels[f]+1.91,.32),.87)
  }
 }
};
function sevenFire(t,mark){
 if(t<43380||t>=E7)return;
 for(const face of ['E','N','W']){
  const v=W.between(face,t),mods=W.modules[face];
  for(let f=6;f<=29;f++){
   for(let i=0;i<SEVEN.names[face].length;i++){
    const hot=f<=15&&v.w?W.stateAt(face,f,i,v)[1]:0;
    if(hot<.34&&W.glimpse(face,f,i,t)<.12)continue;
    mark(2,...W.point(face,mods[i],(W.z[f]+W.z[f+1])*.5,.3),1.21)
   }
  }
 }
}
function towerDamage(w,t,o,mark,outline){
 const {at,fail,entry,face}=clock[w];
 if(t<at||t>=fail)return;
 const [cx,cy]=S.centre[w],z=S.z[w],c=U.heatCase(w,o),caseRows=INSIDE.core[c].floors;
 const r=U.outlines[w],scale=1.016/r.p;
 outline(r.outline.map(([x,y])=>U.wall(w,face,(r.cx-x)*scale,z[entry]+(r.cy-y)*scale,.13)));
 for(const [f,rows]of Object.entries(caseRows)){
  for(const [id,x,y]of S.cores[w]){
   const level=rows[id]?.[0];if(!level)continue;
   const start=z[+f],stop=z[+f+1];
   for(let j=0;j<4;j++)mark(1,cx+x,cy+y,start+(stop-start)*(j+.5)/4,.47+.095*level)
  }
 }
 const n=SLAB.n,unit=2*S.half/n;
 for(const f of U.heatLevels(w)){
  const a=F.slabFor(c,f);if(!a)continue;
  for(let j=1;j<n;j+=3)for(let i=1;i<n;i+=3){
   // 3 = ambiguous, 4 = no coverage. Only plot cells meeting the criterion.
   if(a[j*n+i]!==2)continue;
   mark(2,cx+(i+.5-n/2)*unit,cy-(j+.5-n/2)*unit,z[f],unit*2.06)
  }
 }
}
function sevenDamage(t,mark){
 if(t<C1+8||t>=E7)return;
 for(const face of ['S','W']){
  for(let f=1;f<W.z.length-1;f++){
   for(const u of W.modules[face]){
    if(!['Y','O','R'].includes(W.damage(face,f,u)))continue;
    mark(3,...W.point(face,u,(W.z[f]+W.z[f+1])/2,.2),1.15)
   }
  }
 }
}
function population(t,mark){
 const life=E.build().morning,q={};
 for(const a of life.people){
  if(t<a.at||t>=a.end||!E.state(a,t,q,true))continue;
  const k=roleGroup(a);
  mark(k,q.x,q.y,q.z+.93,.3,a)
 }
}
function setup(player){
 const {$,ico}=U.ui,{state:s,view,app}=player,world=$('world');
 const menu=document.createElement('div'),legend=document.createElement('section'),canvas=document.createElement('canvas');
 menu.id='mapViews';legend.id='viewKey';canvas.id='viewLayer';canvas.setAttribute('aria-hidden','true');
 menu.setAttribute('role','group');menu.setAttribute('aria-label','Replay overlays');
 menu.innerHTML=modes.map(([id,shape,name,title])=>'<button data-map="'+id+'" title="'+title+'" aria-label="'+name+' view" aria-pressed="'+(id==='scene')+'">'+ico(shape)+'<span>'+name+'</span></button>').join('');
 world.append(menu,legend);$('space').after(canvas);
 const short=document.createElement('button'),clockBox=$('clockBlock');
 short.id='clockTools';short.innerHTML=ico('down');short.title='People and day shortcuts';
 short.setAttribute('aria-label','People and day shortcuts');short.setAttribute('aria-controls','operations');
 $('timeButton').after(short);
 const fold=on=>{
  short.setAttribute('aria-pressed',String(on));clockBox.classList.toggle('showOps',on)
 };
 fold(false);
 short.onclick=()=>fold(!clockBox.classList.contains('showOps'));
 document.addEventListener('pointerdown',e=>{
  if(clockBox.classList.contains('showOps')&&!clockBox.contains(e.target))fold(false)
 },true);
 clockBox.addEventListener('click',e=>{if(e.target.closest('#operations button,#dayNote,#peopleBadge'))fold(false)});
 let mode='scene',mask=15,cache='',last='',frame=null,used=0;
 let Wd=0,Ht=0,ratio=1,sc=0,proj=null,bounds=null;
 const matrix=new U.T.Matrix4(),dots=[[],[],[],[]],actors=[],areas=[],ctx=canvas.getContext('2d');
 const ready=()=>s.mode==='replay'&&s.scene==='replay'&&!player.compare?.current&&!player.egress?.enabled&&!player.ground?.enabled&&!player.landings?.enabled&&!player.fire&&!player.walk?.active&&!player.steel?.enabled&&!view.fitted;
 const visible=()=>mode!=='scene'&&ready();
 const allow=a=>!!(mask&1<<roleGroup(a));
 let stage=null;
 app.ctx.inspectFloor=t=>{
  app.ctx.showStreetActor=mode==='people'&&ready()?allow:null;
  if(!app.ctx.showStreetActor||view.view[5]>32||!app.opt.towers||!app.opt.windowPeople)return null;
  const eye=app.camera.position;
  if(eye.z<0||eye.z>420)return null;
  stage??=U.walkSpace.stage(app.ctx);
  const a=player.simCard?.selected,q=a&&E.state(a,t,{},true);
  // Stay on the target's landing when the camera crosses the ceiling.
  const near=q&&!q.p.street&&view.view[5]<14&&
   Math.hypot(q.x-view.view[0],q.y-view.view[1],q.z+1-view.view[2])<3;
  const room=near?stage.room(q.x,q.y,q.z+.65,t):stage.room(eye.x,eye.y,eye.z,t);
  if(!room)return null;
  return {...room,allowSim:allow,target:near&&a.w===room.w?q:null}
 };
 function drawKey(){
  if(mode==='scene'){legend.replaceChildren();return}
  legend.setAttribute('aria-label',mode+' legend');
  legend.innerHTML='<div class="keyRows">'+keys[mode].map(([n,c],i)=>'<button style="--key:'+c+'" data-series="'+i+'" title="Show or hide '+n.toLowerCase()+'" aria-pressed="'+!!(mask&1<<i)+'">'+n+'</button>').join('')+'</div><div class="keyText"><span id="viewNote"></span><button id="viewFind" title="Frame the active overlay">'+ico('target')+'Locate</button></div>';
  $('viewFind').onclick=locate;last='';
  if(mode==='damage'&&player.steel){
   const trace=document.createElement('button');trace.id='viewTrace';trace.innerHTML=ico('path')+'Trace debris';
   trace.onclick=()=>player.steel.open();legend.append(trace)
  }
 }
 function set(id,bits=15){
  if(!modes.some(row=>row[0]===id))return;
  if(mode==='people'&&id!==mode&&player.simCard?.selected)player.simCard.dismiss();
  mode=id;mask=(bits&(id==='damage'?15:7))||(id==='damage'?15:7);cache='';frame=null;used=0;
  for(const button of menu.children)button.setAttribute('aria-pressed',String(button.dataset.map===id));
  drawKey();sync();player.request()
 }
 function sync(){
  const ok=ready(),on=ok&&mode!=='scene';
  menu.hidden=!ok;legend.hidden=canvas.hidden=!on;world.classList.toggle('mapMode',on);
  world.classList.toggle('figureView',on&&mode==='people'&&!!app.ctx.actorRoom);
  if(!on)used=0;
  return on
 }
 function mark(k,x,y,z,r,a=null){
  if(!(mask&1<<k)||!Number.isFinite(x+y+z))return;
  const g=frame.group[k];g.push(x,y,z,r);
  if(a)frame.people[k].push(a);
  const b=frame.bounds;
  if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(z<b[2])b[2]=z;
  if(x>b[3])b[3]=x;if(y>b[4])b[4]=y;if(z>b[5])b[5]=z
 }
 function outline(vertices){
  if(!(mask&1))return;
  frame.walls.push(vertices);for(const v of vertices)mark(0,...v,.35)
 }
 function collect(t){
  const o=app.opt;
  const near=mode==='people'&&app.ctx.actorRoom;
  const key=[mode,mask,near?near.w*128+near.f:0,o.streetPeople,o.streetContext,o.altNorth,o.altSouth,o.floorBlend,
   mode==='damage'?[+(t>=U.A1),+(t>=U.A2),+(t>=C2),+(t>=C1),+(t>=C1+8),+(t>=E7)].join(''):
   s.playing?Math.floor(t*(mode==='people'?15:4)):t].join('|');
  if(!near&&key===cache&&frame)return frame;
  if(!frame)frame={group:[[],[],[],[]],people:[[],[],[],[]],walls:[]};
  for(const set of [frame.group,frame.people])for(const arr of set)arr.length=0;
  frame.walls.length=0;frame.bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  if(mode==='people'){
   if(near){
    for(const source of [app.ctx.roomActors,app.ctx.sills]){
     const row=source?.info?.spots||[];
     for(let i=0;i<row.length;i+=4){
      const a=row[i];
      mark(roleGroup(a),row[i+1],row[i+2],row[i+3]+1.93,.049,a)
     }
    }
   }else population(t,mark);
   // Include all active street routes, even when the camera currently faces
   // away from them. The visible mesh list is culled on every camera move.
   if(!near&&o.streetPeople&&o.streetContext&&app.ctx.street){
    const q={};
    for(const a of app.ctx.street.routes().bins.get(Math.floor(t/30))||[]){
     if(a.extra&&E.current(a,t)?.street&&E.state(a,t,q))mark(roleGroup(a),q.x,q.y,q.z+.99,.3,a)
    }
   }
  }else if(mode==='fire'){
   towerFire(1,t,o,mark);towerFire(2,t,o,mark);sevenFire(t,mark)
  }else if(mode==='damage'){
   towerDamage(1,t,o,mark,outline);towerDamage(2,t,o,mark,outline);sevenDamage(t,mark)
  }
  cache=key;return frame
 }
 function locate(){
  if(!bounds||!isFinite(bounds[0]))return;
  const [ax,ay,az,bx,by,bz]=bounds,v=view.view,heading=v[3];
  const dz=bz-az,across=Math.hypot(bx-ax,by-ay);
  const span=max(21,1.4*dz,min(1,Ht/Wd)*across*(Wd<660?1.52:2.17),across*.75);
  player.simCard?.pan();
  player.camera('custom',[(ax+bx)/2,(ay+by)/2,(az+bz)/2,heading,dz<90?20:9,span,30])
 }
 function addDots(rows,items,out,people){
  const m=proj,w=Wd/2,h=Ht/2;
  for(let i=0;i<rows.length;i+=4){
   const x=rows[i],y=rows[i+1],z=rows[i+2];
   const den=m[3]*x+m[7]*y+m[11]*z+m[15];
   if(den<=0)continue;
   const sx=m[0]*x+m[4]*y+m[8]*z+m[12];if(abs(sx)>den*1.015)continue;
   const sy=m[1]*x+m[5]*y+m[9]*z+m[13];if(abs(sy)>den*1.015)continue;
   const depth=m[2]*x+m[6]*y+m[10]*z+m[14];if(abs(depth)>den)continue;
   const px=(1+sx/den)*w,py=(1-sy/den)*h,r=U.clamp(rows[i+3]*sc/den,people?1.4:1.64,people?5.5:21);
   out.push(px,py,r);
   if(people){
    const j=4*used++;areas[j]=px;areas[j+1]=py;areas[j+2]=depth/den;areas[j+3]=r;actors[j/4]=items[i/4]
   }
  }
 }
 function paint(people){
  let total=0;
  for(const k of mode==='damage'?[2,1,3,0]:[0,1,2]){
   const out=dots[k];out.length=0;
   addDots(frame.group[k],frame.people[k],out,people);
   if(!out.length)continue;
   total+=out.length/3;
   ctx.globalAlpha=people?(k===0?.80:.99):mode==='damage'?.8:k===2?.98:.6;
   ctx.fillStyle=keys[mode][k][1];
   ctx.beginPath();
   for(let i=0;i<out.length;i+=3){
    const x=out[i],y=out[i+1],r=out[i+2];
    if(r<=1.7){ctx.rect(x-r,y-r,2*r,2*r);continue}
    ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2)
   }
   ctx.fill()
  }
  for(const wall of frame.walls){
   ctx.beginPath();let good=true;
   for(const p of wall){
    const [x,y,z]=view.project(p);
    if(z>1||z< -1){good=false;break}
    ctx.lineTo(x,y)
   }
   if(!good)continue;
   ctx.closePath();ctx.globalAlpha=.46;ctx.fillStyle=keys.damage[0][1];ctx.fill();
   ctx.globalAlpha=.98;ctx.strokeStyle='#ffd2b2';ctx.lineWidth=1.55;ctx.stroke()
  }
  return total
 }
 function after(t){
  if(!sync())return;
  [Wd,Ht]=view.dims;
  if(!Wd||!Ht)return;
  ratio=min(1.5,window.devicePixelRatio||1);
  if(canvas.width!==round(Wd*ratio)||canvas.height!==round(Ht*ratio)){
   canvas.width=round(Wd*ratio);canvas.height=round(Ht*ratio)
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,Wd,Ht);
  const cam=app.camera;
  proj=matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements;
  sc=Ht*cam.projectionMatrix.elements[5]*.5;
  const data=collect(t);bounds=data.bounds;used=0;
  const total=paint(mode==='people');
  const empty=!Number.isFinite(bounds[0]);
  let note=empty?(mode==='people'?'No matching routes at this time':mode==='fire'?'No fire marks at this time':'No damage marks at this time'):
    total?notes[mode]:'Outside the current view';
  if(mode==='people'&&app.ctx.actorRoom)note=total?app.ctx.actorRoom.target?'Cutaway to the selected person':'Select a person to inspect their route':'No visible people on this floor';
  if(note!==last){
   $('viewNote').textContent=last=note;$('viewFind').hidden=empty||player.walk?.active
  }
 }
 function pick(x,y){
  if(mode!=='people'||!visible())return null;
  let hit=null,score=Infinity;
  for(let i=0;i<used;i++){
   const j=i*4,dx=x-areas[j],dy=y-areas[j+1],d=dx*dx+dy*dy;
   if(d>max(9,areas[j+3]*2)**2)continue;
   const rank=d+.002*areas[j+2];
   if(rank<score){score=rank;hit=actors[i]}
  }
  return hit
 }
 menu.onclick=e=>{
  const b=e.target.closest('[data-map]');if(!b)return;
  set(b.dataset.map===mode?'scene':b.dataset.map)
 };
 legend.addEventListener('click',e=>{
  const b=e.target.closest('[data-series]');if(!b)return;
  const id=1<<+b.dataset.series,valid=(1<<keys[mode].length)-1;
  mask=(mask^id)&valid||valid;
  if(mode==='people'&&player.simCard?.selected&&!allow(player.simCard.selected))player.simCard.dismiss();
  for(const item of legend.querySelectorAll('[data-series]'))item.setAttribute('aria-pressed',String(!!(mask&1<<+item.dataset.series)));
  cache='';player.request()
 });
 sync();
 return {set,after,pick,get mode(){return mode},get bits(){return mask},
  store(v){if(visible()){v.set('overlay',mode);if(mask!==(mode==='damage'?15:7))v.set('series',mask)}},
  restore(v){if(v.has('overlay'))set(v.get('overlay'),Number(v.get('series'))||15)}
 }
}
U.lenses=setup
})(SiteStudy);
