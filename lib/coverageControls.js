/* Recovery statistics and schematic sections in the anonymous model only. */
((U)=>{
'use strict';
const {landingStudy:L,ui:{$,dialog,link},hm}=U;
const C=L.coverage,{min,max,hypot,round,abs,sin,cos}=Math;
const src='https://media.voicesofseptember11.org/pdf/20250205_wtc_article_bodycompletenesslocations_001.pdf';
const ink='#0f282e',teal='#85f0d5',amber='#ffd487',pale='#ccd9f5';
const pct=n=>n.toFixed(2)+'%';
const trim=n=>round(n*10)/10;
const bar=(p,kind)=>'<span class="covLine '+kind+'"><i style="width:'+p+'%"></i></span>';
const col=(d,g)=>g.total<.0001?pale:g.items.every(k=>d.per[k]>=.99999)?teal:amber;
const name=(d,g)=>g.items.length===6?'Together':g.items.length>1?'Main group':C.names[g.k];
function method(seed){
 const estimates=C.stats(seed);
 const rows=C.rows.map((r,j)=>'<tr><th>'+r.label+'</th><td>'+r.n+'</td><td>'+pct(r.m)+'</td><td>'+r.med+'%</td><td>'+r.sd+'%</td><td>'+pct(estimates[j].mean)+'</td></tr>').join('');
 dialog('Body completeness and recovery','<p>Medical examiners estimated the proportion of each identified individual represented across all their matched remains. Their records run through 11 September 2021. These measurements cannot tell us how many parts separated, where or when.</p>'+
  '<h3>Identified people by last documented floor</h3><div class="covScroll"><table class="covTable"><thead><tr><th>Group</th><th>People</th><th>Mean</th><th>Median</th><th>SD</th><th>Sim mean</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
  '<p>At or above impact, the weighted mean is approximately <b>36.21%</b> for 1,154 identified people. Including all floors and unknown floor locations, the tower mean is <b>40.87%</b> for 1,322 people. Within the impact bands alone, floors 92–100 in North averaged 33.57% and 77–85 in South averaged 37.02%. These bands overlap the upper groups.</p>'+
  '<p>The study excluded unidentified people from this calculation. An unknown result is not a zero. Percentages do not describe survival, identification rates, mass or the condition of anyone at a particular instant.</p>'+
  '<h3>Random draw '+seed+'</h3><p>The simulation groups anonymous routes by their floor at the start of collapse. These routes differ from the study population. Each group uses an illustrative distribution fitted to the reported mean, median and spread (SD). The shapes between those values are unknown. Changing the draw shuffles results between routes without changing group averages.</p>'+
  '<p>A separate random draw splits the articulated mannequin into one to six groups. Assumed velocities and air resistance produce distinct paths. The study gives no probability of separation. A person with several matched finds could be almost completely represented. A single find could also represent very little.</p>'+
  '<p>For display only, the torso accounts for 40 units, head 10, each arm 8 and each leg 17. The model fills these 100 arbitrary units in a shuffled order. Mint means fully represented in the draw, amber partial, blue-grey unrepresented. These are visual weights. There are no individual medical findings here.</p>'+
  '<p>Progressive charcoal is an illustrative finish on simulated separate sections. The shading darkens over the first seconds and continues for about two minutes of replay time. No measured temperatures, injuries or conclusions about individuals are implied. Use Coverage colours for the colour key on the model. The key always applies to the labelled paths.</p>'+
  '<p>The optional marks fade from muted red to dark brown over time and more quickly as the estimated dust front passes. Smaller shapes distinguish separated sections. Colour and size are illustrative and do not measure injury or recovery. The documented recovery map is separate. It has no section paths or patches.</p>'+
  '<div class="dayLinks">'+link(src+'#page=5','Adams et al. · Table 2')+link(src+'#page=6','Figure 4')+link('data/coverage-groups.csv','Group data ↓')+'</div>')
}
function save(r,c){
 const a=[['source','draw','anonymous_route','tower','sim_start_floor','cohort','research_mean_pct','synthetic_coverage_pct','illustrative_group','schematic_sections','represented_display_units','assumed_separation_EDT','estimated_contact_EDT','plan_east_m_from_tower','plan_north_m_from_tower','model_surface','limits']];
 for(let row of r){
  const d=C.plan(row,c.draw);if(!d)continue;
  for(let g of d.groups){
   const [x,y]=L.offsets([g.x,g.y],row.w);
   a.push(['fictional spatial scenario',d.seed,row.id,row.w,row.floor,d.src.label,d.src.m,d.pct.toFixed(3),g.k+1,g.items.map(k=>C.names[k]).join(' + '),g.total.toFixed(3),d.groups.length===1?'':hm(round(d.start)),hm(round(g.end)),trim(x),trim(y),g.zone,'No case linkage. Hypothetical sections and sites, not individual findings. Do not sum as people.'])
  }
 }
 const blob=new Blob([a.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const e=document.createElement('a');e.href=URL.createObjectURL(blob);e.download='hypothetical-section-paths-draw-'+c.draw+'.csv';e.click();
 setTimeout(()=>URL.revokeObjectURL(e.href),1400)
}
function choose(c,r,k){
 const d=C.on(r,c)&&C.plan(r,c.draw);
 c.part=d&&Number.isInteger(k)&&k>=0&&k<6?d.paths[k].k:-1
}
function frame(c,r,t,view){
 const d=C.plan(r,c.draw),w=view.dims[0],h=view.dims[1];
 // Stay west of the high north face of 130 Liberty while fitting
 // the South Tower contact groups along the south edge of Liberty St.
 const q=r.fit.where;
 const az=r.w===1?105:q.y< -133?(q.x<92?223:22):156;
 const f=1-U.smooth(r.end-2.5,r.end,t);
 let p=L.at(r,t),span=6.1+5.4*f,v=0;
 if(c.part>=0&&t>=d.start){
  p=C.here(d.paths[c.part],t);span=4.9+2.45*f
 }else if(t>=d.start){
  const q=d.groups.filter(g=>!c.represented||g.total>0||t<d.last).map(a=>C.here(a,t));
  p=[0,1,2].map(k=>(max(...q.map(b=>b[k]))+min(...q.map(b=>b[k])))/2);
  v=max(0,...q.map(a=>hypot(a[0]-p[0],a[1]-p[1],a[2]-p[2])));
  span=max(span,v*3.05+2.1)
 }
 // Account for both a compact portrait viewport and the inspector.
 const pane=!$('landBody').hidden&&w>=650?min(345,w*.48):0;
 span*=max(1,h/max(160,w-pane));
 const delta=span*.5*pane/max(h,1);
 const a=az*Math.PI/180;
 return [p[0]-delta*cos(a),p[1]+delta*sin(a),max(.24,p[2]),az,66-52*f,span,38]
}
function start(c,v){
 c.draw=C.normalize(v?.get('draw'));
 c.sections=C.eligible(c)&&v?.get('parts')!=='0';c.stains=C.eligible(c)&&v?.get('marks')!=='0';
 c.represented=v?.get('show')==='represented';c.part=-1;c.hit=[];
}
function write(c,v){
 if(!C.eligible(c))return;
 v.set('parts',c.sections?'1':'0');v.set('marks',c.stains?'1':'0');
 if(!c.sections)return;
 v.set('draw',c.draw);if(c.part>=0)v.set('piece',c.part+1);
 if(c.represented)v.set('show','represented')
}
function init(player,c,pick,center,legend,oldLegend){
 const s=player.state;
 $('landInfo').insertAdjacentHTML('beforebegin','<div id="covRow" class="lpRow"><button id="covToggle">Random sections</button><button id="covPatches">Dark marks</button><button id="covData" aria-label="Body completeness study and methods">Study ↗</button></div>');
 $('landInfo').insertAdjacentHTML('afterend','<div id="covStudy" hidden><div class="lpRow"><button id="covChar" title="Illustrative shading in replay time. Does not measure temperature or injury.">Progressive charcoal</button><button id="covPalette">Coverage colours</button></div><div id="covSummary"></div><div class="lpRow"><button id="covShuffle">Shuffle</button><button id="covHide">Represented only</button></div><div id="covGroup" class="lpRow"><select id="covList" aria-label="Inspect a section group"></select><button id="covFit">Fit all</button></div><div id="covReport"></div></div>');
 const refresh=(fit=false)=>{pick(c.active);if(fit&&c.active&&!c.follow)center(c.active);player.request()};
 const focus=k=>{
  if(!C.on(c.active,c))return;
  player.pause();choose(c,c.active,+k);
  if(c.part>=0&&s.t<C.plan(c.active,c.draw).start)player.jump(C.finish(c.active,c)+.55);
  refresh(true)
 };
 $('covChar').onclick=()=>{player.change('charcoal',true);refresh()};
 $('covPalette').onclick=()=>{player.change('charcoal',false);refresh()};
 $('covToggle').onclick=()=>{
  c.sections=!c.sections;c.part=-1;c.variants=false;
  if(c.sections)player.opt.fallFigures=true;
  refresh(true)
 };
 $('covPatches').onclick=()=>{c.stains=!c.stains;if(c.stains)player.opt.fallFigures=true;refresh()};
 $('covData').onclick=()=>method(c.draw);
 $('covList').onchange=e=>focus(+e.target.value);$('covFit').onclick=()=>focus(-1);
 $('covShuffle').onclick=()=>{
  c.draw=C.normalize(c.draw+1);c.part=-1;refresh(true)
 };
 $('covHide').onclick=()=>{c.represented=!c.represented;c.part=-1;refresh(true)};
 const press=(i,x)=>$(i).setAttribute('aria-pressed',String(!!x));
 function set(r){
  const enable=C.eligible(c),d=C.on(r,c)&&C.plan(r,c.draw);
  $('covRow').hidden=!enable;$('covStudy').hidden=!C.active(c);
  press('covChar',player.opt.charcoal);press('covPalette',!player.opt.charcoal);
  press('covToggle',c.sections);press('covPatches',c.stains);press('covHide',c.represented);
  $('landAlt').title=C.active(c)?'Switch to a whole figure and compare its alternative paths':'Compare whole-figure paths';$('landSave').textContent=C.active(c)?'Sections CSV ↓':'Save CSV ↓';
  if(c.recover)return;
  const label=c.stains&&enable&&player.opt.fallFigures?'<span class="covStain">Simulated blood marks</span>':'';
  legend.innerHTML=C.active(c)?'<b>Hypothetical · draw '+c.draw+'</b><span class="covYes">Represented</span><span class="covPart">Partial</span><span class="covNo">Unknown</span>'+label:oldLegend+label;
  if(!C.active(c))return;
  $('covShuffle').textContent='New draw · '+c.draw;
  $('covGroup').hidden=!d;$('covReport').hidden=!d;
  const g=$('covSummary');
  if(!d){
   g.innerHTML='<b>Simulated recovery</b> · Select a route.<br>Study means at or above impact<br>North 37.33% · South 34.01%';
   return
  }
  choose(c,r,c.part);
  if(c.represented&&c.part>=0&&d.paths[c.part].total===0)c.part=-1;
  const title='<div><b>Simulated completeness</b><strong>'+pct(d.pct)+'</strong></div>';
  g.innerHTML=title+bar(d.pct,'covSynth')+'<div><span>'+d.src.label+' · study mean</span><span>'+pct(d.src.m)+'</span></div>'+bar(d.src.m,'covSource');
  $('covList').innerHTML='<option value="-1">All groups · '+d.groups.length+'</option>'+d.groups.map((g,i)=>'<option '+(c.represented&&g.total===0?'disabled':'')+' value="'+g.k+'">'+(i+1)+' · '+name(d,g)+' · '+trim(g.total)+'%</option>').join('');
  $('covList').value=String(c.part);
  const sub=c.part>=0?d.paths[c.part]:null;
  $('covReport').textContent=sub?
   sub.items.map(k=>C.names[k]).join(' + ')+' · '+sub.zone+' · '+trim(hypot(sub.x-r.fit.where.x,sub.y-r.fit.where.y))+' m from main point':
   (d.groups.length>1?'Spread up to '+trim(d.farthest)+' m from main point':'Single contact group')+' · invented paths'
 }
 return {set,focus}
}
function markers(c,r,t,{project,ring,text,pen,path,w,h}){
 c.hit=[];
 if(!C.on(r,c))return false;
 const d=C.plan(r,c.draw);
 if(t<d.start)return false;
 const positions=[],hidden=c.represented&&t>=d.last;
 for(let [i,a] of d.groups.entries()){
  if(hidden&&a.total===0)continue;
  const p=C.here(a,t),[x,y,z]=project(p),color=col(d,a);
  if(c.lines){
   const begin=a.base?r.begin:d.start,end=min(a.end,t);
   const points=Array.from({length:65},(_,k)=>C.here(a,mixTime(begin,end,k)));
   if(t>end)points.push(p);
   path(points,ink,3.85);path(points,color,1.7,a.base?[]:[5,3])
  }
  if(z< -1||z>1||x<0||x>w||y<0||y>h)continue;
  positions.push({x,y,color,a,i,p})
 }
 const recent=t<d.start+.55;
 const busy=w<650||recent;
 const full=c.part<0;
 for(let sign of [1,-1]){
  const group=positions.filter(p=>p.i%2===(sign<0?0:1)).sort((a,b)=>a.y-b.y);
  let y0=31;
  for(let e of group){e.ty=max(y0,e.y-27);y0=e.ty+27}
  let cap=h-52;
  for(let e of group.reverse()){
   const {x,y,color,a,i,p}=e;
   const lead=full||c.part===a.k;
   if(!lead){ring(p,5,color);c.hit.push([x,y,11,a.k]);continue}
   const ty=min(e.ty,cap),label=busy?String(i+1):(i+1)+' · '+name(d,a);
   const tx=max(57,min(w-57,x+sign*(busy?36:77)));
   cap=ty-27;
   if(!recent||!i)ring(p,lead?10:7,color);
   if(ty<20)continue;
   pen.beginPath();pen.moveTo(x,y);pen.lineTo(tx,ty);
   pen.strokeStyle=ink;pen.lineWidth=3;pen.stroke();pen.strokeStyle=color;pen.lineWidth=1.4;pen.stroke();
   text(tx,ty,label,color,busy?11:12);
   c.hit.push([tx,ty,pen.measureText(label).width/2+12,a.k],[x,y,10,a.k])
  }
 }
 return true
}
const mixTime=(a,b,k)=>a+(b-a)*k/64;
Object.assign(C,{init,choose,frame,start,write,markers,save,method})
})(SiteStudy);
