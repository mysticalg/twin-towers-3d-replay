/* Read a location with its evidence. Changing the layer or opening the
   register keeps the clock. Only choosing an out-of-time stop seeks. */
((U)=>{
'use strict';
const D=window.VEHICLES,X=U.trafficIndex;if(!X)return;
const {sets,lookup,now}=X;
const {$,esc,link,dialog,option,all}=U.ui;
const titles=['Source register','Response map','09:59 snapshot'];
const badges={D:'Written record',R:'Firsthand account',V:'Image record',M:'Community map',S:'Area estimate'};
const colors={Fire:'#c95440',Medical:'#b64976',Police:'#286aa2',Military:'#627331',Civilian:'#7b6750',Works:'#b1771b'};
const groups=Object.keys(colors);
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
const hm=t=>clock(t).slice(0,5);
const interval=g=>clock(g.a)+'–'+clock(Math.min(g.b,U.END));
const source=k=>D.sources[k]?link(D.sources[k][1],D.sources[k][0]):'';
const paint=u=>'<i class="vfDot" style="background:'+colors[u.group]+'"></i>';
const timeName=g=>g.a===U.START?'At start':g.a===U.C1?'North collapse':g.a===U.C2?'South collapse':hm(g.a);
const isNow=(g,t)=>g.a<=t&&t<g.b;
const listings=sets.map(a=>a.slice());
for(const [key,z,name,a,b,place,why,layer]of D.unplaced||[]){
 const u={key,z,name,layer,group:D.scale[z][4],className:D.scale[z][0],crew:[]};
 const g={a,b,place,basis:'M',note:why==='road'?'Outside the modelled streets':'No clear position in the reported area',act:'Map only',why};
 listings[layer].push({u,g,i:0})
}
const display=(u,g)=>u.layer===2?'09:59 only':interval(g);
const normalize=n=>n.toLowerCase().replace(/^tower /,'');
const similar=new Map();
for(const u of lookup.values()){
 if(!/^(?:(?:Tower )?Ladder|Squad|Engine|Battalion|Rescue|Satellite|Division) \d{1,3}$/.test(u.name))continue;
 const k=normalize(u.name);if(!similar.has(k))similar.set(k,[]);
 similar.get(k).push(u)
}
const plain=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const lead=s=>s===1?'The public map divides the response into broad time windows. Each pin is a lead. The vehicles may have been there at different moments.':s===2?'A community estimate at the South Tower collapse. Treat it as a single snapshot. Arrival and departure times are unknown.':'Report windows and curb positions are estimates. A record can follow one unit through several stops or describe a group in a single area.';
function init(player){
 const {app,state:s,view}=player,model=app.ctx.traffic;
 if(!model)return;
 const world=$('world');
 const add=(kind,id)=>{const el=document.createElement(kind);el.id=id;el.hidden=true;world.appendChild(el);return el};
 const card=add('aside','vehicleCard'),badge=add('button','vehicleTag'),flag=add('button','vehicleMapFlag');
 card.setAttribute('aria-label','Vehicle details');
 badge.title='Centre the view on this report';
 let picked=null,lastKey=null,follow=false,wideView=false,last={layer:0,query:'',at:false,group:'All',basis:'all',limit:40};
 const crew=k=>player.fdny.index.get(k);
 function close(redraw=true){
  picked=null;lastKey=null;follow=false;wideView=false;model.area=false;card.hidden=badge.hidden=flag.hidden=true;
  model.layer=0;model.focus=null;model.filter='All';
  if(redraw)player.request()
 }
 function stage(){
  if($('modal').open)$('modal').close();
  if(player.egress.enabled)player.egress.close(false);
  if(s.mode!=='replay')player.closeWorkspace();
  if(player.compare?.current)player.compare.close();
  player.desk?.clear();player.people?.cancel();player.street?.clear();
  Object.assign(app.opt,{vehicles:true,city:true,ground:true,isolate:false,cutaway:false,slice:false,exposeHeat:false,deckCut:0});
  player.pause()
 }
 // Check each sightline against the actual block perimeters. Keep a street
 // view if possible, raise the camera when narrow streets leave no opening.
 function clearSight(x,y,z,tx,ty,tz,walls){
  const dx=tx-x,dy=ty-y;
  for(const w of walls){
   if(w[4]<=Math.min(z,tz)||Math.min(tx,x)>w[2]||Math.max(tx,x)<w[0]||Math.min(ty,y)>w[3]||Math.max(ty,y)<w[1])continue;
   if(w[5]==='bridge'&&(Math.max(z,tz)<5.77||s.t>U.C1+11))continue;
   if(s.t>U.C1+12&&w[5]==='WTC1'||s.t>U.C2+14&&w[5]==='WTC2'||w[5]==='R-7'&&s.t>U.C7+10)continue;
   for(let j=6;j<w.length-2;j+=2){
    const px=w[j]-x,py=w[j+1]-y,u=w[j+2]-w[j],v=w[j+3]-w[j+1],det=dx*v-dy*u;
    if(Math.abs(det)<.0001)continue;
    const a=(px*v-py*u)/det,b=(px*dy-py*dx)/det;
    if(a<.0001||a>1||b<0||b>1)continue;
    const hit=z+(tz-z)*a;
    if(hit<w[4]&&(w[5]!=='bridge'||hit>5.7))return false
   }
  }
  return true
 }
 function getView(item,far=false){
  const {g,u}=item,[x,y,h,d]=g.pos,[,L,W,H]=D.scale[u.z];
  const [width,height]=view.dims,small=width<=700;
  const lift=g.act==='Aerial rescue'&&!far;
  const extent=far?Math.min(320,Math.max(79,g.r*2.6)):(g.many?55:lift?27:Math.max(8.6,L*(small?1.54:1.38)));
  const angle=90-d,asp=Math.max(1,1.02*height/width),fov=far?47:43;
  const dist=extent*((y>130&&extent<96)?1:asp)/(2*Math.tan(fov*Math.PI/360));
  const pan=small?0:extent*Math.min(.21,Math.max(.106,150/height)),az=d*Math.PI/180;
  const z=h+(lift?8.53:far?2.4:H*.47)-(small?extent*asp*.119:0);
  const testAt=(a,e)=>{
   const r=a*Math.PI/180,m=e*Math.PI/180;
   const cx=x-Math.cos(r)*pan+(lift?2.45*Math.cos(az):0),cy=y+Math.sin(r)*pan+(lift?2.45*Math.sin(az):0);
   const p=[cx,cy,z,a,e,extent,fov];
   return [p,[cx+dist*Math.sin(r)*Math.cos(m),cy+dist*Math.cos(r)*Math.cos(m),z+dist*Math.sin(m)]]
  };
  const farLimit=dist+pan+L;
  const walls=(D.walls||[]).filter(w=>w[0]<x+farLimit&&w[2]>x-farLimit&&w[1]<y+farLimit&&w[3]>y-farLimit);
  // Include nearby vehicles. A clear path to the middle of a street can
  // still put the lens on the far side of another cab or a ladder.
  if(!far)for(const {u:other,g:q} of sets[u.layer]){
   if(other===u||!isNow(q,s.t))continue;
   const [,length,breadth,high]=D.scale[other.z];
   for(const [sx,sy,b,a] of q.many||[q.pos]){
    if(Math.hypot(sx-x,sy-y)>farLimit+length)continue;
    const r=a*Math.PI/180,dx=Math.cos(r),dy=Math.sin(r),m=length*.508,n=(q.act==='Overturned'?high:breadth)*.52;
    const w=[sx-m-n,sy-m-n,sx+m+n,sy+m+n,b+(q.act==='Overturned'?breadth:high),'rig'];
    for(const [i,j]of [[-m,n],[m,n],[m,-n],[-m,-n],[-m,n]])w.push(sx+dx*i-dy*j,sy+dy*i+dx*j);
    walls.push(w)
   }
  }
  const initial=far?62:g.many?46:lift?15:16;
  const heights=[initial,initial+11,Math.max(42,initial+15),65,74,82];
  const off=L*.374;
  const dirs=lift?[94,105,76,116,130,88,-94,-105,-76,-116,-130]:[52,-52,35,-35,66,-66,21,-21,80,-80,12,-12,104,-104,139,-139,160,-160,0,180];
  for(const e of heights)for(const turn of dirs){
   const [p,c]=testAt(angle+turn,e);
   let good=true;
   for(const along of [0,off,-off]){
    if(!clearSight(x+along*Math.cos(az),y+along*Math.sin(az),h+H*.48,...c,walls)){good=false;break}
   }
   if(good)return p
  }
  return testAt(angle+50,83)[0]
 }
 function aim(item,far=false){
  if(!item)return;
  wideView=far;model.area=far;
  player.camera('custom',getView(item,far));player.request()
 }
 function rowFor(u,i){return {u,i,g:u.parts[i]}}
 function build(item){
  const {u,g,i}=item;
  const other=(similar.get(normalize(u.name))||[]).filter(x=>x.layer!==u.layer);
  const people=u.crew.map(k=>[k,crew(k)]).filter(x=>x[1]);
  card.innerHTML='<div class="vfTop"><span>'+paint(u)+esc(u.group)+' · '+esc(u.className)+'</span><button type="button" id="vfClose" aria-label="Close vehicle details">×</button></div>'+
    '<h3>'+esc(u.name)+'</h3><div id="vfState"></div><div class="vfTools"><button id="vfAim">Close view</button><button id="vfArea">Area</button><button id="vfAll">Vehicles</button></div>'+
    '<div class="vfEvidence"><b>'+esc(badges[g.basis])+'</b> · '+esc(g.act)+'</div><h4>'+esc(g.place)+'</h4>'+
    '<p>'+esc(g.note)+'</p><div class="vfTime">'+(u.layer?'Map entry '+esc(u.key)+' · ':'')+'Approximate location · '+g.r+' m display radius</div>'+
    (u.parts.length>1?'<div class="vfHead vfFollow">Reported stops <button id="vfFollow" aria-pressed="'+follow+'">'+(follow?'Following stops':'Follow stops')+'</button></div><div class="vfStops">'+u.parts.map((p,j)=>'<button data-v-step="'+j+'" aria-pressed="'+(i===j)+'"><time>'+timeName(p)+'</time><span>'+esc(p.place)+'</span></button>').join('')+'</div>':'')+
    (people.length?'<div class="vfHead">Linked accounts and unit records</div><div class="vfLinks">'+people.map(([k,e])=>'<button data-v-crew="'+esc(k)+'">'+esc(e.name)+'</button>').join('')+'</div>':'')+
    (other.length?'<div class="vfHead">Compare this unit</div><div class="vfLinks">'+other.map(o=>'<button data-v-compare="'+o.key+'">'+titles[o.layer]+(o.layer===1?' · '+hm(o.parts[0].a):'')+'</button>').join('')+'</div>':'')+
    '<div class="vfHead">Sources</div><div class="vfLinks">'+g.refs.map(source).join('')+'</div>'+
    (g.frames?'<button id="vfFrame">Inspect '+g.frames.length+' source frame'+(g.frames.length===1?'':'s')+' ↗</button>':'')+
    '<button class="vfWhy" id="vfWhy">How positions and times were estimated</button>';
  card.hidden=false;card.scrollTop=0;
  $('vfClose').onclick=()=>close();
  $('vfAim').onclick=()=>aim(picked);$('vfArea').onclick=()=>aim(picked,true);
  if($('vfFollow'))$('vfFollow').onclick=()=>{
   follow=!follow;
   $('vfFollow').textContent=follow?'Following stops':'Follow stops';
   $('vfFollow').setAttribute('aria-pressed',String(follow));
   if(follow&&now(picked.u,s.t)>=0)aim(picked,wideView)
  };
  $('vfAll').onclick=()=>open(true);$('vfWhy').onclick=about;
  for(const b of all('[data-v-compare]',card))b.onclick=()=>{
   const other=lookup.get(b.dataset.vCompare);
   const idx=now(other,s.t);
   select(rowFor(other,idx>=0?idx:0),false,null,wideView)
  };
  for(const b of all('[data-v-crew]',card))b.onclick=()=>player.fdny.profile(b.dataset.vCrew);
  for(const b of all('[data-v-step]',card))b.onclick=()=>select(rowFor(u,+b.dataset.vStep));
  if($('vfFrame'))$('vfFrame').onclick=()=>frame(item);
  badge.textContent=u.name;badge.onclick=()=>aim(picked);
  lastKey=null
 }
 function select(item,keep=false,at=null,wide=false,track=null){
  if(!item)return;
  const {u,g}=item;
  if(g.why)return;
  stage();model.layer=u.layer;model.focus=u;model.filter='All';
  if(last.layer!==u.layer)last={layer:u.layer,query:'',at:false,group:'All',basis:'all',limit:40};
  follow=track??(picked?.u===u?follow:(!keep&&u.parts.length>1));wideView=wide;model.area=wide;
  picked=item;
  if(at!=null)player.jump(at);
  else if(!isNow(g,s.t))player.jump(u.layer===2?U.C2:g.a);
  if(keep)player.camera('custom',view.view);else aim(item,wide);
  build(item);after(s.t);player.request()
 }
 function before(t){
  if(!picked||!follow||s.camera!=='custom'||s.mode!=='replay'||player.egress.enabled||player.compare?.current||!app.opt.vehicles||!app.opt.city)return;
  const u=picked.u,j=now(u,t);
  if(j>=0&&j!==picked.i){
   const item=rowFor(u,j);
   if(item.g.pos.some((n,i)=>picked.g.pos[i]!==n)||picked.g.act!==item.g.act)aim(item,wideView);
   picked=item;build(picked)
  }
 }
 function after(t){
  if(!picked)return;
  if(player.egress.enabled||s.mode!=='replay'||player.compare?.current||s.camera!=='custom'||!app.opt.vehicles||!app.opt.city){
   close(false);return
  }
  const u=picked.u,j=now(u,t);
  if(j!==-1&&j!==picked.i){picked=rowFor(u,j);build(picked)}
  const {g,i}=picked,k=u.key+'/'+i+'/'+j;
  if(k!==lastKey){
   const status=$('vfState');lastKey=k;
   if(j===-1){
    status.innerHTML='<span>Outside this report’s time window</span><button id="vfJump">Go to '+clock(g.a)+'</button>';
    $('vfJump').onclick=()=>select(picked)
   }else status.textContent=(u.layer===2?'Single snapshot · 09:59':(u.layer?'Map window · ':'Shown ')+(g.many?g.many.length+' cars · ':'')+interval(g));
   flag.hidden=!u.layer;
   if(u.layer){flag.textContent=titles[u.layer]+' · unverified · Exit';flag.onclick=()=>close()}
  }
  if(j<0){badge.hidden=true;return}
  const [x,y,h]=g.pos,[sx,sy,z]=view.project([x,y,h+D.scale[u.z][3]+.46]),[W,H]=view.dims;
  badge.hidden=z>1||z< -1||sx<35||sy<39||sx>W-43||sy>H-10;
  if(!badge.hidden)badge.style.transform='translate('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px) translate(-50%,-100%)'
 }
 function frame(item,i=0){
  const {u,g}=item,sz=g.frames?.length;if(!sz)return;
  const [src,k,n,title,rect,note]=g.frames[i];
  const sequence=sets[0].flatMap(a=>(a.g.frames||[]).map((f,j)=>({a,f,j}))).filter(a=>a.f[1]===k).sort((a,b)=>a.f[2]-b.f[2]);
  const same=sequence.filter(a=>a.f[2]===n&&a.a.u!==u);
  const clip=sequence.filter(a=>a.f[2]!==n);
  const style=r=>'left:'+100*r[0]+'%;top:'+100*r[1]+'%;width:'+100*r[2]+'%;height:'+100*r[3]+'%';
  const old=player.traffic.picked;
  dialog(u.name+' · source frame','<div class="evDialog vfDialog">'+
   '<div class="vfResults"><b>'+esc(title)+'</b><span>'+esc(k)+' · frame '+n+'</span></div>'+
   '<div class="vfProof"><img alt="Vehicle in the cited recording" src="'+esc(src)+'"><span class="vfRect" style="'+style(rect)+'"></span></div><div class="vfSwitch"><button id="vfBox">Hide outline</button>'+g.frames.map((p,j)=>'<button data-v-evidence="'+j+'" aria-pressed="'+(i===j)+'">'+esc(p[1])+' · '+p[2]+'</button>').join('')+'</div>'+
   '<p>'+esc(note)+'</p><small>The outline marks the area to inspect in a reduced preview. Frame numbers start at zero in this transfer. They are independent of the estimated time in 3D.</small>'+
   (same.length?'<div class="vfSwitch"><b>In this frame</b>'+same.map((a,j)=>'<button data-v-same="'+j+'">'+esc(a.a.u.name)+'</button>').join('')+'</div>':'')+
   '<div class="vfSwitch"><button id="vfReturn">'+(old?.u===u?'Return to 3D':'View '+esc(u.name)+' in 3D')+'</button>'+link('data/vehicle-frames.csv','Frame readings')+'</div>'+
   (clip.length?'<div><h4>In this recording</h4><div class="vfSwitch">'+clip.map(({a,f},j)=>'<button data-v-other="'+j+'">'+f[2]+' · '+esc(a.u.name)+'</button>').join('')+'</div></div>':'')+'</div>',body=>{
    $('vfBox').onclick=()=>{const el=body.querySelector('.vfRect');el.hidden=!el.hidden;$('vfBox').textContent=el.hidden?'Show outline':'Hide outline'};
    for(let b of all('[data-v-evidence]',body))b.onclick=()=>frame(item,+b.dataset.vEvidence);
    for(let b of all('[data-v-same]',body))b.onclick=()=>{const r=same[+b.dataset.vSame];frame(r.a,r.j)};
    for(let b of all('[data-v-other]',body))b.onclick=()=>{const r=clip[+b.dataset.vOther];frame(r.a,r.j)};
    $('vfReturn').onclick=()=>{if(old?.u===u)$('modal').close();else select(item)}
   })
 }
 function about(){
  dialog('What the vehicle markers mean','<div class="evDialog vfDialog"><h3>Reading the register</h3><p>The locations are drawn on a simplified street grid. Interviews, photographs and operations reports often identify a corner or a block. The reconstructed curb, heading, model, colours and exact times are illustrative. Area draws an approximate radius for context. The radius is a display choice, not a measured error bound. Following stops changes the camera only at the next reported position. There is no invented drive between stops. A vehicle disappears at the end of a display window when the record no longer places it. This alone does not indicate departure, damage or loss.</p>'+
   '<p>Some people reached the site separately from their units. A linked name gives access to a related account. It does not put that person in the vehicle during the whole window. Aerial setups illustrate the reported use. The model does not resolve the reach or the mechanical configuration of an individual ladder.</p>'+
   '<h3>Overlap and gaps</h3><p>Repeated reports for the same unit share an entry when a match is possible. An unidentified vehicle in a photograph could also appear elsewhere with a unit number. The list cannot be summed to produce a count of unique vehicles or casualties.</p>'+
   (sets[2].length?'<h3>Two community estimates</h3><p>The response map groups arrivals into long periods. A vehicle shown in one of these periods may have been present only briefly. The snapshot represents the South Tower collapse, held for two seconds to make it easy to inspect. These estimates are separate views. Close the card to leave a map.</p><p>For each source we considered ground vehicles within approximately 1.2 km of WTC 1. Positions were rounded to a 12 m grid. The renderer shows possible street or forecourt positions on the simplified model. It avoids other vehicles, buildings and simulated walking routes. Entries without a suitable location are marked “Map only”. Names and classes are simplified. The codes A and B are local index keys. Matching a unit number across views does not independently verify a location.</p>':'')+
   '<div class="vfLinks">'+source('n157')+source('n158')+source('map0')+source('map1')+link('docs/vehicles.html','Street guide and frame index')+link('data/vehicle-register.csv','Download source register')+'</div><button id="vfIndex">Back to vehicles</button></div>',()=>{$('vfIndex').onclick=()=>open(true)})
 }
 function open(keep=false){
  player.pause();
  if(!keep&&!picked)last={layer:0,group:'All',basis:'all',query:'',at:false,limit:40};
  if(picked&&!keep)last.layer=picked.u.layer;
  dialog('Vehicles on the street','<div class="evDialog vfDialog">'+
   '<div class="vfTabs">'+sets.map((rows,k)=>!rows.length?'':'<button type="button" data-v-layer="'+k+'">'+titles[k]+'</button>').join('')+'</div>'+
   '<div id="vfGuide"></div><div class="vfSearch">'+
   '<input id="vfFind" aria-label="Find vehicles by unit, vehicle, street or account" placeholder="Unit, street or account" type="search" value="'+esc(last.query)+'">'+
   '<select id="vfGroup" aria-label="Vehicle group">'+['All',...groups].map(k=>option(k,k==='All'?'All groups':k,k===last.group)).join('')+'</select>'+
   '<select id="vfBasis" aria-label="Evidence type">'+option('all','All sources',last.basis==='all')+Object.entries(badges).map(([k,v])=>option(k,v,last.basis===k)).join('')+'</select>'+
   '<label><input id="vfNow" type="checkbox" '+(last.at?'checked':'')+'> At '+clock(s.t)+'</label></div>'+
   '<div class="vfResults"><b id="vfCount" aria-live="polite"></b><button id="vfMethod">How to read this</button></div>'+
   '<div id="vfRows"></div><button id="vfMore">More reports</button></div>',body=>{
    const rows=$('vfRows');
    function render(){
     const g=last.layer,limit=last.limit,a=plain(last.query),data=listings[g];
     $('vfGuide').innerHTML='<span>'+lead(g)+'</span>'+(g?source(g===1?'map0':'map1'):'');
     for(const b of all('[data-v-layer]',body))b.setAttribute('aria-pressed',String(+b.dataset.vLayer===g));
     $('vfBasis').hidden=!!g;
     let matches=data.filter(({u,g})=>
      (!last.at||isNow(g,s.t))&&(last.group==='All'||u.group===last.group)&&(last.basis==='all'||g.basis===last.basis)&&
      (!a||[u.key,u.name,u.group,u.className,g.place,g.act,g.note,...u.crew.map(k=>crew(k)?.name||'')].some(v=>plain(v).includes(a)))
     );
     const active=matches.filter(e=>isNow(e.g,s.t)&&!e.g.why).length;
     const missing=matches.filter(e=>e.g.why).length;
     if(g===0)matches.sort((a,b)=>+isNow(b.g,s.t)-isNow(a.g,s.t)||a.g.a-b.g.a||a.u.name.localeCompare(b.u.name));
     $('vfCount').textContent=matches.length.toLocaleString()+' '+(g?'map entries':'reports')+' · '+active.toLocaleString()+' in 3D at this time'+(missing?' · '+missing+' map only':'');
     rows.innerHTML=matches.length?matches.slice(0,limit).map(({u,g,i})=>
       (g.why?'<button type="button" class="vfRow vfUnavailable" data-v-why="'+u.key+'"':'<button type="button" class="vfRow" data-v-unit="'+esc(u.key)+'" data-step="'+i+'"')+'><div>'+paint(u)+'<b>'+esc(u.name)+'</b>'+(u.layer?'<span class="vfKey">'+u.key+'</span>':'')+'</div>'+
       '<span>'+esc(g.place)+'</span><small>'+(g.why?esc(g.note):((g.frames?'▣ '+g.frames.length+' · ':'')+esc(u.className)+' · '+esc(badges[g.basis])))+'</small><time>'+display(u,g)+'</time><span class="vfGo">'+(g.why?'Map only':isNow(g,s.t)?'View now':u.layer?'View estimate':'Go to report')+' ↗</span></button>'
     ).join(''):'<div class="vfEmpty">No matching reports. <button id="vfReset">Show all in this source</button></div>';
     for(const b of all('[data-v-unit]',rows))b.onclick=()=>select(rowFor(lookup.get(b.dataset.vUnit),+b.dataset.step));
     for(const b of all('[data-v-why]',rows))b.onclick=()=>{
      const {u,g}=matches.find(a=>a.u.key===b.dataset.vWhy);
      dialog(u.name+' · map only','<div class="evDialog vfDialog"><strong>'+esc(g.place)+' · '+display(u,g)+'</strong><p>'+esc(g.note)+'. No position was assigned in the 3D reconstruction. The entry comes from an unverified community plot. The code '+esc(u.key)+' identifies this index entry.</p>'+source(u.layer===1?'map0':'map1')+'<button id="vfBackToMap">Back to results</button></div>',()=>{$('vfBackToMap').onclick=()=>open(true)})
     };
     if($('vfReset'))$('vfReset').onclick=reset;
     $('vfMore').hidden=matches.length<=limit
    }
    function reset(){
     last.limit=40;last.query=$('vfFind').value='';last.group=$('vfGroup').value='All';
     last.at=$('vfNow').checked=false;last.basis=$('vfBasis').value='all';render()
    }
    for(const b of all('[data-v-layer]',body))b.onclick=()=>{last.layer=+b.dataset.vLayer;reset()};
    $('vfNow').onchange=e=>{last.at=e.target.checked;last.limit=40;render()};
    $('vfFind').oninput=e=>{last.query=e.target.value;last.limit=40;render()};
    $('vfGroup').onchange=e=>{last.group=e.target.value;last.limit=40;render()};
    $('vfBasis').onchange=e=>{last.basis=e.target.value;last.limit=40;render()};
    $('vfMore').onclick=()=>{last.limit+=70;render()};
    $('vfMethod').onclick=about;
    render()
  })
 }
 function related(k,p=null){
  // An interview may mention several units. Keep only reports current at
  // this stop in the Naudet view. The full profile links all related entries.
  const units=D.units.filter(u=>u.crew.includes(k));
  const items=units.flatMap(u=>{
   const i=now(u,p?p.t:s.t);
   if(p&&i===-1)return [];
   if(p&&u.parts[i].refs.some(r=>r.startsWith(k+'.'))&&!u.parts[i].refs.some(r=>p.refs.includes(r)))return [];
   return [rowFor(u,Math.max(0,i))]
  });
  return items.length?'<div class="vfRelated"><small>Related vehicles · separate reports</small><div class="egActions">'+items.map(({u,g,i})=>'<button type="button" data-v-ref="'+esc(u.key)+'" data-v-stop="'+i+'"'+(p?' data-v-time="'+p.t+'"':'')+'>'+esc(u.name)+' ↗</button>').join('')+'</div></div>':''
 }
 function connect(el){
  for(const b of all('[data-v-ref]',el))b.onclick=()=>{
   const v=b.dataset,u=lookup.get(v.vRef);
   if(u&&u.parts[+v.vStop])select(rowFor(u,+v.vStop),false,v.vTime==null?null:+v.vTime)
  }
 }
 function store(v){
  if(!picked||card.hidden||s.mode!=='replay')return;
  v.set('vehicle',picked.u.key);v.set('stop',picked.i+1);if(picked.u.parts.length>1)v.set('followStops',follow?'1':'0');if(wideView)v.set('wide','1')
 }
 function restore(v){
  const u=lookup.get(v.get('vehicle'));
  if(!u){
   const sources={response:1,snapshot:2,register:0};
   const layer=sources[v.get('vehicles')];
   last={layer:Number.isInteger(layer)&&sets[layer]?.length?layer:0,query:(v.get('find')||'').slice(0,80),at:false,group:'All',basis:'all',limit:40};
   open(true);return
  }
  const i=U.clamp((Number(v.get('stop'))||now(u,s.t)+1||1)-1,0,u.parts.length-1)|0;
  const at=v.has('t')?s.t:null;
  select(rowFor(u,i),v.get('view')==='custom'&&v.has('camera'),at,v.get('wide')==='1',v.has('followStops')?v.get('followStops')==='1':null)
 }
 return {open,close,select,before,after,related,connect,restore,store,aim,getView,clearSight,get picked(){return picked},model}
}
U.trafficControls=init;
})(SiteStudy);
