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
 const s=player.state,world=$('world'),space=$('space'),view=player.view,o=player.opt;
 const c={enabled:false,mode:'model',w:0,floor:0,active:null,rows:[],alone:false,lines:true,variants:false,follow:false};
 const add=(type,id,html='')=>{
  const e=document.createElement(type);e.id=id;e.hidden=true;e.innerHTML=html;
  world.append(e);return e
 };
 const canvas=add('canvas','landCanvas'),layer=L.layer(player,canvas);
 canvas.setAttribute('aria-hidden','true');
 const pane=add('aside','landPane',`<div class="lpHead"><button id="landMin" aria-expanded="true" aria-controls="landBody">Landing estimates <span>−</span></button><button id="landBack">Population</button><button id="landClose" aria-label="Close landing estimates">×</button></div>
 <div id="landBody">
 <div class="lpRow lpGroup"><button id="landModel">Collapse routes</button><button id="landFalls">Reported falls</button></div>
 <div class="lpRow"><select id="landW" aria-label="Tower"><option value="0">Both towers</option><option value="1">North Tower</option><option value="2">South Tower</option></select><select id="landF" aria-label="Starting floor"></select></div>
 <div class="lpRow"><button id="landPrev" aria-label="Previous ID">‹</button><form id="landForm"><input type="text" id="landID" spellcheck="false" autocomplete="off" placeholder="Find ID" aria-label="Anonymous route or record ID"><button>Find</button></form><button id="landNext" aria-label="Next ID">›</button></div>
 <div id="landInfo" aria-live="polite"></div>
 <div class="lpRow" id="landSteps"><button id="landStart">Start</button><button id="landPlay">Follow</button><button id="landEnd">Landing</button></div>
 <div class="lpRow" id="landOpts"><button id="landSolo">Only this ID</button><button id="landLine">Path</button><button id="landAlt">Alternatives</button></div>
 <div class="lpTotals" id="landTotal"></div>
 <div class="lpRow"><button id="landAim">Fit map</button><button id="landLater">After both</button><button id="landDusk">18:00</button></div>
 <div class="lpFoot"><button id="landNotes">Method &amp; sources ↗</button><button id="landSave">Save CSV ↓</button></div>
 </div>`);
 pane.setAttribute('aria-label','Anonymous landing estimates');
 const legend=add('div','landKey','<span><i></i>North</span><span><i></i>South</span><span><i></i>In motion</span><b>Estimates only · no recovery locations</b>');
 let prior=null,start=null,lastTap=null,data=null;
 const flags={people:false,peopleOnly:false,personIndex:0,streetPeople:false,windowPeople:false,showPeopleCount:false,reports:false,vehicles:false,strip:0,sootIndex:0,framing:false,slice:false,line:false,isolate:false,section:false,cutaway:false,exposeHeat:false,deckCut:0,ground:true,towers:true,city:true};
 const refresh=()=>player.request();
 const press=(id,value)=>$(id).setAttribute('aria-pressed',String(!!value));
 const minimize=on=>{
  $('landBody').hidden=on;$('landMin').setAttribute('aria-expanded',String(!on));$('landMin').lastElementChild.textContent=on?'+':'−'
 };
 function close(reset=true){
  if(!c.enabled)return;
  c.enabled=c.follow=false;start=lastTap=null;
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
  const [x,y]=S.centre[c.w]||[32,-52],aspect=view.dims[0]/max(1,view.dims[1]);
  let size=c.w?148:265;
  if(aspect<1)size*=max(1,(c.w?1.1:.93)/aspect);
  const shift=fit&&aspect>1.2&&!$('landBody').hidden?min(158,world.clientWidth*.11)*size/view.dims[1]:0;
  player.camera('custom',[x+shift,y,6,180,82,size,34])
 }
 function center(r){
  c.follow=false;
  if(!r)return map();
  let [x,y,z]=r.fit?r.fit.location(max(s.t,r.begin)):r.origin;
  player.camera('custom',[x,y,max(2,z),viewSide(r),r.fit&&s.t>=r.end?(r.row?86:72):12,r.fit?(r.row?74:51):97,38])
 }
 function pick(r){
  const moved=c.active!==r;
  c.active=r;if(!r||!r.fit)c.alone=c.variants=false;
  if(moved)c.follow=false;
  const ok=!!r?.fit;
  $('landID').value=r?.id||'';
  $('landID').placeholder=c.mode==='model'?'ID, e.g. 1-7931':'ID, e.g. N001';
  $('landSteps').hidden=!r;$('landOpts').hidden=!ok;
  $('landPlay').disabled=$('landEnd').disabled=!ok;
  $('landPrev').disabled=$('landNext').disabled=!c.rows.length;
  $('landInfo').innerHTML=!r?'<p>Select a point or step through IDs. Click again to cycle through nearby points.</p>':
   '<b>'+esc(r.id)+'</b> · '+which(r)+'<p>'+hm(r.begin)+(ok?' → ≈'+hm(round(r.end))+' EDT':' · area only')+'</p>'+
   (ok?'<strong>'+esc(r.zone)+'</strong><p>≈ '+bearing(r)+' from '+L.towers[r.w]+' centre</p>':'<p>The report gives no precise starting point. There is no estimated landing.</p>');
  press('landSolo',c.alone);press('landLine',c.lines);press('landAlt',c.variants);
  press('landModel',c.mode==='model');press('landFalls',c.mode==='falls');
  refresh()
 }
 function updateFilters(r=null){
  const pool=data.rows.filter(a=>!c.w||a.w===c.w);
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
  player.jump(r.end+.26);center(r);
  if(world.clientWidth<650)minimize(true)
 }
 function select(r,stay=false){
  if(!r)return;
  if(!c.rows.includes(r)){c.floor=0;c.w=r.w;updateFilters(r)}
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
  c.enabled=true;world.classList.add('landActive');canvas.hidden=pane.hidden=legend.hidden=false;
  if(!v){s.reverse=false;player.setLoop(null,null,false)}
  c.mode=id==='falls'||/^[NS]\d/i.test(id)?'falls':'model';
  data=L.get(c.mode);
  const r=data.byID.get(id.toUpperCase());
  c.w=['1','2'].includes(id)?+id:v?.has('lt')&&[0,1,2].includes(+v.get('lt'))?+v.get('lt'):r?.w||0;
  c.floor=+(v?.get('lf')||0);updateFilters(r);
  if(r&&!c.active){c.w=r.w;c.floor=0;updateFilters(r)}
  c.lines=v?.get('path')!=='0';c.alone=!!r&&v?.get('single')==='1';c.variants=c.lines&&!!r&&v?.get('variants')==='1';pick(r||null);
  minimize(world.clientHeight<411||world.clientWidth<650);
  if(!v?.has('t'))player.jump(r?(r.fit?r.end+.26:r.begin):c.w===2?C2+26:C1+26);
  if(!v?.has('rate'))player.changeSpeed(.5);
  if(v?.get('view')==='custom'&&v.has('camera'))player.camera('custom',view.view);
  else if(r)center(r);else map();
  if(!r&&!['all','1','2','falls','model'].includes(id))toast('No match for this anonymous ID.');
  player.rescale();refresh()
 }
 function before(t){
  if(!c.enabled)return;
  if(player.egress?.enabled||s.mode!=='replay'||player.compare?.current){close(false);return}
  const r=c.active;
  if(!c.follow||!r?.fit)return;
  if(t>r.end+.24||t<r.begin-.5){
   c.follow=false;
   if(s.playing&&t<r.end+2)player.jump(r.end+.24);
   center(r);return
  }
  const p=r.fit.location(t);
  const f=Math.min(1,Math.max(0,(r.end-t)/1.8));
  view.set([...p,r.row?viewSide(r):162,r.row?86-71*f:66-53*f,50+18*f,40])
 }
 function after(t){
  if(!c.enabled)return;
  const stats=layer.draw(c,t);if(!stats)return;
  let n=c.count;
  const first=c.mode==='falls'?count(n)+' paths · '+count(c.rows.length-n)+' area only':count(n)+' simulated paths';
  const label=first+'<br>'+count(stats.settled)+' reached · '+count(stats.n-stats.settled)+' moving'+(stats.n?'':' · before start');
  if(label!==c.summary){$('landTotal').innerHTML=label;c.summary=label}
 }
 function step(dir){
  const i=c.rows.indexOf(c.active),n=c.rows.length;
  if(n)select(c.rows[i<0?dir>0?0:n-1:(i+n+dir)%n])
 }
 function notes(){
  dialog('How to read landing estimates','<p><b>These markers are hypothetical positions.</b> They do not locate a real person or establish identity, injury, death, cause or intent. They are drawn through smoke and solid surfaces so that you can examine the plan.</p>'+
   '<h3>Collapse routes</h3><p>One marker per anonymous simulated route still in a tower when its collapse starts. Each begins at the final simulated position. The upper group follows the tower’s illustrated tilt for a short interval. For lower floors, the descending wall in the animation sets a release time.</p>'+
   '<p>Each path then uses gravity, air resistance and an assumed horizontal drift. The model tests simple site and roof surfaces. It cannot resolve interactions with rubble. Alternative paths change the drift direction, strength and drag. They illustrate sensitivity and are not confidence limits.</p>'+
   '<h3>Reported falls</h3><p>57 of 103 observations have starting areas suitable for an illustrative path. The other 46 have no landing pin. The records and the population model may overlap and must never be added together. The model assigns no route to a named person.</p>'+
   '<p>Each ID stays in place horizontally after contact, until the replay ends. Bearings use plan north. Distances are rounded and additional displacement is unknown.</p><div class="dayLinks">'+link('docs/people.html','Observation sources')+link('docs/evacuation.html','Population assumptions')+link('data/anonymous-observations.csv','Observation index')+'</div>')
 }
 function save(){
  const lines=[['basis','id','tower','start_floor','start_EDT','estimated_end_EDT','approx_plan_east_from_tower_m','approx_plan_north_from_tower_m','contact_zone','limits']];
  for(let r of c.rows){
   const [x,y]=r.fit?L.offsets(L.surface(r),r.w).map(round):['',''];
   lines.push([r.row?'observation':'anonymous scenario',r.id,L.towers[r.w],r.floor||'',hm(r.begin),r.fit?hm(round(r.end)):'',x,y,r.zone,'Hypothetical only. No identity or outcome. No recovery location. Do not add datasets.'])
  }
  const blob=new Blob([lines.map(a=>a.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='anonymous-estimates-'+c.mode+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
 }
 function store(v){
  if(!c.enabled)return;
  v.set('landing',c.active?.id||(c.mode==='falls'?'falls':'all'));
  v.set('lt',c.w);if(c.floor)v.set('lf',c.floor);
  if(c.alone)v.set('single','1');if(!c.lines)v.set('path','0');if(c.variants)v.set('variants','1')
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
  const choices=layer.hits(x,y,e.pointerType==='touch'?16:9);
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
 $('landW').onchange=e=>{c.w=+e.target.value;updateFilters();map()};
 $('landF').onchange=e=>{c.floor=+e.target.value;updateFilters();map()};
 $('landModel').onclick=()=>open('all');$('landFalls').onclick=()=>open('falls');
 $('landStart').onclick=()=>{
  const r=c.active;if(!r)return;
  if(r.row)player.people.choose(r.row,'start');
  else player.egress.follow(r.agent,r.begin-.25)
 };
 $('landPlay').onclick=()=>{
  const r=c.active;if(!r?.fit)return;
  player.jump(r.begin-.15);s.reverse=false;c.follow=true;
  if(world.clientWidth<650)minimize(true);
  player.changeSpeed(.5);player.play()
 };
 $('landEnd').onclick=()=>toEnd(c.active);
 $('landNext').onclick=()=>step(1);$('landPrev').onclick=()=>step(-1);
 $('landLine').onclick=()=>{c.lines=!c.lines;if(!c.lines)c.variants=false;pick(c.active)};
 $('landSolo').onclick=()=>{c.alone=!c.alone;pick(c.active)};
 $('landAlt').onclick=()=>{c.variants=!c.variants;c.lines=true;pick(c.active)};
 $('landMin').onclick=()=>minimize(!$('landBody').hidden);
 $('landAim').onclick=()=>map();$('landLater').onclick=()=>{player.jump(C1+26);map()};
 $('landDusk').onclick=()=>{player.jump(END);map()};
 $('landNotes').onclick=notes;$('landSave').onclick=save;
 $('landBack').onclick=()=>{close();player.egress.population()};$('landClose').onclick=()=>close();
 return {open,close,before,after,store,layer,state:c,aim:map,restore:v=>open(v.get('landing')||'all',v),get enabled(){return c.enabled}}
}
L.init=init
})(SiteStudy);
