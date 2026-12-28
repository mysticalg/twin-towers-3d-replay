/* In-scene inspector for estimated perimeter-wall trajectories. */
((U)=>{
'use strict';
const R=U.steelRoutes;
if(!R)return;
const {T,C1,C2,clamp,smooth,mix}=U;
const {max,min,sin,cos,hypot,abs,PI}=Math;
const compass=['North','East','South','West'];

function source(e){
 return 'WTC '+e.w+' · '+compass[e.side].toLowerCase()+' wall · near floor '+e.floor
}
function phase(e,d){
 return d<e.rel?'On the wall':d<e.at?'In flight':d<e.stop?(e.kind==='breach'?'Inside the breach':e.kind==='column'?'Catching':'Settling'):e.id==='F20'?'At floor 20':e.id==='F17'?'At floor 17':e.kind==='breach'?'At floor 8':e.kind==='column'?'At floor 29':'At rest'
}
// Fit the whole flight using the projected footprint of the path.
// A high view can foreshorten a very long drop. Fit once per piece.
const plans=new Map();
function overview(e){
 if(plans.has(e))return plans.get(e).slice();
 const angle={B5:68,B4:71,W90:-52,B6:220,B7:122,A3:246,A4:67,A5:-49,F20:158,F17:155,WG:169,GE:173,GS:166,GN:172};
 const el={B5:42,B4:39,WG:57,GN:60,GE:58,F20:42,F17:45,GS:48};
 const a=angle[e.id]??[29,109,202,-50][e.side],b=el[e.id]??42;
 const theta=a*PI/180,phi=b*PI/180;
 const eye=new T.Vector3(sin(theta)*cos(phi),cos(theta)*cos(phi),sin(phi));
 const right=new T.Vector3(-cos(theta),sin(theta),0),top=eye.clone().cross(right);
 const pts=Array.from({length:64},(_,i)=>new T.Vector3(...R.center(e,mix(e.rel,e.stop,i/63))));
 const pos=pts[0].clone().lerp(pts.at(-1),.5);
 const fov=26,tan=Math.tan(fov*PI/360);
 let h=pts[0].distanceTo(pts.at(-1))*1.42;
 for(let k=0;k<7;k++){
  const d=h/(2*tan),xs=[],ys=[];
  for(const point of pts){
   const diff=point.clone().sub(pos),f=d/max(10,d-diff.dot(eye));
   xs.push(f*diff.dot(right));ys.push(f*diff.dot(top))
  }
  pos.addScaledVector(right,(min(...xs)+max(...xs))*.45);
  pos.addScaledVector(top,(min(...ys)+max(...ys))*.45);
  h=mix(h,max(100,e.rise*3.17,1.19*(max(...xs)-min(...xs)),1.29*(max(...ys)-min(...ys))),.65)
 }
 const out=[...pos.toArray(),a,b,h,fov];plans.set(e,out);return out.slice()
}
function sight(e,d,wide){
 const P=R.center(e,d),r=e.rel,v=clamp((d-r)/(e.at-r));
 const k=smooth(.12,.89,v),contact=smooth(e.at-.19,e.stop,d);
 const [x,y,z]=P;
 if(wide)return overview(e);
 const size=e.cols===1?17:max(31,e.rise*1.78);
 let a=[-8,92,164,-102][e.side],b=a+35,el=11,m=1.24;
 if(e.area==='bank'){
  // Look back towards WTC 2 during release and round into the street
  // before the assembly drops below the parapet of 130 Liberty.
  a=159;b=e.cols===1?23:14;
  const q=smooth(.29,.94,v);
  const mid=sin(v*PI);
  return [x,y,z+mix(0,.81,contact),mix(a,b,q)-contact*28,9+mid*9,
   size*((e.cols===1?1.12:1.20)+.41*mid-.22*contact),55]
 }
 if(e.area==='wfc'||e.area==='garden'){
  const [last,tilt,span]=({F20:[116,-5,22],F17:[126,12,12],WG:[181,59,20],GE:[109,22,43],GS:[119,25,41],GN:[136,81,31]})[e.id];
  const south=smooth(.105,.875,v),angle=mix(-99,last-360,south);
  const high=e.id==='WG'||e.id==='GN';
  const viewZ=high?max(z,e.id==='WG'?31.6:22):z;
  return [x,y,viewZ,mix(angle,angle-5,contact),mix(4,tilt,smooth(.07,.98,v)),
   mix(size*1.18,span,smooth(.36,1,v)),high?43:51]
 }
 if(e.id==='W90'){a=191;b=329;el=13;m=1.01}
 if(e.id==='B6'){a=-72;b=-107;el=61}
 if(e.id==='B7'){a=82;b=18;el=54}
 if(e.id==='A3'){a=202;b=259;el=55}
 if(e.id==='A5'){a=16;b=2;el=73;m=.88}
 if(e.id==='A4'){a=105;b=160;el=81;m=.93}
 if(e.kind==='layout'){
  el=62;m=1;
  if(e.id==='S3'){a=-103;b=-199;el=68;m=.88}
  if(e.id==='S4'){a=19;b=49;el=63;m=.94}
  if(e.id==='N2'){a=1;b=24;el=65;m=.83}
 }
 return [x,y,z+.05*size*k,mix(a,b,k),mix(3,el,k),size*mix(1.2,m,k),55]
}
function setup(p){
 const {app,view,state:s}=p,{ctx}=app;
 const {$,ico,popupClose}=U.ui,world=$('world');
 const card=document.createElement('aside');
 card.id='steelCard';card.hidden=true;card.setAttribute('aria-label','Trace debris');
 const options=a=>a.map(e=>'<option value="'+e.id+'">'+e.title+'</option>').join('');
 const button=(id,txt,icon,title='')=>'<button id="st'+id+'" title="'+(title||txt)+'">'+(icon?ico(icon):'')+txt+'</button>';
 card.innerHTML='<div class="stHeading">'+ico('path')+'<h3>Trace debris</h3><span>Estimated</span><button id="stFold" type="button"></button><button id="stExit" aria-label="Close debris trace" title="Close and return">'+ico('x')+'</button></div>'+
  '<select id="stPiece" aria-label="Choose a piece of steel">'+
   '<optgroup label="Steel at neighbouring buildings">'+options(R.defs.filter(e=>e.axis))+'</optgroup>'+
   '<optgroup label="Representative pieces in damaged buildings">'+options(R.defs.filter(e=>e.kind==='area'))+'</optgroup>'+
   '<optgroup label="Illustrative pieces in the piles">'+options(R.defs.filter(e=>e.kind==='layout'))+'</optgroup></select>'+
  '<div id="stFrom"></div><div class="stStatus"><b id="stPhase"></b><span id="stRate"></span></div>'+
  '<input id="stScrub" type="range" step=".001" aria-label="Time into this collapse">'+
  '<div class="stTimes">'+button('Release','Source',null,'Go to the estimated release')+button('Strike','Contact',null,'Go to first contact')+button('Land','At rest',null,'Go to the final position')+'</div>'+
  '<div class="stPlay">'+button('Back','Trace back','reverse','Watch in reverse')+button('Replay','Replay','play','Follow this piece from release')+'</div>'+
  '<div class="stTools">'+button('Lock','Follow','target','Track the moving section')+button('Wide','Path','path','Frame the entire path')+button('Guide','Marks',null,'Toggle estimated path and tracking corners')+button('Dust','Dust',null,'Show or hide the usual clouds and dust')+'</div>'+
  '<details id="stProof"><summary>Source and assumptions</summary><p id="stFact"></p><p id="stGuess"></p><a target="_blank" rel="noopener" id="stLink">Read the evidence ↗</a></details>';
 world.append(card);
 let e=null,prev=null,lock=true,wide=false,dust=false,run=0,track=null,brackets=null,guide=true;
 const text=(id,n)=> {let t=$('st'+id);if(t.textContent!==n)t.textContent=n};
 const small=()=>view.dims[0]<605&&view.dims[1]<605||view.dims[1]<326;
 function fold(yes){
  card.classList.toggle('stSmall',yes);
  const btn=$('stFold');
  btn.textContent=yes?'More':'−';
  btn.title=yes?'Show all trace controls':'Minimise trace controls';
  btn.setAttribute('aria-label',btn.title);
  btn.setAttribute('aria-expanded',String(!yes));
  card.scrollTop=0;p.request()
 }
 $('stFold').onclick=()=>fold(!card.classList.contains('stSmall'));
 const pressed=(id,v)=>$('st'+id).setAttribute('aria-pressed',String(v));
 function marks(){
  if(track){app.scene.remove(track);track.traverse(n=>{n.geometry?.dispose();n.material?.dispose()});track=null;brackets=null}
  if(!e)return;
  // Real scene lines share depth with the steel, roofs and tower skin.
  track=new T.Group();track.name='Estimated steel path · '+e.id;
  const line=(pts,col,dashed=false)=>{
   const geo=new T.BufferGeometry().setFromPoints(pts.map(q=>new T.Vector3(...q)));
   const material=dashed?new T.LineDashedMaterial({color:col,dashSize:1.9,gapSize:1,depthWrite:false}):new T.LineBasicMaterial({color:col,depthWrite:false});
   const path=new T.Line(geo,material);path.computeLineDistances();track.add(path)
  };
  for(const [lo,hi,col] of [[e.rel,e.at,0xffcf6d],[e.at,e.stop,0x8ff4d3]]){
   line(Array.from({length:103},(_,i)=>R.center(e,mix(lo,hi,i/102))),col,true)
  }
  // Outline only the proposed source, even before the moving mesh exists.
  let q=R.pose(e,e.rel),a=.5*e.cols*1.016,h=e.rise/2;
  const corner=(i,l)=>q.point(i,l,.42);
  line([corner(-a,-h),corner(a,-h),corner(a,h),corner(-a,h),corner(-a,-h)],0xffce67);
  brackets=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffd571,depthWrite:false}));
  brackets.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(16*3),3).setUsage(T.DynamicDrawUsage));
  brackets.frustumCulled=false;track.add(brackets);
  app.scene.add(track)
 }
 // Full depth testing. Both leading and trailing marks bend with the wall.
 // The path can be switched off, independently of the camera.
 function updateMarks(){
  if(!track)return;
  track.visible=guide;
  if(!guide)return;
  const t=s.t-e.base;
  brackets.visible=t>=e.claim;
  if(!brackets.visible)return;
  const q=R.pose(e,t),attr=brackets.geometry.attributes.position;
  const w=e.width/2+.56,h=e.rise/2+.53;
  let k=0;
  for(const i of [-1,1])for(const j of [-1,1]){
   const P=(a,b)=>q.point(i*a,j*b,.36);
   const corner=P(w,h);
   attr.setXYZ(k++,...P(.5*w,h));
   attr.setXYZ(k++,...corner);
   attr.setXYZ(k++,...corner);
   attr.setXYZ(k++,...P(w,h-min(1.72,.3*h)))
  }
  attr.needsUpdate=true
 }
 const labels=['Release','Land'].map((id,i)=>{
  const target=document.createElement('button');
  target.type='button';target.hidden=true;target.className='stPin '+(i?'stEnd':'stStart');
  target.onclick=()=>$('st'+id).click();
  world.append(target);return target
 });
 function annotate(){
  const show=e&&wide&&guide&&lock;
  const [w,h]=view.dims;
  labels.forEach((l,i)=>{
   l.hidden=!show;
   if(!show)return;
   const [x,y,z]=view.project(i?e.seat:e.origin);
   if(z< -1||z>1||x<0||y<0||x>w||y>h){l.hidden=true;return}
   const right=x>w-146;
   l.style.left=x+'px';l.style.top=y+'px';
   const lift=w<615?(i?-29:5):i?10:-34;
   l.style.transform='translate('+(right?'calc(-100% + 5px)':'-5px')+','+lift+'px)'
  })
 }
 const bounds=()=>[e.base+e.rel-.68,e.base+e.stop+.51];
 function setView(){
  if(!e)return;
  const v=sight(e,s.t-e.base,wide);
  const [w,h]=view.dims;
  if(!(w>0&&h>0))return;
  const stack=w<605&&h>w*1.08;
  const compact=card.classList.contains('stSmall');
  // Use an off-axis projection. The lens and camera stay on the same
  // side of the glass as the viewport changes from desktop to portrait.
  const dx=stack?0:min(141,.18*w),dy=stack?compact?min(.076*h,49):min(.186*h,120):0;
  let factor=max(1,1.02*h/w);
  if(stack)factor=max(factor,compact?(wide?1.91:1.66):wide?2.10:1.96);
  else if(w<725)factor=max(factor,1.19);
  if(wide&&!stack)factor=max(factor,1.11);
  const k=factor/max(1,1.02*h/w);
  v[5]*=k;
  if(factor>1.03)v[6]=min(131,2*Math.atan(factor*Math.tan(v[6]*PI/360))*180/PI);
  app.camera.setViewOffset(w,h,-dx,dy,w,h);
  view.set(v)
 }
 function halt(){
  if(!run)return;
  p.pause();
  run=0
 }
 function close(back=true){
  if(!e)return;
  let b=prev;
  halt();
  if(app.camera.view?.enabled)app.camera.clearViewOffset();
  e=prev=null;run=0;ctx.steelStudy=null;marks();
  annotate();
  card.hidden=true;world.classList.remove('tracingSteel');
  if(!back&&b){s.reverse=b.reverse;p.changeSpeed(b.speed)}
  if(back&&b){
   p.pause();p.jump(b.t);
   p.setLoop(b.a,b.b,b.loop);
   s.reverse=b.reverse;p.changeSpeed(b.speed);
   if(b.camera==='director'||b.camera==='plane'||U.choices[b.camera])p.camera(b.camera);
   else p.camera('custom',b.v);
   if(b.overlay&&b.overlay!=='scene')p.lenses?.set(b.overlay,b.bits);
   if(b.recovery)p.workspace('recovery',b.recovery)
  }
  p.request()
 }
 function seek(a){
  halt();p.jump(a);lock=true;setView();p.request()
 }
 function follow(dir){
  if(run===dir&&s.playing){halt();return}
  const [a,b]=bounds();
  if(small())fold(true);
  halt();p.pause();
  if(s.t<=a+.001||s.t>=b-.001)p.jump(dir===1?a:b);
  lock=true;run=dir;s.reverse=dir<0;p.changeSpeed(s.speed);p.play();p.request()
 }
 function open(id='B5',where='rest',params=null){
  const next=Object.hasOwn(R.byID,id)?R.byID[id]:null;
  if(!next)return;
  popupClose();
  if(!e){
   const recovery=s.mode==='recovery'?p.desk?.recovery:null;
   if(p.walk?.active)p.walk.exit(false);
   p.ground?.close(false);p.landings?.close(false);
   if(s.mode!=='replay')p.closeWorkspace();
   p.egress?.close(true);p.compare?.close();p.people?.cancel();
   p.simCard?.dismiss();p.street?.clear();p.traffic?.close(false);p.desk?.clear();
   prev={recovery,camera:s.camera,t:s.t,v:view.view,reverse:s.reverse,speed:s.speed,a:s.a,b:s.b,loop:s.loop,overlay:p.lenses?.mode,bits:p.lenses?.bits};
   p.lenses?.set('scene');
   p.pause();p.setLoop(null,null,false);
   if(!params?.has('rate')){s.reverse=false;p.changeSpeed(.5)}
   guide=!params?.has('steelClean');
   wide=params?.has('steelWide')||false;dust=params?.has('steelDust')||false;
   world.classList.add('tracingSteel');card.hidden=false;fold(small());
   p.camera('custom')
  }
  R.prepare();halt();p.pause();e=next;ctx.steelStudy={id:e.id,dust};
  const [a,b]=bounds();
  $('stPiece').value=e.id;
  if(small())fold(true);
  text('From','Est. source · '+source(e));
  const step=$('stScrub');step.min=a-e.base;step.max=b-e.base;
  labels[0].textContent='WTC '+e.w+' · ~F'+e.floor;
  labels[0].title='Go to the proposed source';
  labels[1].textContent=e.title.split(' · ')[0]+({F20:' · F20',F17:' · F17',B5:' · F8',B4:' · F29',WG:' · roof',GE:' · east',GS:' · setback',GN:' · arch'}[e.id]||'');
  labels[1].title='Go to the resting place';
  text('Fact',e.note||'The earlier rubble model placed a large sheet here. This example has no individual survey identification.');
  const range=Math.round(hypot(e.origin[0]-e.point[0],e.origin[1]-e.point[1]));
  text('Guess',(e.cite?e.cite+'. ':'')+'This path covers about '+range+' m horizontally in '+(e.at-e.rel).toFixed(1)+' s before contact. The release bay, time, rotation and speed are estimates. Other paths could reach the same place.');
  $('stLink').href='docs/steel-routes.html#'+e.id;
  $('stProof').open=false;
  if(where!=='here')p.jump(where==='source'?a:where==='contact'?e.at+e.base:b);
  if(params&&!params.has('t'))prev.t=s.t;
  lock=!params?.has('steelFree');run=0;marks();
  if(lock)setView();
  p.request()
 }
 function before(){
  if(!e)return;
  if(s.mode!=='replay'||s.scene!=='replay'||p.walk?.active||p.ground?.enabled||p.egress?.enabled||p.landings?.enabled||p.compare?.current||p.fire||s.camera!=='custom'){close(false);return}
  if(run){
   if(!s.playing)run=0;
   else{
    const [a,b]=bounds();run=s.reverse?-1:1;
    if(run>0?s.t>=b:s.t<=a){const t=run>0?b:a;halt();p.jump(t)}
   }
  }
  if(lock)setView();
  updateMarks()
 }
 function after(){
  if(!e)return;
  annotate();
  const t=s.t-e.base,step=$('stScrub');
  let rate=0;
  if(t>=e.rel&&t<e.at)rate=hypot(...R.velocity(e,t-e.rel));
  else if(t>=e.at&&t<e.stop){
   const a=R.center(e,t),b=R.center(e,t+.004);
   rate=hypot(...a.map((v,i)=>b[i]-v))/.004
  }
  text('Phase',phase(e,t));
  text('Rate',(t>=-.68&&t<60?U.signed(t)+'  ·  ':'')+(rate>.05?'~'+(rate<1?rate.toFixed(1):Math.round(rate)):0)+' m/s');
  step.value=t;step.setAttribute('aria-valuetext',phase(e,t)+' · '+U.signed(+step.value));
  const span=+step.max-step.min;
  step.style.setProperty('--r',100*clamp((t-step.min)/span)+'%');
  pressed('Lock',lock&&!wide);pressed('Wide',lock&&wide);pressed('Dust',dust);pressed('Guide',guide);
  for(const [id,dir] of [['Back',-1],['Replay',1]]){
   const b=$('st'+id),active=run===dir&&s.playing;
   if(b.classList.contains('playing')!==active){
    b.classList.toggle('playing',active);
    b.innerHTML=active?ico('pause')+'Pause':dir===1?ico('play')+'Replay':ico('reverse')+'Trace back'
   }
  }
 }
 function pick(x,y){
  if(e||s.t<C2+5||p.walk?.active||s.mode!=='replay'||p.egress?.enabled||p.ground?.enabled||p.compare?.current||p.landings?.enabled)return false;
  const [w,h]=view.dims,cast=new T.Raycaster();
  cast.setFromCamera(new T.Vector2(x*2/w-1,1-y*2/h),app.camera);
  const eye=cast.ray.origin,hit=new T.Vector3();
  let best=Infinity,winner=null;
  R.prepare();
  for(const item of R.defs){
   const t=s.t-item.base;
   if(t<item.rel||!R.enabled(item.w,app.opt)||item.axis&&!app.opt.city)continue;
   const q=R.pose(item,t),u=max(.43,item.width*.5),v=item.rise*.5;
   const P=(a,b)=>new T.Vector3(...q.point(a,b));
   const a=P(-u,-v),b=P(u,-v),c=P(u,v),d=P(-u,v);
   if(!(cast.ray.intersectTriangle(a,b,c,false,hit)||cast.ray.intersectTriangle(a,c,d,false,hit)))continue;
   const dist=eye.distanceTo(hit);if(dist>=best||dist<app.camera.near)continue;
   // Reject clicks through a roof, the rear of the bank or a surviving tower.
   let blocked=false;
   for(let m=.75;m<dist-.4&&!blocked;m+=min(4,max(1.05,dist/180))){
    const p=hit.clone().lerp(eye,m/dist);
    if(p.z<U.groundStudy.surface(p.x,p.y,s.t)-.5)blocked=true;
    if(app.opt.city&&p.x>74&&p.x<129.8&&p.z<170.69&&p.y< -183.28&&p.y> -239){
     if(item.area!=='bank'||p.z>R.bankZ(24)||p.z<R.bankZ(8)||p.x<86||p.x>106||p.y< -194)blocked=true
    }
    for(const j of [1,2]){
     const [a,b]=U.S.centre[j],dt=s.t-(j===1?C1:C2);
     if((dt<0||dt<15&&p.z<U.facadeFront(j,dt)-2)&&p.z<U.S.roof[j]&&max(abs(p.x-a),abs(p.y-b))<U.H-.2)blocked=true
    }
   }
   if(!blocked){best=dist;winner=item}
  }
  if(!winner)return false;
  open(winner.id,'here');return true
 }
 $('stPiece').onchange=a=>open(a.target.value);
 $('stRelease').onclick=()=>seek(bounds()[0]);
 $('stStrike').onclick=()=>seek(e.at+e.base);
 $('stLand').onclick=()=>seek(bounds()[1]);
 $('stReplay').onclick=()=>follow(1);
 $('stBack').onclick=()=>follow(-1);
 $('stScrub').oninput=a=>seek(e.base+Number(a.target.value));
 $('stLock').onclick=()=>{wide=false;lock=true;setView();p.request()};
 $('stGuide').onclick=()=>{guide=!guide;p.request()};
 $('stWide').onclick=()=>{wide=true;guide=true;lock=true;if(small())fold(true);setView();p.request()};
 $('stDust').onclick=()=>{dust=!dust;ctx.steelStudy.dust=dust;p.request()};
 $('stExit').onclick=()=>close();
 function store(v){
  if(!e)return;
  v.set('steel',e.id);
  if(!lock)v.set('steelFree','1');
  if(!guide)v.set('steelClean','1');
  if(wide)v.set('steelWide','1');
  if(dust)v.set('steelDust','1')
 }
 function restore(v){open(v.get('steel'),v.has('t')?'here':'rest',v)}
 return {open,close,before,after,pick,store,restore,get limits(){return run&&e?bounds():null},get enabled(){return !!e},pan(){lock=false}}
}
R.optics=(c,o)=>c?{...o,city:true,towers:true,illustrated:true,debris:true,slice:false,
 isolate:false,cutaway:false,line:false,exposeHeat:false,illustrateHeat:false,framing:false,
 people:false,fallFigures:false,throughDust:false,windowPeople:false,roomAir:false,peopleOnly:false,thermal:false,
 traceSteel:c.id,...(c.dust?{clouds:true,smoke:true,trails:true}:{clouds:false,smoke:false,puffs:false,fires:false,trails:false,siteSmoke:false,sevenDust:false})}:o;
R.setup=setup;R.sight=sight;R.phase=phase
})(SiteStudy);
