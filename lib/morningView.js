/* Occupancy review. A selected time is a preview until the viewer opens a scene. */
((U)=>{
'use strict';
const {A1,hm,escapeRoutes:R,egressStudy:E,morning:M,clamp}=U;
function init(player){
 const {$,dialog,link}=U.ui,{state:s}=player;
 const fmt=n=>Math.round(n).toLocaleString('en-US');
 const approx=n=>n===0?'0':n<5?'<10':'≈'+fmt(Math.round(n/10)*10);
 const cameras={1:'morning',2:'liberty',7:'shift'};
 const fast=document.createElement('div');
 fast.id='arrivalTimes';fast.hidden=true;
 fast.innerHTML='<button id="morningOpen" title="Explore arrivals and the shift change">Arrivals ↗</button><button id="earlyLight" title="Go to 06:34 EDT">Dawn</button><button id="rushTime" title="Watch the morning commute at 08:15">Rush hour</button>';
 $('clockBlock').append(fast);
 function clear(){
  if($('modal').open)$('modal').close();
  player.pause();player.setLoop(null,null,false);s.reverse=false;
  player.landings?.close(false);player.egress?.close(false);player.street?.clear();
  player.people?.cancel();player.traffic?.close(false);player.compare?.close?.();player.desk?.clear?.();
  if(s.mode!=='replay')player.closeWorkspace()
 }
 function viewSite(t,go=false){
  clear();player.jump(t);player.camera('skyline');player.changeSpeed(go?60:1);
  if(go)player.play()
 }
 function door(w,t,run=true){
  clear();player.street.stage(cameras[w],t);player.changeSpeed(1);if(run)player.play()
 }
 function follow(a){
  clear();
  const t=a.shift?Math.max(0,a.depart-2):Math.max(a.at,a.enter-20);
  player.jump(t);player.changeSpeed(3);
  if(E.current(a,t)?.street)player.street.select(a,true,true);
  else player.egress.follow(a,t);
  player.play()
 }
 function candidate(w,t,late=false){
  const list=E.build().morning.bins[w];let pick=null,best=Infinity;
  for(const a of list){
   if(late?!a.shift:a.shift||a.responder||!a.surfaceEntry||a.enter<35||a.f<9||a.f>91||a.settled>A1-.5)continue;
   const score=Math.abs((late?a.off:a.enter)-t)+(late?0:Math.max(0,18-a.f)*4);
   if(score<best){pick=a;best=score}
  }
  return pick
 }
 function open(w=1){
  w=[1,2,7].includes(w)?w:1;
  let t=s.t>=A1?27690:Math.round(s.t);
  const marks=[[0,'Midnight'],[18000,'05:00'],[23640,'Dawn'],[27690,'07:41:30'],[29700,'08:15'],[31500,'08:45']];
  dialog('Before the first impact',`<section id="amReview">
   <div class="amTabs" role="group" aria-label="Choose a building">`+[1,2,7].map(k=>'<button data-am-w="'+k+'">'+R.name(k)+'</button>').join('')+`</div>
   <div class="amTime"><b id="amTime"></b><span>EDT · simulated occupancy</span></div>
   <div class="amCounts"><div>Inside now<strong id="amIn"></strong></div><div>Entered since 00:00<strong id="amCame"></strong></div><div>Shift ended<strong id="amLeft"></strong></div></div>
   <svg id="amGraph" viewBox="0 0 600 116" aria-label="Estimated occupancy from midnight to first impact" role="img"></svg>
   <input type="range" id="amScrub" aria-label="Morning time in New York" min="0" max="31590" step="1">
   <div class="amEnds"><span>00:00</span><span>04:23</span><span>08:46:30</span></div>
   <div class="amSlots">`+marks.map(([v,n])=>'<button data-am-t="'+v+'">'+n+'</button>').join('')+`</div>
   <p id="amTotal"></p>
   <div class="amChoices">
    <button id="amOutside">Watch the entrance</button><button id="amLobby">View lobby</button>
    <button id="amInward"></button><button id="amOff"></button></div>
   <div class="amClue" id="amClue"></div>
   <small>Arrival times follow the local 2000 Census work pattern. The model assumes nine-hour shifts for workers who started the previous evening. Individual routes and lighting are illustrative. `+link('docs/arrivals.html','Sources and assumptions')+`</small>
  </section>`,el=>{
   const each=(q,fn)=>el.querySelectorAll(q).forEach(fn);
   let inward,outward;
   function update(){
    const a=M.counts(w,t),one=M.counts(1,t),two=M.counts(2,t);
    $('amTime').textContent=hm(t);
    $('amIn').textContent=approx(a.inside);$('amCame').textContent=fmt(a.entered);$('amLeft').textContent=fmt(a.left);
    $('amScrub').value=t;$('amScrub').setAttribute('aria-valuetext',hm(t));
    $('amTotal').innerHTML='<b>Twin Towers</b> '+approx(one.inside+two.inside)+' inside at '+hm(t)+'. '+(w===7?'WTC 7 is counted separately.':'The 08:46:30 estimate is 17,560, with a standard error of about 1,180.');
    const y=n=>109-100*n/a.reference;
    const path=Array.from({length:177},(_,i)=>'L'+(i*600/176).toFixed(1)+','+y(M.counts(w,i*A1/176).inside).toFixed(2)).join('').slice(1);
    const x=t/A1*600;
    $('amGraph').innerHTML='<g stroke="currentColor" opacity=".19"><path d="M0 9H600 M0 59H600 M0 109H600 M300 0V116"/></g>'+
     '<path d="M'+path+' V115 H0Z" fill="#49988d" opacity=".14"/><path d="M'+path+'" fill="none" stroke="#238c82" stroke-width="3"/>'+
     '<path d="M'+x+' 1V115" stroke="#b47828" stroke-width="2"/><circle fill="#ffbe63" stroke="#855723" stroke-width="1.5" cx="'+x+'" cy="'+y(a.inside)+'" r="5"/>';
    each('[data-am-w]',b=>b.setAttribute('aria-pressed',+b.dataset.amW===w));
    each('[data-am-t]',b=>b.setAttribute('aria-pressed',+b.dataset.amT===t));
    inward=candidate(w,t);outward=candidate(w,t,true);
    $('amInward').innerHTML='Follow an arrival<small>'+hm(inward.enter)+' · floor '+inward.f+'</small>';
    $('amOff').innerHTML='Follow a shift ending<small>'+hm(outward.off)+' · floor '+outward.f+'</small>';
    const evidence=w===1?(t<25200?'The Memorial records a broadcast engineer on North Tower floor 110 from about midnight.':'One North Tower office manager recalled arriving on floor 48 at about 07:30.'):'';
    $('amClue').textContent=evidence||'A person counts inside at the entrance. A shift ending before 08:46:30 does not count as an evacuation.';
   }
   each('[data-am-w]',b=>b.onclick=()=>{w=+b.dataset.amW;update()});
   each('[data-am-t]',b=>b.onclick=()=>{t=+b.dataset.amT;update()});
   $('amScrub').oninput=e=>{t=+e.target.value;update()};
   $('amGraph').onclick=e=>{const q=$('amGraph').getBoundingClientRect();t=Math.round(clamp((e.clientX-q.left)/q.width)*A1);update()};
   $('amOutside').onclick=()=>door(w,t);
   $('amLobby').onclick=()=>{clear();player.egress.choose(w,t,'floor',1,w===7?0:1);player.changeSpeed(1);player.play()};
   $('amInward').onclick=()=>follow(inward);$('amOff').onclick=()=>follow(outward);update()
  })
 }
 $('morningOpen').onclick=()=>open();$('earlyLight').onclick=()=>viewSite(23640,true);
 $('rushTime').onclick=()=>door(1,29700);
 function after(t){fast.hidden=t>=A1||s.mode!=='replay'||!!player.landings?.enabled||!!player.egress?.enabled||!!player.compare?.current||!!player.ground?.enabled}
 function restore(v){
  const w=+[1,2,7].find(k=>k===+v.get('building'))||1;
  const act=v.get('arrivals');
  if(act==='follow'||act==='night')follow(candidate(w,s.t,act==='night'));
  else open(w)
 }
 return {open,follow,after,restore,candidate}
}
U.morning.init=init
})(SiteStudy);
