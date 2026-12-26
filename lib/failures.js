/* Time-resolved 3D floor study. Synced to the replay except for explicit
   subsystem snapshots beyond collapse. All values refer to model contours. */
((U)=>{
'use strict';
const {S,H,T,clock,hm,clamp,mix,mn,mx,abs,sin,cos,rad,mod}=U,F=U.bending;
const {floorSet,stage,extreme,atIndex,read,signed,short,colors,aspect}=F;
const $=id=>document.getElementById(id),all=(sel,el=document)=>[...el.querySelectorAll(sel)];
const text=(id,v)=>{let a=$(id);if(a&&a.textContent!==v)a.textContent=v};
const active=(b,flag)=>{b.classList.toggle('active',!!flag);b.setAttribute('aria-pressed',String(!!flag))};
const refLink=(id,page,txt)=>'<a target="_blank" rel="noopener" href="https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id='+id+'#page='+page+'">'+txt+' ↗</a>';
const names={section:'Section',orbit:'Whole floor',inside:'Inside 3D',stack:'Stack',core:'Core',wall:'Wall evidence'};
const setkey=(list,s)=>list.map(([id,title])=>'<button data-'+s+'="'+id+'">'+title+'</button>').join('');
const sourceFig=b=>b?refLink(b.subs?101043:101366,b.p,'Fig. '+b.fig+' · +'+b.t+' min'):'';
const prompt=(id,title)=>'<label><input type="checkbox" id="sf'+id+'"><span>'+title+'</span></label>';
const ticks={1:[0,10,30,50,60,80,90,100],2:[0,10,20,30,40,50,60]};
const choice=c=>c+'i · '+('AC'.includes(c)?'base':'more severe');
const systemTime=minute=>Math.floor(minute)+(Math.floor((minute%1)*60+.0001)?'m '+String(Math.floor((minute%1)*60+.0001)).padStart(2,'0')+'s':' min');
const sourceInfo={
 A:'The Ai floor study reports no complete separation from the outside wall. It does predict local failures of diagonals and gusset plates.',
 B:'Bi uses the Ai impact case with the Bi temperature field. The floor 98 study places the start of south seat failures between +80 and +90 min. The global inputs also mark some floor 97 losses in that interval.',
 C:'The Ci study places loss of vertical support on the east side of floors 82 and 83 at 50 minutes. The earlier and later contours show different sag patterns.',
 D:'In Di the large drop at 81 is near the southeast impact damage. The floor calculation identifies one truss walking off an exterior seat at column 357. The global model imposed more disconnections.'
};
function layout(){
 let root=document.createElement('section');root.id='sfOverlay';
 root.innerHTML=`<div class="sfHead">
  <div id="sfMain"><div id="sfTime"></div><strong id="sfName"></strong></div>
  <div class="sfView">`+setkey(Object.entries(names),'sfmode')+`</div>
 </div>
 <div class="sfSub"><span id="sfState"></span><button id="sfFit">Reset view</button></div>
 <canvas id="sfMeasure" aria-hidden="true"></canvas>
 <div id="sfTags"></div>
 <div class="sfWalk" id="sfWalk" hidden>
  <div>`+setkey([['-1,0','←'],['0,1','↑'],['0,-1','↓'],['1,0','→']],'sfmove')+`</div>
  <span>W A S D · Drag to look</span>
 </div>
 <div id="sfLegend"><div id="sfReadout"><span>Largest drop</span><b id="sfValue"></b></div>
 <div id="sfScale"><div><span>Level</span><span id="sfScaleEnd"></span></div><div class="sfGradient"></div></div>
 <button id="sfTarget" title="Move the cut through the lowest point on this floor">Find low point</button>
 </div>`;
 $('world').appendChild(root);$('world').classList.add('failureView');
 $('page').innerHTML=`<div class="body" id="sfBody">
  <div class="sfGroup" id="sfTowers">`+setkey([[1,'North Tower'],[2,'South Tower']],'sftower')+`</div>
  <div class="sfGroup" id="sfFloors"></div>
  <div class="sfGroup sfOptions"><select aria-label="Full-floor simulation case" id="sfCase"></select><button id="sfPlay">Play 60×</button></div>
  <div class="sfLine"><b>Minutes after impact</b><span id="sfMinute"></span></div>
  <div class="sfGroup sfBeats" id="sfBeats"></div>
  <input id="sfScrub" aria-label="Move along the floor study, in minutes after impact" type="range" min="0" max="100" step="0.0166666666667">
  <div id="sfSource"></div>
  <div id="sfSlice">
   <div class="sfLine"><b>Cut through the floor</b><div class="sfGroup sfAxis">`+setkey([[0,'E–W'],[1,'N–S']],'sfaxis')+`</div></div>
   <input id="sfCross" aria-label="Position of the cut in metres" type="range" min="-31" max="31" step=".1">
  </div>
  <div class="sfLine sfMode" id="sfMode"><b>Vertical scale</b><div class="sfGroup">`+setkey([[1,'1×'],[2,'2×'],[5,'5×']],'sfzoom')+`</div></div>
  <div class="sfArea"><button id="sfMapBtn" title="Choose a point on the floor. Shift-click to look toward it inside."><canvas width="400" height="400" id="sfMap"></canvas></button>
   <div class="sfList"><b>Plan north ↑</b><span id="sfSpot"></span><button id="sfInspect">Go underneath</button><button id="sfFire">See fires here</button></div>
  </div>
  <div class="sfChecks">`+
   [['Blend','Interpolate'],['ShowBasis','Level line'],['Frame','Trusses'],['Deck','Slab'],['Columns','Columns'],['ShowStatus','Supports'],['Tint','Drop colours'],['ShowHeat','Gas map'],['Spacing','Separate floors']].map(a=>prompt(...a)).join('')+
  `</div>
  <section id="sfHelp">
   <div class="sfLine"><b>Support conditions</b><span id="sfStamp"></span></div>
   <div class="sfGroup" id="sfPhase">`+setkey([[0,'By time'],[1,'Final floor study']],'sfphase')+`</div>
   <div id="sfRows"></div>
   <p id="sfConditions"></p>
   <div id="sfResult"></div>
  </section>
  <section class="sfEvidence">
   <div class="sfLine"><b>What the photographs show</b></div>
   <p id="sfObserved"></p>
   <div id="sfObsButtons" class="sfGroup"></div>
  </section>
  <section class="sfEvidence">
   <p><a target="_blank" href="docs/interiors.html">Inside the towers · All floor times and sources ↗</a></p>
   <b>How to read the movement</b><p id="sfMethod"></p>
   <p>The slab and trusses follow a surface estimated from signed vertical displacement contours. Truss details, interior framing and the shape between contours are schematic. Dark gaps follow missing lines in the model plans. The unheated floor is the level reference. A local transition follows the modelled support-loss interval on Bi 97–98 and Ci 82–83. Interpolation near these seats is delayed to +80 or +50 min.</p>
   <p>Interpolation is a visual transition. Turning it off holds a published shape until the next chart. Missing times and the first transition from level are uncertain. A coloured support marks a condition across column positions. It does not count individual failures.</p>
   <div id="sfCite"></div>
   <div class="sfCitations"><a href="data/floor-deflection.csv" target="_blank">Displacement index</a><a href="data/floor-wall-connections.csv" target="_blank">Support ranges</a></div>
  </section>
 </div>`;
 return root
}
function failureStudy(player,args={}){
 const {state:s,app}=player,scene=U.makeFloorFailure(),root=layout(),view=app.view;
 const get=k=>args instanceof URLSearchParams?args.get(k):args?.[k];
 const has=k=>get(k)!=null;
 let c=['A','B','C','D'].includes(get('case'))?get('case'):'D',w=F.tower(c);
 let f=floorSet[w].includes(+get('floor'))?+get('floor'):w===1?98:81;
 let mode=Object.hasOwn(names,get('section'))?get('section'):'section';
 let st={c,w,f,mode,zoom:[1,2,5].includes(+get('mag'))?+get('mag'):1,tint:true,deck:true,showBasis:true,showStatus:true,showHeat:false,blend:true,columns:true,frame:true,spacing:false,final:get('support')==='end',cross:0,axis:w===2?0:1,depth:3.26};
 const wall=U.makeWallStudy(player,st,get);
 let live=true,late=false,frozen=0,q=null,low=null,samples,muted=0,point=[0,0],eye=[0,0,0,0,62],apparent=false,detail=null;
 let prev='',mapKey='',stackKey='',drawKey='',modelKey='',status=null,aim=false,ratio=0;
 const minNow=()=>late?60:mn(F.limit(w)-.0005,(s.t-clock[w].at)/60);
 const frame=()=>F.stage(c,f,minNow(),st.blend,true);
 const source=()=>DEFLECTION.fields[c+f];
 const enabled=['blend','showBasis','frame','deck','columns','showStatus','tint','showHeat','spacing'];
 for(let k of enabled)if(has(k))st[k]=get(k)!=='0';
 const step=()=>{prev=mapKey=drawKey='';player.request()};
 const core=U.coreView(player,st,get,(caseKey,fl,z)=>{
  c=caseKey;w=F.tower(c);f=fl;mode=st.mode='section';late=false;
  core.activate(false);wall.activate(false);
  st.axis=w===2?0:1;st.showStatus=st.columns=true;
  loadControls();focus(z);$('sfBody').scrollTop=0
 });
 const track=U.floorHistory(player,st,v=>timeGo(v),(col,p)=>{
  if(col){
   let z=F.xy(c,col,H-1.25),s=F.aspect(c,col);
   st.axis=+('NS'.includes(s));st.showStatus=true;mode=st.mode='section';
   focus(z);controls()
  }else if(p){point=p;mapKey='';step()}
 },()=>setMode('section',point));
 const initial=U.initialDamage.create(st,get,controls,id=>{
  let outer=id<500,[x,y]=outer?F.xy(c,id,H-1):S.cores[w].find(r=>r[0]===id).slice(1);
  st.axis=outer?+('NS'.includes(F.aspect(c,id))):w===2?0:1;
  mode=st.mode='section';st.showStatus=st.columns=true;focus([x,y]);controls()
 });
 const members=U.memberStudy(player,st,(key,z,go)=>{
  if(go){
   c=key[0];w=F.tower(c);f=+key.slice(1);mode=st.mode='orbit';st.axis=w===2?0:1;
   if(w===2&&(s.t<clock[w].at||s.t>=clock[w].fail))player.jump(clock[w].at+50*60);
   wall.activate(false);loadControls();timeGo(MEMBERMAP[key].end,true);fit()
  }else if(z){
   mode=st.mode='section';st.axis=w===2?0:1;focus(z);controls()
  }else{
   if(late)timeGo(50);
   setMode('section',point);$('sfBody').scrollTop=0
  }
 },fit,get);
 function timeGo(v,member=false){
  if(!member&&members.off())controls();
  player.pause();
  if(v>=F.limit(w)&&w===2&&v>59.995){
   late=true;frozen=s.t;step();return
  }
  late=false;player.jump(clock[w].at+60*clamp(v,0,F.limit(w)-.0005));step()
 }
 function nearestPage(){
  let arr=source(),v=minNow();
  if(v>-.001&&v<F.limit(w)&&v>0)return;
  timeGo(arr[0].t>=F.limit(w)?Math.min(50,F.limit(w)-.001):arr[0].t)
 }
 function loadControls(){
  st.f=f;st.w=w;st.c=c;st.mode=mode;
  samples=source();
  st.scale=Math.ceil(mx(.16,...samples.map(a=>-a.lo*.0254))*10)/10;
  $('sfFloors').innerHTML=setkey(floorSet[w].map(fl=>[fl,fl]),'sffloor');
  $('sfCase').innerHTML=(w===1?['A','B']:['C','D']).map(k=>'<option value="'+k+'">Case '+choice(k)+'</option>').join('');
  $('sfCase').value=c;
  let seq=ticks[w];
  $('sfBeats').innerHTML=seq.map(t=>{
   let a=samples.find(b=>b.t===t),b=t>=F.limit(w);
   return '<button data-sfminute="'+t+'" title="'+(b?'Separate +60 min simulation':a?'Published contour at +'+t+' min':hm(clock[w].at+t*60))+'" class="'+(a?'published':'')+'">'+(b?t+'*':t||'Hit')+'</button>'
  }).join('');
  $('sfScrub').max=F.limit(w)-.0005;
  for(let b of all('[data-sffloor]'))b.onclick=()=>select(c,+b.dataset.sffloor);
  for(let b of all('[data-sfminute]'))b.onclick=()=>timeGo(+b.dataset.sfminute);
  let anchor=w===1?[[34800,'09:40'],[37123,'10:18:43'],[37379,'10:22:59']]:[[32622,'09:03:42'],[34702,'09:38:22'],[35704,'09:55:04']];
  $('sfObserved').innerHTML=w===2?'On the east wall, a draped edge appears in the floor 82 windows. It was interpreted as part of floor 83. The visible boundary extends with time. Images cannot resolve how the entire floor moved. '+refLink(101366,388,'Sequence')+' · '+refLink(101279,416,'Finding 27'):'No bow was seen at south columns 301–323 at 09:40. Smoke was expelled at 10:18:43. A photograph at 10:22:59 shows inward bowing near floor 97. This is a sideways wall measurement. It cannot establish the vertical drop at an interior point. '+refLink(101366,376,'Table 5–2')+' · '+refLink(101366,381,'Bowing photograph');
  $('sfObsButtons').innerHTML=setkey(anchor,'sfobs');
  for(let b of all('[data-sfobs]'))b.onclick=()=>{let at=+b.dataset.sfobs;select(c,w===1?97:83);timeGo((at-clock[w].at)/60);setMode('wall');wall.showFace(w===2?'E':'S',false)};
  $('sfMethod').textContent=sourceInfo[c];
  $('sfCite').innerHTML=samples.map(a=>'<div>'+sourceFig(a)+'<span>'+signed(a.lo*.0254)+' to '+signed(a.hi*.0254)+'</span></div>').join('')+'<p>Published vertical range for the entire plotted model. The reconstructed slab is approximate. Negative values are downward.</p>';
  controls()
 }
 function controls(){
  core.activate(mode==='core');
  for(let [k,v] of Object.entries({sftower:w,sffloor:f,sfmode:mode,sfzoom:st.zoom,sfphase:+st.final,sfaxis:st.axis})){
   for(let b of all('[data-'+k+']'))active(b,String(v)===b.getAttribute('data-'+k))
  }
  for(let k of enabled){
   let target=$('sf'+k[0].toUpperCase()+k.slice(1));target.checked=st[k];
   target.parentElement.hidden=k==='showBasis'&&mode!=='section'||k==='spacing'&&mode!=='stack'
  }
  $('sfSlice').hidden=mode!=='section';$('sfMode').hidden=mode==='inside'||mode==='stack';
  $('sfWalk').hidden=mode!=='inside';
  $('sfFire').textContent='Fires on '+(mode==='inside'?f-1:f);
  $('sfInspect').textContent=mode==='inside'?'Section here':'Go underneath';
  $('sfCross').value=st.cross;
  text('sfName',clock[w].name+' · Floor '+f+' / '+c+'i');
  $('sfMain').title='NIST full-floor simulation · '+clock[w].name+' Tower';
  text('sfScaleEnd',short(st.scale)+' m down');
  $('sfTarget').textContent=mode==='inside'?'Look at sag':'Find low point';
  step()
 }
 function centre(z,m=mode){
  const [x,y]=S.centre[w],base=S.z[w][f],[a,b]=z;
  let u;
  const axis=st.axis;
  if(m==='section'){
   let along=axis?b:a,side=along>0?1:-1;
   let span=mx(12.5,st.zoom*st.scale*1.8+5.9);
   let shift=clamp(along*.61+side*7.1,-21.8,21.8);
   u=[x+(axis?st.cross:shift),y+(axis?shift:st.cross),base-.39-st.zoom*st.scale*.42+(view.dims[1]<375?.96:0),axis?84:174,7.2,span,26]
  }else if(m==='orbit'){
   u=[x,y,base-1.2,w===2?144:-149,35,view.dims[1]<345?121:view.dims[1]<465?98:81,29]
  }else if(m==='stack'){
   let fs=floorSet[w],mean=.5*(fs.at(-1)+fs[0]),k=mean-f;
   u=[x,y,base+k*(3.69+(st.spacing?3.74:0)),w===2?128:-147,15.8,70+(st.spacing?16:0),24]
  }else return;
  player.camera('custom',u)
 }
 function focus(z,movePoint=true){
  if(movePoint)point=z;
  if(mode==='inside'){look(z);return}
  if(mode==='section')st.cross=clamp(z[st.axis?0:1],-31.,31.);
  $('sfCross').value=st.cross;centre(z);step()
 }
 function aimPoint(){
  let a=frame();
  let e=extreme(a);
  return abs(e.lo)>.027&&a.min>0?e.point:F.floorPoint(a)
 }
 function fit(){if(mode==='core'){core.fit();return}if(mode==='wall'){wall.fit();return}let point0=aimPoint();focus(point0);controls()}
 function select(cs,fl,changeTime=false){
  members.off();
  let was=w;c=cs;w=F.tower(c);f=fl;
  if(w!==was||changeTime){
   late=false;st.axis=w===2?0:1;
   let when=source()[0].t;
   timeGo(when>F.limit(w)?50:when)
  }
  detail=null;modelKey='';loadControls();fit()
 }
 function setMode(k,position=null){
  if(k==='inside'||k==='wall'||k==='stack'||k==='core')members.off();
  mode=k;st.mode=k;
  wall.activate(mode==='wall');
  if(mode==='core'){late=false;controls();core.fit();return}
  if(mode==='wall'){late=false;controls();wall.fit();return}
  if(mode==='inside'||mode==='stack')st.zoom=1;
  if(mode==='inside')st.deck=true;
  if(mode==='section')st.axis=w===1?1:0;
  controls();
  if(position)focus(position);else fit()
 }
 function cameraPose(){
  let [x,y,a,e,fov]=eye,base=S.z[w][f],z=S.z[w][f-1];
  let under=F.stage(c,f-1,q.min,st.blend,true),dh=read(under,x,y,0);
  let room=base-z+read(q,x,y,0)-dh,h=clamp(room-(st.frame?1.12:.32),.25,1.56);
  let [X,Y]=S.centre[w],d=9.35,b=sin(rad*a),cosA=cos(rad*a),p=cos(rad*e),[sx,sy]=view.dims;
  view.set([X+x+d*b*p,Y+y+d*cosA*p,z+h+dh-d*sin(e*rad),a+180,e,2*d*Math.tan(.5*fov*rad)/mx(1,1.02*sy/sx),fov])
 }
 function walk(){
  eye[0]=clamp(eye[0],-30.33,30.33);eye[1]=clamp(eye[1],-30.33,30.33);
  eye[2]=mod(eye[2],360);eye[3]=clamp(eye[3],-83,80);eye[4]=clamp(eye[4],29,99);
  mapKey=drawKey='';player.request()
 }
 function look(z){
  let [u,v]=z;
  let a=frame(),def=read(a,u,v,0);
  let X=w===2?1:0,Y=1-X,side=(X?u:v)>=0?1:-1;
  if((X?abs(u):abs(v))<8){let tmp=X;X=Y;Y=tmp;side=(X?u:v)>=0?1:-1}
  let range=(X?abs(u):abs(v))>20?-side*10.2:side*9.15;
  let x=clamp(u+range*X+2.0*Y,-29.61,29.61),y=clamp(v+range*Y+2.0*X,-29.61,29.61);
  let height=S.z[w][f]-S.z[w][f-1]-.58-1.51+def-read(F.stage(c,f-1,a.min,st.blend,true),x,y,0);
  eye=[x,y,Math.atan2(u-x,v-y)/rad,-Math.atan2(height,Math.hypot(u-x,v-y))/rad-3.5,60];
  player.camera('custom');walk()
 }
 function move(dx,dy){
  let a=eye[2]*rad;
  eye[0]+=cos(a)*dx+sin(a)*dy;eye[1]+=cos(a)*dy-sin(a)*dx;walk()
 }
 const inside={
  nav(ev){
   if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.target.matches('input,select,textarea'))return false;
   let d={w:[0,1],s:[0,-1],a:[-1,0],d:[1,0]}[ev.key.toLowerCase()];
   if(!d)return false;
   move(...d.map(n=>n*(ev.shiftKey?1.6:.71)));return true
  },
  adjust(dx,dy,pan){
   if(pan){move(-dx*.024,dy*.024);return}
   eye[2]-=.14*dx*eye[4]/55;eye[3]-=.132*dy*eye[4]/55;walk()
  },
  zoom(k){eye[4]*=k;walk()}
 };
 const shortFace={E:'East',W:'West',N:'North',S:'South'};
 const metres=([x,y])=>short(abs(x),1)+' m '+(x<0?'W':'E')+' · '+short(abs(y),1)+' m '+(y<0?'S':'N');
 const mapCoord=v=>[200+v[0]*190/H,200-v[1]*190/H];
 function drawMap(){
  let key=[modelKey,q.a?.t,q.b?.t,Math.round(q.k*175),st.cross,st.axis,...eye,mode,st.showStatus,st.initial,...point].join('/');
  if(key===mapKey)return;mapKey=key;
  let el=$('sfMap'),ctx=el.getContext('2d'),n=F.n;
  if(!drawMap.tile){
   let canvas=document.createElement('canvas');canvas.width=canvas.height=n;
   drawMap.tile=canvas;drawMap.pixels=canvas.getContext('2d').createImageData(n,n)
  }
  let tile=drawMap.tile,px=drawMap.pixels,clr=px.data,ref=F.data(q.first);
  const lut=[[101,171,185],[131,207,170],[255,202,99],[250,87,37],[218,28,40]];
  for(let k=0;k<ref.length;k++){
   let v=F.raw(q,k),j=k*4;
   if(q.min>=0&&(!Number.isFinite(ref[k])||!Number.isFinite(v))){clr[j]=16;clr[j+1]=30;clr[j+2]=37;clr[j+3]=255;continue}
   let i=clamp(-v*4/st.scale,0,3.9999),m=i|0;
   for(let t=0;t<3;t++)clr[j+t]=mix(lut[m][t],lut[m+1][t],i-m);
   if(st.initial&&q.min>=0){clr[j]=99;clr[j+1]=122;clr[j+2]=132}
   clr[j+3]=255
  }
  tile.getContext('2d').putImageData(px,0,0);
  ctx.fillStyle='#0e202a';ctx.fillRect(0,0,400,400);
  ctx.drawImage(tile,10,10,380,380);initial.map(ctx);
  let a=(w===1?19.8:13.13)*190/H,b=(w===1?13.13:19.8)*190/H;
  ctx.strokeStyle='#11273884';ctx.lineWidth=3;ctx.fillStyle='#102f3e2f';ctx.fillRect(200-a,200-b,a*2,b*2);ctx.strokeRect(200-a,200-b,a*2,b*2);
  ctx.fillStyle='#14303bab';
  for(let [id,x,y] of S.cores[w]){let [u,v]=mapCoord([x,y]);ctx.fillRect(u-2.7,v-2.7,5.4,5.4)}
  if(st.showStatus)for(let [id,code] of Object.entries(status.out)){
   let [x,y]=mapCoord(F.xy(c,+id,H+.31));ctx.fillStyle=colors[code];ctx.fillRect(x-5,y-5,10,10)
  }
  const both=(size=8)=>{ctx.strokeStyle='#09232e';ctx.lineWidth=size;ctx.stroke();ctx.strokeStyle='white';ctx.lineWidth=size*.45;ctx.stroke()};
  if(mode==='section'){
   let d=mapCoord([st.cross,st.cross])[st.axis?0:1];
   ctx.beginPath();ctx.moveTo(st.axis?d:0,st.axis?0:d);ctx.lineTo(st.axis?d:400,st.axis?400:d);both()
  }
  if(mode==='inside'){
   let [u,v]=mapCoord(eye);ctx.save();ctx.translate(u,v);ctx.rotate(eye[2]*rad);ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,105,-Math.PI/2-eye[4]*rad*.54,-Math.PI/2+eye[4]*rad*.54);
   ctx.closePath();ctx.fillStyle='#ffffff63';ctx.fill();both(5);
   ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();both(6);ctx.restore()
  }
  let [x,y]=mapCoord(point);
  ctx.beginPath();ctx.arc(x,y,10.8,0,Math.PI*2);both(6);
  if(low.lo<-.01){
   let [u,v]=mapCoord(low.point);ctx.fillStyle='#390b10';ctx.beginPath();ctx.arc(u,v,4.9,0,2*Math.PI);ctx.fill()
  }
 }
 function showSupport(){
  const k=[c,f,q.min<0?'-':Math.floor(q.min/10),st.final,+late].join('/');
  if(k===modelKey)return;
  modelKey=k;detail=null;
  status=F.states(c,f,q.min,st.final);
  let {rows,isGlobal,ref,refID,label,note}=status;
  text('sfStamp',q.min<0&&!st.final?'Before impact':label);
  $('sfConditions').innerHTML=note+' '+refLink(refID,ref,'Support diagram');
  $('sfRows').innerHTML=rows.length?rows.map(([fl,a,b,m],j)=>{
   let txt=shortFace[aspect(c,a)]+' '+a+(a===b?'':'–'+b);
   return '<button data-sfrow="'+j+'"><i style="background:'+colors[m]+'"></i><span>'+txt+'</span><span>'+F.status(m,isGlobal)+'</span></button>'
  }).join(''):'<p>No marked range at this stage.</p>';
  for(let btn of all('[data-sfrow]'))btn.onclick=()=>{
   let [,a,b,m]=rows[+btn.dataset.sfrow];
   for(let b0 of all('[data-sfrow]'))active(b0,btn===b0);
   detail=[a,b,m];st.showStatus=true;
   let col=Math.round((a+b)/2),z=F.xy(c,col,H-.85),side=aspect(c,col);
   if(mode==='section')st.axis=+('NS'.includes(side));
   if(mode==='stack')mode=st.mode='orbit';
   if(mode==='orbit'){
    let [X,Y]=S.centre[w];point=z;
    player.camera('custom',[X+z[0]*.88,Y+z[1]*.88,S.z[w][f]-.91,{N:23,E:113,S:203,W:293}[side],16,mx(9,(b-a)*.85+5),38])
   }else focus(z);
   controls()
  };
  $('sfResult').innerHTML='<p>'+sourceInfo[c]+' '+refLink(101043,({A:170,B:175,C:f===83?187:181,D:191})[c],'Floor analysis')+'</p>'
 }
 function chart(){
  let key=[c,f,q.mode,q.a?.t,q.b?.t,q.post,late,mode,st.zoom,st.showHeat,st.final].join('/');
  if(key===prev)return;prev=key;
  let h=q.a?sourceFig(q.a):'Level at impact';
  if(q.mode==='before')h='Unheated reference';
  if(q.b&&q.b!==q.a)h+=' → '+sourceFig(q.b);
  if(q.mode==='zero'&&q.min>=0)h+=' · First contour '+sourceFig(q.first);
  if(late)h+=' · Separate calculation after collapse onset';
  else if(q.post)h+='<br>Uses the +60 min model endpoint, beyond the 56 min replay interval.';
  if(q.mask)h+='<br>'+refLink(101043,c==='B'?175:f===82?181:187,'Seat loss')+' · '+(c==='B'?'South':'East')+' edge transition held until +'+q.mask.start+' min. Its local timing and extent are illustrative.';
  if(q.a&&!q.a.subs||q.b&&!q.b.subs)h+='<br>Shape estimated from an oblique plot.';
  $('sfSource').innerHTML=h;
  $('sfOverlay').classList.toggle('sfRoom',mode==='inside');
  $('sfOverlay').classList.toggle('sfGas',st.showHeat);
  $('sfScale').title=st.showHeat?'The deck shows simulated gas. The plan shows displacement.':'Displacement relative to the undeformed floor';
 }
 function before(t){
  if(!live)return;
  if(members.auto(t))controls();
  if(late&&(s.playing||abs(t-frozen)>.00001)){late=false;step()}
  if(!late&&s.playing&&!s.reverse&&s.t>=clock[w].fail){player.pause();player.jump(clock[w].fail-.01)}
  if(!late&&s.playing&&s.reverse&&s.t<clock[w].at){player.pause();player.jump(clock[w].at)}
  let m=minNow(),expired=!late&&s.t>=clock[w].fail;
  if(expired)m=F.limit(w)-.0005;
  if(mode==='core'){core.refresh(s.t);return}
  if(mode==='wall'){wall.refresh(s.t);return}
  q=st.q=F.stage(c,f,m,st.blend,true);low=extreme(q);
  if(mode==='inside')cameraPose();
  showSupport();chart();initial.update(point,members.showing);track.update(q,point,members.showing);
  if(muted===0)$('sfScrub').value=clamp(m,0,F.limit(w));
  for(let b of all('[data-sfminute]'))active(b,abs(m-Number(b.dataset.sfminute))<.00004);
  text('sfTime',late?'SIMULATION ONLY   /   +60 MIN':(expired?'LAST PRE-COLLAPSE STATE':hm(s.t)+' EDT  /  MODEL'));
  text('sfMinute',m<0?'Before impact':late?'+60*':'+'+systemTime(m));
  text('sfPlay',s.playing?'Pause':'Play 60×');
  let scaled=st.zoom!==1&&mode!=='inside'&&mode!=='stack';
  let sub=mode==='inside'?'From '+(f-1)+' · Looking under '+f:mode==='section'?(st.axis?'N–S':'E–W')+' section':mode==='stack'?(st.spacing?'Separated floors':'Actual spacing'):'Full-floor model';
  if(members.showing)sub='Final member map';
  text('sfState',sub+'  ·  '+(q.mode==='chart'?'Contour at +'+q.a.t+' min':q.text)+(scaled?'  ·  '+st.zoom+'× vertical':'')+(st.final?'  ·  Final supports':''));
  text('sfValue',low.lo<-.004?'≈ '+abs(low.lo).toFixed(2)+' m':'Level');
  let p=read(q,...point,null);
  text('sfSpot',metres(point)+'\n'+signed(p));
  drawMap()
 }
 function drawLabels(){
  const [width,height]=view.dims;
  if(width<8||height<8)return;
  let k=[width,height,c,w,f,mode,members.key,q.mode,+st.blend,Math.round(q.min*240),st.axis,st.zoom,st.cross,+st.showBasis,+st.frame,...point,...view.view].join('/');
  if(k===drawKey)return;drawKey=k;
  const ctx=player.resizeCanvas($('sfMeasure'),width,height);
  ctx.clearRect(0,0,width,height);
  let layer=$('sfTags'),used=0;
  if(members.showing){layer.replaceChildren();members.draw(ctx,width,height);return}
  let [X,Y]=S.centre[w],base=S.z[w][f];
  const project=(p,h=0)=>view.project([X+p[0],Y+p[1],base+h]);
  let top=width<600?99:90,bottom=height-(width<600?58:74);
  const visible=([x,y,z])=>z<1&&z> -1&&x>7&&x<width-7&&y>top&&y<bottom;
  const stroke=(pts,colour='#e6fff8',size=1.35,dash=[])=>{
   ctx.beginPath();ctx.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)ctx.lineTo(...pts[j]);ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(dash);
   ctx.strokeStyle='#061820bb';ctx.lineWidth=size+2;ctx.stroke();
   ctx.strokeStyle=colour;ctx.lineWidth=size;ctx.stroke();ctx.setLineDash([])
  };
  function tag(x,y,txt,action,title,col=''){
   let b=layer.children[used++];
   if(!b){b=document.createElement('button');layer.appendChild(b)}
   b.hidden=false;
   if(b.textContent!==txt)b.textContent=txt;
   b.className=col;b.title=title;b.onclick=action;
   b.style.left=clamp(x,8,width-b.offsetWidth-8)+'px';
   b.style.top=clamp(y,top,bottom-b.offsetHeight)+'px'
  }
  if(mode==='stack'){
   for(let fl of floorSet[w]){
    let [x,y,z]=view.project([X+(w===2?25:-26),Y+30.3,S.z[w][fl]+(st.spacing?(fl-f)*3.74:0)]);
    if(visible([x,y,z]))tag(x-14,y-12,''+fl,()=>select(c,fl),'Select floor '+fl,fl===f?'hot':'dim')
   }
  }else if(mode==='section'){
   let n=F.n,arr=[],best=null,lo0=Infinity;
   let face=st.cross+(st.axis?1:-1)*(st.depth-.006);
   const make=(d,v)=>st.axis?[v,d]:[d,v];
   for(let i=0;i<n*2-1;i++){
    let a=(i/(n-1)-1)*H,p=make(a,st.cross),m=read(q,...p),b=project(p,0);
    if(m!=null&&visible(b)&&m<lo0){best=p;lo0=m}
    arr.push([make(a,face),m])
   }
   if(best){
    let a=project(best),b=project(best,lo0*st.zoom),right=b[0]<width*.63;
    let shift=right?1:-1;
    if(st.showBasis){
     let first=project(make(-H,face),.012),last=project(make(H,face),.012);
     if(abs(first[2])<1&&abs(last[2])<1)stroke([first,last],'#daf4ff9a',1,[10,6])
    }
    if(lo0<-.01&&visible(b)){
     let l=6,r=7;
     stroke([[a[0]-r,a[1]],[a[0]+r,a[1]]]);stroke([[b[0]-r,b[1]],[b[0]+r,b[1]]]);
     stroke([a,b],'#fff',1.8);
     if(abs(a[1]-b[1])>18){
      stroke([[a[0]-4,a[1]+l],a,[a[0]+4,a[1]+l]]);
      stroke([[b[0]-4,b[1]-l],b,[b[0]+4,b[1]-l]])
     }
     let x=b[0]+shift*24,y=mn(a[1],b[1])-30;
     stroke([b,[x,b[1]-8],[x,y+14]],'#fae6bd',1.1);
     tag(x+(right?0:-92),y,'≈ '+signed(lo0),()=>{point=best;setMode('inside',best)},'Inspect the lowest part of the centre of this cut from below','drop')
    }
   }
  }else if(mode==='orbit'||mode==='inside'){
   let p=low.point,a=project(p,st.zoom*low.lo+(mode==='inside'?-.31:.12));
   if(visible(a)&&low.lo<-.02&&width>440){
    let dir=a[0]<width*.65?1:-1;
    let x=a[0]+dir*33,y=clamp(a[1]-44,top,bottom-31);
    stroke([a,[x,y+12]],'#fff1d9');
    ctx.beginPath();ctx.arc(a[0],a[1],4.4,0,2*Math.PI);ctx.fillStyle='#fff2c7';ctx.fill();ctx.strokeStyle='#572710';ctx.lineWidth=1.3;ctx.stroke();
    tag(x+(dir<0?-97:0),y,'≈ '+signed(low.lo),()=>setMode('section',p),'Cut through this point','drop')
   }
  }
  if(['orbit','section','inside'].includes(mode)){
   let v=read(q,...point);
   let a=project(point,st.zoom*(v||0)+(mode==='inside'?-.22:.08)),d=project(low.point,st.zoom*low.lo);
   if(v!=null&&visible(a)&&Math.hypot(a[0]-d[0],a[1]-d[1])>35){
    let [x,y]=a;
    ctx.beginPath();ctx.arc(x,y,6.2,0,Math.PI*2);ctx.strokeStyle='#092330';ctx.lineWidth=4.5;ctx.stroke();
    ctx.strokeStyle='#98ffe9';ctx.lineWidth=2.3;ctx.stroke();
    if(width>510&&mode!=='inside'&&Math.hypot(x-d[0],y-d[1])>151){
     let tx=clamp(x-42,6,width-110),ty=y<bottom-61?y+31:y-45;
     stroke([[x,y],[x,ty+9]],'#85e8da',1.3);
     tag(tx,ty,F.signed(v),()=>setMode(mode==='section'?'inside':'section',point),'Selected point · '+metres(point),'probe')
    }
   }
  }
  for(let j=used;j<layer.children.length;j++)layer.children[j].hidden=true
 }
 function close(){
  live=false;delete app.opt.floorFailure;wall.close();members.close();track.close();core.close();initial.close();
  $('world').classList.remove('failureView');root.remove();scene.dispose()
 }
 function hashes(){
  let v={case:c,floor:f,section:mode,axis:st.axis,mag:st.zoom,at:point.map(d=>+d.toFixed(4)).join(',')};
  if(mode==='inside')v.eye=eye.map(d=>+d.toFixed(4)).join(',');
  else v.pov=view.view.map(d=>+d.toFixed(4)).join(',');
  for(let k of enabled)v[k]=+st[k];
  if(mode==='core')Object.assign(v,core.hashes());
  if(mode==='wall')Object.assign(v,wall.hashes());
  if(members.showing)Object.assign(v,members.save());
  if(st.initial)v.initial=st.initial;
  if(st.final)v.support='end';if(late)v.post=1;
  return v
 }
 function values(key,len){
  let p=String(get(key)||'').split(',').map(Number);
  return p.length===len&&p.every(v=>Number.isFinite(v)&&abs(v)<10000)?p:null
 }
 for(let b of all('[data-sftower]'))b.onclick=()=>{
  let k=+b.dataset.sftower;if(w===k)return;
  select(k===1?'B':'D',k===1?98:81,true)
 };
 for(let b of all('[data-sfmode]'))b.onclick=()=>setMode(b.dataset.sfmode);
 for(let b of all('[data-sfaxis]'))b.onclick=()=>{st.axis=+b.dataset.sfaxis;focus(point);controls()};
 for(let b of all('[data-sfzoom]'))b.onclick=()=>{st.zoom=+b.dataset.sfzoom;centre(point);controls()};
 for(let b of all('[data-sfmove]'))b.onclick=()=>move(...b.dataset.sfmove.split(',').map(Number));
 for(let b of all('[data-sfphase]'))b.onclick=()=>{members.off();st.final=!!+b.dataset.sfphase;modelKey='';controls()};
 for(let key of enabled){
  let box=$('sf'+key[0].toUpperCase()+key.slice(1));
  box.onchange=()=>{
   st[key]=box.checked;
   if(key==='showHeat'&&st.showHeat)st.initial=0;
   if(key==='spacing')centre(point);
   if((key==='deck'||key==='frame')&&!st.deck&&!st.frame)st[key==='deck'?'frame':'deck']=true;
   controls()
  }
 }
 $('sfCase').onchange=()=>select($('sfCase').value,f);
 $('sfFit').onclick=$('sfTarget').onclick=fit;
 $('sfInspect').onclick=()=>setMode(mode==='inside'?'section':'inside',point);
 $('sfFire').onclick=()=>player.workspace('fires',{t:s.t,case:c,floor:mode==='inside'?f-1:f,map:'inside',after:late?'1':'0',motion:'1',blend:st.blend?'1':'0',eye:mode==='inside'?eye.join(','):null});
 $('sfCross').oninput=ev=>{st.cross=+ev.target.value;point[st.axis?0:1]=st.cross;centre(point);step()};
 $('sfScrub').oninput=ev=>timeGo(+ev.target.value);
 $('sfPlay').onclick=()=>{
  if(s.playing){player.pause();return}
  if(late||s.t<clock[w].at||s.t>=clock[w].fail-.2)timeGo(0);
  if(s.reverse)player.reverse();
  player.changeSpeed(60);player.play()
 };
 $('sfMapBtn').onclick=ev=>{
  let r=$('sfMap').getBoundingClientRect();
  let z=ev.detail===0?aimPoint():[clamp(((ev.clientX-r.left)/r.width-.5)*2*H/.95,-H,H),clamp((.5-(ev.clientY-r.top)/r.height)*2*H/.95,-H,H)];
  if(mode==='inside'){
   if(ev.shiftKey)eye[2]=Math.atan2(z[0]-eye[0],z[1]-eye[1])/rad;else{eye[0]=z[0];eye[1]=z[1]}
   point=z;walk()
  }else if(mode==='orbit'||mode==='stack'){
   point=z;mapKey='';step()
  }else focus(z)
 };
 if(!has('t')){if(mode==='wall')player.jump(w===1?37379:get('face')==='N'?35917:35704);else timeGo(w===2?40:100)}
 if(w===2&&get('post')==='1')timeGo(60);
 if(mode==='inside'||mode==='stack')st.zoom=1;
 if(['0','1'].includes(get('axis')))st.axis=+get('axis');
 loadControls();wall.activate(mode==='wall');
 if(mode==='wall')wall.fit();else if(mode==='core')core.fit();else focus(values('at',2)?.map(n=>clamp(n,-H,H))||aimPoint());
 let pv=values('pov',7),e=values('eye',5);
 if(mode==='inside'&&e){eye=e;walk()}
 if(mode!=='inside'&&pv&&pv[5]>1&&pv[5]<4000&&pv[6]>1&&pv[6]<125)player.camera('custom',pv);
 if(members.restore()){
  if(get('section')==='section'){
   mode=st.mode='section';
   if(['0','1'].includes(get('axis')))st.axis=+get('axis');
   if([1,2,5].includes(+get('mag')))st.zoom=+get('mag');
   focus(values('at',2)?.map(n=>clamp(n,-H,H))||members.location||aimPoint());controls()
  }
  if(pv&&pv[5]>1&&pv[5]<4000&&pv[6]>1&&pv[6]<125)player.camera('custom',pv)
 }
 before(s.t);
 app.opt.floorFailure=(ctx,t)=>mode==='wall'?wall.render(ctx):mode==='core'?core.render(ctx):scene.render(ctx,t,st);
 return {before,after(){if(mode==='wall')wall.labels();else if(mode==='core')core.labels();else drawLabels()},close,reset:fit,hashes,drawing:true,get inside(){return mode==='inside'?inside:null}}
}
U.failureStudy=failureStudy
})(SiteStudy);
