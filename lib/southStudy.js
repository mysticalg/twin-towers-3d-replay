/* Replay viewpoints and inspection controls. Timings refer to the South
   collapse origin. Each live view hands its current pose back to free orbit. */
((U)=>{
'use strict';
const {C2,clamp,mn,mx,add,scale,smooth,mix,hermite,southSpan:R}=U;
const D=window.WALL_STREET;
const elapsed=f=>(f-D.zero)/D.fps,ref=elapsed(D.eight.frame),late=elapsed(35112);
const shots=[
 // camera, label, in, reference, out, playback, thinner cloud, initial markers
 ['sWall','Wall Street orbit',.61,elapsed(34665),12.57,.25,0,0],
 ['sWest','West forks',4.09,8.93,13.96,.25,0,0],
 ['sWestSteel','West wall split',5.23,9.19,13.67,.125,1,1],
 ['sWestBar','Follow dark strip',7.99,9.11,11.38,.125,0,0],
 ['sABC','Upright and dust',7.79,8.74207,10.87,.125,0,0],
 ['sArc','Inclined end',10.95,12.34567,14.2,.125,0,0],
 ['sRim','Late pale rim',12.75,14.1141,16.9,.125,0,0],
 ['sCurl','Outer dust curl',10.87,16.58323,21.44,.25,0,0],
 ['sRibs','The eight ends',7.29,ref,9.98,.125,0,1],
 ['sSplit','Upper section clears',5.86,9.22,13.46,.25,1,1],
 ['sWake','Trails in motion',5.43,12.63,32.47,.5,0,0],
 ['sTurn','Follow the fork',4.04,8.63,16.18,.25,1,0],
 ['sLanding','Street approach',8.76,13.47,18.86,.25,0,0],
 ['sPanels','Torn panels',7.01,11.27,13.96,.25,1,1],
 ['sBlade','Inclined strip',8.57,11.6,15.38,.25,1,0],
 ['sStems','Uprights in dust',19.73,late,27.19,.25,0,1],
 ['sScar','North wall marks',8.34,26.6,35,.5,1,0]
];
const byName=Object.fromEntries(shots.map(q=>[q[0],q]));
const lens=(key,t)=>{
 const q=byName[key];if(!q)return;
 const time=clamp(t,q[2],q[4]);
 function centred(p,dx,dy,dz,bearing,pitch,span,fov){
  return [p[0]+dx,p[1]+dy,p[2]+dz,bearing,pitch,span,fov]
 }
 if(key==='sWest')return [-11,-111,213,-156,11,199,33];
 if(key==='sWestSteel')return [-16,-110,165,-119,22,123,37];
 if(key==='sWestBar'){
  const e=U.westFork.panels[0],p=U.westFork.centre(e,time);
  return centred(p,2,2,7,-44+7*smooth(8.,11.24,time),10,45,31)
 }
 if(key==='sABC'||key==='sArc'||key==='sRim'){
  const i=['sABC','sArc','sRim'].indexOf(key),model=U.southTrace;
  const p=model.center(model.tracks[i],time);
  return centred(p,i===0?2.:3.,0,-6.,[-9,5,22][i],i===2?6:1,[48,55,34][i],22)
 }
 if(key==='sCurl'){
  const at=clamp(time-1.39,9,15.9),p=U.southTrace.center(U.southTrace.tracks[4],at);
  return centred(p,-8.,-3.,-2.,8.+15*smooth(10.87,18.1,time),12,128,38)
 }
 if(key==='sWall')return [94.60355,-112.678,345.011,127.898716,-31.30065,136.635,17.845];
 if(key==='sRibs'){
  const p=R.locate(R.marks[2],time),u=smooth(7.84,9.78,time);
  return centred(p,1.31,6.42,3.-4.12*u,134.89,-26.14+5.14*u,57+u*11.71,15.3)
 }
 if(key==='sSplit'){
  // A side view makes the space between the two broken edges visible.
  const g=R.axes(time),upper=R.upper(g,-19,6),lower=R.lower(g,-18,14.45);
  const u=smooth(6.37,10.96,time),v=smooth(10.73,13.46,time);
  return centred(add(scale(upper,.57),lower,.43),-1.43+4.1*u,3.,-7.6-11*u+13*v,
    159.6+8.3*u-7.41*v,-7.85+2.08*u+30.7*v,123+17*u+56*v,40.8)
 }
 if(key==='sWake'){
  const p=R.lead(time),u=smooth(6.7,15.15,time);
  const trail=smooth(15.15,32.4,time);
  return centred(p,-11.8-44*u+36*trail,16.-40*trail,-12+137*u-31*trail,
   133.+36.8*u+9*trail,-11.5+25.5*u+4*trail,181+141*u+20*trail,43.5+9.1*u+12*trail)
 }
 if(key==='sTurn'){
  const g=R.axes(time),a=R.surface(g,-20,0),b=R.surface(g,14,0);
  const u=smooth(4.1,14.73,time),v=smooth(12.07,15.54,time);
  return centred(add(scale(a,.54),b,.46),-12.-24*u,.5,18*u-8+13*v,127+41*u+31*smooth(5.11,8.9,time)*(1-smooth(9.6,13.92,time)),-11.5+37*u,121+43*u,48.3)
 }
 if(key==='sLanding'){
  // Stationary low viewpoint in the Church Street corridor. Tilt down
  // without driving the eye through the building that masks the sightline.
  const u=smooth(9.37,15.63,time);
  const p=[235.8,-237.5,2.71],az=157.5+19.6*u,el=-58.97+32.89*u;
  const a=U.rad*az,b=U.rad*el,r=139-21*u,d=r*Math.cos(b),fov=59.+6.*u;
  return [p[0]-d*Math.sin(a),p[1]-d*Math.cos(a),p[2]-r*Math.sin(b),az,el,2*r*Math.tan(.5*fov*U.rad),fov]
 }
 if(key==='sPanels'){
  const a=R.partPose(R.units[0],time).pt(6,3),b=R.partPose(R.units[1],time).pt(5,4);
  const u=smooth(7,12.9,time);
  return centred(add(scale(a,.5),b,.5),0,-1,3,-97-26*u,1+32*u,76-14*u,42.477)
 }
 if(key==='sBlade'){
  const p=time<R.bladeAt?R.surface(R.axes(time),25.5,19):R.partPose(R.units[3],time).pt(2.5,4);
  return centred(p,0,0,2,43+14*smooth(9.6,14,time),-5+24*smooth(12.,14.2,time),62,49)
 }
 if(key==='sStems')return [72.,-94.,201,129.33,-10.,132,25.21];
 if(key==='sScar')return [31.94,-15.18,228.14,106.,-6.,61.,24.]
};
for(const [key,,a,t] of shots)U.choices[key]=lens(key,t);
function open(player,key){
 const q=byName[key],s=player.state,o=player.app.opt;
 if(!q)return;
 player.pause();
 if(s.mode!=='replay')player.closeWorkspace();
 if(player.compare.current)player.compare.close();
 if(s.reverse)player.reverse();
 if(player.desk)player.desk.untrack();
 Object.assign(o,{wakeFocus:key==='sWake',thinBank:!!q[6],ribPoints:!!q[7],peel:true,standing:true,crossMarks:true,towers:true,debris:true,illustrated:true,trails:true,clouds:true,core:true});
 Object.assign(o,{smoke:true,puffs:true,cutaway:false,slice:false});
 player.jump(C2+q[3]);player.setLoop(C2+q[2],C2+q[4]);
 player.camera(key);player.changeSpeed(q[5]);player.request()
}
function match(player,stems=false){
 const q=stems?[35112,35106,35202]:[D.eight.frame,34632,34715];
 if(player.state.reverse)player.reverse();
 if(player.state.mode!=='replay')player.closeWorkspace();
 player.app.opt.wakeFocus=false;player.app.opt.thinBank=false;
 player.app.opt.ribPoints=true;
 player.compare.open('U004',q[0]);
 player.setLoop(C2+elapsed(q[1]),C2+elapsed(q[2]));player.changeSpeed(.25)
}
function fieldMatch(player,id,frame){
 const rig=window.RIGS.find(r=>r.id===id);if(!rig)return;
 if(player.state.reverse)player.reverse();
 if(player.state.mode!=='replay')player.closeWorkspace();
 Object.assign(player.app.opt,{thinBank:false,wakeFocus:false,peel:true,towers:true,clouds:true,trails:true,illustrated:true,debris:true,cutaway:false,slice:false});
 player.compare.open(id,frame);
 const [first,last]=rig.interval,at=f=>C2+(f-rig.frameAtZero)/rig.rate;
 player.setLoop(at(first),at(last));player.changeSpeed(.25);player.request()
}
function setUp(){
 const {$,all,link,ico,popup,popupClose}=U.ui;
 const p=U.player,s=p.state,o=p.app.opt,wrap=$('spanTools');
 const menu=$('spanMenu'),labels=$('ribPoints'),thin=$('thinBank');
 menu.onclick=()=>{
  let u=s.t-C2;
  let text='<h3>South Tower · falling wall</h3><div class="grid">'+shots.map(([key,label])=>'<button class="'+(s.camera===key?'active':'')+'" data-spanview="'+key+'">'+label+'</button>').join('')+'</div>';
  text+='<p>Choose a loop and press Play. Drag to orbit. Wall Street starts as the ends emerge. Upper section clears shows the gap from the side. Hidden paths and landings are estimates.</p>';
  text+='<hr><h3>Compare archive views</h3><div class="grid"><button id="spanHelo">WCBS · West</button><button id="spanABC">ABC · Upright</button></div><p>'+link('docs/west-forks.html','How the trails were estimated')+'</p>';
  text+='<hr><h3>From Wall Street · G26D148</h3><div class="grid"><button id="spanFork">19:16 · Fork</button><button id="spanLate">19:31 · Uprights</button></div><p>'+link(source(u),'Step through the recording')+'</p>';
  text+='<div class="grid"><button id="spanIndex">All records</button><button id="spanExit">Resume event</button></div>';
  popup('spanMenu',text,el=>{
   for(const b of all('[data-spanview]',el))b.onclick=()=>{popupClose();open(p,b.dataset.spanview)};
   $('spanHelo').onclick=()=>{popupClose();fieldMatch(p,'R5192',1485)};
   $('spanABC').onclick=()=>{popupClose();fieldMatch(p,'R0639',2724)};
   $('spanFork').onclick=()=>{popupClose();match(p,false)};
   $('spanLate').onclick=()=>{popupClose();match(p,true)};
   $('spanIndex').onclick=()=>{popupClose();p.workspace('evidence',{source:'SouthWall'})};
   $('spanExit').onclick=()=>{popupClose();if(p.compare.current)p.compare.close();if(s.mode!=='replay')p.closeWorkspace();o.wakeFocus=false;o.thinBank=false;o.ribPoints=false;p.setLoop(null,null,false);p.camera('director');p.changeSpeed(1);p.play()}
  },351)
 };
 labels.onclick=()=>{p.change('ribPoints',!o.ribPoints);p.request()};
 thin.onclick=()=>{if(o.wakeFocus)p.change('wakeFocus',false);else p.change('thinBank',!o.thinBank);p.request()};
 let last='';
 return t=>{
  let live=s.scene==='replay'&&!p.egress?.enabled&&!p.fire&&((t>C2-3.2&&t<C2+38.2)||byName[s.camera]);
  if(wrap.hidden===!!live){wrap.hidden=!live;$('world').classList.toggle('spanOn',!!live)}
  if(!live)return;
  let tag=[o.ribPoints,o.thinBank,o.wakeFocus,s.camera,t-C2>=16,s.mode].join(':');
  if(last===tag)return;last=tag;
  for(const [el,sel]of [[labels,o.ribPoints],[thin,o.thinBank||o.wakeFocus]]){
   el.classList.toggle('active',sel);el.setAttribute('aria-pressed',sel?'true':'false')
  }
  menu.title=byName[s.camera]?.[1]||'South Tower · fork, panels and uprights';
  menu.setAttribute('aria-label','South Tower studies · '+menu.title);
  thin.textContent=o.wakeFocus?'All dust':o.thinBank?'Restore dust':'Thin dust';
  thin.title=o.wakeFocus?'Only moving wakes are highlighted. Restore the whole dust cloud.':'Reduce the surrounding cloud to inspect the estimated paths';
  $('spanRecord').href=/^s(West|ABC|Arc|Rim|Curl)/.test(s.camera)?'docs/west-forks.html':source(t-C2)
 }
}
function source(t){return 'docs/wall-street.html#panel='+(t<16?'fork&f=34660':'uprights&f=35112')}
U.southStudy={shots,byName,elapsed,lens,ref,late,open,match,fieldMatch,setUp,source};
})(SiteStudy);
