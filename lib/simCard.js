/* Pick the people rendered in each room. The short card is independent of
   the camera and clock until a user explicitly chooses Focus or Follow. */
((U)=>{
'use strict';
const {egressStudy:E,escapeRoutes:R}=U;
const {min,max,hypot,abs}=Math;
const roles=['Civilian','Building staff','Security','Warden or helper','Firefighter','Police officer','Medical responder','Assisted occupant'];
function setup(player){
 const {app,view,state:s,egress:eg}=player,{ctx}=app;
 const {$,ico,esc,dialog,toast}=U.ui,world=$('world');
 const card=document.createElement('aside'),pin=document.createElement('div');
 card.id='simCard';pin.id='simPin';card.hidden=pin.hidden=true;
 card.setAttribute('aria-label','Selected person');
 pin.setAttribute('aria-hidden','true');
 card.innerHTML='<div class="scTop">'+ico('sim')+'<div><div class="scTitle"><strong id="scName"></strong><span id="scId"></span></div><div id="scStatus"></div></div><button id="scClose" aria-label="Close person details">'+ico('x')+'</button></div>'+
 '<div class="scLine">'+ico('towers')+'<span id="scPlace"></span></div><div class="scLine">'+ico('stairs')+'<span id="scStep"></span></div>'+
 '<div class="scActions"><button id="scFollow" aria-pressed="false">'+ico('target')+'Follow</button><button id="scFocus" title="Centre the camera once">'+ico('focusBox')+'Focus</button><button id="scRoute">'+ico('path')+'Route</button></div>'+
 '<div class="scFoot"><small id="scNote"></small><button id="scMore" title="Open more controls for this person">More '+ico('next')+'</button></div>';
 world.append(card,pin);
 const set=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v};
 const active=()=>s.mode==='replay'&&s.scene==='replay'&&!player.ground?.enabled&&!player.compare?.current&&!player.landings?.enabled;
 const area=()=>eg.enabled?'population':player.walk?.active?'walk':'replay';
 let a=null,source='',tracking=false,own=false,prevMode=null,modeAtPick='',nativeAtPick=null;
 const state=t=>a?E.state(a,t,{},!eg.enabled||eg.state.floorMotion):null;
 function stop(){
  if(!a)return;
  tracking=false;
  if(own&&eg.enabled&&eg.state.agent===a){
   eg.unlink();eg.setMode(prevMode==='follow'?'floor':prevMode||'floor',false);
   modeAtPick=eg.state.mode;nativeAtPick=eg.state.agent
  }
  own=false
 }
 function dismiss(keep=false){
  if(!a)return;
  if(!keep)stop();
  a=null;own=tracking=false;card.hidden=pin.hidden=true;
  world.classList.remove('simSelected');player.request()
 }
 function select(actor){
  if(!actor||!active())return;
  if(a)dismiss();
  if(player.street.model.selected||player.street.anchor)player.street.clear();
  if(player.traffic?.selected)player.traffic.close(false);
  a=actor;source=area();
  if(eg.enabled&&eg.state.agent)eg.pan();
  if(eg.enabled&&world.clientWidth<680)eg.minimize(true);
  modeAtPick=prevMode=eg.state.mode;nativeAtPick=eg.state.agent;
  world.classList.add('simSelected');card.hidden=false;
  const ink=E.roles[a.role]?.[1]||'#9fe9ee';
  card.style.setProperty('--simInk',ink);pin.style.setProperty('--simInk',ink);
  set('scName',a.record?a.name:roles[a.role]||'Person');set('scId',a.record?'':a.id);
  pin.dataset.caption=a.record?a.name:a.id;
  set('scNote',a.record?'Public account · estimated between reports':a.extra?'Street activity · simulated':a.shift?'Night shift · simulated route':a.lastFloor?'Estimated movement · anonymous':'Simulated route');
  $('scMore').hidden=!!a.record;
  $('scRoute').title=a.record?'Open the timeline and sources':'Open route and timing';
  $('scRoute').innerHTML=ico('path')+(a.record?'Record':'Route');
  after(s.t);player.request()
 }
 // Use the same positions used for drawing, including displaced slabs and sway.
 function corrected(q){
  if(!q||eg.enabled||q.p?.street)return q;
  for(const obj of [ctx.roomActors,ctx.sills]){
   const slots=obj?.info?.spots;
   if(!slots)continue;
   for(let i=0;i<slots.length;i+=4)if(slots[i]===a){q.x=slots[i+1];q.y=slots[i+2];q.z=slots[i+3];return q}
  }
  return q
 }
 function pick(x,y,walking=false){
  if(!active()||eg.enabled)return false;
  const hit=player.lenses?.pick(x,y);
  if(hit){select(hit);return true}
  let best=Infinity,winner=null,depth=1;
  for(const obj of [ctx.roomActors,ctx.sills]){
   const spots=obj?.info?.spots;if(!spots?.length)continue;
   for(let i=0;i<spots.length;i+=4){
    const [actor,px,py,pz]=[spots[i],spots[i+1],spots[i+2],spots[i+3]];
    const [ax,ay,z]=view.project([px,py,pz+.18]);
    if(z>1||z< -1)continue;
    const [bx,by]=view.project([px,py,pz+1.62]);
    const u=bx-ax,v=by-ay,len=hypot(u,v);
    const pos=U.clamp(((x-ax)*u+(y-ay)*v)/(len*len+.0001));
    const dist=hypot(ax+pos*u-x,ay+pos*v-y);
    if(dist>U.clamp(len*.225,8,56))continue;
    const score=dist+.12*abs(pos-.55);
    if(score<best-.15||abs(score-best)<.15&&z<depth){best=score;depth=z;winner=actor}
   }
  }
  if(!winner&&walking&&app.opt.streetPeople)winner=ctx.street?.pick(x,y,s.t);
  if(!winner)return false;
  select(winner);return true
 }
 function describe(q){
  if(!q)return [s.t<a.at?'Before arrival':a.exit!=null&&s.t>=a.exit?'Exited':a.shift?'Shift ended':'No later position',a.extra?'Street level':R.name(a.w),'Outside this route’s time range'];
  const stair=R.letters(a.w)[a.a],out=q.p.street||a.extra;
  const place=out?'Street level':R.name(a.w)+' · '+(q.basement?'B1':'Floor '+q.floor);
  if(a.record)return [q.earlier?'Earlier report':q.away?'Position unknown':q.travel?'Estimated movement':'Reported location',q.away?'Last report · '+place:place,q.away?'No later position shown':q.travel?q.segment:q.row.title||q.caption];
  if(q.kind==='stairs')return ['On the stairs',place,'Stair '+stair+' · '+(q.p.hi>q.p.lo?'Ascending':'Descending')];
  if(q.transfer)return ['Stair transfer',place,'Stair '+stair];
  if(q.upper)return [q.estimate?'Upper floor estimate':'Last modelled area',place,q.action||'No confirmed onward route'];
  const mode=q.routine?'On the floor':out?q.kind==='commute'?'Arriving':'Outside':({lift:'In an elevator',stand:'On the floor',queue:'In a queue',wait:'Waiting',lobby:'In the lobby',approach:'Approaching',unknown:'Last modelled area',walk:'Walking'})[q.kind]||'Moving';
  return [mode,place,q.work||q.p.label||'Estimated movement']
 }
 function after(t){
  if(!a)return;
  if(!active()||source!==area()||eg.enabled&&(modeAtPick!==eg.state.mode||nativeAtPick!==eg.state.agent)){dismiss(true);return}
  const q=corrected(state(t));
  const [status,place,step]=describe(q);
  // Speeds are in simulated metres per second regardless of playback
  // rate. Do not attach a simulated gait measurement to a public record.
  const pace=q&&!a.record&&!q.away&&q.kind!=='lift'&&Number.isFinite(q.speed)&&q.speed>.01?
   ' · '+(q.speed<.1?q.speed.toFixed(2):q.speed.toFixed(1))+' m/s':'';
  set('scStatus',status+pace);set('scPlace',place);set('scStep',step);
  const toggle=$('scFollow');
  if(toggle.getAttribute('aria-pressed')!==String(tracking)){
   toggle.setAttribute('aria-pressed',String(tracking));
   toggle.innerHTML=tracking?ico('stopFollow')+'Stop':ico('target')+'Follow'
  }
  toggle.title=tracking?'Stop following and keep this view':'Track this person at the current clock speed';
  toggle.disabled=!tracking&&(!q||q.away);$('scFocus').disabled=!q||q.away;
  pin.hidden=true;
  if(!q||q.away||own)return;
  const [x,y,d]=view.project([q.x,q.y,q.z+.94]),[W,H]=view.dims;
  if(d< -1||d>1||x<0||x>W||y<0||y>H)return;
  const top=view.project([q.x,q.y,q.z+1.91]);
  const size=U.clamp(hypot(x-top[0],y-top[1])+5,10,min(158,H*.36));
  pin.style.setProperty('--ring',size+'px');
  pin.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)';pin.hidden=false
 }
 function keepClock(f){
  const playing=s.playing,reverse=s.reverse;f();s.reverse=reverse;
  if(playing&&!s.playing)player.play()
 }
 function position(q){
  const v=view.view,out=q.p.street||a.extra,indoor=!out&&!eg.enabled;
  const [cx,cy]=R.centre[a.w]||[q.x,q.y];
  let az=v[3],el=out?16:eg.enabled?17:5;
  let span=out?6.6:eg.enabled?6.8:3.2;
  if(indoor){
   const dx=q.x-cx,dy=q.y-cy;
   if(max(abs(dx),abs(dy))>25)az=Math.atan2(dx,dy)/U.rad;
   if(player.lenses?.mode==='people')span=a.w===7?13:q.kind==='stairs'?4.35:5.4
  }
  return [q.x,q.y,q.z+1,az,el,span,indoor?61:45]
 }
 function centre(follow=false){
  if(!a)return;
  const q=corrected(state(s.t));if(!q||q.away)return;
  if(tracking)stop();
  if(eg.enabled&&follow){
   prevMode=eg.state.mode;own=tracking=true;
   keepClock(()=>eg.follow(a,s.t));modeAtPick=eg.state.mode;nativeAtPick=eg.state.agent
  }else{
   tracking=follow;
   if(player.walk?.active)player.walk.face(q);
   else{
    if(eg.enabled)eg.pan();
    player.camera('custom',position(q))
   }
  }
  player.request()
 }
 function before(t){
  if(!a||!tracking||own||source!==area())return;
  if(s.camera!=='custom'){dismiss(true);return}
  const q=state(t);if(!q||q.away)return;
  if(player.walk?.active){player.walk.face(q);return}
  const v=view.view;
  if(player.lenses?.mode==='scene'&&!q.p.street&&!a.extra&&!eg.enabled)player.lenses.set('people');
  v[0]=q.x;v[1]=q.y;v[2]=q.z+1;view.set(v)
 }
 function more(){
  const item=a;if(!item)return;
  const held=own;dismiss(true);
  if(held)return;
  keepClock(()=>{
   if(!eg.enabled&&(item.extra||E.current(item,s.t)?.street))player.street.select(item,false,true);
   else eg.follow(item,s.t)
  })
 }
 function route(){
  if(!a)return;
  if(!a.extra){player.egress.details(a);return}
  const item=a;
  dialog('Street route · '+item.id,'<div class="evDialog"><p>Illustrative street activity, excluded from evacuation counts.</p>'+
   item.steps.map((p,i)=>'<button data-seek-extra="'+i+'"><time>'+U.hm(p.start)+'</time><span>'+esc(p.label)+'</span></button>').join('')+'</div>',el=>{
    for(const b of el.querySelectorAll('[data-seek-extra]'))b.onclick=()=>{
     $('modal').close();player.jump(item.steps[+b.dataset.seekExtra].start);centre()
    }
   })
 }
 $('scFollow').onclick=()=>{if(tracking){stop();player.request()}else centre(true)};
 $('scFocus').onclick=()=>centre(false);$('scRoute').onclick=route;
 $('scMore').onclick=more;$('scClose').onclick=()=>dismiss();
 function store(v){
  if(!a)return;
  v.set('sim',a.record?'story-'+a.slug:a.id);
  if(tracking)v.set('followSim','1')
 }
 function restore(v){
  const id=v.get('sim');if(!id)return;
  const byID=E.build().morning.byID;
  const actor=id.startsWith('story-')?U.namedAccounts.records.find(k=>k.slug===id.slice(6)):
   Object.hasOwn(byID,id)?byID[id]:ctx.street?.get(id);
  if(!actor?.id||!(actor.record||actor.steps))return;
  select(actor);if(a&&v.get('followSim')==='1'){
   if(eg.enabled&&eg.state.agent===actor){tracking=own=true}
   else if(s.camera==='custom')tracking=true;
   else centre(true)
  }
 }
 return {select,pick,after,before,dismiss,store,restore,pan:()=>{if(tracking){stop();player.request()}},get selected(){return a},get tracking(){return tracking}}
}
U.simCard=setup
})(SiteStudy);
