/* Source studies for the master clock. All time jumps use the replay clock. */
((U)=>{
'use strict';
const {C2,C1,C7,E7,END,clamp,hm}=U;
const {$,all,esc,ico,option,link,dialog}=U.ui;
const tabs={site:'Site smoke',ground:'Ground Zero',seven:'WTC 7',ir:'Infrared',soot:'Soot',motion:'Tracks'};
const sides={E:'East',N:'North',W:'West',S:'South'};
const cameras={E:'sevenEast',N:'sevenFront',W:'sevenWest'};
const keys={'?':'#c7cfce','.':'#729398',O:'#1e3945',S:'#edbc52',F:'#ef7e3d',X:'#bd3923',L:'#eeefeb'};
const names={'?':'Obscured','.':'Intact',O:'Open',S:'Spot',F:'Inside',X:'External',L:'Louver / symbol'};
function dayControls(player){
 const {app,view,compare,state:s,desk}=player,button=$('dayNote'),menu=$('dayMenu');
 const tag=document.createElement('button');tag.type='button';tag.id='patchMark';tag.hidden=true;
 tag.title='Inspect the patch, its height range and the two recordings';tag.setAttribute('aria-haspopup','dialog');
 tag.innerHTML='<b>IR</b> <span>Height estimate</span>';tag.onclick=()=>open('ir');$('world').append(tag);
 let actions=[],focus=null,lastMap=null,lastCell=null,mode='site';
 function go(t,cam,rate=1,clip=null,n=null,run=false,option={}){
  $('modal').close();player.pause();
  if(s.mode!=='replay')player.closeWorkspace();
  compare.close();desk.clear();player.setLoop(null,null,false);s.reverse=false;
  focus=null;app.opt.sootIndex=0;app.opt.wallView=0;app.opt.pathIndex=app.opt.lightId=0;
  for(let k of ['isolate','slice','cutaway','exposeHeat','line','framing'])app.opt[k]=U.opts[k];
  if(t>C2&&cam!=='irContext'&&cam!=='irLow'){
   Object.assign(app.opt,{clouds:true,smoke:true,siteSmoke:true,seven:true,sevenFires:true,sevenDust:true})
  }
  if(U.isInfraView(cam))Object.assign(app.opt,{towers:true,thermal:true});
  Object.assign(app.opt,option);
  player.jump(t);player.changeSpeed(rate);if(Array.isArray(cam))player.camera('custom',cam);else player.camera(cam);
  if(clip){
   compare.open(clip,n);
   if(cam==='match'&&U.recordings[clip]?.camera!=null)player.camera('match',null,U.recordings[clip].camera);
   if(!$('overlay').classList.contains('active'))$('overlay').click()
  }
  if(run)player.play()
 }
 function act(label,fn,sub='',cls=''){
  const idx=actions.push(fn)-1;
  return '<button type="button" class="visit '+cls+'" data-visit="'+idx+'"><span>'+esc(label)+'</span>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</button>'
 }
 function site(){
  let a=[[C2+143,'First cloud','South Tower'],[36900,'Site plume','North Tower standing'],[C1+163,'Second cloud','Street level and above'],[38340,'After both collapses','High plume'],[41295,'Smoke near WTC 7','Changing visibility'],[48600,'Early afternoon','Low haze and rising smoke'],[57120,'WTC 7 burning','West and north views'],[62440,'Before WTC 7 fell','Skyline'],[C7+62,'New dust front','WTC 7'],[END,'End of replay','Estimated continuation']];
  return `<p>The low dust fronts spread through the streets. A separate, higher plume continues to rise from the site. The replay estimates their shape and drift between camera views.</p>
   <h3>Follow a dust front</h3><div class="studyActions">`+[
     ['South Tower',C2+6,[40,-67,59,193,49,1140,43],'Across the plaza'],
     ['North Tower',C1+6,[0,-36,104,22,55,861,36],'West and Church Streets'],
     ['WTC 7',E7-1,[50,183,38,-9,65,827,47],'North from Barclay Street'],
     ['Greenwich St',E7+7,[23,180,60,-15.8,-10,175,30.7],'Street view toward WTC 7']
    ].map(([name,at,lens,desc])=>act(name,()=>go(at,lens,1,null,null,true,{rollingDust:true,thinBank:false,city:true,ground:true}),desc)).join('')+
    `</div><h3>Smoke and dust through 18:00</h3><div class="studyActions">`+act('Follow the plume',()=>go(C2-3,'lateSky',300,null,null,true),'300× · about 96 seconds','hot')+
    act('Dust reaching WTC 1',()=>go(36053,'nDust',20,null,null,false,{soot:true,smokeFill:true}),'10:00:53 · play at 20×')+
    act('North Tower · smoke',()=>go(36600,'nSmoke',1,null,null,false,{soot:true,smokeFill:true}),'10:10 · compare with soot')+
    act('Watch WTC 7 fall',()=>go(E7-7,'director',.5,null,null,true),'0.5× · guided view')+
   `</div><h3>Visit a time · EDT</h3><div class="studyActions moments">`+a.map(([t,k,b])=>act(hm(t).slice(0,5)+'  '+k,()=>go(t,t===41295?'sevenSW':t===57120?'sevenWest':t===62440?'lateSky':'dayPlume',t<C7+10?120:60),b)).join('')+
   `</div><p class="quiet">The model does not separate individual particles by origin. The last part of the afternoon is an extrapolation. Relative opacity is for visual comparison only.</p><div class="dayLinks">`+
   link('docs/afternoon.html','Time and source notes')+link('docs/smoke-motion.html','Smoke comparison')+link('data/site-plume.csv','Model controls')+'</div>'
 }
 function seven(){
  let a=[['West Street · Roof', 'L466',0,'director'],['Skyline · Pan','R2142',5900,'director'],['Street corridor','R2942',304,'sevenStreet']];
  if(lastMap===null)lastMap=SEVEN.maps.reduce((i,m,j)=>Math.abs(m.at-s.t)<Math.abs(SEVEN.maps[i].at-s.t)?j:i,0);
  return `<div class="studyActions">`+act('Replay the collapse',()=>go(E7-7,'director',.5,null,null,true),'17:20:38 · 0.5×','hot')+
   act('East penthouse',()=>go(E7-1.7,'sevenRoof',.25),'First movement · 17:20:45')+
   act('North roofline',()=>go(E7+6.9,'seven',.25),'Descent · about 17:20:52')+act('Southwest corner',()=>go(54780,'sevenSW',1),'Damage · approximate extent')+
   `</div><h3>Compare the recordings</h3><div class="studyActions three">`+a.map(([k,id,n,cam])=>act(k,()=>go(U.sourceTime(U.recordings[id],n),cam,.5,id,n),id+(U.recordings[id].camera?' · fitted':' · time only'))).join('')+
   `</div><h3><label for="sevenChart">WTC 7 · Window observations</label></h3>
    <div class="mapSelector"><button id="prevChart" aria-label="Previous chart">‹</button><select id="sevenChart">`+SEVEN.maps.map((m,i)=>option(i,hm(m.at)+' · '+sides[m.face]+' · Fig. 5–'+m.fig,i===lastMap)).join('')+
    `</select><button id="nextChart" aria-label="Next chart">›</button></div>
    <canvas id="windowMap" tabindex="0" aria-label="Window chart. Select a cell or use arrow keys to read a window."></canvas>
    <div class="mapLegend">`+Object.entries(keys).map(([k,c])=>'<span><i style="background:'+c+'"></i>'+names[k]+'</span>').join('')+`</div>
    <div class="cellLine"><output id="windowValue" aria-live="polite"></output><button class="primary" id="seeChart">Open in 3D</button></div>
    <p class="quiet">Read the façade from outside, left to right. Two separate charts cover 15:55. Shaded cells with no clear view give no evidence about fire there. The 3D transitions between observations are estimates.</p>
    <div class="dayLinks">`+link('docs/afternoon.html','Methods and timing')+link('data/seven-windows.csv','20 charts')+link('data/seven-roofline.csv','Roofline')+'</div>'
 }
 function chart(){
  const el=$('windowMap'),g=el.getContext('2d'),dropdown=$('sevenChart'),selector=$('windowValue');
  let m,n,r,cx,cy,dx,dy;
  const l=35,w=1080,h=278;
  el.width=w;el.height=h;
  function paint(){
   g.fillStyle='#f9faf8';g.fillRect(0,0,w,h);
   g.textAlign='center';g.textBaseline='middle';g.font='600 20px Segoe UI';
   for(let i=0;i<r;i++){
    g.fillStyle='#142c36';g.fillText(m.first+i,16,(r-.5-i)*dy+3);
    for(let j=0;j<n;j++){
     g.fillStyle=keys[m.rows[i][j]];
     g.fillRect(l+dx*j,3+dy*(r-1-i),dx-1.8,dy-2.6)
    }
   }
   g.lineWidth=5;g.strokeStyle='#07b89d';g.strokeRect(l+dx*cx-1,2+dy*(r-1-cy),dx,dy);
   g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(l+dx*cx-3,dy*(r-1-cy),dx+4,dy+4);
   lastCell=[lastMap,cx,cy];
   let id=(m.first+cy)+'-'+SEVEN.names[m.face][cx];
   selector.textContent=sides[m.face]+' · '+id+' · '+SEVEN.key[m.rows[cy][cx]]
  }
  function choose(idx){
   lastMap=clamp(idx,0,SEVEN.maps.length-1);
   dropdown.value=lastMap;m=SEVEN.maps[lastMap];r=m.rows.length;n=m.rows[0].length;
   dx=(w-l-4)/n;dy=(h-4)/r;
   $('prevChart').disabled=lastMap===0;$('nextChart').disabled=lastMap===SEVEN.maps.length-1;
   let pos=-1;
   for(let v of ['X','F','S','O','.']){pos=m.rows.join('').indexOf(v);if(pos>=0)break}
   pos=Math.max(0,pos);cx=pos%n;cy=Math.floor(pos/n);
   if(lastCell?.[0]===lastMap){cx=lastCell[1];cy=lastCell[2]}
   paint()
  }
  choose(lastMap);
  dropdown.onchange=()=>choose(+dropdown.value);$('prevChart').onclick=()=>choose(lastMap-1);$('nextChart').onclick=()=>choose(lastMap+1);
  function select(e){
   let box=el.getBoundingClientRect();
   cx=clamp(Math.floor(((e.clientX-box.left)*w/box.width-l)/dx),0,n-1);
   cy=r-1-clamp(Math.floor(((e.clientY-box.top)*h/box.height-3)/dy),0,r-1);
   paint()
  }
  el.onpointermove=e=>{if(e.pointerType==='mouse')select(e)};el.onpointerdown=select;
  el.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   cx=clamp(cx+(e.key==='ArrowRight')-(e.key==='ArrowLeft'),0,n-1);
   cy=clamp(cy+(e.key==='ArrowUp')-(e.key==='ArrowDown'),0,r-1);paint()
  };
  $('seeChart').onclick=()=>{
   go(m.at,cameras[m.face],1);let z=U.sevenStudy.z;
   focus={point:U.sevenStudy.point(m.face,U.sevenStudy.modules[m.face][cx],(z[m.first+cy]+z[m.first+cy+1])*.5,.25),
    name:(m.first+cy)+'-'+SEVEN.names[m.face][cx],text:selector.textContent+' · '+hm(m.at)+' EDT',tab:'seven',t:m.at,cam:cameras[m.face]}
  }
 }
 function infrared(){
  const [a,b]=[U.recordings.R3154,U.recordings.R3155];
  const jump=(id,n,view='irLow')=>go(U.sourceTime(U.recordings[id],n),view,.25,id,n);
  return `<h3>North Tower · East wall</h3><p>A small bright patch repeats below the mechanical band on the east side of the North Tower. The displayed signal could include a reflection. The recordings alone do not establish a lower-floor fire.</p>
    <div class="studyActions">`+
    act('Compare tape 5',()=>jump(a.id,731),'09:16:14 · two edges','hot')+
    act('Compare tape 6',()=>jump(b.id,191),'09:16:59 · repeat view')+
    act('See both towers',()=>jump(a.id,62,'irContext'),'Model and recording')+
    act('Look up from the street',()=>jump(b.id,191,'irAngle'),'Approximate viewing angle')+
    `</div><div class="dayDatum"><strong>Near floor 67 · estimated</strong>
    <p>The hatched area spans roughly floors 62–71 in alternative fits. Colour shows the common part of the patch in 38 aligned frames. The projected image follows the available frames. Turn off <b>On wall</b> for the fixed composite.</p></div>
    <p>Gold rings follow the patch. Short dashed lines mark measured wall edges. Cyan circles follow small moving points. Select the crosshair below the video to hide those marks.</p>
    `+U.irMenu({go,act,player})+`
    <h3>Camera readout · Tape 5</h3><p>At frames 52–53, part of the patch crosses the lower edge of the target box. The readout changes at the same time. These are instrument displays, with unknown lag and no surface calibration.</p>
    <div class="studyActions moments tempReads">`+INFRA.readings.filter(x=>x[2]==='AUTO-H').map(([i,j,m,v,n])=>act(v,()=>jump(a.id,n,'irContext'),'f '+i+'–'+j)).join('')+`</div>
    <h3>Could this be a reflection?</h3>
    <p>Trace a hypothetical ray from the camera. With a flat wall it reaches a column on WTC 2 near floor 82. A one-degree change can send it past the corner. The replay hides the moving smoke for this test.</p>
    <div class="studyActions">`+act('Test the geometry',()=>go(33360,'irRay',.25,null,null,false,{rayAngle:0}),'Compare three angles')+act('Inspect the other wall',()=>go(33360,'irEnd',.25,null,null,false,{rayAngle:0}),'09:16 · WTC 2 north')+`</div>
    <h3>Step through the recordings</h3><div class="studyActions moments">`+
    INFRA.moments.map(([id,n,k])=>act(k,()=>jump(id,n,INFRA.clips[id].point[n]?'irLow':'irContext'),(id==='R3154'?'5':'6')+' · f '+n+' · IR '+U.irClock(id,n))).join('')+
    `</div><p class="quiet">The camera clock runs about 2 min 50 s ahead of the estimated local time. Allow ±15 s. The printed scale clips at 120 °C. The colours cannot supply a reliable surface temperature.</p>
    <div class="dayLinks">`+link('docs/infrared.html','Geometry and limits')+link('data/infrared-patch.csv','771 patch centres')+link('data/infrared-points.csv','22 candidate paths')+'</div>'
 }
 function open(name){
  mode=Object.hasOwn(tabs,name)?name:'site';actions=[];
  let controls={act,go,player,focus:f=>{focus=f},reopen:()=>open(mode)};
  let page=mode==='ground'?'<h3>After the collapses</h3><p>Compare what remained across the site. Later surveys are dated separately.</p><div class="studyActions gzActions">'+
     act('Explore the site',()=>player.ground.open('site'),'Roofs, standing walls and debris')+
     act('Heat survey',()=>player.ground.open('heat'),'16 Sep · USGS samples A–H')+
     act('Aerial photograph',()=>player.ground.open('aerial'),'23 Sep · NOAA')+
     '</div><div class="dayLinks">'+link('docs/ground-zero.html','Evidence and limits')+link('data/thermal-samples.csv','USGS samples')+'</div>':mode==='motion'?player.motion.page(controls):mode==='ir'?infrared():mode==='seven'?seven():mode==='soot'?U.sootPage?.(controls):site();
  let tabsHTML=Object.entries(tabs).map(([k,title])=>'<button type="button" data-study="'+k+'" aria-pressed="'+(k===mode)+'">'+title+'</button>').join('');
  dialog('Day studies','<div class="dayTabs" role="group" aria-label="Study">'+tabsHTML+'</div><div class="dayPage">'+page+'</div>',el=>{
   all('[data-study]',el).forEach(b=>b.onclick=()=>open(b.dataset.study));
   all('[data-visit]',el).forEach(b=>b.onclick=()=>actions[+b.dataset.visit]());
   if(mode==='seven')chart();
   if(mode==='motion')player.motion.bind(controls);
   if(mode==='soot')U.bindSootPage?.(controls);
  })
 }
 function relevant(){
  if(compare.current&&(app.opt.pathIndex||app.opt.lightId))return 'motion';
  if(compare.current?.anchor==='I'||U.isInfraView(s.camera))return 'ir';
  if(compare.current?.id==='R6387'||U.sootActive?.(s.t,app.opt))return 'soot';
  if(focus?.cam===s.camera&&Math.abs(focus.t-s.t)<1)return focus.tab;
  if(compare.current?.anchor==='7'||s.camera.startsWith('seven')||s.t>=E7-110&&s.t<E7+86)return 'seven';
  return 'site'
 }
 menu.onclick=()=>open(relevant());
 player.showStudy=open;
 player.motion=U.motionTools({player,go,open});
 player.showChart=fig=>{
  let j=SEVEN.maps.findIndex(m=>m.fig===Number(fig));
  if(j<0)return;
  lastMap=j;lastCell=null;open('seven')
 };
 const study=U.studyTools?.({player,go,open}),thermalTools=U.irTools(player,open,place);
 const bar=document.createElement('div'),end=document.createElement('button');
 bar.id='irTest';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','Reflection test · assumed rotation of surface normal');
 bar.innerHTML='<button id="irTheory" title="Read about this hypothesis">Hypothetical ray</button><button data-az="2">−1°</button><button data-az="0">Flat 0°</button><button data-az="1">+1°</button><button id="irZoom"></button>';
 end.id='irHit';end.type='button';end.hidden=true;end.setAttribute('aria-haspopup','dialog');
 $('world').append(bar,end);
 const changes=all('[data-az]',bar);
 $('irTheory').onclick=end.onclick=()=>open('ir');
 $('irZoom').onclick=()=>player.camera(s.camera==='irEnd'?'irRay':'irEnd');
 changes.forEach(b=>b.onclick=()=>player.change('rayAngle',+b.dataset.az));
 const pin=INFRA.patch;
 const paths=INFRA.rays.map(r=>r.face==='miss'?pin.map((x,i)=>x+(r.end[i]-x)*(-72.0538-pin[1])/(r.end[1]-pin[1])):r.end);
 let lastOptics='';
 function optics(t,visible){
  const show=!!(visible&&U.rayView(s.camera));
  if(show===bar.hidden){bar.hidden=!show;$('world').classList.toggle('inRays',show)}
  if(!show){end.hidden=true;return}
  const i=clamp(Math.round(app.opt.rayAngle),0,2),zoom=s.camera==='irEnd';
  if(lastOptics!==i+s.camera){
   lastOptics=i+s.camera;
   changes.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.az===i)));
   $('irZoom').textContent=zoom?'Both towers':'Closer';
   end.textContent=i===1?'Misses corner':'WTC 2 · F'+(i===0?'82':'81');
   end.title=i===1?'The ideal reflected ray misses WTC 2.':'Approximate intersection with the north wall. The calculation assumes a mirror.';
   end.classList.toggle('miss',i===1)
  }
  const [w,h]=view.dims;place(end,paths[i],w,h,15,-36)
 }
 const mark=document.createElement('button');mark.hidden=true;mark.id='studyMark';mark.type='button';
 mark.setAttribute('aria-haspopup','dialog');$('world').append(mark);mark.onclick=()=>{if(focus)open(focus.tab)};
 function place(el,p,w,h,xOffset=0,yOffset=0){
  const [x,y,z]=view.project(p);
  el.hidden=z< -1||z>1||x<0||x>w||y<0||y>h;
  if(!el.hidden){
   let ix=clamp(x+xOffset,6,w-el.offsetWidth-8),iy=clamp(y+yOffset,4,h-el.offsetHeight-5);
   el.style.transform='translate('+Math.round(ix)+'px,'+Math.round(iy)+'px)';
   el.style.setProperty('--pointerX',(x-ix)+'px');el.style.setProperty('--pointerY',(y-iy)+'px')
  }
 }
 let current='',wasFocus;
 return t=>{
  let active=s.scene==='replay'&&s.mode==='replay';study?.(t,active);
  const isIR=U.isInfraView(s.camera)||compare.current?.anchor==='I',visible=active&&app.ctx.irOn;
  optics(t,visible);thermalTools(t,visible);
  const [w,h]=view.dims;
  if(visible&&app.camera.position.x>31.83&&s.camera!=='irEnd'&&!['irVent','irSouth'].includes(s.camera)&&(!app.ctx.irCurrent||app.ctx.irCurrent.kind===1||!app.opt.irProject&&!app.ctx.irCurrent.south))place(tag,INFRA.patch,w,h,Math.max(13,h*.075),-Math.max(24,h*.072));else tag.hidden=true;
  let show=active&&focus&&focus.cam===s.camera&&Math.abs(t-focus.t)<1;
  if(show){
   if(wasFocus!==focus){mark.textContent=focus.name;mark.title=focus.text;wasFocus=focus}
   place(mark,focus.point,w,h,13,-33)
  }else mark.hidden=true;
  let b='',tab='site';
  let trace=active&&player.motion.caption();
  if(trace){tab='motion';b=trace}
  else if(active&&isIR){
   tab='ir';b=!U.irWindow(t)?'Go to IR recordings':!app.opt.thermal?'IR layer hidden':U.rayView(s.camera)?'Reflection hypothesis':app.ctx.irCurrent?.south||['irVent','irSouth'].includes(s.camera)?'WTC 2 · Louver study':app.ctx.irCurrent?.row&&app.opt.irProject?'IR · Screen projection':'IR · Estimated height'
  }else if(active&&(U.sootActive?.(t,app.opt)||compare.current?.id==='R6387')){tab='soot';b='Façade evidence'}
  else if(show){b=focus.tab==='seven'?'Window chart':'Soot evidence';tab=focus.tab}
  else if(active&&t>C2+45){
   if(t>E7-70&&t<E7+29){
    tab='seven';b=t<E7?'Roof observations':t<E7+6.9?'East penthouse':t<E7+6.9+U.sevenStudy.last[0]?'Plotted roofline':'Estimated continuation'
   }else if(s.camera.startsWith('seven')&&t<E7){tab='seven';b='Window charts'}
   else if(t<C1-7||t>C1+45)b=t>E7+29?'Late plume · estimated':'Dust & smoke · estimated'
  }
  if(b!==current){current=b;button.hidden=!b;button.textContent=b+'  ›';button.onclick=()=>open(tab)}
 }
}
U.dayControls=dayControls
})(SiteStudy);
