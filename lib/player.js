/* The time axis is a single signed wall-clock interval. Presentation frames can
   be skipped to retain real time. Manual stepping always uses the 30 Hz study grid. */
((U)=>{
'use strict';
const {A1,A2,C1,C2,START,END,mn,mx,abs,mod,mix,clamp,smooth,hm,signed,rad,cos,sin,hermite,choices}=U;
const {$,all,esc,icon,ico,link,toast,popup,popupClose,option,dialog,camLabels,presets,chapters,rates,duration,segment,directed}=U.ui;
let app,cmp,desk,raf=0,dirty=true,busy=false;
const state={t:START,speed:1,reverse:false,playing:false,mode:'replay',camera:'director',scene:'replay',selected:null,span:10,base:START,grab:'',loop:false,a:null,b:null,frames:0,runningTime:0,showLabels:true,source:null,focus:null};
let t0=0,stamp=0,oldFine=-1,oldSeg=-1,shown='',previous='',timer=0,handling=false;
const player={state,jump,pause,play,step,camera,focus,changeSpeed,reverse,frame,request,rescale,workspace,closeWorkspace,chapter,setLoop,change,renderClock};
U.player=player;
const pct=t=>100*clamp((t-START)/(END-START)),formatRate=n=>Number(n.toFixed(5))+'×',stepSec=1/30;
function timecode(t){let n=clamp(t,START,END);return hm(n,true)}
// Playback pacing is independent of the study clock. The renderer never
// waits on a GPU fence on the main thread. Pausing restores the still size.
const budgets={
 save:{fps:15,pixels:640000,rest:.76,title:'Saver'},
 normal:{fps:30,pixels:1382400,rest:.25,title:'Balanced'},
 full:{fps:60,pixels:0,rest:0,title:'Smooth'}
};
const budgetKey='tower-study-playback-v1';
let mode='normal',due=0,presented=0,fence=null,relax=0;
function selectBudget(value,save=false){
 if(!Object.hasOwn(budgets,value))return;
 mode=value;due=relax=0;
 if(save){try{localStorage.setItem(budgetKey,value)}catch(_){}request()}
}
try{selectBudget(localStorage.getItem(budgetKey))}catch(_){}
selectBudget(new URLSearchParams(location.hash.slice(1)).get('power'));
player.budget={get mode(){return mode},select:v=>selectBudget(v,true),settings:budgets};
function request(){dirty=true;if(!raf)raf=requestAnimationFrame(paced)}
function paced(now){
 raf=0;
 if(!app||busy)return;
 const gl=app.renderer.getContext(),b=budgets[mode];
 const pace=(state.playing||player.walk?.moving)&&!app.opt.renderScale;
 if(fence){
  if(pace&&!gl.isContextLost()){
   const status=gl.clientWaitSync(fence,0,0);
   if(status===gl.TIMEOUT_EXPIRED&&now-presented<600){request();return}
   const work=now-presented;
   if(work>1000/b.fps+4&&work<600)relax=now+Math.min(100,b.rest*work);
  }
  if(!gl.isContextLost())gl.deleteSync(fence);fence=null
 }
 if(pace&&now+1.4<Math.max(due,relax)){request();return}
 const interval=1000/b.fps;
 due=pace?Math.max(now+interval*.57,Math.min(now,due||now)+interval):0;
 presented=now;relax=0;
 frame(now);
 if(pace&&(state.playing||player.walk?.moving)&&b.rest>0&&gl.fenceSync&&!gl.isContextLost())fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
}
function rescale(){
 if(!app)return;
 let box=$('world'),w=box.clientWidth,h=box.clientHeight;
 box.classList.toggle('compact',w<745||h<375);box.classList.toggle('thin',w<423||h<273);
 app.resize(w,h);resizeCanvas($('marks'),w,h);
 oldFine=-1;
 if(cmp)cmp.resize();request()
}
function resizeCanvas(c,w,h){
 let d=mn(2,devicePixelRatio||1),cw=Math.round(w*d),ch=Math.round(h*d);
 if(c.width!==cw)c.width=cw;if(c.height!==ch)c.height=ch;
 let g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);return g
}
player.resizeCanvas=resizeCanvas;
function resetClock(){stamp=performance.now();t0=state.t}
function update(tick=performance.now()){
 if(!state.playing)return;
 let elapsed=mx(0,(tick-stamp)*.001),at=t0+elapsed*state.speed*(state.reverse?-1:1);
 let lo=START,hi=END;
 if(state.loop){
  lo=state.a??START;hi=state.b??END;
  if(hi-lo<.0001){state.loop=false;lo=START;hi=END}
 }
 if(at>hi||at<lo){
  if(state.loop)at=lo+mod(at-lo,hi-lo);
  else{at=clamp(at,lo,hi);state.playing=false;buttons()}
 }
 state.t=at
}
function pause(){
 if(state.playing)update();
 state.playing=false;buttons();if(cmp)cmp.stop();request()
}
function play(){
 if(state.scene!=='replay')closeWorkspace();
 let lo=state.loop?(state.a??START):START,hi=state.loop?(state.b??END):END;
 if(state.t<lo||state.t>hi||(state.reverse?state.t<=lo+.00001:state.t>=hi-.00001))state.t=state.reverse?hi:lo;
 state.playing=true;resetClock();buttons();request()
}
function toggle(){if(state.playing)pause();else play()}
function changeSpeed(r){
 if(!(r>0&&Number.isFinite(r)))return;
 update();state.speed=clamp(r,.01,1200);resetClock();buttons();request()
}
function reverse(){
 update();state.reverse=!state.reverse;resetClock();buttons();request()
}
function step(dir,large=0){
 pause();
 let r=large>0?state.t+dir*large:(Math.round(state.t*30)+dir)/30;
 jump(r)
}
function jump(at,stop=true){
 if(Math.abs(at-state.t)>4)$('toast').hidden=true;
 if(state.scene!=='replay')closeWorkspace();
 if(!Number.isFinite(at))return;
 if(stop&&state.playing)pause();
 state.t=clamp(at,START,END);
 if(state.loop&&(state.t<(state.a??START)-.0001||state.t>(state.b??END)+.0001)){
  state.loop=false;buttons()
 }
 resetClock();request()
}
function chapter(i,exact=false){
 clearTimeout(timer);$('toast').hidden=true;
 if(state.scene!=='replay')closeWorkspace();
 popupClose();let r=chapters[i];if(!r)return;
 let was=state.playing;
 if(cmp)cmp.close();
 if(desk)desk.clear();
 if(state.loop)setLoop(null,null,false);
 if(!player.walk?.active)camera('director');state.reverse=false;
 if(i===0||i===chapters.length-1||state.speed>2)was=false;
 jump(r[0]-(exact?0:r[3]),!was);buttons();
 if(i>0&&i<chapters.length-1)toast(r[1]+' · '+hm(r[0])+' EDT'+(exact||!r[3]?'':' · '+r[3]+' s lead-in'),2250)
}
function buttons(){
 let b=$('play'),k=state.playing?'pause':'play';
 if(b.dataset.state!==k){b.innerHTML=ico(k);b.dataset.state=k}
 b.setAttribute('aria-label',state.playing?'Pause':'Play');
 for(let id of ['reverse','loop']){
  $(id).classList.toggle('active',state[id]);$(id).setAttribute('aria-pressed',state[id]?'true':'false')
 }
 let found=false;
 for(let x of all('[data-rate]')){
  let on=+x.dataset.rate===state.speed;x.classList.toggle('active',on);x.setAttribute('aria-pressed',on?'true':'false');
  if(on&&x.offsetWidth)found=true
 }
 $('rateLabel').textContent=found?'More':formatRate(state.speed);$('rateMenu').classList.toggle('active',!found);
 $('rateMenu').title='All speeds · '+formatRate(state.speed)+' '+(state.reverse?'backwards':'forwards');
 $('reverse').title=(state.reverse?'Playing backwards · switch to forward':'Switch playback direction')+' (J)';
 $('loop').title=state.loop?'Loop '+timecode(state.a??START)+' – '+timecode(state.b??END):'Set a loop (I and O)';
 let track=$('routeMarks');track.replaceChildren();
 if(state.loop){
  let el=document.createElement('div');el.className='selection';el.style.left=pct(state.a??START)+'%';el.style.width=(pct(state.b??END)-pct(state.a??START))+'%';track.append(el)
 }
 for(let c of chapters.slice(1,-1)){let el=document.createElement('i');el.style.left=pct(c[0])+'%';track.append(el)}
}
function camera(name,values=null,rig=null){
 if(player.walk?.active)player.walk.exit(false);
 if(name!=='custom'&&player.ground?.enabled)player.ground.close(false);
 if(name!=='custom'&&player.landings?.enabled)player.landings.close(false);
 if(name!=='custom'&&player.egress?.enabled)player.egress.close(false);
 if(name==='match'){
  if(typeof rig==='number'||typeof rig==='string')rig=(U.cameras||SOUTH.cameras)[rig];if(!rig?.params)return;
  app.view.set('sFall',rig)
 }else if(name==='custom'){
  if(values)app.view.set(values)
 }else if(name==='director'||name==='plane')app.view.set(directed(state.t,name));
 else if(choices[name])app.view.set(name);
 else return;
 if(name!=='custom'||values)app.opt.wallWindow=0;
 if(name!=='custom'||values)app.opt.wallView=({nSmoke:1,nDust:1,nScars:-1,sSmoke:2,sScars:-2})[name]||0;
 if(name!=='custom'&&!(name==='match'&&rig?.id==='R6387'))app.opt.sootIndex=0;
 U.prepareSection?.(name,app.opt);
 state.camera=name;
 let label=camLabels[name]||(name==='match'?'Matched view':'Free orbit');
 $('cameraName').textContent=label;$('cameraMenu').title=label+' · Cameras (V)';
 $('sourceBound').hidden=name!=='match';
 if(cmp)cmp.matchButton();
 request()
}
function focus(p,span=75,az=30,el=-4,fov=19){
 if(!p||!p.slice(0,3).every(Number.isFinite))return;
 camera('custom',[p[0],p[1],p[2],az,el,span,fov])
}
function change(key,val){
 let o=app.opt;o[key]=val;
 if(val&&key==='thinBank')o.wakeFocus=false;
 if(val&&key==='wakeFocus'){o.thinBank=false;o.trails=true;o.illustrated=true;o.peel=true}
 if(val&&(key==='exposeHeat'||key==='illustrateHeat'))o.floorHeat=true;
 if(key==='quality')app.resize($('world').clientWidth,$('world').clientHeight,true);
 request()
}
function free(){
 if(state.camera!=='custom')camera('custom');
 $('orbitHint').hidden=true
}
function zoom(k){if(player.walk?.active){player.walk.zoom(k);return}if(player.fire?.inside){player.fire.inside.zoom(k);return}app.view.zoom(k);free();request()}
function fineCentre(){return state.grab==='fine'?state.base:state.t}
function fineTrack(){
 let t=fineCentre(),span=state.span,at=state.t,c=$('fineTrack'),w=c.clientWidth,h=c.clientHeight;
 if(w<=0||h<=0)return;
 let key=(Math.floor(t*mx(5,w/span*.8))+'|'+span+'|'+w);
 if(key!==oldFine){
  oldFine=key;
  let g=resizeCanvas(c,w,h),s=span/5;
  if(span===1)s=.25;if(span===.1)s=.025;
  g.clearRect(0,0,w,h);
  g.font='10.5px "Cascadia Mono",Consolas,monospace';g.textAlign='center';g.textBaseline='bottom';
  let i0=Math.floor(5*(t-span)/s)-1;
  for(let j=0;j<=56;j++){
   let i=i0+j,pt=i*s*.2,x=(pt-t+span)*w/(2*span);
   if(x<0||x>w||pt<START||pt>END)continue;
   let major=i%5===0,height=h-13;
   g.fillStyle=major?'#91a7ad':'#4c666d';
   g.fillRect(Math.floor(x),height*(major?.26:.58),1,height*(major?.67:.35));
   if(major&&x>14&&x<w-13&&(i%10===0||w>490)&&(w>175||i%20===0)){
    g.fillStyle='#bed0d2';
    let s2=span>=60?hm(pt).slice(3,8):span<1?mod(pt,1).toFixed(3).slice(1):span===1?mod(pt,60).toFixed(2):('0'+Math.round(mod(pt,60))).slice(-2);
    g.fillText(s2,x,h)
   }
  }
 }
 let pos=clamp(.5+(at-t)*.5/span);
 $('fineCursor').style.left=(100*pos)+'%';
 if(state.grab!=='fine')$('fineSlide').value=0;
 $('fineSlide').setAttribute('aria-valuetext',timecode(state.t))
}
function fineSpan(s){
 state.span=+s;let r=$('fineSlide');r.min=-state.span;r.max=state.span;r.value=0;
 $('scale').querySelector('span').textContent='±'+(s===60?'1 min':s===300?'5 min':s+' s');oldFine=-1;request()
}
function renderClock(){
 let t=state.t,text=hm(t,true);
 if(text!==shown){
  shown=text;$('reading').innerHTML=text.slice(0,8)+'<span>'+text.slice(8)+'</span>';
  let s=pct(t)+'%';$('passed').style.width=s;$('point').style.left=s;
  if(state.grab!=='total')$('total').value=t;
  $('total').setAttribute('aria-valuetext',text+' New York time');
  let [a,b,k]=segment(t),sec=hm(t-START);
  if(k!==oldSeg){for(let el of all('[data-chapter]'))el.classList.toggle('active',+el.dataset.chapter===k);oldSeg=k}
  if(previous!==sec){previous=sec;$('clockPos').textContent=sec+' / '+hm(END-START)}
  if($('whereNow').textContent!==a)$('whereNow').textContent=a;
  if($('delta').textContent!==b)$('delta').textContent=b;
 }
 fineTrack()
}
function orient(){
 let v=app.view.view,a=app.view.fitted?app.view.lockParams(state.t).a:v[3],s='rotate('+(180-a)+' 31 31)';
 $('arrow').setAttribute('transform',s);
 $('trueArrow').setAttribute('transform','rotate('+(151-a)+' 31 31)');
 let x=31+23*sin(a*rad),y=34+23*cos(a*rad);
 $('Nletter').setAttribute('x',x);$('Nletter').setAttribute('y',y);
 if(app.view.fitted){
  let {xmin,ymin,rw,rh}=app.view.lockParams(state.t);
  for(let id of ['sourceBound','ghost'])Object.assign($(id).style,{left:xmin+'px',top:ymin+'px',width:rw+'px',height:rh+'px'})
 }
}
function frame(now=performance.now()){
 raf=0;if(!app||busy)return;
 if(state.playing)update(now);
 const limit=(state.playing||player.walk?.moving)&&!app.opt.renderScale?budgets[mode].pixels:0;
 if(app.ctx.pixelCap!==limit){
  app.ctx.pixelCap=limit;const [w,h]=app.view.dims;app.resize(w,h)
 }
 if(!player.egress?.enabled&&!player.landings?.enabled)player.people?.before();
 player.ground?.before();player.landings?.before(state.t);
 player.accounts?.before(state.t);player.egress?.before(state.t);player.street?.before(state.t);player.traffic?.before(state.t);
 let t=state.t;
 if(state.camera==='director'||state.camera==='plane')app.view.set(directed(t,state.camera));
 if(desk)desk.before(t);player.walk?.tick(now,t);if(!player.fire||player.fire.drawing)app.draw(state.scene==='replay'?state.t:A1-300);
 player.fire?.after?.();
 orient();renderClock();
 if(cmp)cmp.sync();
 player.spanControls?.(t);
 if(desk&&!player.egress?.enabled)desk.draw(t);
 U.sway?.refresh(t,player);
 player.levelPins?.(t);player.decks?.(t);player.late?.(t);player.people?.after(t);player.egress?.after(t);player.signalLabel?.(t);player.street?.after(t);player.traffic?.after(t);player.landings?.after(t);player.ground?.after(t);player.morning?.after(t);
 let flag=$('floorReveal'),show=state.scene==='replay'&&!player.fire&&(U.showHeatCut(t,app.opt)||app.opt.illustrateHeat&&app.opt.floorHeat&&app.ctx.heat?.eyeLevel);
 flag.hidden=!show;
 if(show){
  let msg=(app.opt.exposeHeat?'Floors exposed · air hidden':'Floor '+app.ctx.heat.eyeLevel?.fl+' · ')+(app.opt.illustrateHeat?(app.opt.exposeHeat?' · ':'')+'Illustrative flames':'')+' · Reset';
  if(flag.textContent!==msg)flag.textContent=msg
 }
 ++state.frames;dirty=false;
 if(state.playing||player.walk?.moving)request()
}
function setLoop(a,b,yes=true){
 if(a!=null)a=clamp(a,START,END);
 if(b!=null)b=clamp(b,START,END);
 if(a!=null&&b!=null&&b<a)[a,b]=[b,a];
 if((b??END)-(a??START)<.0005){toast('Choose two different times.');return}
 state.a=a;state.b=b;state.loop=!!yes;
 if(yes&&(state.t<(a??START)||state.t>(b??END)))jump(a??START);
 resetClock();buttons();request()
}
function loopMenu(){
 let s=state;
 popup('loop','<h3>Replay an interval</h3><div class="list">'+
 '<button id="cutIn">Set start here <small>'+timecode(s.a??START)+'</small></button>'+
 '<button id="cutOut">Set end here <small>'+timecode(s.b??END)+'</small></button>'+
 '<button id="here">Loop 10 seconds around now</button>'+
 '<button id="whole">Loop full replay</button><button id="loopClear">Clear loop</button></div><p>Use I and O to mark the start and end.</p>',()=>{
  $('cutIn').onclick=()=>{setLoop(s.t,s.b>s.t?s.b:null,s.b>s.t);popupClose();toast('Loop start · '+timecode(s.t))};
  $('cutOut').onclick=()=>{setLoop(s.a,s.t);popupClose()};
  $('here').onclick=()=>{setLoop(s.t-5,s.t+5);popupClose()};
  $('whole').onclick=()=>{setLoop(null,null);popupClose()};$('loopClear').onclick=()=>{setLoop(null,null,false);popupClose()}
 })
}
function speedPicker(){
 popup('rateMenu','<h3>Playback speed</h3><div class="grid three">'+rates.map(r=>'<button data-speed="'+r+'" class="'+(r===state.speed?'active':'')+'">'+formatRate(r)+'</button>').join('')+'</div><p>1× follows elapsed time. At high speeds, short features pass between display frames.</p>',el=>{
  all('[data-speed]',el).forEach(b=>b.onclick=()=>{changeSpeed(+b.dataset.speed);popupClose()})
 },250)
}
function cameraPicker(){
 let c=state.camera;
 const walk=player.walk?.active;
 let txt='<h3>Explore</h3><div class="grid"><button data-preset="custom" class="'+(!walk&&c==='custom'?'active':'')+'">Free orbit</button><button data-preset="walk" class="'+(walk?'active':'')+'">Walkthrough</button><button data-preset="ground" style="grid-column:1/-1">Ground Zero · buildings and heat</button><button data-preset="opening" style="grid-column:1/-1">North · waving figure</button><button data-preset="streams" style="grid-column:1/-1">North · window smoke</button></div>';
 txt+=presets.map(([title,ls])=>'<h3>'+title+'</h3><div class="grid">'+ls.map(([id,name])=>'<button data-preset="'+id+'" class="'+(c===id?'active':'')+'">'+name+'</button>').join('')+'</div>').join('');
 popup('cameraMenu',txt+'<hr><p>Drag to orbit. Shift-drag or right-drag to pan. R returns to the guided camera. Bearings use the tower grid.</p>',el=>{
  all('[data-preset]',el).forEach(b=>b.onclick=()=>{
   popupClose();let name=b.dataset.preset;
    if(name==='ground'){player.ground.open();return}
    if(player.ground.enabled)player.ground.close(false);
    if(name==='walk'){
     if(desk)desk.untrack();
     player.walk.open();return
    }
   if(name==='streams'){
    if(state.scene!=='replay')closeWorkspace();
    player.egress.atStreams();return
   }
   if(name==='opening'){
    if(state.scene!=='replay')closeWorkspace();
    player.egress.atOpening();return
   }
   if(name==='floor'){workspace('structure');return}
   if(state.scene!=='replay')closeWorkspace();
   if(name==='plane'&&Math.min(abs(state.t-A1),abs(state.t-A2))>5.5)toast('The fitted short approach appears in the final 5.5 seconds before each impact.');
    if(desk)desk.untrack();
    if(player.walk.active&&name==='custom'){player.walk.exit(false);player.camera('custom');return}
    if(player.walk.active)player.walk.exit(false);
    if(Object.hasOwn(U.southStudy.byName,name)){U.southStudy.open(player,name);return}
   if(name==='irBand'){
    if(cmp?.current)cmp.close();
    Object.assign(app.opt,{irBoost:true,irGrid:true,thermal:true,irProject:true});
    cmp.open('R3155',191);changeSpeed(.25)
   }else if(U.isInfraView?.(name)&&!U.irWindow(state.t)){
    if(cmp?.current)cmp.close();
    jump(name==='irVent'||name==='irSouth'?U.sourceTime(U.recordings.R3155,821):U.sourceTime(U.recordings.R3154,731));app.opt.thermal=true
   }
   camera(name)
  })
 },337)
}
function layerPicker(){
 let o=app.opt;
 let groups=[['South collapse',[['peel','Torn east wall and loose panels'],['standing','Exposed uprights · estimated'],['crossMarks','Damage marks on the North Tower'],['ribPoints','Clickable details during the fall'],['wakeFocus','Isolate moving dust trails'],['thinBank','Thin surrounding dust · inspection']]],['People and evacuation',[['vehicles','Vehicles · reported areas'],['gestures','Gestures · illustrated'],['fallFigures','Falls during collapse · simulated'],['throughDust','See figures through dust'],['schematicParts','Separate sections during collapse'],['charcoal','Progressive charcoal finish · illustration'],['contactMarks','Contact patches · simulated'],['streetPeople','Moving people at street level'],['windowPeople','People at windows · estimated'],['streetContext','Additional street activity · scenario'],['showPeopleCount','Show live counter'],['people','Falls before collapse · anonymous'],['keepFigures','Keep estimated resting positions'],['showCourse','Trace selected path'],['peopleOnly','Show selected record alone']]],['Façade studies',[['soot','Soot marks on the façades'],['sootWash','Estimate staining from the window charts'],['sootBlend','Estimate buildup between sightings'],['thermal','Lower patch in infrared views']]],['WTC 7 and the site',[['rollingDust','Advancing dust fronts and extended plume'],['siteSmoke','Lingering site dust and smoke'],['seven','WTC 7 and its roof structures'],['sevenDamage','South and west damage zones'],['sevenFires','WTC 7 fire and local smoke'],['sevenDust','WTC 7 collapse dust and puffs']]],['3D floors',[['deckMotion','Deform floors · true scale'],['deckBlend','Blend between displacement charts'],['deckContact','Illustrate contact after onset'],['coreGaps','Core gaps from impact model'],['deckDatum','Level guides in floor sections']]],['Floor charts',[['floorHeat','Interior heat on the floors'],['roomAir','Smoke inside floors · estimated'],['exposeHeat','Reveal charted floors · hide air'],['illustrateHeat','Flame illustration from hot areas'],['floorBlend','Blend between fire charts'],['altNorth','North · use Case B instead of A'],['altSouth','South · use Case D instead of C']]],
 ['Scene',[['towers','Towers'],['city','Surrounding buildings'],['ground','Land and water'],['planes','Aircraft · final approaches']]],
 ['Air and façade',[['smoke','Smoke'],['smokeFill','Rolling smoke at the walls · estimated'],['fires','Flames and bright stream'],['clouds','Impact and collapse clouds'],['puffs','Puffs and jet-like releases'],['daylight','South cloud lighting from footage'],['windows','North window rows'],['reports','Timed report observations'],['uncertain','Additional North candidates']]],
 ['Motion',[['sway','South Tower sway'],['swayBoost','Magnify sway 8× in the model'],['debris','Solid shapes and debris'],['measured','Falling image tracks'],['trails','Dust trails and forks'],['illustrated','Illustrative pieces and flecks'],['colorParts','Colour tracked North panels'],['tip','Test a solid at the fork tip'],['flash','Recorded brightening'],['faint','Fainter North points'],['tracks','Mark active observations']]]];
 let text='<h3>Rendering</h3><div class="grid three">'+[['draft','Light'],['regular','Standard'],['high','High']].map(([k,v])=>'<button data-quality="'+k+'" class="'+(o.quality===k?'active':'')+'">'+v+'</button>').join('')+'</div><div class="grid"><button id="resetOpt">Restore layers</button><button id="cutFog">Clear the air</button></div>';
 text+='<h3>Playback GPU use</h3><div class="grid three">'+Object.entries(budgets).map(([k,b])=>'<button data-budget="'+k+'" aria-pressed="'+(k===mode)+'" class="'+(mode===k?'active':'')+'" style="text-align:center">'+b.title+'<br><small>'+b.fps+' fps</small></button>').join('')+'</div><div id="budgetHelp" style="font-size:12px;line-height:1.45;margin:7px 0 10px;color:#37525a"></div>';
 if(state.scene==='replay'&&state.mode==='replay'&&state.t>=A1&&state.t<C1)text+='<div class="grid"><button id="sootHere">Inspect soot here</button><button id="openSmoke">Smoke and soot</button></div>';
 text+='<section class="puffControls"><div class="row"><label for="puffGain">Puff density</label><output id="puffRead" for="puffGain"></output></div><input type="range" min="25" max="400" step="5" id="puffGain" aria-label="Puff density, percent"><div class="grid"><button id="puffReset">Reset density</button><button id="puffList">Find puffs & jets</button></div></section>';
 const sw=abs(state.t-C1)<abs(state.t-C2)?1:2,secs=state.t-(sw===1?C1:C2);
 const sectionURL='core.html?w='+sw+'&mode=';
 text+='<h3>Core sections</h3><p>'+link(sectionURL+'breakup'+(secs>=-1&&secs<=32?'&dt='+secs.toFixed(3):''),'Collapse')+' · '+link(sectionURL+'fit','Refit steel')+' · '+link(sectionURL+'puffs','Dust puffs')+'</p>';
 for(let [k,items] of groups)text+='<hr><h3>'+k+'</h3>'+items.map(([id,text])=>'<label><input type="checkbox" data-layer="'+id+'"'+(o[id]?' checked':'')+'>'+text+'</label>').join('');
 text+='<h3>North brightening · recording</h3><select id="glintCam">'+option(0,'All plotted views',!o.glintView)+Object.entries(FACADE.review.names).filter(([n])=>NORTH.flashes.some(x=>+n===x[1])).map(([n,v])=>option(n,v,+n===o.glintView)).join('')+'</select><p>The tip test is hypothetical. Brightness markers combine recordings and depend on the original sightline. “Clear the air” hides smoke, puffs and trails.</p>';
 popup('layerMenu',text,el=>{
  const reflectBudget=()=>{
   for(const b of all('[data-budget]',el)){
    const active=b.dataset.budget===mode;
    b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))
   }
   const r=budgets[mode];
   $('budgetHelp').textContent='Up to '+r.fps+' fps'+(r.pixels?' · '+(r.pixels/1e6).toFixed(2)+' MP during playback':' at selected quality')+'. Pause for full detail. Replay timing stays the same.'
  };
  for(const b of all('[data-budget]',el))b.onclick=()=>{selectBudget(b.dataset.budget,true);reflectBudget()};
  reflectBudget();
  let checks=all('[data-layer]',el);
  let list=document.createElement('div');list.className='grid';list.innerHTML='<button id="wallCards">Fork records</button><button id="wallMatch">Match 19:16</button>';
  el.querySelector('[data-layer=thinBank]').parentElement.after(list);
  $('wallCards').onclick=()=>{popupClose();workspace('evidence',{source:'SouthWall'})};
  $('wallMatch').onclick=()=>{popupClose();U.southStudy.match(player,false)};
  if($('sootHere')){
   $('sootHere').onclick=()=>{popupClose();player.inspectWall()};
   $('openSmoke').onclick=()=>{popupClose();player.showStudy('soot')}
  }
  let gain=$('puffGain'),display=()=>{
   gain.value=Math.round(100*o.puffDensity);
   $('puffRead').value=o.puffs?gain.value+'%':'Off';
   gain.setAttribute('aria-valuetext',gain.value+' percent');
  };
  gain.oninput=()=>{o.puffs=true;o.puffDensity=+gain.value/100;reflect()};
  $('puffReset').onclick=()=>{o.puffs=true;o.puffDensity=U.opts.puffDensity;reflect()};
  $('puffList').onclick=()=>workspace('evidence',{source:'Releases'});
  display();
  let study=document.createElement('button');study.className='secondary';study.textContent='View sway measurements';study.id='openSway';study.onclick=()=>workspace('evidence',{key:'SW01'});el.querySelector('[data-layer=swayBoost]').parentElement.after(study);
  let reflect=()=>{for(let b of checks)b.checked=o[b.dataset.layer];$('glintCam').value=o.glintView;display();request()};
  for(let b of checks)b.onchange=()=>{change(b.dataset.layer,b.checked);reflect()};
  all('[data-quality]',el).forEach(b=>b.onclick=()=>{change('quality',b.dataset.quality);for(let q of all('[data-quality]',el))q.classList.toggle('active',b===q)});
  $('glintCam').onchange=e=>change('glintView',+e.target.value);
  $('cutFog').onclick=()=>{for(let k of ['clouds','smoke','trails','puffs'])o[k]=false;reflect()};
  $('resetOpt').onclick=()=>{if(o.wallView<0)o.wallView=-o.wallView;for(let b of checks){let k=b.dataset.layer;o[k]=U.opts[k]}o.puffDensity=U.opts.puffDensity;o.glintView=0;reflect()}
 },307)
}
function workspace(name,query=null){
 if(player.walk?.active)player.walk.exit();
 popupClose();
 player.ground?.close(false);player.landings?.close(false);
 if(name==='population'){player.egress.population();return}
 if(player.egress?.enabled)player.egress.close(true);
 if(!desk)return;
 if(name==='replay'){closeWorkspace();return}
 if(state.mode===name&&!query){closeWorkspace();return}
 desk.open(name,query);
 $('side').hidden=false;state.mode=name;
 for(let el of all('[data-mode]'))el.classList.toggle('active',el.dataset.mode===name);
 rescale()
}
function closeWorkspace(){
 if(desk)desk.close();
 state.mode='replay';$('side').hidden=true;
 for(let el of all('[data-mode]'))el.classList.toggle('active',el.dataset.mode==='replay');
 rescale()
}
function goTime(){
 let txt='<p>New York time on 11 September 2001, from 00:00:00 to 18:00:00 EDT. Enter hours, minutes and seconds. A decimal fraction is optional.</p><form id="jumpForm" class="row"><input class="big" id="goInput" aria-label="New York time" required value="'+hm(state.t,true)+'"><button type="submit" class="primary">Go</button></form><p id="badClock" hidden></p><h3>Go directly to an event</h3><div class="row">'+chapters.map((c,i)=>'<button data-go="'+i+'">'+hm(c[0])+' · '+esc(c[1])+'</button>').join('')+'</div>';
 dialog('Go to time',txt,el=>{
  let g=$('goInput');g.focus();g.select();
  $('jumpForm').onsubmit=e=>{
   e.preventDefault();let m=g.value.trim().match(/^(\d{1,2}):([0-5]\d)(?::([0-5]\d(?:\.\d{1,6})?))?$/),t=m?+m[1]*3600+(+m[2])*60+(+(m[3]||0)):NaN;
   if(!(t>=START&&t<=END)){$('badClock').hidden=false;$('badClock').textContent='Enter a time in this replay, such as 09:03:01.25.';g.focus();return}
   $('modal').close();if(state.scene!=='replay')closeWorkspace();jump(t)
  };
  all('[data-go]',el).forEach(b=>b.onclick=()=>{$('modal').close();chapter(+b.dataset.go,true)})
 })
}
function keyboard(){
 let rows=[['V','Cameras · Walkthrough or Free orbit'],['W A S D','Walkthrough · move'],['Space twice','Walkthrough · fly or walk'],['Shift','Walkthrough · sprint'],['Space / Ctrl','Walkthrough · jump or rise / descend'],['P','Walkthrough · play or pause'],['Space','Play or pause outside Walkthrough'],['←  /  →','Step one 30 Hz study frame'],['Shift + arrows','Move one second'],['Ctrl + arrows','Move ten seconds'],['I  /  O','Set the beginning and end of a loop'],['J','Change direction'],['[  /  ]','Slower or faster'],['0','Return to 1× forward'],['1  2  3  4','Twin Towers · impacts and collapses'],['5  /  6','Afternoon or WTC 7 collapse'],['Shift + 1–6','Jump to the exact anchor'],['Home  /  End','Start or end of replay'],['G','Enter a New York time'],['R','Follow the event again'],['V  /  L','Cameras or layers'],['C','Compare or close footage'],[',  /  .','Previous or next decoded source frame'],['F','Toggle full screen'],['Esc','Close a menu, panel or comparison']];
 dialog('Explore the reconstruction','<p>Drag the scene to orbit. Shift-drag or use the right mouse button to move the view. Scroll or pinch to zoom. Select the clock to go to any instant.</p><p>The top timeline spans the full event. The shorter ruler lets you scrub around the playhead. Select its ± control to change the scale. Chapter times are approximate synchronization anchors.</p><table>'+rows.map(([k,v])=>'<tr><td class="mono">'+k+'</td><td>'+v+'</td></tr>').join('')+'</table>')
}
function navigateKey(e){
 if($('modal').open||e.metaKey||e.altKey)return;
 if(player.walk?.key(e)){e.preventDefault();return}
 let k=e.key.toLowerCase();
 if(k==='escape'){
  if(!$('pop').hidden)popupClose();
  else if(player.ground?.enabled)player.ground.close();
  else if(player.landings?.enabled)player.landings.close();
  else if(player.egress?.enabled)player.egress.close();
  else if(state.mode!=='replay')closeWorkspace();
  else if(cmp?.current)cmp.close();
  return
 }
 if(e.target.closest('#gzPanel')&&e.key!=='Escape')return;
 if(e.target.matches('input:not([type=range]),select,textarea,#puffGain')||e.ctrlKey&&k!=='arrowleft'&&k!=='arrowright')return;
 if(e.target.matches('#pfSeek,#swSeek,#page input[type=range]')&&['home','end','arrowleft','arrowright','arrowup','arrowdown','pageup','pagedown'].includes(k))return;
 if(player.fire?.inside?.nav(e)){e.preventDefault();return}
 let left=k==='arrowleft';
 if(k===' '&&e.target.closest('#observationLabels button,header nav button,#evPane button,#evStatus,#landPane button'))return;
 if(k===' '){if(!e.repeat)toggle()}
 else if(left||k==='arrowright'){step(left?-1:1,e.ctrlKey?10:e.shiftKey?1:0)}
 else if(k==='j')reverse();
 else if(k==='home')chapter(0);
 else if(k==='end')chapter(chapters.length-1);
 else if(k==='i'){setLoop(state.t,state.b>state.t?state.b:null,state.b>state.t);toast('Loop start · '+timecode(state.t))}
 else if(k==='o'){setLoop(state.a,state.t);toast('Loop set · '+timecode(state.a??START)+' – '+timecode(state.b??END))}
 else if(k==='['||k===']'){
  let i=rates.findIndex(n=>n>=state.speed);if(i<0)i=rates.length-1;
  changeSpeed(rates[clamp(i+(k==='['?-1:1),0,rates.length-1)]);toast(formatRate(state.speed),1200)
 }
 else if(e.code==='Digit0'){state.reverse=false;changeSpeed(1)}
 else if(/^Digit[1-6]$/.test(e.code))chapter(+e.code.slice(-1),e.shiftKey);
 else if(k==='r')$('homeView').click();
 else if(k==='v')cameraPicker();
 else if(k==='l')layerPicker();
 else if(k==='c'){if(cmp?.current)cmp.close();else cmp?.menu()}
 else if(k==='.'||k===',')cmp?.step(k===','?-1:1);
 else if(k==='-'||k==='_')zoom(1.19);
 else if(k==='+'||k==='=')zoom(1/1.19);
 else if(k==='f')$('full').click();
 else if(k==='g')goTime();
 else if(k==='?')keyboard();
 else return;
 e.preventDefault()
}
function saveView(){
 pause();let v=new URLSearchParams();
 v.set('t',state.t.toFixed(5));v.set('rate',state.speed);if(state.reverse)v.set('dir','-1');
 if(state.loop)v.set('loop',[state.a??START,state.b??END].join(','));
 v.set('view',state.camera);
 if(state.camera==='custom')v.set('camera',app.view.view.map(x=>+x.toFixed(4)).join(','));
 player.walk?.store(v);
 if(state.selected&&!player.walk?.active)v.set('item',state.selected.key);
 if(cmp?.current)v.set('clip',cmp.current.id);
 if(player.samples?.key)v.set('review',player.samples.key);
 player.ground?.store(v);player.landings?.store(v);player.egress?.store(v);player.street?.store(v);player.traffic?.store(v);
 let opt=Object.entries(app.opt).filter(([k,r])=>r!==U.opts[k]&&k in U.opts).map(([k,r])=>k+'~'+(typeof r==='boolean'?+r:r));
 if(opt.length)v.set('layers',opt.join(','));
 if(state.mode!=='replay')v.set('panel',state.mode);
 if(player.fire){v.delete('layers');v.delete('view');v.delete('camera');for(let [k,x] of Object.entries(player.fire.hashes()))v.set(k,x)}
 const local=location.protocol==='file:';
 let url=location.href.split('#')[0]+'#'+v.toString();
 try{history.replaceState(null,'',url)}catch(e){}
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url).then(()=>toast(local?'View copied · link uses the local folder':'Link to this view copied')).catch(fallback);
 else fallback();
 function fallback(){dialog('Link to this view','<p>'+(local?'Use this link on this computer while the folder stays in place.':'Copy this link to share the current time and view.')+'</p><textarea id="copyLink" rows="4" style="width:100%">'+esc(url)+'</textarea>',()=>{$('copyLink').select()})}
}
function restore(){
 if(player.walk?.active)player.walk.exit(false);
 let v=new URLSearchParams(location.hash.slice(1)),cam=v.get('view'),code=v.get('clip'),it=v.get('item');
 let panel=v.get('panel'),mark=SOOT.findIndex(r=>r.key===v.get('wall'));
 if(!v.size)return;
 player.ground?.close(false);player.landings?.close(false);player.people?.cancel();player.egress?.close(false);player.street?.clear();player.traffic?.close(false);
 pause();if(state.mode!=='replay')closeWorkspace();
 if(state.loop||state.a!==null||state.b!==null)setLoop(null,null,false);
 if(cmp?.current)cmp.close();if(desk)desk.clear();
 // A shared link is a complete layer state, including its defaults.
 if(cam||mark>=0||v.has('layers')){
  let old=app.opt.quality;
  Object.assign(app.opt,U.opts);
  if(old!==app.opt.quality)app.resize($('world').clientWidth,$('world').clientHeight,true)
 }
 let t=mark>=0&&!v.has('t')?SOOT[mark].at:v.has('t')?+v.get('t'):NaN;
 if(t>START-1&&t<END+1)jump(t);
 if(panel==='evidence')workspace(panel);
 if(it&&desk)desk.showKey(it);
 if(code&&cmp)cmp.open(code,null,false);
 if(t>START-1&&t<END+1)jump(t);
 state.reverse=v.get('dir')==='-1';
 changeSpeed(+v.get('rate')||1);
 if(v.has('loop')){let [a,b]=v.get('loop').split(',').map(Number);if(a>=START&&b<=END&&b>a)setLoop(a,b)}
 if(mark>=0){
  camera('custom',U.sootLens(SOOT[mark]));
  change('sootIndex',mark+1)
 }else if(cam==='custom'&&v.has('camera')){
  let p=v.get('camera').split(',').map(Number);
  if(p.length===7&&p.every(Number.isFinite)&&p[5]>0&&p[5]<8000&&p[6]>=1&&p[6]<=135)camera(cam,p)
 }else if(cam==='match'&&cmp?.current?.camera!=null)camera('match',null,cmp.current.camera);
 else if(cam&&Object.hasOwn(camLabels,cam))camera(cam);
 if(panel&&['structure','recovery'].includes(panel))workspace(panel);
 for(let r of (v.get('layers')||'').split(',')){
  let [k,x]=r.split('~');if(!Object.hasOwn(U.opts,k))continue;
  if(typeof U.opts[k]==='boolean')change(k,x==='1');
  else if(typeof U.opts[k]==='number'&&Number.isFinite(+x))change(k,k==='puffDensity'?clamp(+x,.25,4):k==='deckAt'?clamp(+x,-30.83,30.83):k==='deckSide'?clamp(Math.round(+x),-1,3):k==='deckCut'?clamp(Math.round(+x),0,2):+x);
  else if(k==='quality'&&Object.hasOwn(U.baseQuality,x))change(k,x)
 }
 if(panel==='fires'||panel==='failures')workspace(panel,v);
 if(v.has('review'))player.samples?.restore(v.get('review'));
 if(v.has('walk')&&!panel)player.walk.open(v);
 else if(v.has('ground')&&!panel)player.ground?.open(v.get('ground'),v);
 else if(v.has('landing'))player.landings?.restore(v);
 else if(v.has('vehicle')||v.has('vehicles'))player.traffic?.restore(v);
 else if(v.get('sighting')==='streams')player.egress?.atStreams(v.has('t')?state.t:35192);
 else if(v.get('sighting')==='opening')player.egress?.atOpening(v.has('t')?state.t:34200);
 else if(v.has('sill'))player.egress?.fromLink(v);
 else if(v.has('arrivals'))player.morning?.restore(v);else if(v.has('outside'))player.street?.restore(v);
 else if(v.has('account'))player.accounts?.restore(v);
 else if(v.has('naudet'))player.crew?.restore(v);
 else if(v.has('fdny'))player.fdny?.restore(v);
 else if(v.has('evac')||v.has('agent'))player.egress?.restore(v);
 else if(panel==='population'||v.has('population'))player.egress?.population();
 else if(v.has('person')||v.has('people'))player.people?.restore(v);
 else if(v.has('path'))player.motion?.jump(v.get('path'));
 else if(v.has('pulse'))player.motion?.pulse(v.get('pulse'));
 else if(v.has('chart'))player.showChart?.(v.get('chart'));
 else if(['ir','site','seven','soot','motion'].includes(v.get('study')))player.showStudy?.(v.get('study'));
 request()
}
function scrub(){
 for(let fine of [false,true]){
  let el=$(fine?'fineSlide':'total'),tag=$(fine?'fineGuide':'guide');
  function begin(){pause();state.base=state.t;state.grab=fine?'fine':'total'}
  function end(){
   if(!state.grab)return;
   state.grab='';tag.hidden=true;if(fine)el.value=0;request()
  }
  function h(e){
   let box=el.parentElement.getBoundingClientRect(),x=clamp((e.clientX-box.x)/box.width);
   let t=fine?fineCentre()+(x*2-1)*state.span:mix(START,END,x);
   tag.hidden=false;tag.style.left=clamp(box.width*x,52,mx(52,box.width-52))+'px';tag.textContent=timecode(t)
  }
  el.onpointerdown=e=>{begin();try{el.setPointerCapture(e.pointerId)}catch(_){}h(e)};
  el.oninput=()=>{
   let key=!state.grab;if(key)begin();let t=fine?state.base+(+el.value):+el.value;
   jump(t);tag.textContent=timecode(t);if(key)end()
  };
  el.onpointerup=end;el.onlostpointercapture=end;el.onpointercancel=end;el.onpointermove=h;
  el.onpointerleave=()=>{if(!state.grab)tag.hidden=true}
 }
}
function controls(){
 let el=$('space'),a=new Map(),prior=null;
 el.oncontextmenu=e=>e.preventDefault();
 el.onpointerdown=e=>{
  if(e.button>2)return;
  a.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId);prior=null;
 };
 el.onpointermove=e=>{
  if(!a.has(e.pointerId))return;
  if(e.pointerType==='mouse'&&!e.buttons){a.delete(e.pointerId);prior=null;return}
  if(e.shiftKey||e.buttons===2||e.buttons===4||a.size===2){player.egress?.pan();player.street?.pan()}
  let q=a.get(e.pointerId),x=e.clientX,y=e.clientY;a.set(e.pointerId,[x,y]);if(desk)desk.untrack();
  if(a.size===2){
   let [[x1,y1],[x2,y2]]=[...a.values()];
   let d=Math.hypot(x1-x2,y1-y2),u=(x1+x2)/2,v=(y1+y2)/2;
   if(prior&&d>2&&prior.d>2){let ctrl=player.fire?.inside||app.view;ctrl.zoom(prior.d/d);ctrl.adjust(u-prior.u,v-prior.v,true)}
   prior={u,v,d}
  }else if(a.size===1){
   (player.fire?.inside||app.view).adjust(x-q[0],y-q[1],e.shiftKey||e.buttons===2||e.buttons===4||state.mode==='recovery'||player.ground?.plan)
  }
  free();request()
 };
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{a.delete(e.pointerId);prior=null};
 el.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?14:1)*.0012,-.52,.52)))},{passive:false});
 el.ondblclick=()=>player.walk?.active?null:player.fire?.reset?player.fire.reset():player.fire?.inside?$('fiReset').click():$('homeView').click();
 $('zoomIn').onclick=()=>zoom(.75);$('zoomOut').onclick=()=>zoom(1/.75);
 $('homeView').onclick=()=>{if(player.walk?.active){player.walk.exit();return}if(player.ground?.enabled){player.ground.aim();return}if(player.landings?.enabled){player.landings.aim();return}if(player.egress?.enabled){player.egress.aim();return}if(player.fire?.reset){player.fire.reset();return}if(state.scene!=='replay')closeWorkspace();if(desk)desk.untrack();app.opt.sootIndex=0;for(let k of ['isolate','slice','cutaway','line','framing','slabs','city','core','exposeHeat','illustrateHeat'])app.opt[k]=U.opts[k];camera('director')};
 $('northUp').onclick=()=>{if(desk)desk.untrack();let v=app.view.view;v[3]=180;v[4]=89.99;camera('custom',v)};
 $('floorReveal').onclick=()=>{if(app.opt.exposeHeat)app.opt.exposeHeat=false;else app.opt.illustrateHeat=false;request()};
 $('floorMenu').onclick=()=>{
  let time=state.t,w=state.selected?.wtc||((cmp?.current?.anchor==='S'||cmp?.current?.anchor==='B')&&time<=C2+80?2:time<A2+900||time>=C2?1:2);
  w=w===1?1:2;
  let i=app.ctx.heat?.eyeLevel;if(i)w=i.w;
  let c=U.heatCase(w,app.opt),a=U.clock[w];
  let m=time<a.at+900?a.at+900:time>=a.fail?a.at+(w===2?45:75)*60:time;
  if(m!==time){jump(m);toast('Floor charts · '+hm(m)+' EDT')}
  workspace('fires',{case:c,map:'inside',floor:i?.fl,flame:'1',blend:app.opt.floorBlend?'1':'0',t:m})
 };
 $('cameraMenu').onclick=cameraPicker;$('layerMenu').onclick=layerPicker;$('clipMenu').onclick=()=>cmp.menu();
 $('stops').innerHTML=chapters.map(([t,k,name,lead,glyph],j)=>'<button data-chapter="'+j+'" title="'+esc(name)+' · '+hm(t)+' EDT'+(lead?' · Shift-click for exact time':'')+'">'+(glyph?ico(glyph):'<i></i>')+'<span>'+k+'</span>'+(glyph?'':'<small>'+hm(t)+'</small>')+'</button>').join('');
 all('[data-chapter]').forEach(b=>b.onclick=e=>chapter(+b.dataset.chapter,e.shiftKey));
 $('timeButton').onclick=goTime;
 $('restart').onclick=()=>{state.reverse=false;setLoop(null,null,false);chapter(0)};
 $('before').onclick=e=>step(-1,e.shiftKey?1:0);$('after').onclick=e=>step(1,e.shiftKey?1:0);
 $('loop').onclick=loopMenu;$('play').onclick=toggle;$('reverse').onclick=reverse;
 all('[data-rate]').forEach(b=>b.onclick=()=>changeSpeed(+b.dataset.rate));
 $('rateMenu').onclick=speedPicker;
 $('scale').onclick=()=>popup('scale','<h3>Fine ruler</h3><div class="grid">'+[.1,1,5,10,30,60,300].map(x=>'<button data-span="'+x+'" class="'+(x===state.span?'active':'')+'">±'+(x>=60?x/60+' min':x+' s')+'</button>').join('')+'</div>',el=>all('[data-span]',el).forEach(b=>b.onclick=()=>{fineSpan(+b.dataset.span);popupClose()}),184);
 all('[data-mode]').forEach(b=>b.onclick=()=>workspace(b.dataset.mode));
 $('brand').onclick=()=>workspace('replay');$('closeSide').onclick=closeWorkspace;
 $('help').onclick=keyboard;$('share').onclick=saveView;
 $('method').onclick=()=>desk.method();
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){toast('Full screen unavailable in this window.')}};if(!document.fullscreenEnabled)$('full').hidden=true;
 document.addEventListener('keydown',navigateKey);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.playing)pause()});
 window.addEventListener('resize',()=>{popupClose();buttons();rescale()});
 window.addEventListener('hashchange',restore);
 let observer=new ResizeObserver(rescale);observer.observe($('world'));
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();$('loadMsg').textContent='The graphics context was suspended. Restoring the view…';$('loader').hidden=false});
 el.addEventListener('webglcontextrestored',()=>{rescale();$('loader').hidden=true});
 scrub();fineSpan(10);buttons()
}
function startup(){
 try{
  busy=true;app=U.makeScene($('space'));player.app=app;player.opt=app.opt;player.view=app.view;
  cmp=U.compare(player);player.compare=cmp;desk=U.inspect(player);player.desk=desk;
  player.levelPins=U.liveLevels?.(player);player.decks=U.deckControls?.(player);player.late=U.dayControls?.(player);player.people=U.peopleControls?.(player);player.egress=U.egressControls?.(player);player.fdny=U.fdnyControls?.(player);player.accounts=U.namedAccounts.init(player);player.street=U.streetControls?.(player);player.crew=U.duaneStudy?.(player);player.traffic=U.trafficControls?.(player);player.samples=U.sampleTools?.(player);
  player.ground=U.groundStudy.init(player);player.landings=U.landingStudy.init(player);player.morning=U.morning.init(player);
  player.signalLabel=U.openingStudy.label(player);player.walk=U.walkthrough.setup(player);player.spanControls=U.southStudy.setUp();controls();rescale();restore();
  let w=$('world').clientWidth,h=$('world').clientHeight;
  app.resize(w,h,true);
  // Compile only the passes needed for the requested view.
  if(raf){cancelAnimationFrame(raf);raf=0}
  busy=false;frame(performance.now());$('loader').hidden=true;
  document.documentElement.dataset.ready='yes'
 }catch(e){
  console.error(e);$('loader').hidden=false;$('loadMsg').textContent='The replay could not start. Check that WebGL 2 is enabled in your browser and reload. '+e.message;
  document.querySelector('.loadBar').hidden=true
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startup,{once:true});else startup()
})(SiteStudy);
