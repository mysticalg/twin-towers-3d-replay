/* The directory is keyed by publication and record ID. Reported positions
   are discrete source markers. Walkers keep their separate simulation IDs. */
((U)=>{
'use strict';
const D=window.RESPONDERS;if(!D)return;
const records=D.profiles,index=new Map(records.map(r=>[r.key,r])),R=U.escapeRoutes,E=U.egressStudy;
const {abs,min,max,round}=Math;
const folio={security:'WTC security · memorial account',task:'Fire service interview',ems:'EMS interview',other:'Survivor account',roll:'FDNY memorial roll',radio:'Radio report'};
const article={W:'Reported location · time unknown',B:'Account · time estimated',T:'Approximate time',E:'Event reference',R:'Witness report',U:'Unit or role report'};
const area={L:'Lobby',M:'Mezzanine',V:'Elevator',VW:'West elevator area',LS:'South lobby',S:'Sky lobby',A:'Stair A',B:'Stair B',C:'Stair C',NE:'Northeast area',SE:'Southeast area',NW:'Northwest area',SW:'Southwest area','-':'Level only'};
const phase={first:'North impact',early:'Early response',pre:'Before second impact',impact:'South impact',after:'After second impact',asc:'Ascent',asc2:'Ascent',south:'South collapse',north:'North collapse',mid:'Response',upper:'Before South collapse',post:'After South collapse',down:'Withdrawal'};
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\da-z]+/g,'');
const dept=r=>[r.job,r.unit].filter(Boolean).join(' · ');
const storey=p=>p.f+(p.g===p.f?'':'–'+p.g);
const place=p=>!p.w?D.locations[p.area][0]:R.name(p.w)+' · '+(p.f===1&&p.g===1&&p.area!=='-'?area[p.area]:'F'+storey(p)+(p.area==='-'?'':' · '+area[p.area]));
const at=p=>D.phase[p.cue]||p.period||phase[p.basis]||'≈ '+p.basis.slice(0,2)+':'+p.basis.slice(2);
const images=r=>r?.photo?'data/fdny/'+r.photo:'';
const totals=[records.length,records.filter(x=>x.photo).length,records.filter(x=>x.points).length];
const allSpots=records.flatMap(r=>(r.points||[]).map(p=>({r,p})));
const topics=records.map(r=>[r,clean([r.name,r.job,r.unit,r.key,r.source==='security'?'WTC FBI John O’Neill':r.key==='P103'?'FDNY firefighter fireman Ronald Bucca':'',r.listedname,r.listedjob,r.listedunit,r.caption,r.url?'9110'+r.key:'',r.points?.map(place).join(' ')].join(' '))]);
const match=(p,w,f)=>p.w===w&&(!f||p.f<=f&&p.g>=f);
function locate(p){
 if(p.w===0){
  const [title,x,y,z,radius,az,el,span]=D.locations[p.area];
  return {p:[x,y,z],radius,view:p.area==='du'?[336.15,616.69,5.7,-1.62,6,21,74]:[x,y,z+2,az,el,span,44],title}
 }
 const {w,f,area:k}=p,h=R.height(w,f),c=R.centre[w];
 const a=['A','B','C'].indexOf(k);
 if(a>=0&&R.stairs[w][a]){
  const r=R.stairs[w][a];
  return {a,p:r.gate(max(f,r.bottom)).slice(),radius:2.1}
 }
 // Corners refer to the SITE axes, while stair and lift positions are local.
 const q={NE:[19,19],SE:[19,-19],NW:[-19,19],SW:[-19,-19],LS:[0,-21],VW:[-11,1],L:[0,2],V:[0,0],S:[0,0],M:[0,2]}[k]||[0,0];
 return {a:1,p:[c[0]+q[0],c[1]+q[1],h],radius:k==='V'||k==='VW'?5.6:(k.length===2?8:k==='-'?18:13)}
}
function init(player){
 const {$,all,esc,option,link,dialog}=U.ui;
 const tag=(r,p,css='')=>'<button type="button" data-report="'+r.key+'" data-point="'+p.index+'" class="'+css+'">';
 const abbr=r=>r.name.replace(/, .+$/,'').split(' ').filter(x=>x.length>1&&x[1]!=='.').map(x=>x[0]).slice(0,2).join('');
 const photo=(r,large=false)=>r.photo?'<img class="fdImg" alt="'+esc(r.name)+'" loading="'+(large?'eager':'lazy')+'" src="'+images(r)+'" width="50" height="62">':'<span class="fdInit" aria-hidden="true">'+esc(r.source==='radio'?'R':abbr(r))+'</span>';
 const refs=(r,p)=>p.refs.map(k=>{
  const ref=D.references[k];if(ref)return link(ref[1],ref[0]);
  const [id,page]=k.split('.'),q=index.get(id);
  return link(q.url+'#page='+page,(q===r?'PDF':q.name)+' p. '+page)
 }).join(' ');
 const doc=r=>r.credit?link(D.references[r.credit][1],D.references[r.credit][0])+(r.url?' '+link(r.url,'Interview 9110'+r.key):''):r.photo?link(D.book+'#page='+r.page,'Portrait · NFFF '+r.page)+' '+link(D.roll,'FDNY roll'):r.url?link(r.url,'Interview 9110'+r.key):'';
 const moved=()=>player.egress?.state?.anchor||player.street?.anchor;
 const crewButton=(r=null,p=null)=>'<button class="fdNaudet" data-crew="'+(r?.group?r.key:'')+'" data-num="'+(p?.index??'')+'">Naudet crew ↗</button>';
 function bind(el){
  player.traffic?.connect(el);
  for(const b of all('[data-crew]',el))b.onclick=()=>player.crew?.open(b.dataset.crew||'138',b.dataset.num===''?null:+b.dataset.num);
  for(const b of all('[data-report]',el))b.onclick=()=>jump(b.dataset.report,+b.dataset.point);
  for(const b of all('[data-dossier]',el))b.onclick=()=>profile(b.dataset.dossier);
  for(const b of all('[data-register]',el))b.onclick=()=>open(b.dataset.register||'keep');
  for(const b of all('[data-resume]',el))b.onclick=()=>resume()
 }
 let back=null;
 function resume(){
  if(!back)return;
  const {agent,t,mode,cam}=back;back=null;
  if(mode==='street'){player.jump(t);player.street.select(agent,false,true);player.view.set(cam);player.request();return}
  player.egress.follow(agent,t);
  if(mode!=='follow')player.egress.setMode(mode,false);
  player.view.set(cam);player.request()
 }
 function preserve(){
  const c=player.egress.state;
  if(player.app.ctx.street?.selected)back={agent:player.app.ctx.street.selected,t:player.state.t,mode:'street',cam:player.view.view};
  else if(c.enabled&&c.agent)back={agent:c.agent,t:player.state.t,mode:c.mode,cam:player.view.view};
  else if(!moved())back=null
 }
 function profile(key){
  const r=index.get(key);if(!r)return;
  const hit=!r.hits?'':r.hits.map((ns,j)=>ns.length?'<li><b>'+D.mentions[j]+'</b> '+ns.map(n=>link(r.url+'#page='+n,String(n))).join(' ')+'</li>':'').join('');
  const list=r.points||[],spot=moved();
  dialog(r.name,'<div class="evDialog fdBase"><header class="fdBio">'+photo(r,true)+'<div><small>'+folio[r.source]+'</small><strong>'+esc(dept(r))+'</strong><div class="fdRefs">'+doc(r)+'</div></div></header>'+
   (r.credit?'<p class="fdFine">'+esc(r.caption)+'</p>':r.photo?'<p class="fdFine">NFFF caption · '+esc(r.caption)+'. '+(r.listedjob||r.listedunit?'FDNY lists '+esc([r.listedjob||r.job,r.listedunit||r.unit].join(' · '))+'. ':'')+'Published ranks and assignments may differ from those on the day.</p>':r.listedname||r.listedjob?'<p class="fdFine">The interview index lists '+esc(r.listedname||r.name)+' · '+esc(r.listedjob||r.job)+'.</p>':'')+
   '<div class="egActions">'+(list.length?tag(r,list[0])+'First report in 3D ↗</button>':'')+'<button data-register>Register</button>'+(r.unit?'<button id="fdCrew">Find '+esc(r.unit)+'</button>':'')+(r.group?crewButton(r):'')+'<button id="fdLink">Link to record</button></div>'+
   (player.traffic?.related(key)||'')+
   (list.length?'<p>Each button jumps to a reported location. For untimed accounts the replay uses an illustrative time within the stated phase.</p><div class="fdTimeline">'+list.map(p=>'<div>'+tag(r,p,spot?.id===key&&spot?.i===p.index?'fdCurrent':'')+'<span><time>'+at(p)+'</time> · '+article[p.kind]+'</span><strong>'+esc(place(p))+' ↗</strong><small>'+esc(p.note)+'</small></button><div class="fdRefs">'+refs(r,p)+'</div></div>').join('')+'</div>':'<p>No verified 3D location has been added for this person. A unit or memorial listing alone does not establish a route.</p>')+
   (hit?'<details '+(list.length?'':'open')+'><summary>Page index · '+r.pp+' pages</summary><p class="fdFine">These automatic text matches may refer to another person or a different building. Open the PDF pages to read the context.</p><ul class="fdHits">'+hit+'</ul></details>':'')+
   '<div class="fdRefs">'+link('docs/responders.html','How to read this record')+'</div></div>',el=>{
    bind(el);if($('fdCrew'))$('fdCrew').onclick=()=>open('all',r.unit);
    $('fdLink').onclick=()=>{const a=new URL(location.href);a.hash='fdny='+key;
     const b=document.createElement('input');b.readOnly=true;b.className='fdPermalink';b.value=a.href;b.setAttribute('aria-label','Record link');
     $('fdLink').parentNode.after(b);$('fdLink').disabled=true;b.focus();b.select();navigator.clipboard?.writeText(b.value).then(()=>$('fdLink').textContent='Link copied').catch(()=>{})}
   })
 }
 function jump(key,n=0,t=null){
  const r=index.get(key);if(!r){open();return}
  const p=r.points?.[n];if(!p){profile(key);return}
  preserve();
  const change=(i,name)=>r.points[i]?tag(r,r.points[i])+name+'</button>':'<button disabled>'+name+'</button>';
  const html='<div class="egTop"><span>Source marker · '+(n+1)+' / '+r.points.length+'</span><button id="fdDismiss" aria-label="Clear location">×</button></div>'+
   '<button data-dossier="'+key+'" class="fdSmall">'+photo(r,true)+'<span><b>'+esc(r.name)+'</b><small>'+esc(dept(r))+'</small></span></button>'+
   '<div class="fdPlace">'+esc(place(p))+'</div><div id="fdMoment"></div><p>'+esc(p.note)+'</p>'+
   '<div class="fdRefs">'+refs(r,p)+'</div><div class="egActions">'+change(n-1,'‹ Prev')+'<button data-dossier="'+key+'">Record ↗</button>'+change(n+1,'Next ›')+'</div>'+
   '<div class="egActions"><button data-register>Register</button>'+(r.group?crewButton(r,p):'')+'<button id="fdReturn">Report time</button>'+(back?'<button data-resume>Back to sim</button>':'')+'</div>';
  const rec={key:'FD-'+key+'-'+n,id:key,i:n,w:p.w,floor:p.f,...locate(p),t:p.t,code:r.name,html,photo:images(r),range:p.g-p.f,point:p};
  if(!p.w)player.street.locate(rec);else player.egress.locate(rec);
  if(t!=null&&Number.isFinite(t)&&abs(t-p.t)>.1)player.jump(t)
 }
 function bindCard(el,rec){
  bind(el);
  el.querySelector('#fdDismiss').onclick=()=>{if(!rec.w){player.street.clear();return}player.egress.unlink();player.egress.setMode('floor')};
  el.querySelector('#fdReturn').onclick=()=>jump(rec.id,rec.i)
 }
 function setTime(el,rec,t){
  const p=rec.point,off=abs(t-p.t)>1;
  const msg=(off?'Pinned · ':'')+at(p)+' · '+article[p.kind]+(p.uncertain?' · replay time illustrative':'')+(off?' · no continuous track':'');
  const a=el.querySelector('#fdMoment');if(a.textContent!==msg)a.textContent=msg;
  el.querySelector('#fdReturn').hidden=!off
 }

 let last={mode:'mapped',q:'',w:0,f:0,at:0};
 function open(mode='mapped',q='',w=0,f=0){
  if(mode!=='keep')last={mode,q,w,f,at:0};
  const d=last;
  const filters=[['all','All records'],['mapped','In 3D'],['photo','Portraits'],['task','Fire interviews'],['ems','EMS interviews'],['radio','Radio calls']];
  const cases=[['P11','South · ascent'],['458','Three buildings'],['352','North · return']];
  dialog('Firefighters & responders','<div class="evDialog fdBase">'+
   '<div class="fdIntro">'+cases.map(([k,n])=>{const r=index.get(k);return '<button data-dossier="'+k+'">'+photo(r)+'<span>'+n+'<b>'+esc(r.name)+'</b></span></button>'}).join('')+'</div>'+
   '<p class="fdFine">'+totals[1]+' portraits · '+allSpots.length+' location reports. A person, interview and unit have separate records. No simulated route identifies a real person.</p>'+
   '<button class="nauIntro" data-crew="" data-num=""><span><b>Naudet footage · 100 Duane Street</b><small>Engine 7, Ladder 1 and Battalion 1 · film cues and reported locations</small></span><strong>Explore ↗</strong></button>'+
   '<div id="fdSearch"><input type="search" id="fdQuery" aria-label="Search by name, company or file" placeholder="Name, unit or file" value="'+esc(d.q)+'"><select id="fdFilter" aria-label="Records">'+filters.map(([k,n])=>option(k,n,k===d.mode)).join('')+'</select>'+
   '<select id="fdTower" aria-label="Reported building">'+[[0,'All locations'],[-1,'Street & hotel'],[1,'North Tower'],[2,'South Tower'],[7,'WTC 7']].map(([k,n])=>option(k,n,d.w===k)).join('')+'</select><input id="fdFloor" type="number" min="1" max="110" aria-label="Reported floor" placeholder="Floor" value="'+(d.f||'')+'"></div>'+
   '<div class="egActions fdPager"><b id="fdCount" role="status"></b><button id="fdReset">Clear</button><button id="fdPrev" aria-label="Previous page">‹</button><button id="fdNext" aria-label="Next page">›</button></div>'+
   '<div id="fdList"></div><div class="fdRefs">'+link('docs/responders.html','Source guide')+link(D.book+'#page=184','Portraits · NFFF')+link(D.roll,'FDNY roll')+'</div></div>',el=>{
   const results=$('fdList');let a=[];
   function draw(){
    const i=d.at*24;
    $('fdCount').textContent=(a.length?(i+1)+'–'+min(i+24,a.length)+' of '+a.length:'No results');
    $('fdPrev').disabled=i===0;$('fdNext').disabled=i+24>=a.length;
    results.innerHTML=a.slice(i,i+24).map(([r,p])=>'<div><button data-dossier="'+r.key+'">'+photo(r)+'<span><strong>'+esc(r.name)+'</strong><small>'+esc(dept(r))+'</small><small>'+(p?esc(place(p))+' · '+r.points.length+' report'+(r.points.length===1?'':'s'):folio[r.source])+'</small></span></button>'+(p?tag(r,p,'fd3d')+'3D ↗</button>':'')+'</div>').join('')||(d.mode!=='all'||d.f||d.w?'<button id="fdWider">Search all records for this name or unit</button>':'<p>Try a surname or company number.</p>');
    if($('fdWider'))$('fdWider').onclick=()=>open('all',d.q);
    results.scrollTop=0;bind(results)
   }
   function search(take=false){
    if(take)d.at=0;
    d.mode=$('fdFilter').value;d.q=$('fdQuery').value;d.w=+$('fdTower').value;d.f=+$('fdFloor').value;
    const terms=d.q.trim().split(/\s+/).map(clean).filter(Boolean),unrestricted=d.mode==='all'||d.mode==='mapped'&&!!terms.length&&take==='type';
    if(d.mode==='mapped'&&unrestricted){d.mode='all';$('fdFilter').value='all'}
    a=[];
    for(const [r,s] of topics){
     if(!terms.every(x=>s.includes(x)))continue;
     if(!unrestricted&&!(d.mode==='mapped'?r.points:d.mode==='photo'?r.photo:r.source===d.mode))continue;
     const p=r.points?.find(p=>d.w===-1?p.w===0&&!d.f:match(p,d.w||p.w,d.f));
     if((d.f||d.w)&&!p)continue;
     a.push([r,p])
    }
    draw()
   }
   bind(el);
   for(let k of ['fdFilter','fdTower','fdFloor','fdQuery'])$(k).oninput=()=>search(k==='fdQuery'?'type':true);
   $('fdReset').onclick=()=>open('all');$('fdPrev').onclick=()=>{d.at--;draw()};$('fdNext').onclick=()=>{d.at++;draw()};search()
  })
 }
 function attach(el,a){
  if(a.role!==4)return;
  const o=E.state(a,player.state.t),f=o?.floor||a.f;
  const choices=a.source==='upper2'?['P11','P79','P103','P15']:a.source==='haz'?['U18']:a.source==='lift16'?['325']:a.source==='lift40'?['P11','U17']:[];
  const inTower=allSpots.filter(({p})=>p.w===a.w);
  function score({r,p}){
   const n=choices.indexOf(r.key),e=abs(p.t-player.state.t),d=max(0,p.f-f,f-p.g);
   return (n>=0?-1000+70*n:0)+d*9+e/94+(r.photo?0:10)+(p.kind==='U'?3:0)
  }
  const matches=inTower.sort((p,q)=>score(p)-score(q));
  if(!matches.length)return;
  const {r,p}=matches[0],box=document.createElement('div');
  box.className='fdCompare';
  box.innerHTML='<small>Related record · separate from this sim</small><button data-dossier="'+r.key+'" class="fdSmall">'+photo(r,true)+'<span><b>'+esc(r.name)+' ↗</b><small>'+esc(r.unit||r.job)+' · '+esc(place(p))+'</small></span></button><div class="egActions">'+tag(r,p)+'Show report</button><button data-register="near">More names</button>'+crewButton()+'</div>';
  el.appendChild(box);bind(box);box.querySelector('[data-register]').onclick=()=>open('mapped','',a.w)
 }
 function restore(v){
  const key=v.get('fdny');
  if(key==='all'||!key||key==='register'||key==='mapped'||key==='photo'){open(key==='photo'?'photo':key==='all'?'all':'mapped',v.get('q')||'');return}
  if(!v.has('report')){profile(key);return}
  const slot=round(+v.get('report')||1),list=index.get(key)?.points;
  const pos=list?.findIndex(e=>(e.slot??e.index+1)===slot)??-1;
  jump(key,pos>=0?pos:0,v.has('t')?player.state.t:null)
 }
 function store(v,rec){v.set('fdny',rec.id);v.set('report',rec.point.slot??rec.i+1)}
 return {open,restore,store,profile,jump,attach,bindCard,setTime,index,records,allSpots,place,at,refs,dept,photo,tag,bind,locate:locate}
}
U.fdnyControls=init
})(SiteStudy);
