((U)=>{
'use strict';
const {escapeRoutes:R,egressStudy:E,A1,A2,C1,C2,START,END,clamp,hm,V}=U;
const {$,all,esc,option,link,dialog,toast}=U.ui;
const {towers,top,centre,height,stairs,name,letters}=R;
const {min,max,floor,abs,round,cos,sin,PI}=Math;
const num=n=>n.toLocaleString('en-US');
const modes={site:'All three',tower:'Tower',floor:'Floor',well:'Stairs',follow:'Follow'};
const role=a=>E.roles[a.role][0];
const ordinal=a=>a.role===0?'Civilian':a.role===1?'Staff':a.role===2?'Security':a.role===3?'Helper':a.role===4?'Firefighter':a.role===5?'Police':a.role===6?'Medical':'Assisted';
const when=(a,t)=>E.describe(E.state(a,t));
const nearest=(a,t)=>clamp(t,a.at,a.end-.02);
const mid=[0,24,43,0,0,0,0,3];
const stamp={1:33480,2:33720,7:33000};
const sources={
 night:'A possible night shift based on local working hours. These workers leave before the first impact. They do not count as evacuees.',
 model:'An illustrative allocation. Start level, assignment, timing and motion are simulated.',
 pair:'The two locations at the aircraft impacts come from NCSTAR 1-7, table 8-2. The intervening movement and exit time are illustrative.',
 upper2:'The times near levels 43, 55 and 78 come from radio traffic. This route connects different group reports. The individual figures are hypothetical.',
 haz:'A radio log places a Hazmat group on B at 48 about 09:41. Other times and movements are estimates.',
 lift16:'Interview evidence records a short FDNY elevator ride to 16. The route and group size are illustrative.',
 lift40:'FDNY operated one elevator to 40. The crew, trip and timing here are illustrative.',
 assistance:'Interviewees described an assistance area near level 18. The later location and outcome are unknown.',
 rescue7:'The reported positions at WTC 7 come from the account of the rescue on levels 7 and 8. Intermediate steps and elapsed times are illustrative.',
 guard7:'The security search reached level 30 at the North collapse. Descent included 23 and 7. The officer who accompanied the search turned back near 10.',
 late7:'Some personnel remained after the main evacuation. This represents a possible departure through the lobby.'
};
function init(player){
 const {app,view,state:s}=player,world=$('world'),c={
  enabled:false,w:1,mode:'tower',floor:24,a:1,agent:null,anchor:null,route:true,show:E.roles.map(()=>true),moving:false,unknown:true,floorMotion:true,labels:true,charts:true,priorReports:true
 };
 const add=(id,body,tag='div',host=world)=>{
  const el=document.createElement(tag);el.id=id;el.innerHTML=body;host.append(el);return el
 };
 const rail=add('operations','<button id="showEgress">Evacuation</button><button id="showFDNY" title="Named fire service accounts">FDNY</button><button id="showTraffic">Vehicles</button>','div',$('clockBlock'));
 const pane=add('evPane',`<div class="egTop"><button type="button" id="evMin" aria-expanded="true" aria-controls="evTools">Population <span>−</span></button><button id="evStreet">Outside</button><button id="evBack" title="Return to the main replay">Replay</button></div>
 <div id="evCompact"><button id="egSmallView"></button></div>
 <div id="evTools">
 <div class="egModes" id="evModes">`+Object.entries(modes).map(([k,v])=>'<button data-ev="'+k+'">'+v+'</button>').join('')+`</div>
 <div class="egParts"><select id="evTower" aria-label="Building">`+towers.map(w=>option(w,name(w))).join('')+`</select><div id="evChoose"><button id="evLower" aria-label="Down a level">−</button><select id="evLevel" aria-label="Floor"></select><button id="evRaise" aria-label="Up a level">+</button></div></div>
 <div id="evStats"></div>
 <button type="button" id="evWatch"><svg width="14" height="14" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M4 2v14l12-7Z"/></svg><span>Watch evacuation</span><time></time></button>
 <div class="egControls"><button id="evLibrary">Find a route</button><button id="evFilter">Roles</button><button id="evNamed">FDNY ↗</button></div>
 <div class="egControls populationLinks"><button id="evCounts">Live counts</button><button id="evPeopleRecords">3D records</button><button id="evNaudet">Naudet</button></div>
 <div class="egControls popAccess"><button id="evUpper">Upper floors</button><button id="evWindows">Windows</button><button id="evNames">Names</button></div>
  <div class="egControls morningPair"><button id="evMorning">Arrivals</button><button id="evLand">Landings ↗</button></div>
 <div class="egMeta"><button id="evHelp">Simulation · sources ↗</button><button id="evOutNow" hidden>From outside ↗</button><button id="evCenter">Recenter</button></div>
 </div>`,'aside');
 pane.setAttribute('aria-label','Evacuation view');pane.hidden=true;
 const stickers=add('evTags',''),card=add('evCard',''),bar=add('evBottom','');
 const msg=add('evStatus','','button');
 const nav=$('populationNav');
 const contacts=U.popContacts.controls(player,c,{world,bar,choose,clearFocus:unlink,view,setCamera,collapseMenu:minimize});
 function highlight(on){
  for(const el of all('header nav [data-mode]')){
   const current=el.dataset.mode===(on?'population':s.mode);
   el.classList.toggle('active',current)
  }
  if(on)nav.setAttribute('aria-current','page');else nav.removeAttribute('aria-current')
 }
 for(const e of [stickers,card,bar,msg])e.hidden=true;
 for(const id of ['showFDNY','evNamed'])$(id).hidden=!U.fdnyControls;
 $('showTraffic').hidden=!U.trafficControls;
 const openPane=$('evTools');
 let study=null,prior=null,held=false,anchorFollow=false,keys='',hero='',pose=null,trackFloor=-1,resetAngle=false;
 const ensure=()=>study??=U.makeEgress(app.ctx,c);
 const life=()=>ensure().life;
 const focus=()=>c.agent||c.anchor;
 const liftState=()=>{player.request()};
 const closeDialog=()=>{if($('modal').open)$('modal').close()};
 function show(){
  player.landings?.close(false);
  if(c.enabled)return;
  player.street?.clear();player.traffic?.close?.(false);
  if(s.mode!=='replay')player.closeWorkspace();
  player.pause();player.people?.cancel();player.compare?.close();player.desk?.clear();
  prior={kind:s.camera,values:view.view,speed:s.speed,reverse:s.reverse};
  ensure();c.enabled=true;app.ctx.egress=study;
  player.camera('custom',view.view);
  world.classList.add('evActive');highlight(true);
  pane.hidden=stickers.hidden=bar.hidden=false;
  c.show.fill(true);c.unknown=true;c.route=true;c.moving=false;
  hero='';keys='';pose=null;held=false;
  minimize(world.clientWidth<540||world.clientHeight<380);
  player.rescale()
 }
 function close(reset=true){
  if(!c.enabled)return;
  contacts.clear();c.enabled=false;app.ctx.egress=null;world.classList.remove('evActive');highlight(false);
  for(const e of [pane,stickers,card,bar,msg])e.hidden=true;
  c.agent=c.anchor=null;study.clear();card.replaceChildren();hero='';keys='';
  if(reset&&prior){
   player.pause();
   const restore=prior.kind==='match'||prior.kind==='custom'||!U.choices[prior.kind]&&prior.kind!=='director'&&prior.kind!=='plane'?'custom':prior.kind;
   player.camera(restore,restore==='custom'?prior.values:null);
   s.reverse=prior.reverse;player.changeSpeed(prior.speed)
  }
  player.rescale()
 }
 function minimize(on){
  pane.classList.toggle('egMini',!!on);$('evMin').setAttribute('aria-expanded',String(!on));
  $('evMin').lastElementChild.textContent=on?'+':'−'
 }
 function setCamera(v){
  view.set(v);s.camera='custom';player.request()
 }
 function resolve(t){
  if(c.anchor)return c.anchor.p;
  if(!c.agent)return null;
  const p=E.state(c.agent,c.agent.record?t:nearest(c.agent,t),{},c.floorMotion);if(!p)return null;
  return [p.x,p.y,p.z+.93]
 }
 function aim(){
  if(contacts.aim())return;
  const {w,a,floor:f,mode}=c,[x,y]=centre[w],z=height(w,f);
  const w7=w===7;
  let v;
  if(mode==='site')v=[25,32,202,79,11,518,25];
  else if(mode==='tower')v=[x,y,w7?91:206,w===2?158:208,8,w7?227:465,22];
  else if(mode==='floor')v=[x,y,z+1,w===2?258:170,65,w7?80:77,24];
  else if(mode==='well'){
   const r=stairs[w][a],q=r.gate(max(r.bottom,f));
   v=[q[0],q[1],z+1.34,w===2?142:207,21,15,34]
  }else if(focus()){
   const p=resolve(s.t)||[x,y,z];
   let q=c.agent&&!c.agent.record&&c.closeup?E.state(c.agent,nearest(c.agent,s.t),{},c.floorMotion):null;
   if(q)v=[...p,109-q.yaw*180/Math.PI,10,3.52,40];
   else v=[...p,w===2?143:208,21,c.anchor?clamp(c.anchor.radius*4.2,14,90):10.5,35]
  }
  if(!v)return;
  setCamera(v);pose=v;held=false;trackFloor=f;
 }
 function adjustLevel(){
  $('evTower').value=String(c.w);
  if($('evLevel').dataset.w!==String(c.w)){
   $('evLevel').innerHTML=Array.from({length:top(c.w)},(_,i)=>option(top(c.w)-i,'F '+(top(c.w)-i))).join('');
   $('evLevel').dataset.w=String(c.w)
  }
  const below=c.agent?.record&&E.state(c.agent,s.t)?.basement;
  if(below&&!$('evBaseChoice'))$('evLevel').insertAdjacentHTML('afterbegin','<option disabled id="evBaseChoice" value="B1">B1</option>');
  if(!below)$('evBaseChoice')?.remove();
  $('evLevel').value=below?'B1':String(c.floor);
  $('evRaise').disabled=c.floor>=top(c.w);$('evLower').disabled=c.floor<=1
 }
 function setMode(m,focusView=true){
  contacts.clear();c.mode=m;
  if(m==='follow'&&!focus()){
   const a=around();if(a){follow(a,s.t);return}else{routes();c.mode='well'}
  }
  if(m!=='site'&&m!=='tower'&&m!=='follow'){
   c.floor=clamp(round(c.floor),1,top(c.w));
   if(m==='well')c.floor=max(c.floor,stairs[c.w][c.a].bottom)
  }
  for(const b of all('[data-ev]',pane))b.setAttribute('aria-pressed',String(b.dataset.ev===c.mode));
  $('evChoose').hidden=c.mode==='tower'||c.mode==='site';
  $('evTower').disabled=false;
  adjustLevel();keys='';hero='';held=false;
  if(focusView)aim();
  liftState()
 }
 function unlink(){
  contacts.clear();
  c.closeup=false;c.anchor=null;c.agent=null;hero='';keys='';held=false;pose=null
 }
 function level(f,a=null){
  if(a!=null)c.a=clamp(a,0,stairs[c.w].length-1);
  c.floor=clamp(round(f),1,top(c.w));
  const m=a!=null||c.mode==='well'?'well':'floor';
  unlink();setMode(m)
 }
 function choose(w,t,m='well',f=mid[w],a=1,play=false){
  closeDialog();show();unlink();c.w=w;c.a=clamp(a,0,stairs[w].length-1);
  c.floor=clamp(f,1,top(w));player.jump(t);setMode(m);
  if(play){s.reverse=false;player.changeSpeed(3);player.play()}
 }
 function follow(a,t,play=false){
  closeDialog();show();if(!a)return;
  if(world.clientWidth<=660||world.clientHeight<390)minimize(true);
  c.closeup=false;c.anchor=null;c.agent=a;c.w=a.w;c.a=a.a;
  c.show[a.role]=true;
  const at=t==null?min(a.end-.1,max(a.at,a.depart+4)):t;
  c.floor=E.state(a,nearest(a,at))?.floor||a.f;player.jump(at);setMode('follow');
  if(play){s.reverse=false;player.changeSpeed(5);player.play()}
 }
 function locate(rec){
  closeDialog();show();unlink();
  if(world.clientWidth<=660||world.clientHeight<390)minimize(true);
  c.anchor=rec;c.w=rec.w;c.a=rec.a??1;c.floor=clamp(round(rec.floor),1,top(c.w));
  player.jump(rec.t);setMode('follow')
 }
 function around(){
  const h=height(c.w,c.floor);
  let found=null,d=Infinity;
  for(const a of life().bins[c.w]){
   if(!c.show[a.role])continue;
   const q=E.state(a,s.t);
   if(!q||q.kind==='unknown'&&!(q.upper&&c.unknown)||q.kind==='out'||q.kind==='approach')continue;
   const v=abs(q.z-h)+(q.d==null?25:0)+(a.a!==c.a?30:0)+(a.role!==4?1.8:0);
   if(v<d){found=a;d=v}
  }
  return found
 }
 function before(t){
  if(!c.enabled)return;
  if(s.mode!=='replay'||player.compare?.current){close(false);return}
  if(c.cohort&&t<c.cohort.first.begin){
   const {level,mode,base,a}=c.cohort;
   unlink();c.floor=level;c.agent=a||null;
   c.closeup=mode==='follow'&&base[5]<5;
   setMode(mode,false);setCamera(base.slice())
  }
  if(c.contacts&&c.w<=2&&t>=E.deadline[c.w]&&!c.agent?.record&&!c.anchor&&c.mode!=='site'&&c.mode!=='tower'){
   const r=c.mode==='follow'&&c.agent&&U.landingStudy.model().byID.get(c.agent.id);
   const v=view.view.slice(),mode=c.mode,f=c.floor;
   const group=mode==='floor'&&c.floorMotion&&c.unknown&&!c.moving;
   unlink();setMode('tower',false);
   if(!((r||group)&&contacts.carry(v,r?r.floor:f,mode,r?.agent))){
    if(r)contacts.inspect(r,0,false);
    else if(t>=E.deadline[c.w]+20)contacts.openMap();
    else aim()
   }
  }
  contacts.before(t);
  if(c.mode!=='follow'||!c.agent)return;
  const a=c.agent,q=E.state(a,a.record?t:nearest(a,t),{},c.floorMotion);
  if(!q)return;
  if(!a.record&&q.p.street&&!held&&t>=a.at&&t<a.end&&player.street){
   const live=s.playing;close(false);player.street.select(a,true,true);if(live&&!s.playing)player.play();return
  }
  if(!held){
   const v=view.view;
   v[0]=q.x;v[1]=q.y;v[2]=q.z+.96;view.set(v)
  }
  if(c.floor!==q.floor||a.record&&c.subgrade!==q.basement){
    c.floor=q.floor;adjustLevel();keys=''
   }
 }
 function tap(e){
  if(!c.enabled)return;
  const r=world.getBoundingClientRect(),a=study.pick(e.clientX-r.left,e.clientY-r.top);
  if(a?.contact){contacts.inspect(a.contact,a.k);return}
  if(a?.report){player.fdny.jump(a.report.id,a.report.i);return}
  if(a)player.simCard?player.simCard.select(a):follow(a,s.t)
 }
 let onDown=null;
 $('space').addEventListener('pointerdown',e=>{if(!c.enabled)return;onDown=[e.clientX,e.clientY,e.button,e.pointerId]});
 $('space').addEventListener('pointerup',e=>{
  if(onDown&&onDown[2]===0&&onDown[3]===e.pointerId&&Math.hypot(onDown[0]-e.clientX,onDown[1]-e.clientY)<4)tap(e);
  onDown=null
 });
 $('space').addEventListener('pointercancel',()=>onDown=null);
 function label(id,text,pos,click,style=''){
  let b=$(id);if(!b){b=add(id,'','button',stickers)}
  b.className='egTag '+style;b.onclick=click;
  if(b.textContent!==text)b.textContent=text;
  const [x,y,z]=view.project(pos),[W,H]=view.dims;
  b.hidden=z>1||z<-1||x<12||x>W-12||y<13||y>H-22;
  if(!b.hidden)b.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-50%)'
  return b
 }
  function markNames(t){
  const used=[],area=world.getBoundingClientRect(),ref=c.agent?.record;
  const occupied=[pane,$('clockBlock'),bar,$('egGroundBar'),focus()?card:null,$('evNorthReport')].filter(el=>el&&!el.hidden).map(el=>el.getBoundingClientRect());
  const room=(x,y,w,h)=>x>w/2+10&&x<area.width-w/2-10&&y>h/2+6&&y<area.height-h/2-6&&
   !used.some(q=>abs(q.x-x)<(q.w+w)*.5+6&&abs(q.y-y)<(q.h+h)*.5+5)&&
   !occupied.some(b=>x+w/2+8>b.left-area.left&&x-w/2-8<b.right-area.left&&y+h/2+6>b.top-area.top&&y-h/2-6<b.bottom-area.top);
  if(focus())used.push({x:area.width/2,y:area.height/2-60,w:185,h:90});
  let n=0;
  const nameAt=(title,pos,on,tone,explain)=>{
   const [x,y,z]=view.project(pos);
   const w=Math.ceil(title.length*7.3+22);
   if(z<-1||z>1)return;
   let Y=y;
   if(!room(x,Y,w,27)){
    if(!room(x,Y-36,w,27)&&!room(x,Y-72,w,27))return;
    Y-=room(x,Y-36,w,27)?36:72
   }
   const b=label('storyTag'+(++n),title,pos,on,'storyTag');
   b.style.setProperty('--ink',tone);b.title=explain;
   b.classList.toggle('lastReport',explain.startsWith('Earlier report'));
   b.style.transform='translate('+x.toFixed(1)+'px,'+Y.toFixed(1)+'px) translate(-50%,-50%)';
   used.push({x,y:Y,w,h:27})
  };
  for(const marker of study.pins){
   if(marker.chosen||n>=(world.clientWidth<570?2:6))continue;
   const a=marker.story,r=marker.entry;
   if(a){
    const tag=marker.off?U.namedAccounts.ticker(a.path.at(-1))+' · ':'';
    nameAt(tag+a.name,marker.point,()=>player.simCard?player.simCard.select(a):player.accounts.show(a.slug,0,s.t),marker.off?'#b3c7d0':a.color,marker.off?'Earlier report · later position unknown':'Account · select for location reports and sources')
   }
   else if(r)nameAt((r.approx?'≈ ':'')+r.name,marker.point,()=>player.fdny.jump(r.id,r.i),marker.ink,r.note)
  }
  if(c.subgrade){
   const showFiles=()=>player.accounts.profile(c.agent.slug);
   nameAt('ABM office',[-13,11,-2.8],showFiles,'#88c8bd','B1 · schematic office area');
   nameAt('Lift area',[8,0,-2.6],showFiles,'#cdb2f3','Elevator access · schematic only')
  }
 }

 function stats(t){
  const p=study.stats,{w,mode,floor:f}=c;
  const wide=mode==='site'||mode==='tower',room=mode==='floor'||mode==='well';
  contacts.update(t);accessText(t,p);chart(t);
  const key=[mode,w,f,c.a,c.route,c.show.join(''),c.moving,c.unknown].join('/');
  const am=t<A1?U.morning.group(mode==='site'?0:w,t):null;
  $('evStats').innerHTML=am?'<div><small>Inside · est.</small><b>'+num(am.inside)+'</b></div><div><small>Entered</small><b>'+num(am.entered)+'</b></div><div><small>Off shift</small><b>'+num(am.left)+'</b></div>':'<div><small>Exited</small><b>'+num(p.out)+'</b></div><div><small>On stairs</small><b>'+num(p.ascending+p.descending)+'</b></div><div><small>'+(c.subgrade?'Reports':'On routes')+'</small><b>'+num(c.subgrade?study.pins.length:p.inView)+'</b></div>';
  let context=$('evTiming');
  if(!context){context=document.createElement('small');context.id='evTiming';$('evStats').after(context)}
  const timing=t<A1?(mode==='site'?'All three buildings':'This building')+' · since midnight · model':t<A2&&(w===2||mode==='site')?'South departures after the North impact':'';
  if(context.textContent!==timing)context.textContent=timing;
  context.hidden=!timing;
  if(key!==keys){
   const scene=demo[mode==='site'?1:w];
   $('evWatch').querySelector('time').textContent=hm(scene[0]);
   $('evWatch').title='Play '+name(scene[1])+' from '+hm(scene[0])+' EDT at 3×';
   keys=key;$('evFilter').textContent=c.show.every(Boolean)?'All roles':c.show.filter(Boolean).length===1?E.roles[c.show.indexOf(true)][0]:c.show.filter(Boolean).length+' roles';
   $('egSmallView').textContent=(mode==='site'?'All buildings':(w===7?'WTC 7':w===1?'North':'South')+(wide?'':' · F'+f))+' ▾';
   bar.innerHTML=(room?'<div id="evWellBar">'+letters(w).map((s,j)=>'<button data-stair="'+j+'" style="--key:'+['#77dfc8','#ffc775','#97c4ff'][j]+'" aria-pressed="'+(j===c.a&&mode==='well')+'">Stair '+s+'</button>').join('')+'</div>':'')+
    '<button id="evLegend" aria-label="Filter by role">'+E.roles.map(([s,k],j)=>c.show[j]?'<i style="--t:'+k+'"></i><span>'+s+'</span>':'').join('')+'</button>';
   $('evLegend').onclick=filter;
   for(let b of all('[data-stair]',bar))b.onclick=()=>level(c.floor,+b.dataset.stair);
  }
  const finished=wide&&mode==='site'?t>=E.deadline[7]:t>=E.deadline[w];
  const none=t>=A1&&!finished&&!p.inView&&!focus()&&(c.moving||!c.show.every(Boolean));
  let note=U.popContacts.inScope(c,t)?'':finished?'Route display ends at collapse onset':none?'No one in this view matches your filters':p.inView===0&&p.out>=p.civ?'Modelled exits complete':t<A1?'Before first impact · 0 evacuating':'';
  if(note){
   const caption=note+(none?' · Change roles':t<A1?' · Jump to 08:46:30':' · View active routes');
   if(msg.textContent!==caption)msg.textContent=caption;
   msg.onclick=none?filter:()=>t<A1?choose(w,A1,mode,f,c.a):watch()
  }
  msg.hidden=!note;
  for(const el of stickers.children)el.hidden=true;
  if(wide){
   for(const b of mode==='site'?towers:[w]){
    if(t>=E.deadline[b])continue;
    const [x,y]=centre[b];
    label('egMark'+b,name(b),[x,y,height(b,top(b))+(b===7?17:b===1?24:15)],()=>choose(b,t,'well',mid[b],b===7?0:1))
   }
  }else if(room&&!c.subgrade){
   const used=[];
   for(const r of stairs[w]){
    if(f<r.bottom)continue;
    const a=r.a,p=r.gate(f);p[2]+=2.6;
    const pix=view.project(p);
    if(used.some(v=>abs(pix[0]-v[0])<75&&abs(pix[1]-v[1])<30))continue;
    used.push(pix);label('egDoor'+a,'Stair '+letters(w)[a],p,()=>level(c.floor,a),'egStair'+a)
   }
  }
  if(c.charts&&w===1&&f===95&&t>=32400&&t<=32520&&room){
   const tag=label('evWestReport','West · 95-441 to 447 ↗',[-31.8,14.72,height(1,95)+3.76],windows,'observedBank');
   tag.title='People reported at this row around 09:00. Group size and movements estimated.'
  }
  if(room&&c.charts&&c.floorMotion&&w===1&&[103,104,106].includes(f)&&((t>=34440&&t<=34680)||(f===104&&t>=32400&&t<=32520))){
   const tag=label('evNorthReport','NW · '+f+' · group estimate ↗',[-30,f===103?20.83:28.56,height(1,f)+4.14],windows,'observedBank');
   tag.title='Read the reports behind this group and see which parts are estimated'
  }
  const active=focus();
  card.hidden=!active;card.classList.toggle('accountCard',!!c.agent?.record);
  markNames(t);
  if(!active)return;
  const pos=resolve(t);
  if(pos){
   const p=pos.slice();p[2]+=mode==='tower'||mode==='site'?6:1.55;
   const early=!!study.now?.earlier,tag=early?U.namedAccounts.ticker(study.now.row)+' · ':'';
   const marker=label('egWho',tag+(c.agent?c.agent.id:c.anchor.code),p,()=>c.anchor?player.fdny.profile(c.anchor.id):c.agent?.record?player.accounts.profile(c.agent.slug):setMode('follow'),'egPick');
   if(c.agent?.record){
    marker.classList.toggle('lastReport',early);marker.classList.add('storyTag');marker.style.setProperty('--ink',study.now?.away?'#aeccdb':c.agent.color)
   }
   if(c.anchor?.photo){
    marker.classList.add('fdMarker');
    if(!marker.querySelector('img')){
     const i=new Image();i.src=c.anchor.photo;i.alt='';marker.prepend(i)
    }
   }else marker.querySelector('img')?.remove()
  }
  const a=c.agent,now=study.now;
  if(c.anchor){
   if(hero!==c.anchor.key){
    hero=c.anchor.key;
    card.innerHTML=c.anchor.html;player.fdny?.bindCard?.(card,c.anchor)
   }
   player.fdny?.setTime?.(card,c.anchor,t);return
  }
  if(a.record){
   hero=a.id;player.accounts.panel(card,a,t);
   if($('egWho'))$('egWho').title='Open location reports and sources';
   return
  }
  if($('egWho'))$('egWho').title='Follow this anonymous route';
  if(hero!==a.id){
   hero=a.id;
   card.innerHTML=`<div class="egTop"><span><i style="--t:`+E.roles[a.role][1]+`"></i>`+esc(ordinal(a))+' · '+a.id+`</span><button id="evDrop" title="Clear selection">×</button></div>
    <p id="egNow"></p><small id="evRoleNote"></small><button id="evNextAction" hidden></button><div class="evDressLine"><span id="evOutfit"></span><button id="evNear" aria-pressed="false">Close-up</button></div>
    <div class="egActions"><button id="evBeginning">Start</button><button id="evTrack">Follow</button><button id="evDetail">Route ↗</button></div>`;
   $('evDrop').onclick=()=>{unlink();setMode('floor')};
   $('evNextAction').onclick=()=>{
    const step=U.floorRoutine.next(a,s.t,study.now);
    if(!step)return;
    const keep=c.closeup;
    player.setLoop(null,null,false);
    follow(a,max(a.at,step.t-.45));c.closeup=keep;if(keep)aim();
    s.reverse=false;player.changeSpeed(1);player.play()
   };
   $('evBeginning').onclick=()=>{
    const sample=a.lastFloor&&c.floorMotion?U.floorActivity.track(a)[0]:null;
    if(sample)follow(a,sample.start,true);else follow(a,max(a.at,a.depart-2))
   };
   $('evNear').onclick=()=>{
    const go=!!c.closeup;
    if(!study.now)follow(a,nearest(a,s.t));
    c.closeup=!go;setMode('follow')
   };
   $('evTrack').onclick=()=>{if(!study.now)follow(a,nearest(a,s.t));else setMode('follow')};
   if(U.landingStudy.eligible(a)){
    const end=document.createElement('button');end.id='evToLand';end.textContent='Estimated landing ↗';end.onclick=()=>player.landings.open(a.id);card.append(end)
   }
   $('evDetail').onclick=()=>details(a);player.fdny?.attach?.(card,a)
  }
  $('evBeginning').textContent=a.lastFloor&&c.floorMotion?'Walk':now?.routine?a.shift?'Leave':'Evacuate':'Start';
  $('egNow').textContent=now?E.describe(now):t<a.at?'Before arrival':a.shift&&t>=a.off?'Shift ended':a.exit&&t>=a.exit?'Left the building':'No later position';
  const task=U.floorRoutine.next(a,t,now),jump=$('evNextAction');
  jump.hidden=!task;
  if(task){
   const label=task.label+' · '+hm(round(task.t),true).slice(0,8)+'  ▶';
   if(jump.textContent!==label)jump.textContent=label;
   jump.title='Follow the next modelled movement at normal speed'
  }
  $('evRoleNote').textContent=now?.routine?'Routine work · estimated on this floor':now?.upper?upperDescription(a)+(c.floorMotion?' · movement estimated':' · area only')+' · condition unknown':now?.kind==='unknown'?'Grey point · later movement and condition unknown':a.source==='pair'?'Two reported floors · motion simulated':a.responder?'Response scenario · estimated path':'Population model · anonymous';
  if($('evOutfit')){
   const show=now&&now.agent&&!now.agent.record&&(now.kind!=='unknown'||now.estimate);
   const design=show?U.peopleDesign.wardrobe(a):null;
   const gesture=show&&player.opt.gestures?U.peopleDesign.motion(a,now,t,design).label:'';
   const msg=show?'Illustrated · '+design.clothing+(gesture?' · '+gesture:''):'';
   if($('evOutfit').textContent!==msg)$('evOutfit').textContent=msg;
   $('evOutfit').hidden=!show
  }
  $('evNear').setAttribute('aria-pressed',String(!!c.closeup&&c.mode==='follow'));
  $('evNear').textContent=c.closeup&&c.mode==='follow'?'Step back':'Close-up';
  $('evNear').hidden=!!now&&now.kind==='unknown'&&!now.estimate;
  $('evTrack').textContent=c.mode==='follow'&&!held?'Following':'Follow'
 }
 let slim=false;
 function after(t){
  const narrow=world.clientWidth<=660||world.clientHeight<390;
  if(c.enabled&&narrow&&!slim)minimize(true);
  slim=narrow;
  offer(t);
  if(c.enabled){
   if(!nav.classList.contains('active'))highlight(true);
   stats(t)
  }
  rail.hidden=s.mode!=='replay'
 }
 function filter(){
  const toggle=(v,k)=>'<input type="checkbox" id="'+k+'" '+(v?'checked':'')+'>';
  dialog('People in the model',`<div class="evDialog"><p>Filter the 3D view. Exit and stair totals cover the selected building or site. The visible figure count reflects your filters and camera.</p>
   <div class="egActions"><button id="evEveryone">All roles</button><button id="evOccupants">Occupants</button><button id="evStaff">Response teams</button></div>
   <div id="egChecks">`+E.roles.map(([s,h],i)=>'<label>'+toggle(c.show[i],'evShow'+i)+'<i style="--t:'+h+'"></i>'+s+'<button data-only="'+i+'">Only</button></label>').join('')+`</div>
   <label>`+toggle(c.contacts,'evContacts')+`Collapse estimates · main figures</label>
   <label>`+toggle(c.sections,'evSections')+`Separate sections · random illustration</label>
   <label>`+toggle(player.opt.charcoal,'evCharcoal')+`Progressive charcoal · illustrative shading</label>
   <label>`+toggle(c.stains,'evStains')+`Contact patches in close-up</label>
   <p>Circles and diamonds show simulated positions from each tower’s collapse onward. Select a marker to inspect the anonymous figure. They do not identify anyone or show recorded recovery locations.</p>
   <label>`+toggle(c.moving,'evOnlyMotion')+`Only people in motion</label>
   <label>`+toggle(c.unknown,'evRemain')+`Grey and sand markers for last modelled areas</label>
   <label>`+toggle(c.route,'evTrail')+`Route line for selection · green behind, gold ahead</label>
   <label>`+toggle(player.opt.gestures,'evGestures')+`Illustrative gestures and glances</label>
   <p>Zoom in for individual outfits, hair and varied adult builds. Appearance and gestures are fictional. The wardrobe belongs to each anonymous route across views. At a distance, dot colours indicate roles. Sand dots show an estimated upper-floor area. Grey dots indicate an unknown onward route. No marker indicates death or unconsciousness. Staff, wardens and guards already inside the buildings are included in the occupant estimates. The additional search and response routes represent scenarios.</p>
   <div class="egActions"><button id="evApply">Show in 3D</button>`+link('docs/evacuation.html','Simulation notes')+'</div></div>',el=>{
    const set=f=>E.roles.forEach((_,i)=>$('evShow'+i).checked=f(i));
    $('evEveryone').onclick=()=>set(()=>true);
    $('evOccupants').onclick=()=>set(i=>i<4||i===7);
    $('evStaff').onclick=()=>set(i=>i===2||i>=4&&i<=6);
    for(const b of all('button[data-only]',el))b.onclick=()=>set(i=>i===+b.dataset.only);
    $('evApply').onclick=()=>{
     const show=E.roles.map((_,i)=>$('evShow'+i).checked);
     if(!show.some(Boolean))return toast('Select one or more roles');
     player.opt.gestures=$('evGestures').checked;
     c.contacts=$('evContacts').checked;c.sections=$('evSections').checked;c.stains=$('evStains').checked;player.change('charcoal',$('evCharcoal').checked);
     if(!c.sections)c.region=0;
     if(c.cohort&&!c.contacts||c.person&&(!c.contacts||!show[c.person.role])){contacts.clear();aim()}
     c.show=show;c.unknown=$('evRemain').checked;c.route=$('evTrail').checked;c.moving=$('evOnlyMotion').checked;
     if(c.agent&&(!show[c.agent.role]||!c.agent.record&&!c.unknown&&E.current(c.agent,s.t)?.kind==='unknown')){unlink();setMode('floor')}
     findGroup();
     if(world.clientWidth<=660||world.clientHeight<390)minimize(true);
     closeDialog();liftState()
    }
  })
 }
 function details(a){
  if(!a)return;
  if(a.record)return player.accounts.profile(a.slug);
  if(a.lastFloor&&s.t>=A1)return estimateRoute(a);
  const q=a.steps.filter(x=>x.start<a.end);
  dialog(a.id+' · '+ordinal(a),`<div class="evDialog">
   <small>`+name(a.w)+' · F '+a.f+' · '+(a.kind==='express'||a.kind==='lift7'?'Elevator':a.steps.some(p=>p.kind==='stairs')?'Stair '+letters(a.w)[a.a]:'Floor area')+`</small>
   <p>`+esc(sources[a.source])+' '+(a.responder?'This is a team scenario. No personal identity or outcome is assigned.':'Times along a modelled path are estimates.')+`</p>
   <div class="egActions"><button id="evRun">Play from departure</button>`+((a.enter>=0&&!a.shift)?'<button id="evCommute">Follow arrival</button>':'')+`<button id="evListBack">Find another</button>`+link('docs/evacuation.html','Evidence')+`</div><div class="evResults">`+
   q.map((p,i)=>'<button data-step="'+i+'"><time>'+hm(p.start)+'</time><span>'+esc(p.label)+(p.hi!=null?' · '+p.lo+' → '+p.hi:'')+'</span><b>↗</b></button>').join('')+
   `</div><p>`+(a.exit?'Modelled exit at '+hm(a.exit)+'. The route ends a short distance beyond the building.':a.shift?'The modelled shift ends at '+hm(a.off)+' before the first impact.':'No exit assigned on this route. The model stops at the limit of the scenario.')+'</p></div>',el=>{
    for(const b of all('[data-step]',el))b.onclick=()=>follow(a,q[+b.dataset.step].start+.01);
    if($('evCommute'))$('evCommute').onclick=()=>player.morning.follow(a);
    $('evRun').onclick=()=>follow(a,max(a.at,a.depart-2),true);$('evListBack').onclick=()=>routes()
   })
 }
 function routes(){
  const lib=life();
  const steps=[
   ['North · stair B at 22',1,33600,22,1],['South · sky lobby 78',2,A2-48,78,-1],
   ['South · 40 by elevator',2,33445,40,-1],['South · upper team',2,33720,43,1,'2-R001'],
   ['Escape via Stair A',2,32640,78,0,'2-A01'],['North · withdrawal',1,36120,17,1],
   ['WTC 7 · lobby exit',7,33300,3,-1],['WTC 7 · search',7,C1+53,29,1,'7-G01']
  ];
  dialog('Evacuation routes',`<div class="evDialog"><p>Choose a scene or inspect one of the `+num(lib.people.length)+` simulated routes. For named fire service accounts use the separate FDNY register.</p>
   <div class="egQuick">`+steps.map(([n,w,t],i)=>'<button data-watch="'+i+'"><time>'+hm(t)+'</time>'+n+'</button>').join('')+`</div>
   <div id="egSearch">
   <select id="egPlace" aria-label="Building">`+option(0,'All buildings')+towers.map(w=>option(w,name(w),w===c.w&&c.mode!=='site')).join('')+`</select>
   <select id="egWhoType" aria-label="Role">`+option(-1,'All roles')+E.roles.map(([s],i)=>option(i,s)).join('')+`</select>
   <input id="evNo" placeholder="Route ID" aria-label="Find by simulation ID">
   <input type="number" id="egFl" aria-label="Starting level" placeholder="Start floor" min="1" max="110"></div>
   <div class="egActions"><label><input type="checkbox" id="egActive">Active now</label><label><input type="checkbox" id="egPair">18 reported pairs</label>
   <button id="egGoFire" `+(U.fdnyControls?'':'hidden')+`>FDNY register</button></div>
   <div class="egActions"><span id="evFound"></span><button id="evPrev">Previous</button><button id="evNext">Next</button></div><div id="egOut" class="evResults"></div></div>`,el=>{
    for(const b of all('[data-watch]',el))b.onclick=()=>{
     const [n,w,t,f,a,id]=steps[+b.dataset.watch];
     if(id)follow(lib.byID[id],t,true);else choose(w,t,a<0?'floor':'well',f,max(a,0),true)
    };
    let at=0,matches=[];
    function update(){
     at=0;
     const w=+$('egPlace').value,k=+$('egWhoType').value,n=$('evNo').value.trim().toUpperCase(),f=+$('egFl').value;
     const live=$('egActive').checked,pair=$('egPair').checked;
     matches=lib.people.filter(a=>(!w||a.w===w)&&(k<0||a.role===k)&&(!f||a.f===f)&&a.id.includes(n)&&(!live||s.t>=a.at&&s.t<a.end)&&(!pair||a.source==='pair'));
     draw()
    }
    function draw(){
     const rows=matches.slice(at,at+30);
     $('evFound').textContent=matches.length?(at+1)+'–'+(at+rows.length)+' of '+num(matches.length):'No routes';
     $('evPrev').disabled=!at;$('evNext').disabled=at+30>=matches.length;
     const box=$('egOut');
     box.innerHTML=rows.map(a=>'<button data-route="'+a.id+'"><time>'+a.id+'</time><span>'+ordinal(a)+' · F '+a.f+'<small>'+esc(when(a,s.t))+'</small></span><b>↗</b></button>').join('');box.scrollTop=0;
     for(const b of all('[data-route]',box))b.onclick=()=>details(lib.byID[b.dataset.route])
    }
    for(const b of all('input,select',el))b.oninput=()=>{
     if(b===$('egPair')&&b.checked){$('egPlace').value='2';$('egWhoType').value='-1';$('egFl').value='';$('evNo').value='';$('egActive').checked=false}
     update()
    };
    $('evPrev').onclick=()=>{at-=30;draw()};$('evNext').onclick=()=>{at+=30;draw()};
    $('egGoFire').onclick=()=>player.fdny?.open();update()
   })
 }
 function restore(v){
  const query=v.get('evac'),w=+query;
  const code=v.get('agent');
  if(query==='routes'){routes();return}
  if(!towers.includes(w)&&query!=='all'&&!code)return;
  const a=code&&Object.hasOwn(life().byID,code)?life().byID[code]:null;
  const b=a?.w||(towers.includes(w)?w:1),sec=v.has('t')?s.t:stamp[b];
  let m=Object.hasOwn(modes,v.get('cut'))?v.get('cut'):a?'follow':query==='all'?'site':'well';
  const st=clamp(floor(+v.get('stair')||0),0,stairs[b].length-1);
  const saved=view.view;
  if(a){follow(a,v.has('t')?s.t:null);if(m!=='follow')setMode(m)}
  else choose(b,sec,m,clamp(round(+v.get('level')||mid[b]),1,top(b)),v.has('stair')?st:b===7?0:1);
  if(v.has('roles')&&/^[0-7]+$/.test(v.get('roles')))c.show=c.show.map((_,i)=>v.get('roles').includes(String(i)));
  c.priorReports=v.get('prior')!=='0';c.charts=v.get('charts')!=='0';c.labels=v.get('labels')!=='0';c.floorMotion=v.get('floorMotion')!=='0';c.moving=v.get('moving')==='1';c.unknown=v.get('uncertain')!=='0';c.route=v.get('line')!=='0';
  contacts.restore(v);
  if(v.has('camera')&&v.get('view')==='custom'){setCamera(saved);held=v.get('free')==='1';if(held)c.locked=false}
  if(v.get('near')==='1'&&a&&m==='follow'){c.closeup=true;if(!v.has('camera'))aim()}
  if(v.has('bank'))watchBank(v.get('bank'));
  if(v.get('inspect')==='1'&&a)details(a)
 }
 function store(v){
  if(!c.enabled)return;
  if(c.anchor){player.fdny?.store?.(v,c.anchor);return}
  contacts.store(v);
  v.set('evac',c.mode==='site'?'all':c.w);v.set('cut',c.mode);
  v.set('level',c.floor);v.set('stair',c.a);
  if(c.agent?.record)v.set('account',c.agent.slug);
  else if(c.agent)v.set('agent',c.agent.id);
  if(!c.labels)v.set('labels',0);if(!c.priorReports)v.set('prior',0);
  if(!c.charts)v.set('charts',0);
  if(!c.floorMotion)v.set('floorMotion',0);if(c.moving)v.set('moving',1);if(!c.unknown)v.set('uncertain',0);if(!c.route)v.set('line',0);
  if(!c.show.every(Boolean))v.set('roles',c.show.map((b,i)=>b?i:'').join(''));
  if(c.closeup&&c.mode==='follow'&&c.agent&&!c.agent.record)v.set('near',1);
  if(held)v.set('free',1)
 }
  // A direct entry from the header keeps the replay clock. Find a stair
 // with people in motion at that instant so the camera opens on a route
 // even if departures have already moved below the default floor.
 const demo={1:[33600,1,22,1],2:[32880,2,43,1],7:[33300,7,3,0]};
 function busy(t,buildings){
  const q={};let best=null,maxScore=0;
  for(const w of buildings){
   if(t>=E.deadline[w])continue;
   const score=stairs[w].map(()=>new Float32Array(top(w)+2));
   for(const a of life().bins[w]){
    if(!c.show[a.role]||E.current(a,t)?.kind!=='stairs')continue;
    E.state(a,t,q);
    const i=q.floor;
    if(q.speed<.05||i<stairs[w][a.a].bottom||i>top(w))continue;
    const axis=score[a.a],n=a.responder?1.28:1;
    axis[i]+=n;axis[i-1]+=.49*n;axis[i+1]+=.42*n
   }
   for(const [a,rows] of score.entries()){
    for(let f=max(2,stairs[w][a].bottom);f<=top(w);f++){
     const n=rows[f]*(a===1?1.03:1)*(1-.003*abs(f-mid[w]));
     if(n>maxScore){maxScore=n;best=[w,f,a]}
    }
   }
  }
  return best
 }
 // Leave the floor intact when a filter has matches. If it would
 // be empty, look for the selected roles elsewhere at the same clock time.
 function findGroup(){
  if(!c.enabled||focus()||c.mode==='tower'||c.mode==='site')return;
  const t=s.t,sc=life(),w=c.w,visible=study.visible,active=q=>
   (q.kind!=='unknown'||c.unknown)&&(!c.moving||(c.floorMotion&&q.estimate||q.routine)&&q.speed>.015||['stairs','transfer','walk','lift','out','lobby'].includes(q.kind));
  for(let i=0;i<visible.length;i+=5){
   const a=sc.people[visible[i]-1];
   if(!a||!c.show[a.role])continue;
   const q=E.state(a,t);
   if(q&&active(q))return
  }
  const scene=busy(t,[w]);
  if(scene){level(scene[1],scene[2]);return}
  const q={};
  for(const a of sc.bins[w]){
   if(!c.show[a.role]||!E.state(a,t,q)||q.p.street||!active(q))continue;
   c.mode='floor';level(q.floor);return
  }
 }
 function watch(){
  const [time,w,f,a]=demo[c.mode==='site'?1:c.w];
  const scene=busy(time,[w]);
  const [b,level,stair]=scene||[w,f,a];
  player.setLoop(null,null,false);
  choose(b,time,scene?'well':'floor',level,stair,true);
  if(!scene)findGroup();
  if(world.clientWidth<660)minimize(true)
 }
 function population(){
  if(c.enabled){
   minimize(!pane.classList.contains('egMini'));
   return
  }
  const t=s.t,playing=s.playing,reverse=s.reverse;
  const w=t<A1?1:t<C2?2:t<C1?1:7;
  const buildings=t<C2?[1,2]:t<C1?[1,7]:[7];
  show();
  const found=t>A1?busy(t,buildings):null;
  if(t>=C2&&c.contacts){
   choose(1,t,'site',mid[1],1);
   if(t>=C1+20)contacts.openMap()
  }
  else if(found)choose(found[0],t,'well',found[1],found[2]);
  else if(t<E.deadline[w])choose(w,t,'floor',mid[w],w===7?0:1);
  else choose(1,t,'site',mid[1],1);
  if(playing){s.reverse=reverse;player.play()}
  if(!playing&&t<A1&&world.clientWidth<660)minimize(false)
 }
 const accessInfo=add('evAccessInfo','','button',openPane);
 $('evStats').after(accessInfo);
  const cond=add('evConditions','','button',openPane);
 accessInfo.after(cond);
 const climateOK=t=>!c.subgrade&&c.mode!=='site'&&c.mode!=='tower'&&U.windowView.allowed(c.w,c.floor,t);
 let chartStamp='';
 function chart(t){
  const on=climateOK(t);
  cond.hidden=!on;
  if(!on)return;
  const f=c.floor,w=c.w,q=U.refuge.zone(w,f,t);
  const status=c.charts?(q.activeArea?'Upper gas · '+q.gas.c:q.hasEdges?'No interior heat map':'No charts for this floor'):'Show conditions';
  const key=[w,f,status,c.charts,q.hasEdges].join('/');
  if(key===chartStamp)return;
  chartStamp=key;
  cond.innerHTML='<span>'+status+'</span>'+(c.charts&&q.hasEdges?'<i class="openPane"></i>Open <i class="hotPane"></i>Fire <i class="mistPane"></i>Smoke'+(U.refuge.missing(w,f).length?'<i class="voidPane"></i>Gap':''):'');
  cond.title='Open window records, smoke, floor heat and display options';
 }
 function bank(focus){
  const [w,f,t]=focus;
  c.charts=c.floorMotion=c.unknown=true;c.show.fill(true);c.moving=false;
  choose(w,t,'floor',f,0);
  if(focus[3])watchBank(focus[3]);
  if(world.clientWidth<660)minimize(true)
 }
 function watchBank(edge){
  const z=height(c.w,c.floor);
  const focus=edge==='west95'&&c.w===1&&c.floor===95?[-27.4,14.42,z+1.21,117,19,10.7,44]:
   edge==='north104'&&c.w===1&&c.floor===104?[-13,27.4,z+1.2,217,20,14,43]:
   c.w===1&&edge==='nw'+c.floor&&c.floor>=103&&c.floor<=106&&c.floor!==105?
   [c.floor===104?-22.56:c.floor===103?-28.8:-26.67,c.floor===104?25.9:c.floor===103?20.9:23.36,z+1.19,c.floor===104?133:c.floor===103?75:115,29,world.clientWidth<590?(c.floor===103?13.4:21.4):c.floor===104?12:c.floor===103?8.6:11.63,44]:null;
  if(focus)setCamera(focus)
 }
 function windows(){
  const t=s.t,w=c.w,f=c.floor,ok=climateOK(t);
  const field=ok?U.fireData.fieldAt(w===1?'A':'C',f,t,true,false):null;
  const q=ok?U.refuge.zone(w,f,t):null;
  let current='';
  if(ok){
   const states=U.openings;
   const faces=q.hasEdges?[0,1,2,3].map(j=>{
    const frame=states.at(w,j,t);if(!frame)return '';
    const {fc,sm}=q.faces[j],open=fc.reduce((a,b)=>a+(b===1),0),fire=fc.reduce((a,b)=>a+(b>=2&&b<=4),0),smoke=sm.reduce((a,b)=>a+(b===1||b===2),0);
    return '<tr><th>'+U.refuge.faceName[j]+'</th><td>'+open+'</td><td>'+fire+'</td><td>'+smoke+'</td><td>'+link(states.url(w,j,frame),hm(frame.at).slice(0,5))+'</td></tr>'
   }).join(''):'';
   const gas=field?.a?'Case '+field.c+' · '+field.label+' · '+link('https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101420#page='+field.p,'Fire chart'):'No interior heat map at this time and level.';
   current='<h3>'+name(w)+' · F'+f+' · '+hm(t)+'</h3><p>'+gas+'</p>'+(faces?'<table><thead><tr><th>Face</th><th>Open</th><th>Fire</th><th>Smoke</th><th>Chart</th></tr></thead><tbody>'+faces+'</tbody></table><small>Numbers count window observations. Smoke and fire can overlap. They do not count occupants.</small>':'<p>No visible window observations in the chart set for this level.</p>')
  }
  dialog('Window groups and fire',`<div class="evDialog upperAccess windowStory">
   <section class="nwStudy">
    <h3>North Tower · Northwest corner</h3>
    <p>At least 70 people gathered by windows on 106. On 104, Andrew Rosenblum and about 50 others tried to keep smoke out of a conference room. The account also describes two people together by a window on 103.</p>
    <div class="egActions"><button id="evGroup106">106 · Windows</button><button id="evGroup104">104 · Room</button><button id="evGroup103">103 · Floor</button></div>
    <div class="egActions"><button id="evArrivals">▶ Watch 106 at 10×</button><button id="evWest106">Outside 106</button></div>
    <div class="egActions"><button id="evRoomEarly">104 · 09:01</button><button id="evRoomTimeline">▶ Watch 104 at 10×</button><button id="evRoomNames">Accounts on 104 ↗</button></div>
    <small>The `+link('https://www.theguardian.com/world/2002/aug/18/september11.usa3','published account')+` describes 104 around 09:01 and 09:35. Each arrival time and standing place is estimated. Some people gathered behind intact glass.</small>
   </section>
    <h3>North Tower · impact opening</h3>
    <p>Near floor 94, a person appears to wave from the damaged north face. Identity and timing are uncertain.</p>
    <div class="egActions"><button id="evSignal">Waving figure · outside</button><button id="evSignalIn">Floor 94 · inside</button></div>
    <h3>North Tower · smoke at the windows</h3>
    <p>Look up at the northwest corner at 09:46:32. The openings follow the window charts. Smoke motion and density are estimated.</p>
    <div class="egActions"><button id="evStreams">Window smoke · outside</button><a href="docs/interiors.html#vents" target="_blank" rel="noopener">View sources ↗</a></div>
    <h3>Compare other floors</h3>
   <div class="egActions"><button id="evBay95">West windows · 95</button><button id="evBayMap">North · 94</button><button id="evBaySouth">South · 78</button></div>
   <div class="egActions"><button id="evFront">View west windows from outside</button></div>
   <p>People were seen at open windows on the west side of North 95 around 09:00. The report describes windows 441–447, with glass still in 442. `+link('https://nvlpubs.nist.gov/nistpubs/Legacy/NCSTAR/ncstar1-5av1.pdf#page=241','Report p. 145')+`</p>
   <p><b>Group sizes and movement are estimates.</b> An open window alone cannot locate anyone. The simulated figures favour groups near openings, leave space for one another and avoid areas with reported smoke, visible fire or higher modelled heat when another path is available.</p>
   <div class="winToggles"><label><input type="checkbox" id="evGlassCheck" `+(c.charts?'checked':'')+`> Show window strips and heat on the floor</label><label><input type="checkbox" id="evWalkCheck" `+(c.floorMotion?'checked':'')+`> Estimate movement on last upper floors</label></div>
   <div class="egActions"><button id="evWinApply">Apply</button>`+link('docs/evacuation.html#window-groups','Sources and limits')+`</div>`+current+`
   <p>Teal marks openings, orange marks visible fire, and grey marks smoke. Dark patches on the floor mark areas omitted in one or both structural cases. The suggested paths avoid these gaps. Floor shading shows relative heat from the gas layer near the ceiling. It begins 15 minutes after impact on floors covered by the charts. A blank area does not imply safety.</p></div>`,()=>{
    for(const level of [103,104,106])$('evGroup'+level).onclick=()=>bank([1,level,34500,'nw'+level]);
    $('evRoomEarly').onclick=()=>bank([1,104,32460,'nw104']);
    $('evRoomTimeline').onclick=()=>{
     player.setLoop(null,null,false);bank([1,104,31770,'nw104']);s.reverse=false;player.changeSpeed(10);player.play()
    };
    $('evRoomNames').onclick=()=>player.accounts.directory('104','1');
    $('evArrivals').onclick=()=>{
     player.setLoop(null,null,false);bank([1,106,33390,'nw106']);s.reverse=false;player.changeSpeed(10);player.play()
    };
    $('evWest106').onclick=()=>lookOut(1,106,34500,3);
    $('evStreams').onclick=()=>atStreams();
    $('evSignal').onclick=()=>atOpening();$('evSignalIn').onclick=()=>openingFloor();
    $('evFront').onclick=()=>lookOut(1,95,32400,3);
    $('evBay95').onclick=()=>bank([1,95,32400,'west95']);
    $('evBayMap').onclick=()=>bank([1,94,35130]);
    $('evBaySouth').onclick=()=>bank([2,78,34019]);
    $('evWinApply').onclick=()=>{
     c.charts=$('evGlassCheck').checked;c.floorMotion=$('evWalkCheck').checked;
     closeDialog();player.request()
    }
   })
 }
 $('evWindows').onclick=cond.onclick=windows;

 const glassLink=add('evInsideLink','<span>Window groups · estimates</span><b></b>','button');
 glassLink.hidden=true;
 let sight=null;
 function offer(t){
  const q=app.ctx.sills?.info.target;
  if(!$('evOutNow').hidden||c.enabled)$('evOutNow').hidden=!c.enabled||!climateOK(t);
  glassLink.hidden=!(q&&!c.enabled&&s.mode==='replay'&&s.camera==='custom'&&!player.compare?.current&&app.opt.windowPeople&&!app.opt.sootIndex&&!app.opt.wallView);
  if(glassLink.hidden){sight=null;return}
  if(sight?.w!==q.w||sight?.f!==q.f||sight?.side!==q.side){
   glassLink.lastElementChild.textContent='Inside '+(q.w===1?'North':'South')+' '+q.f+' ↗';
   glassLink.title=q.face+' wall. Open the same level and time, including the window and fire charts.'
  }
  sight=q
 }
 function lookOut(w,f,at,face=null){
  if(![1,2].includes(w)||!Number.isInteger(f)||f>110||!U.windowView.allowed(w,f,at))return;
  const play=s.playing,reverse=s.reverse,rate=s.speed;
  closeDialog();close(false);player.people?.cancel();player.street?.clear();player.traffic?.close?.(false);
  if(player.compare?.current)player.compare.close();
  player.desk?.clear();
  Object.assign(app.opt,{windowPeople:true,exposeHeat:false,cutaway:false,isolate:false,deckCut:0,slice:false,sootIndex:0});
  player.jump(at);
  player.camera('custom',U.windowExterior.anchor(w,f,at,face));
  s.reverse=reverse;player.changeSpeed(rate);if(play)player.play();
  player.request()
 }
 function atStreams(at=35192){
  if(player.walk?.active)player.walk.exit(false);
  const t=U.windowView.allowed(1,104,at)?at:35192;
  lookOut(1,104,t,0);
  for(const layer of ['towers','smoke','smokeFill','roomAir'])player.change(layer,true);
  player.camera('custom',[-23.78,31.82,386.97,-50.65,-34.75,12.66,5.21]);
  player.request()
 }
 function atOpening(at=34200){
  if(player.walk?.active)player.walk.exit(false);
  const window=U.openingStudy;
  const t=at>=window.start&&at<window.stop?at:34200;
  lookOut(1,94,t,0);
  player.change('gestures',true);player.change('towers',true);
  player.camera('custom',window.focus.slice());player.request()
 }
 function openingFloor(){
  closeDialog();bank([1,94,s.t>=U.openingStudy.start&&s.t<U.C1?s.t:34200]);
  const x=U.openingStudy.target;
  player.camera('custom',[x[0],x[1]-.08,x[2]-.23,3,26,8.91,29]);
  player.request()
 }
 function fromLink(v){
  const [tower,level,side]=(v.get('sill')||'').split(',');
  const f=+level,w=+tower,t=v.has('t')?s.t:w===1?32400:34019;
  const face=side&&'NESW'.indexOf(side.toUpperCase());
  if(!side||side.length===1&&face>=0)lookOut(w,f,t,side?face:null)
 }
 function lookIn(){
  if(!sight)return;
  const {w,f,side,u}=sight,play=s.playing,reverse=s.reverse,rate=s.speed;
  bank([w,f,s.t]);
  const z=height(w,f)+1.25;
  if(w===1&&f===95&&side===3&&abs(u-14.7)<3.4)watchBank('west95');
  else if(w===1&&[103,104,106].includes(f)&&((side===3&&u>14)||(side===0&&u< -17)))watchBank('nw'+f);
  else setCamera([...U.wall(w,side,u,z,-2.6),side*90-162,18,8.7,54]);
  player.changeSpeed(rate);s.reverse=reverse;if(play)player.play()
 }
 glassLink.onclick=lookIn;
 $('evOutNow').onclick=()=>lookOut(c.w,c.floor,s.t);
 $('evOutNow').title='See this window group in the exterior replay at the current time';

 let accessKey='';
 function accessText(t,p){
  const {w,mode,floor:f}=c;
  const broad=mode==='site'||mode==='tower';
  const north=(w===1||mode==='site')&&t>=A1&&t<C1;
  const south=(w===2||mode==='site')&&t>=A2&&t<C2;
  const cut=north&&!broad&&f>=92,upper=south&&!broad&&f>=78;
  const key=[cut,upper,p.areas,p.greys,c.floorMotion,broad,north,south].join('/');
  if(accessKey===key)return;accessKey=key;
  const detail=cut?'Trapped above F91 · no way down':upper?'Stair A damaged · B and C cut off':'';
  const figs=p.areas?'<span class="egAreaKey">'+num(p.areas)+(c.floorMotion?(broad?' · upper-floor estimates':' · estimated on this floor'):' · last floor only')+'</span>':'';
  const grey=p.greys?'<span class="egAreaKey grey">'+num(p.greys)+' · onward route unknown</span>':'';
  accessInfo.hidden=!(figs||detail||grey);
  accessInfo.innerHTML=(detail?'<b>'+detail+'</b>':'')+(figs||grey?'<span>'+figs+grey+'</span>':'');
  accessInfo.title='Last modelled areas. The symbols show no medical information. Open stair access and estimates.'
 }
 function access(){
  const hot=c.floorMotion;
  dialog('Upper floors and stair access',`<div class="evDialog upperAccess">
   <p>These figures illustrate where people may have moved on the last floor in their route. Yellow rings show your selection. No symbol describes an injury, consciousness or death.</p>
   <h3>North Tower · from 08:46:30</h3>
   <p>All three stairs were severed. People on floors 92 and above were trapped. NIST estimates that 1,355 were cut off. The distribution across these floors is simulated.</p>
   <div class="egActions"><button id="evWindowStudy">Window groups</button><button id="evNorthTop">North · F106</button><button id="evNorth92">North · F92</button></div>
   <h3>South Tower · from 09:02:59</h3>
   <p>Damage cut off B and C. Some people found a passage through Stair A. The 18 modelled escapes from the upper levels remain separate from the figures without a known exit.</p>
   <div class="egActions"><button id="evSouthTop">South · F84</button><button id="evSouthA">Follow Stair A</button></div>
   <h3>Reading the figures</h3>
   <p><span class="egAreaKey">A sand dot</span> marks an uncertain upper-floor location. <span class="egAreaKey grey">Grey</span> marks another area where a route ends. In the distance, people appear as points. The estimates stay on one floor, with pauses, approaches to stairs and moves across the office. These are possible movements, with no measured times or individual outcomes. The counts include them only once.</p>
   <label><input type="checkbox" id="evMotionCheck" `+(hot?'checked':'')+`> Estimate movement on the last upper floor</label>
   <div class="egActions"><button id="evAccessDone">Apply</button>`+link('docs/evacuation.html#upper','Method and sources')+`</div></div>`,()=>{
    const apply=()=>{c.floorMotion=$('evMotionCheck').checked;keys='';accessKey='';closeDialog();player.request()};
    const jump=(w,f)=>{
     const t=w===1?(s.t>A1+20&&s.t<C1-25?s.t:A1+128):(s.t>A2+20&&s.t<C2-25?s.t:A2+141);
     apply();c.show.fill(true);c.unknown=true;c.moving=false;
     choose(w,t,'floor',f,0);if(world.clientWidth<660)minimize(true)
    };
    $('evWindowStudy').onclick=windows;$('evNorthTop').onclick=()=>jump(1,106);$('evNorth92').onclick=()=>jump(1,92);
    $('evSouthTop').onclick=()=>jump(2,84);
    $('evSouthA').onclick=()=>{
     apply();c.moving=false;const a=life().byID['2-A12'];
     const b=a.steps.find(q=>q.kind==='stairs'&&q.hi<q.lo&&q.start>=A2);follow(a,b.start+3)
    };
    $('evAccessDone').onclick=apply
   })
 }
 accessInfo.onclick=access;$('evUpper').onclick=access;
 function upperDescription(a){
  return a.w===1?'Trapped above floor 91':'No exit assigned · Stair A damaged'
 }
 function estimateRoute(a){
  const seq=U.floorActivity.track(a);
  const shown=c.floorMotion?seq:[];
  const list=shown.map((v,i)=>'<button data-estimate="'+i+'"><time>'+hm(v.start)+'</time><span>'+esc(v.label)+' · F'+a.lastFloor+'<small>Illustrative · '+Math.round(v.line.len)+' m</small></span><b>↗</b></button>').join('');
  dialog(a.id+' · '+name(a.w)+' · F'+a.lastFloor,'<div class="evDialog"><b>'+upperDescription(a)+'</b><p>The last area is a population estimate. The positions, distances and times below show one possible pattern of movement. Individual health and survival are unknown.</p><div class="egActions"><button id="egLim">Stair access</button><button id="egFirst">At impact</button><button id="evClimate">Windows</button></div><div class="evResults">'+(list||'<p>No estimated walks shown. Open Stair access to change the setting.</p>')+'</div></div>',el=>{
   $('egLim').onclick=access;$('evClimate').onclick=windows;$('egFirst').onclick=()=>follow(a,a.cut);
   for(const b of all('[data-estimate]',el))b.onclick=()=>follow(a,shown[+b.dataset.estimate].start,true)
  })
 }
 $('evNames').onclick=()=>player.accounts.directory();
 $('evLand').onclick=()=>s.t>=C2?contacts.toStudy():player.landings.open('all');
 $('evWatch').onclick=watch;
 $('evMorning').onclick=()=>player.morning.open(c.w);
 $('evCounts').onclick=()=>player.people.open('counts');
 $('evPeopleRecords').onclick=()=>player.people.open('records');
 $('evNaudet').onclick=()=>player.crew?.open();
 $('evNaudet').hidden=!U.duaneStudy;
 $('evCounts').title='Evacuations, unresolved status and reported deaths';
 $('evPeopleRecords').title='Review anonymous observations and their estimated positions';
 $('evNaudet').title='Firefighters in the Naudet footage';
 $('evNamed').title='Named firefighter accounts and photographs';
 $('evStreet').title='People walking outside in the 3D replay';
 $('showEgress').onclick=()=>{
  // Opening a view must never seek to a demo or change the speed.
  const t=s.t,w=t<A1?1:t<C2?2:t<C1?1:7,playing=s.playing,reverse=s.reverse;
  choose(w,t,t<A1?'site':t<A1+75||w===7?'floor':'well',mid[w],w===7?0:1);
  if(playing){s.reverse=reverse;player.play()}
 };
 $('showFDNY').onclick=()=>player.fdny?.open();
 $('showTraffic').onclick=()=>player.traffic?.open();
 $('evStreet').onclick=()=>{const a=c.agent;player.street?.stage('plaza');if(a&&E.current(a,s.t)?.street)player.street?.select(a,true,true)};
 $('evBack').onclick=()=>close();$('evMin').onclick=()=>minimize(!pane.classList.contains('egMini'));
 $('evLibrary').onclick=routes;$('evFilter').onclick=filter;$('evNamed').onclick=()=>player.fdny?.open();
 $('evHelp').onclick=()=>window.open('docs/evacuation.html','_blank','noopener');
 $('evCenter').onclick=aim;$('egSmallView').onclick=()=>minimize(false);
 $('evTower').onchange=()=>{
  const w=+$('evTower').value,t=s.t,live=s.playing,reverse=s.reverse;
  const scene=c.mode==='well'||c.mode==='follow'?busy(t,[w]):null;
  if(scene)choose(w,t,'well',scene[1],scene[2]);
  else choose(w,t,c.mode==='site'?'tower':c.mode==='follow'?'well':c.mode,min(c.floor,top(w)),w===7?0:min(c.a,2));
  if(live){s.reverse=reverse;player.play()}
 };
 $('evLevel').onchange=()=>level(+$('evLevel').value);
 $('evRaise').onclick=()=>level(c.subgrade?1:c.floor+1);$('evLower').onclick=()=>{if(c.mode==='well'&&c.floor<=stairs[c.w][c.a].bottom)c.mode='floor';level(c.floor-1)};
 for(const b of all('[data-ev]',pane))b.onclick=()=>setMode(b.dataset.ev);
 return {state:c,minimize,population,restore,store,choose,fromLink,atStreams,atOpening,openingFloor,locate,show,close,follow,level,details,routes,filter,setMode,unlink,before,after,get scene(){return study},get enabled(){return c.enabled},aim,contacts,pan:()=>{held=true;c.locked=false}}
}
U.egressControls=init
})(SiteStudy);
