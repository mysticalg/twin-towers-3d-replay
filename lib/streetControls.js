/* Explorer controls for full exterior replay. */
((U)=>{
'use strict';
const V=U.streetViews,R=U.escapeRoutes,E=U.egressStudy;if(!V)return;
const {$,all,esc,option,link,dialog}=U.ui;
function init(player){
 const {app,state:s,view}=player,ctx=app.ctx,g=ctx.street;if(!g)return;
 const world=$('world'),space=$('space');
 const row=document.createElement('button');row.id='showStreet';row.textContent='Outside';row.title='People in the full 3D exterior';
 $('showEgress').after(row);
 const card=document.createElement('aside');card.id='streetCard';card.hidden=true;world.append(card);
 const box=document.createElement('div');box.id='walkMenu';box.hidden=true;world.append(box);
 const tag=document.createElement('button');tag.id='walkTag';tag.hidden=true;world.append(tag);
 box.innerHTML='<div><b>Exterior · live simulation</b><button id="walkClose" aria-label="Hide street controls">×</button></div><div><select id="walkView" aria-label="Street camera">'+Object.entries(V).map(([id,[n]])=>option(id,n)).join('')+'</select><button id="walkTime">Busy time</button></div><small id="walkStatus"></small><div class="stOpts"><button id="walkCrowd">Street activity</button><button id="walkActors">People</button><button id="walkInside" title="Open the evacuation cutaway">Inside</button><button id="walkNotes">About</button></div>';
 const T=U.T;
 const report=new T.Group();report.name='Reported area · independent of walkers';ctx.scene.add(report);report.visible=false;
 // Outline only. Do not pin a named body to the centre of an approximate report.
 for(const [i,r] of [1,.97].entries()){
  const ring=new T.Mesh(new T.RingGeometry(r-.026,r,96),new T.MeshBasicMaterial({color:i?0x624627:0xffce75,transparent:true,opacity:i?.65:.98,depthWrite:false,depthTest:false,side:T.DoubleSide}));
  ring.renderOrder=500+i;report.add(ring)
 }
 let anchor=null;
 let id=null,track=false,visible=false,followed=false,onDown=null;
 function enable(){
  player.landings?.close(false);
  player.traffic?.close(false);
  if($('modal').open)$('modal').close();
  if(player.egress.enabled)player.egress.close(false);
  if(s.mode!=='replay')player.closeWorkspace();
  if(player.compare?.current)player.compare.close();
  player.desk?.clear();
  Object.assign(app.opt,{ground:true,city:true,streetPeople:true,isolate:false,cutaway:false,slice:false,exposeHeat:false,deckCut:0});
  player.request()
 }
 function clear(reset=true){
  if(reset){id=null;box.hidden=true}
  anchor=null;report.visible=false;tag.classList.remove('streetMark');card.replaceChildren();
  track=false;followed=false;g.selected=null;tag.hidden=card.hidden=true;player.request()
 }
 function locate(rec){
  player.pause();player.people?.cancel();player.traffic?.close?.(false);enable();clear();
  anchor=rec;card.hidden=false;card.innerHTML=rec.html;card.scrollTop=0;
  player.fdny.bindCard(card,rec);player.fdny.setTime(card,rec,rec.t);
  tag.classList.add('streetMark');tag.textContent=rec.code+' · '+rec.title;
  const [x,y,z]=rec.p;
  report.position.set(x,y,z+.3);report.scale.setScalar(rec.radius);report.visible=true;
  player.jump(rec.t);player.camera('custom',rec.view);player.request()
 }
 function stage(k,t=null,keep=false){
  enable();clear(false);id=Object.hasOwn(V,k)?k:'plaza';
  $('walkView').value=id;box.hidden=false;
  if(t!=null)player.jump(t);
  if(!keep)player.camera('custom',V[id][1]);
  player.request()
 }
 function section(a,q){
  const running=s.playing,reverse=s.reverse;
  clear();player.egress.follow(a,s.t);
  if(running){s.reverse=reverse;player.play()}
 }
 function viewActor(a,q){
  if(!q)return;
  const side=q.yaw*180/Math.PI;
  const v=[q.x,q.y,q.z+.97,240-side,19,8.9,46];
  player.camera('custom',v);track=true;followed=false
 }
 function select(a,follow=false,fromPaper=false,keep=false){
  player.traffic?.close(false);
  if(!a)return;
  if(anchor)clear();
  const q=E.state(a,s.t);
  if(!q?.p.street&&!a.extra){section(a,q);return}
  if(fromPaper){enable();if(a.extra)app.opt.streetContext=true}else player.pause();
  if(!fromPaper&&s.camera!=='custom')player.camera('custom',view.view);
  box.hidden=true;g.selected=a;track=false;card.hidden=false;followed=false;id=id||'plaza';
  const role=['Civilian','Building staff','Security','Warden','Firefighter','Police','Medical team','Assisted occupant'][a.role];
  card.innerHTML='<div class="egTop"><b><i style="--t:'+E.roles[a.role][1]+'"></i>'+role+' · '+a.id+'</b><button id="walkDrop" title="Clear selection">×</button></div><p id="walkWhere"></p><small>'+(a.extra?(a.at<U.A1?'Morning pedestrian · outside before the attack · excluded from all evacuation counts':'Illustrative street figure · excluded from building counts'):a.shift?'Night shift · outside the evacuation totals':R.name(a.w)+' · same simulated route as indoors')+'</small><div class="egActions"><button id="walkFollow">Follow</button>'+(!a.extra?'<button id="walkPath">Route ↗</button>':'')+'<button id="walkOut">Overview</button></div>';
  $('walkDrop').onclick=()=>clear();
  $('walkFollow').onclick=()=>{
   const q=E.state(a,s.t);if(!q){player.jump(a.steps.find(x=>x.street)?.start??a.at);viewActor(a,E.state(a,s.t))}
   else if(!q.p.street&&!a.extra)section(a,q);
   else if(track){track=false;player.request()}else viewActor(a,q);
  };
  if($('walkPath'))$('walkPath').onclick=()=>player.egress.details(a);
  $('walkOut').onclick=()=>stage(id);
  player.fdny?.attach(card,a);
  if(follow){if(keep)track=true;else viewActor(a,q)}
  player.request()
 }
 function before(t){
  if(player.egress.enabled||s.mode!=='replay'||player.compare?.current||s.camera!=='custom'){
   if(!card.hidden||!box.hidden)clear();
   return
  }
  const a=g.selected;
  if(a&&(!app.opt.streetPeople||a.extra&&!app.opt.streetContext)){clear(false);box.hidden=false;return}
  if(!a||!track)return;
  const p=E.state(a,t);
  if(!p)return;
  if(!p.p.street){if(!a.extra&&!followed){followed=true;section(a,p)}return}
  const v=view.view;v[0]=p.x;v[1]=p.y;v[2]=p.z+.97;view.set(v)
 }
 function after(t){
  if(player.egress.enabled||s.mode!=='replay')return;
  if(anchor){
   player.fdny.setTime(card,anchor,t);
   const [x,y,z]=view.project(anchor.p),[W,H]=view.dims;
   tag.hidden=z>1||z< -1||x<10||y<18||x>W-10||y>H-4;
   tag.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';
   return
  }
  const b=g.stats;
  if(!box.hidden){
   const text=b.active?(t<U.A1?b.arriving+' arriving · '+b.shifts+' off shift · '+b.ambient+' passing · 0 evacuating':b.leaving+' on exit routes · '+b.arriving+' approaching · '+b.ambient+' street figures'):'Moving people hidden';
   if($('walkStatus').textContent!==text)$('walkStatus').textContent=text;
   $('walkCrowd').setAttribute('aria-pressed',String(app.opt.streetContext));$('walkActors').setAttribute('aria-pressed',String(app.opt.streetPeople))
  }
  const a=g.selected,p=g.now;
  if(!a||card.hidden)return;
  $('walkWhere').textContent=p?E.describe(p):t<a.at?'Before arrival':t>=a.end?'End of modelled route':'Inside · see route';
  $('walkFollow').textContent=track?'Unfollow':'Follow';tag.hidden=!p;
  if(p){
   const [x,y,z]=view.project([p.x,p.y,p.z+2.24]),[W,H]=view.dims;
   tag.hidden=z>1||z< -1||x<10||y<15||x>W-10||y>H-4;
   tag.textContent=a.id;tag.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)'
  }
 }
 function tap(e){
  const b=space.getBoundingClientRect();
  const x=e.clientX-b.left,y=e.clientY-b.top;
  if(player.steel?.enabled)return;
  if(player.simCard?.pick(x,y))return;
  if(player.steel?.pick(x,y))return;
  const a=app.opt.streetPeople?g.pick(x,y,s.t):null;
  const item=app.opt.vehicles&&player.traffic?ctx.traffic.pick(x,y,s.t,a):null;
  if(item){player.traffic.select(item,true);return}
  if(a)player.simCard?player.simCard.select(a):select(a);
 }
 space.addEventListener('pointerdown',e=>{
  if(player.landings?.enabled||s.mode!=='replay'||player.egress.enabled||player.compare?.current||player.ground?.enabled)return;
  onDown=[e.clientX,e.clientY,e.button,e.pointerId]
 });
 space.addEventListener('pointerup',e=>{
  if(onDown&&onDown[2]===0&&onDown[3]===e.pointerId&&!player.egress.enabled&&Math.hypot(onDown[0]-e.clientX,onDown[1]-e.clientY)<4)tap(e);
  onDown=null
 });
 space.addEventListener('pointercancel',()=>onDown=null);
 tag.onclick=()=>{if(anchor){player.fdny.profile(anchor.id);return}if(g.selected)viewActor(g.selected,g.now)};
 row.onclick=()=>{if(!box.hidden){clear();return}stage('plaza')};
 $('walkView').onchange=e=>stage(e.target.value);
 $('walkClose').onclick=()=>clear();
 $('walkTime').onclick=()=>stage(id,V[id][2]);
 $('walkInside').onclick=()=>player.workspace('population');
 $('walkActors').onclick=()=>player.change('streetPeople',!app.opt.streetPeople);
 $('walkCrowd').onclick=()=>player.change('streetContext',!app.opt.streetContext);
 $('walkNotes').onclick=()=>dialog('People on the street','<div class="evDialog"><p>The exterior shares route IDs and times with the evacuation model. A figure leaving a tower may still be walking indoors beneath the plaza before appearing on the street.</p><p>Before 08:46:30, building routes approach entrances or leave at the end of an estimated night shift. ST figures represent passing pedestrians. No one is evacuating. After the first impact some South Tower occupants left before the second strike at 09:02:59.</p><p>The additional ST figures illustrate possible street activity. Their numbers and locations are scenarios. They are excluded from evacuation and casualty counts.</p><p>Click any visible person to follow. Change the current camera without changing time, or choose Busy time to visit a sample of movement at that location.</p>'+link('docs/evacuation.html','Sources & assumptions')+'</div>');
 function restore(v){
  let k=v.get('outside');if(!Object.hasOwn(V,k))k='plaza';
  const keep=v.has('camera')&&v.get('view')==='custom';
  stage(k,v.has('t')?s.t:V[k][2],keep);
  if(v.has('activity'))app.opt.streetContext=v.get('activity')!=='0';
  const n=v.get('walker');if(n&&/^[\dA-Z-]+$/.test(n))select(g.get(n),v.get('track')==='1',true,keep);
  if(v.get('menu')==='0')box.hidden=true
 }
 function store(v){
  if(anchor){player.fdny.store(v,anchor);return}
  if(player.egress.enabled||!id||(box.hidden&&!g.selected))return;
  v.set('outside',id);
  if(!app.opt.streetContext)v.set('activity','0');
  if(g.selected){v.set('walker',g.selected.id);if(track)v.set('track','1')}
 }
 return {stage,clear,select,restore,store,before,after,locate,get anchor(){return anchor},pan:()=>track=false,get tracked(){return track},get model(){return g}}
}
U.streetControls=init
})(SiteStudy);
