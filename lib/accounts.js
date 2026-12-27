/* Source markers in the Population cutaway. The counters, queues and
   anonymous people have no access to these identities. */
((U)=>{
'use strict';
const {escapeRoutes:R,egressStudy:E,ui,hm}=U;
const {$,all,esc,link,dialog}=ui;
const {min,max,abs,round}=Math;
const {stories,sources}=U.accountList;
const searchKey=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const bySlug=new Map(),time=s=>s.split(':').reduce((a,x)=>a*60+ +x,0);
const loc={office:[16,19],sky:[11,15],inside:[18,24],meet:[21,17],alight:[22.5,17],lobby:[-14,6],
 express:[-10,3],aid:[-41,9],handoff:[-42.5,9],truck:[-48,-15]};
const base={office:[-13,8],david:[-11.2,7],back:[-5,-4],lift:[4,-4]};
const pos=(w,f,k)=>{
 if(f==='B1')return [...base[k],-4.5];
 if(/^[ABC]$/.test(k))return R.stairs[w]['ABC'.indexOf(k)].gate(f);
 return R.plan(w,...loc[k],R.height(w,f))
};
const level=n=>n==='B1'?n:'F'+n;
const source=k=>link(sources[k][1],sources[k][0]);
const note=o=>o.away?'Earlier report · no position between reports':o.travel?'Estimated path · '+o.segment:o.row.basis+(o.row.basis==='Event reference'?'':' · time illustrative');
const records=[];
for(const [i,a] of stories.entries()){
 const path=a.points.map(([h,level,area,basis,title,detail,ref,mode],j)=>({
  h,t:time(h),f:level,area,basis,title,detail,ref,mode,i:j,p:pos(a.w,level,area)
 }));
 const first=path[0].t,last=path.at(-1).t;
 Object.assign(a,{record:true,path,id:a.name,at:first,depart:first,end:last+.1,last,key:90001+i,seed:.5,a:a.w===1?1:0,f:path[0].f==='B1'?1:path[0].f});
 for(const r of path){
  const b=path[r.i+1];
  if(!b)continue;
  if(b.mode==='stairs'){
   const stair=R.stairs[a.w]['ABC'.indexOf(r.area)];
   if(!stair||r.area!==b.area)throw Error('Unmatched stairs');
   r.stair=stair;r.d0=stair.station(r.f);r.d1=stair.station(b.f)
  }
  if(b.mode==='walk'){
   let via=[];
   if(r.f==='B1')via=[[.2,r.p[1],-4.5]];
   else if(r.f===39)via=[[r.p[0],-10,r.p[2]],[b.p[0],-10,b.p[2]]];
   else if(r.f===84)via=[R.plan(a.w,16,10,r.p[2])];
   r.line=R.path([r.p,...via,b.p])
  }
 }
 bySlug.set(a.slug,a);records.push(a)
}
function sample(a,t,o={}){
 if(t<a.at||t>=a.end)return null;
 const v=a.path;
 let i=0;while(i<v.length-1&&t>=v[i+1].t)i++;
 const r=v[i],b=v[i+1],age=t-r.t,dt=b?b.t-r.t:0,u=b?U.clamp(age/dt):0;
 o.agent=a;o.row=r;o.next=b;o.kind='account';o.p=r;o.travel=false;o.away=false;
 o.d=null;o.transfer=0;o.slope=o.speed=o.stride=o.yaw=0;o.estimate=o.upper=false;
 [o.x,o.y,o.z]=r.p;o.floor=r.f==='B1'?1:r.f;
 if(b&&r.stair){
  const d=r.d0+(r.d1-r.d0)*u;
  r.stair.sample(d,(a.offset||0)*min(1,u*15,(1-u)*15),o);
  o.floor=o.transfer||E.floorAt(a.w,o.z);o.stride=d;o.speed=abs(r.d1-r.d0)/dt;
  if(r.d1<r.d0){o.slope*=-1;o.yaw+=Math.PI}
  o.travel=age>1;o.segment=(r.d1<r.d0?'down':'up')+' Stair '+r.area+' · F'+o.floor
 }else if(b&&r.line){
  const s=r.line.len*u;r.line.at(s,0,o);o.speed=r.line.len/dt;o.stride=s;
  o.travel=age>1;o.segment=level(r.f)+' · '+b.title
 }else if(b&&b.mode==='gap'&&age>1)o.away=true;
 else if(b&&b.mode==='hold'&&age>1){o.travel=true;o.segment='office area'}
 o.basement=r.f==='B1';o.caption=note(o);return o
}
function init(player){
 const state=player.state,eg=player.egress,c=eg.state,fd=player.fdny;
 const named=fd.allSpots.filter(({r,p})=>r.source!=='radio'&&p.kind!=='U');
 c.sources=named.filter(({p})=>p.w).map(({r,p})=>({
   id:r.key,i:p.index,key:'FD-'+r.key+'-'+p.index,name:r.name,role:r.source==='ems'?6:r.source==='other'?0:4,w:p.w,f:p.f,g:p.g,
   note:fd.at(p)+' · '+p.note,p:fd.locate(p).p,approx:!!p.uncertain||p.kind!=='E',range:p.kind==='E'?6:15,t:p.t
  }));
 const people=fd.records.filter(r=>named.some(a=>a.r===r));
 const personEntry=(a,r)=>'<button data-person="'+a.slug+'" data-stop="'+r.i+'"><time>'+(r.basis==='Event reference'?'':'≈ ')+r.h+'</time><span><b>'+level(r.f)+' · '+esc(r.title)+'</b><small>'+esc(r.basis)+(r.mode==='gap'?' · route unknown':'')+'</small></span><b>↗</b></button>';
 let journey=null;
 function show(slug,i=0,t=null,play=false){
  const a=bySlug.get(slug);if(!a)return directory(slug);
  const p=a.path[U.clamp(round(+i||0),0,a.path.length-1)];
  const seek=t!=null&&isFinite(t)?U.clamp(t,a.at,a.last):p.t;
  c.labels=true;
  eg.follow(a,seek);
  if(play){
   journey=a;state.reverse=false;player.changeSpeed(10);player.play()
  }else journey=null
 }
 function controls(el){
  for(const b of all('[data-person]',el))b.onclick=()=>show(b.dataset.person,+b.dataset.stop);
  for(const b of all('[data-account]',el))b.onclick=()=>profile(b.dataset.account);
  fd.bind(el)
 }
 function profile(slug){
  const a=bySlug.get(slug);if(!a)return;
  dialog(a.name,'<div class="evDialog personBook"><small>'+R.name(a.w)+' · '+esc(a.job)+'</small><h3>'+esc(a.brief)+'</h3><p>'+esc(a.scope)+'</p><div class="egActions"><button id="casePlay">Play account · 10×</button><button id="caseAll">All names</button><button id="caseShare">Copy link</button></div><p class="fdFine">≈ marks a time chosen to show the sequence. A gap keeps the last report pinned. Play account skips gaps. Each diamond indicates an area, with a line for estimated travel.</p><div class="evResults">'+a.path.map(r=>personEntry(a,r)).join('')+'</div><div class="fdRefs">'+a.refs.map(source).join(' ')+link('docs/accounts.html#'+a.slug,'Read the evidence')+'</div></div>',el=>{
   controls(el);$('casePlay').onclick=()=>show(a.slug,0,null,true);$('caseAll').onclick=()=>directory();
   $('caseShare').onclick=()=>{
    const b=new URL(location.href);b.hash='account='+a.slug+'&step=1&rate=10';
    const input=document.createElement('input');input.className='fdPermalink';input.value=b.href;input.readOnly=true;input.setAttribute('aria-label','Account link');
    $('caseShare').parentNode.after(input);input.select();$('caseShare').disabled=true;
    navigator.clipboard?.writeText(b.href).then(()=>$('caseShare').textContent='Copied').catch(()=>{})
   }
  })
 }
 function directory(q=''){
  const featured=records.map(a=>({a,name:a.name,search:searchKey(a.name+' '+a.search+' '+a.job+' '+a.brief)}));
  const others=people.map(r=>({r,name:r.name,search:searchKey([r.name,r.job,r.unit,r.key].join(' '))}));
  dialog('Names in the towers','<div class="evDialog personBook"><p>Explore a documented account. Select a name for its sources or choose <b>3D</b> for the first location. Coloured diamonds are separate from the anonymous population count.</p><input type="search" id="nameQuery" placeholder="Name, role or company" aria-label="Name, role or company" value="'+esc(q)+'"><div class="egActions"><label><input type="checkbox" id="evLabels" '+(c.labels?'checked':'')+'> Names in 3D</label><button id="caseRegister">FDNY register</button>'+link('docs/accounts.html','Evidence')+'</div><div class="whoResults" id="nameResults"></div></div>',el=>{
   const box=$('nameResults');
   function draw(){
    const terms=$('nameQuery').value.trim().split(/\s+/).map(searchKey);
    const matches=p=>terms.every(t=>p.search.includes(t));
    const list=featured.filter(matches),res=others.filter(matches);
    box.innerHTML=(list.length?'<h4>Accounts · '+list.length+'</h4>':'')+list.map(({a})=>'<div><button data-account="'+a.slug+'"><span class="storyGlyph" style="--ink:'+a.color+'"></span><span><b>'+esc(a.name)+'</b><small>'+esc(a.brief)+' · '+a.path.length+' reports</small></span></button><button class="whoJump" data-person="'+a.slug+'" data-stop="0">3D ↗</button></div>').join('')+
     (res.length?'<h4>Fire service and witnesses · '+res.length+'</h4>':'')+res.map(({r})=>{
      const p=r.points.find(p=>p.kind!=='U');
      return '<div><button data-dossier="'+r.key+'">'+fd.photo(r)+'<span><b>'+esc(r.name)+'</b><small>'+esc(fd.dept(r))+' · '+esc(fd.place(p))+'</small></span></button>'+fd.tag(r,p,'whoJump')+'3D ↗</button></div>'
     }).join('')+(!res.length&&!list.length?'<p>No mapped account matches. Check the FDNY register for additional people without a confirmed location.</p>':'');
    box.scrollTop=0;controls(box)
   }
   $('nameQuery').oninput=draw;
   $('evLabels').onchange=()=>{c.labels=$('evLabels').checked;player.request()};
   $('caseRegister').onclick=()=>fd.open('all',$('nameQuery').value);
   draw()
  })
 }
 function before(t){
  if(!eg.enabled||!c.agent?.record||c.mode!=='follow'||journey!==c.agent||state.reverse){journey=null;return}
  if(!state.playing)return;
  const a=c.agent;
  if(t>=a.last){journey=null;player.jump(a.last);return}
  const o=sample(a,t);
  if(o?.away&&t-o.row.t>35&&o.next)player.jump(o.next.t,false)
 }
 function panel(card,a,t){
  const q=sample(a,t),r=q?.row||(t<a.at?a.path[0]:a.path.at(-1));
  const code=a.slug+'-'+r.i;
  if(card.firstElementChild?.dataset.sid!==code){
   card.innerHTML='<div class="egTop" data-sid="'+code+'"><span>Account · '+(r.i+1)+' of '+a.path.length+'</span><button id="evDrop" aria-label="Clear account">×</button></div><button class="storyTitle" data-account="'+a.slug+'"><span class="storyGlyph" style="--ink:'+a.color+'"></span>'+esc(a.name)+' ↗</button><small>'+esc(a.job)+'</small><div class="storyNow">'+level(r.f)+' · '+esc(r.title)+'</div><div id="evEstimate"></div><p>'+esc(r.detail)+'</p><div class="fdRefs">'+source(r.ref)+'</div><div class="egActions"><button id="casePrev" '+(!r.i?'disabled':'')+'>‹ Prev</button><button id="caseRoll">Play 10×</button><button id="caseNext" '+(r.i===a.path.length-1?'disabled':'')+'>Next ›</button></div><div class="egActions"><button data-account="'+a.slug+'">Reports</button><button id="caseNames">All names</button></div>';
   controls(card);
   $('evDrop').onclick=()=>{eg.unlink();eg.setMode('floor')};
   $('casePrev').onclick=()=>show(a.slug,r.i-1);$('caseNext').onclick=()=>show(a.slug,r.i+1);$('caseNames').onclick=()=>directory();
   $('caseRoll').onclick=()=>{
    if(state.playing){player.pause();journey=null;return}
    show(a.slug,r.i,state.t>=a.last||state.t<a.at?a.at:state.t,true)
   }
  }
  const label=!q?'Outside account · go to report':q.caption;
  if($('evEstimate').textContent!==label)$('evEstimate').textContent=label;
  $('caseRoll').textContent=state.playing?'Pause':t>=a.last?'Restart':'Play 10×'
 }
 function restore(v){
  const key=v.get('account');
  if(!key||key==='all'||key==='names'){eg.population();directory(v.get('q')||'');return}
  show(key,(+v.get('step')||1)-1,v.has('t')?state.t:null);
  if(v.get('reports')==='1')profile(key)
 }
 return {show,profile,directory,panel,before,restore,named,people}
}
U.namedAccounts={init,sample,records,bySlug,level}
})(SiteStudy);
