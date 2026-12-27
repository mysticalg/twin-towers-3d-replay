/* NCSTAR 1-5A observation strips, 1-5F fire contours and 1-2B impact calculations.
   Times are on the study clock. Floor axes are plan north and plan east. */
((U)=>{
'use strict';
const {T,S,H,clock,faceNames,mn,mx,mix,clamp,hm,wall}=U;
const {at,sources,bayIndex,win,url}=U.openings;
const $=id=>document.getElementById(id),str=(id,s)=>{let el=$(id);if(el&&el.textContent!==s)el.textContent=s};
const fieldCache=new Map(),slabCache=new Map(),planCache=new Map();
const sides=['North','East','South','West'],ids=['WTC 1','WTC 2'];
const alt=c=>({A:'B',B:'A',C:'D',D:'C'})[c];
const full=c=>'Case '+c+' · '+('AC'.includes(c)?'base':'more severe');
const kinds=['Unlisted','Light','Moderate','Heavy','Severed'];
const cols=['#d3dedc','#60cab5','#d5b766','#fc883e','#ff514e'];
const lights=['Glazing shown','Open / broken','Spot fire','Fire inside','External flame','Obscured'];
const smoke=['No smoke marked','Heavy smoke','Light smoke','—','—','Obscured','Impact region'];
const FC=['#879a9f','#344d5e','#ffde6d','#ff963b','#ff5353','#517392'],SC=['#4d6169','#141a25','#cad4d2','','','#517392','#927468'];
const hot=['Cool','Lower','Middle','Warm','Hot','Hottest band'];
const gridSize=H*2,steps=INTERIOR.n;
const nist=(p,i)=>'https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id='+p+'#page='+i;
const link=(u,text)=>'<a href="'+u+'" target="_blank" rel="noopener">'+text+'</a>';
const tag=(c,s)=>'<span class="fiKey"><i style="background:'+c+'"></i>'+s+'</span>';
const inMap=(v,w)=>w===1?v>=92&&v<=99:v>=78&&v<=83;
const levels=[null,[92,93,94,95,96,97,98,99],[77,78,79,80,81,82,83,85,86]];
const timesFor=w=>w===1?[15,30,45,60,75,102]:[15,30,45,60];
const ramp=['#153345','#215972','#37868b','#78ada0','#c8be7d','#f8a350','#f36037','#e63427','#96284b'];
const rgb=v=>[parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5),16)];
const palette=Array.from({length:256},(_,i)=>{
 let t=i/255*(ramp.length-1),j=Math.floor(t),b=rgb(ramp[mn(j+1,ramp.length-1)]);
 return rgb(ramp[j]).map((v,k)=>Math.round(mix(v,b[k],t-j)))
});
const fireNotes={
 '1-92':'The published fire calculation starts with relatively limited activity on this floor. Compare the window bands on the east and west as the replay advances.',
 '1-93':'Compare the two sides below floor 94. Temperature can rise away from the visible windows. The core markings refer to direct impact calculations.',
 '1-94':'Follow the changing hot band along the east side and toward the south. Compare floor 97, where the pattern is different.',
 '1-95':'This floor includes the centre of the north impact opening. The slab image covers only part of the plan.',
 '1-96':'Compare the impact marks in the core with the perimeter observations. A hot region is a separate calculation from the initial damage.',
 '1-97':'Much of the early hot area lies on the western side in Case A. Follow the south edge and compare the eastern side later.',
 '1-98':'Follow the difference between the perimeter activity and the simulated hot layer one floor below the upper limit of the fire calculation.',
 '1-99':'This is the uppermost floor in the two published fire sequences. The coloured field ends here even when smoke is visible higher up.',
 '2-77':'The lower end of some core damage ranges reaches this floor. The published gas slices start one floor higher.',
 '2-78':'Compare the relatively sparse fire observations here with the affected floors above. This floor is the layout reference cited by the fire simulation appendix.',
 '2-79':'Compare the conditions at the south opening and the north end of the floor. Bright areas at windows and the hottest gas can be far apart.',
 '2-80':'At +15 min the two calculations differ strongly along the north side. Use Both cases to compare the size and location of the warm area.',
 '2-81':'Look at the northeast corner through the three pre-collapse snapshots. Compare its persistence with floor 80 and the separate window record.',
 '2-82':'The hot region stretches along the east side in the early calculations. Compare its extent along the north wall in the two cases.',
 '2-83':'This floor has a published heat map and slab result. There is no matching floor drawing in this set, so the wall overlay omits internal partitions.',
 '2-85':'The layout and perimeter plates cover this floor. It lies above the supplied fire slices.',
 '2-86':'The layout and perimeter plates cover this floor. It lies above the supplied fire slices.'
};
function getField(frame){
 if(!fieldCache.has(frame))fieldCache.set(frame,Uint8Array.from(atob(frame.field),c=>c.charCodeAt(0)));
 return fieldCache.get(frame)
}
function slabFor(c,fl){
 let id=c+fl,s=SLAB.fields[id];if(!s)return;
 if(!slabCache.has(id)){
  let n=SLAB.n,a=new Uint8Array(n*n),j=0;
  for(let i=0;i<s.r.length;i+=2){a.fill(s.r[i],j,j+s.r[i+1]);j+=s.r[i+1]}
  slabCache.set(id,a)
 }
 return slabCache.get(id)
}
function fieldAt(c,fl,t,interpolate,late){
 let w='AB'.includes(c)?1:2,cl=clock[w],minute=(t-cl.at)/60,series=INTERIOR.maps[c+fl];
 let stage=t<cl.at?'Before impact':t>=cl.fail?'Collapse underway':'';
 let q={c,fl,stage,minute,p:series?.p,label:stage||'No gas slice',a:null,b:null,x:0};
 if(!series)return q;
 let arr=series.s;
 if(late){
  q.a=q.b=arr.at(-1);q.stage='Separate simulation panel';q.label='Beyond onset · +'+q.a.t+' min';return q
 }
 if(stage)return q;
 if(minute<arr[0].t){q.label='First gas slice at +15 min';return q}
 let i=0;
 while(i+1<arr.length&&minute>=arr[i+1].t)i++;
 let a=arr[i],b=arr[i+1];
 q.a=q.b=a;
 if(Math.abs(minute-a.t)<.001){q.label='Figure at +'+a.t+' min';return q}
 if(!interpolate||!b||cl.at+b.t*60>=cl.fail){q.label='Holding +'+a.t+' min';return q}
 q.b=b;q.x=clamp((minute-a.t)/(b.t-a.t));
 q.label='Blend · +'+a.t+' to +'+b.t+' min';return q
}
function temperature(q,u,v){
 if(!q.a)return -1;
 let i=clamp(Math.floor(v*steps),0,steps-1)*steps+clamp(Math.floor(u*steps),0,steps-1);
 return Math.round(mix(getField(q.a)[i],getField(q.b)[i],q.x))
}
function heatName(n){return n<0?'No gas slice':hot[mn(5,Math.floor(n/44))]}
function planFor(w,fl){return INSIDE.plans[w+'-'+fl]}
function linesOf(plan,k){
 if(!plan)return null;
 if(!planCache.has(plan)){
  let paths={};
  for(let [key,group] of Object.entries(plan.groups)){
   let path=new Path2D();
   for(let pts of group){
    path.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)path.lineTo(pts[i],pts[i+1])
   }
   paths[key]=path
  }
  planCache.set(plan,paths)
 }
 return planCache.get(plan)[k]
}
function buildCanvas(n){let a=document.createElement('canvas');a.width=a.height=n;return a}
function windowPos(f,b,d=0){
 let v=(b-29.5)*1.016/gridSize;
 return [[.5+v,-d],[1+d,.5+v],[.5-v,1+d],[-d,.5-v]][f]
}
function corePts(w){return S.cores[w].map(([id,x,y])=>[id,.5+x/gridSize,.5-y/gridSize])}
function choosePoint(w,u,v){
 if(u<0||u>1||v<0||v>1){
  let ds=[-v,u-1,v-1,-u],f=ds.indexOf(mx(...ds)),t=[u,v,1-u,1-v][f];
  if(ds[f]>.161||t<-.02||t>1.02)return null;
  return {kind:'window',f,b:clamp(Math.round((t-.5)*gridSize/1.016+29.5),1,58)}
 }
 let nearest=null,d=.022;
 for(let [id,x,y] of corePts(w)){let r=Math.hypot(x-u,y-v);if(r<d){d=r;nearest={kind:'column',id,u:x,v:y}}}
 return nearest||{kind:'cell',u,v}
}
function snapshotKey(q){return [q.c,q.fl,q.a?.t,q.b?.t,Math.round(q.x*255),q.stage].join('/')}
function fireStudy(player,opt={}){
 const {app,state:s}=player,o=app.opt,page=$('page'),world=$('world'),root=$('studio');
 const param=k=>opt instanceof URLSearchParams?opt.get(k):opt?.[k];
 let c=/^[ABCD]$/.test(param('case'))?param('case'):(s.t>=clock[1].at&&s.t<clock[2].at||s.t>=clock[2].fail?'A':'C');
 let w='AB'.includes(c)?1:2;
 let fl=levels[w].includes(+param('floor'))?+param('floor'):(w===1?94:81);
 let mode=['compare','cut','plan','stack','inside'].includes(param('map'))?param('map'):'plan';
 let gas=param('gas')!=='0',impact=param('slab')==='1',plan=param('walls')!=='0',cores=param('cores')!=='0',interpolate=param('blend')!=='0';
 let indoor=param('indoor')!=='0',motion=param('motion')!=='0';
 let spread=param('spread')!=='0',glow=param('glow')!=='0',example=param('flame')!=='0',savedEye=param('eye');
 if((mode==='stack'||mode==='inside')&&!inMap(fl,w))fl=w===1?94:81;
 let pick=null,hover=null,late=param('after')==='1'&&inMap(fl,w),holdAt=s.t;
 let pre=null,paintKey='',sideKey='',uiKey='',hits=[],height=0,width=0,selected='',toolbar,ctrl,taken=0,local=false;
 let plate=new T.Group(),floorMesh,board3,markerGroup,material,texture,geometry,traces;
 let buffers={},mask=new Map(),air=buildCanvas(steps),flat=buildCanvas(SLAB.n);
 let wrapper=document.createElement('div');
 wrapper.id='fireDesk';world.appendChild(wrapper);
 root.classList.add('fireStudy');
 if(!param('t')&&(s.t<clock[w].at||s.t>=clock[w].fail))player.jump(clock[w].at+900);
 holdAt=s.t;
 let q0=param('inspect')||'';
 if(/^[NESW]\d{1,2}$/.test(q0))pick={kind:'window',f:faceNames.indexOf(q0[0]),b:clamp(+q0.slice(1),1,58)};
 else if(q0&&+q0>0){let x=corePts(w).find(r=>r[0]===+q0);if(x)pick={kind:'column',id:x[0],u:x[1],v:x[2]}}
 else if(param('point')){let [u,v]=param('point').split(',').map(Number);if(u>=0&&v>=0&&u<=1&&v<=1)pick={kind:'cell',u,v}}
 wrapper.innerHTML=`<div id="fiTop"><div class="fiHeading"><div id="fiCaption"></div><strong id="fiTitle"></strong></div><div class="fiTabs"><button data-fiv="plan">Plan</button><button data-fiv="compare">Both cases</button><button data-fiv="cut" title="One floor in the tower">3D cutaway</button><button data-fiv="stack" title="All charted floors on the replay clock">All floors</button><button data-fiv="inside" title="Look across this floor at eye level">Inside 3D</button></div></div>
 <div id="fiBody"><canvas id="fiMap" tabindex="0" aria-label="North-up floor plan. Select a window, core column or interior point. Use the selectors in the panel as an alternative."></canvas><div id="fiHint"></div><button id="fiReset">Reset camera</button></div>
 <div id="fiLegend"><div id="fiScale"></div><div id="fiKeys"></div></div>`;
 const room=U.roomView(player,renderSurface);
 const stack=U.floorInspector(player,renderSurface,n=>{if(mode==='stack')setFloor(n)});
 const cv=$('fiMap'),ctx=cv.getContext('2d'),body=$('fiBody');
 function accounts(){return w===1?['A','B']:['C','D']}
 function sideFrames(t){return [0,1,2,3].map(f=>!late&&t>=clock[w].at&&t<clock[w].fail?at(w,f,t):null)}
 function hashes(){
  let v={case:c,floor:fl,map:mode};
  if(!motion)v.motion=0;
  if(!spread)v.spread=0;if(!glow)v.glow=0;if(!example)v.flame=0;if(!indoor)v.indoor=0;if(mode==='inside')v.eye=room.save();
  if(!gas)v.gas=0;if(impact)v.slab=1;if(!plan)v.walls=0;if(!cores)v.cores=0;if(!interpolate)v.blend=0;if(late)v.after=1;
  if(pick?.kind==='column')v.inspect=pick.id;
  if(pick?.kind==='window')v.inspect=faceNames[pick.f]+pick.b;
  if(pick?.kind==='cell')v.point=pick.u.toFixed(4)+','+pick.v.toFixed(4);
  return v
 }
 function redraw(force=false){
  paintKey='';if(force)sideKey=uiKey='';player.request()
 }
 function hideLate(){late=false;holdAt=s.t}
 function timeTo(t){hideLate();player.jump(t);redraw(true)}
 function setFloor(n){
  if(!levels[w].includes(n)||(mode==='stack'||mode==='inside')&&!inMap(n,w))return;
  fl=n;hover=null;if(!inMap(fl,w))hideLate();setWorld(mode!=='stack'||w!==o.inspect);renderControls();redraw(true)
 }
 function setTower(n){
  if(w===n)return;
  c=n===1?('BD'.includes(c)?'B':'A'):('BD'.includes(c)?'D':'C');
  w=n;fl=w===1?94:81;pick=hover=null;hideLate();
  if(s.t<clock[w].at+(mode==='inside'?900:0)||s.t>=clock[w].fail)timeTo(clock[w].at+900);
  setFloor(fl)
 }
 function actionPlay(){
  hideLate();let cl=clock[w];player.pause();player.setLoop(null,null,false);
  if(s.t<cl.at||s.t>cl.fail-1)player.jump(cl.at);
  if(s.reverse)player.reverse();
  player.changeSpeed(60);player.play();local=true;redraw(true)
 }
 function renderControls(){
  let a=accounts(),has=inMap(fl,w),m=timesFor(w);
  let prev=$('fiDetails')?.scrollTop||0;
  page.innerHTML=`<div id="fiDetails" class="body">
    <div class="fiTower"><button data-fit="1">North Tower</button><button data-fit="2">South Tower</button></div>
    <div class="fiSection"><span>Floor</span><small id="fiElev"></small></div>
    <div class="fiLevels">`+levels[w].map(n=>'<button data-fif="'+n+'" title="Floor '+n+'">'+n+'</button>').join('')+`</div>
    <div class="fiOptions"><select id="fiCase" aria-label="Simulation case">`+a.map(x=>'<option value="'+x+'">'+full(x)+'</option>').join('')+`</select>
    <button id="fiGo" title="Play one minute per second from the current time">Play 60×</button></div>
    <button id="fiSag">Inspect floor movement →</button>
    <div class="fiSection"><span>Minutes after impact</span><small id="fiMin"></small></div>
    <div class="fiTimes">`+[0,...(has?m:m.slice(0,-1))].map(x=>'<button data-fin="'+x+'" title="'+(x===m.at(-1)?'View separate simulation beyond collapse':hm(clock[w].at+60*x))+'">'+(x===m.at(-1)?'+'+x+'*':x?'+'+x:'Hit')+'</button>').join('')+`<button id="fiEnd" title="Last second before collapse">End</button></div>
    <div id="fiBar" class="fiScrub"><input aria-label="Time since impact" id="fiTime" type="range" min="0" max="`+(clock[w].fail-clock[w].at-.01)+`" step=".01"></div>
    <div id="fiExplain" class="fiSmall"></div>
    <div class="fiSwitches"><label><input id="fiGas" type="checkbox">Gas layer</label><label><input id="fiSlab" type="checkbox">Slab damage</label><label><input id="fiCore" type="checkbox">Core damage</label><label><input id="fiWalls" type="checkbox">Floor layout</label><label><input id="fiBlend" type="checkbox">Blend time steps</label></div>
    <section id="fiStackOps">
     <div class="fiSwitches"><label id="fiSpaceOpt"><input type="checkbox" id="fiSpread">Separate floors</label><label><input type="checkbox" id="fiGlow">Ceiling glow</label></div>
     <label class="fiIllustrate"><input type="checkbox" id="fiExample">Illustrate flames in hot areas</label>
     <label class="fiIllustrate" id="fiAirRow"><input type="checkbox" id="fiIndoor">Indoor smoke · estimated</label>
     <label class="fiIllustrate"><input type="checkbox" id="fiMotion">Bend slabs to structural charts</label>
     <div class="fiSmall" id="fiModelNote"></div>
     <button id="fiAbove">Inspect overhead movement →</button>
     <div id="fiStackHint" class="fiSmall"></div>
     <button id="fiSlice">Open this floor</button>
     <button id="fiLive" title="Open the façade and temporarily hide smoke to see the fire layers in the model">Reveal floors in replay</button>
    </section>
    <div id="fiRead"></div>
    <div id="fiSelect"><select id="fiPick" aria-label="Select window or core column"></select><select id="fiNumber" aria-label="Position"></select><button id="fiForget" title="Clear selection">Clear</button></div>
    <div id="fiWindow"></div>
    <div id="fiFoot"></div>
   </div>`;
  for(let el of page.querySelectorAll('[data-fit]')){el.classList.toggle('active',+el.dataset.fit===w);el.onclick=()=>setTower(+el.dataset.fit)}
  for(let el of page.querySelectorAll('[data-fif]')){el.classList.toggle('active',+el.dataset.fif===fl);el.onclick=()=>setFloor(+el.dataset.fif)}
  $('fiIndoor').checked=indoor;
  $('fiIndoor').onchange=e=>{indoor=e.target.checked;uiKey='';redraw(true)};
  $('fiMotion').checked=motion;
  $('fiMotion').onchange=e=>{motion=e.target.checked;uiKey='';redraw(true)};
  $('fiAbove').hidden=mode!=='inside'||!U.bending.floorSet[w].includes(fl+1);
  $('fiAbove').textContent='Inspect floor '+(fl+1)+' overhead →';
  $('fiAbove').onclick=()=>player.workspace('failures',{case:c,floor:fl+1,section:'inside',eye:room.save(),t:s.t,blend:interpolate?'1':'0'});
  $('fiSpread').checked=spread;$('fiSpread').onchange=()=>{spread=$('fiSpread').checked;setWorld()};
  $('fiGlow').checked=glow;$('fiGlow').onchange=()=>{glow=$('fiGlow').checked;redraw(true)};
  $('fiExample').checked=example;$('fiExample').onchange=()=>{example=$('fiExample').checked;if(example){gas=true;$('fiGas').checked=true}redraw(true)};
  $('fiLive').onclick=()=>{
   const x=S.centre[w],z=S.z[w][fl]+.8,when=s.t<clock[w].at+900||s.t>=clock[w].fail?clock[w].at+900:s.t;
   player.closeWorkspace();player.compare.close();
   Object.assign(o,{exposeHeat:true,illustrateHeat:example,towers:true,slabs:true,floorHeat:true,floorBlend:interpolate,isolate:false,cutaway:false,slice:false});
   o[w===1?'altNorth':'altSouth']='BD'.includes(c);
   player.jump(when);player.focus([...x,z],w===1?59:51,w===1?-27:147,3.2,18)
  };
  $('fiSlice').onclick=()=>{mode=mode==='stack'?'cut':'stack';setWorld();renderControls()};
  for(let b of page.querySelectorAll('[data-fif]'))b.disabled=(mode==='stack'||mode==='inside')&&!inMap(+b.dataset.fif,w);
  $('fiCase').value=c;$('fiCase').onchange=e=>{c=e.target.value;redraw(true)};
  $('fiGo').onclick=()=>s.playing?player.pause():actionPlay();
  let sagLevel=clamp(fl,w===1?93:79,w===1?99:83);
  $('fiSag').textContent='Inspect movement of floor '+sagLevel+' →';
  $('fiSag').onclick=()=>player.workspace('failures',{case:c,floor:sagLevel,section:'section',t:s.t,post:late?'1':'0'});
  $('fiTime').oninput=e=>timeTo(clock[w].at + +e.target.value);
  for(let el of page.querySelectorAll('[data-fin]'))el.onclick=()=>{
   let n=+el.dataset.fin;
   if(n===m.at(-1)){player.pause();late=!late;holdAt=s.t;gas=true;$('fiGas').checked=true;redraw(true)}
   else timeTo(clock[w].at+n*60)
  };
  $('fiEnd').onclick=()=>timeTo(clock[w].fail-1);
  str('fiElev',S.z[w][fl].toFixed(1)+' m · '+(has?'gas maps available':'layout only'));
  for(let [id,val,update] of [['fiGas',gas,v=>gas=v],['fiWalls',plan,v=>plan=v],['fiSlab',impact,v=>impact=v],['fiCore',cores,v=>cores=v],['fiBlend',interpolate,v=>interpolate=v]]){
   $(id).checked=val;$(id).onchange=e=>{update(e.target.checked);redraw(true)}
  }
  $('fiGas').disabled=!has;$('fiBlend').disabled=!has;
  $('fiSlab').disabled=mode!=='stack'&&!SLAB.fields[c+fl];$('fiWalls').disabled=mode!=='stack'&&!planFor(w,fl);
  $('fiForget').onclick=()=>{pick=hover=null;redraw(true);pickSelect()};
  $('fiPick').innerHTML='<option value="-2">Inspect…</option><option value="-1">Core column</option>'+sides.map((v,i)=>'<option value="'+i+'">'+v+' windows</option>').join('');
  $('fiPick').onchange=()=>{let f=+$('fiPick').value;
   pick=f===-2?null:f===-1?chooseColumn(501):{kind:'window',f,b:1};pickSelect();redraw(true)
  };
  $('fiNumber').onchange=()=>{
   let f=+$('fiPick').value;pick=f===-1?chooseColumn(+$('fiNumber').value):{kind:'window',f,b:+$('fiNumber').value};redraw(true)
  };
  pickSelect();$('fiDetails').scrollTop=prev;
 }
 function chooseColumn(id){
  let a=corePts(w).find(q=>q[0]===id);
  return a?{kind:'column',id,u:a[1],v:a[2]}:null
 }
 function pickSelect(){
  let k=pick?.kind==='column'?-1:pick?.kind==='window'?pick.f:-2;
  $('fiPick').value=k;
  let el=$('fiNumber');el.hidden=k===-2;
  if(k===-2)return;
  let entries=k===-1?S.cores[w].map(([id])=>[id,id]):Array.from({length:58},(_,i)=>[i+1,fl+'-'+(sources[w][k].offset+i+1)]);
  el.innerHTML=entries.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('');
  el.value=k===-1?pick.id:pick.b
 }
 function dest(q){
  let text=q.stage?('<b>'+q.stage+'</b> · '):'';
  if(late)return '<b>Separate simulation after onset.</b> Replay time is paused. No window observations or moving tower are shown. Select the starred time again to return.';
  if(q.stage)return q.stage==='Before impact'?'Before impact. Choose a minute to study this floor.':'This floor is no longer shown intact in the replay. Choose an earlier time.';
  if(!q.p)return 'This floor has a perimeter record and a drawing. No interior fire slice is available here.';
  return (q.a&&q.a!==q.b?'Blending between the two plotted times. ':q.label.startsWith('Holding')?'Last available pre-onset slice. ':!q.a?'Only perimeter observations are available this early. ':'')+'* Separate simulation at +'+timesFor(w).at(-1)+' min, beyond collapse onset.'
 }
 function activity(t,f,fl){
  let ms=sideFrames(t)[f];if(!ms)return null;
  let start=bayIndex(w,fl,1);if(start<0)return null;
  let seen=[0,0,0,0,0,0],ash=[0,0,0,0,0,0,0];
  for(let i=0;i<58;i++){seen[ms.fire[start+i]]++;ash[ms.smoke[start+i]]++}
  return {ms,seen,ash,count:seen[2]+seen[3]+seen[4]}
 }
 function focusFace(f,t){
  let a=sideFrames(t)[f];if(!a)return;
  let j=bayIndex(w,fl,1),order=[4,3,2,1,5,0],best=0,r=8;
  for(let k=0;k<58;k++){let p=order.indexOf(a.fire[j+k]);if(p<r){r=p;best=k}}
  pick={kind:'window',f,b:best+1};pickSelect();redraw(true)
 }
 function frameLinks(f,ms){
  return link(url(w,f,ms),'Fire')+' · '+link(url(w,f,ms,true),'Smoke')
 }
 function showProbe(q,t){
  if(!pick)return '<div class="fiSmall">Select an inner point, a core square or a perimeter strip to inspect it.</div>';
  if(pick.kind==='window'){
   let {f,b}=pick,code=fl+'-'+(sources[w][f].offset+b);
   let a=sideFrames(t)[f],i=bayIndex(w,fl,b);
   let title='<strong>'+sides[f]+' window '+code+'</strong>';
   if(i<0)return title+'<br>No mapped floor.';
   if(!a)return title+'<div class="fiSmall">No visible-light plate at this time.</div>';
   let detail='<div class="fiReadRow"><span>'+lights[a.fire[i]]+'</span><span>'+smoke[a.smoke[i]]+'</span></div>';
   let rows=sources[w][f].frames,bar='';
   for(let r of rows){
    let hint=hm(r.at)+' · '+lights[r.fire[i]]+' · '+smoke[r.smoke[i]];
    bar+='<button data-fitr="'+r.at+'" aria-label="'+hint+'" title="'+hint+'" class="'+(a===r?'now':'')+'"><i style="background:'+FC[r.fire[i]]+'"></i><i style="background:'+SC[r.smoke[i]]+'"></i></button>'
   }
   let records=SOOT.filter(r=>r.w===w&&r.side===faceNames[f]&&r.level===fl&&r.spans.some(([lo,hi])=>b<=hi&&b+1>=lo));
   let proximity=records.map(r=>link(r.ref||'docs/soot.html#directoryTop',r.key+' · '+hm(r.at)+(r.kind==='clear'?' · little or no marking':''))).join(' · ');
   let note=proximity?'Adjacent cover records · '+proximity:'No individual record here. Nearby marks can be estimated from sustained fire or smoke.';
   let walls=fl<108?'<div class="fiSmall fiSoot">'+note+'</div><button type="button" class="secondary" id="fiWall">Inspect soot at '+code+' in 3D</button>':'';
   return title+detail+'<div class="fiHistory">'+bar+'</div><div class="fiSmall">'+hm(a.at)+' · '+frameLinks(f,a)+' · Select a bar to jump</div>'+walls
  }
  if(pick.kind==='column'){
   let id=pick.id;
   let info=accounts().map(x=>{
    let a=INSIDE.core[x],state=a.floors[fl]?.[id],r=state?.[0]||0;
    return '<div class="fiReadRow">'+link(nist(101015,a.p),'Case '+x)+'<b>'+tag(cols[r],kinds[r])+'</b><span>'+(state?'Fl. '+state[2]:'–')+'</span></div>'
   }).join('');
   return '<strong>Core column '+id+'</strong>'+(t<clock[w].at&&!late?'<div class="fiSmall">Initial impact results appear at impact.</div>':info+'<div class="fiSmall">Calculated impact categories. An unlisted member has no assigned state on this floor.</div>')
  }
  let {u,v}=pick,x=(u-.5)*gridSize,y=(.5-v)*gridSize;
  let cells=accounts().map(k=>fieldAt(k,fl,t,interpolate,late));
  let detail=cells.map(r=>'<div class="fiReadRow"><span>Case '+r.c+'</span><b>'+heatName(temperature(r,u,v))+'</b></div>').join('');
  return '<strong>Interior · '+Math.abs(x).toFixed(1)+' m '+(x>=0?'E':'W')+' · '+Math.abs(y).toFixed(1)+' m '+(y>=0?'N':'S')+'</strong>'+detail+'<div class="fiSmall">Relative gas colour at this point. Distances from floor centre are approximate.</div>'
 }
 function linksFor(q){
  let layout=planFor(w,fl),slab=SLAB.fields[c+fl],core=INSIDE.core[c];
  let a=[];
  if(q.p)a.push(link(nist(101420,q.p),'Gas · '+c));
  if(q.p)a.push(link(nist(101420,INTERIOR.maps[alt(c)+fl].p),'Gas · '+alt(c)));
  if(layout)a.push(link(nist(101030,layout.p),'Plan'));
  a.push(link(nist(101015,core.p),'Core · table 9–'+core.num));
  if(slab){
   a.push(link(nist(101015,slab.p),'Slab · fig. 9–'+slab.fig));
   if(w===1||fl>=79&&fl<=82)a.push(link(nist(101015,slab.truss),'Truss diagrams'))
  }
  return a.join(' · ')
 }
 function explain(q){
  let key=w+'-'+fl,plan=planFor(w,fl);
  let caveat=w===2&&fl>=79&&fl<=82?'<p>The fire study describes floor 78 as a template for higher levels. '+(fl===80?'Its summary also names floor 80. ':'')+'The displayed plan is the separate Appendix B drawing. Partitions remain approximate.</p>':'';
  let method=w===1?'Case B increased the assumed combustible load and retained part of the shaft walls near the ceiling.':'Case D spreads the assumed debris over a wider area than C. Both use the same nominal contents load.';
  return '<h3>Reading this floor</h3><p>'+fireNotes[key]+'</p><p>'+method+'</p>'+caveat+
   '<details><summary>Evidence and limits</summary><p>The outer strips are classifications from NIST’s photographic and video review. Each face holds the last available plate. The top row of a window history gives the fire or glazing category. The lower row gives the smoke category. Bars are individual observations, with unequal time spacing.</p>'+
   '<p>The centre is a digitised simulation of gas 0.4 m below the slab above this floor. Red in the source scale corresponds roughly to 1,000 °C. The displayed scale is relative. It cannot establish a flame path, steel temperature, ignition time or exact damage inside a room. Blending mixes the published colours without solving for gas flow.</p>'+
   '<p>Core colours map the initial calculated damage by storey. The slab overlay uses red zones in the impact figures, which mark the concrete failure criterion. Amber denotes large ambiguous blanks near those zones. Repeated shaft openings and a narrow numerical artefact around the core have been filtered. A blank area does not prove intact construction. Where the original figure ends, hatching marks missing coverage.</p>'+
   '<p>North is plan north. Registration uses the perimeter lines. The South Tower impact plans are turned 90° counterclockwise. The 3D plane and vertical traces are schematic. Exposed floor walls retain their reference layout even in damaged areas.</p>'+
   '<p>'+link(nist(101420,93),'Simulation method')+' · '+link(nist(101420,151),'Layout assumptions')+' · '+link(nist(101028,158),'Case summary')+' · '+link(nist(101030,131),'Plan key')+'</p></details>'+
   '<h3>Source figures</h3><p>'+linksFor(q)+'</p><details><summary>Download data</summary><p>'+[['simulated-fire-slices','Gas slices'],['floor-layouts','Plans'],['core-impact-cases','Core'],['slab-impact-cases','Slab'],['window-observations','Window record'],['face-snapshots','Face times']].map(([k,v])=>'<a href="data/'+k+'.csv" download>'+v+'</a>').join(' · ')+'</p></details>'
 }
 function panel(t,q,frames){
  let cl=clock[w],n=t-cl.at;
  str('fiGo',s.playing?'Pause':'Play 60×');
  str('fiMin',late?'Simulation only':(n<0?'−':'+')+Math.floor(Math.abs(n)/60)+'m '+String(Math.floor(Math.abs(n)%60)).padStart(2,'0')+'s');
  str('fiCaption',late?'SIMULATION ONLY   /   POST-ONSET PANEL':hm(t)+'   EDT    /    '+(mode==='inside'?(motion?'INSIDE  /  MOVING SLABS':'INSIDE  /  1.56 m'):mode==='cut'?'3D SECTION':mode==='stack'?(spread?'FLOORS SEPARATED':'TRUE SPACING'):'PLAN NORTH ↑'));
  str('fiTitle',cl.name+' · Floor '+fl+'   /   '+(mode==='compare'?accounts().join(' & '):'Case '+c));
  if(!late)$('fiTime').value=clamp(n,0,cl.fail-cl.at);
  let v=motion&&pre?U.bending.pair(c,fl,t,interpolate):null;
  let showMotion=v?.any;
  let lines=v?[v.a,...(mode==='inside'?[v.b]:[])].filter(x=>x.first):[];
  let note=!showMotion||!lines.length?'':lines.map(m=>'F'+m.f+' · '+m.text+(m.post?'*':'')).join(' / ')+'. '+(lines.some(m=>m.post)?'*Includes the +60 min simulation endpoint beyond collapse onset. ':'')+'Structural shapes are estimates. Empty areas follow the structural mesh.';
  str('fiModelNote',note);
  let k=[w,fl,c,late,gas,impact,plan,cores,interpolate,mode,q.label,q.stage,spread,glow,example,motion].join(':');
  if(uiKey!==k){
   uiKey=k;
   for(let el of wrapper.querySelectorAll('[data-fiv]')){
    el.classList.toggle('active',el.dataset.fiv===mode);
    el.setAttribute('aria-pressed',el.dataset.fiv===mode)
   }
   let multi=mode==='stack',inside=mode==='inside';
   $('fiStackOps').hidden=late||!(mode==='cut'||multi||inside)||!inMap(fl,w)||t>=cl.fail;
   $('fiSpaceOpt').hidden=!multi;
   if(inside)str('fiReset',q.a?'Look toward heat':'Reset camera');
   str('fiSlice',multi?'Open floor '+fl+' in the tower':'See all charted floors');
   $('fiAirRow').hidden=!inside;
   $('fiExample').disabled=!gas;
   str('fiLive',q.a?'Reveal floors in replay':'Reveal floors at +15 min');
   str('fiStackHint',(inside&&indoor?'Smoke depth and motion are estimates. ':'')+(inside?'Drag to turn. Use W A S D or select a position on the plan. Shift-click to look toward a point. The camera can pass through walls. ':'')+(example&&gas?'Flame motion and height are illustrative. Only the footprint follows the hotter chart colours. ':'')+(multi?(spread?'Floors separated by an extra 9.25 m for visibility. ':'Actual floor elevations. '):'')+'The floor colours project simulated gas 0.4 m below the ceiling. '+(gas&&glow?'The brighter patches above them show the hot part of that same layer. ':'')+(multi?'Window symbols run along the edges. Select a number or a point to inspect it.':''));
   let a=dest(q);
   $('fiExplain').innerHTML=(gas&&q.p&&q.a&&!late?'<strong>'+q.label+'</strong> · ':'')+a;
   let d=impact&&SLAB.fields[c+fl]&&(!q.stage||late),show=cores&&(late||!q.stage);
   $('fiScale').innerHTML=(gas&&q.a?'<span>Cooler</span><i class="fiHeat"></i><span>Hotter gas</span><b>'+q.label+'</b>':q.label&&(!q.a||late)?'<b>'+q.label+'</b>':'')+
    (d?tag('#fa4a4c','Slab criterion')+tag('#ffbf64','Ambiguous gap'):'')+
    (show?tag(cols[1],'Light')+tag(cols[2],'Moderate')+tag(cols[3],'Heavy')+tag(cols[4],'Severed'):'');
   $('fiKeys').innerHTML=late?'Off-clock simulation · no window record':q.stage?'Use the clock below to select the standing tower.':tag(FC[2],'Spot')+tag(FC[3],'Inside')+tag(FC[4],'Flame outside')+tag(FC[1],'Open')+tag(FC[5],'Obscured')+tag(SC[2],'Light smoke')+tag(SC[1],'Heavy smoke');
   $('fiFoot').innerHTML=explain(q);
  }
  for(let b of page.querySelectorAll('[data-fin]')){
   b.classList.toggle('active',late?+b.dataset.fin===timesFor(w).at(-1):Math.abs(+b.dataset.fin*60-n)<.55)
  }
  let side=[k,...frames.map(m=>m?.ix),JSON.stringify(pick),Math.round(q.x*32)].join('/');
  if(side===sideKey)return;sideKey=side;
  let summary='';
  if(!late&&frames.some(Boolean)){
   summary='<div class="fiTable"><div><b>Face</b><b>Plate</b><b>Fire</b><b>Smoke</b><b>Hidden</b></div>';
   for(let f=0;f<4;f++){
    let a=activity(t,f,fl);
    summary+='<button data-fiface="'+f+'"'+(!a?' disabled':'')+'><span>'+sides[f]+'</span>'+(a?'<span>'+hm(a.ms.at).slice(0,5)+'</span><b>'+a.count+'</b><span>'+(a.ash[1]+a.ash[2])+'</span><span>'+a.seen[5]+'</span>':'<span>—</span>')+'</button>'
   }
   summary+='</div><div class="fiSmall">Window counts out of 58 per face · latest available plates</div>'
  }
  $('fiRead').innerHTML=showProbe(q,t);$('fiWindow').innerHTML=summary;
  if($('fiWall'))$('fiWall').onclick=()=>{
   if(pick?.kind!=='window'||s.t<clock[w].at||s.t>=clock[w].fail)return;
   const {f,b}=pick,point=U.bayPosition(w,f,b,fl,.25),when=s.t;
   player.pause();player.closeWorkspace();player.compare.close();
   Object.assign(o,{towers:true,soot:true,sootIndex:0,strip:0,deckCut:0,exposeHeat:false,isolate:false,cutaway:false,slice:false,framing:false});
   player.jump(when);player.focus(point,13.4,[0,90,180,-90][f],-2,22);
   player.change('wallWindow',fl*1000+f*100+b);player.change('wallView',-w)
  };
  for(let b of page.querySelectorAll('[data-fitr]'))b.onclick=()=>timeTo(+b.dataset.fitr);
  for(let b of page.querySelectorAll('[data-fiface]'))b.onclick=()=>focusFace(+b.dataset.fiface,s.t)
 }
 function renderSurface(canvas,q,t,three=false,onlyInk=false){
  const fl=q.fl;
  let g=canvas.getContext('2d'),scale=canvas.width/1000;
  let active=!q.stage||late;
  g.setTransform(scale,0,0,scale,0,0);
  if(onlyInk)g.clearRect(0,0,1000,1000);
  else{g.fillStyle='#203842';g.fillRect(0,0,1000,1000)}
  if(!onlyInk&&gas&&q.a){
   let h=air.getContext('2d'),data=h.createImageData(steps,steps);
   let a=getField(q.a),b=getField(q.b);
   for(let i=0;i<a.length;i++){
    let rgb=palette[Math.round(mix(a[i],b[i],q.x))];
    data.data[i*4]=rgb[0];data.data[i*4+1]=rgb[1];data.data[i*4+2]=rgb[2];data.data[i*4+3]=255
   }
   h.putImageData(data,0,0);g.imageSmoothingEnabled=true;g.drawImage(air,0,0,1000,1000)
  }else if(!onlyInk){
   g.lineWidth=1;g.strokeStyle='#bedada13';
   for(let j=1;j<20;j++){g.beginPath();g.moveTo(50*j,0);g.lineTo(50*j,1000);g.moveTo(0,50*j);g.lineTo(1000,50*j);g.stroke()}
  }
  let drawing=planFor(w,q.fl);
  if(plan&&drawing){
   for(let [kind,colour,width] of [['shaft','#101a26a0',2],['lift','#e3ddaaa1',1.75],['stair','#f6c2da',2.85],['wall','#0a1519b9',3.05],['glass','#b4e9e0c9',2.51]]){
    let p=linesOf(drawing,kind);if(!p)continue;
    if(kind==='shaft'){g.fillStyle=colour;g.fill(p)}
    if(kind==='wall'){g.strokeStyle='#e2f3ee6b';g.lineWidth=5.35;g.stroke(p)}
    g.strokeStyle=colour;g.lineWidth=width;g.stroke(p)
   }
   g.font='bold 21px system-ui';g.textAlign='center';g.textBaseline='middle';
   for(let [name,x,y] of drawing.labels){
    g.fillStyle='#263442';g.fillRect(x-14,y-13,28,26);g.fillStyle='#ffd9e5';g.fillText(name,x,y)
   }
  }
  if(impact&&active){
   let a=slabFor(q.c,q.fl);
   if(a){
    let id=q.c+q.fl;
    if(!mask.has(id)){
     let n=SLAB.n,m=buildCanvas(n),mc=m.getContext('2d'),pixels=mc.createImageData(n,n);
     for(let i=0;i<a.length;i++){
      let val=a[i];if(val<2)continue;
      let line=((i%n+Math.floor(i/n))%6);
      let rgb=val===2?[245,46,72,244]:val===3?line<3?[255,209,112,227]:[94,51,37,197]:line===0?[162,191,194,99]:[14,30,36,51];
      pixels.data.set(rgb,i*4)
     }
     mc.putImageData(pixels,0,0);mask.set(id,m)
    }
    g.imageSmoothingEnabled=false;g.drawImage(mask.get(id),0,0,1000,1000)
   }
  }
  if(cores){
   let rows=active?INSIDE.core[q.c].floors[q.fl]:null;
   for(let [id,u,v] of corePts(w)){
    let x=u*1000,y=v*1000,k=rows?.[id]?.[0]||0;
    let r=k?11.5:7.3;
    g.fillStyle='#12202b';g.fillRect(x-r-2.7,y-r-2.7,2*r+5.4,2*r+5.4);
    g.fillStyle=cols[k];g.fillRect(x-r,y-r,r*2,r*2);
    if(k===4){g.strokeStyle='#fff';g.lineWidth=2.95;g.beginPath();g.moveTo(x-7,y-7);g.lineTo(x+7,y+7);g.moveTo(x-7,y+7);g.lineTo(x+7,y-7);g.stroke()}
   }
  }
  if(pick&&pick.kind!=='window'&&(!onlyInk||q.fl===+o.level)){
   g.beginPath();g.arc(pick.u*1000,pick.v*1000,20,0,Math.PI*2);
   for(let [col,d] of [['#11262c',9],['#fff',5]]){g.lineWidth=d;g.strokeStyle=col;g.stroke()}
  }
  if(three)drawWindows(g,1000,t,0,0,true)
 }
 function drawWindows(g,dim,t,x0,y0,three=false){
  let frames=sideFrames(t);
  if(!frames.some(Boolean))return;
  g.save();
  let d=dim/1000;g.translate(x0,y0);g.scale(d,d);
  let width=1000*1.016/gridSize;
  for(let f=0;f<4;f++){
   let ms=frames[f],j=bayIndex(w,fl,1);
   g.save();g.translate(500,500);g.rotate(f*Math.PI/2);g.translate(-500,-500);
   if(ms&&j>=0)for(let i=0;i<58;i++){
    let x=500+(i-28.5)*width,k=ms.fire[j+i],v=ms.smoke[j+i];
    let b=three?17:-8,a=three?35:-34;
    g.fillStyle=FC[k];g.fillRect(x-width*.478,b-19,width*.956,20);
    g.fillStyle=SC[v]||SC[0];g.fillRect(x-width*.478,a-12,width*.956,13);
    if(k===5){g.strokeStyle='#abc5d584';g.lineWidth=2.7;g.beginPath();g.moveTo(x-5,b-4);g.lineTo(x+5,b-15);g.stroke()}
    if(pick?.kind==='window'&&pick.f===f&&i+1===pick.b){
     g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(x-width*.55,three?-1:-49,width*1.1,three?37:44)
    }
   }
   g.restore()
  }
  g.restore()
 }
 function planMap(t,q,x,y,w0,h0,paired){
  const g=ctx,label=paired?24:0,room=mx(30,mn(w0,h0-label)),size=room*(room<345?.775:.798);
  let d=size/2,mid=x+w0*.5,top=y+label+(h0-label)*.5-d,x0=mid-d;
  let cn=buffers[q.c]||(buffers[q.c]=buildCanvas(1280));renderSurface(cn,q,t);
  if(paired){
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#daefeb';g.font='600 '+(w0<310?11:14)+'px system-ui';g.fillText(full(q.c),mid,y+12)
  }
  g.save();g.beginPath();
  let ix=size*.029;
  for(let [u,v] of [[ix,0],[size-ix,0],[size,ix],[size,size-ix],[size-ix,size],[ix,size],[0,size-ix],[0,ix]])g.lineTo(x0+u,top+v);
  g.closePath();g.strokeStyle='#b8cecd';g.lineWidth=2.8;g.stroke();g.clip();
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(cn,x0,top,size,size);g.restore();
  drawWindows(g,size,t,x0,top);
  for(let f=0;f<4;f++){
   let [u,v]=windowPos(f,29.5,size<225?.096:.088);
   g.fillStyle='#c1d5d5';g.textAlign='center';g.textBaseline='middle';
   g.font='600 '+clamp(room*.026,10,14)+'px system-ui';
   let str=size>379&&(!paired||!(f%2))?sides[f].toUpperCase():faceNames[f];
   g.fillText(str,x0+size*u,top+size*v)
  }
  hits.push({q,x:x0,y:top,size})
 }
 function plot(t,frames,force=false){
  let q=fieldAt(c,fl,t,interpolate,late);
  let key=[snapshotKey(q),...frames.map(a=>a?.ix),mode,gas,cores,impact,plan,late,width,height].join('-');
  if(!force&&paintKey===key)return;
  paintKey=key;hits=[];
  if(mode==='inside'&&!late&&t<clock[w].fail){members(t,q);return}
  if(mode==='stack'&&!late&&t<clock[w].fail)return;
  if(mode==='cut'&&!late&&t<clock[w].fail){
   if(board3){renderSurface(board3,q,t,true);texture.needsUpdate=true;members(t,q)}
  }else{
   ctx.clearRect(0,0,width,height);
   if(mode==='compare'){
    let pair=accounts(),horizontal=width>=height;
    let side=horizontal?mn(width/2,height*1.14):width,high=horizontal?height:height/2;
    for(let i=0;i<2;i++){
     let x=horizontal?(width-side*2)*.5+i*side:0,y=horizontal?0:high*i;
     planMap(t,fieldAt(pair[i],fl,t,interpolate,late),x,y,side,high,true)
    }
   }else planMap(t,q,0,0,width,height,false)
  }
 }
 function proj(e){
  let r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  for(let h of hits){
   let u=(x-h.x)/h.size,v=(y-h.y)/h.size;
   if(u<-.13||v<-.13||u>1.13||v>1.13)continue;
   let p=choosePoint(w,u,v);
   if(p&&p.kind==='column'&&!cores)p={kind:'cell',u,v};
   if(p)return {x,y,p,q:h.q}
  }
  return null
 }
 function tip(r){
  if(!r)return '';
  let {q,p}=r,tag='Case '+q.c+' · ';
  if(p.kind==='column')return tag+'Column '+p.id+' · '+(q.stage&&!late?'Reference':kinds[INSIDE.core[q.c].floors[fl]?.[p.id]?.[0]||0]);
  if(p.kind==='window'){
   let name=fl+'-'+(sources[w][p.f].offset+p.b),a=sideFrames(s.t)[p.f],i=bayIndex(w,fl,p.b);
   return sides[p.f]+' · '+name+(a&&i>=0?' · '+lights[a.fire[i]]+' · '+smoke[a.smoke[i]]:'')
  }
  let u=p.u,v=p.v,x=(u-.5)*gridSize,y=(.5-v)*gridSize;
  let txt=tag+Math.abs(x).toFixed(1)+' m '+(x>0?'E':'W')+' · '+Math.abs(y).toFixed(1)+' m '+(y>0?'N':'S');
  if(gas&&q.a)txt+=' · '+heatName(temperature(q,u,v));
  if(impact&&(!q.stage||late)){
   let a=slabFor(q.c,fl),i=clamp(Math.floor(SLAB.n*v),0,SLAB.n-1)*SLAB.n+clamp(Math.floor(SLAB.n*u),0,SLAB.n-1);
   if(a&&a[i]>=2)txt+=' · '+['Slab criterion','Ambiguous gap','No coverage'][a[i]-2]
  }
  return txt
 }
 function pointFromMap(e){
  let v=proj(e);if(!v)return;
  pick=v.p;if(mode==='compare'){c=v.q.c;$('fiCase').value=c}
  pickSelect();redraw(true);
  if(innerWidth<687)$('fiRead').scrollIntoView({block:'nearest'})
 }
 cv.onclick=pointFromMap;
 cv.onpointermove=e=>{
  let r=proj(e),el=$('fiHint');hover=r;
  if(!r){el.style.display='';return}
  el.textContent=tip(r);el.style.display='block';
  el.style.left=clamp(r.x+16,5,mx(6,width-el.offsetWidth-8))+'px';el.style.top=clamp(r.y-el.offsetHeight-15,3,height-el.offsetHeight-5)+'px'
 };
 cv.onpointerleave=()=>{hover=null;$('fiHint').style.display=''};
 cv.onkeydown=e=>{if(e.key==='Enter'&&hover){pick=hover.p;pickSelect();redraw(true)}};
 function dispose(root){
  root.traverse(k=>{k.geometry?.dispose();k.material?.dispose()});root.clear()
 }
 function make3(){
  app.scene.add(plate);
  board3=buildCanvas(1280);
  texture=new T.CanvasTexture(board3);texture.anisotropy=4;
  if(T.SRGBColorSpace)texture.colorSpace=T.SRGBColorSpace;else if(T.sRGBEncoding)texture.encoding=T.sRGBEncoding;
  material=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3});
  geometry=U.bending.grid(61.95);floorMesh=new T.Mesh(geometry,material);plate.add(floorMesh);
  markerGroup=new T.Group();plate.add(markerGroup);
  traces=new T.Group();plate.add(traces);
 }
 function members(t,q){
  if(!markerGroup)return;
  let k=[w,fl,c,mode,plan,cores,q.stage,pick?.id].join('-');
  if(k===selected)return;selected=k;dispose(markerGroup);dispose(traces);
  if(cores){
   let rows=q.stage?{}:INSIDE.core[c].floors[fl]||{};
   for(let [id,u,v] of corePts(w)){
    let category=rows[id]?.[0]||0,colour=cols[category],z=category===4?.64:mode==='inside'?S.z[w][fl+1]-S.z[w][fl]-.27:2.84;
    let a=new T.Mesh(new T.BoxGeometry(category?1.08:.56,category?1.08:.56,z),mode==='inside'?U.roomMaterial(app.ctx,false,colour):new T.MeshBasicMaterial({color:colour,toneMapped:false}));
    a.position.set((u-.5)*gridSize,(.5-v)*gridSize,z*.5+.05);markerGroup.add(a);
    if(category||id===pick?.id){
     let ring=new T.Mesh(new T.RingGeometry(id===pick?.id?1.32:1.03,id===pick?.id?1.58:1.21,24),new T.MeshBasicMaterial({color:id===pick?.id?0xffffff:colour,side:T.DoubleSide}));
     ring.position.set(a.position.x,a.position.y,.08);markerGroup.add(ring)
    }
   }
  }
  let drawing=planFor(w,fl);
  if(plan&&drawing){
   for(let [k,col] of [['wall',0xc1d7db],['glass',0x97f6ee]]){
    let coords=[];
    for(let line of drawing.groups[k]||[]){
     for(let i=2;i<line.length;i+=2){
      let x=(line[i-2]*.001-.5)*61.95,y=(.5-line[i-1]*.001)*61.95,x1=(line[i]*.001-.5)*61.95,y1=(.5-line[i+1]*.001)*61.95;
      if(Math.hypot(x1-x,y1-y)<1.05)continue;
      let steps=mode==='inside'?Math.ceil(Math.hypot(x1-x,y1-y)/1.56):1;
      for(let j=0;j<steps;j++){
       let a=mix(x,x1,j/steps),b=mix(y,y1,j/steps),u=mix(x,x1,(j+1)/steps),v=mix(y,y1,(j+1)/steps);
       coords.push(a,b,.06,u,v,.06,u,v,1.35,a,b,.06,u,v,1.35,a,b,1.35)
      }
     }
    }
    if(!coords.length)continue;
    let a=new T.BufferGeometry();a.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    let obj=new T.Mesh(a,mode==='inside'?U.roomMaterial(app.ctx,k==='glass'):new T.MeshBasicMaterial({color:col,transparent:true,opacity:k==='wall'?.42:.24,side:T.DoubleSide,depthWrite:false}));
    if(mode==='inside'){obj.scale.z=(S.z[w][fl+1]-S.z[w][fl]-.48)/1.35;obj.renderOrder=1}
    traces.add(obj)
   }
  }
 }
 function inWorld(t){return (mode==='cut'||mode==='stack'||mode==='inside')&&!late&&t<clock[w].fail}
 function setWorld(reset=true){
  let active=inWorld(s.t),cut=active&&mode==='cut',multi=active&&mode==='stack',inside=active&&mode==='inside';
  if((inside||cut)&&!board3)make3();
  plate.visible=cut||inside;
  if(floorMesh)floorMesh.visible=cut;
  room.toggle(inside);wrapper.classList.toggle('isRoom',inside);
  str('fiReset',inside?'Look toward heat':'Reset camera');wrapper.classList.toggle('isCut',active);wrapper.classList.toggle('allDecks',multi);root.classList.toggle('fireCut',active);
  Object.assign(o,{fireCut:cut||inside,fireRoom:inside,inspect:w,level:fl,towers:cut||inside,core:cut||inside,slabs:cut||inside,isolate:true,city:false,ground:false,cutaway:false,section:false,slice:true,line:false,framing:inside,windows:true,sway:false,tracks:false,reports:false,flash:false,smoke:false,fires:false,planes:false,clouds:false,trails:false,debris:false,puffs:false});
  if(cut){
   let [x,y]=S.centre[w],z=S.z[w][fl]+.14;
   plate.position.set(x,y,z);
   player.focus([x,y,z-1.7],111,149,55,24)
  }
  if(inside){
   const [x,y]=S.centre[w];plate.position.set(x,y,S.z[w][fl]+.041);
   if(reset){room.load(w,fl,fieldAt(c,fl,mx(clock[w].at+900,s.t),interpolate,false),savedEye);savedEye=null}
  }
  if(multi&&reset){
   let [x,y]=S.centre[w],low=U.heatLevels(w)[0],hi=U.heatLevels(w).at(-1);
   let z0=S.z[w][low],z1=S.z[w][hi]+(spread?9.25*(hi-low):0),delta=z1-z0;
   let small=world.clientWidth<545||world.clientHeight<357;
   player.focus([x,y,(z0+z1)*.5+(small?12:1)],(spread?delta*.93+42:91)*(small?1.64:1.34),148,spread?18:24,20)
  }
  pre=active;selected='';redraw(true)
 }
 function cutPick(e){
  if((!plate.visible&&!wrapper.classList.contains('allDecks'))||!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5)return;
  let r=$('space').getBoundingClientRect(),p=new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
  let ray=new T.Raycaster();ray.setFromCamera(p,app.camera);
  let a=mode==='stack'?stack.hit(ray):ray.intersectObject(floorMesh,false)[0];if(!a)return;
  if(mode==='stack'&&a.object.userData.fl!==fl)setFloor(a.object.userData.fl);
  let u=a.uv.x,v=1-a.uv.y;
  if(u<.038)u=-.02;else if(u>.962)u=1.02;if(v<.038)v=-.02;else if(v>.962)v=1.02;
  pick=choosePoint(w,u,v);pickSelect();redraw(true)
 }
 let press=null;const startPick=e=>press=[e.clientX,e.clientY];
 $('space').addEventListener('pointerdown',startPick);
 $('space').addEventListener('pointerup',cutPick);
 $('fiReset').onclick=setWorld;
 for(let b of wrapper.querySelectorAll('[data-fiv]'))b.onclick=()=>{
  mode=b.dataset.fiv;
  if((mode==='inside'||mode==='stack')&&!inMap(fl,w)){fl=U.heatLevels(w).reduce((a,x)=>Math.abs(x-fl)<Math.abs(a-fl)?x:a);pick=null}
  if((mode==='cut'||mode==='stack'||mode==='inside')&&late)hideLate();
  if(mode==='inside'&&(s.t<clock[w].at+900||s.t>=clock[w].fail))timeTo(clock[w].at+900);
  setWorld();renderControls()
 };
 function resize(){
  let a=body.clientWidth,b=body.clientHeight;
  if(a===width&&b===height)return;
  width=a;height=b;
  let factor=mn(2,window.devicePixelRatio||1.0);
  cv.width=mx(1,Math.round(a*factor));cv.height=mx(1,Math.round(b*factor));
  ctx.setTransform(factor,0,0,factor,0,0);paintKey=''
 }
 const observer=new ResizeObserver(()=>{resize();player.request()});observer.observe(body);
 function before(t){
  if(local&&!s.playing)local=false;
  if(local&&s.playing&&t>=clock[w].fail){local=false;player.pause();player.jump(clock[w].fail-.01);t=s.t}
  if(late&&(t!==holdAt||s.playing)){hideLate();redraw(true)}
  if(pre!==inWorld(t))setWorld();
  o.floorDisplay=pre?Object.assign(stack,{w,fl,c,mode,motion,indoor,plane:floorMesh,gas,blend:interpolate,spread,glow,example,impact,plan,cores,pick}):null;
  resize();let q=fieldAt(c,fl,t,interpolate,late),frames=sideFrames(t);
  panel(t,q,frames);plot(t,frames);
  if((mode==='inside'||mode==='cut')&&pre&&markerGroup){
   let shape=motion?U.bending.stage(c,fl,(t-clock[w].at)/60,interpolate,true):null;
   for(let mesh of markerGroup.children)if(mesh.geometry.type==='RingGeometry')mesh.position.z=.08+(shape?U.bending.read(shape,mesh.position.x,mesh.position.y,0):0)
  }
  if(mode==='inside'&&pre)room.draw(q,t,o.floorDisplay)
 }
 function close(){
  stack.close();delete o.fireRoom;delete o.floorDisplay;delete o.fireCut;if(local)player.pause();observer.disconnect();wrapper.remove();
  $('space').removeEventListener('pointerdown',startPick);
  $('space').removeEventListener('pointerup',cutPick);
  root.classList.remove('fireStudy','fireCut');app.scene.remove(plate);texture?.dispose();dispose(plate);mask.clear()
 }
 renderControls();setWorld();return {before,close,hashes,get inside(){return pre&&mode==='inside'?room:null},after(){if(pre&&mode==='stack')stack.position(w,fl)},get drawing(){return !!pre}}
}
U.fireStudy=fireStudy;U.fireData={getField,palette,fieldAt,temperature,slabFor,corePts,windowPos,choosePoint}
})(SiteStudy);
