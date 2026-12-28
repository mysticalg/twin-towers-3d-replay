/* Dated reference layers for the site model. A USGS observation is
   never used as the heat or fire source for an earlier replay frame. */
((U)=>{
'use strict';
const {C1,C2,E7,END,S,groundStudy:G,clamp}=U;
const {$}=U.ui;
const {min,max,abs,round,hypot,cos,sin,PI}=Math;
const records=window.AVIRIS;
const keys=['north','south','hotel','four','five','six','seven','bank','west90','garden','wfc'];
const db={
 north:[1,'North Tower',[0,0],[-4,14,21,-42,36,94,50],
  'A broken line of perimeter panels stood along the north edge. The branching columns are shown against the opening in WTC 6.',
  'MCEER · Fig. 3.5'],
 south:[2,'South Tower',[66.77,-103.88],[76,-116,16,-145,33,98,56],
  'Sections of the exterior frame stand above the south and east edges of the debris. The positions of loose panels are estimates.',
  'MCEER · Fig. 3.5'],
 hotel:[3,'Marriott hotel',[1,-87],[5,-89,24,-109,27,132,54],
  'The first collapse crushed about sixteen stories in the middle of the hotel. Two north bays still reached the upper roof. The second collapse left part of the southwest end.',
  'FEMA 403 · Fig. 3-7'],
 four:[4,'South Plaza Building',[153,-76],[152,-85,13,131,50,114,43],
  'A narrow strip remained at the north end, about 50 ft (15 m) deep. Most of the structure to its south was lost. Timing here follows the likely contribution of WTC 2.',
  'FEMA 403 · Fig. 4-5'],
 five:[5,'North Plaza Building',[136,62],[133,56,28,159,56,108,44],
  'Several local openings ran down from the roof. Fires also damaged lower stories beneath portions of the roof that stayed in place. The cutouts show the roof damage.',
  'FEMA 403 · Fig. 4-7'],
 six:[6,'U.S. Customs House',[-15,71],[-9,72,18,147,58,109,47],
  'The North Tower collapse tore through the centre of the Customs House. From the B3 garage, daylight was visible through the damaged decks above.',
  'FEMA 403 · Figs. 4-8 to 4-10 · CBS, 31 Oct'],
 seven:[7,'7 World Trade Center',[30.7,166],[25,161,11,150,52,106,47],
  'The debris spread mainly west and south. The broad gridded sections follow shapes in the later aerial. Heights and loose pieces are illustrative.',
  'FEMA 403 · Ch. 5'],
 bank:[130,'130 Liberty Street',[100,-210],[95,-183,65,5,7,105,48],
  'South Tower debris cut into the north face between floors 8 and 23. A large section lodged near the base of the opening. Another was reported at floor 29.',
  'FEMA 403 · Fig. 6-5'],
 west90:[190,'90 West Street',[21,-223],[21,-223,7,-17,9,24,56],
  'A South Tower wall section lay at the base of 90 West Street. Its angle and position along this wall are estimates.',
  'MCEER · Fig. 3.23'],
 garden:[191,'Winter Garden',[-199,7],[-198,8,21,174,74,77,51],
  'North Tower steel landed near the bridge approach and the setback roof. A second, smaller opening on the south slope is visible in the aerial. Select Trace debris to test an exterior panel there.',
  'FEMA 403 · §7.2.1 · NOAA 23 Sep'],
 wfc:[192,'3 WFC',[-172.3,38.2],[-172,38,74,131,8,55,48],
  'The southeast corner lost its column between floors 17 and 26. A section of WTC 1 steel hung from floor 20. A separate fragment penetrated floor 17.',
  'FEMA 403 · §7.2.2 · MCEER 3.20']
};
const markName=k=>k==='bank'?'130 Liberty':db[k][0]>=190?db[k][1]:'WTC '+db[k][0];
const heatName={A:'Near the east side of WTC 7',B:'South of WTC 7',C:'Southwest of WTC 1',D:'Southeast of WTC 1',E:'West of the hotel',F:'Within the WTC 2 footprint',G:'Northeast corner of WTC 2',H:'Near the middle of WTC 4'};
const focusTime={north:C1+209,south:C2+134,hotel:C2+178,four:C2+134,five:C1+219,six:C1+219,seven:E7+108,bank:C2+134,west90:C2+134,garden:C1+209,wfc:C1+209};
const times=[['Before',C2-70],['After South',C2+178],['After North',C1+209],['After 7',END]];
const stageAt=t=>t<E7+13?t<C1+12?t<C2+12?0:1:2:3;
const panelHtml=
 '<header><button id="gzBack" type="button" aria-expanded="true" aria-controls="gzBody"><span>Ground Zero</span><b id="gzPill"></b><i></i></button>'+
 '<button id="gzExit" type="button" aria-label="Close Ground Zero" title="Close Ground Zero">×</button></header>'+
 '<div id="gzBody"><div class="gzRow gzMode" role="group" aria-label="Study layer">'+
 '<button data-gz-kind="site">Buildings</button><button data-gz-kind="heat">Heat</button><button data-gz-kind="aerial">Aerial</button></div>'+
 '<div id="gzCard"></div><footer><button id="gzHome" title="Show the whole site">Full site</button><button id="gzMarks" aria-pressed="true">Marks</button><a id="gzNotes" href="docs/ground-zero.html" target="_blank" rel="noopener">Sources ↗</a></footer></div>';
const overrides={illustrated:true,debris:true,ground:true,towers:true,seven:true,city:true,isolate:false,cutaway:false,section:false,deckCut:0,exposeHeat:false,wallWindow:0,wallView:0,sootIndex:0,framing:false,slice:false,line:false,strip:0,peopleOnly:false};
function optics(c,active){
 if(!c?.enabled)return active;
 const hide=c.kind!=='site'||!c.air;
 return {...active,...overrides,people:false,windowPeople:false,fallFigures:c.kind==='site'&&c.figures,streetPeople:false,vehicles:false,
   reports:false,tracks:false,...(hide?{smoke:false,puffs:false,trails:false,clouds:false,fires:false,siteSmoke:false,sevenFires:false,sevenDust:false}:null)}
}
const shape=(poly,z)=>Array.from({length:poly.length/2+1},(_,i)=>[poly[2*i%poly.length],poly[(2*i+1)%poly.length],z]);
function footprint(id){
 if(id===7)return G.seven;
 if(id===190)return [7,-225,50,-225,50,-252,7,-252];
 if(id===191)return U.winterGarden.footprint;
 if(id===192)return U.winterGarden.tower;
 if(id===1||id===2){
  let [x,y]=S.centre[id],h=U.H;
  return [x-h,y-h,x+h,y-h,x+h,y+h,x-h,y+h]
 }
 return S.low.find(q=>q[0]===id)[2][0]
}
const mapAt=(x,y)=>[5120-(597-2.65*y)/.375,2520+(519+2.65*x)/.375];
const original='docs/studies/NOAA-2001-09-23.jpg';
function paintAerial(c,g){
 const {pen:p,project,w,h}=g,im=c.image;
 if(!(c.kind==='aerial'||c.kind==='heat'&&c.photo)||!c.loaded||c.waiting||!im)return;
 const [mx,my]=mapAt(0,0),[x,y]=project([0,0,0]),[xx,xy]=project([1,0,0]),[yx,yy]=project([0,1,0]);
 const k=.375/2.65;
 p.save();p.globalAlpha=c.kind==='heat'?.92:c.blend/100;
 p.transform((yx-x)*k,(yy-y)*k,(xx-x)*k,(xy-y)*k,x,y);
 p.drawImage(im,-mx,-my);
 p.restore()
}
function markLayer(c,g){
 const {project,path,pen:p,w,h}=g,t=c.time;
 const map=c.kind==='aerial';
 const hide=()=>{for(let b of c.marks.values())b.hidden=true};
 if(c.waiting||map&&c.loading){hide();return}
 paintAerial(c,g);
 if(!c.lines||c.kind==='site'&&c.key==='six'&&c.sixView){hide();return}
 const pin=(name,loc,focus)=>{
  const b=c.marks.get(name);let [x,y,z]=project(loc);
  if(z< -1||z>1||x<8||x>w-8||y<10||y>h-10){b.hidden=true;return}
  b.hidden=false;b.style.left=x.toFixed(1)+'px';b.style.top=y.toFixed(1)+'px';
  b.classList.toggle('current',focus);
  b.dataset.px=x;b.dataset.py=y
 };
 hide();
 for(let k of keys){
  const [id,,[x,y]]=db[k],heat=c.kind==='heat',active=!heat&&c.key===k;
  const roof=id===192?80:id===191?39:id===190?8:id===130?170.69:id===7&&t<E7+10?186:id<=2&&t<(id===1?C1:C2)+11?id===1?417:415:G.surface(x,y,t);
  path(shape(footprint(id),0),active?'#ffe0a2':heat?'#c3e3e19e':'#c8faf1b8',active?2.15:1.1,active?[]:[5,3],active?'#ffca7319':'');
  if(!heat)pin(k,[x,y,map?0:roof+1],active)
 }
 if(c.kind!=='heat')return;
 // The 1.7 m map cells follow UTM grid north. Small offsets below
 // are the projected plan axes of one pixel at the centre of the site.
 for(let [x,y,col] of records.cells){
  let [u,v,z]=project([x,y,0]);if(z< -1||z>1)continue;
  const e=project([x+1.5,y+.81,0]),s=max(1.5,hypot(e[0]-u,e[1]-v));
  p.save();p.translate(u,v);p.rotate(Math.atan2(e[1]-v,e[0]-u));p.fillStyle='#'+col;
  p.fillRect(-s/2,-s/2,s+.32,s+.32);p.restore()
 }
 for(let r of records.sites){
  let [x,y]=r.p,on=c.spot===r.id;
  let circum=Array.from({length:41},(_,j)=>[x+6*cos(PI*.05*j),y+6*sin(PI*.05*j),0]);
  path(circum,'#101f25c2',2.6);path(circum,on?'#fff7a9':'#ffdb99',1.24,[3.4,2.9],on?'#fd941121':'');
  pin(r.id,[x,y,0],on)
 }
}
G.optics=optics;
G.draw=markLayer;
function init(p){
 const {view,app,state:s}=p,world=$('world'),marks=new Map();
 const c={enabled:false,siteView:true,kind:'site',key:'',sixView:'',spot:'G',time:END,air:false,figures:false,lines:true,blend:86,marks,waiting:false};
 app.ctx.siteView=c;
 function add(type,id){
  const e=document.createElement(type);e.id=id;e.hidden=true;world.append(e);return e
 }
 const sheet=add('canvas','gzSheet'),plot=U.landingStudy.layer(p,sheet);
 const pins=add('div','gzPins'),pane=add('aside','gzPanel'),stamp=add('div','gzStamp');
 const access=add('button','gzAccess');
 $('dayNote').after(access);access.type='button';access.textContent='Ground Zero';access.title='Inspect building damage, heat survey and dated aerial photo';
 access.onclick=()=>open();
 pane.setAttribute('aria-label','Ground Zero study');pane.innerHTML=panelHtml;
 const card=$('gzCard'),main=$('gzBody');
 let was='',prior=null;
 const request=()=>p.request();
 for(let key of keys.concat(records.sites.map(r=>r.id))){
  const b=document.createElement('button'),site=Object.hasOwn(db,key);
  b.type='button';b.className=site?'gzBuilding':'gzPoint';
  b.textContent=site?markName(key):key;
  b.title=site?db[key][1]:'USGS '+key+' · '+heatName[key];b.setAttribute('aria-label',b.title);
  b.onclick=()=>site?pickBuilding(key):pickSpot(key);
  marks.set(key,b);pins.append(b)
 }
 function fold(value){
  main.hidden=value;
  pane.classList.toggle('minimised',value);
  $('gzBack').setAttribute('aria-expanded',String(!value));
  request()
 }
 function resetBody(){was='';request()}
 function loadImage(){
  if(c.image)return;
  c.loading=true;
  const im=c.image=new Image();
  im.decoding='async';
  im.onload=()=>{c.loading=false;c.loaded=true;resetBody()};
  im.onerror=()=>{c.loading=false;c.failed=true;resetBody()};
  im.src=original
 }
 const compact=()=>world.clientWidth<771||world.clientHeight<432;
 const sixLabels={roof:'Roof opening',edge:'Broken floors',garage:'B3 garage',up:'Look up',joint:'Column joint'};
 const belowSix=()=>c.kind==='site'&&c.key==='six'&&['garage','joint','up'].includes(c.sixView);
 function sixAim(name,go=false){
  if(!Object.hasOwn(sixLabels,name)||!U.customs)return;
  c.sixView=name;
  if(go&&s.t<C1+U.customs.finish)p.jump(focusTime.six);
  const aspect=max(1,world.clientWidth)/max(1,world.clientHeight);
  const v=U.customs.camera(belowSix()&&s.t<C1+U.customs.start?'roof':name,aspect);
  if((name==='roof'||name==='edge')&&!compact()&&!main.hidden){
   const a=v[3]*PI/180,d=.5*min(314,world.clientWidth*.335)*v[5]/max(1,world.clientHeight);
   v[0]+=d*cos(a);v[1]-=d*sin(a)
  }
  p.camera('custom',v);resetBody()
 }
 function aim(full=true){
  if(c.sixView){c.sixView='';was=''}

  const w=max(1,world.clientWidth),h=max(1,world.clientHeight),pad=compact()||main.hidden?0:min(314,w*.335);
  let lens;
  if(!full&&c.kind==='site'&&db[c.key]){
   lens=db[c.key][3].slice();
   const d=.5*pad*lens[5]/h,a=lens[3]*PI/180;
   lens[0]+=d*cos(a);lens[1]-=d*sin(a)
  }else{
   const site=c.kind==='site',span=max(site?496:481,329*h/max(260,w-pad-44))/max(1,1.02*h/w);
   const u=span*max(1,1.02*h/w)/h;
   lens=[53-.5*pad*u,site?-2:4,site?16:0,180,site?76:89.99,span,site?26:11]
  }
  p.camera('custom',lens);request()
 }
 function showPoint(spot){
  if(c.waiting){p.jump(END);c.waiting=false}
  const [x,y]=records.sites.find(d=>d.id===spot).p;
  if(compact())fold(true);
  const shift=(compact()||main.hidden?0:154)*149/max(1,world.clientHeight);
  p.camera('custom',[x-shift,y,0,180,89.99,149,11]);request()
 }
 function pickSpot(id){
  c.spot=id;fold(false);resetBody()
 }
 function pickBuilding(k){
  const exit=belowSix();c.key=k;c.sixView='';fold(false);
  if(k==='six'&&c.kind==='site')sixAim('roof',true);
  else if(exit)aim(false);
  resetBody()
 }
 function select(mode,keep=false){
  if(mode!=='site'&&mode!=='heat'&&mode!=='aerial')mode='site';
  if(mode!=='site')c.sixView='';
  c.kind=mode;
  if(mode==='aerial'||mode==='heat'&&c.photo)loadImage();
  if(!keep&&mode!=='site'&&s.t<E7+17.5)p.jump(END);
  if(!keep){aim();if(compact()&&mode==='aerial')fold(true)}
  c.lines=true;resetBody()
 }
 function open(mode='site',v=null){
  if($('modal').open)$('modal').close();
  if(p.walk?.active)p.walk.exit(false);
  p.egress?.close(true);p.landings?.close(false);
  if(s.mode!=='replay')p.closeWorkspace();
  p.pause();p.people?.cancel();p.compare?.close();p.desk?.clear();
  p.street?.clear();p.traffic?.close(false);p.setLoop(null,null,false);
  if(!c.enabled)prior={camera:s.camera,lens:view.view};
  c.enabled=true;c.figures=v?.get('fig')==='1';c.air=v?.get('haze')==='1';c.waiting=false;
  c.key=Object.hasOwn(db,v?.get('building'))?v.get('building'):'';c.photo=v?.get('photo')==='1';
  c.sixView=c.key==='six'&&mode==='site'&&Object.hasOwn(sixLabels,v?.get('six'))?v.get('six'):'';
  c.spot=records.sites.find(x=>x.id===v?.get('spot'))?.id||'G';
  c.blend=v?.has('blend')&&Number.isFinite(+v.get('blend'))?clamp(+v.get('blend'),0,100):86;
  sheet.hidden=pins.hidden=pane.hidden=stamp.hidden=false;access.hidden=true;
  world.classList.add('gzStudy');
  fold(v?.get('dock')==='0'||!v?.has('dock')&&compact());
  if(!v?.has('t')&&(v||mode!=='site'||s.t<C2))p.jump(c.key&&mode==='site'?focusTime[c.key]:END);
  select(mode,true);c.lines=v?.get('labels')!=='0';
  if(v?.get('view')==='custom'&&v.has('camera'))p.camera('custom',view.view);
  else if(c.sixView)sixAim(c.sixView);
  else aim(!(c.kind==='site'&&c.key));
  p.rescale();request()
 }
 function close(restore=true){
  if(!c.enabled)return;
  c.enabled=false;
  world.classList.remove('gzStudy');
  sheet.hidden=pins.hidden=pane.hidden=stamp.hidden=true;
  if(c.image){c.image.onload=c.image.onerror=null;c.image=null;c.loaded=c.loading=c.failed=false}
  plot.clear();
  if(restore&&prior){
   if(prior.camera==='director'||prior.camera==='plane'||U.choices[prior.camera])p.camera(prior.camera);
   else p.camera('custom',prior.lens)
  }
  p.rescale();request()
 }
 function store(v){
  if(!c.enabled)return;
  v.set('ground',c.kind);
  if(c.key)v.set('building',c.key);
  if(c.sixView)v.set('six',c.sixView);
  if(c.kind==='heat'){v.set('spot',c.spot);if(c.photo)v.set('photo','1')}
  if(c.kind==='aerial')v.set('blend',c.blend);
  if(c.air)v.set('haze','1');
  if(c.figures)v.set('fig','1');
  if(!c.lines)v.set('labels','0');
  v.set('dock',main.hidden?'0':'1')
 }
 function sixPanel(){
  const name=c.sixView,post=c.time>=C1+U.customs.start;
  const caption=name==='joint'
    ?'At 2:57, Ken Holden indicates a sheared exterior column. This example shows the offset. Its bay, level and displacement are unknown.'
    :name==='garage'||name==='up'
     ?'From B3, the crew saw daylight and damaged cars. The slab edges, vehicles and depth below B3 are estimates.'
     :'The large roof opening reached the garage levels. Ken Holden called it an “atrium” during the site visit.';
  const link=name==='joint'?177:name==='garage'||name==='up'?199:84;
  return '<div class="gzSix" role="group" aria-label="Customs House views">'+
    Object.entries(sixLabels).map(([id,label])=>'<button data-gz-six="'+id+'" aria-pressed="'+(name===id)+'">'+label+'</button>').join('')+
    '<a href="https://www.youtube.com/watch?v=N1HDQhYsiX8&amp;t='+link+'s" target="_blank" rel="noopener">CBS '+Math.floor(link/60)+':'+String(link%60).padStart(2,'0')+' ↗</a></div>'+
    '<p class="gzSmall">'+(post?caption:'The building is still standing. Select a view to see the damage after the North Tower collapse.')+'</p>'
 }
 function detail(){
  const j=stageAt(c.time),next=[c.kind,c.key,c.sixView,c.time>=C1+8.8,c.spot,c.air,c.figures,j,c.waiting,c.photo,c.loaded,c.failed,c.lines].join('/');
  if(next===was)return;
  was=next;
  const site=c.kind==='site',heat=c.kind==='heat',row=db[c.key],date=site?'11 Sep':heat?'16 Sep':'23 Sep';
  for(let b of pane.querySelectorAll('[data-gz-kind]'))b.setAttribute('aria-pressed',String(b.dataset.gzKind===c.kind));
  $('gzMarks').setAttribute('aria-pressed',String(c.lines));
  $('gzNotes').href='docs/ground-zero.html#'+(site?c.key||'site':c.kind);
  $('gzPill').textContent=date;
  stamp.textContent=site?'11 Sep 2001 · estimated geometry':heat?'16 Sep 2001 · USGS thermal survey':'23 Sep 2001 · NOAA aerial';
  if(site&&c.sixView&&c.time>=C1+8.8)stamp.textContent='WTC 6 · '+sixLabels[c.sixView]+(c.sixView==='joint'?' · unlocated example':' · estimated');
  if(heat&&c.photo&&c.loaded)stamp.textContent='USGS heat · 16 Sep / NOAA photo · 23 Sep';
  stamp.classList.toggle('archive',!site);
  let body='';
  if(site){
   body='<div class="gzStages" role="group" aria-label="Replay time">'+times.map(([a],i)=>'<button type="button" data-gz-step="'+i+'" aria-pressed="'+(i===j)+'">'+a+'</button>').join('')+'</div>'+
    '<select id="gzBuilding" aria-label="Inspect a building"><option value="">Explore buildings</option>'+
    keys.map(k=>'<option value="'+k+'" '+(c.key===k?'selected':'')+'>'+markName(k)+(db[k][0]>=130||k==='seven'?'':' · '+db[k][1])+'</option>').join('')+'</select>'+
    (c.key==='six'&&U.customs?sixPanel():'')+
    (p.steel&&U.steelRoutes.zone(c.key).length?'<div class="gzRow"><button data-gz-steel="'+U.steelRoutes.zone(c.key)[0].id+'">Trace debris</button></div>':'')+
    (row?'<p>'+row[4]+'</p><div class="gzCitation">'+row[5]+' · approximate</div>'+
      (row[0]===1||row[0]===2?'<a href="core.html?w='+row[0]+'&amp;mode=base&amp;dt='+(row[0]===1?'40&amp;site=1':'34&amp;below=1&amp;column=1001&amp;solo=1')+'">Study '+(row[0]===1?'the low posts':'column 1001B')+' ↗</a>':''):'<p>Choose a building to see what remained. Compare the roofs before and after each collapse or drag the timeline.</p>')+
    '<div class="gzRow">'+(row&&c.key!=='six'?'<button data-gz-near="yes">Go closer</button>':'')+'<button data-gz-air aria-pressed="'+c.air+'">'+(c.air?'Hide smoke':'Show smoke')+'</button><button data-gz-fig aria-pressed="'+c.figures+'">Figures</button></div>'+
    (c.figures?'<p class="gzSmall">Anonymous simulation. Locations and shading are illustrative. Zoom in to see individual figures.</p>':'')
  }else if(c.waiting){
   stamp.textContent='Survey hidden · earlier replay time';
   body='<p>This survey was recorded after September 11. Return to the final site view to display it.</p><button data-gz-end>Show survey</button>'
  }else if(heat){
   const r=records.sites.find(b=>b.id===c.spot),k=r.id;
   body='<div class="gzCitation">USGS · 16 September 2001</div>'+
   '<div class="gzLetters" role="group" aria-label="Table 1 location">'+records.sites.map(a=>'<button data-gz-spot="'+a.id+'" aria-pressed="'+(k===a.id)+'">'+a.id+'</button>').join('')+'</div>'+
   '<h4>'+k+' · '+heatName[k]+'</h4>'+
   '<div class="gzValues"><strong>'+r.K+' K</strong><span>≈ '+round(r.K-273.15)+' °C<br>≈ '+round((r.K-273.15)*1.8+32)+' °F</span></div>'+
   '<p>Estimated hot area '+r.area+' m² ('+r.fov+'% of a sample). Dashed circles show the reported ±6 m position uncertainty.</p>'+
   '<div class="gzCitation">'+r.lat.toFixed(6)+'° N · '+abs(r.lon).toFixed(6)+'° W</div>'+
   '<div class="gzRow"><button data-gz-target>Zoom to '+k+'</button><button data-gz-photo aria-pressed="'+c.photo+'">'+(c.photo&&c.failed?'Unavailable':c.photo&&!c.loaded?'Loading…':'23 Sep photo')+'</button><a href="data/thermal-samples.csv" download>CSV ↓</a></div>'+
   '<p class="gzSmall"><span class="gzScale">Lower <i></i> Higher</span>A–H are eight selected examples. Coloured cells show the mapped signal. The survey cannot establish what was hot on September 11.</p>'
  }else{
   body='<div class="gzCitation">NOAA · 23 September 2001</div>'+
   (c.failed?'<p>The aerial could not be loaded. <a href="https://commons.wikimedia.org/wiki/File:Aerial_photo_of_WTC_groundzero.jpg" target="_blank" rel="noopener">Open the source photo ↗</a></p>':
    c.loaded?'<label for="gzBlend">Photo opacity <output id="gzPct">'+c.blend+'%</output></label><input type="range" id="gzBlend" min="0" max="100" value="'+c.blend+'">'+
     '<div class="gzRow"><button data-gz-fade="0">Model</button><button data-gz-fade="50">Blend</button><button data-gz-fade="100">Photo</button></div>':'<p>Loading NOAA aerial…</p>')+
   '<p>Drag to pan. Zoom to inspect the roof openings and remaining walls. This photograph was taken twelve days later. Cleanup and camera perspective affect the alignment.</p>'+
   (row?'<button data-gz-backsite>'+markName(c.key)+' in 3D</button>':'')
  }
  card.innerHTML=body;
  pane.scrollTop=0;

 }
 function blend(v){
  c.blend=+v;
  if($('gzPct')){$('gzPct').textContent=v+'%';$('gzBlend').value=v}
  request()
 }
 pane.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(b.id==='gzBack')fold(!main.hidden);
  else if(b.id==='gzExit')close();
  else if(b.id==='gzHome')aim();
  else if(b.id==='gzMarks'){c.lines=!c.lines;resetBody()}
  else if(d.gzKind)select(d.gzKind);
  else if(d.gzSteel){close(false);p.steel.open(d.gzSteel)}
  else if(d.gzStep!==undefined){p.jump(times[+d.gzStep][1]);request()}
  else if(d.gzSpot)pickSpot(d.gzSpot);
  else if(d.gzTarget!==undefined)showPoint(c.spot);
  else if(d.gzPhoto!==undefined){c.photo=!c.photo;if(c.photo)loadImage();resetBody()}
  else if(d.gzEnd!==undefined){p.jump(END);aim()}
  else if(d.gzSix){sixAim(d.gzSix,true);if(compact())fold(true)}
  else if(d.gzNear){aim(false);if(compact())fold(true)}
  else if(d.gzAir!==undefined){c.air=!c.air;resetBody()}
  else if(d.gzFig!==undefined){c.figures=!c.figures;resetBody()}
  else if(d.gzFade!==undefined)blend(d.gzFade);
  else if(d.gzBacksite!==undefined){select('site',true);aim(false)}
 });
 pane.addEventListener('change',e=>{if(e.target.id==='gzBuilding')pickBuilding(e.target.value)});
 pane.addEventListener('input',e=>{if(e.target.id==='gzBlend')blend(e.target.value)});
 function before(){
  if(!c.enabled)return;
  if(p.compare?.current||p.walk?.active||p.egress?.enabled||p.landings?.enabled||s.mode!=='replay'||s.camera!=='custom'){close(false);return}
  if(belowSix()&&(c.time<C1+U.customs.start)!==(s.t<C1+U.customs.start))sixAim(c.sixView);
  c.time=s.t;
  c.waiting=c.kind!=='site'&&s.t<E7+17.5;
  if(c.kind!=='site'){
   const v=view.view;
   v[2]=0;v[3]=180;v[4]=89.99;v[5]=clamp(v[5],38,900);v[6]=11;view.set(v)
  }
 }
 function after(t){
  access.hidden=c.enabled||t<C2+50||s.mode!=='replay'||!!(p.compare?.current||p.walk?.active||p.egress?.enabled||p.landings?.enabled||p.street?.active||p.fire||p.traffic?.enabled);
  if(!c.enabled)return;
  detail();plot.draw(c,t)
 }
 return {open,close,store,before,after,aim,get enabled(){return c.enabled},get plan(){return c.enabled&&c.kind!=='site'},state:c}
}
G.init=init
})(SiteStudy);
