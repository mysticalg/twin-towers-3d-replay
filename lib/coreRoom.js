/* Clock, keyboard and pointer controls for the standalone study. */
((U)=>{
'use strict';
const {S,clock,A1,C1,C2,clamp,coreSections:A}=U;
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search);
const button=(label,act)=>{const b=document.createElement('button');b.textContent=label;b.addEventListener('click',act);return b};
let lens;
try{lens=U.coreLens.create($('view'))}catch(error){
 $('failure').hidden=false;$('failure').textContent='This 3D view needs WebGL. You can still open the sources and download the column assignments.';
 $('guide').onclick=()=>$('notes').showModal();console.error(error);return
}
const all=A.samples,defaultSteel=['','HH','C-88a'],match=A.byName.get(q.get('sample'));
let w=match?.tower||(+q.get('w')===1?1:2),mode=['fit','puffs','base','breakup'].includes(q.get('mode'))?q.get('mode'):'fit';
let name=match?.sample||defaultSteel[w],col=match?.column||0;
let puff=CORE_OUTLETS.find(p=>p.w===w&&q.get('puff')===p.key)||CORE_OUTLETS.find(p=>p.w===w);
let sceneCam=[],ew=0,eh=0,elapsed=0,direction=0,then=0,stamp=0,paused=false,frame=0;
let length=6,start=0,stop=6,marks=[],current,drag=null,wasWhole=false;
const minS=2.4;
const names={arm:'Outward arm',upper:'Upper section',lower:'Lower section',bright:'Bright piece',dark:'Dark piece'};
const requested=A.released.find(a=>a.id===q.get('track'));
let follow=requested?.id||(match&&mode==='breakup'?'steel':'');
const watching=()=>mode==='breakup'&&follow==='steel';
let flight=null;
function followSteel(key){
 name=key;follow='steel';enter('breakup')
}
const trace=()=>mode==='breakup'?A.released.find(a=>a.id===follow):null;
const marked=a=>a.id==='arm'?'Contour fit':'Image fit';
const foot=()=>mode==='base';
let buried=false;
const B=U.coreBasement,basement=()=>foot()&&$('below').checked;
function sectionOnly(only){
 buried=only;$('context').checked=false;$('below').checked=true;
 if(only){transport(0);col=0;$('solo').checked=false}
 refresh();orient();engrave();changed()
}
function changeSurface(flag){
 buried=false;
 $('context').checked=flag;$('below').checked=!flag;
 changed()
}
function foundationView(rewind=false){
 const south=w===2;
 col=south?1001:0;transport(0);$('solo').checked=south;
 changeSurface(false);$('below').checked=south;
 setTime(south?34:40,true);orient();refresh();
 if(rewind)playFrom(stop,-1)
}
function baseSite(){
 col=0;transport(0);$('solo').checked=false;changeSurface(true);
 setTime(stop,true);refresh();orient();changed()
}
function lowerTurn(){
 col=0;$('solo').checked=false;changeSurface(false);
 setTime(w===1?27.95:22.96,true);orient();refresh();$('pace').value='.5';transport(1)
}
function baseDetails(){
 const south=w===2;
 const related=[...S.cores[w]].sort((a,b)=>(south?Number(b[0]===1001)-Number(a[0]===1001):0)||a[0]-b[0]);
 const low=basement(),plan=B.build(w),wall=plan.axes.filter(a=>!a.core);
 const sel=low&&col?plan.index[col]:null;
 const entries=[[0,low?'All columns · core and perimeter':'All 47 column lines'],...related.map(([n])=>[n,n===1001&&south?'1001B · Last Column':'Column '+n])];
 if(low)for(const a of wall)entries.push([a.id,a.side+' wall · '+a.id+(a.gap?' · transfer':'')]);
 $('recordLabel').textContent=low?'Select a basement column':'Column line at the base';
 $('subject').textContent=south?'The South Tower foundations':'Inside the standing wall';
 $('note').textContent=south?
  'The museum identifies the 36 ft Last Column as part of 1001B. It stood on bedrock under the debris. The depth and the motion of the steel above are estimates.':
  'Photographs show upright posts and short runs of framing inside the perimeter. Gold marks the estimated cluster. The individual columns and the time they separated are uncertain.';
 $('extra').textContent=south?'Approximate depth':'Estimated members';
 facts(south?[['Recorded length','10.97 m'],['Grid line','1001'],['Depth','≈ 21 m']]:
  [['Site reference','17 Sep'],['Position','Approx.'],['Joints','Unknown']]);
 const tours=[button('Play low turn',lowerTurn),button(south?'1001B':'Posts',()=>foundationView())];
 if(low){
  const isWall=sel&&!sel.core;
  const transfer=sel&&(sel.pair||sel.gap);
  if(buried||isWall||transfer||!col){
   $('subject').textContent=sel?(isWall?sel.side+' wall · '+col:sel.pair?'Transfer PT'+col:'Core column '+col):'From the lobby to the foundations';
   $('note').textContent=sel?(sel.pair?'Two support posts carry this line over the rail corridor. Its lower chord is at elevation '+sel.pair[1]+' ft. '+($('solo').checked?'Both supporting posts are shown.':'Select Only this line to see the complete transfer.'):sel.gap?'This column ends at a transfer above the opening. Loads pass to the two flanking columns, '+sel.gap[0]+' and '+sel.gap[1]+'.':sel.last?'Gold marks the 36 ft section of 1001B identified by the museum. The rest of the basement shows the original frame.':isWall?'This perimeter post reaches the foundation level. The cross section and bearing details are approximate.':'This core line continues to the foundation. The drawing shows the original layout of the supports.'):
    south?'Eleven perimeter lines end above openings. Four core lines divide into pairs of supports over the rail corridor. The design stays visible as the clock advances.':'All 47 core lines and 84 perimeter posts continue down to the foundations. The basement stays visible as a reference during playback.';
   $('extra').textContent=$('solo').checked&&sel?.gap?'Blue · bearing posts':south&&!$('solo').checked?'Peach · transfer frames':'Basement · design';
   facts(transfer?[['Upper line',col],['Supports',sel.pair?'S + N':sel.gap[0]+' / '+sel.gap[1]],['Elevation', (sel.pair?sel.pair[0]:'≈ '+sel.gap[2])+' ft']]:
    [['Core lines','47'],['Wall bases',south?'73':'84'],['Core bases',String(plan.base.filter(l=>plan.index[l.owner].core).length)]])
  }
  if(south)tours.push(button('PT507',()=>{buried=true;transport(0);$('solo').checked=true;chooseColumn(507)}));
  tours.push(button('All columns',()=>{col=0;$('solo').checked=false;refresh();orient();engrave();changed()}))
 }
 let links=source('docs/basement.html','Basement drawings and column list')+source('docs/core-base.html'+(south?'#south':'#north'),'Compare the photographs');
 links+=south?source('https://collection.911memorial.org/Detail/objects/6760','Last Column · Museum')+source('https://tile.loc.gov/storage-services/master/pnp/habshaer/ny/ny2000/ny2014/data/ny2014cap.pdf#page=4','HABS photos 51 and 52'):
  source('https://commons.wikimedia.org/wiki/File:September_17_2001_Ground_Zero_01.jpg','U.S. Navy · 17 September')+source('https://www.fema.gov/pdf/library/fema403_ch4.pdf#page=8','FEMA · WTC 6');
 links+=source('index.html#ground=site&building='+(south?'south':'north'),'Open Ground Zero');
 return {entries,tours,links,value:col}
}
const limit=()=>w===1?40:34,face=p=>p.face==='N'?'North':'West';
const idHeader=()=>w===1?'North Tower':'South Tower';
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const fit=()=>mode==='fit',dust=()=>mode==='puffs',baseCase=()=>w===1?'A':'C';
const pick=()=>A.byName.get(name),row=id=>{
 const a=S.cores[w].find(r=>r[0]===id);if(a)return a;
 const p=foot()&&B.build(w).index[id];return p&&[p.id,p.x0,p.y0]
};
const world=id=>{const a=row(id);return [a[1]+S.centre[w][0],a[2]+S.centre[w][1]]};
const systemSamples=()=>all.filter(r=>r.tower===w);
const related=()=>all.filter(s=>A.sampleOn(s,name));
const pair=()=>pick().joint?'C-88a + C-88b':name;
const side=(n,a,b)=>Math.abs(n).toFixed(1)+' m '+(n<0?a:b);
const set=(id,value)=>$(id).setAttribute('aria-pressed',value);
const fill=(id,items)=>$(id).replaceChildren(...items);
const keyTitle=s=>s.sample+'  ·  '+s.column+'  ·  F'+s.from_floor+'–'+s.to_floor;
const openings={eastLobe:'East lobe',westLobe:'West lobe',short:'Short trace',high:'Upper trace',low:'Lower trace',north:'F75 outlet',northJet:'F57 outlet',westJet:'F54 outlet',S04:'S04'};
const result=(key,val)=>'<div><span>'+key+'</span><b>'+val+'</b></div>';
const source=(url,label)=>'<a href="'+url+'" target="_blank" rel="noopener">'+label+' ↗</a>';
const facts=items=>$('facts').innerHTML=items.map(a=>result(...a)).join('');
function projected(){
 const p=world(col),k=puff.face==='N'?0:1,j=1-k;
 return {p:[...p,puff.pos[2]],delta:Math.abs(p[k]-puff.pos[k]),depth:Math.abs(p[j]-puff.pos[j])}
}
function engrave(){
 const v=new URLSearchParams({w,mode});
 if(fit()||watching())v.set('sample',name);else if(dust())v.set('puff',puff.key);
 if(trace())v.set('track',follow);
 if(foot()){
  if($('context').checked)v.set('site','1');
  v.set('below',$('below').checked?'1':'0');
  if(buried)v.set('section','basement');
  if($('solo').checked&&col)v.set('solo','1')
 }
 if(!fit()&&col)v.set('column',col);
 if(!fit())v.set('dt',elapsed.toFixed(3));
 try{history.replaceState(null,'','?'+v)}catch(e){}
}
function dimensions(){
 const measures=related();
 const low=Math.min(...measures.map(s=>s.model_low_m)),high=Math.max(...measures.map(s=>s.model_high_m));
 return {z:(low+high)*.5,span:high-low}
}
function orient(full=false){
 const [x,y]=S.centre[w],r=Math.min(1,ew/eh||1);
 wasWhole=full;
 if(full){sceneCam=[x,y,208,145,8,498];return}
 if(foot()){
  const u=w===1,alone=$('solo').checked,site=$('context').checked;
  if(buried&&col&&alone&&col!==1001){
   const f=B.build(w).index[col],az=f.core?106:([0,90,180,270][f.face]+14);
   sceneCam=[...world(col),-10.4,az,8,Math.max(28,18/r)]
  }else if(buried&&col&&alone&&u){
   sceneCam=[...world(col),-10.4,137,12,Math.max(28,18/r)]
  }else if(alone&&col===1001&&!u&&$('below').checked){
   sceneCam=[...world(1001),-15.84,137,12,Math.max(22,14/r)]
  }else if(buried)sceneCam=[x,y,-10,146,24,Math.max(70,99/r)];
  else if(alone&&col&&basement())sceneCam=[...world(col),4,132,13,Math.max(63,43/r)];
  else if(alone&&col)sceneCam=[...world(col),13,130,16,Math.max(68,53/r)];
  else if(site)sceneCam=[x,y+(u?9:-3),u?21:17,u?116:126,u?24:28,Math.max(75,98/r)];
  else if(basement())sceneCam=[x,y,6,u?131:137,17,Math.max(85,105/r)];
  else if(u&&elapsed>=37)sceneCam=[x,y,11,114,21,Math.max(43,54/r)];
  else sceneCam=[x,y,u?17:5,u?125:122,16,Math.max(u?66:82,75/r)]
 }else if(watching()){
  const {span,z}=dimensions();
  sceneCam=[...world(col),z,w===1?153:136,10,Math.max(3.8,span*2.15,span*1.94/r)]
 }else if(trace()){
  const a=trace();
  sceneCam=[...world(col),a.hi,w===1?18:125,7,Math.max(39,2.18*a.length,1.92*a.length/r)];
 }else if(fit()){
  const {z,span}=dimensions(),p=world(col),k=Math.min(5,span*.63)+1.76;
  sceneCam=[p[0]+k*.43,p[1],z,153,12,Math.max(5.2,span*1.75,(1.35*span+k*1.3)/r)];
 }else if(dust()){
  const a=projected().p,b=puff.pos;
  sceneCam=[(a[0]+b[0])*.5,(a[1]+b[1])*.5,a[2],puff.face==='N'?0:-90,0,Math.max(51,57/r)];
 }else{
  const z=elapsed<4?324:elapsed<9?251:184;
  sceneCam=[x,y,z,w===2?127:-26,elapsed<8?7:-3,Math.max(251,153/r)]
 }
}
function setTime(t,save=false){
 elapsed=clamp(t,start,stop);
 if(save)engrave();
 changed()
}
function transport(v){
 direction=v;
 if(direction===1&&elapsed>=stop-.0001)elapsed=start;
 if(direction===-1&&elapsed<=start+.0001)elapsed=stop;
 $('play').textContent=v?'Ⅱ Pause':fit()?'▶ Refit':'▶ Play';
 $('reverse').textContent=v===-1?'Ⅱ':'◀';
 $('reverse').setAttribute('aria-pressed',v===-1);
 then=0;if(!v)engrave();changed()
}
function playFrom(t,v=1){setTime(t);transport(v)}
function schedule(init){
 const tr=trace();
 // Model times refer to the fitted steel's carrier, never to a measured fall.
 const cut=flight&&Number.isFinite(flight.release)?flight.release:null;
 const end=cut!=null?Math.floor((cut+flight.touch-.55)*1000)*.001:limit();
 const steps=foot()?(w===1?
  [[-1,'Before'],[11.5,'Lower frame'],[28.45,'Low turn'],[31.3,'Spire'],[34.5,'Descent'],[40,'Remnant']]:
  [[-1,'Before'],[12.8,'Lower frame'],[22.96,'Uprights'],[24.128,'Low turn'],[26,'Descent'],[34,'Remnant']]):watching()?(cut==null?
  [[-1,'Original floor'],[0,'Onset'],[12,'Standing frame'],[25.5,'Spire'],[32.6,'Descent']]:
  [[-1,'Original floor'],[0,'Onset'],[cut,'Estimated break'],[cut+.92,'Free section'],[end,'Last model step']]):tr?[[Math.max(0,tr.start/30-1.8),'In frame'],[tr.start/30,'Turn'],[tr.firstMeasured/30,'First fit'],[tr.lastMeasured/30,'Last fit']]:fit()?[[0,'Recovered shape'],[3,'Unfold'],[6,'Original position']]:
 dust()?[[puff.keys[0][0],'First position'],[(puff.keys[0][0]+puff.keys.at(-1)[0])/2,'Spread'],[puff.keys.at(-1)[0],'Last position']]:
 w===2?[[-1,'Before'],[0,'Onset'],[5.9,'Separation'],[13,'Lower frame'],[23.22,'Uprights'],[25.85,'Final turn']]:
 [[-1,'Before'],[0,'Onset'],[4.48,'Separation'],[9.8,'Lower frame'],[21.4,'Spire'],[26.4,'Final turn']];
 marks=steps;
 start=tr?steps[0][0]:fit()?0:dust()?steps[0][0]:-1;stop=watching()?end:tr?tr.lastMeasured/30:fit()?6:dust()?steps.at(-1)[0]:limit();length=stop-start;
 $('pace').value=dust()?'.125':tr||foot()||watching()&&cut!=null?'.5':'1';
 $('scrub').max=Math.round(length*1000);
 fill('pills',steps.map(([t,l])=>button(l,()=>{
  transport(0);setTime(t,true);
  if((mode==='breakup'||foot())&&!wasWhole)orient();
 })));
 $('ticks').innerHTML=Array.from({length:41},(_,i)=>'<i class="'+(i%5?'':'big')+'" style="left:'+i*2.5+'%"></i>').join('');
 setTime(init==null?foot()?(w===1?40:24.128):watching()?(cut==null?20:Math.max(0,cut-1.4)):tr?stop:fit()?0:dust()?start:w===1?4.3:5.75:init)
}
function chooseColumn(id){
 if(!row(id))return;
 if(trace()||watching()){follow='';col=id;enter('breakup',elapsed);return}
 if(fit()){
  const entries=systemSamples().filter(s=>s.column===id);
  if(entries.length){
   const j=entries.indexOf(pick());
   name=entries[(j+1)%entries.length].sample;col=id;enter('fit');return
  }
  col=id;enter('breakup');return
 }
 col=id;
 if(dust()||foot())orient();
 refresh();engrave();changed()
}
function planMap(){
 let svg='<rect x="73" y="10" width="170" height="170" rx="2" stroke="#435f6b" fill="none"/>';
 const at=(x,y)=>[158+x*2.67,95-y*2.67];
 const basis=w===1?[20.04,12.78]:[12.78,20.04];
 const [a,b]=at(-basis[0],basis[1]);
 svg+='<rect x="'+a+'" y="'+b+'" width="'+2*basis[0]*2.67+'" height="'+2*basis[1]*2.67+'" fill="#243d47"/>';
 if(dust()){
  const [x,y]=at(puff.pos[0]-S.centre[w][0],puff.pos[1]-S.centre[w][1]),r=row(col);
  const [a,b]=at(r[1],r[2]);
  svg+='<path d="M'+x+','+y+'L'+a+','+b+'" stroke="#ffc679" stroke-width="1.7" stroke-dasharray="4 3"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="#ffd596"/>'
 }
 const low=basement();
 $('map').setAttribute('aria-label',low?'Plan of 47 core and 84 perimeter lines':'Plan of 47 core column lines');
 if(low)for(const q of B.build(w).axes){
  const [u,v]=at(q.x0,q.y0);
  if(q.pair){
   const [y0,y1]=q.seats.map(p=>at(q.x0,p[1]-S.centre[w][1])[1]);
   svg+='<path d="M'+u+','+y0+'V'+y1+'" stroke="#efab72" stroke-width="2" opacity=".72"/>';
   for(const j of [y0,y1])svg+='<circle cx="'+u+'" cy="'+j+'" r="2" fill="#efab72"/>'
  }
  if(q.core)continue;
  const tip=q.side+' wall '+q.id+(q.gap?' · transfer':'');
  const dots=q.gap?'#ffb681':'#9fbec8';
  svg+='<g data-id="'+q.id+'" role="button" tabindex="0" aria-label="'+tip+'"><title>'+tip+'</title><circle cx="'+u+'" cy="'+v+'" r="3.8" fill="transparent"/><circle class="dot" r="'+(q.id===col?3.7:2.1)+'" cx="'+u+'" cy="'+v+'" fill="'+(q.id===col?'#94f4dc':dots)+'"/></g>'
 }
 for(const [id,x,y]of S.cores[w]){
  const [u,v]=at(x,y),selected=id===col,has=systemSamples().some(s=>s.column===id);
  const tint=selected?'#94f4dc':low?(B.build(w).index[id].pair?'#efab72':w===2&&id===1001?'#ffde92':'#91adb6'):has?'#ffd393':'#91adb6';
  svg+='<g data-id="'+id+'" role="button" tabindex="0" aria-label="Column '+id+'"><title>Column '+id+(has?' · recovered steel':'')+'</title><circle r="5.4" cx="'+u+'" cy="'+v+'" fill="transparent"/><circle class="dot" r="'+(selected?4.05:has?3.16:2.22)+'" cx="'+u+'" cy="'+v+'" fill="'+tint+'"/></g>';
  if(selected){
   const end=u>158?263:54;
   svg+='<path d="M'+u+','+v+' L'+end+','+v+'" stroke="#8ee1d1" stroke-opacity=".6" pointer-events="none"/><text x="'+(end+(u>158?3:-3))+'" y="'+(v+4)+'" fill="#9ae5d4" font-size="13" font-weight="600" text-anchor="'+(u>158?'start':'end')+'">'+id+'</text>'
  }
 }
 $('map').innerHTML=svg;
 for(const a of $('map').querySelectorAll('[data-id]')){
  a.onclick=()=>chooseColumn(+a.dataset.id);
  a.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();chooseColumn(+a.dataset.id)}}
 }
}
function refresh(){
 if(!basement()){buried=false;if(col&&col<500)col=0}
 $('baseViews').hidden=!foot();
 set('basement',buried);set('siteFrame',$('context').checked);
 set('nearGrade',!buried&&!$('context').checked);
 set('north',w===1);set('south',w===2);
 for(const id of ['context','below'])$(id).parentNode.hidden=!foot();
 for(const m of ['fit','breakup','base','puffs'])set(m,m===mode);
 $('axis').textContent=col?'Column '+col:basement()?'Core and perimeter':'47 column lines';
 $('solo').disabled=!col;
 if(!col)$('solo').checked=false;
 let entries=[],value='',links='',tours=[];
 const ref='https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101015#page=';
 if(foot()){
  ({entries,value,tours,links}=baseDetails())
 }else if(fit()){
  const item=pick(),r=related(),range=dimensions();
  entries=systemSamples().map(s=>[s.sample,keyTitle(s)]);value=name;
  $('recordLabel').textContent='Recovered samples · '+entries.length;
  $('subject').textContent=pair()+' · '+(item.form==='box'?'Box column':'Wide flange');
  $('note').textContent=item.notes;
  const length=item.joint?'8 + 16 ft':item.length_ft==='full'?item.length_m.toFixed(2)+' m':item.length_ft+' ft';
  facts([['Original floors','F'+r[0].from_floor+'–'+r.at(-1).to_floor],['Recovered length',length],
   ['Plan offset',side(item.east_m,'W','E')+' / '+side(item.north_m,'S','N')] ]);
  links=source(item.reference,'Steel photograph · Fig. '+item.figure);
  if(item.detail)links+=source(item.detail,'Connection and damage details');
  tours=[button('Refit',()=>playFrom(0)),button('Show in tower',()=>{setTime(6);transport(0);$('solo').checked=false;$('cage').checked=true;orient(true)}),button('Follow piece',()=>followSteel(name))];
  $('extra').textContent='Dashed lines show the fit';
 }else if(dust()){
  const {delta,depth}=projected();
  entries=CORE_OUTLETS.filter(i=>i.w===w).map(j=>[j.key,face(j)+' face · F'+j.floor+' · '+openings[j.key]]);value=puff.key;
  $('recordLabel').textContent='Observed exterior trace';
  const hit=INSIDE.core[baseCase()].floors[puff.floor]?.[col]?.[0]===4;
  $('subject').textContent=face(puff)+' wall · floor '+puff.floor;
  $('note').textContent=(hit?'The initial impact model has a gap here on column '+col+'. ':'Column '+col+' has no modelled impact gap at this height. ')+
   'Rotate to compare the wall with the column axis. The dashed line measures their separation.';
  facts([['Side offset in view',delta<.1?'< 0.1 m':delta.toFixed(1)+' m'],['Depth behind wall',depth.toFixed(1)+' m'],['Impact case',baseCase()+' · '+(hit?'Gap':'No gap')]]);
  links=source(w===2?'data/four-puff-views.csv':'north/data/jet-interiors.csv','Wall trace data')+source(ref+(w===1?29:57),'NIST impact categories');
  tours=[button('Face view',()=>{orient();changed()}),button('Compare depth',()=>{orient();sceneCam[3]+=55;sceneCam[4]=24;sceneCam[5]=Math.max(76,90*eh/ew);changed()})];
  $('extra').textContent='Surface trace · exterior only';
 }else{
  const tr=trace();
  entries=[[0,'All 47 columns'],...(w===1?A.released.map(a=>[a.id,'Trace · '+names[a.id]]):[]),...systemSamples().map(a=>['steel:'+a.sample,'Follow · '+keyTitle(a)]),...S.cores[w].map(([id])=>[id,'Column '+id+(systemSamples().some(s=>s.column===id)?' · steel sample':'')])];value=tr?tr.id:watching()?'steel:'+name:col;
  $('recordLabel').textContent=w===1?'Track, recovered piece or column':'Recovered piece or column';
  $('subject').textContent='How the frame separates';
  $('note').textContent=w===1?'The roof shifts south. Lower sections remain upright as the upper frame descends. Five tracked outlines guide the late remnant.':'The upper frame leans east and south. Two upright features appear briefly through the dust. Their column numbers remain unknown.';
  const hit=(col?systemSamples().filter(s=>s.column===col):systemSamples()).length;
  facts([['Collapse onset',U.hm(clock[w].fail)+' EDT'],['Assigned samples',hit],['Break sequence','Estimated']]);
  links=source(w===1?'north/data/spire.csv':'data/south-uprights.csv','Recorded upright positions')+source('index.html#t='+(clock[w].fail+1)+'&view='+(w===2?'sTurn':'skyline'),'Open exterior replay');
  const finger=w===2?23.22:21.4;
  tours=[button('Whole core',()=>{orient(true);changed()}),button(w===2?'Uprights':'Spire',()=>{transport(0);setTime(finger,true);orient();sceneCam[2]=w===2?207:220;sceneCam[5]=Math.max(164,109*eh/ew)})];
  $('extra').textContent='Estimated breaks';
  if(watching()){
   const item=pick(),set=related(),moving=Number.isFinite(flight.release);
   $('subject').textContent=pair()+' · Column '+col;
   $('note').textContent=moving?'The original column and floor range come from the steel record. Motion and the timing of each bend are estimates. The path ends before contact.':
    'The selected length follows the standing section of column '+col+'. Its motion is estimated from the remnant. The recovered piece cannot be identified in the footage.';
   facts([['Original floors','F'+set[0].from_floor+'–'+set.at(-1).to_floor],['Length',flight.span.toFixed(2)+' m'],[moving?'Estimated break':'Estimated path',moving?'≈ +'+flight.release.toFixed(1)+' s':'Remnant']]);
   tours=[button('Trace back',()=>playFrom(stop,-1)),button('Whole core',()=>{orient(true);changed()}),button('Refit piece',()=>enter('fit',0))];
   links=source(item.reference,'Steel photograph · Fig. '+item.figure);
   if(item.detail)links+=source(item.detail,'Connection and damage details')
  }else if(tr){
   const a=tr;
   $('subject').textContent=names[a.id];
   $('note').textContent=a.id==='arm'?'The visible tip turns outward. Its first contour fit is at +13.17 s. The proposed column line, joint motion and earlier position are estimates.':'Play backwards to follow the visible edge toward a possible starting position. The fitted path ends at the first image measurement. The rest of the return is estimated.';
   facts([['Possible axis',a.column+' · F'+U.floorAt(1,a.lo)+'–'+a.floor],['Model length',a.length.toFixed(1)+' m'],['Frame support',a.supports.size+' ticks']]);
   tours=[button('Trace back',()=>playFrom(stop,-1)),button('Play forward',()=>playFrom(start,1))];
   links=source(a.id==='arm'?'north/data/remnants.json':'north/data/falling-sections.csv','Measured positions')+source('north/data/estimated-origins.csv','Candidate origins');
   if(a.id==='arm')links+=source('data/core-arm-check.csv','Three camera checks');
  }else if(w===1){
   links='<a href="core.html?w=1&mode=breakup&track=upper">Trace a section backwards →</a>'+links;
  }
 }
 $('record').replaceChildren(...entries.map(([v,t])=>new Option(t,v)));
 $('record').value=String(value);
 $('sources').innerHTML=links;
 $('solo').parentNode.lastChild.nodeValue=watching()?'Only this piece':basement()&&B.build(w).index[col]?.gap?'Only this bay':'Only this line';
 $('aqua').lastChild.nodeValue=dust()?'Column axis':col?'Selected line':'Column line';
 $('aqua').hidden=!col||watching()&&$('solo').checked;
 $('gold').lastChild.nodeValue=foot()?(w===1?'Estimated cluster':'1001B · 36 ft'):dust()?'Puff position':watching()?pair():'Recovered steel';
 $('gold').hidden=foot()?w===1?buried:w===2&&(!$('below').checked||$('solo').checked&&col!==1001):mode==='breakup'&&!systemSamples().some(s=>!col||s.column===col);
 fill('tours',tours);planMap()
}
function enter(next,init=null,restore=false){
 mode=next;
 if(mode!=='breakup'||w===2&&follow!=='steel')follow='';
 flight=null;
 if(watching()){
  col=pick().column;
  flight=lens.sets[w].getModel(baseCase(),true).parts.find(p=>A.sampleOn(p.sample,name));
  if(!flight)follow=''
 }
 if(trace())col=trace().column;
 if(fit())col=pick().column;
 if(dust())col=puff.axis;
 const deep=foot()&&restore;
 $('context').checked=deep&&q.get('site')==='1';
 buried=deep&&q.get('section')==='basement'&&!$('context').checked;
 $('below').checked=foot()&&!$('context').checked&&(buried||!deep||q.get('below')!=='0');
 if(!foot()&&col<500)col=0;
 $('solo').checked=fit()||deep&&!$('context').checked&&!!col&&q.get('solo')==='1';$('cage').checked=!fit();$('ties').checked=!fit();$('braces').checked=!fit();
 schedule(init);refresh();orient();transport(0);
}
function setTower(tower){
 if(tower===w)return;
 const hold=buried,site=$('context').checked;
 w=tower;name=defaultSteel[w];col=0;
 puff=CORE_OUTLETS.find(j=>j.w===w);enter(mode);
 if(foot()&&hold)sectionOnly(true);
 else if(foot()&&site)baseSite()
}
function explain(where,text,hot,dx,dy,onClick){
 if(!where)return;
 const [x,y]=lens.project(where);if(x<0||x>ew||y<0||y>eh)return;
 const b=button(text,onClick||(()=>{sceneCam[0]=where[0];sceneCam[1]=where[1];sceneCam[2]=where[2];sceneCam[5]=Math.max(minS,sceneCam[5]*.62);changed()}));
 b.className='badge'+(hot?' hot':'');$('labels').append(b);
 const w0=b.offsetWidth,h0=b.offsetHeight;
 const x0=clamp(x+dx-(dx<0?w0:0),7,ew-w0-9),y0=clamp(y+dy-h0*.5,61,eh-h0-35);
 b.style.left=x0+'px';b.style.top=y0+'px';
 const c=hot?'#ffd28d':'#9debd7',u=x0+(x<x0?0:w0),v=y0+h0*.5;
 const sx=u>x?-1:1;
 $('leaders').insertAdjacentHTML('beforeend','<path d="M'+u+','+v+'h'+(sx*16)+' L'+x+','+y+'" stroke="'+c+'"/><circle cx="'+x+'" cy="'+y+'" r="3.1" fill="'+c+'"/>')
}
function annotations(s){
 $('labels').replaceChildren();$('leaders').replaceChildren();
 if(!$('tag').checked)return;
 const d=Math.min(129,ew*.17);
 if(foot()){
  const last=s.states.last;
  if(last)explain(last[1],'1001B · Last Column',true,d,-27,()=>foundationView());
  if(basement()){
   const info=s.states.basement;
   if(col&&!(last&&col===1001)&&info?.focus){
    const sel=info.data.index[col];
    explain(info.focus,sel.pair?'PT'+col:sel.gap?'Transfer · '+col:'Column '+col,false,-d,32)
   }else if(!col&&buried&&info){
    if(w===2)explain(info.data.index[707].apex,'PT707',false,-d,-39,()=>chooseColumn(707));
    const c=info.data.index[w===1?330:441];
    explain([c.x,c.y,B.z(242)],'Foundation · EL 242',false,d,32)
   }
   if(buried||col)return
  }
  if(w===1&&!col&&elapsed>=12){
   const apex=A.follows(s.states,704,23.44);
   explain(apex,'Estimated posts',true,-d,-28,()=>foundationView())
  }
  if(col&&!(last&&col===1001)){
   const p=A.follows(s.states,col,Math.min(A.baseTop(w,col)||15,22)-.12);
   if(p)explain(p,'Line '+col,false,-d,34)
  }
  return
 }
 if(watching()){
  const at=s.weld||s.states.focus;
  if(at)explain(at,pair()+(s.weld?' · intact weld':''),true,d,27,()=>{orient();changed()});
  return
 }
 if(fit()){
  const a=s.states.legs;if(!a)return;
  const point=s.weld||a[Math.floor(a.length/2)].a;
  if(wasWhole){
   explain(point,pair()+' · F'+pick().from_floor,true,d,-19,()=>{orient();changed()});return
  }
  explain(point,s.weld?'F80 · Intact weld':pair(),true,d,27);
  if(elapsed<5.1)explain(s.high,'Column '+col,false,-d,-10);
  else explain(a.at(-1).b,'Column '+col,false,-d,-12);
  return
 }
 if(dust()){
  const p=U.curve(elapsed,puff.keys),[u,v]=lens.project(p),ref=projected();
  const path=puff.keys.filter(k=>k[0]<elapsed).map(k=>lens.project(k.slice(1,4)));
  const points=[lens.project(puff.pos),...path,[u,v]];
  $('leaders').innerHTML='<path d="'+points.map(([x,y],j)=>(j?'L':'M')+x+','+y).join('')+'" stroke="#ffd28d" opacity=".75"/><circle cx="'+u+'" cy="'+v+'" r="'+clamp(eh*p[3]/sceneCam[5],5,48)+'" stroke="#ffd18a" stroke-width="1.6" fill="#ffbc6c47"/>';
  explain(p,'F'+puff.floor+' · Wall trace',true,d,-68);
  explain(ref.p,'Axis '+col,false,-d,64);
  return
 }
 if(trace()&&s.states.traces[follow]){
  const a=s.states.traces[follow];
  explain(a.b,names[follow],false,-d,-41);
  if(trace().long)explain(a.a,elapsed<trace().free/30?'Lower seat':'Lower end',true,d,28);
  return
 }
 if(s.focus&&col&&!dust()){explain(s.focus,'Column '+col,false,d,-40);return}
 if(elapsed>16&&w===1&&elapsed<30){
  const tick=elapsed*30;
  explain(Spire.tip(U.beams,501,tick),'Tracked tip',false,-d,-26);
  explain(Spire.tip(U.beams,504,tick),'Side prong',false,d,31)
 }else if(w===2&&elapsed>=23.023&&elapsed<=24.8248){
  const p=id=>s.plan.index[id];
  for(const [id,lbl,x,y]of [[905,'Upright A',-d,-25],[908,'Upright B',d,33]]){
   if(id===908&&elapsed>24.3243)continue;
   const a=A.follows(s.states,id,id===905?221.7:207.4);
   if(a)explain(a,lbl,false,x,y)
  }
 }else{
  const v=U.pose(w,elapsed);
  if(elapsed<7)explain(v.roof.toArray(),'Upper frame',false,d,-18);
  const h=w===1?U.S.z[1][93]:U.S.z[2][80];
  const id=w===1?603:801,p=A.follows(s.states,id,h);
  if(p&&elapsed<7)explain(p,w===1?'C-80':'C-88a + b',true,-d,34,()=>{name=w===1?'C-80':'C-88a';enter('fit')})
 }
}
function paint(){
 if(!ew||!eh)return;
 const opts={selected:fit()||watching()?name:'',column:watching()&&$('solo').checked?0:col,solo:$('solo').checked,braces:$('braces').checked,ties:$('ties').checked,cage:$('cage').checked,
  fit:fit()?U.smooth(0,6,elapsed):null,tint:!dust(),scenario:fit()?'':baseCase(),tip:!trace()&&!watching(),track:(!!trace()||watching())&&!wasWhole};
 if(foot())Object.assign(opts,{feet:true,buried,below:$('below').checked,context:$('context').checked,tint:false,tip:false});
 if(dust())opts.reference={id:col,from:puff.pos,z:puff.pos[2]};
 const t=fit()?0:elapsed;
 current=lens.draw(w,t,opts,sceneCam);
 $('topline').textContent=fit()?idHeader()+' · '+pair():idHeader()+' · '+U.hm(clock[w].fail+t,true);
 $('caption').textContent=fit()?(elapsed>=5.99?'Original position · model fit':elapsed<=.01?'Recovered shape · estimated bend':'Unfolding onto column '+col):
  foot()?(buried?'Basement · original design':$('context').checked?'Site debris · estimated':basement()?'Above · estimated motion   /   Below · original design':'Lower frame · estimated motion'):watching()?pair()+' · Estimated motion':dust()?'F'+puff.floor+' · Measured exterior path':'Section motion · estimated';
 if(trace()){
  const a=current.states.traces[follow];
  $('caption').textContent=names[follow]+' · '+(a?.measured?marked(trace()):elapsed*30<trace().firstMeasured?'Before first fit · estimated':'Between fits · estimated');
  $('extra').textContent=a?.measured?'Outline fit · joints estimated':'Estimated motion';
 }
 $('scrub').value=Math.round((elapsed-start)*1000);
 $('clock').textContent=fit()?Math.round(100*opts.fit)+'% fitted':U.signed(elapsed,2);
 for(let i=0;i<marks.length;i++)$('pills').children[i].setAttribute('aria-pressed',elapsed>=marks[i][0]&&(!marks[i+1]||elapsed<marks[i+1][0]));
 annotations(current)
}
function animate(ts){
 frame=0;
 if(document.hidden)return;
 if(direction){
  if(then&&ts-then<1000/31){changed();return}
  const step=then?clamp((ts-then)/1000,0,.12):0;
  then=ts;
  elapsed=clamp(elapsed+step*direction*+$('pace').value,start,stop);
  if(direction>0&&elapsed>=stop||direction<0&&elapsed<=start)transport(0)
 }
 paint();
 if(direction)changed()
}
function changed(){if(!frame&&!document.hidden)frame=requestAnimationFrame(animate)}
function resize(){
 const first=!ew;ew=$('scene').clientWidth;eh=$('scene').clientHeight;
 if(!ew||!eh)return;
 lens.resize(ew,eh,Math.min(devicePixelRatio||1,1.5,Math.sqrt(3000000/(ew*eh))));
 if(first||!drag)orient(wasWhole);
 changed()
}
$('view').onpointerdown=e=>{
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:sceneCam.slice(),pan:e.shiftKey||e.button===2};
 e.currentTarget.setPointerCapture(e.pointerId)
};
$('view').oncontextmenu=e=>e.preventDefault();
$('view').onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 const p=drag.last;
 if(drag.pan){
  const u=p[5]/eh,a=p[3]*U.rad,b=p[4]*U.rad;
  sceneCam[0]=p[0]+(dx*Math.cos(a)-dy*Math.sin(a)*Math.sin(b))*u;
  sceneCam[1]=p[1]-(dx*Math.sin(a)+dy*Math.cos(a)*Math.sin(b))*u;
  sceneCam[2]=p[2]+dy*Math.cos(b)*u
 }else{
  sceneCam[3]=p[3]+dx*.33;sceneCam[4]=clamp(p[4]+dy*.27,-89.89,89.89)
 }
 changed()
};
$('view').onpointercancel=()=>{drag=null};
$('view').onpointerup=e=>{
 const a=drag;drag=null;
 if(!a||a.pan||!basement()||Math.hypot(a.x-e.clientX,a.y-e.clientY)>4)return;
 const r=$('view').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 let best=10,pick=0,depth=Infinity;
 for(const [id,a,b]of current?.states.basement?.legHits||[]){
  const [u,v,k]=lens.project(a),[s,t,l]=lens.project(b);
  const dx=s-u,dy=t-v,f=clamp(((x-u)*dx+(y-v)*dy)/Math.max(.001,dx*dx+dy*dy),0,1);
  const gap=Math.hypot(x-u-f*dx,y-v-f*dy),z=k+f*(l-k);
  if(gap<best-.25||Math.abs(gap-best)<.25&&z<depth){pick=id;best=gap;depth=z}
 }
 if(pick)chooseColumn(pick)
};
$('basement').onclick=()=>sectionOnly(true);
$('nearGrade').onclick=()=>sectionOnly(false);
$('siteFrame').onclick=baseSite;
function zoom(f){sceneCam[5]=clamp(sceneCam[5]*f,minS,790);changed()}
$('view').addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(.0015*clamp(e.deltaY,-300,300)))},{passive:false});
$('in').onclick=()=>zoom(.74);$('out').onclick=()=>zoom(1/.74);
$('home').onclick=()=>{orient();changed()};
$('plan').onclick=()=>{sceneCam[3]=180;sceneCam[4]=89.95;sceneCam[5]=Math.max(80,79*eh/ew);changed()};
$('front').onclick=()=>{sceneCam[3]=dust()?(puff.face==='N'?0:-90):180;sceneCam[4]=0;changed()};
$('south').onclick=()=>setTower(2);$('north').onclick=()=>setTower(1);
for(const m of ['fit','breakup','base','puffs'])$(m).onclick=()=>{
 const transfer=(foot()&&m==='breakup')||(mode==='breakup'&&m==='base');
 if(m==='breakup'||m==='base'){follow='';col=0}
 enter(m,transfer?elapsed:null)
};
$('record').onchange=()=>{
 const k=$('record').value;
 if(fit()){name=k;enter(mode)}
 else if(dust()){puff=CORE_OUTLETS.find(p=>p.key===k);enter(mode)}
 else if(k.startsWith('steel:'))followSteel(k.slice(6));
 else if(names[k]){follow=k;enter(mode)}
 else if(trace()||watching()){follow='';col=+k;enter(mode,elapsed)}
 else{col=+k;refresh();if(foot())orient();engrave();changed()}
};
$('guide').onclick=()=>{paused=direction;transport(0);$('notes').showModal()};
$('notes').onclose=()=>{if(paused)transport(paused)};
$('scrub').oninput=()=>{if(direction)transport(0);setTime(start+Number($('scrub').value)*.001)};
$('scrub').onchange=engrave;
$('reverse').onclick=()=>transport(direction===-1?0:-1);$('play').onclick=()=>transport(direction?0:1);
for(const el of ['tag','ties','braces','cage'])$(el).onchange=changed;
$('solo').onchange=()=>{
 $('aqua').hidden=!col||watching()&&$('solo').checked;
 if(foot()){if($('solo').checked)$('context').checked=false;refresh();orient();engrave()}changed()
};
for(const id of ['below','context'])$(id).onchange=()=>{
 if($(id).checked){
  $(id==='below'?'context':'below').checked=false;
  if(id==='context'){$('solo').checked=false;buried=false}
 }
 refresh();orient();engrave();changed()
};
document.addEventListener('visibilitychange',()=>{then=0;if(!document.hidden)changed()});
document.addEventListener('keydown',e=>{
 if($('notes').open||e.target.matches('input,button,select,[role=button]'))return;
 if(e.code==='Space'){e.preventDefault();transport(direction?0:1)}
 else if(['ArrowRight','ArrowLeft','Comma','Period'].includes(e.code)){
  e.preventDefault();transport(0);
  setTime(elapsed+(['ArrowRight','Period'].includes(e.code)?1:-1)*(e.shiftKey?.5:1/60),true)
 }
});
if(!fit()&&q.has('column')&&row(+q.get('column')))col=+q.get('column');
resize();enter(mode,q.has('dt')&&Number.isFinite(+q.get('dt'))?+q.get('dt'):null,true);
if(dust()&&q.has('column')&&row(+q.get('column')))chooseColumn(+q.get('column'));
new ResizeObserver(resize).observe($('scene'))
})(SiteStudy);
