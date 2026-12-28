/* The site and tower views use the same anonymous IDs, clock and motion
   functions as the exterior. Named records never enter this renderer. */
((U)=>{
'use strict';
const {T,C1,C2,landingStudy:L}=U,C=L.coverage;
const {abs,min,max,hypot}=Math;
const inScope=(c,t)=>c.mode==='site'?t>=C2:c.mode==='tower'&&c.w<=2&&t>=U.clock[c.w].fail;
function build(ctx,scene,c){
 const data={...L.displaySettings,rows:[],active:null,clear:false,alone:false};
 const maxCount=2700*6;
 const geo=new T.BufferGeometry(),attr=(name,n)=>{
  const a=new T.BufferAttribute(new Float32Array(maxCount*n),n);
  a.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,a);return a
 };
 const pos=attr('position',3),kind=attr('symbol',2);
 const u={resolution:{value:1},size:{value:1},alpha:{value:1}};
 const ink=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:u,
 vertexShader:'attribute vec2 symbol;uniform float resolution,size;varying vec2 sym;void main(){sym=symbol;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=resolution*size*(sym.x>.5?.49:1.);}',
 fragmentShader:'varying vec2 sym;uniform float alpha;void main(){vec2 q=abs(2.*gl_PointCoord-1.);float d=sym.x>.5?q.x+q.y:length(q);if(d>1.)discard;vec3 tone=sym.x>.5?vec3(1.,.785,.57):vec3(1.,.461,.414);if(sym.y<.5)tone=mix(vec3(1.,.88,.69),tone,.62);float f=1.-smoothstep(.61,.93,d);gl_FragColor=vec4(mix(vec3(.185,.102,.105),tone,f),alpha*(1.-smoothstep(.88,1.,d))*(sym.x>.5?.88:.98));}'});
 const dots=new T.Points(geo,ink);
 dots.frustumCulled=false;dots.renderOrder=12;dots.name='Modelled contacts · circles and diamonds';dots.visible=false;scene.add(dots);
 const datum=new T.GridHelper(36,36,0x416473,0x3a5b66);
 datum.rotation.x=Math.PI/2;datum.material.transparent=true;datum.material.opacity=.56;
 datum.visible=false;datum.material.depthWrite=false;datum.name='1 metre grid at the selected estimate';scene.add(datum);
 const v=new U.V(),M=new T.Matrix4(),x=new Float32Array(maxCount),y=new Float32Array(maxCount),z=new Float32Array(maxCount);
 const rows=[],keys=new Int8Array(maxCount);
 const info={routes:0,pieces:0,settled:0,visible:0};
 let amount=0,span=0;
 function clear(){
  amount=0;dots.visible=false;data.rows.length=0;
  info.routes=info.pieces=info.settled=info.visible=0;
  const a=ctx.landActors;
  if(a.layer.parent===scene)ctx.scene.add(a.layer);
  a.clear();datum.visible=false
 }
 function show(t,W,H){
  amount=0;data.rows.length=0;dots.visible=false;
  info.routes=info.settled=info.pieces=info.visible=0;
  if(!c.contacts||!inScope(c,t)){clear();return}
  const actor=ctx.landActors;
  span=ctx.view.view[5];
  const density=min(W,H)/max(span,.2);
  const magnified=density>3;
  if(actor.layer.parent!==scene)scene.add(actor.layer);
  actor.clear();datum.visible=false;
  const picked=c.person;
  Object.assign(data,{draw:c.draw,sections:c.sections,stains:c.stains,active:picked,alone:!!(picked&&c.single),represented:c.represented});
  const all=c.mode==='site';
  M.multiplyMatrices(ctx.camera.projectionMatrix,ctx.camera.matrixWorldInverse);
  const emit=(r,p,k,settled)=>{
   if(c.moving&&settled)return;
   info.pieces++;if(settled)info.settled++;
   v.set(...p).applyMatrix4(M);
   if(abs(v.x)>1.02||abs(v.y)>1.02||abs(v.z)>1)return;
   let n=amount++;
   x[n]=(1+v.x)*.5*W;y[n]=(1-v.y)*.5*H;z[n]=v.z;rows[n]=r;keys[n]=k;
   pos.setXYZ(n,...p);kind.setXY(n,k>0?1:0,+settled)
  };
  for(const r of L.model().rows){
   if(c.cohort&&!c.person&&r.floor!==c.cohort.level)continue;
   if(t<r.begin||!all&&r.w!==c.w||!c.show[r.role]||data.alone&&r!==picked)continue;
   const d=data.sections&&t>=r.fit.release&&C.plan(r,c.draw);
   if(c.moving&&t>=(d?d.last:r.end))continue;
   info.routes++;
   if(magnified||r===picked)data.rows.push(r);
   if(d&&t>=d.start){
    for(const a of d.groups){
     if(data.represented&&a.total===0&&t>=d.last)continue;
     emit(r,C.here(a,t),a.k,t>=a.end)
    }
   }else emit(r,L.at(r,t),0,t>=r.end)
  }
  info.visible=amount;
  if(data.rows.length)actor.update(t,ctx.options,data);
  if(picked){
   const g=c.sections&&t>=picked.fit.release?C.plan(picked,c.draw).paths[max(0,c.region)]:null;
   const p=g?C.here(g,t):L.at(picked,t);
   if(t>=(g?.end??picked.end)){
    datum.position.set(Math.round(p[0]),Math.round(p[1]),(g?C.ground(g,t):p[2]-.164)-.065);
    datum.visible=true
   }
  }
  if(!amount)return;
  u.resolution.value=ctx.renderer.getPixelRatio();
  u.size.value=min(9.8,5.75+density*.5);
  u.alpha.value=1-U.smooth(5,15,density);
  if(u.alpha.value<.01)return;
  dots.visible=true;geo.setDrawRange(0,amount);
  for(let a of [pos,kind]){
   a.clearUpdateRanges?.();a.addUpdateRange?.(0,amount*a.itemSize);a.needsUpdate=true
  }
 }
 function pick(px,py,other=15){
  let best=null,dist=min(other,max(10,min(26,140/Math.max(1,span))));
  for(let i=0;i<amount;i++){
   const d=hypot(px-x[i],py-y[i]);
   if(d<dist||d===dist&&z[i]<(best?.depth||1)){
    dist=d;best={contact:rows[i],k:keys[i],depth:z[i],x:x[i],y:y[i]}
   }
  }
  return best
 }
 return {show,clear,pick,info,dots,data}
}
function controls(player,c,ui){
 const {$}=U.ui,{world,choose,clearFocus,view,setCamera,collapseMenu}=ui,s=player.state;
 Object.assign(c,{contacts:true,sections:true,stains:true,draw:1,represented:false,single:false,person:null,region:-1,ground:false,locked:false});
 const tool=document.createElement('div');tool.id='egGroundBar';tool.hidden=true;
 tool.innerHTML='<div class="egContactSummary"><strong id="egModelTag">Collapse estimates</strong><span id="egGroundKey"><i></i>Main <em></em>Section</span></div><div class="egContactButtons"><button id="egGroundMap">Ground view</button><button id="egGroundPick">Inspect</button><button id="egGroundMore">Options</button></div>';
 world.append(tool);
 const top=$('egModelTag'),key=$('egGroundKey'),map=$('egGroundMap'),pick=$('egGroundPick'),more=$('egGroundMore');
 const wide=()=>c.mode==='site'||c.mode==='tower';
 const showMap=()=>{
  const all=c.mode==='site'||c.w===7;
  const w=all?0:c.w;
  return w===0?[31,-51,14,183,63,269,29]:[...U.S.centre[w],13,w===1?198:163,63,160,30]
 };
 const clear=()=>{
  c.cohort=null;c.person=null;c.region=-1;c.ground=c.locked=c.single=false;
  tool.hidden=true
 };
 function position(r,k,t){
  let p=L.at(r,t),el=U.smooth(-2.16,.55,t-r.end),sz=8.7-3*el;
  if(k>=0&&c.sections){
   const d=C.plan(r,c.draw);
   if(d&&t>=d.start)p=C.here(d.paths[k],t)
  }
  const az=r.w===2?156:106;
  return [...p,az,16+44*el,sz,39]
 }
 function inspect(r,k=0,stop=true){
  if(!r||!r.agent||r.agent.record||s.t<r.begin)return;
  if(stop&&s.playing)player.pause();
  clearFocus();c.person=r;c.region=k;c.ground=false;c.single=true;c.contacts=true;c.locked=true;
  collapseMenu(true);
  setCamera(position(r,k,s.t))
 }
 function openMap(){
  clearFocus();c.contacts=true;c.moving=false;
  if(!wide()||c.mode==='tower'&&(c.w>2||s.t<U.clock[c.w].fail))choose(1,s.t,'site',24,1);
  c.ground=true;c.locked=false;collapseMenu(true);
  setCamera(showMap())
 }
 function toStudy(){
  const v=new URLSearchParams({t:s.t,parts:+c.sections,marks:+c.stains,draw:c.draw});
  if(c.person){
   if(c.region>=0&&c.sections)v.set('piece',c.region+1);
   v.set('path','1');v.set('single','1')
  }
  if(c.represented)v.set('show','represented');
  player.landings.open(c.person?.id||(c.mode==='tower'&&c.w<=2?String(c.w):'all'),v)
 }
 map.onclick=openMap;
 more.onclick=()=>player.egress.filter();
 pick.onclick=()=>{
  if(c.person||!c.contacts){toStudy();return}
  let best=null;
  if(c.cohort){
   best=c.cohort.group.find(r=>c.show[r.role]&&(!c.moving||s.t<r.end));
   if(best){inspect(best);return}
  }
  for(const id of ['2-8357','1-7505']){
   const r=L.model().byID.get(id);
   if(r&&s.t>=r.begin&&(c.mode==='site'||r.w===c.w)&&c.show[r.role]&&(!c.moving||s.t<r.end)){
    if(!best||r.begin>best.begin)best=r
   }
  }
  if(!best)best=L.model().rows.find(r=>r.begin<=s.t&&(c.mode==='site'||r.w===c.w)&&c.show[r.role]&&(!c.moving||s.t<r.end));
  if(best)inspect(best);else U.ui.toast('No estimate matches the selected roles and motion filter.')
 };
 // Preserve the selected group and magnification on the last standing
 // frame. Follow displacements in the model, easing back as the group
 // spreads. The same clock can run backward through the transition.
 function carry(v,level,mode,a){
  const all=L.model().rows.filter(r=>r.w===c.w&&c.show[r.role]&&r.floor===level);
  if(!all.length)return false;
  const distance=r=>hypot(v[0]-r.origin[0],v[1]-r.origin[1]);
  all.sort((a,b)=>distance(a)-distance(b));
  const first=a?L.model().byID.get(a.id):all[0];
  if(!first||first.agent?.record||first.w!==c.w||first.floor!==level)return false;
  const group=a?[first]:all.filter(r=>distance(r)<Math.max(v[5]*.63,3.6)).slice(0,40);
  if(!group.length)group.push(first);
  if(a)inspect(first,0,false);
  c.cohort={first,group,level,base:v.slice(),mode,a};
  c.locked=true;
  return true
 }
 function framing(t){
  const {first,group,base:v,level}=c.cohort;
  const dt=t-first.begin,fade=U.smooth(.03,1.3,dt);
  const p=[0,0,0],n=group.length;
  const mixed=(a,b,u)=>a+u*(b-a);
  if(c.person){
   const aim=position(c.person,max(0,c.region),t),u=U.smooth(0,1.4,dt);
   aim[3]=v[3]+((aim[3]-v[3]+900)%360-180);
   return aim.map((a,i)=>mixed(v[i],a,i<3?fade:u))
  }
  let size=0;
  const mark=[];
  for(const r of group){
   const x=L.at(r,t);
   mark.push(x);
   for(let j=0;j<3;j++)p[j]+=x[j]/n
  }
  for(const x of mark)size+=(x[0]-p[0])**2+(x[1]-p[1])**2+(x[2]-p[2])**2;
  const low=U.smooth(first.end-3,first.end+.15,t);
  const vspan=mixed(v[5],min(197,max(v[5],14,3.3*Math.sqrt(size/n))),U.smooth(.1,3.3,dt));
  return [mixed(v[0],p[0],fade),mixed(v[1],p[1],fade),mixed(v[2],p[2],fade),
   v[3],mixed(v[4],max(54,v[4]),low),vspan,v[6]]
 }
 function before(t){
  if(c.person&&(!c.contacts||!c.show[c.person.role]||t<c.person.begin||c.moving&&t>=C.finish(c.person,{...L.displaySettings,...c,mode:'model'}))){
   clear();player.egress.aim()
  }
  if(c.cohort&&c.locked)view.set(framing(t));
  else if(c.person&&c.locked)view.set(position(c.person,c.region,t));
  if(c.ground&&t<C2){clear();player.egress.aim()}
 }
 function aim(){
  if(c.cohort){c.locked=true;setCamera(framing(s.t));return true}
  if(c.person){c.locked=true;setCamera(position(c.person,c.region,s.t));return true}
  if(c.ground){setCamera(showMap());return true}
  return false
 }
 function update(t){
  const on=c.enabled&&inScope(c,t),who=c.person;
  tool.hidden=!on||!!c.anchor||!!c.agent;
  if(tool.hidden)return;
  const detail=player.egress.scene.contacts.info;
  const tag=who?who.id+' · '+(c.region>0?'Section '+(c.region+1):'Main')+' · simulated':c.contacts?'Simulated · '+detail.routes.toLocaleString('en-US')+' paths':'Estimates hidden';
  const summary=c.cohort&&!who?'F'+c.cohort.level+' · '+tag:tag;
  if(top.textContent!==summary)top.textContent=summary;
  key.hidden=!c.contacts||!!who;
  tool.classList.toggle('egIsolated',!!who);
  key.classList.toggle('mainOnly',!c.sections);
  tool.title='Anonymous simulated paths only. Circles mark the main figure. Diamonds mark separate sections. They do not show documented finds.';
  map.hidden=c.ground&&!who;
  const action=who?'View 3D path ↗':c.contacts?'Inspect':'Landings ↗';
  if(pick.textContent!==action)pick.textContent=action
 }
 function store(v){
  if(!c.contacts)v.set('contacts',0);
  if(!c.sections)v.set('parts',0);if(!c.stains)v.set('marks',0);
  if(c.represented)v.set('show','represented');
  if(c.draw!==1)v.set('draw',c.draw);
  if(c.ground)v.set('nearSite',1);
  if(c.cohort){
   const {level,mode,base}=c.cohort;
   v.set('carried',[level,mode,...base.map(x=>+x.toFixed(4))].join(','))
  }
  if(c.person){v.set('contact',c.person.id);if(c.region>=0)v.set('piece',c.region+1)}
 }
 function restore(v){
  c.contacts=v.get('contacts')!=='0';c.sections=v.get('parts')!=='0';c.stains=v.get('marks')!=='0';
  c.represented=v.get('show')==='represented';c.draw=C.normalize(v.get('draw'));
  if(!inScope(c,s.t)||!c.contacts)return;
  if(v.has('carried')&&c.mode==='tower'&&c.w<=2){
   const [level,mode,...p]=v.get('carried').split(','),v0=p.map(Number);
   const a=mode==='follow'?L.model().byID.get(v.get('contact'))?.agent:null;
   if((a||mode==='floor')&&+level>=1&&+level<=110&&v0.length===7&&v0.every(x=>Number.isFinite(x)&&abs(x)<5000)&&v0[5]>.1&&v0[6]>0&&v0[6]<170&&carry(v0,+level,mode,a))return
  }
  if(v.has('contact')){
   const r=L.model().byID.get(v.get('contact'));
   if(r&&s.t>=r.begin&&c.show[r.role]&&(c.w===r.w||c.mode==='site')){
    const id=+v.get('piece')-1;
    inspect(r,c.sections&&Number.isInteger(id)&&id>=0&&id<6?C.plan(r,c.draw).paths[id].k:0)
   }
  }else if(v.get('nearSite')==='1')openMap()
 }
 return {before,update,carry,inspect,openMap,toStudy,aim,clear,store,restore}
}
U.popContacts={build,controls,inScope}
})(SiteStudy);
