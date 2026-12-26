/* Contextual controls in the ordinary site replay. The plane stays in tower
   coordinates as the camera moves and when the user reverses the clock. */
((U)=>{
'use strict';
const {clock,T,S,H,clamp,abs,mn,mx}=U,F=U.bending;
const {$,ico,toast}=U.ui,step=H/64;
const towers={nOpening:1,sOpening:2,nInterior:1,sInterior:2,nSection:1,sSection:2};
const dir=['North','East','South','West'];
function prepare(name,o){
 if(name==='custom')return;
 const w=towers[name];
 if(name==='nSection'||name==='sSection'){
  if(o.deckCut!==w){
   o.deckCut=w;o.deckSide=clock[w].face;o.deckAt=w===1?23.37:o.altSouth?13.43:20.39
  }
  o.exposeHeat=false
 }else if(o.deckCut)o.deckCut=0
}
function context(player){
 const {app,state:s}=player,o=app.opt,world=$('world');
 const panel=document.createElement('section'),point=document.createElement('button');
 panel.id='decks';panel.hidden=point.hidden=true;point.id='deckPoint';
 panel.setAttribute('aria-label','Floor movement in the replay');
 panel.innerHTML=`<div id="dkTop">
 <button id="dkCase" title="Switch structural and fire scenario"></button>
 <div class="dkSwitch" role="group" aria-label="Compare floor movement">
  <button id="dkOn" title="Use the reconstructed displacement at actual scale">Bend 1×</button>
  <button id="dkOff" title="Keep the same openings but return floors to their original height">Level</button>
 </div>
 <button id="dkCut" aria-controls="dkSection" title="Open a moving section, with smoke hidden">Section</button>
 <button id="dkWatch" title="Loop the lead-up from this tower’s impact at 60×">`+ico('play')+`<span>Lead-up</span></button>
 </div>
 <div id="dkSection" hidden>
 <div id="dkPlane">
 <button id="dkFace" title="Look in from the next face"></button>
 <input id="dkDepth" type="range" min="2" max="126" step="1" aria-label="Depth of cut from face">
 <output id="dkMeters" for="dkDepth"></output>
 <button id="dkFire" title="Show or hide the fire illustration">Fire</button>
 <button id="dkFall" title="Loop the first seconds of collapse at 0.25×">Onset</button>
 </div>
 <div class="dkText"><button id="dkRef" title="Toggle the original floor levels">Level guide</button><span id="dkCaption"></span></div>
 </div>`;
 world.append(panel,point);
 let active=0,cursor=null,focus=null,panelKey='';
 const on=(id,set)=>$(id).setAttribute('aria-pressed',String(!!set));
 function choose(key,value){player.change(key,value)}
 function view(n){
  player.desk?.untrack();
  player.camera(n)
 }
 function faceView(face){
  o.deckSide=face;
  const w=active;
  const [cx,cy]=S.centre[w],a=U.outward[face];
  let b=w===1?[cx-3,cy,357.6]:[cx+9,cy,301.35];
  if(a[0]){b[0]=cx+a[0]*o.deckAt;b[1]=cy+(w===1?4:-9)}
  else b[1]=cy+a[1]*o.deckAt;
  player.camera('custom',[...b,((face*90+(w===1?-6:6)+180)%360)-180,3.3,w===1?27.9:23.7,23])
 }
 $('dkFace').onclick=()=>{if(active&&app.ctx.deckCut)faceView((app.ctx.deckCut.face+1)%4)};
 $('dkDepth').oninput=e=>choose('deckAt',(64-Number(e.target.value))*step);
 $('dkRef').onclick=()=>choose('deckDatum',!o.deckDatum);
 $('dkOn').onclick=()=>choose('deckMotion',true);
 $('dkOff').onclick=()=>choose('deckMotion',false);
 $('dkCase').onclick=()=>{
  if(!active)return;
  const key=active===1?'altNorth':'altSouth';choose(key,!o[key]);
  toast(clock[active].name+' Tower · Case '+U.heatCase(active,o)+' · floors and fire')
 };
 $('dkCut').onclick=()=>{
  if(!active)return;
  const name=active===1?'n':'s';
  view(name+(o.deckCut===active?'Opening':'Section'));
  if(o.deckCut===active)toast('Section through the 3D model · smoke hidden for visibility')
 };
 $('dkWatch').onclick=()=>{
  if(!active)return;
  let cl=clock[active],lo=cl.at-.3,hi=cl.fail-.04;
  if(s.loop&&abs((s.a||0)-lo)<.01&&abs((s.b||0)-hi)<.01&&s.playing){
   player.pause();player.setLoop(null,null,false);return
  }
  player.pause();player.change('deckMotion',true);player.change('deckBlend',true);
  player.changeSpeed(60);s.reverse=false;player.jump(lo);
  player.setLoop(lo,hi);player.play();
  toast('Looping the lead-up at 60× · use the timeline to change speed')
 };
 $('dkFall').onclick=()=>{
  if(!active)return;
  const cl=clock[active],a=cl.fail-.74,b=cl.fail+(active===1?3.08:3.84);
  if(s.loop&&s.playing&&abs((s.a||0)-a)<.01){
   player.pause();player.setLoop(null,null,false);return
  }
  player.pause();player.change('deckMotion',true);player.change('deckContact',true);
  player.changeSpeed(.25);s.reverse=false;player.jump(a);
  player.setLoop(a,b);player.play();
  toast('Onset at 0.25× · internal contact is illustrative')
 };
 $('dkFire').onclick=()=>{
  let turnOn=!o.floorHeat||!o.illustrateHeat;
  o.floorHeat=o.illustrateHeat=turnOn;player.request()
 };
 function identify(){
  if(s.scene!=='replay'||player.fire||!o.towers||o.floorDisplay||player.compare?.current||s.camera==='match')return 0;
  if(app.ctx.deckCut)return app.ctx.deckCut.w;
  if(o.exposeHeat)return 0;
  if(towers[s.camera])return towers[s.camera];
  if(s.camera!=='custom')return 0;
  let v=app.view.view;
  if(v[5]>68)return 0;
  for(let w of [1,2]){
   const [x,y]=S.centre[w];
   if(abs(x-v[0])<42&&abs(y-v[1])<42&&abs(v[2]-(w===1?357:302))<18&&s.t<clock[w].fail)return w
  }
  return 0
 }
 function info(cut,t){
  point.hidden=true;
  if(!active||!cut||!o.deckMotion||!o.slabs||t>=clock[active].fail||t<clock[active].at||!o.deckDatum)return;
  const [x,y]=S.centre[active],a=U.left[cut.face],project=app.view.project;
  let [W,ht]=app.view.dims;
  if(W<304||ht<219)return;
  let picked=null,best=cursor?60:-.018;
  const dim=world.classList.contains('compact'),thin=W<423;
  const off=active===2&&U.sway?U.sway.offsets(t,o):[0,0,0];
  for(let i of app.ctx.liveDecks[active]){
   if(!i.plate.visible)continue;
   let sy=U.mix(off[0],off[1],(i.z-262)/82);
   for(let j=-62;j<=62;j++){
    const u=cut.dx*cut.at+a[0]*j*step,v=cut.dy*cut.at+a[1]*j*step;
    const k=F.ind(u,v),h=i.values[k];
    if(i.mask&&!Number.isFinite(i.mask[k])||!cursor&&h>=best)continue;
    const pt=project([x+u,y+v+sy,i.z+h]);
    if(pt[2]<-1||pt[2]>1||pt[0]<16||pt[0]>W-40||pt[1]<65||pt[1]>ht-58)continue;
    if(pt[0]<230&&pt[1]<(thin?75:dim?118:149)||pt[0]<panel.offsetWidth+96&&pt[1]>ht-panel.offsetHeight-53)continue;
    const distance=cursor?Math.hypot(cursor[0]-pt[0],cursor[1]-pt[1]):h;
    if(distance>=best)continue;
    best=distance;picked={f:i.f,h,pt,u,v,stage:i.q}
   }
  }
  if(!picked&&cursor){cursor=null;info(cut,t);return}
  if(!picked)return;
  focus=picked;
  let {pt,h,f,stage}=picked;
  const msg='F'+f+'  '+F.signed(h);
  if(point.textContent!==msg)point.textContent=msg;
  const label=clock[active].name+' '+f+' · '+stage.c+' · '+stage.text+' · '+F.signed(h)+' · Inspect this point';
  if(point.title!==label){point.title=label;point.setAttribute('aria-label',label)}
  point.hidden=false;
  point.classList.toggle('toLeft',pt[0]>W-155);
  point.style.transform='translate('+pt[0].toFixed(1)+'px,'+pt[1].toFixed(1)+'px)'
 }
 point.onclick=()=>{
  if(!focus||!active)return;
  const {f,u,v}=focus;
  player.workspace('failures',{case:U.heatCase(active,o),floor:f,t:s.t,section:'orbit',at:[u,v].join(','),blend:o.deckBlend?'1':'0'})
 };
 const space=$('space');
 space.addEventListener('pointermove',e=>{
  if(!app.ctx.deckCut||s.playing||e.buttons||!active)return;
  const bounds=world.getBoundingClientRect();
  cursor=[e.clientX-bounds.left,e.clientY-bounds.top];info(app.ctx.deckCut,s.t)
 });
 space.addEventListener('pointerleave',e=>{
  if(e.relatedTarget===point||!cursor)return;cursor=null;info(app.ctx.deckCut,s.t)
 });
 return t=>{
  const cut=app.ctx.deckCut,w=active=identify();
  panel.hidden=!w;
  if(!w){cursor=null;point.hidden=true;return}
  if(s.playing)cursor=null;
  let c=U.heatCase(w,o),cl=clock[w],live=t>=cl.at&&t<cl.fail;
  let key=[w,c,cut?.key,o.deckMotion,o.deckDatum,o.floorHeat,o.illustrateHeat,o.deckBlend,live,s.playing,s.loop,s.a,world.className].join(',');
  if(key!==panelKey){
   panelKey=key;
   $('dkCase').textContent=cl.name+' · '+c;
   $('dkCase').setAttribute('aria-label',cl.name+' Tower, case '+c+'. Switch model');
   on('dkOn',o.deckMotion);on('dkOff',!o.deckMotion);
   on('dkCut',cut);on('dkRef',o.deckDatum);
   $('dkCut').setAttribute('aria-expanded',String(!!cut));
   $('dkSection').hidden=!cut;
   let loop=s.playing&&s.loop&&abs((s.a||0)-cl.at+.3)<.01&&abs((s.b||0)-cl.fail+.04)<.01;
   let btn=$('dkWatch'),caption=loop?'Stop loop':'Lead-up';
   btn.title=loop?'Pause and clear the lead-up loop':'Loop from impact to collapse at 60×';btn.setAttribute('aria-label',btn.title);
   btn.innerHTML=ico(loop?'pause':'play')+'<span>'+caption+'</span>';on('dkWatch',loop);
   if(cut){
    $('dkFace').textContent=dir[cut.face];
    $('dkDepth').value=64-cut.q;
    let read=(H-cut.at).toFixed(1)+' m';$('dkMeters').value=read;
    $('dkDepth').setAttribute('aria-valuetext',read+' from '+dir[cut.face]+' face');
    on('dkFire',o.floorHeat&&o.illustrateHeat);
    let collapse=s.loop&&s.playing&&abs((s.a||0)-cl.fail+.74)<.01;
    let stop=$('dkFall');stop.textContent=collapse?'Stop':'Onset';on('dkFall',collapse);
    stop.title=collapse?'Pause and clear the onset loop':'Loop the first seconds of collapse at 0.25×'
   }
  }
  if(cut){
   let words=t<cl.at?'Before impact':!live?'Collapse illustration':!o.deckMotion?'Level reference':o.deckBlend?w===2&&app.ctx.liveDecks[w].some(i=>i.q?.post)?'Uses +60 min projection':'Model · interpolation on':'Model · chart steps';
   let line=$('dkCaption');
   if(line.textContent!==words)line.textContent=words
  }
  info(cut,t)
 }
}
U.prepareSection=prepare;U.deckControls=context
})(SiteStudy);
