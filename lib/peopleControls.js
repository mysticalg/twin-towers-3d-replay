/* The live totals and anonymous observations can be opened independently. */
((U)=>{
'use strict';
const {clamp,hm,A1,A2,C1,C2,START,END,peopleStudy:P}=U;
const {counter,fmt,approx,span,rows,face,byID,lens,guess,active,point,evidence,describe,family}=P;
const {$,option,link,dialog,esc,all}=U.ui;
const data=PEOPLE;
const source='https://nvlpubs.nist.gov/nistpubs/Legacy/NCSTAR/ncstar1-7.pdf#page=';
const report='https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=';
const reference=r=>r.w===1?report+'101359#page='+r.page:report+'101030#page='+(r.page-2);
const label=r=>r.key+' · '+(r.tag==='approx'?'≈':'')+hm(r.t)+' · '+face[r.face]+' · '+r.label;
const tower=w=>w===1?'North':'South';
function peopleControls(player){
 const world=$('world'),o=player.opt,s=player.state,view=player.view,badge=$('peopleBadge');
 let mode='all',side='*',scope='*',selected=byID.N001,following=false,halt=null,lastrender='',painted='',lastCard='';
 function el(type,id,html,cls=''){
  let e=document.createElement(type);e.id=id;e.hidden=true;e.className=cls;e.innerHTML=html;
  if(type==='button')e.type='button';
  world.append(e);return e
 }
 const panel=el('aside','peopleLive',`<div class="lifeHead"><button id="openPeople" title="Open population and casualty sources">People · New York</button><button id="hideCounter" aria-label="Collapse live counter">−</button></div>
 <div class="lifeTotals"><div><span>Evacuated</span><b id="totalOut"></b></div><div><span>Unresolved</span><b id="unknownOut"></b></div></div>
 <div id="lifeRows"></div><hr>
 <div class="lifeLine"><span>Passengers + crew</span><b id="flightOut"></b></div>
 <div class="lifeLine"><span>Falls observed</span><b id="fallOut"></b></div>
 <button type="button" id="lossDetail" class="lifeLine"><span>Losses in model*</span><b id="deathOut"></b></button>
 <p id="lifeFoot"></p><div class="lifeActions"><button id="lifeMore">Counts</button><button id="lifeMap">3D records ↗</button></div>`);
 panel.setAttribute('aria-label','Live estimates for the Twin Towers and flights');
 const labelPin=el('button','personPin','');labelPin.setAttribute('aria-haspopup','dialog');
 const bar=el('div','peopleNav',`<div><button id="lifePrev" title="Previous record" aria-label="Previous record">‹</button><button id="lifeWhich" title="Choose record and review evidence"></button><button id="lifeNext" title="Next record" aria-label="Next record">›</button><button id="lifeClose" aria-label="Close 3D people layer">×</button></div>
 <div id="lifeState"></div><div id="lifeButtons"><button id="lifeStart">Start</button><button id="lifeBack">Trace back</button><button id="lifeWatch">Follow</button><button id="lifeRest">Estimate</button></div>`);
 panel.addEventListener('pointerdown',e=>e.stopPropagation());
 const meta=el('div','personLayerHint','<button id="fallReview" type="button"></button><button id="fallNow" type="button"></button><button id="dustFigure" aria-pressed="false" title="Keep simulated figures visible through dust. Walls still block the view." type="button" hidden>Through dust</button><button id="sillFollow" type="button" hidden>Follow at collapse</button>');
 meta.setAttribute('role','group');
 meta.setAttribute('aria-label','Anonymous observations and movement estimates');
 const linkRows=rows.filter(r=>r.kind==='fall'&&r.draw);
 let next=null,nowKey='',focus=null;
 $('fallNow').onclick=()=>{if(next)choose(next,'watch')};
 $('dustFigure').onclick=()=>{
  player.change('throughDust',!o.throughDust)
 };
 $('sillFollow').onclick=()=>{
  if(!focus)return;
  const r=U.landingStudy.model().byID.get(focus.id);
  if(!r)return;
  player.landings.open(r.id,new URLSearchParams('play=1&parts=1&marks=1&single=1&draw=1&path=1'))
 };
 function setHint(t,stats){
  const v=view.view,eye=player.app.camera.position,[w,h]=view.dims;
  const room=player.app.ctx.heat.eyeLevel?.w;
  focus=player.app.ctx.sills?.info.focus;
  let towerId=focus?.w||room;
  if(!towerId&&v[5]<170)for(const w of [1,2]){
   const [x,y]=U.S.centre[w];
   if(Math.max(Math.abs(x-v[0]),Math.abs(y-v[1]))<53&&v[2]>220&&t<U.clock[w].fail){towerId=w;break}
  }
  // While a sighting is in progress, offer to replay it. Otherwise
  // prioritise the next usable record from the tower in view.
  let active=0,done=0,climb=0,watch=null,here=null,any=null;
  if(o.people){
   for(const r of stats.visible){
    const f=guess(r,o);
    if(!f)continue;
    if(f.climb||t<f.t0){climb++;continue}
    if(t<f.finish){active++;if(!watch||r.w===towerId)watch=r}else done++
   }
   for(const r of linkRows)if(r.t>t){
    if(!any||r.t<any.t)any=r;
    if(r.w===towerId&&(!here||r.t<here.t))here=r
   }
  }
  next=watch||here||any;
  const simulated=!!(o.fallFigures&&t>=U.C2&&player.app.ctx.landActors?.count);
  const dust=simulated&&(o.clouds||o.smoke||o.puffs||o.trails||o.fires)&&!player.app.ctx.deckCut&&!view.fitted&&!o.exposeHeat;
  const key=[active,done,climb,next?.key,focus?.id,!!watch,w<820,o.people,simulated,dust,o.throughDust].join('/');
  if(key===nowKey)return;
  nowKey=key;
  const btn=$('fallNow'),review=$('fallReview'),follow=$('sillFollow');
  $('dustFigure').hidden=!dust;
  $('dustFigure').setAttribute('aria-pressed',String(o.throughDust));
  $('dustFigure').textContent=o.throughDust?'Through dust ✓':'Through dust';
  review.hidden=!o.people;
  // The active count belongs to observation records only. It can be
  // zero while hundreds of anonymous simulated routes are in progress.
  review.textContent=simulated?(active?'Fall records · '+active+' active':'Fall records ↗'):
   active+' falling · '+done+' ended'+(climb?' · '+climb+' climbing':'');
  review.title='Review observed falls and climbs. These counts exclude simulated collapse routes. Ended includes earlier paths outside this view.';
  review.setAttribute('aria-label',review.textContent+'. Review observations');
  btn.hidden=!next;
  if(next){
   btn.textContent=(watch?'Replay fall':'Next fall')+' · '+(next.w===1?'N':'S')+' '+hm(next.t);
   btn.title=label(next)+' · Estimated path. How the person left the opening is unknown.'
  }
  follow.hidden=!focus;
  if(focus)follow.title=focus.id+' · Follow this simulated route through collapse. Includes estimated movement and schematic sections.'
 }
 const expand=value=>{o.showPeopleCount=!!value;player.request()};
 badge.onclick=()=>expand(!o.showPeopleCount);$('hideCounter').onclick=()=>expand(false);
 $('lifeMore').onclick=$('openPeople').onclick=$('lossDetail').onclick=()=>open('counts');
 $('lifeMap').onclick=()=>open('records');$('fallReview').onclick=()=>open('records');
 function cancel(){following=false;halt=null}
 $('space').addEventListener('pointerdown',cancel,true);$('space').addEventListener('wheel',cancel,true);
 function clear(){
  cancel();o.people=false;o.personIndex=0;o.wpAssumption=false;o.peopleOnly=false;
  player.request()
 }
 function near(t){
  return rows.reduce((best,r)=>Math.abs(r.t-t)<Math.abs(best.t-t)?r:best)
 }
 function choose(r,action='start',fit=false){
  player.landings?.close(false);
  if(!r)return;
  if($('modal').open)$('modal').close();
  cancel();player.pause();
  if(player.egress?.enabled)player.egress.close();
  if(s.mode!=='replay')player.closeWorkspace();
  player.compare.close();player.desk.clear();s.reverse=false;player.setLoop(null,null,false);
  Object.assign(o,{personIndex:r.idx,people:true,keepFigures:true,showCourse:true,towers:true,city:true,ground:true,
   wpAssumption:r.tag==='pix'&&fit,sootIndex:0,strip:0,showPeopleCount:false});
  for(let k of ['slice','cutaway','exposeHeat','isolate','line','framing'])o[k]=U.opts[k];
  const f=guess(r,o);
  const begin=f?.begin??r.t,finish=f?.finish??r.t;
  const back=!!f&&action==='back',toLast=back||action==='rest';
  let t=toLast?finish+(f?.climb?0:.5):action==='observed'?r.t:action==='flight'&&f?f.t0+.11:begin;
  selected=r;
  player.jump(t);
  player.changeSpeed(f?.climb?60:action==='climb'?4:.5);
  player.camera('custom',lens(r,o,t,action==='all'?'all':'start'));
  if(f&&(back||action==='watch'||action==='climb')){
   following=true;halt={r,back,end:back?begin:finish+(f.climb?0:.5)};
   s.reverse=back;if(r.tag==='south2')player.changeSpeed(3);
   player.play()
  }
  player.request()
 }
 function pick(v){
  const r=active(o);
  if(!r)return;
  choose(rows[(r.idx-1+v+rows.length)%rows.length],'start',false)
 }
 $('lifePrev').onclick=()=>pick(-1);$('lifeNext').onclick=()=>pick(1);
 $('lifeWhich').onclick=labelPin.onclick=()=>{selected=active(o)||selected;open('records')};
 $('lifeClose').onclick=clear;
 $('lifeStart').onclick=()=>choose(active(o),'start',o.wpAssumption);
 $('lifeBack').onclick=()=>choose(active(o),'back',o.wpAssumption);
 $('lifeRest').onclick=()=>choose(active(o),'rest',o.wpAssumption);
 $('lifeWatch').onclick=()=>{
  if(following){cancel();player.request();return}
  const r=active(o);if(!r)return;
  const f=guess(r,o);
  if(f&&(s.t<=f.begin+.001||s.t>=f.finish)){choose(r,'watch',o.wpAssumption);return}
  if(f){player.camera('custom',lens(r,o,s.t,'follow'));following=true;s.reverse=false;halt={r,back:false,end:f.finish+(f.climb?0:.5)};player.play();player.request()}
 };
 function restore(v){
  let request=v.get('people'),r=byID[v.get('person')];
  if(r&&rows.includes(r)){
   let which=v.get('phase')||'start';
   choose(r,which,v.get('fit')==='1')
  }
  if(request==='counter')expand(true);
  if(request==='records'||request==='counts'||request==='sources')open(request)
 }
 function before(){
  if(!following)return;
  const r=active(o),f=guess(r,o);
  if(!o.people||s.camera!=='custom'||!f||s.mode!=='replay'){cancel();return}
  if(halt&&(halt.r!==r||halt.back!==s.reverse||s.loop))halt=null;
  if(halt&&s.playing&&(halt.back?s.t<=halt.end:s.t>=halt.end)){
   let t=halt.end;cancel();player.pause();player.jump(t);s.reverse=false;player.changeSpeed(1)
  }else if(s.t<f.begin-1||s.t>f.finish+3){cancel();return}
  view.set(lens(r,o,s.t,'follow'))
 }
 function line(a,b){return '<div class="lifeLine"><span>'+a+'</span><b>'+b+'</b></div>'}
 function barRow(w,pre=''){
  let pct=((w.morning?.inside??w.exits)/w.size*100).toFixed(1);
  return '<div class="lifeBuilding">'+line(tower(w.w)+(w.closed?' · closed':''),w.morning?approx(w.morning.inside)+' inside':approx(w.exits)+' '+pre)+'<div class="lifeMeter"><i style="width:'+pct+'%"></i></div></div>'
 }
 function showCounter(t,on){
  const [width,height]=view.dims;
  const visible=on&&o.showPeopleCount;
  badge.hidden=!on;panel.hidden=!visible;
  if(!on)return;
  const key=[Math.floor(t),width,Number(visible),t>=A2,t>=C2,t>=C1].join(':');
  if(key!==lastrender){
   let z=counter(t);
   $('peopleSummary').textContent=t<A1?approx(z.unknown)+' inside':width<423?'':t>=C1?'2,753 in NY':approx(z.exits)+' out';
   badge.setAttribute('aria-expanded',String(!!visible));
   badge.title=visible?'Collapse counter':'Show evacuation and victim counts';
   if(visible){
    $('totalOut').textContent=approx(z.exits);
    $('unknownOut').previousElementSibling.textContent=t<A1?'Inside · estimate':'Unresolved';
    $('unknownOut').textContent=t>=C1?'Closed':approx(z.unknown);
    $('lifeRows').innerHTML=z.towers.map(w=>barRow(w,'out')).join('');
    $('flightOut').textContent=z.passengers+' + '+z.crew;
    $('fallOut').textContent=z.events;
    $('deathOut').textContent=span(z.range);
    $('lifeFoot').textContent=t<A1?'Twin Towers · arrival scenario. WTC 7 is counted separately.':(t>=C1?'Final New York toll · 2,753. ':'')+'*Flights and tower occupants only. Timing estimated.';
    lastCard=''
   }
   lastrender=key
  }
  if(visible){
   let clock=$('clockBlock'),y=clock.offsetTop+clock.offsetHeight+6;
   let changes=[y,height,width].join();
   if(lastCard!==changes){
    panel.classList.toggle('short',height-y<310);
    panel.style.top=Math.min(y,Math.max(8,height-178))+'px';
    panel.style.maxHeight=Math.max(100,height-Math.min(y,Math.max(8,height-178))-10)+'px';
    lastCard=changes
   }
  }
 }
 function after(t){
  let play=s.scene==='replay'&&s.mode==='replay'&&!player.fire;
  showCounter(t,play);
  let r=active(o),f=guess(r,o),show=play&&o.people&&o.towers;
  let set=!!(show&&r);
  bar.hidden=!set;labelPin.hidden=true;
  const offer=play&&!player.egress?.enabled&&!player.landings?.enabled&&(o.people||player.app.ctx.sills?.info.focus||
    o.fallFigures&&t>=U.C2&&player.app.ctx.landActors?.count&&
    (o.clouds||o.smoke||o.puffs||o.trails||o.fires)&&!player.app.ctx.deckCut&&!view.fitted&&!o.exposeHeat);
  meta.hidden=!offer||set||!o.towers;
  if(!meta.hidden)setHint(t,player.app.ctx.people);
  if(!show||!set)return;
  const start=f?.begin??r.t,end=f?.finish??r.t;
  const at=t>=start&&t<=end+(f?.climb?0:30);
  let message=t<start?'Before observation':f?describe(f,t):'Only the reported area is known';
  if(f?.climb&&t>end)message='Last report · near floor 84';
  if(f&&!f.climb&&t>end&&!o.keepFigures)message='Resting figures hidden';
  if(!f&&r.tag==='pix')message='Corner only · open record to test WP01';
  const next=[r.key,message,following,o.wpAssumption].join('/');
  if(next!==painted){
   painted=next;
   $('lifeWhich').textContent=r.key+' · '+tower(r.w)+' · '+hm(r.t);
   $('lifeState').textContent=message;
   $('lifeWatch').textContent=following?'Release':'Follow';
   $('lifeRest').textContent=f?.climb?'Last report':'Estimate';
   for(let id of ['lifeBack','lifeRest','lifeWatch'])$(id).hidden=!f;
   $('lifeStart').textContent=f?'Start':'View area';
   labelPin.textContent=r.key+(f?.wp?' · test':f?.climb?' · climb':f?' · est.':' · area')
  }
  if(!at||!o.showCourse||f&&!f.climb&&t>=end&&!o.keepFigures)return;
  const [x,y,z]=view.project(point(r,o,t)),[w,h]=view.dims;
  if(z<-1||z>1||x<0||x>w||y<0||y>h)return;
  labelPin.hidden=false;
  labelPin.style.transform='translate('+clamp(x+18,4,w-labelPin.offsetWidth-8).toFixed(1)+'px,'+clamp(y-30,2,h-30).toFixed(1)+'px)'
 }
 function countsPage(){
  const z=counter(s.t);
  return '<div class="lifeTotals big"><div><span>New York · final</span><b>2,753</b></div><div><span>All attacks · final</span><b>2,977</b></div></div>'+
   '<p>The New York toll includes 147 passengers and crew on the two aircraft. The other 2,606 deaths include occupants, responders and people nearby. A further 184 people died at the Pentagon and 40 on Flight 93.</p>'+
   '<div class="lifeProjection"><h3>Twin Towers at '+hm(s.t)+' EDT</h3>'+
   line('Evacuated by this time',approx(z.exits))+line(s.t<A1?'Inside now · estimated':'Status unresolved in open towers',s.t>=C1?'Closed':approx(z.unknown))+
   '<div class="lifeTotals">'+z.towers.map(q=>'<div>'+barRow(q,'out')+line('At first impact',approx(q.size))+line('Falls observed',q.events)+line(q.closed?'Perished · est.':s.t<A1?'Inside now':'Unresolved',q.closed?span(q.range):approx(q.unknown))+'</div>').join('')+'</div>'+
   (s.t<A1?'<p class="quiet">Opening estimates follow Census 2000 workplace arrival patterns for the surrounding blocks. Nobody has begun evacuating. The first-impact survey total is the target. '+link('docs/arrivals.html','Assumptions')+'</p>':'')+
   '<p class="quiet">Evacuations use a survivor survey. Unresolved means the original population in towers still standing, less estimated survivor exits and observed falls. Some people had already died inside. The remaining group is not a count of people still alive.</p></div>'+
   '<h3>Passengers and crew · New York</h3><table><tbody>'+data.flights.map(([id,t,p,c])=>'<tr><td>'+id+' · '+hm(t)+'</td><td>'+p+' passengers, '+c+' crew</td><td>'+(s.t<t?'Before impact':p+c)+'</td></tr>').join('')+'</tbody></table>'+
   '<h3>How the loss counter works</h3>'+
   line('Aircraft at impacts',z.passengers+z.crew)+line('Occupants accounted for',span(z.accounted))+line('Combined in model',span(z.range))+
   '<p>Before a tower falls the occupant line includes only recorded falls. At collapse its final occupant estimate replaces that subtotal, including earlier falls. This is a bookkeeping time. Individual death times are largely unknown. Responders and bystanders are outside the live subtotal.</p>'+
   '<div class="lifeActions"><button class="primary" id="pinPeople">Show live counter</button><button id="toEvac">Evacuation in 3D</button><button id="toRecords">Anonymous records</button></div>'+
   '<h3>Historical breakdown</h3><p>In 2005, NIST classified 1,462 victims in the North Tower and 630 in the South Tower. Another 54 were in a tower without a firm tower assignment. Its remaining categories were 421 responders, 18 bystanders or occupants of nearby buildings, 147 aboard the aircraft and 17 without sufficient information. That study used 2,749 deaths in New York. The memorial now lists 2,753. We do not assign the difference to a category.</p>'+
   '<p class="quiet">The two tower ranges share uncertain cases. Their upper bounds cannot be added. The combined estimate is 2,146–2,163. The WTC 7 evacuation is separate from the Twin Towers survey.</p>'+
   '<div class="dayLinks">'+link('docs/people.html','Methods & counts')+link('data/evacuation-estimates.csv','Survey curve')+'</div>'
 }
 function recordsPage(){
  return `<p class="lifeIntro">Sensitive historical material. The optional 3D layer uses anonymous figures. The source descriptions do not establish intent. No names, portraits or individual recovery sites are shown.</p>
   <div class="lifeFilters"><select id="whichTower" aria-label="Tower"></select><select id="whichFace" aria-label="Face"></select><select id="whichScope" aria-label="Type of location"></select></div>
   <div class="mapSelector"><button id="prLife" aria-label="Previous observation">‹</button><select id="whichLife" aria-label="Anonymous observation"></select><button id="nxLife" aria-label="Next observation">›</button></div>
   <div class="dayDatum" id="lifeInfo"></div>
   <div class="lifeActions" id="lifeChoices"></div><div class="lifeActions"><button id="lifeLand">Map landing estimates ↗</button></div><div id="lifeOptions">
   <label><input type="checkbox" id="lifeEnabled"> Show anonymous figures in 3D</label>
   <label><input type="checkbox" id="lifeKeep"> Keep estimated resting positions</label>
   <label><input type="checkbox" id="lifePath"> Show estimated path and variations</label>
   <label><input type="checkbox" id="lifeOnly"> Show selected record alone</label></div>
   <p id="lifeExplanation" class="quiet">The index has 100 North Tower fall entries, three South Tower entries and a separate climbing observation. The surviving records are incomplete. These groups overlap with the final victim totals.</p>
   <div class="dayLinks">`+link('docs/people.html','How positions are estimated')+link('data/anonymous-observations.csv','All 104 records')+link('data/sightline-variants.csv','WPIX test')+'</div>'
 }
 function sources(){
  return '<h3>Lives lost</h3><p>'+link('https://www.911memorial.org/public-programs-faqs','National September 11 Memorial & Museum')+' gives the final totals. Its '+link('https://www.911memorial.org/sites/default/files/inline-files/ALA-Poster-Final-20211220-SR.pdf#page=3','event timeline')+' separates passengers and crew.</p>'+
   '<h3>When people exited</h3><p>NCSTAR 1-7 '+link(source+105,'Table 4-1')+' gives approximate populations and survivor counts. '+link(source+106,'Table 4-2')+' describes the considerable uncertainty. We read the plotted points in '+link(source+164,'Figure 10-2')+' at five-minute intervals. The curves interpolate between them, including a conservative 40% South Tower anchor at impact based on '+link(source+163,'section 10.1')+'. The final survey bins end at each collapse in this replay.</p>'+
   '<p>'+link(source+158,'Table 9-2')+' classifies fatalities by likely location. The reported ranges refer to the original study. They are independent of the simulated paths.</p>'+
   '<h3>Position records</h3><p>'+link(report+'101359#page=227','North Tower · Appendix M')+' lists observations from still images and video. '+link(report+'101356#page=314','Section on window 94-433')+' distinguishes the climb from a witnessed fall. The South Tower entries use '+[32,44,50].map((a,i)=>link(report+'101030#page='+a,['09:24:06','09:31:07','09:38:18'][i])).join(', ')+'.</p>'+
   '<p>These times describe observations. Only a subset locates an opening, and the reported time need not be the moment a person left it. IDs refer only to records. The view does not infer identity or intent.</p>'+
   '<div class="dayLinks">'+link('docs/people.html','Assumptions, checks and limitations')+'</div>'
 }
 function bindRecords(){
  $('lifeLand').onclick=()=>player.landings.open(selected?.kind==='fall'?selected.key:'falls');
  const towerBox=$('whichTower'),sideBox=$('whichFace'),filter=$('whichScope'),sel=$('whichLife');
  let choices=[];
  const select=(el,opts,val)=>el.innerHTML=Object.entries(opts).map(([v,k])=>option(v,k,val===v)).join('');
  select(towerBox,{all:'Both towers','1':'North Tower','2':'South Tower'},mode);
  select(sideBox,{'*':'All faces',...face},side);
  select(filter,{'*':'All records',model:'3D path',area:'Area only',climb:'Climb'},scope);
  const flags={lifeEnabled:'people',lifeKeep:'keepFigures',lifePath:'showCourse',lifeOnly:'peopleOnly'};
  for(const [id,k] of Object.entries(flags)){
   const b=$(id);b.checked=o[k];b.onchange=()=>{o[k]=b.checked;if(k==='people'&&!o[k])cancel();player.request()}
  }
  function detail(){
   const r=selected,f=guess(r,o),info=$('lifeInfo'),actions=$('lifeChoices');
   const where=r.w===1?'Appendix M · p. '+(734+r.page):'Chapter 9 · p. '+(294+r.page);
   let extra=r.tag==='pix'?' The test assumes an east coordinate of 28 m and follows WP01 for 40 frames. Its estimated start lies near F105. The sensitivity study spans F104.6–106.6.':'';
   let basis=f?f.climb?'The replay interpolates between levels. It stops at the last report.':'A dashed line shows one possible path. The outer lines vary release and drag assumptions. The resting figure marks a scenario, with no evidence of the final location.':'No precise path can be assigned. A guide locates the reported part of the face.';
   info.innerHTML='<div class="lifeLine"><b>'+r.key+' · '+tower(r.w)+' Tower</b><span>'+(sel.selectedIndex+1)+' of '+choices.length+'</span></div>'+
    '<h3>'+hm(r.t)+' · '+face[r.face]+' face · '+esc(r.label)+'</h3><p>'+esc([r.note,extra].filter(Boolean).join(' '))+'</p>'+
    '<p>'+basis+'</p><div class="dayLinks">'+link(reference(r),where)+(r.tag==='climb'?link(report+'101356#page=314','Narrative'):'')+'</div>';
   actions.replaceChildren();
   function button(text,action,primary=false){
    let b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;
    if(primary)b.className='primary';actions.append(b)
   }
   const visit=(what)=>()=>{let pos=$('lifeKeep').checked;choose(r,what,o.wpAssumption);if(!['rest','back','watch'].includes(what))o.keepFigures=pos};
   button(f?'Open start in 3D':'View area in 3D',visit('start'),true);
   if(f){
    button('Trace back',visit('back'));button('Follow forward',visit('watch'));
    button(f.climb?'Last report':'Resting estimate',visit('rest'));
    button('Full path',visit('all'));
    if(r.tag==='south2')button('At floor 76',visit('flight'))
   }
   if(r.tag==='pix'){
    button('Test WPIX path',()=>choose(r,'observed',true),!f);
    button('Compare sightlines',()=>{$('modal').close();clear();player.motion.jump('WP01')});
    if(f)button('Remove assumption',()=>{o.wpAssumption=false;detail();player.request()})
   }
   if(r.tag!=='pix')button('Keep current time',()=>{
    $('modal').close();player.pause();cancel();o.personIndex=r.idx;o.people=true;player.camera('custom',lens(r,o,s.t));player.request()
   })
  }
  function fill(first=false){
   choices=rows.filter(r=>(mode==='all'||r.w===+mode)&&(side==='*'||r.face===side)&&
    (scope==='*'||scope==='climb'&&r.kind==='climb'||scope==='model'&&r.draw||scope==='area'&&!r.draw));
   if(!choices.length||first&&!choices.includes(selected)){
    mode='all';side=scope='*';towerBox.value=mode;sideBox.value=side;filter.value=scope;choices=rows.slice()
   }
   if(!choices.includes(selected))selected=choices[0];
   sel.innerHTML=choices.map(r=>option(r.key,label(r),r===selected)).join('');
   detail()
  }
  towerBox.onchange=()=>{mode=towerBox.value;fill()};
  sideBox.onchange=()=>{side=sideBox.value;fill()};
  filter.onchange=()=>{scope=filter.value;fill()};
  sel.onchange=()=>{selected=byID[sel.value];detail()};
  function step(d){sel.selectedIndex=(sel.selectedIndex+d+choices.length)%choices.length;sel.onchange()}
  $('prLife').onclick=()=>step(-1);$('nxLife').onclick=()=>step(1);
  fill(true)
 }
 function open(page='counts'){
  player.pause();
  if(page==='records')selected=active(o)||near(s.t)||selected;
  const nav=Object.entries({counts:'Live counts',records:'3D records',sources:'Sources'}).map(([k,v])=>'<button data-life="'+k+'" aria-pressed="'+(page===k)+'">'+v+'</button>').join('');
  dialog('People and evacuation','<div class="dayTabs lifeTabs" role="group" aria-label="People">'+nav+'</div><div class="dayPage lifePage">'+(page==='counts'?countsPage():page==='records'?recordsPage():sources())+'</div>',el=>{
   all('[data-life]',el).forEach(b=>b.onclick=()=>open(b.dataset.life));
   if(page==='counts'){
    $('pinPeople').onclick=()=>{$('modal').close();if(player.egress?.enabled)player.egress.close();expand(true)};
    $('toEvac').onclick=()=>{$('modal').close();player.workspace('population')};
    $('toRecords').onclick=()=>open('records')
   }else if(page==='records')bindRecords()
  })
 }
 return {restore,before,after,open,cancel,choose,clear}
}
U.peopleControls=peopleControls
})(SiteStudy);
