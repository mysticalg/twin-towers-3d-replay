/* Visibility is shared with the regular Replay controls and link state.
   Quick access only points to these same rows, it has no duplicate settings. */
((U)=>{
'use strict';
const groups=[
 ["quick","star","Quick access"],
 ["people","crowd","People"],
 ["fire","flame","Fire & smoke"],
 ["structure","truss","Structure"],
 ["collapse","shards","Collapse"],
 ["site","atlas","Site & WTC 7"],
 ["observations","target","Observations"],
 ["display","tune","Display"]
];
const layers=[
 ["people","streetPeople","People outside","Show street arrivals and exits.","sims pedestrians evacuation firefighters responders plaza exits Moving people at street level"],
 ["people","windowPeople","People inside","Show groups on floors and at windows.","sims staircases floors walkthrough trapped crowds People at windows · estimated"],
 ["people","showPeopleCount","Live counter","Keep the running people count on screen.","sims population occupants Show live counter"],
 ["people","vehicles","Street vehicles","Show vehicles near reported locations.","cars trucks parking ambulance police Vehicles · reported areas"],
 ["people","gestures","Gestures","Animate people’s poses in close views.","sims emotes Gestures · illustrated"],
 ["people","streetContext","Street activity","Add illustrative passersby around the site.","extra traffic Additional street activity · scenario"],
 ["people","people","Falls before collapse","Show anonymous estimates on the timeline.","anonymous figures Falls before collapse · anonymous"],
 ["people","keepFigures","Resting positions","Keep estimated endpoints visible after a fall.","landing Keep estimated resting positions"],
 ["people","showCourse","Selected path","Trace the selected fall through the air.","track trajectory Trace selected path"],
 ["people","peopleOnly","Selected record only","Hide other pre-collapse fall records.","isolate Show selected record alone"],
 ["people","fallFigures","Falls during collapse","Show simulated movement as each tower falls.","anonymous figures Falls during collapse · simulated"],
 ["people","throughDust","See through dust","Keep figures visible inside the dust cloud.","visibility See figures through dust"],
 ["people","schematicParts","Separate sections","Separate parts of the simulated figures.","illustration Separate sections during collapse"],
 ["people","charcoal","Charcoal shading","Darken the illustrated figures over time.","colour color Progressive charcoal finish · illustration"],
 ["people","contactMarks","Contact marks","Mark estimated landing points on surfaces.","patches spots Contact patches · simulated"],
 ["fire","fires","Fire","Show flames and the bright stream.","flames molten Flames and bright stream"],
 ["fire","smoke","Smoke","Show smoke from both towers.","plumes"],
 ["fire","smokeFill","Smoke at windows","Fill gaps along the walls with rolling smoke.","facade Rolling smoke at the walls · estimated"],
 ["fire","floorHeat","Floor heat","Map heat from fire charts onto interior floors.","temperature hotspots Interior heat on the floors"],
 ["fire","roomAir","Indoor smoke","Show estimated smoke spreading below ceilings.","interior air Smoke inside floors · estimated"],
 ["fire","illustrateHeat","Indoor flames","Add flames in hot areas of the floor charts.","fire inside Flame illustration from hot areas"],
 ["fire","exposeHeat","Reveal fire floors","Open the exterior and clear the air around charted floors.","see inside cutaway Reveal charted floors · hide air"],
 ["fire","floorBlend","Smooth fire changes","Blend temperatures between fire charts.","interpolate Blend between fire charts"],
 ["fire","altNorth","North Tower · Case B","Use the alternative fire model in place of Case A.","north fire case a North · use Case B instead of A"],
 ["fire","altSouth","South Tower · Case D","Use the alternative fire model in place of Case C.","south fire case c South · use Case D instead of C"],
 ["fire","soot","Soot","Show staining on the tower walls.","scorch residue Soot marks on the façades"],
 ["fire","sootWash","Estimated soot","Extend stains using window observations.","facade Estimate staining from the window charts"],
 ["fire","sootBlend","Soot buildup","Blend staining between sightings.","blend Estimate buildup between sightings"],
 ["fire","thermal","Infrared patch","Show the lower patch in thermal camera views.","ir lower Lower patch in infrared views"],
 ["structure","deckMotion","Floor bending","Deform the floors at true scale as they heat up.","sagging floor movement Deform floors · true scale"],
 ["structure","deckBlend","Smooth bending","Blend between floor displacement charts.","interpolate Blend between displacement charts"],
 ["structure","deckContact","Floor contact","Illustrate decks meeting during collapse.","failure Illustrate contact after onset"],
 ["structure","deckDatum","Level guides","Mark the original height in floor sections.","reference lines Level guides in floor sections"],
 ["structure","coreGaps","Core damage","Show column gaps from the impact model.","columns holes Core gaps from impact model"],
 ["structure","sway","South Tower sway","Show the tower moving after impact.","oscillation"],
 ["structure","swayBoost","Magnify sway 8×","Exaggerate the movement for a closer look.","motion Magnify sway 8× in the model"],
 ["collapse","trails","Dust trails","Trace dust behind falling debris.","forks wakes streaks Dust trails and forks"],
 ["collapse","wakeFocus","Isolate trails","Keep moving wakes and clear the surrounding bank.","dust fork inspection Isolate moving dust trails"],
 ["collapse","thinBank","Thin the dust","Reduce the surrounding cloud to see inside.","inspection visibility Thin surrounding dust · inspection"],
 ["collapse","clouds","Dust clouds","Show the clouds at impact and collapse.","smoke air Impact and collapse clouds"],
 ["collapse","puffs","Puffs and jets","Show local dust releases from the walls.","squibs density Puffs and jet-like releases"],
 ["collapse","debris","Solid debris","Show falling pieces of steel and other debris.","fragments Solid shapes and debris"],
 ["collapse","peel","East wall","Follow the torn panels of the South Tower.","facade loose Torn east wall and loose panels"],
 ["collapse","standing","Exposed uprights","Show estimated remnants of the South Tower.","core spire Exposed uprights · estimated"],
 ["collapse","crossMarks","North Tower scars","Mark damage during the South Tower collapse.","debris Damage marks on the North Tower"],
 ["collapse","ribPoints","Clickable details","Inspect individual features during the South Tower fall.","marks hotspot Clickable details during the fall"],
 ["collapse","measured","Tracked debris","Show pieces traced in the recordings.","observed Falling image tracks"],
 ["collapse","illustrated","Extra fragments","Add illustrative pieces and fine flecks.","particles Illustrative pieces and flecks"],
 ["collapse","colorParts","Colour North panels","Distinguish tracked wall sections by colour.","color Colour tracked North panels"],
 ["collapse","tip","Fork tip test","Try a hypothetical solid at the tip of the fork.","trial Test a solid at the fork tip"],
 ["site","towers","Twin Towers","Show the North and South Tower structures.","buildings Towers"],
 ["site","city","Surrounding buildings","Show the neighbouring blocks and skyline.","manhattan"],
 ["site","ground","Land and water","Show the ground, waterfront and rivers.","terrain"],
 ["site","planes","Approaching planes","Show the final approaches before impact.","plane flight aircraft approach"],
 ["site","helicopters","Helicopters","Show estimated police and news flights. Open Air traffic in Cameras to follow one.","helicopter air traffic aviation police chopper Hoboken aircraft editorial news rotor"],
 ["site","rollingDust","Advancing dust","Show the front spreading through the streets.","plume wave Advancing dust fronts and extended plume"],
 ["site","siteSmoke","Lingering smoke","Keep residual dust and smoke over the site.","afternoon Lingering site dust and smoke"],
 ["site","seven","WTC 7","Show the building and rooftop structures.","building seven WTC 7 and its roof structures"],
 ["site","sevenDamage","WTC 7 damage","Mark the south and west damage zones.","building seven South and west damage zones"],
 ["site","sevenFires","WTC 7 fires","Show fire and smoke around the building.","building seven WTC 7 fire and local smoke"],
 ["site","sevenDust","WTC 7 dust","Show puffs and dust during its collapse.","building seven WTC 7 collapse dust and puffs"],
 ["observations","tracks","Active observations","Mark observations at the current time.","labels Mark active observations"],
 ["observations","windows","North window rows","Show releases along North Tower windows.","puffs"],
 ["observations","reports","Timed reports","Include observations timed from reports.","evidence Timed report observations"],
 ["observations","uncertain","Additional candidates","Include less certain North Tower releases.","puffs Additional North candidates"],
 ["observations","flash","Recorded brightening","Show changes in brightness seen on camera.","flashes light"],
 ["observations","faint","Faint points","Include weaker North Tower observations.","flashes light Fainter North points"]
];
const starter=['streetPeople','windowPeople','fires','smoke','trails'],storeKey='replay-favourites-v1';
const air=['smoke','clouds','puffs','trails'];
const titles=Object.fromEntries(groups.map(([id,,name])=>[id,name]));
const index=new Map(layers.map(row=>[row[1],row]));
const normal=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const topics=[
 ['air','quick','clear restore air fog visibility hide smoke clouds dust trails puffs'],
 ['soot','fire','inspect soot here smoke and soot facade close up'],
 ['puff','collapse','density jets puffs squibs releases find reset intensity'],
 ['fork','collapse','fork records match 19 16 ABC WCBS south west dust studies trace debris 130 liberty steel paths 90 west winter garden WFC 3'],
 ['sections','structure','core sections breakup collapse refit steel dust puffs columns'],
 ['motion','structure','south tower sway measurements graph'],
 ['lights','observations','north brightening plotted views camera source recording glint flashes'],
 ['quality','display','rendering resolution quality high standard draft light detail performance'],
 ['budget','display','gpu frame rate fps budget smooth saver battery playback balanced speed performance']
];
const find=(text,words)=>words.every(k=>normal(text).includes(k));
let group='quick',pins=starter.slice(),savedAir=null;
try{
 const stored=JSON.parse(localStorage.getItem(storeKey)||'null');
 if(Array.isArray(stored))pins=[...new Set(stored)].filter(k=>index.has(k))
}catch(_){}
function pin(k){
 pins=pins.includes(k)?pins.filter(x=>x!==k):[...pins,k];
 try{localStorage.setItem(storeKey,JSON.stringify(pins))}catch(_){}
}
function updateTiming(s){
 const b=U.ui.$('sootHere');if(!b)return;
 const on=s.scene==='replay'&&s.mode==='replay'&&s.t>=U.A1&&s.t<U.C1;
 if(b.disabled===on){
  b.disabled=!on;
  U.ui.$('sootWindow').textContent=on?'':'Inspect the walls between first impact and the North Tower collapse.'
 }
}
function open(player){
 const {$,all,esc,ico,link,option,popup,popupClose,toast}=U.ui;
 const o=player.opt,s=player.state,budget=player.budget;
 const head='<div class="ldTop">'+ico('layers')+'<h2 id="ldTitle">Layers</h2><button id="resetOpt" title="Restore all layer switches to their defaults">'+ico('undo')+'Reset</button><button id="ldClose" aria-label="Close layers">'+ico('x')+'</button></div>';
 const search='<div class="ldSearch">'+ico('search')+'<input id="layerFind" type="search" aria-label="Search layers and tools" placeholder="Search layers and tools" autocomplete="off" spellcheck="false"></div>';
 const nav=groups.map(([id,g,title])=>'<button data-topic="'+id+'" aria-controls="layerRows">'+ico(g)+esc(title)+'</button>').join('');
 const shell='<section id="layerDesk" role="region" aria-labelledby="ldTitle">'+head+search+'<div class="ldBody"><div class="ldNav" role="group" aria-label="Layer categories">'+nav+'</div><section class="ldContent"><h2 id="ldName" aria-live="polite"></h2><div id="layerRows" tabindex="0" aria-labelledby="ldName"></div></section></div></section>';
 function close(){popupClose();$('layerMenu').focus({preventScroll:true})}
 function row([g,k,title,help]){
  let cur=pins.includes(k);
  return '<div class="ldRow"><label><span><strong>'+esc(title)+'</strong><small id="help-'+k+'">'+esc(help)+'</small></span><input type="checkbox" role="switch" aria-label="'+esc(title)+'" aria-describedby="help-'+k+'" data-layer="'+k+'"'+(o[k]?' checked':'')+'></label>'+
   ('<button type="button" data-pin="'+k+'" title="'+(cur?'Remove from':'Pin to')+' Quick access" aria-label="Pin '+esc(title)+' to Quick access" aria-pressed="'+cur+'">'+ico('star')+'</button>')+'</div>'
 }
 const query=()=>normal($('layerFind').value);
 const tool=(title,body)=>'<div class="ldTool">'+(title?'<strong>'+title+'</strong>':'')+body+'</div>';
 const explain=t=>'<small>'+t+'</small>';
 const bar=(id,items)=>'<div class="ldBar">'+items.map(([k,n])=>'<button data-'+id+'="'+k+'">'+n+'</button>').join('')+'</div>';
 const duo=(a,b,c,d)=>'<div class="ldBar"><button id="'+a+'">'+b+'</button><button id="'+c+'">'+d+'</button></div>';
 function widgets(id){
  switch(id){
   case 'air':return '<button id="cutFog" title="Toggle smoke, clouds, puffs and dust trails together"></button>';
   case 'quality':return tool('Rendering',bar('quality',[['draft','Light'],['regular','Standard'],['high','High']])+explain('Choose the level of detail. Light draws less on slower devices.'));
   case 'budget':return tool('Playback GPU use',bar('budget',Object.entries(budget.settings).map(([k,b])=>[k,b.title+'<small>'+b.fps+' fps</small>']))+'<small id="budgetHelp"></small>');
   case 'soot':return tool('Wall study',duo('sootHere','Inspect soot here','openSmoke','Smoke and soot')+'<small id="sootWindow"></small>');
   case 'fork':return tool('South Tower',duo('wallCards','Fork records','wallMatch','Match 19:16')+duo('ldWest','West strip','ldCap','ABC upright'))+tool('Large steel sections','<div class="ldBar"><button id="ldSteel">'+ico('path')+'Trace debris</button></div>');
   case 'motion':return tool('','<button id="openSway">'+ico('external')+'View sway measurements</button>');
   case 'sections':{
    const w=Math.abs(s.t-U.C1)<Math.abs(s.t-U.C2)?1:2,dt=s.t-(w===1?U.C1:U.C2);
    const url='core.html?w='+w+'&mode=';
    return tool((w===1?'North':'South')+' core sections','<div class="ldCore">'+link(url+'breakup'+(dt>=-1&&dt<=32?'&dt='+dt.toFixed(3):''),'Collapse')+link(url+'fit','Refit steel')+link(url+'puffs','Dust puffs')+'</div>')
   }
   case 'puff':return tool('','<div class="ldRead"><label for="puffGain">Puff density</label><output id="puffRead" for="puffGain"></output></div><input type="range" min="25" max="400" step="5" id="puffGain" aria-label="Puff density, percent">'+duo('puffReset','Reset density','puffList','Find puffs &amp; jets'));
   case 'lights':return tool('North brightening · recording','<select aria-label="North brightening recording" id="glintCam">'+option(0,'All plotted views',!o.glintView)+Object.entries(FACADE.review.names).filter(([n])=>NORTH.flashes.some(x=>+n===x[1])).map(([n,v])=>option(n,v,+n===o.glintView)).join('')+'</select>'+explain('Brightness marks depend on the sightline of the selected camera.'));
  }
  return ''
 }
 function reflect(){
  const desk=$('layerDesk');
  for(const b of all('[data-layer]',desk))b.checked=!!o[b.dataset.layer];
  for(const b of all('[data-quality]',desk))b.setAttribute('aria-pressed',String(b.dataset.quality===o.quality));
  for(const b of all('[data-budget]',desk))b.setAttribute('aria-pressed',String(b.dataset.budget===budget.mode));
  if($('budgetHelp')){
   const b=budget.settings[budget.mode];
   $('budgetHelp').textContent='Up to '+b.fps+' fps'+(b.pixels?' · '+(b.pixels/1e6).toFixed(2)+' MP during playback':' at selected quality')+'. Pause for full detail. The clock speed stays the same.'
  }
  if($('cutFog'))$('cutFog').innerHTML=ico('wind')+(air.some(k=>o[k])?'Clear the air':'Restore air');
  if($('glintCam'))$('glintCam').value=o.glintView;
  if($('puffGain')){
   const gain=$('puffGain');gain.value=Math.round(o.puffDensity*100);
   gain.setAttribute('aria-valuetext',gain.value+' percent');$('puffRead').value=o.puffs?gain.value+'%':'Off'
  }
  updateTiming(s)
 }
 function render(){
  const val=query(),words=val.split(' '),box=$('layerRows'),quick=group==='quick'&&!val;
  const list=val?layers.filter(([g,k,title,help,terms])=>find([k,title,help,terms,titles[g]].join(' '),words)):quick?pins.map(k=>index.get(k)):layers.filter(([g])=>g===group);
  const extra=topics.filter(([,g,terms])=>val?find(titles[g]+' '+terms,words):g===group);
  const n=list.length+extra.length;
  for(const tab of all('[data-topic]',$('layerDesk')))tab.setAttribute('aria-pressed',String(!val&&group===tab.dataset.topic));
  $('ldName').textContent=val?n+' result'+(n===1?'':'s'):titles[group];
  let first=extra.filter(([id])=>['puff','sections','lights','fork','soot'].includes(id)&&!val);
  let last=extra.filter(x=>!first.includes(x));
  const tools=a=>a.map(([id])=>widgets(id)).join('');
  const empty=val&&!n?'<div class="ldBlank">No matching layers or tools.<button id="ldClear">Clear search</button></div>':quick&&!list.length?'<div class="ldBlank">Select the star next to a layer in any category to pin it here.<button id="ldStarter">Restore five shortcuts</button></div>':'';
  box.innerHTML=empty+tools(first)+list.map(row).join('')+tools(last);
  box.scrollTop=0;reflect()
 }
 popup('layerMenu',shell,el=>{
  const desk=$('layerDesk'),searchBox=$('layerFind');
  const go=g=>{group=g;searchBox.value='';render()};
  const leave=f=>{popupClose();f()};
  const actions={
   ldClose:close,ldStarter(){pins=starter.slice();try{localStorage.removeItem(storeKey)}catch(_){}render()},
   ldClear(){go(group);searchBox.focus()},
   resetOpt(){
    if(o.wallView<0)o.wallView=-o.wallView;
    for(const [,k]of layers)o[k]=U.opts[k];
    o.puffDensity=U.opts.puffDensity;o.glintView=0;savedAir=null;
    reflect();player.request();toast('Layer defaults restored. Your shortcuts are unchanged.')
   },
   cutFog(){
    if(air.some(k=>o[k])){
     savedAir=air.map(k=>o[k]);for(const k of air)o[k]=false
    }else{air.forEach((k,i)=>o[k]=savedAir?.[i]??U.opts[k]);savedAir=null}
    reflect();player.request()
   },
   puffReset(){o.puffs=true;o.puffDensity=U.opts.puffDensity;reflect();player.request()},
   puffList:()=>player.workspace('evidence',{source:'Releases'}),
   wallCards:()=>player.workspace('evidence',{source:'SouthWall'}),
   wallMatch:()=>leave(()=>U.southStudy.match(player,false)),
   ldSteel:()=>leave(()=>player.steel?.open()),
   ldWest:()=>leave(()=>U.southStudy.open(player,'sWestBar')),
   ldCap:()=>leave(()=>U.southStudy.open(player,'sABC')),
   sootHere:()=>leave(()=>player.inspectWall()),
   openSmoke:()=>leave(()=>player.showStudy('soot')),
   openSway:()=>player.workspace('evidence',{key:'SW01'})
  };
  desk.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const {topic,pin:key,quality,budget:power}=b.dataset;
   if(topic){go(topic);b.scrollIntoView({block:'nearest',inline:'nearest'});return}
   if(key){
    pin(key);const active=pins.includes(key);
    if(group==='quick'&&!query()){
     const box=$('layerRows'),y=box.scrollTop,step=[...box.querySelectorAll('[data-pin]')].indexOf(b);
     render();box.scrollTop=y;
     const targets=box.querySelectorAll('[data-pin]');
     (targets[Math.min(step,targets.length-1)]||$('ldStarter')).focus({preventScroll:true})
    }else{
     b.setAttribute('aria-pressed',String(active));b.title=(active?'Remove from':'Pin to')+' Quick access'
    }
    toast(index.get(key)[2]+(active?' pinned to':' removed from')+' Quick access',1600);return
   }
   if(quality)player.change('quality',quality);
   if(power)budget.select(power);
   if(quality||power)reflect();
   else actions[b.id]?.()
  };
  desk.oninput=e=>{
   const b=e.target;
   if(b===searchBox)render();
   if(b.id==='puffGain'){o.puffs=true;o.puffDensity=+b.value/100;reflect();player.request()}
  };
  desk.onchange=e=>{
   const b=e.target;
   if(b.dataset.layer){player.change(b.dataset.layer,b.checked);reflect()}
   if(b.id==='glintCam')player.change('glintView',+b.value)
  };
  desk.onkeydown=e=>{
   if(e.key==='Escape'){
    e.preventDefault();e.stopPropagation();if(searchBox.value)actions.ldClear();else close()
   }else if(e.key==='/'&&e.target!==searchBox){e.preventDefault();searchBox.focus()}
   else if(e.target.dataset.topic&&['ArrowDown','ArrowRight','ArrowLeft','ArrowUp'].includes(e.key)){
    e.preventDefault();const tabs=all('[data-topic]',desk),i=tabs.indexOf(e.target);
    const tab=tabs[(i+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)+tabs.length)%tabs.length];tab.focus();tab.click()
   }
  };
  render();
  if(matchMedia('(pointer:fine)').matches)searchBox.focus({preventScroll:true});
  const active=desk.querySelector('[data-topic][aria-pressed=true]');if(active)active.scrollIntoView({block:'nearest',inline:'nearest'})
 },522)
}
U.layerPanel={open,groups,layers,topics,updateTiming}
})(SiteStudy);
