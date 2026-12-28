((U)=>{
'use strict';
const {A1,A2,C1,C2,START,END,T,S,N,B,H,mn,mx,abs,rad,cos,sin,tau,hm,signed,clamp,wall,clock,faceNames,plots,floorAt}=U;
const {$,all,esc,ico,option,link,toast,popup,popupClose,dialog,button,anchor,duration}=U.ui;
const {rows,byKey,atTime,peakTime,faceNamesFull}=U.catalog;
const words={Main:'Event index',SouthWall:'South · fork and uprights',Releases:'Puffs and jets',Footage:'Video evidence',Tracks:'Falling image tracks',Publication:'Published reports',North:'North tracks',Lights:'North flash strips',Outlets:'North outlets',All:'All records'};
const nice=e=>e.wtc===1?'North':e.wtc===2?'South':'Both';
const known=p=>p&&p.length>=3&&p.slice(0,3).every(Number.isFinite);
const orig=(e)=>e.wallStudy||e.source==='Local video'||e.source==='Publication'?false:true;
const listSheet=items=>'<dl>'+items.filter(q=>q[1]!==null&&q[1]!==undefined&&q[1]!=='').map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>';
const filterDefault=()=>({source:'Main',wtc:'',kind:'',search:'',camera:'',phase:'',offset:0,scroll:0});
const phases=[['','All times'],['p1','Before AA 11'],['a','North impact'],['p2','Before UA 175'],['b','South impact'],['s1','Lead to South fall'],['s2','South collapse'],['n1','Lead to North fall'],['n2','North collapse'],['u','Uncertain time']];
function phaseOf(t){
 return t==null?'u':t<A1-5.5?'p1':t<A1+34?'a':t<A2-5.5?'p2':t<A2+34?'b':t<C2?'s1':t<C2+82?'s2':t<C1?'n1':'n2'
}
function inSet(r,source){
 return source==='Releases'&&(['Puff','Jet','Outlet','Dust'].includes(r.kind)||r.kind==='Cloud'&&(r.motion||r.bank))||source==='All'||source==='Main'&&r.series==='Main'||source==='North'&&orig(r)&&r.series==='Main'||source==='Footage'&&(r.source==='Local video'||r.wallStudy&&r.shots.length>0)||source==='Publication'&&r.source==='Publication'||r.series===source
}
function inspect(player){
 const {state:s,app,opt:o,view}=player;
 const labels=U.labels(player);
 let side=$('side'),page=$('page'),filter=filterDefault(),hits=[],sel=null,lastResult=null;
 let fire=null,stateBefore=null,follow=false,chase=null,followSpan=140,focusRoot=null,gotTime=false,modeDraw=null,pinAt=[],countKeys=0;
 let recoveryChoice='',recoveryType='air',steelChoice='',w=2,floor=75,detailLevel='frame',showPlate=false;
 const followHelp=()=>{let btn=$('follow');if(btn)btn.textContent=follow?'Stop following':'Follow feature'};
 function untrack(){follow=false;followHelp()}
 function clear(){sel=null;s.selected=null;untrack();chase=null;focusRoot=null;$('locationTag').hidden=true;player.request()}
 function collapsePanel(){
  side.hidden=true;s.mode='replay';
  for(let el of all('[data-mode]'))el.classList.toggle('active',el.dataset.mode==='replay');player.rescale()
 }
 function exitScene(){
  if(fire){fire.close();fire=null;player.fire=null}
  if(stateBefore){
   Object.assign(o,stateBefore.opt);
   player.camera(stateBefore.name,stateBefore.view,stateBefore.lock);
   stateBefore=null
  }
  s.scene='replay';$('studio').classList.remove('studying');$('clockBlock').hidden=false;$('viewers').hidden=false;
  modeDraw=null;$('pins').replaceChildren();pinAt=[];focusRoot=null;$('locationTag').hidden=true;player.request()
 }
 function close(){
  exitScene();clear();page.replaceChildren()
 }
 function startStudy(name){
  player.pause();player.compare.close();
  stateBefore={opt:{...o},view:view.view,name:s.camera,lock:view.fitted};
  s.scene=name;$('studio').classList.add('studying');$('clockBlock').hidden=true;$('viewers').hidden=true;
  for(let k of ['planes','smoke','puffs','clouds','fires','flash','debris','trails','reports','tracks'])o[k]=false;
  o.towers=true;o.core=true
 }
 function open(name,query={}){
  if(fire||s.scene!=='replay'||name!=='evidence')close();
  if(name==='evidence'){
   $('sideTitle').textContent='Observations';
   if(query?.key&&byKey[query.key]){detail(byKey[query.key],query.fromMark?query:null);return}
   if(query?.source)filter={...filterDefault(),...query};
   showList()
  }else if(name==='fires'){
   player.pause();player.compare.close();
   stateBefore={opt:{...o},view:view.view.slice(),name:s.camera,lock:view.fitted};
   $('sideTitle').textContent='Fire & impact damage';
   fire=player.fire=U.fireStudy(player,query||{});
  }else if(name==='failures'){
   player.pause();player.compare.close();
   stateBefore={opt:{...o},view:view.view.slice(),name:s.camera,lock:view.fitted};
   $('sideTitle').textContent='Floor movement';
   fire=player.fire=U.failureStudy(player,query||{});
  }else if(name==='structure'){
   $('sideTitle').textContent='Structure';startStudy(name);
   if(query?.wtc)w=query.wtc;if(query?.level)floor=query.level;
   structure()
  }else if(name==='recovery'){
   $('sideTitle').textContent='Recovery map';startStudy(name);
   if(query?.type)recoveryType=query.type;
   if(query?.site&&RECOVERED.sites.some(r=>r.id===query.site))recoveryChoice=query.site;
   recovery()
  }
 }
 function showList(keep=false){
  follow=false;chase=null;
  let f=filter;
  let options={Jet:'Jets',Puff:'Puffs',Flash:'Flashes',Debris:'Debris',Trail:'Trails',Fork:'Forks',Stream:'Bright flow',Impact:'Impacts',Motion:'Motion',Cloud:'Clouds',Dust:'Dust',Fire:'Fire',Smoke:'Smoke',Damage:'Damage',Collapse:'Collapse',Outlet:'Outlets'};
  for(let r of rows)if(!(r.kind in options))options[r.kind]=r.kind;
  page.innerHTML='<div class="filter"><div class="row"><select id="collection" aria-label="Record set">'+Object.entries(words).map(([k,v])=>option(k,v,f.source===k)).join('')+'</select><select style="flex:.73" id="wtc" aria-label="Tower">'+option('','Both towers',!f.wtc)+option(1,'North · 1',f.wtc==='1')+option(2,'South · 2',f.wtc==='2')+'</select></div><div class="row"><select id="kind" aria-label="Feature type">'+option('','All features',!f.kind)+Object.entries(options).map(([k,v])=>option(k,v,f.kind===k)).join('')+'</select><select id="phase" aria-label="Event period">'+phases.map(([k,v])=>option(k,v,k===f.phase)).join('')+'</select></div><div class="row" id="viewFilter"'+(f.source==='Lights'?'':' hidden')+'><select id="camFilter" aria-label="North light recording">'+option('','All recordings',!f.camera)+Object.entries(FACADE.review.names).map(([k,v])=>option(k,v,k===f.camera)).join('')+'</select></div><div class="row"><input type="search" id="find" placeholder="Search time, floor, view or feature" aria-label="Search observations" value="'+esc(f.search)+'"></div><div class="searchCount"><span id="num"></span><span class="fill"></span><button id="near">Nearest</button><button id="clearAll">Reset</button></div></div><div id="list"></div>';
  const update=()=>{
   f.source=$('collection').value;f.wtc=$('wtc').value;f.kind=$('kind').value;f.search=$('find').value;f.phase=$('phase').value;
   $('viewFilter').hidden=f.source!=='Lights';f.camera=f.source==='Lights'?$('camFilter').value:'';
   f.offset=0;f.scroll=0;listMatches()
  };
  for(let id of ['collection','wtc','kind','phase','camFilter'])$(id).onchange=update;
  $('find').oninput=update;
  $('clearAll').onclick=()=>{filter=filterDefault();clear();showList()};
  $('near').onclick=()=>{
   let match=-1,d=Infinity;
   for(let [i,e] of hits.entries())if(e.at!=null){
    let q=abs(s.t-e.at);
    if(e.until&&e.at<=s.t&&s.t<=e.until)q=0;
    if(q<d){d=q;match=i}
   }
   if(match<0){toast('No clock times in this selection.');return}
   f.offset=match-match%80;
   listMatches();
   let el=$('list').querySelectorAll('.result')[match%80];if(el){el.scrollIntoView({block:'center'});el.focus({preventScroll:true})}
  };
  if(!keep)f.scroll=0;listMatches()
 }
 function listMatches(){
  let f=filter,q=f.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  hits=rows.filter(e=>inSet(e,f.source)&&(!f.wtc||+f.wtc===e.wtc)&&(!f.kind||f.kind===e.kind)&&(!f.phase||phaseOf(e.at)===f.phase)&&(!f.camera||+f.camera===e.raw?.id)&&(!q.length||q.every(k=>e.lookup.includes(k))));
  let target=$('list'),a=clamp(f.offset,0,mx(0,hits.length-1)),b=mn(a+80,hits.length);
  $('num').textContent=hits.length>80?(a+1)+'–'+b+' of '+hits.length.toLocaleString():hits.length.toLocaleString()+' record'+(hits.length===1?'':'s');
  let html=hits.slice(a,b).map((e,j)=>{
   let note=e.track?e.basis:e.source==='Local video'?'Video · '+e.nviews+' view'+(e.nviews===1?'':'s'):e.basis;
   return '<button data-result="'+(a+j)+'" class="result'+(s.selected===e?' selected':'')+'"><span class="id">'+(e.at==null?'—':hm(e.at))+'<small>'+nice(e)+'</small></span><span class="name">'+esc(e.title)+'<small>'+esc(e.kind)+' · '+esc(note)+'</small></span></button>'
  }).join('');
  target.innerHTML=(hits.length>80?'<div class="pre"><button id="prevPage"'+(!a?' disabled':'')+'>'+ico('prev')+' Earlier</button><span class="fill"></span><button id="nextPage"'+(b===hits.length?' disabled':'')+'>Later '+ico('next')+'</button></div>':'')+html+(!hits.length?'<div class="body"><p>No records match these filters. Try All records or clear the search.</p></div>':'');
  if($('prevPage')){
   $('prevPage').onclick=()=>{f.offset=mx(0,a-80);f.scroll=0;listMatches()};
   $('nextPage').onclick=()=>{f.offset=b;f.scroll=0;listMatches()}
  }
  for(let b of all('[data-result]',target))b.onclick=()=>{f.scroll=target.scrollTop;detail(hits[+b.dataset.result])};
  target.scrollTop=f.scroll;
 }
 function showKey(k){
  if(!byKey[k])return;
  if(s.mode!=='evidence')player.workspace('evidence',{key:k});else detail(byKey[k])
 }
 function northLink(e){
  if(!orig(e))return '';
  let n=e.at==null?0:Math.round((peakTime(e)-C1)*30),shot=2,view=0;
  if(e.np!=null){view=1;shot=[0,2,3,4,6,7,8,9,15,20,22,22,23,24][e.np]??0}
  if(e.nj!=null)shot=e.nj===8?0:e.nj===6?15:e.nj===7?17:14;
  if(e.nf!=null)shot=11;if(e.nb!=null)shot=10;if(e.key==='NM1')shot=6;if(e.key==='NM2')shot=4;
  let url='north/index.html#view='+view+'&shot='+shot+'&t='+n+'&speed=0.25';
  if(e.raw?.xyz)url+='&az='+e.raw.az+'&el='+e.raw.el+'&roofs=0&orbit=1&focus='+[...e.raw.xyz,104,0,0,0].join(',');
  let text=e.at==null?'':link(url,'Detailed North viewer');
  if(e.idx!=null)text+=(text?' · ':'')+link('north/flash-review.html#cam='+e.raw.id+'&g='+e.raw.g+(e.raw.row==null?'&kind=Source+only':''),'Flash review');
  if(e.no!=null||e.nj!=null)text+=' · '+link('north/plots.html#jets'+(e.no!=null?'?id=j'+e.no:''),'Outlet plot');
  return text
 }
 function selectView(e,t){
  let p=atTime(e,t);
  follow=false;chase=null;focusRoot=null;
  if(e.shots?.length){
   let matching=e.shots.find(r=>U.recordings[r.id]?.camera!=null);
   if(matching){let c=U.recordings[matching.id];player.camera('match',null,(U.cameras||SOUTH.cameras)[c.camera]);return}
  }
  if(e.kind==='Impact'||e.kind==='Collapse'||!known(p)){
   player.camera(e.at!=null?'director':'skyline');return
  }
  let bearing={N:5,S:177,E:93,W:-87,NE:51,NW:-43,SE:126,SW:-134}[e.face];
  let az=e.raw?.az??bearing??(e.wtc===2?39:-18);
  let size=e.raw?87:e.nj!=null?75:e.np!=null?91:e.nf!=null?146:e.nb!=null?268:e.windows?75:e.levels?120:184;
  if(e.np!=null||e.nf!=null){follow=true;chase=e;followSpan=size}
  if(e.lens){player.camera(e.lens);return}
  if(e.key==='NM2'){player.camera('spire');return}
  player.focus(p,size,az,e.raw?.el??-5,18)
 }
 function go(e,start=false){
  let t=start?e.at:peakTime(e);if(t==null)return;
  player.jump(t);selectView(e,t);followHelp();player.request()
 }
 function detail(e,marker=null){
  if(!e)return;
  if(!hits.includes(e)){
   filter=filterDefault();filter.source=e.series;hits=rows.filter(r=>inSet(r,e.series));
   let j=mx(0,hits.indexOf(e));filter.offset=j-j%80
  }
  if(!marker&&player.compare.current&&!e.shots?.some(q=>q.id===player.compare.current.id))player.compare.close();
  player.pause();clear();s.selected=sel=e;lastResult=e;
  let time=peakTime(e),p=atTime(e,time??s.t),has=known(p);
  let note=e.source==='Publication'?'Published timing':e.basis;
  let html='<div class="pre"><button id="backList">'+ico('prev')+' Observations</button><span class="fill"></span><button id="priorEntry" aria-label="Previous result">'+ico('prev')+'</button><button id="nextEntry" aria-label="Next result">'+ico('next')+'</button></div><div class="body">';
  html+='<div class="row"><span class="markCode">'+esc(e.key)+'</span><span class="tag">'+nice(e)+' · '+esc(e.kind)+'</span><span class="tag warm">'+esc(note)+'</span></div><h2>'+esc(e.title)+'</h2>';
  if(e.at!=null){
   html+='<div class="row">'+button('goHere',ico('target')+hm(e.at,true),'Go to onset','primary')+button('loopIt',ico('repeat')+' Loop','Play a short interval','secondary')+(has?button('follow','Follow feature','','secondary'):'')+'</div>';
  }
  if(marker&&marker.group.length&&marker.group.length<=11)html+='<div class="alsoHere"><small>Also in view</small>'+marker.group.filter(k=>byKey[k]&&k!==e.key).map(k=>'<button data-also="'+esc(k)+'" title="'+esc(byKey[k].title)+'">'+esc(k)+'</button>').join('')+'</div>';
  if(e.sway)html+=U.sway.chart();
  if(e.motion)html+=U.profile.chart(e);
  html+='<p>'+esc(e.detail)+'</p>';
  if(e.wallStudy){
   html+='<div class="row recordData">'+(e.scope?link(e.scope,'Step through recording','secondary'):'')+link('docs/south-span.html','Methods','secondary')+'</div>';
   if(e.lens)html+=button('spanLens','Open short loop','Follow the illustrated movement','secondary');
   if(e.mark)html+='<p class="quiet">G26D148 · frames '+e.first+'–'+e.last+' · '+(e.stem?'19:31.570':'19:16.489')+' reference</p>'
  }
  if(e.related?.length)html+='<div class="alsoHere linkedMarks"><small>Related intervals</small>'+e.related.filter(k=>byKey[k]).map(k=>'<button data-linkmark="'+esc(k)+'" title="'+esc(byKey[k].title)+'">'+esc(k)+'</button>').join('')+'</div>';
  if(marker&&marker.group.length>11)html+='<details class="otherMarks"><summary>'+marker.group.length+' more observations in view</summary><div class="alsoHere">'+marker.group.filter(k=>byKey[k]&&k!==e.key).map(k=>'<button data-also="'+esc(k)+'" title="'+esc(byKey[k].title)+'">'+esc(k)+'</button>').join('')+'</div></details>';
  if(marker&&has)html+=button('framePoint',ico('target')+' View location','Centre the camera on this observation','secondary');
  if(e.idx!=null){
   let img=FACADE.review.tiles[Math.floor(e.idx/FACADE.review.group)];
   let top=e.idx%FACADE.review.group;
   html+='<div style="width:100%;aspect-ratio:5;overflow:hidden"><img alt="Original aligned strip" src="north/data/review/'+esc(img)+'" style="width:100%;display:block;position:relative;top:-'+100*top+'%"></div><p class="quiet">Aligned frames −3, −1, 0, +1, +3 · original North review</p>'
  }
  if(e.shots?.length){
   html+='<h3>Source frames</h3><p class="quiet">The centre image is the listed frame. Select a strip to compare that shot with the model.</p>';
   for(let [i,q] of e.shots.entries()){
    let st=window.STILLS?.[e.key+'-'+i],c=U.recordings[q.id];
    if(!c)continue;
    html+='<button class="card" data-shot="'+i+'">'+(st?'<img class="still" alt="Five source frames" src="'+esc(st.path)+'">':'')+'<div class="cap"><span>'+esc(c.title)+'</span><small>'+q.id+' · f '+q.f+'</small></div></button>'
   }
  }
  if(e.track)html+=U.measures.chart(e);
  html+=listSheet([['Record',e.key],['Approx. interval',e.until?hm(e.at,true)+' – '+hm(e.until,true):''],['Time allowance',e.uncertainty!=null?'±'+Number(e.uncertainty.toFixed(3))+' s':''],['Face',faceNamesFull[e.face]||e.face],['Level',e.levels],['Opening',e.windows],['View count',e.nviews?e.nviews+' independent position'+(e.nviews===1?'':'s'):''],['Plan XYZ at focus',has?p.slice(0,3).map(n=>n.toFixed(1)).join(', ')+' m':'']]);
  if(e.method)html+='<h3>How to check it</h3><p>'+esc(e.method)+'</p>';
  if(e.dataLinks?.length)html+='<div class="row recordData">'+e.dataLinks.map(([name,key])=>link('data/'+key+'.csv',name,'secondary')).join('')+'</div>';
  if(e.limits)html+='<div class="warning">'+esc(e.limits)+'</div>';
  if(e.cross)html+='<p class="footnote">'+esc(e.cross)+'</p>';
  if(e.url&&/^https?:\/\//.test(e.url))html+='<p>'+link(e.url,e.reference||'Source')+'</p>';
  if(e.source==='Publication')html+='<p class="footnote">The time and description come from the cited account. A model mark can represent a reported area. An individual outlet may remain unresolved.</p>';
  if(orig(e))html+='<p>'+northLink(e)+'</p>';
  html+='</div>';page.innerHTML=html;
  page.scrollTop=0;
  if(e.track)U.measures.bind(player,e);
  if(e.lens&&$('spanLens'))$('spanLens').onclick=()=>U.southStudy.open(player,e.lens);
  if(e.sway)U.sway.bind(player,e);
  if(e.motion)U.profile.bind(player,e);
  for(let b of all('[data-linkmark]',page))b.onclick=()=>{let r=byKey[b.dataset.linkmark],clip=player.compare.current?.id;detail(r);let q=r.shots.find(s0=>s0.id===clip);if(q)player.compare.open(q.id,q.f)};
  if(marker){
   for(let b of all('[data-also]',page))b.onclick=()=>detail(byKey[b.dataset.also],{...marker,group:[e.key,...marker.group.filter(k=>k!==b.dataset.also)]});
   if($('framePoint'))$('framePoint').onclick=()=>{selectView(e,s.t);followHelp();player.request()}
  }
  $('backList').onclick=()=>{clear();showList(true);if(marker)for(let b of all('[data-result]',page))if(hits[+b.dataset.result]===e)b.scrollIntoView({block:'nearest'})};
  let i=hits.indexOf(e);$('priorEntry').disabled=i<=0;$('nextEntry').disabled=i<0||i===hits.length-1;
  $('priorEntry').onclick=()=>detail(hits[i-1]);$('nextEntry').onclick=()=>detail(hits[i+1]);
  if($('goHere'))$('goHere').onclick=()=>go(e,true);
  if($('loopIt'))$('loopIt').onclick=()=>{
   let a=mx(START,e.at-1.5),b=mn(END,(e.until??e.at)+2.5);
   if(e.kind==='Collapse')b=mn(END,e.at+22);
   if(e.kind==='Impact'){a=e.at-4.8;b=e.at+12}
   let small=e.mark||e.series==='Tracks'||e.kind==='Flash'||e.basis==='Colour peak'||e.basis==='Image track';
   if(small){a=mx(START,e.at-.26);b=mn(END,(e.until??e.at)+.32)}
   player.setLoop(a,b);player.jump(a);if(e.mark||s.speed>1)player.changeSpeed((b-a)>24?1:small?.1:.33);if(s.reverse)player.reverse();player.play()
  };
  if($('follow'))$('follow').onclick=()=>{
   follow=!follow;chase=follow?e:null;
   if(follow){let p=atTime(e,s.t);if(known(p))player.focus(p,followSpan=e.nf!=null||e.nb!=null?132:74,({N:3,S:180,E:95,W:-92})[e.face]??e.raw?.az??-21,e.raw?.el??-5,18)}
   followHelp()
  };
  for(let b of all('[data-shot]',page))b.onclick=()=>{let q=e.shots[+b.dataset.shot];untrack();player.compare.open(q.id,q.f)};
  if(e.nj!=null&&njet[e.nj].basis==='Candidate')o.uncertain=true;
  if(e.idx!=null&&e.basis==='Fainter peak')o.faint=true;
  if(!marker){if(e.at!=null){go(e);let cam=player.compare.current,shot=e.shots?.find(q=>q.id===cam?.id);if(shot&&cam?.camera!=null)player.camera('match',null,cam.camera)}else toast('No secure time for this observation.')}
  player.request()
 }
 function structure(){
  let levels=S.z[w],presets=[1,7,41,59,75,81,96,108,110];
  page.innerHTML='<div class="body"><div class="eyebrow">Before impact · plan axes</div><div class="tabs">'+[1,2].map((i)=>'<button data-tower="'+i+'" class="'+(w===i?'active':'')+'">'+clock[i].name+' · WTC '+i+'</button>').join('')+'</div><p><strong>'+link('core.html?w='+w+'&mode=breakup','Core sections')+'</strong> · '+link('core.html?w='+w,'Refit steel')+' · '+link('core.html?w='+w+'&mode=puffs','Dust puffs')+'</p><div class="row"><strong>Floor</strong><span class="fill"></span><input type="number" style="width:75px" min="1" max="110" step="1" aria-label="Floor" id="levNum" value="'+floor+'"></div><div class="row"><input type="range" min="1" max="110" step="1" id="lev" aria-label="Slice floor" value="'+floor+'"></div><div class="chips">'+presets.map(x=>'<button data-floor="'+x+'" class="'+(floor===x?'active':'')+'">'+x+'</button>').join('')+'</div><div class="tabs">'+[['skin','Façade'],['frame','Frame'],['plan','Plan'],['core','Core']].map(([id,title])=>'<button data-slice="'+id+'" class="'+(detailLevel===id?'active':'')+'">'+title+'</button>').join('')+'</div><div class="row"><label><input id="slabBox" type="checkbox" '+(showPlate?'checked':'')+'> Decks below</label><span class="fill"></span><button id="keepCut" title="Continue with this view" class="secondary">Use in replay</button></div><div class="row"><button id="inspectSag" class="primary">Floor movement</button><button id="inspectBow" class="secondary">Wall evidence</button></div><div id="structNotes"></div><h3>Find a core column</h3><div class="row"><select id="post" aria-label="Core column">'+option('','Select a column',true)+S.cores[w].slice().sort((a,b)=>a[0]-b[0]).map(([k])=>option(k,'Column '+k)).join('')+'</select><button id="centerFloor" class="secondary">Reset view</button></div><div id="postInfo"></div><p class="footnote">Both grids use 47 core lines. The South Tower plan rotates the rectangular grid a quarter-turn. The wall numbers advance clockwise, beginning on the north face of WTC 1 and the west face of WTC 2.</p><p>'+link('data/core-register.csv','Core positions')+' · '+link('data/structural-levels.csv','Elevations')+' · '+link('data/floor75.csv','South 75 members')+'</p></div>';
  for(let b of all('[data-tower]',page))b.onclick=()=>{w=+b.dataset.tower;structure()};
  $('inspectSag').onclick=()=>player.workspace('failures',{case:w===1?'B':'D',floor:U.bending.floorSet[w].includes(floor)?floor:w===1?98:81});
  $('inspectBow').onclick=()=>player.workspace('failures',{case:w===1?'B':'D',section:'wall'});
  function place(){
   $('levNum').value=$('lev').value=floor;
   for(let b of all('[data-floor]',page))b.classList.toggle('active',+b.dataset.floor===floor);
   let z=levels[floor],next=levels[floor+1],a=detailLevel,plan=a==='plan',skin=a==='skin',core=a==='core';
   Object.assign(o,{inspect:w,level:floor,ground:skin,city:false,isolate:true,cutaway:!skin,slice:!skin,line:true,slabs:!core&&showPlate&&!plan,framing:!core&&!skin,core:true});
   let span=skin?170:core?139:plan?94:109;
   player.focus([...S.centre[w],z],span,plan?180:skin?(w===1?-13:164):37,plan?89.99:skin?4:43,plan?9:23);
   let exact=w===2&&floor===75;
   $('structNotes').innerHTML=listSheet([['Elevation',z.toFixed(2)+' m'],['Storey height',(next-z).toFixed(2)+' m'],['Plan width',(H*2).toFixed(2)+' m'],['Roof line',S.roof[w].toFixed(2)+' m'],['Perimeter', '59 columns per face'],['Impact reference',w===1?'N · 96':'S · 81']])+'<p class="sectionNote">'+(exact?'South floor 75 has 1,952 line segments from the structural export, including the core and perimeter. Display thicknesses are simplified.':w===1?'The core plan and elevations use the prior Tower A structural export. Typical beams, joints and cladding are indicative.':'The South core uses the floor 75 export. Other levels use corresponding North Tower elevations with a separate roof estimate. Typical secondary framing is schematic.')+'</p>';
   focusRoot=null;$('post').value='';$('postInfo').textContent='';
   markLabel('WTC '+w+' · Floor '+floor+' · '+z.toFixed(1)+' m · Before impact');player.request()
  }
  for(let b of all('[data-floor]',page))b.onclick=()=>{floor=+b.dataset.floor;place()};
  for(let b of all('[data-slice]',page))b.onclick=()=>{detailLevel=b.dataset.slice;structure()};
  $('lev').oninput=e=>{floor=+e.target.value;place()};
  $('levNum').onchange=e=>{floor=clamp(Math.round(+e.target.value||1),1,110);place()};
  $('slabBox').onchange=e=>{showPlate=e.target.checked;place()};
  $('centerFloor').onclick=place;
  $('post').onchange=e=>{
   let r=S.cores[w].find(p=>p[0]===+e.target.value);
   if(!r){place();return}
   let [k,x,y]=r;focusRoot={p:[S.centre[w][0]+x,S.centre[w][1]+y,levels[floor]+.9],name:'C'+k};
   $('postInfo').innerHTML=listSheet([['Plan east',x.toFixed(3)+' m'],['Plan north',y.toFixed(3)+' m']])+'<p class="quiet">Offsets from the tower centre.</p>';player.request()
  };
  $('keepCut').onclick=()=>{
   let pos=view.view,options={};
   for(let k of ['inspect','level','isolate','cutaway','slice','line','slabs','framing','core','city'])options[k]=o[k];
   player.closeWorkspace();Object.assign(o,options);player.camera('custom',pos);toast('Section retained. Reset the view with R to return to both towers.')
  };
  place()
 }
 function steelPoint(r){
  let w=r.tower,z=S.z[w],height=U.mix(z[r.low],z[mn(111,r.high+1)],.5);
  if(r.category==='Core'){
   let found=S.cores[w].find(p=>p[0]===r.column);
   if(!found)return null;
   return [S.centre[w][0]+found[1],S.centre[w][1]+found[2],height]
  }
  let k=r.column%100;return wall(w,r.face,clamp((k-30)*1.016,-30.28,30.28),height,.31)
 }
 function markLabel(tag){
  let e=$('locationTag');e.textContent=tag;e.hidden=!tag
 }
 function recovery(){
  $('pins').replaceChildren();pinAt=[];focusRoot=null;
  const places=RECOVERED.sites;
  let steel=recoveryType==='steel',air=recoveryType==='air';
  let tabs='<div class="tabs">'+[['air','Aircraft'],['damage','Site damage'],['steel','Steel']].map(([a,b])=>'<button data-map="'+a+'" class="'+(a===recoveryType?'active':'')+'">'+b+'</button>').join('')+'</div>';
  page.innerHTML='<div class="body">'+tabs+'<div id="mapPage"></div></div>';
  for(let b of all('[data-map]',page))b.onclick=()=>{recoveryType=b.dataset.map;recoveryChoice='';recovery()};
  let dest=$('mapPage');
  if(steel){
   let items=RECOVERED.steel;
   dest.innerHTML='<h2>Identified steel</h2><p>Inspect '+items.length+' published sample assignments at their proposed starting locations. The records here do not give an individual landing point for each piece.</p><div class="row"><select id="steelItem" aria-label="Steel sample">'+items.map((r,i)=>option(i,r.sample+' · WTC '+r.tower+' · '+r.column,steelChoice===r.sample)).join('')+'</select></div><div id="steelInfo"></div><p>'+link('data/identified-steel.csv','Open the sample register')+'</p>';
   function focusSteel(){
    let r=items[+$('steelItem').value];steelChoice=r.sample;
    let p=steelPoint(r),core=r.category==='Core',q=r.tower;
    Object.assign(o,{inspect:q,level:r.high,cutaway:core,slice:core,line:false,ground:false,city:false,slabs:!core,framing:false,isolate:true,towers:true,core:true});
    if(known(p)){
     player.focus(p,core?77:95,core?30:faceNames.indexOf(r.face)*90+7,core?37:4,18);
     focusRoot={p,name:r.sample,top:S.z[q][r.high],bottom:S.z[q][r.low]}
    }else focusRoot=null;
    $('steelInfo').innerHTML='<div class="eyebrow">'+esc(r.basis)+'</div><h2>'+esc(r.sample)+'</h2>'+listSheet([['Tower',clock[q].name],['Column',r.column],['Part',r.category],['Face',core?'Interior':faceNamesFull[r.face]],['Floor range',r.low+'–'+r.high],['Recovery link',r.landing]])+(r.note?'<div class="warning">'+esc(r.note)+'</div>':'')+'<p class="quiet">Marker spans assigned floors in the as-built model. Some samples are portions of a member or several members.</p><p>'+link(r.url,'NCSTAR 1-3C · assignment table')+'</p>';
    if(core)$('steelInfo').innerHTML+='<p><strong>'+link('core.html?sample='+encodeURIComponent(r.sample),'Refit this steel in 3D')+'</strong></p>';
    markLabel('As-built location · '+r.sample);player.request()
   }
   $('steelItem').onchange=focusSteel;focusSteel();return
  }
  let list=places.filter(r=>(r.classification==='Building damage')!==air);
  Object.assign(o,{ground:true,city:true,isolate:false,cutaway:false,slice:false,line:false,slabs:true,framing:false,towers:true,core:true});
  function reset(){
   let ratio=$('world').clientWidth/mx(1,$('world').clientHeight);
   player.focus(air?[70,-39,0]:[-19,-59,0],air?982:517,180,89.99,air?9:7)
  }
  dest.innerHTML='<div class="eyebrow">Plan view · evidence locations</div><h2>'+(air?'Aircraft components':'Reported damage areas')+'</h2><p class="quiet">'+(air?'Pins show reported recovery areas. They may differ from the first ground contact.':'Pins show damaged buildings or areas. Multiple reports can overlap on the same property.')+'</p><div class="row"><button id="resetMap" class="secondary">Fit all</button><button id="mapCity" class="secondary">Hide buildings</button></div><div id="recoveryInfo"></div><div class="items">'+list.map((r,i)=>'<button class="result" data-place="'+i+'"><span class="id" style="min-width:28px">'+esc(r.id)+'</span><span class="name">'+esc(r.object)+'<small>'+esc(r.location)+'</small></span></button>').join('')+'</div><p class="footnote">Circles indicate approximate search areas in plan. They are display allowances. The map uses a rotated tower grid and present-day street references.</p><p>'+link('data/recovery-records.csv','Location records')+'</p>';
  for(let [i,r] of list.entries()){
   if(r.east_m==null)continue;
   let b=document.createElement('button');b.textContent=r.id;b.dataset.pin=r.id;b.title=r.object+' · '+r.location;b.onclick=()=>pick(i);$('pins').append(b);
   pinAt.push({r,el:b,p:[r.east_m,r.north_m,0]})
  }
  function pick(i){
   let r=list[i];recoveryChoice=r.id;
   for(let item of pinAt)item.el.classList.toggle('on',item.r.id===r.id);
   for(let el of all('[data-place]',page))el.classList.toggle('active',+el.dataset.place===i);
   $('recoveryInfo').innerHTML='<span class="tag warm">'+esc(r.classification)+'</span><h3>'+esc(r.id+' · '+r.object)+'</h3><p><strong>'+esc(r.location)+'</strong></p><p>'+esc(r.detail)+'</p><p>'+link(r.url,r.source)+(r.secondary?' · '+link(r.secondary,'Related figure'):'')+'</p>'+(r.east_m==null?'<div class="warning">No specific find spot given. This item is not pinned.</div>':'<p class="footnote">Approx. site offset · '+r.east_m+' m east, '+r.north_m+' m north<br>Display radius · '+r.precision_m+' m</p>');
   // Only damage records can lead to estimates. A metallurgical sample
   // with a known floor has no default landing place or animation.
   if(!air&&player.steel&&Object.hasOwn(U.steelRoutes.byID,r.id)){
    const go=document.createElement('button');go.className='primary';go.id='mapRoute';
    go.textContent='Trace debris in 3D';
    go.onclick=()=>player.steel.open(r.id,'rest');
    $('recoveryInfo').append(go);
    const info=document.createElement('p');info.className='footnote';
    info.textContent='The path and release floor are estimates.';
    $('recoveryInfo').append(info)
   }
   page.firstElementChild.scrollTop=0;
   if(r.east_m!=null){
    let [x,y]=view.project([r.east_m,r.north_m,0]);
    if(x<10||y<10||x>view.dims[0]-10||y>view.dims[1]-10)reset()
   }
   player.request()
  }
  for(let el of all('[data-place]',page))el.onclick=()=>pick(+el.dataset.place);
  $('resetMap').onclick=reset;$('mapCity').onclick=e=>{o.city=!o.city;e.currentTarget.textContent=o.city?'Hide buildings':'Show buildings';player.request()};
  markLabel('Reference plan · drag to pan · scroll to zoom');reset();pick(mx(0,list.findIndex(r=>r.id===recoveryChoice)))
 }
 function markAt(g,p,tag='',radius=11,c='#ffc979',item=null){
  if(!known(p))return;
  let [x,y,z]=view.project(p),[w,h]=view.dims;
  if(z>1||z< -1||x<0||y<0||x>w||y>h)return;
  if(item){labels.put(item,x,y,radius,c,tag,item===sel);return}
  g.save();g.beginPath();g.arc(x,y,radius,0,tau);g.strokeStyle='#162528cf';g.lineWidth=4;g.stroke();g.lineWidth=1.6;g.strokeStyle=c;g.stroke();
  if(tag){
   g.font='600 12px "Segoe UI",sans-serif';let a=g.measureText(tag).width,b=clamp(x+radius+6,3,mx(3,w-a-18)),d=clamp(y-28,2,h-26);
   g.fillStyle='#12262fea';g.beginPath();g.roundRect(b,d,a+14,23,4);g.fill();g.fillStyle='#fff';g.fillText(tag,b+7,d+15)
  }
  g.restore()
 }
 function path(g,f,a,b,col='#9cf7df',dashed=false){
  let started=false;g.save();g.beginPath();
  for(let j=0;j<=78;j++){
   let u=U.mix(a,b,j/78),p=f(u);if(!known(p))continue;
   let [x,y,z]=view.project(p);if(z>1||z< -1){started=false;continue}
   if(!started)g.moveTo(x,y);else g.lineTo(x,y);started=true
  }
  if(dashed)g.setLineDash([3,6]);g.lineWidth=3.1;g.strokeStyle='#0c223788';g.stroke();g.lineWidth=1.47;g.strokeStyle=col;g.stroke();g.restore()
 }
 function mapDraw(g){
  let done=[];
  for(let item of pinAt){
   let {r,p,el}=item,[x,y]=view.project(p),xx=x,yy=y,active=r.id===recoveryChoice;
   let point=view.project([p[0]+r.precision_m,p[1],0]),radius=Math.hypot(point[0]-x,point[1]-y);
   if(active){
    g.strokeStyle='#8b4817';g.lineWidth=1.7;g.setLineDash([4,4]);
    g.fillStyle='#efa74d47';g.beginPath();g.arc(x,y,radius,0,tau);g.fill();g.stroke();g.setLineDash([])
   }
   for(let i=0;i<12;i++){
    if(!done.some(q=>abs(q[0]-xx)<38&&abs(q[1]-yy)<28))break;
    xx=x+(i%2?1:-1)*(1+Math.floor(i/2))*22;yy=y+(i%2?1:-1)*(1+Math.floor(i/2))*16
   }
   if(xx!==x||yy!==y){g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.lineWidth=1.4;g.strokeStyle='#16393d';g.stroke()}
   done.push([xx,yy]);el.style.left=xx+'px';el.style.top=yy+'px'
  }
  for(let w of [1,2]){
   let [x,y]=view.project([...S.centre[w],0]);
   g.fillStyle='#15353bd9';g.fillRect(x-19,y-9,38,18);g.font='600 11px "Segoe UI"';g.fillStyle='white';g.textAlign='center';g.fillText('WTC '+w,x,y+4);g.textAlign='left'
  }
 }
 function before(t){
  if(fire){fire.before(t);return}
  if(follow&&chase){
   let e=chase,n=clamp(t,e.at??t,e.until??(e.at??t)),p=atTime(e,n);
   if(known(p)){let v=view.view;view.set([...p.slice(0,3),...v.slice(3)])}
  }
 }
 function draw(t){
  if(fire)return;
  let c=$('marks'),g=c.getContext('2d'),[ww,hh]=view.dims;
  g.clearRect(0,0,ww+1,hh+1);
  if(s.scene==='recovery'&&pinAt.length){if(U.mapBackdrop)U.mapBackdrop(g,player);mapDraw(g)}
  if(focusRoot){
   let f=focusRoot;if(f.top!=null)path(g,h=>[f.p[0],f.p[1],h],f.bottom,f.top,'#ffc979');
   markAt(g,f.p,f.name,9)
  }
  if(sel){
   let e=sel,at=e.at,until=e.until??at,during=at!=null&&t>=at-.22&&t<=until+1.65,p=atTime(e,clamp(t,at??t,until??t));
   if(e.track)U.measures.read(e,t);
   if(e.motion)U.profile.read(e,t);
   if(e.mark)during=t>=at-.00002&&t<=until+.00002;
   if(known(p)){
    if(e.until&&e.at!=null&&(e.wallStudy||e.track||e.nj!=null||e.nf!=null||e.np!=null||e.nb!=null||U.matchMap[e.key]||e.source==='North motion')){
     let m=U.matchMap[e.key],lo=m?U.Akey[m.anchor]+m.keys[0][0]:e.at,hi=m?U.Akey[m.anchor]+m.keys.at(-1)[0]:e.until;
     path(g,n=>atTime(e,n),lo,hi,'#95efdc',e.basis==='Candidate'||e.basis==='Contour estimate')
    }
    let tag=e.key+(during?'':' · reference');
    markAt(g,p,tag,12,during?'#ffcb77':'#cedbdd',e)
   }
  }
  if(o.tracks){
   for(let e of rows){
    if(e.at==null||e.at>t+.03)break;
    if(e.wallStudy){
     if(e!==sel&&U.southStudy.show(e,t,o))markAt(g,atTime(e,t),e.mark?String(e.mark):e.key,6,e.basis==='Partial view'?'#fbc372':'#94ebd6',e);
     continue
    }
    if(e.track&&!U.measures.show(e,t,o))continue;
    if(e===sel||e.series==='Outlets'||t>(e.until??e.at)+(e.series==='Lights'?.046:e.basis==='Colour peak'?.39:e.basis==='Image track'||e.kind==='Flash'&&e.shots?.length?.125:1.7))continue;
    if(e.series==='Lights'&&(!o.flash||o.glintView&&e.raw.id!==o.glintView||!o.faint&&e.basis==='Fainter peak'))continue;
    let p=atTime(e,t);if(known(p)){markAt(g,p,e.key,7,e.kind==='Flash'?'#ffdc87':e.track?(e.track.sign>0?'#d2effe':'#f6b7da'):'#94ebd6',e)}
   }
  }
  if(o.ribPoints&&!o.tracks&&s.scene==='replay'&&t>C2+3.9&&t<C2+38){
   for(let d of U.southStudy.entries){
    const e=byKey[d.key];
    if(e===sel||!U.southStudy.show(e,t,o))continue;
    markAt(g,atTime(e,t),e.mark?String(e.mark):e.key,6,e.basis==='Partial view'?'#fbc372':'#94ebd6',e)
   }
  }
  labels.layout(g,ww,hh)
 }
 function method(){
  let h='<p>This is a silent, interactive visual reconstruction of the Twin Towers, WTC 7 and the surrounding area in Lower Manhattan. The clock runs continuously for 18 hours. Silent comparison clips cover selected intervals.</p><div class="row"><a class="primary" href="docs/guide.html" target="_blank">Read the field guide ↗</a><a class="secondary" href="docs/interiors.html#replay" target="_blank">Inside the towers ↗</a><a class="secondary" href="north/index.html" target="_blank">North study ↗</a></div>';
  h+='<h3>How to read the replay</h3><p>Video observations preserve decoded frame numbers. “Reported” means a time or description comes from a cited publication. A measured point may be the centre of changing contrast. Trails, hidden structures, particle counts and the continuity between observations include modelling choices.</p><p>A brightening or a jet-like shape does not determine a cause, gas, pressure or composition. Recovery locations are separate records. Nothing in the animation assigns a photographed airborne piece to a specific find spot.</p>';
  h+='<h3>Source coverage</h3><p>'+CLIPS.length+' video windows · '+OBS.length+' observation records · '+REPORTS.length+' publication entries. The separate North review includes 1,559 plotted brightness observations and 43 source-only examples.</p><h3>Evidence files</h3><div class="row">'+[['Infrared recordings','docs/infrared.html'],['Smoke and soot','docs/soot.html'],['Street vehicles','docs/vehicles.html'],['Smoke and dust comparison','docs/smoke-motion.html'],['Ground Zero and heat survey','docs/ground-zero.html'],['Perimeter steel and paths','docs/steel-routes.html'],['WTC 7 and site smoke','docs/afternoon.html'],['Source frames','data/source-map.csv'],['Image points','data/observations.csv'],['Fitted traces','data/matched-paths.csv'],['Reported events','data/published-observations.csv'],['Find spots','data/recovery-records.csv'],['Steel register','data/identified-steel.csv'],['North flashes','north/flash-review.html'],['North plots','north/plots.html#jets']].map(([name,url])=>link(url,name,'secondary')).join('')+'</div><p class="quiet">The replay uses local assets. Links to published sources and optional external recordings require internet access.</p>';
  dialog('Sources and methods',h)
 }
 return {close,open,before,draw,clear,method,showKey,untrack,collapsePanel,get recovery(){return {type:recoveryType,site:recoveryChoice}},get results(){return hits}}
}
U.inspect=inspect;
})(SiteStudy);
