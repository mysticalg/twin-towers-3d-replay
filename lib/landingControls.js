/* Optional anonymous endpoint explorer, separate from documented locations. */
((U)=>{
'use strict';
const {C1,C2,END,S,hm,landingStudy:L}=U;
const {$,esc,dialog,link,toast}=U.ui;
const {min,max,round,abs,hypot}=Math;
const viewSide=r=>r?.row?({N:0,W:-90,E:90,S:180}[r.row.face]??180):180;
const count=n=>(n||0).toLocaleString('en-US');
const which=r=>L.towers[r.w]+' · '+(r.floor?'Floor '+r.floor:'Floor unknown');
const offset=(n,positive,negative)=>abs(n)<.5?'0 m':round(abs(n))+' m '+(n<0?negative:positive);
const bearing=r=>{let [e,n]=L.offsets(L.surface(r),r.w);return offset(e,'E','W')+' · '+offset(n,'N','S')};
function init(player){
 const C=L.coverage;
 const s=player.state,world=$('world'),space=$('space'),view=player.view,o=player.opt;
 const c={enabled:false,recover:false,where:'',mode:'model',w:0,floor:0,active:null,rows:[],alone:false,lines:true,variants:false,follow:false,clear:true};
 player.app.ctx.landing=c;
 const add=(type,id,html='')=>{
  const e=document.createElement(type);e.id=id;e.hidden=true;e.innerHTML=html;
  world.append(e);return e
 };
 const canvas=add('canvas','landCanvas'),layer=L.layer(player,canvas);
 canvas.setAttribute('aria-hidden','true');
 const pane=add('aside','landPane',`<div class="lpHead"><button id="landMin" aria-expanded="true" aria-controls="landBody">Landing estimates <span>−</span></button><button id="landBack">Population</button><button id="landClose" aria-label="Close landing estimates">×</button></div>
 <div id="landBody">
  <div id="landRoutes">
 <div class="lpRow lpGroup"><button id="landModel">Collapse routes</button><button id="landFalls">Reported falls</button></div>
 <div class="lpRow" id="landDemos"><button id="landSouth">▶ South</button><button id="landNorth">▶ North</button><button id="landMap">Whole site</button></div>
 <div class="lpRow"><button id="landFigures">3D figures</button><button id="landClear">Hide dust</button></div>
 <div class="lpRow"><select id="landW" aria-label="Tower"><option value="0">Both towers</option><option value="1">North Tower</option><option value="2">South Tower</option></select><select id="landF" aria-label="Starting floor"></select></div>
 <div class="lpRow"><select id="landWhere" aria-label="Location or trajectory"></select><button id="lrOpen">Recovery areas</button></div>
  <div class="lpRow"><button id="landPrev" aria-label="Previous ID">‹</button><form id="landForm"><input type="text" id="landID" spellcheck="false" autocomplete="off" placeholder="Find ID" aria-label="Anonymous route or record ID"><button>Find</button></form><button id="landNext" aria-label="Next ID">›</button></div>
 <div id="landInfo" aria-live="polite"></div>
 <div class="lpRow" id="landSteps"><button id="landStart">Start</button><button id="landPlay">Follow</button><button id="landEnd">Landing</button></div>
 <div class="lpRow" id="landOpts"><button id="landSolo">Only this ID</button><button id="landLine">Path</button><button id="landAlt">Alternatives</button></div>
 <div class="lpTotals" id="landTotal"></div>
 <div class="lpRow"><button id="landAim">Fit map</button><button id="landLater">After both</button><button id="landDusk">18:00</button></div>
 <div class="lpFoot"><button id="landNotes">Method &amp; sources ↗</button><button id="landSave">Save CSV ↓</button></div>
 </div><div id="lrBody" hidden></div></div>`);
 pane.setAttribute('aria-label','Anonymous landing estimates');
 const legend=add('div','landKey','<span><i></i>North</span><span><i></i>South</span><span><i></i>In motion</span><b>Estimates only · no recovery locations</b>');
 const keyText=legend.innerHTML,rec=L.recovery.init(player,c,pane,legend,()=>open('model'),()=>minimize(false));
 const coverage=C.init(player,c,pick,center,legend,keyText);
 const status=add('button','landReplayTag','Simulated routes ↗');
 status.title='Open anonymous collapse estimates. These simulated routes are separate from observed falls.';
 status.onclick=()=>open(s.t>=C1?'1':'2',new URLSearchParams('t='+s.t));
 let prior=null,start=null,lastTap=null,data=null;
 const flags={fallFigures:true,people:false,peopleOnly:false,personIndex:0,streetPeople:false,windowPeople:false,showPeopleCount:false,reports:false,vehicles:false,strip:0,sootIndex:0,framing:false,slice:false,line:false,isolate:false,section:false,cutaway:false,exposeHeat:false,deckCut:0,ground:true,towers:true,city:true};
 const refresh=()=>player.request();
 const press=(id,value)=>$(id).setAttribute('aria-pressed',String(!!value));
 const minimize=on=>{
  $('landBody').hidden=on;$('landMin').setAttribute('aria-expanded',String(!on));$('landMin').lastElementChild.textContent=on?'+':'−'
 };
 function close(reset=true){
  if(!c.enabled)return;
  c.enabled=c.follow=c.recover=false;world.classList.remove('lrActive');start=lastTap=null;
  world.classList.remove('landActive');canvas.hidden=pane.hidden=legend.hidden=true;
  layer.clear();Object.assign(o,prior.flags);
  if(reset){
   player.pause();player.changeSpeed(prior.speed);s.reverse=prior.reverse;
   const key=prior.kind;
   if(key==='director'||key==='plane'||U.choices[key])player.camera(key);
   else player.camera('custom',prior.values)
  }
  player.rescale();refresh()
 }
 function map(fit=true){
  c.follow=false;
  const [x,y]=S.centre[c.w]||[35,-42],aspect=view.dims[0]/max(1,view.dims[1]);
  let size=c.where==='outside'||!c.w?379:206;
  if(aspect<1)size*=max(1,(c.w?1.17:1.08)/aspect);
  const shift=fit&&aspect>1.2&&!$('landBody').hidden?min(158,world.clientWidth*.11)*size/view.dims[1]:0;
  player.camera('custom',[x+shift,y,6,180,82,size,34])
 }
 function center(r){
  c.follow=false;
  if(!r)return map();
  if(C.on(r,c))return player.camera('custom',C.frame(c,r,max(s.t,r.begin),view));
  let [x,y,z]=r.fit?L.at(r,max(s.t,r.begin)):r.origin;
  const arrived=r.fit&&s.t>=r.end;
  const az=r.row?viewSide(r):r.w===1?105:156;
  player.camera('custom',[x,y,max(.3,z),az,arrived?47:12,r.fit?(o.fallFigures?arrived?7.8:16:r.row?74:51):97,38])
 }
 function pick(r){
  const moved=c.active!==r;
  c.active=r;if(!r||!r.fit)c.alone=c.variants=false;
  if(moved){c.follow=false;c.part=-1}
  coverage.set(r);
  const ok=!!r?.fit;
  $('landID').value=r?.id||'';
  $('landID').placeholder=c.mode==='model'?'ID, e.g. 1-7931':'ID, e.g. N001';
  $('landSteps').hidden=!r;$('landOpts').hidden=!ok;
  $('landPlay').disabled=$('landEnd').disabled=!ok;
  $('landPrev').disabled=$('landNext').disabled=!c.rows.length;
  $('landInfo').innerHTML=!r?'<p>Select a point or step through IDs. Click again to cycle through nearby points.</p>':
   C.on(r,c)?'<b>'+esc(r.id)+'</b> · '+which(r)+' · '+esc(r.zone):
   '<b>'+esc(r.id)+'</b> · '+which(r)+'<p>'+hm(r.begin)+(ok?' → ≈'+hm(round(r.end))+' EDT':' · area only')+'</p>'+
   (ok?'<strong>'+esc(r.zone)+'</strong><p>≈ '+bearing(r)+' from '+L.towers[r.w]+' centre</p>':'<p>The report gives no precise starting point. There is no estimated landing.</p>');
  press('landSolo',c.alone);press('landLine',c.lines);press('landAlt',c.variants);
  $('landDemos').hidden=c.mode==='falls';
  press('landFigures',o.fallFigures);press('landClear',c.clear);
  press('landModel',c.mode==='model');press('landFalls',c.mode==='falls');
  refresh()
 }
 function updateFilters(r=null){
  const all=data.rows.filter(a=>!c.w||a.w===c.w);
  const areas=[['','All locations'],['tower','Inside footprints'],['site','Other WTC areas'],['outside','Beyond WTC block'],['roof','Roofs'],['out','Outward routes']];
  const choices=areas.map(([k,l])=>[k,l,all.filter(a=>L.match(a,k)).length]).filter(a=>a[2]);
  if(!choices.some(a=>a[0]===c.where))c.where='';
  $('landWhere').innerHTML=choices.map(([k,l,n])=>'<option value="'+k+'">'+l+' · '+count(n)+'</option>').join('');
  $('landWhere').value=c.where;
  const pool=all.filter(a=>L.match(a,c.where));
  const floors=[...new Set(pool.map(a=>a.floor).filter(Boolean))].sort((a,b)=>a-b);
  if(!floors.includes(c.floor))c.floor=0;
  $('landF').innerHTML='<option value="0">All floors</option>'+floors.map(f=>'<option value="'+f+'">Floor '+f+'</option>').join('');
  $('landF').value=c.floor;$('landW').value=c.w;
  c.rows=c.floor?pool.filter(a=>a.floor===c.floor):pool;
  c.count=c.rows.filter(a=>a.fit).length;
  c.follow=c.alone=c.variants=false;lastTap=null;
  pick(c.rows.includes(r)?r:null)
 }
 function toEnd(r){
  if(!r?.fit)return;
  player.jump(C.finish(r,c)+1.73);center(r);
  if(world.clientWidth<650)minimize(true)
 }
 function select(r,stay=false){
  if(!r)return;
  if(!c.rows.includes(r)){c.floor=0;c.where='';c.w=r.w;updateFilters(r)}
  else pick(r);
  if(stay)return;
  if(!r.fit){player.jump(r.begin);center(r);return}
  toEnd(r)
 }
 function open(id='all',v=null){
  if($('modal').open)$('modal').close();
  player.egress?.close(true);
  if(s.mode!=='replay')player.closeWorkspace();
  player.pause();player.people?.cancel();player.compare?.close();player.desk?.clear();
  player.street?.clear();player.traffic?.close(false);
  if(!c.enabled)prior={kind:s.camera,values:view.view,speed:s.speed,reverse:s.reverse,flags:Object.fromEntries(Object.keys(flags).map(k=>[k,o[k]]))};
  Object.assign(o,flags);
  c.enabled=true;c.clear=v?.get('air')!=='1';o.fallFigures=v?.get('fig')!=='0';world.classList.add('landActive');canvas.hidden=pane.hidden=legend.hidden=false;
  c.recover=id==='records'||id==='roof';c.where=v?.get('area')||'';
  $('landRoutes').hidden=c.recover;$('lrBody').hidden=!c.recover;
  world.classList.toggle('lrActive',c.recover);
  $('landMin').firstChild.nodeValue=c.recover?'Recovery areas ':'Landing estimates ';
  pane.scrollTop=0;legend.innerHTML=keyText;
  if(c.recover){
   c.rows=[];c.active=null;c.follow=c.alone=false;c.clear=true;
   player.setLoop(null,null,false);player.jump(END);
   minimize(world.clientHeight<410||world.clientWidth<650);
   rec.show(v?.get('area')||'bank',true);player.rescale();refresh();return
  }
  if(!v){s.reverse=false;player.setLoop(null,null,false)}
  c.mode=id==='falls'||/^[NS]\d/i.test(id)?'falls':'model';
  C.start(c,v);
  data=L.get(c.mode);
  const r=data.byID.get(id.toUpperCase());
  c.w=['1','2'].includes(id)?+id:v?.has('lt')&&[0,1,2].includes(+v.get('lt'))?+v.get('lt'):r?.w||0;
  c.floor=+(v?.get('lf')||0);updateFilters(r);
  if(r&&!c.active){c.w=r.w;c.floor=0;c.where='';updateFilters(r)}
  c.lines=v?.get('path')==='1';c.alone=!!r&&v?.get('single')==='1';c.variants=!C.active(c)&&c.lines&&!!r&&v?.get('variants')==='1';
  if(C.on(r,c))C.choose(c,r,+(v?.get('piece')||0)-1);pick(r||null);
  minimize(world.clientHeight<411||world.clientWidth<650);
  if(!v?.has('t'))player.jump(r?(r.fit?C.finish(r,c)+1.73:r.begin):c.w===2?C2+26:C1+26);
  if(!v?.has('rate'))player.changeSpeed(.5);
  if(v?.get('view')==='custom'&&v.has('camera'))player.camera('custom',view.view);
  else if(r)center(r);else map();
  if(!r&&!['all','1','2','falls','model'].includes(id))toast('No match for this anonymous ID.');
  player.rescale();refresh();
  if((v?.get('play')==='1'||!v?.has('t')&&!c.where&&id==='all')&&o.fallFigures){
   if(r?.fit)playOne(r);else if(c.mode==='model')example(c.w||2)
  }
 }
 function playOne(r){
  if(!r?.fit)return;
  player.setLoop(null,null,false);player.jump(r.begin-(r.row?0:1.1));s.reverse=false;c.follow=true;
  if(world.clientWidth<650)minimize(true);
  player.changeSpeed(.5);player.play()
 }
 function example(w){
  if(c.mode!=='model')return;
  c.w=w;c.floor=0;c.where='';c.clear=true;c.lines=false;o.fallFigures=true;
  const chosen=data.byID.get(L.pics[w]);updateFilters(chosen);
  playOne(chosen)
 }
 function before(t){
  if(!c.enabled)return;
  if(player.egress?.enabled||s.mode!=='replay'||player.compare?.current){close(false);return}
  const r=c.active;
  if(!c.follow||!r?.fit)return;
  const until=C.finish(r,c);
  if(t>until+1.7||t<r.begin-1.25){
   c.follow=false;
   if(s.playing&&t<until+2)player.jump(until+1.7);
   center(r);return
  }
  if(C.on(r,c)){view.set(C.frame(c,r,t,view));return}
  const p=L.at(r,t);
  const f=Math.min(1,Math.max(0,(r.end-t)/1.8));
  let az=r.row?viewSide(r):r.w===1?105:156;
  let h=r.fit.release??r.fit.t0??r.begin;
  let env=U.smooth(-.3,2.15,t-h)*(1-U.smooth(1,4.3,t-h));
  const scale=o.fallFigures?7.8+6.15*f+5.6*env:50+18*f;
  view.set([...p,az,47-43*f,scale,38])
 }
 function after(t){
  const inspectable=!c.enabled&&s.mode==='replay'&&!player.egress?.enabled&&player.app.ctx.landActors?.count>0&&view.view[5]<342;
  status.hidden=!inspectable;
  if(!c.enabled)return;
  press('landFigures',o.fallFigures);
  const stats=layer.draw(c,t);if(!stats)return;
  if(c.recover)return;
  let n=c.count;
  const first=c.mode==='falls'?count(n)+' paths · '+count(c.rows.length-n)+' area only':count(n)+' simulated paths';
  const label=first+'<br>'+count(stats.settled)+(C.active(c)?' main contacts · ':' reached · ')+count(stats.n-stats.settled)+' moving'+(stats.n?'':' · before start')+(c.active&&c.clear&&o.fallFigures?'<br>Selected figure visible through walls':'');
  if(label!==c.summary){$('landTotal').innerHTML=label;c.summary=label}
 }
 function step(dir){
  const i=c.rows.indexOf(c.active),n=c.rows.length;
  if(n)select(c.rows[i<0?dir>0?0:n-1:(i+n+dir)%n])
 }
 function notes(){
  dialog('How to read landing estimates','<p><b>These markers are hypothetical positions.</b> They do not locate a real person or establish identity, injury, death, cause or intent. They are drawn through smoke and solid surfaces so that you can examine the plan.</p>'+
   '<h3>Collapse routes</h3><p>One marker per anonymous simulated route still in a tower when its collapse starts. Each begins at the final simulated position. The upper group follows the tower’s illustrated tilt for a short interval. For lower floors, the descending wall in the animation sets a release time.</p>'+
   '<p>Each path then uses gravity, air resistance and an assumed horizontal drift. A subset of routes near the perimeter move farther outward as the wall descends. At release, a joint simulation replaces the walking cycle. It constrains the arms and legs relative to a moving torso and lets them settle against a local plane. The speed, direction and posture are invented for the movement study. They cannot establish a blast or cause of injury. The model tests simplified surfaces, then places the figure on top of the visible pile for inspection. Clothing, age, appearance and posture carry no biographical information. It cannot resolve interactions with rubble. Hide dust clears the air only for inspection. Alternative paths change the drift direction, strength and drag. They illustrate sensitivity and are not confidence limits.</p>'+
   '<h3>Random sections</h3><p>Open Study to compare mean body completeness in four research groups. All separation, colouring, landing positions and red patches are hypothetical. No recovery group corresponds to a real observation. Area and tower filters apply to the main contact of each simulated route. Represented only hides unrepresented groups after that route has finished. Turn off Random sections to see the unmodified articulated figure.</p>'+
   '<h3>Location filters</h3><p>The dashed line follows the model’s original WTC block between Vesey and Liberty Streets. Footprints refer to the plan of either tower. Roof and outward filters overlap the geographic groups. Counts apply to your tower selection before filtering by floor. Recovery areas open a separate map based on later accounts.</p><h3>Reported falls</h3><p>57 of 103 observations have starting areas suitable for an illustrative path. The other 46 have no landing pin. The records and the population model may overlap and must never be added together. The model assigns no route to a named person.</p>'+
   '<p>Each ID stays in place horizontally after contact, until the replay ends. Bearings use plan north. Distances are rounded and additional displacement is unknown.</p><div class="dayLinks">'+link('docs/people.html','Observation sources')+link('docs/evacuation.html','Population assumptions')+link('data/anonymous-observations.csv','Observation index')+'</div>')
 }
 function save(){
  if(C.active(c)){C.save(c.alone&&c.active?[c.active]:c.rows,c);return}
  const lines=[['basis','id','tower','start_floor','start_EDT','estimated_end_EDT','approx_plan_east_from_tower_m','approx_plan_north_from_tower_m','contact_zone','plan_location','limits']];
  for(let r of c.rows){
   const [x,y]=r.fit?L.offsets(L.surface(r),r.w).map(round):['',''];
   lines.push([r.row?'observation':'anonymous scenario',r.id,L.towers[r.w],r.floor||'',hm(r.begin),r.fit?hm(round(r.end)):'',x,y,r.zone,r.band||'unknown','Hypothetical only. No identity or outcome. No recovery location. Do not add datasets.'])
  }
  const blob=new Blob([lines.map(a=>a.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='anonymous-estimates-'+c.mode+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
 }
 function store(v){
  if(!c.enabled)return;
  if(c.recover){v.set('landing','records');v.set('area',c.area);return}
  C.write(c,v);
  if(c.where)v.set('area',c.where);
  v.set('landing',c.active?.id||(c.mode==='falls'?'falls':'all'));
  v.set('lt',c.w);if(c.floor)v.set('lf',c.floor);
  if(c.alone)v.set('single','1');if(!o.fallFigures)v.set('fig','0');if(!c.clear)v.set('air','1');if(c.lines)v.set('path','1');if(c.variants)v.set('variants','1')
 }
 space.addEventListener('pointerdown',e=>{
  if(c.enabled){start=e.isPrimary&&e.button===0?[e.clientX,e.clientY,e.pointerId]:null;c.follow=false}
 },true);
 space.addEventListener('pointercancel',()=>{start=null},true);
 space.addEventListener('pointerup',e=>{
  if(!c.enabled||!start)return;
  const [a,b,id]=start;start=null;
  if(id!==e.pointerId||hypot(a-e.clientX,b-e.clientY)>4)return;
  const rect=space.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  if(c.recover){rec.tap(x,y);return}
  if(C.active(c)){
   const hit=c.hit?.find(([a,b,w])=>abs(x-a)<w&&abs(y-b)<15);
   if(hit){coverage.focus(hit[3]);return}
  }
  const range=e.pointerType==='touch'?16:9;
  if(C.active(c)&&c.details?.length){
   const part=c.details.map(({a,b,r,k})=>[hypot(a-x,b-y),r,k]).sort((a,b)=>a[0]-b[0])[0];
   if(part&&part[0]<=range){player.pause();select(part[1],true);coverage.focus(part[2]);return}
  }
  const choices=layer.hits(x,y,range);
  if(!choices.length)return;
  const j=lastTap&&hypot(lastTap.x-x,lastTap.y-y)<4?(choices.indexOf(c.active)+1)%choices.length:0;
  lastTap={x,y};player.pause();select(choices[j],true);minimize(false)
 },true);
 $('landForm').onsubmit=e=>{
  e.preventDefault();
  const id=$('landID').value.trim().toUpperCase(),r=data.byID.get(id);
  if(r)select(r);
  else if(/^(?:[NS]\d{3}|[12]-[R]?\d{3,5})$/.test(id)&&L.get(c.mode==='model'?'falls':'model').byID.has(id))open(id);
  else toast('Enter an anonymous ID from this list.')
 };
 $('landWhere').onchange=e=>{c.where=e.target.value;c.floor=0;updateFilters();map()};
 $('lrOpen').onclick=()=>open('records');
 $('landW').onchange=e=>{c.w=+e.target.value;updateFilters();map()};
 $('landF').onchange=e=>{c.floor=+e.target.value;updateFilters();map()};
 $('landModel').onclick=()=>open('all');$('landFalls').onclick=()=>open('falls');
 $('landStart').onclick=()=>{
  const r=c.active;if(!r)return;
  if(r.row)player.people.choose(r.row,'start');
  else player.egress.follow(r.agent,r.begin-.25)
 };
 $('landPlay').onclick=()=>playOne(c.active);
 $('landSouth').onclick=()=>example(2);$('landNorth').onclick=()=>example(1);
 $('landMap').onclick=()=>{c.w=c.floor=0;c.where='';updateFilters();player.jump(C1+29);map()};
 $('landClear').onclick=()=>{c.clear=!c.clear;pick(c.active)};
 $('landFigures').onclick=()=>{o.fallFigures=!o.fallFigures;pick(c.active);if(c.active&&!c.follow)center(c.active)};
 $('landEnd').onclick=()=>toEnd(c.active);
 $('landNext').onclick=()=>step(1);$('landPrev').onclick=()=>step(-1);
 $('landLine').onclick=()=>{c.lines=!c.lines;if(!c.lines)c.variants=false;pick(c.active)};
 $('landSolo').onclick=()=>{c.alone=!c.alone;pick(c.active)};
 $('landAlt').onclick=()=>{
  const switched=C.active(c);
  if(switched){c.sections=false;c.part=-1}
  c.variants=!c.variants;c.lines=true;pick(c.active);
  if(switched&&!c.follow)center(c.active)
 };
 $('landMin').onclick=()=>minimize(!$('landBody').hidden);
 $('landAim').onclick=()=>map();$('landLater').onclick=()=>{player.jump(C1+26);map()};
 $('landDusk').onclick=()=>{player.jump(END);map()};
 $('landNotes').onclick=notes;$('landSave').onclick=save;
 $('landBack').onclick=()=>{close();player.egress.population()};$('landClose').onclick=()=>close();
 return {open,close,before,after,store,layer,state:c,aim:map,restore:v=>open(v.get('landing')||'all',v),get enabled(){return c.enabled}}
}
L.init=init
})(SiteStudy);
