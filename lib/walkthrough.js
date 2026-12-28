/* Eye level and free flight are run on a monotonic clock, independent
   of the research timeline. There is no extra render loop. */
((U)=>{
'use strict';
const {S,H,clock,clamp,mod,walkSpace:space,stairWalk:stairs}=U;
const {abs,cos,sin,min,max,round,hypot,PI}=Math,rad=PI/180;
const {$,ico,popup,popupClose,toast}=U.ui;
const name=w=>w===1?'North':'South',wrap=a=>mod(a+180,360)-180;
const flights=new Set(['Space','ControlLeft','ControlRight','KeyC','KeyQ']);
const steps=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
const icons={
 step:'M14.3 3.9a1.55 1.55 0 1 1-3.1 0 1.55 1.55 0 1 1 3.1 0M6 13l1.4-4.5 4.8-1.9 3.2 5.1 3.5.7M12.2 7l-1.8 6.4 4 2.8 1.6 5.2M9 17l-3.6 4.1',
 fly:'M2 13.5 21 3l-6 18-3.3-7.2Zm9.7.3L21 3',
 place:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.4 2.65c-.95.5-1.4 1.04-1.4 2.35M12 17h.01',
 x:'M5 5l14 14M5 19 19 5',
 aim:'M2 12h5m10 0h5M12 2v5m0 10v5M18.8 12a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 0 1 13.6 0Z',
 dash:'M3 7h5M2 12h4M3 17h5M10 6l6 6-6 6m6-12 6 6-6 6'
};
function symbol(k){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'}
function setup(player){
 const {app,view,state:s,opt:o,request}=player,{ctx}=app;
 const world=$('world'),canvas=$('space'),keys=new Set(),touch=new Set();
 const nav=document.createElement('div');
 nav.id='walkPanel';nav.hidden=true;
 nav.innerHTML='<div id="walkReticle" aria-hidden="true"></div>'+
  '<div id="walkRack" role="group" aria-label="Walkthrough">'+
  '<button id="walkPlaces" type="button" title="Change position or floor" aria-haspopup="true">'+symbol('place')+'<span id="walkRoom"></span>'+ico('down')+'</button>'+
  '<button id="walkFlight" type="button" title="Double-tap Space to switch modes"><span id="walkGlyph"></span><span id="walkMode"></span></button>'+
  '<button id="walkHelp" title="Walkthrough controls" aria-label="Walkthrough controls" type="button" aria-haspopup="true">'+symbol('help')+'</button>'+
  '<button id="walkExit" title="Return to previous camera" aria-label="Leave walkthrough and return to previous camera" type="button">'+symbol('x')+'</button></div>'+
  '<div id="walkTip" aria-live="polite"></div>'+
  '<div id="walkStick" role="group" aria-label="Move"><div></div></div>'+
  '<div id="walkPace"><button type="button" id="walkRun" title="Hold to sprint" aria-label="Sprint">'+symbol('dash')+'</button><button type="button" id="walkBelow" title="Descend" aria-label="Descend">'+ico('down')+'</button><button type="button" id="walkLift" title="Jump or rise" aria-label="Jump or rise">'+ico('up')+'</button></div>';
 world.append(nav);
 // Keep this control independent of the camera menu, even in the icon-only
 // layout and when the narrow viewport hides the zoom keys.
 const toggle=document.createElement('button');
 toggle.id='walkToggle';toggle.type='button';
 toggle.setAttribute('aria-controls','walkPanel');
 toggle.innerHTML=symbol('step')+'<span>Walkthrough</span><i aria-hidden="true"></i>';
 $('viewBtns').before(toggle);
 function syncToggle(){
  toggle.setAttribute('aria-pressed',String(active));
  toggle.querySelector('span').textContent=active?'Exit walk':'Walkthrough';
  toggle.title=active?'Leave Walkthrough and restore your view':'Explore at eye level · WASD to move · double Space to fly';
 }
 toggle.onclick=()=>{
  popupClose();
  if(active){exit();return}
  if(player.ground?.enabled)player.ground.close(false);
  open()
 };
 let active=false,stage,prior,walking,room,flight=false,falling=false,vz=0;
 let x=0,y=0,z=0,b=0,p=0,fov=68,last=0,lastSpace=-1e6,drag=null,stick=null,joyX=0,joyY=0,refresh=0;
 let lastCut=-5000,tipTimer=0,tipUntil=0,airStatus='',cool=0,skipVertical=false;
 function tip(msg,ms=3100){
  const node=$('walkTip');clearTimeout(tipTimer);
  node.textContent=msg;node.hidden=false;
  tipUntil=performance.now()+ms;
  tipTimer=setTimeout(()=>node.hidden=true,ms)
 }
 const pressed=k=>keys.has(k)||touch.has(k),run=()=>pressed('ShiftLeft')||pressed('ShiftRight');
 const locked=()=>document.pointerLockElement===canvas;
 const eye=()=>[x,y,z,b,p,fov];
 function status(){
  const title=walking?.stair?name(walking.w)+' · '+stairs.tag(walking.stair)+' · F'+walking.f:room?name(room.w)+' · F'+room.f:flight?'Flight · '+Math.round(z)+' m':abs(x-61)<65&&abs(y+9)<70?'Plaza':'Street';
  const k=title+'|'+flight+'|'+run();
  if(airStatus===k)return;
  airStatus=k;$('walkRoom').textContent=title;
  $('walkGlyph').innerHTML=symbol(run()?'dash':flight?'fly':'step');
  $('walkMode').textContent=run()?'Sprint':flight?'Flying':'Walking';
  $('walkFlight').setAttribute('aria-pressed',String(flight));
  $('walkFlight').setAttribute('aria-label',flight?'Switch to walking':'Switch to flight');
  $('walkBelow').hidden=!flight;
  nav.classList.toggle('walkAir',flight)
 }
 function look(){
  const a=b*rad,e=p*rad,d=2.2,r=d*cos(e);
  // Keep the projection origin fixed when changing pitch, zoom or aspect.
  view.set([x+r*sin(a),y+r*cos(a),z+d*sin(e),wrap(b+180),-p,2*d*Math.tan(.5*fov*rad),fov]);
  room=walking?.deck||stage.room(x,y,z,s.t);
  ctx.walk.room=room;
  status()
 }
 function face(q){
  // Keep the viewer at their existing eye position while tracking a person.
  const dx=q.x-x,dy=q.y-y;
  b=wrap(Math.atan2(dx,dy)/rad);p=clamp(Math.atan2(q.z+1-z,hypot(dx,dy))/rad,-88.8,88.8)
 }
 function aim(dx,dy){
  player.simCard?.pan();
  if(!Number.isFinite(dx+dy))return;
  const gain=fov/max(200,view.dims[1]);
  b=wrap(b+dx*gain*1.32);p=clamp(p-dy*gain*1.24,-88.8,88.8);
  cool=performance.now()+135;request()
 }
 function recenter(){
  joyX=joyY=0;stick=null;
  $('walkStick').firstElementChild.style.transform=''
 }
 function stop(){
  keys.clear();touch.clear();recenter();drag=null;skipVertical=false;lastSpace=-1e6;
  if(active){status();request()}
 }
 function release(){if(locked())document.exitPointerLock?.()}
 function pickPoint(px,py,pz,bearing,pitch,lens,fly=false){
  stop();falling=false;vz=0;flight=fly;
  x=px;y=py;z=pz;b=wrap(bearing);p=clamp(pitch,-88.8,88.8);fov=clamp(lens,28,96);
  walking=null;
  if(!flight){
   const landed=stage.landing(x,y,z,s.t);
   if(landed){x=landed.x;y=landed.y;z=landed.z;walking=landed.q}
   else flight=true
  }
  last=performance.now();look();request()
 }
 function goto(w=0,f=1,keep=false){
  const current=room;
  f=clamp(round(f)||1,1,110);
  if(!w){pickPoint(61,28,space.eye,-124,10,69);return}
  const [cx,cy]=S.centre[w],base=S.z[w][f];
  let u=w===1?-16:15,v=w===1?23:-14,h=w===1?-57:71;
  if(f===1){u=w===1?24:10.668;v=w===1?10.668:24;h=w===1?-83:183}
  else if(w===1&&f>=103){u=-19.6;v=24.8;h=-31}
  else if(w===1&&f===95){u=-23;v=11;h=-65}
  else if(w===2&&f>=77&&f<=84){u=11;v=-7;h=49}
  if(keep&&current){u=x-S.centre[current.w][0];v=y-S.centre[current.w][1]}
  const gone=s.t>=clock[w].fail;
  pickPoint(cx+u,cy+v,base+min(space.eye,(S.z[w][f+1]??S.roof[w])-base-.76),keep&&current?b:h,keep&&current?p:-3,keep?fov:70,gone);
  if(gone)tip('At the former level in flight. Rewind to see the floor.',4600)
 }
 function staircase(w,f,a,down){
  const mark=stairs.start(w,f,a,down);
  if(!mark){tip('That flight is outside the model. Choose a different floor.');return false}
  const q=stage.storey(w,f),gone=s.t>=clock[w].fail;
  pickPoint(mark.x,mark.y,mark.z+q.height,mark.bearing,down?-29:12,74,gone);
  if(gone)tip('At the former landing in flight. Rewind to see the stairs.',4400);
  else if(stairs.disabled(mark.r,s.t))tip('Stair '+stairs.tag(mark.r)+' · The dashed line marks a modelled route interruption.',4700);
  else tip('Stair '+stairs.tag(mark.r)+' · Move forward and turn '+(down?'left':'right')+' on the landing.',4100);
  return true
 }
 function toggleFly(auto=false){
  if(!flight||auto){
   walking=null;flight=true;falling=false;vz=0;
   if(auto)keys.clear();
   tip(auto?'The floor changed. Staying here in flight.':'Flying · Space up · Ctrl or C down · Shift faster')
  }else{
   const q=stage.landing(x,y,z,s.t);
   if(!q){tip('No walkable surface here. Fly to the plaza or choose a floor.');return}
   x=q.x;y=q.y;walking=q.q;flight=false;
   z=clamp(z,q.z,stage.ceiling(walking));falling=z>q.z+.01;vz=0;
   tip('Walking · Space to jump · Shift to sprint')
  }
  status();request()
 }
 function jump(now){
  if(now-lastSpace<=335&&now>=lastSpace){
   lastSpace=-1e6;toggleFly();skipVertical=!flight;return
  }
  lastSpace=now;
  if(!flight&&!falling){falling=true;vz=4.84}
 }
 function heldMove(){
  if(joyX||joyY||drag||falling||touch.size)return true;
  for(const k of keys)if(steps.has(k)||flight&&flights.has(k))return true;
  return false
 }
 function move(dt,t){
  const turn=+pressed('ArrowRight')-pressed('ArrowLeft');
  const pitch=+pressed('ArrowUp')-pressed('ArrowDown');
  if(turn)b=wrap(b+turn*dt*83);
  if(pitch)p=clamp(p+pitch*dt*62,-88.8,88.8);
  const ahead=+pressed('KeyW')-pressed('KeyS')-joyY,side=+pressed('KeyD')-pressed('KeyA')+joyX;
  const up=+(!skipVertical&&pressed('Space'))-(pressed('ControlLeft')||pressed('ControlRight')||pressed('KeyC')||pressed('KeyQ'));
  if(!ahead&&!side&&!falling&&(!flight||!up))return;
  const speed=flight?(run()?30:7.2):(run()?5.67:2.25);
  const travel=dt*speed/max(1,hypot(side,ahead,flight?up:0)),theta=b*rad;
  const dx=(ahead*sin(theta)+side*cos(theta))*travel,dy=(ahead*cos(theta)-side*sin(theta))*travel;
  if(flight){
   x=clamp(x+dx,-2700,2700);y=clamp(y+dy,-2700,2700);z=clamp(z+travel*up,.16,2200);return
  }
  for(let axis=0;axis<2;axis++){
   if(!(axis?dy:dx))continue;
   const px=axis?x:x+dx,py=axis?y+dy:y;
   const next=stairs.move(walking,x,y,px,py,t,stage);
   if(next==='cut'){
    if(performance.now()-lastCut>2800){lastCut=performance.now();tip('Route interrupted at the impact zone. The boundary is schematic.')}
    continue
   }
   if(next===false)continue;
   x=px;y=py;walking=next
  }
  const floor=stage.level(walking,x,y,t),cap=stage.ceiling(walking);
  if(falling){
   const a=17.4;
   z+=dt*(vz-.5*a*dt);vz=max(-22,vz-a*dt);
   if(z>=cap){vz=min(0,vz);z=cap}
   if(z<=floor){falling=false;vz=0;z=floor}
  }else z=floor
 }
 function advance(now,t){
  // Resolve the final partial interval on keyup, even if no frame was
  // presented during a short keypress (e.g. during a shader rebuild).
  if(now<=last)return;
  let dt=min(.85,(now-last)*.001);last=now;
  for(;dt>1e-7;dt-=.01)move(min(.01,dt),t)
 }
 function tick(now,t){
  if(!active)return;
  if(s.mode!=='replay'||s.scene!=='replay'||player.egress?.enabled||player.landings?.enabled||player.compare?.current){
   exit(false);return
  }
  if(!flight&&walking&&t>=clock[walking.w].fail)toggleFly(true);
  // Playback, scrubbing, resizing and pausing by themselves never move
  // the eye. Substeps stop a low refresh rate tunnelling through a column.
  advance(now,t);
  look()
 }
 function nextFloor(inc){
  if(!room){places();return}
  goto(room.w,clamp(room.f+inc,1,110),true)
 }
 function key(e){
  if(!active||e.metaKey||e.altKey||$('modal').open)return false;
  if(e.target.closest('input:not([type=range]), textarea,select,[contenteditable=true]'))return false;
  const k=e.code;
  if(k==='Escape'){
   if(!$('pop').hidden)return false;
   if(locked()){release();return true}
   exit();return true
  }
  if(k==='KeyP'&&!e.ctrlKey){
   if(!e.repeat){if(s.playing)player.pause();else player.play()}
   return true
  }
  if(k==='PageUp'||k==='PageDown'){if(!e.repeat)nextFloor(k==='PageUp'?1:-1);return true}
  if(k==='KeyM'){if(!e.repeat)lock();return true}
  if(k==='Space'&&e.target.closest('#pop button,#modal button'))return false;
  if(e.target.matches('input[type=range]')&&k.startsWith('Arrow'))return false;
  if(!(steps.has(k)||k==='Space'||flight&&flights.has(k)))return false;
  if(e.repeat||keys.has(k))return true;
  if(heldMove())advance(e.timeStamp,s.t);else last=e.timeStamp;
  keys.add(k);if(k==='Space')jump(e.timeStamp);
  status();request();return true
 }
 function up(e){
  if(!active)return;
  if(keys.has(e.code))advance(e.timeStamp,s.t);
  if(e.code==='Space')skipVertical=false;
  if(keys.delete(e.code)){cool=performance.now()+80;status();request()}
 }
 function lock(){
  if(locked()){release();return}
  if(!canvas.requestPointerLock){tip('Drag to look around.');return}
  try{canvas.requestPointerLock()?.catch(()=>tip('Mouse capture is unavailable here. Drag to look.'))}
  catch(e){tip('Drag to look around.')}
 }
 function places(){
  release();stop();
  const w=room?.w||1,f=room?.f||1;
  const mark=room?'Floor '+room.f+' · '+name(room.w)+' Tower':flight?'Flight':'Street level';
  popup('walkPlaces','<h3>'+mark+'</h3>'+
   '<div id="walkTowerChoice" class="grid"><button data-w="1" aria-pressed="'+(w===1)+'">North Tower</button><button data-w="2" aria-pressed="'+(w===2)+'">South Tower</button></div>'+
   '<form id="walkLevel"><label for="walkNum">Floor</label><input type="number" inputmode="numeric" min="1" max="110" step="1" required id="walkNum" value="'+f+'"><button type="submit">Go</button></form>'+
   '<div id="walkStairs" role="group" aria-label="Start on a stair landing"></div>'+
   '<h3>Locations</h3><div class="grid" id="walkSites"><button data-loc="0,1">Plaza</button><button data-loc="3,1">North entrance</button><button data-loc="1,1">North lobby</button><button data-loc="2,1">South lobby</button>'+
   '<button data-loc="1,104">North · 104</button><button data-loc="2,80">South · 80</button></div>'+
   '<button id="walkAir" type="button" aria-pressed="'+!!o.roomAir+'">Indoor smoke · '+(o.roomAir?'On':'Off')+'</button><p>Page Up and Page Down change floors. Your replay time stays fixed.</p>',el=>{
   const air=$('walkAir');
   air.onclick=()=>{
    player.change('roomAir',!o.roomAir);
    air.setAttribute('aria-pressed',String(!!o.roomAir));air.textContent='Indoor smoke · '+(o.roomAir?'On':'Off');request()
   };
   let tower=w;
   for(const b of el.querySelectorAll('[data-w]'))b.onclick=()=>{
    tower=+b.dataset.w;
    for(const j of el.querySelectorAll('[data-w]'))j.setAttribute('aria-pressed',String(b===j));
    options()
   };
   function options(){
    const n=+$('walkNum').value,group=$('walkStairs');
    group.innerHTML='';
    if(!Number.isInteger(n)||n<1||n>110)return;
    const buttons=[];
    for(const down of [true,false])for(let a=0;a<3;a++){
     const point=stairs.start(tower,n,a,down);
     if(!point)continue;
     const btn=document.createElement('button');
     const id=stairs.tag(point.r),to=n+(down?-1:1);
     const phrase='Stair '+id+' '+(down?'down':'up')+' to floor '+to;
     btn.type='button';btn.textContent=id+(down?' ↓':' ↑');
     btn.title=phrase;btn.setAttribute('aria-label',phrase);
     btn.dataset.stair=id+(down?'-':'+');
     btn.onclick=()=>{
      popupClose();staircase(tower,n,a,down);canvas.focus({preventScroll:true})
     };
     buttons.push(btn)
    }
    const label=document.createElement('h3');
    label.textContent=buttons.length?'Start at stairs':'No stairs mapped here';
    group.append(label,...buttons)
   }
   $('walkNum').addEventListener('input',options);options();
   const go=(w,f)=>{
    popupClose();
    if(w===3)pickPoint(37,10.668,space.eye,-90,0,68);
    else goto(w,f,w>0&&!!room&&w===room.w&&f>1&&f!==104&&f!==80);
    canvas.focus({preventScroll:true})
   };
   $('walkLevel').onsubmit=e=>{e.preventDefault();go(tower,+$('walkNum').value)};
   for(const el0 of el.querySelectorAll('[data-loc]'))el0.onclick=()=>go(...el0.dataset.loc.split(',').map(Number))
  },300)
 }
 function help(){
  release();stop();
  popup('walkHelp','<h3>Walkthrough</h3><div id="walkGuide">'+
   [['W A S D','Move'],['Mouse drag','Look around'],['Shift','Sprint'],['Space','Jump or rise'],['Space twice','Toggle flight'],['Ctrl or C','Descend'],['P','Play or pause'],['PgUp / PgDn','Change floor'],['Wheel','Change field of view'],['M','Capture or free mouse'],['Esc','Release mouse or exit']].map(([a,b])=>'<b>'+a+'</b><span>'+b+'</span>').join('')+
   '</div><p>Choose a stair in the floor menu. Walk to the landing, turn round the rail and continue. A dashed line marks an estimated route limit. On touch, use the left stick and swipe the view. Tap twice on the up control to fly. Flight passes through walls. The clock never carries your camera.</p>',null,318)
 }
 function open(params=null){
  if(active)return;
  const before=app.view.view;
  const current=app.camera.position.clone(),fitted=!!view.fitted;
  if(s.mode!=='replay')player.closeWorkspace();
  if(player.compare?.current)player.compare.close();player.landings?.close(false);player.egress?.close(false);
  player.desk?.untrack?.();player.people?.cancel();player.street?.clear();player.traffic?.close(false);
  prior={view:before,options:{}};
  if(!stage)stage=space.stage(ctx);
  const set={towers:true,slabs:true,ground:true,slice:false,isolate:false,cutaway:false,exposeHeat:false,deckCut:0,wallView:0,wallWindow:0,sootIndex:0};
  for(const [k,v] of Object.entries(set)){prior.options[k]=[o[k],v];o[k]=v}
  player.camera('custom');
  active=true;ctx.walk={room:null};view.walk=true;
  world.classList.add('walking');
  nav.hidden=false;syncToggle();
  $('cameraName').textContent='Walkthrough';$('cameraMenu').title='Walkthrough · Cameras (V)';
  const arr=(params?.get('eye')||'').split(',').map(Number),loc=params?.get('walk');
  if(arr.length===6&&arr.every(Number.isFinite)&&abs(arr[0])<=2700&&abs(arr[1])<=2700&&arr[2]>0&&arr[2]<2201){
   pickPoint(...arr,loc==='fly');
   if(!flight&&abs(z-arr[2])<.78)z=arr[2]
  }else if(loc==='1'||loc==='2'){
   const n=+params.get('floor')||1,id=(params.get('stair')||'').toUpperCase();
   if(!/^[ABC]$/.test(id)||!staircase(+loc,n,'ABC'.indexOf(id),params.get('dir')==='down'))goto(+loc,n)
  }
  else if(loc==='plaza')goto();
  else if(loc==='entry')pickPoint(37,10.668,space.eye,-90,0,68);
  else if(loc==='fly')pickPoint(103,48,36,-131,-8,69,true);
  else{
   const q=stage.room(current.x,current.y,current.z,s.t);
   const onSite=current.z>0&&current.z<8&&abs(current.x)<207&&abs(current.y)<235;
   if((q||onSite)&&!fitted)pickPoint(current.x,current.y,current.z,before[3]+180,-before[4],69);
   else{
    const at=stage.room(...before.slice(0,3),s.t);
    if(at&&!fitted&&before[5]<55)goto(at.w,at.f);
    else goto()
   }
  }
  stop();request();canvas.focus({preventScroll:true});
  if(performance.now()>tipUntil)tip(matchMedia('(pointer:coarse)').matches?'Drag to look · Left stick to move · Double-tap ↑ to fly':'WASD move · Drag to look · Double-space to fly · Shift sprint',5200)
 }
 function exit(back=true){
  if(!active)return;
  release();stop();active=false;view.walk=false;ctx.walk=null;
  clearTimeout(tipTimer);tipUntil=0;$('walkTip').hidden=true;
  nav.hidden=true;world.classList.remove('walking','walkLock');syncToggle();
  for(const [k,[old,override]] of Object.entries(prior.options))if(o[k]===override)o[k]=old;
  $('cameraName').textContent='Free orbit';$('cameraMenu').title='Free orbit · Cameras (V)';
  if(back)player.camera('custom',prior.view);
  request()
 }
 function store(v){
  if(!active)return;
  v.set('walk',flight?'fly':room?room.w:'plaza');
  if(room)v.set('floor',room.f);
  v.set('eye',eye().map(x=>+x.toFixed(6)).join(','));
  v.set('camera',prior.view.map(x=>+x.toFixed(5)).join(','))
 }
 function input(){
  const on=(el,type,fn,opt)=>el.addEventListener(type,fn,opt);
  const trap=e=>{e.preventDefault();e.stopImmediatePropagation()};
  on(window,'keyup',up,true);
  on(window,'blur',stop);
  on(document,'visibilitychange',()=>{if(document.hidden){stop();release()}});
  on(document,'pointerlockchange',()=>{
   if(!active){release();return}
   stop();world.classList.toggle('walkLock',locked());
   tip(locked()?'Mouse look · Esc releases the cursor for the timeline':'Cursor free · Drag to look')
  });
  on(document,'mousemove',e=>{if(active&&locked())aim(e.movementX,e.movementY)});
  on(canvas,'pointerdown',e=>{
   if(!active)return;
   trap(e);
   if(locked()){release();return}
   if(drag||e.button>2)return;
   drag=[e.pointerId,e.clientX,e.clientY,0];canvas.setPointerCapture(e.pointerId);
   canvas.focus({preventScroll:true})
  },true);
  on(canvas,'pointermove',e=>{
   if(!active||!drag||drag[0]!==e.pointerId)return;
   trap(e);drag[3]+=Math.hypot(e.clientX-drag[1],e.clientY-drag[2]);aim(e.clientX-drag[1],e.clientY-drag[2]);drag[1]=e.clientX;drag[2]=e.clientY
  },true);
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(canvas,ev,e=>{
   if(!active||!drag||drag[0]!==e.pointerId)return;
   if(ev==='pointerup'&&e.button===0&&drag[3]<4){
    const r=canvas.getBoundingClientRect();
    player.simCard?.pick(e.clientX-r.left,e.clientY-r.top,true)
   }
   drag=null;cool=performance.now()+66;request();e.stopImmediatePropagation()
  },true);
  on(canvas,'dblclick',e=>{if(active){trap(e);lock()}},true);
  const joy=$('walkStick');
  function steer(e){
   const r=joy.getBoundingClientRect(),u=(e.clientX-r.left-r.width*.5)/(.38*r.width),v=(e.clientY-r.top-r.height*.5)/(.38*r.height),n=max(1,hypot(u,v));
   joyX=u/n;joyY=v/n;
   joy.firstElementChild.style.transform='translate('+joyX*r.width*.32+'px,'+joyY*r.height*.32+'px)';
   request()
  }
  on(joy,'pointerdown',e=>{
   trap(e);if(stick!=null)return;
   last=performance.now();stick=e.pointerId;joy.setPointerCapture(stick);steer(e)
  });
  on(joy,'pointermove',e=>{if(e.pointerId===stick)steer(e)});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(joy,ev,e=>{if(e.pointerId===stick){recenter();request()}});
  for(const [id,k] of [['walkRun','ShiftLeft'],['walkBelow','KeyC'],['walkLift','Space']]){
   const el=$(id);
   on(el,'pointerdown',e=>{
    trap(e);if(!heldMove())last=e.timeStamp;else advance(e.timeStamp,s.t);el.setPointerCapture(e.pointerId);touch.add(k);
    if(k==='Space')jump(performance.now());status();request()
   });
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(el,ev,e=>{
    if(touch.has(k))advance(e.timeStamp,s.t);touch.delete(k);if(k==='Space')skipVertical=false;status();request()
   })
  }
  $('walkExit').onclick=()=>exit();$('walkPlaces').onclick=places;$('walkHelp').onclick=help;
  $('walkFlight').onclick=()=>{toggleFly();canvas.focus({preventScroll:true})}
 }
 syncToggle();input();
 return {open,exit,tick,key,store,goto,places,stop,look,eye,face,staircase,zoom(k){fov=clamp(fov*k,28,96);request()},
  get active(){return active},get flying(){return flight},get room(){return room},
  get moving(){return active&&(heldMove()||performance.now()<cool)}}
}
U.walkthrough={setup}
})(SiteStudy);
