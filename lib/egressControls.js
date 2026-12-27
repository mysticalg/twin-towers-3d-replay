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
  enabled:false,w:1,mode:'tower',floor:24,a:1,agent:null,anchor:null,route:true,show:E.roles.map(()=>true),moving:false,unknown:true
 };
 const add=(id,body,tag='div',host=world)=>{
  const el=document.createElement(tag);el.id=id;el.innerHTML=body;host.append(el);return el
 };
 const rail=add('operations','<button id="showEgress">Evacuation</button><button id="showFDNY" title="Named fire service accounts">FDNY</button><button id="showTraffic">Vehicles</button>','div',$('clockBlock'));
 const pane=add('evPane',`<div class="egTop"><button type="button" id="evMin" aria-expanded="true">Evacuation <span>−</span></button><button id="evStreet">Outside</button><button id="evBack">Replay ↗</button></div>
 <div id="evCompact"><button id="egSmallView"></button></div>
 <div id="evTools">
 <div class="egModes" id="evModes">`+Object.entries(modes).map(([k,v])=>'<button data-ev="'+k+'">'+v+'</button>').join('')+`</div>
 <div class="egParts"><select id="evTower" aria-label="Building">`+towers.map(w=>option(w,name(w))).join('')+`</select><div id="evChoose"><button id="evLower" aria-label="Down a level">−</button><select id="evLevel" aria-label="Floor"></select><button id="evRaise" aria-label="Up a level">+</button></div></div>
 <div id="evStats"></div>
 <div class="egControls"><button id="evLibrary">Find a route</button><button id="evFilter">Roles</button><button id="evNamed">FDNY ↗</button></div>
 <div class="egMeta"><button id="evHelp">Simulation · sources ↗</button><button id="evCenter">Recenter</button></div>
 </div>`,'aside');
 pane.setAttribute('aria-label','Evacuation view');pane.hidden=true;
 const stickers=add('evTags',''),card=add('evCard',''),bar=add('evBottom','');
 const msg=add('evStatus','');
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
  if(c.enabled)return;
  player.street?.clear();player.traffic?.close?.(false);
  if(s.mode!=='replay')player.closeWorkspace();
  player.pause();player.people?.cancel();player.compare?.close();player.desk?.clear();
  prior={kind:s.camera,values:view.view,speed:s.speed,reverse:s.reverse};
  ensure();c.enabled=true;app.ctx.egress=study;
  player.camera('custom',view.view);
  world.classList.add('evActive');
  pane.hidden=stickers.hidden=bar.hidden=false;
  c.show.fill(true);c.unknown=true;c.route=true;c.moving=false;
  hero='';keys='';pose=null;held=false;
  minimize(world.clientWidth<540||world.clientHeight<380);
  player.rescale()
 }
 function close(reset=true){
  if(!c.enabled)return;
  c.enabled=false;app.ctx.egress=null;world.classList.remove('evActive');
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
  const p=E.state(c.agent,nearest(c.agent,t));if(!p)return null;
  return [p.x,p.y,p.z+.93]
 }
 function aim(){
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
   v=[...p,w===2?143:208,21,c.anchor?clamp(c.anchor.radius*4.2,14,90):10.5,35]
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
  $('evLevel').value=String(c.floor);
  $('evRaise').disabled=c.floor>=top(c.w);$('evLower').disabled=c.floor<=1
 }
 function setMode(m,focusView=true){
  c.mode=m;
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
  c.anchor=null;c.agent=null;hero='';keys='';held=false;pose=null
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
  if(world.clientWidth<660)minimize(true);
  c.anchor=null;c.agent=a;c.w=a.w;c.a=a.a;
  c.show[a.role]=true;
  const at=t==null?min(a.end-.1,max(a.at,a.depart+4)):t;
  c.floor=E.state(a,nearest(a,at))?.floor||a.f;player.jump(at);setMode('follow');
  if(play){s.reverse=false;player.changeSpeed(5);player.play()}
 }
 function locate(rec){
  closeDialog();show();unlink();
  if(world.clientWidth<660)minimize(true);
  c.anchor=rec;c.w=rec.w;c.a=rec.a??1;c.floor=clamp(round(rec.floor),1,top(c.w));
  player.jump(rec.t);setMode('follow')
 }
 function around(){
  const h=height(c.w,c.floor);
  let found=null,d=Infinity;
  for(const a of life().bins[c.w]){
   if(!c.show[a.role])continue;
   const q=E.state(a,s.t);
   if(!q||q.kind==='unknown'||q.kind==='out'||q.kind==='approach')continue;
   const v=abs(q.z-h)+(q.d==null?25:0)+(a.a!==c.a?30:0)+(a.role!==4?1.8:0);
   if(v<d){found=a;d=v}
  }
  return found
 }
 function before(t){
  if(!c.enabled)return;
  if(s.mode!=='replay'||player.compare?.current){close(false);return}
  if(c.mode!=='follow'||!c.agent)return;
  const a=c.agent,q=E.state(a,nearest(a,t));
  if(!q)return;
  if(q.p.street&&!held&&t>=a.at&&t<a.end&&player.street){
   const live=s.playing;close(false);player.street.select(a,true,true);if(live&&!s.playing)player.play();return
  }
  if(!held){
   const v=view.view;
   v[0]=q.x;v[1]=q.y;v[2]=q.z+.96;view.set(v)
  }
  if(c.floor!==q.floor){c.floor=q.floor;adjustLevel();keys=''}
 }
 function tap(e){
  if(!c.enabled)return;
  const r=world.getBoundingClientRect(),a=study.pick(e.clientX-r.left,e.clientY-r.top);
  if(a)follow(a,s.t)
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
 function stats(t){
  const p=study.stats,{w,mode,floor:f}=c;
  const wide=mode==='site'||mode==='tower',room=mode==='floor'||mode==='well';
  const key=[mode,w,f,c.a,c.route,c.show.join(''),c.moving,c.unknown].join('/');
  $('evStats').innerHTML='<div><small>Exited</small><b>'+num(p.out)+'</b></div><div><small>On stairs</small><b>'+num(p.ascending+p.descending)+'</b></div><div><small>In view</small><b>'+num(p.inView)+'</b></div>';
  let context=$('evTiming');
  if(!context){context=document.createElement('small');context.id='evTiming';$('evStats').after(context)}
  const timing=t<A1?'Occupants on starting floors':t<A2&&(w===2||mode==='site')?'South departures after the North impact':'';
  if(context.textContent!==timing)context.textContent=timing;
  context.hidden=!timing;
  if(key!==keys){
   keys=key;$('evFilter').textContent=c.show.every(Boolean)?'All roles':c.show.filter(Boolean).length+' roles';
   $('egSmallView').textContent=(mode==='site'?'All buildings':(w===7?'WTC 7':w===1?'North':'South')+(wide?'':' · F'+f))+' ▾';
   bar.innerHTML=(room?'<div id="evWellBar">'+letters(w).map((s,j)=>'<button data-stair="'+j+'" style="--key:'+['#77dfc8','#ffc775','#97c4ff'][j]+'" aria-pressed="'+(j===c.a&&mode==='well')+'">Stair '+s+'</button>').join('')+'</div>':'')+
    '<button id="evLegend" aria-label="Filter by role">'+E.roles.map(([s,k],j)=>c.show[j]?'<i style="--t:'+k+'"></i><span>'+s+'</span>':'').join('')+'</button>';
   $('evLegend').onclick=filter;
   for(let b of all('[data-stair]',bar))b.onclick=()=>level(c.floor,+b.dataset.stair);
  }
  const finished=wide&&mode==='site'?t>=E.deadline[7]:t>=E.deadline[w];
  let note=finished?'Route display ends at collapse onset':p.inView===0&&p.out>=p.civ?'Modelled exits complete':t<A1?'Before first impact · 0 evacuating':'';
  if(note){
   const caption=note+(t<A1?' · Jump to 08:46:30':' · View active routes');
   if(msg.textContent!==caption)msg.textContent=caption;
   msg.onclick=()=>t<A1?choose(w,A1,mode,f,c.a):choose(w,stamp[w],'well',mid[w],w===7?0:1)
  }
  msg.hidden=!note;
  for(const el of stickers.children)el.hidden=true;
  if(wide){
   for(const b of mode==='site'?towers:[w]){
    if(t>=E.deadline[b])continue;
    const [x,y]=centre[b];
    label('egMark'+b,name(b),[x,y,height(b,top(b))+(b===7?17:b===1?24:15)],()=>choose(b,t,'well',mid[b],b===7?0:1))
   }
  }else if(room){
   const used=[];
   for(const r of stairs[w]){
    if(f<r.bottom)continue;
    const a=r.a,p=r.gate(f);p[2]+=2.6;
    const pix=view.project(p);
    if(used.some(v=>abs(pix[0]-v[0])<75&&abs(pix[1]-v[1])<30))continue;
    used.push(pix);label('egDoor'+a,'Stair '+letters(w)[a],p,()=>level(c.floor,a),'egStair'+a)
   }
  }
  const active=focus();
  card.hidden=!active;
  if(!active)return;
  const pos=resolve(t);
  if(pos){
   const p=pos.slice();p[2]+=mode==='tower'||mode==='site'?6:1.55;
   const marker=label('egWho',c.agent?c.agent.id:c.anchor.code,p,()=>c.anchor?player.fdny.profile(c.anchor.id):setMode('follow'),'egPick');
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
  if(hero!==a.id){
   hero=a.id;
   card.innerHTML=`<div class="egTop"><span><i style="--t:`+E.roles[a.role][1]+`"></i>`+esc(ordinal(a))+' · '+a.id+`</span><button id="evDrop" title="Clear selection">×</button></div>
    <p id="egNow"></p><small id="evRoleNote"></small>
    <div class="egActions"><button id="evBeginning">Start</button><button id="evTrack">Follow</button><button id="evDetail">Route ↗</button></div>`;
   $('evDrop').onclick=()=>{unlink();setMode('floor')};
   $('evBeginning').onclick=()=>follow(a,max(a.at,a.depart-2));
   $('evTrack').onclick=()=>{if(!study.now)follow(a,nearest(a,s.t));else setMode('follow')};
   $('evDetail').onclick=()=>details(a);player.fdny?.attach?.(card,a)
  }
  $('egNow').textContent=now?E.describe(now):t<a.at?'Before arrival':a.exit&&t>=a.exit?'Left the building':'No later position';
  $('evRoleNote').textContent=a.source==='pair'?'Two reported floors · motion simulated':a.responder?'Response scenario · estimated path':'Population model · anonymous';
  $('evTrack').textContent=c.mode==='follow'&&!held?'Following':'Follow'
 }
 function after(t){if(c.enabled)stats(t);rail.hidden=s.mode!=='replay'}
 function filter(){
  const toggle=(v,k)=>'<input type="checkbox" id="'+k+'" '+(v?'checked':'')+'>';
  dialog('People in the model',`<div class="evDialog"><p>Filter the 3D view. Exit and stair totals cover the selected building or site. The visible figure count reflects your filters and camera.</p>
   <div class="egActions"><button id="evEveryone">All roles</button><button id="evOccupants">Occupants</button><button id="evStaff">Response teams</button></div>
   <div id="egChecks">`+E.roles.map(([s,h],i)=>'<label>'+toggle(c.show[i],'evShow'+i)+'<i style="--t:'+h+'"></i>'+s+'<button data-only="'+i+'">Only</button></label>').join('')+`</div>
   <label>`+toggle(c.moving,'evOnlyMotion')+`Only people in motion</label>
   <label>`+toggle(c.unknown,'evRemain')+`Grey points for last modelled areas</label>
   <label>`+toggle(c.route,'evTrail')+`Route line for selection · green behind, gold ahead</label>
   <p>Colours distinguish roles. Grey points mean the onward route is unknown. Staff, wardens and guards already inside the buildings are included in the occupant estimates. The additional search and response routes represent scenarios.</p>
   <div class="egActions"><button id="evApply">Show in 3D</button>`+link('docs/evacuation.html','Simulation notes')+'</div></div>',el=>{
    const set=f=>E.roles.forEach((_,i)=>$('evShow'+i).checked=f(i));
    $('evEveryone').onclick=()=>set(()=>true);
    $('evOccupants').onclick=()=>set(i=>i<4||i===7);
    $('evStaff').onclick=()=>set(i=>i===2||i>=4&&i<=6);
    for(const b of all('button[data-only]',el))b.onclick=()=>set(i=>i===+b.dataset.only);
    $('evApply').onclick=()=>{
     const show=E.roles.map((_,i)=>$('evShow'+i).checked);
     if(!show.some(Boolean))return toast('Select one or more roles');
     c.show=show;c.unknown=$('evRemain').checked;c.route=$('evTrail').checked;c.moving=$('evOnlyMotion').checked;
     if(c.agent&&!show[c.agent.role]){unlink();setMode('floor')}
     closeDialog();liftState()
    }
  })
 }
 function details(a){
  if(!a)return;
  const q=a.steps.filter(x=>x.start<a.end);
  dialog(a.id+' · '+ordinal(a),`<div class="evDialog">
   <small>`+name(a.w)+' · F '+a.f+' · '+(a.kind==='express'||a.kind==='lift7'?'Elevator':a.steps.some(p=>p.kind==='stairs')?'Stair '+letters(a.w)[a.a]:'Floor area')+`</small>
   <p>`+esc(sources[a.source])+' '+(a.responder?'This is a team scenario. No personal identity or outcome is assigned.':'Times along a modelled path are estimates.')+`</p>
   <div class="egActions"><button id="evRun">Play from departure</button><button id="evListBack">Find another</button>`+link('docs/evacuation.html','Evidence')+`</div><div class="evResults">`+
   q.map((p,i)=>'<button data-step="'+i+'"><time>'+hm(p.start)+'</time><span>'+esc(p.label)+(p.hi!=null?' · '+p.lo+' → '+p.hi:'')+'</span><b>↗</b></button>').join('')+
   `</div><p>`+(a.exit?'Modelled exit at '+hm(a.exit)+'. The route ends a short distance beyond the building.':'No exit assigned on this route. The model stops at the limit of the scenario.')+'</p></div>',el=>{
    for(const b of all('[data-step]',el))b.onclick=()=>follow(a,q[+b.dataset.step].start+.01);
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
   <input type="number" id="egFl" aria-label="Starting level" placeholder="Start floor" min="1" max="107"></div>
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
  c.moving=v.get('moving')==='1';c.unknown=v.get('uncertain')!=='0';c.route=v.get('line')!=='0';
  if(v.has('camera')&&v.get('view')==='custom'){setCamera(saved);held=v.get('free')==='1'}
  if(v.get('inspect')==='1'&&a)details(a)
 }
 function store(v){
  if(!c.enabled)return;
  if(c.anchor){player.fdny?.store?.(v,c.anchor);return}
  v.set('evac',c.mode==='site'?'all':c.w);v.set('cut',c.mode);
  v.set('level',c.floor);v.set('stair',c.a);
  if(c.agent)v.set('agent',c.agent.id);
  if(c.moving)v.set('moving',1);if(!c.unknown)v.set('uncertain',0);if(!c.route)v.set('line',0);
  if(!c.show.every(Boolean))v.set('roles',c.show.map((b,i)=>b?i:'').join(''));
  if(held)v.set('free',1)
 }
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
  const w=+$('evTower').value,t=s.t;
  choose(w,t,c.mode==='site'?'tower':c.mode==='follow'?'well':c.mode,min(c.floor,top(w)),w===7?0:min(c.a,2))
 };
 $('evLevel').onchange=()=>level(+$('evLevel').value);
 $('evRaise').onclick=()=>level(c.floor+1);$('evLower').onclick=()=>{if(c.mode==='well'&&c.floor<=stairs[c.w][c.a].bottom)c.mode='floor';level(c.floor-1)};
 for(const b of all('[data-ev]',pane))b.onclick=()=>setMode(b.dataset.ev);
 return {state:c,restore,store,choose,locate,show,close,follow,level,details,routes,filter,setMode,unlink,before,after,get scene(){return study},get enabled(){return c.enabled},aim,pan:()=>held=true}
}
U.egressControls=init
})(SiteStudy);
