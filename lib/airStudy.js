/* A common inspector for known operations and angular sightings.
   The edited shots use a separate clip clock. They never start on the day timeline. */
((U)=>{
'use strict';
const helix='<svg aria-hidden="true" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="M6 3h20m-10 0v4M2 6l1 6 8 1 3 4h10q3 0 1-4l-4-5q-1-1-4-1h-4l-3 3H3m18 7v3m-6-3v3m-4 0h13l2-1M18 8v5h6"/></svg>';
const sourceNames={account:'Crew account',area:'General area',image:'Image track',view:'Fitted sight line',sector:'Camera sector',clip:'Clip time only'};
const groups=[['all','All'],['police','Police'],['news','News'],['seen','Hoboken'],['survey','Guard']];
const two=n=>String(n).padStart(2,'0');
const movieTime=u=>two(Math.floor(u/60))+':'+two(Math.floor(u%60));
function setup(player){
 const {$,esc}=U.ui,{state:s,app,view}=player,o=app.opt,A=U.airTracks;
 const host=$('world'),tab=document.createElement('button'),box=document.createElement('aside');
 tab.type='button';tab.id='showFlights';tab.innerHTML=helix+'Air traffic';
 tab.setAttribute('aria-controls','airPanel');tab.setAttribute('aria-expanded','false');
 tab.title='Police, news helicopters and sightings from Hoboken';
 $('operations').append(tab);
 box.id='airPanel';box.hidden=true;box.setAttribute('aria-label','Helicopters and sightings');
 box.innerHTML='<div class="airHeader"><button type="button" id="airFold" aria-controls="airChoices" aria-expanded="true">'+helix+'<b>Air traffic</b><span id="airFoldIcon">−</span></button><button id="airClose" aria-label="Close air traffic">×</button></div>'+
  '<div id="airChoices"><div id="airGroups" role="group" aria-label="Aircraft group">'+groups.map(([id,label])=>'<button data-airgrp="'+id+'">'+label+'</button>').join('')+'</div>'+
  '<div id="airSelectRow"><button id="airBack" aria-label="Previous observation">‹</button><select id="airCue" aria-label="Observation and time"></select><button id="airNext" aria-label="Next observation">›</button></div>'+
  '<div id="airIdentity"><strong id="airLabel"></strong><span id="airBasis"></span></div><p id="airNote"></p>'+
  '<div id="airCaution"></div></div>'+
  '<div id="airSeat" role="group" aria-label="Aircraft camera"><button data-seat="follow" title="Move with the aircraft and keep your orbit angle">Follow</button><button data-seat="aboard" title="Look towards the site from the estimated position">Aboard</button><button data-seat="wide" title="Look across the area">Wide</button><button data-seat="river" title="The sight line from the Hoboken waterfront">River</button></div>'+
  '<div id="airReadout"><output id="airState"></output><button id="airGo">Watch</button></div>'+
  '<div id="airControl"><input id="airSlider" type="range" aria-label="Position in this flight window" min="0" step="0.01" value="0"><div class="airRuler"><span id="airStart"></span><span id="airEnd"></span></div></div>'+
  '<footer><span>3D paths are estimates</span><a id="airGuide" href="docs/air-traffic.html" target="_blank" rel="noopener">Sources ↗</a></footer>';
 host.append(box);
 const buttons=[...box.querySelectorAll('[data-seat]')],tabs=[...box.querySelectorAll('[data-airgrp]')],menu=$('airCue'),slider=$('airSlider');
 const book=A.cues.map((e,index)=>({...e,index,p:A.byId.get(e.id)}));
 let selection=null,group='all',started=false,mode='',lastPoint=null,windowIndex=[],frozen=0,stamp=0,movie=false,prev=null,endWatch=false;
 const seconds=()=>selection.p.edit?o.flightClip:s.t;
 const ref=(p,t)=>movieTime(p.first*1001/30000+(t-p.t));
 const label=(e,t=e.t)=>e.p.edit?'Clip '+ref(e.p,t):e.p.broad?'Afternoon':U.hm(t);
 const modeName=k=>({aboard:'Aboard',follow:'Follow',wide:'Wide',river:'Hoboken'})[k]||'Orbit';
 function compact(yes){
  box.classList.toggle('airSmall',yes);$('airChoices').hidden=yes;$('airFold').setAttribute('aria-expanded',String(!yes));
  $('airFoldIcon').textContent=yes?'+':'−';$('airFold').querySelector('b').textContent=yes&&selection?selection.p.label:'Air traffic'
 }
 function setMode(m){
  mode=m;lastPoint=null;o.aboardAircraft=m==='aboard'&&started?selection.id:'';
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.seat===m&&started));
 }
 function stopFollow(){setMode('');movie=false;endWatch=false}
 function clearClip(){
  o.flightStudy='';delete o.flightClip;movie=false;host.classList.remove('airClip');stamp=0
 }
 function close(refresh=true,restore=false){
  if(box.hidden)return;
  stopFollow();clearClip();started=false;
  host.classList.remove('airInspect');box.hidden=true;tab.setAttribute('aria-expanded','false');
  if(restore&&prev&&s.camera==='custom'){
   if(prev.name==='custom'||prev.name==='match')app.view.set(prev.v);
   else player.camera(prev.name)
  }
  prev=null;if(refresh)player.request()
 }
 function stage(){
  if(!prev)prev={name:s.camera,v:view.view};
  if(s.mode!=='replay')player.closeWorkspace();
  if(player.egress?.enabled)player.egress.close(false);
  if(player.ground?.enabled)player.ground.close(false);
  if(player.landings?.enabled)player.landings.close(false);
  player.walk?.active&&player.walk.exit(false);
  if(player.compare?.current)player.compare.close();
  if(player.steel?.enabled)player.steel.close(false);
  player.desk?.clear();player.people?.cancel();player.street?.clear();player.traffic?.close(false);player.simCard?.dismiss();
  player.lenses?.set('scene');player.pause();
  player.camera('custom');
  if(view.fitted){view.adjust(0,0,false)}

  Object.assign(o,{helicopters:true,isolate:false,section:false,line:false,framing:false,peopleOnly:false,slice:false,deckCut:0});
 }
 function describe(){
  const c=selection,p=c.p;
  menu.value=String(c.index);$('airLabel').textContent=p.label;$('airBasis').textContent=sourceNames[p.source];
  $('airNote').textContent=c.detail;
  $('airCaution').textContent=p.edit?'Recording time unknown. The background shows the model at noon.':p.broad?'The afternoon time is illustrative.':p.crew==='seen'?'Assumed depth and aircraft type.':'';
  $('airGuide').href='docs/air-traffic.html#'+c.id+'-'+c.index;
  $('airStart').textContent=label(c,p.t);$('airEnd').textContent=p.broad?'Survey end':label(c,p.end);
  slider.max=(p.end-p.t).toFixed(3);compact(box.classList.contains('airSmall'));
 }
 function sync(t){
  if(box.hidden||!selection)return;
  const c=selection,p=c.p,u=started?seconds():c.t,q=started&&A.at(p,u);
  $('airControl').hidden=!started;
  const playing=started&&(p.edit?movie:s.playing);
  const action=playing&&q?'Pause':q&&u<p.end-.02?'Play':started?'Replay':'Watch';
  if($('airGo').textContent!==action)$('airGo').textContent=action;
  const line=!started?label(c)+' · '+p.label:!o.helicopters?'Helicopters hidden':!q?'Outside this flight window':
   (p.edit?label(c,u):p.broad?'Illustrative time':U.hm(u))+' · '+modeName(mode);
  if($('airState').textContent!==line)$('airState').textContent=line;
  if(q&&document.activeElement!==slider){
   slider.value=(u-p.t).toFixed(2);
   slider.setAttribute('aria-valuetext',p.broad?'Afternoon survey, '+Math.floor(u-p.t)+' seconds in':label(c,u))
  }
 }
 function position(t,fresh=false){
  const q=A.at(selection.p,t);if(!q||!mode)return;
  let v=view.view;
  if(mode==='follow'&&lastPoint&&!fresh){
   for(let i=0;i<3;i++)v[i]+=q.point[i]-lastPoint[i]
  }else if(fresh||mode==='aboard'||mode==='follow'){
   const [w,h]=view.dims;
   v=A.framing(q,mode,1.02*h/Math.max(1,w))
  }else return;
  view.set(v);lastPoint=q.point
 }
 function visit(c,seat='follow',at=c.t,autorun=false){
  stage();stopFollow();clearClip();selection=c;started=true;
  const p=c.p;
  at=Math.max(p.t,Math.min(p.end,at));
  if(p.edit){
   frozen=s.t;host.classList.add('airClip');o.flightStudy='edit';o.flightClip=at;stamp=0;
  }else{
   if(p.broad)o.flightStudy='survey';
   player.jump(at)
  }
  setMode(seat);describe();position(at,true);sync();
  if(host.clientWidth<785||host.clientHeight<364)compact(true);
  if(autorun)play();
  player.request()
 }
 function play(){
  if(!o.helicopters)o.helicopters=true;
  if(selection.p.edit){movie=!movie;stamp=0;player.request();return}
  if(s.playing)player.pause();else {endWatch=true;player.play()}
 }
 function choose(c,seat){
  visit(c,seat||((mode==='river'||mode==='aboard')?mode:'follow'))
 }
 function roster(k,desired){
  group=k;windowIndex=book.filter(c=>k==='all'||c.p.crew===group);
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.airgrp===group));
  menu.innerHTML=windowIndex.map(c=>'<option value="'+c.index+'">'+esc(label(c)+' · '+c.title)+'</option>').join('');
  const near=windowIndex.reduce((a,b)=>Math.abs(a.t-s.t)<Math.abs(b.t-s.t)?a:b);
  return desired&&windowIndex.includes(desired)?desired:near
 }
 function open(){
  if(!box.hidden){compact(false);return}
  box.hidden=false;host.classList.add('airInspect');tab.setAttribute('aria-expanded','true');
  started=false;compact(false);setMode('');
  const active=book.filter(c=>!c.p.edit&&!c.p.broad&&A.at(c.p,s.t));
  selection=roster('all',active.length?active.reduce((a,b)=>Math.abs(a.t-s.t)<Math.abs(b.t-s.t)?a:b):null);
  if(selection.p.edit)selection=book.filter(c=>!c.p.edit).reduce((a,b)=>Math.abs(a.t-s.t)<Math.abs(b.t-s.t)?a:b);
  describe();sync();player.request()
 }
 function before(t,now){
  if(box.hidden)return;
  if(s.mode!=='replay'||player.walk?.active||player.egress?.enabled||player.ground?.enabled||player.landings?.enabled||player.steel?.enabled||player.traffic?.picked){close(false);return}
  if(!started)return;
  const p=selection.p;
  if(!o.helicopters){stopFollow();if(p.edit){started=false;clearClip()}return}
  if(p.edit){
   if(t!==frozen||s.playing){started=false;stopFollow();clearClip();return}
   if(movie){
    const dt=stamp?Math.max(0,now-stamp)/1000:0;stamp=now;
    o.flightClip=Math.max(p.t,Math.min(p.end,o.flightClip+dt*(s.reverse?-1:1)*Math.min(4,s.speed)));
    if(s.reverse?o.flightClip<=p.t:o.flightClip>=p.end)movie=false
   }
  }
  const u=seconds();
  if(s.camera!=='custom'){close(false);return}
  if(!A.at(p,u)){
   if(endWatch&&s.playing){player.pause();player.jump(s.reverse?p.t:p.end);endWatch=false}
   stopFollow();return
  }
  position(u)
 }
 function setSeat(k){
  if(!started||!A.at(selection.p,seconds())){choose(selection,k);return}
  o.helicopters=true;
  if(k===mode){setMode('')}else{setMode(k);position(seconds(),true)}
  sync();player.request()
 }
 function restore(v){
  const id=v.get('air'),list=book.filter(c=>c.id===id);if(!list.length)return;
  open();
  const number=Number(v.get('cue')),c=list.find(c=>c.index===number)||list.reduce((a,b)=>Math.abs(a.t-s.t)<Math.abs(b.t-s.t)?a:b);
  const t=c.p.edit&&v.has('offset')?c.p.t+Number(v.get('offset')):v.has('t')&&!c.p.edit?s.t:c.t;
  const keep=v.has('camera')?view.view:null;
  const seat=v.get('seat');
  visit(c,['follow','aboard','wide','river',''].includes(seat)?seat:'follow',Number.isFinite(t)&&A.at(c.p,t)?t:c.t);
  if(keep&&seat!=='aboard')view.set(keep);
  if(v.get('compact')==='1')compact(true)
 }
 function store(v){
  if(box.hidden||!started||!o.helicopters||!A.at(selection.p,seconds()))return;
  v.set('air',selection.id);v.set('cue',selection.index);v.set('seat',mode);
  if(selection.p.edit)v.set('offset',(seconds()-selection.p.t).toFixed(3));
  if(box.classList.contains('airSmall'))v.set('compact',1)
 }
 function cycle(dir){
  const i=windowIndex.indexOf(selection);
  choose(windowIndex[(i+dir+windowIndex.length)%windowIndex.length])
 }
 tab.onclick=open;$('airClose').onclick=()=>close(true,true);
 $('airFold').onclick=()=>compact(!box.classList.contains('airSmall'));
 $('airNext').onclick=()=>cycle(1);$('airBack').onclick=()=>cycle(-1);
 menu.onchange=()=>choose(book[Number(menu.value)]);
 for(const b of tabs)b.onclick=()=>choose(roster(b.dataset.airgrp,started?selection:null));
 for(const b of buttons)b.onclick=()=>setSeat(b.dataset.seat);
 $('airGo').onclick=()=>{
  const c=selection,q=started&&A.at(c.p,seconds());
  if(!q||(!s.reverse&&seconds()>=c.p.end-.02)||s.reverse&&seconds()<=c.p.t+.02)visit(c,mode||'follow',c.t,true);
  else play()
 };
 slider.oninput=()=>{
  const t=selection.p.t+Number(slider.value);endWatch=false;
  if(selection.p.edit){movie=false;o.flightClip=t;player.request()}else player.jump(t);
  sync()
 };
 slider.onchange=()=>slider.blur();
 return {open,close,restore,store,before,after:sync,get running(){return movie},get enabled(){return !box.hidden},
  get still(){return started&&selection?.p.edit},onCamera(){if(!box.hidden&&started)close(false)},pan(panned=false){if(started&&(panned||mode==='aboard'||mode==='river'||mode==='wide'))setMode('')}}
}
U.airStudy=setup;
})(SiteStudy);
