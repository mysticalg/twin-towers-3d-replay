/* The appearance of soot is separate from both the reported heat field
   and the foreground atmosphere. The quick comparison affects this view only. */
((U)=>{
'use strict';
const {clamp,hm,wall,S,faceNames}=U;
const {$,all,option,link,esc,ico}=U.ui;
const {names,side,building,strength}=U.sootStudy;
const atIndex=id=>SOOT[Math.trunc(id)-1];
const bounds=w=>w===7?[U.C1,U.E7]:[U.clock[w].at,U.clock[w].fail];
function sootActive(t,o){
 let r=atIndex(o.sootIndex);
 if(!r){
  let w=Math.abs(o.wallView);
  if(w===3)return t>=U.A1&&t<U.C1?{key:'Soot',wide:true,w}:null;
  if(w!==1&&w!==2)return null;
  r={key:'WTC '+w,w,wide:true};
  const id=Math.trunc(o.wallWindow),fl=Math.floor(id/1000),f=Math.floor(id/100)%10,b=id%100;
  if(f>=0&&f<4&&U.openings.bayIndex(w,fl,b)>=0&&fl<108){
   r.window={fl,f,b};
   r.code=fl+'-'+(U.openings.sources[w][f].offset+b)
  }
 }
 let [a,b]=bounds(r.w);
 return t>=a&&t<b?r:null
}
function range(r){return r.region.replaceAll('-','–').replaceAll(',',', ')}
const record=(r)=>r.key+' · '+hm(r.at)+' · '+side[r.side]+' · F'+r.level+' · '+range(r);
function centre(r,j=0){
 let [a,b]=r.spans[j],w=r.w,f=r.side,l=r.level;
 if(w!==7)return wall(w,f,((a+b)/2-30)*1.016,S.z[w][l+1]-.63,.2);
 let m=U.sevenStudy.modules[f],z=U.sevenStudy.z[l]+3.2;
 return U.sevenStudy.point(f,(m[a]+m[b])*.5,z,.14)
}
function lens(r){
 let [x,y,z]=centre(r),w=r.w,l=r.level;
 let n=r.spans.at(-1)[1]-r.spans[0][0]+1,span=Math.max(10,n*1.016+6),a=faceNames.indexOf(r.side);
 if(w===7){
  let f=r.side,m=U.sevenStudy.modules[f],d=U.sevenStudy.size(f);
  span=Math.max(12,(m[r.spans.at(-1)[1]]-m[r.spans[0][0]])*d+9);
  let u=(m[r.spans[0][0]]+m[r.spans.at(-1)[1]])*.5;
  [x,y]=U.sevenStudy.point(f,u,z,.1);
  let az={N:1,W:-107.35,E:103,S:181}[f];
  return [x,y,z,az,-3,span,r.side==='W'?72:45]
 }
 [x,y]=wall(w,r.side,((r.spans[0][0]+r.spans.at(-1)[1])/2-30)*1.016,z);
 return [x,y,z,[0,90,180,-90][a],-2,span,29]
}
let index=14,strip=WPIX.traces.findIndex(t=>t.f===94&&t.c===226);
const stripFor=(tr)=>tr.f===93?'ST13':tr.c===232?'ST15':tr.c>=243?'ST25':'ST14';
function visit(controls,r,run){
 const {player,go}=controls,o=player.opt;
 index=SOOT.indexOf(r)+1;
 const play=run&&r.at>r.start;
 const rate=play?clamp((r.at-r.start+4)/12,.5,120):1;
 go(play?r.start-1:r.at,lens(r),rate,null,null,false,{soot:true,sootIndex:index,sootClear:o.sootClear,towers:true,deckCut:0});
 if(play){player.change('sootBlend',true);player.setLoop(r.start-1,Math.min(r.at+1.8*rate,bounds(r.w)[1]-.02),true);player.play()}
}
function visitWPIX(controls){
 const tr=WPIX.traces[strip],r=SOOT.find(x=>x.key===stripFor(tr));
 index=SOOT.indexOf(r)+1;
 controls.go(34724,'director',.5,'R6387',327);
 controls.player.change('sootIndex',index);
 controls.player.change('soot',true);
 controls.player.change('strip',strip+1)
}
function sootPage(controls){
 const {act,player}=controls,o=player.opt;
 if(atIndex(o.sootIndex))index=o.sootIndex;
 else if(o.wallView&&atIndex(index)?.w!==Math.abs(o.wallView)){
  const i=SOOT.findIndex(r=>r.w===Math.abs(o.wallView));if(i>=0)index=i+1
 }
 if(o.strip>=1&&o.strip<=WPIX.traces.length)strip=o.strip-1;
 let r=atIndex(index);
 return `<p>Compare moving smoke and fixed marks on the same wall. Use <b>Hide air</b> to see behind the plume.</p>
   <div class="studyActions" id="wideST">
   <button class="visit hot" data-facade="1"><span>North Tower</span><small>Smoke and soot</small></button>
   <button class="visit" data-facade="2"><span>South Tower</span><small>Smoke and soot</small></button></div>
   `+(player.state.t>=U.A1&&player.state.t<U.C1&&player.state.mode==='replay'?'<button type="button" class="secondary" id="hereST">Inspect soot here · keep this camera</button>':'')+`
   <p class="quiet">Keeps the replay time if the selected tower is burning. Otherwise opens at 10:10 for North or 09:38:44 for South.</p>
   <h3>Recorded marks</h3>
   <div class="dayTabs sootWhich" role="group" aria-label="Building">`+Object.entries(building).map(([w,k])=>'<button data-building="'+w+'" aria-pressed="'+(+w===r.w)+'">'+k+'</button>').join('')+`</div>
   <div class="mapSelector"><button id="prevST" aria-label="Previous observation">‹</button><select aria-label="Dated façade observation" id="selectST"></select><button id="nextST" aria-label="Next observation">›</button></div>
   <div class="dayDatum" id="detailST"></div><div class="studyActions" id="openST">
   <button class="visit hot" id="seeST"><span>Locate on the wall</span><small id="timeST"></small></button>
   <button class="visit" id="playST"><span>Replay buildup</span><small id="buildST"></small></button></div>
   <div class="optsST"><label><input id="blendST" type="checkbox" `+(o.sootBlend?'checked':'')+`> Estimate buildup between sightings</label>
   <label><input id="washST" type="checkbox" `+(o.sootWash?'checked':'')+`> Add estimated staining from window charts</label>
   <label><input id="hideST" type="checkbox" `+(o.sootClear?'checked':'')+`> Hide airborne effects and flames in this view</label></div>
   <p class="quiet">For the 51 observations alone, switch off estimated staining. Switch off buildup too for the time of each sighting. An observation can come later than the deposit. Shading and shape are approximate.</p>
   <h3>WPIX · East face at 09:38:44</h3>
   <p>Choose a cover. The ring follows a change in brightness along that strip. Both the building and the drifting smoke can affect the reading.</p>
   <div class="mapSelector"><select id="stripST" aria-label="WPIX contrast strip">`+WPIX.traces.map((v,i)=>option(i,'Floor '+v.f+' · Cover '+v.c+(v.c===254||v.f===92?' · comparison':''),i===strip)).join('')+`</select><button class="primary" id="wpGo">Compare</button></div>
   <p class="quiet" id="wpData"></p>
   <div class="dayLinks">`+link('docs/soot.html','Methods and locations')+link('data/soot.csv','51 observations')+link('data/wpix-strips.csv','Frame readings')+link('data/wpix-wall-contrast.csv','East wall contrast')+link('data/window-staining.csv','Estimated staining')+'</div>'
}
function bindSootPage(controls){
 const {player}=controls,sel=$('selectST'),q=$('stripST');
 function select(r){
  let list=SOOT.filter(x=>x.w===r.w);index=SOOT.indexOf(r)+1;
  all('[data-building]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.building===r.w?'true':'false'));
  sel.innerHTML=list.map(v=>option(SOOT.indexOf(v)+1,record(v),v===r)).join('');
  let details=r.when==='clock'?'':r.when==='range'?' · time window':r.when==='about'?' · approximate':' · '+r.when;
  $('detailST').innerHTML='<strong>'+esc(names[r.kind]+' · '+r.level+' / '+range(r))+'</strong><p>'+esc(r.note)+'</p><p class="quiet">'+esc((r.scope==='zone'?'Approximate strip':'Named locations')+details)+' · '+link(r.ref,'NCSTAR Fig. '+r.fig)+'</p>';
  $('timeST').textContent=hm(r.at)+' EDT';
  let can=r.at>r.start;
  $('playST').disabled=!can;$('buildST').textContent=can?hm(r.start)+' → '+hm(r.at):'No earlier anchor';
  let j=list.indexOf(r);
  $('prevST').disabled=!j;$('nextST').disabled=j>=list.length-1;
  $('prevST').onclick=()=>select(list[j-1]);$('nextST').onclick=()=>select(list[j+1]);
  $('seeST').onclick=()=>visit(controls,r,false);
  $('playST').onclick=()=>visit(controls,r,true)
 }
 all('[data-building]').forEach(b=>b.onclick=()=>{
  let list=SOOT.filter(x=>x.w===+b.dataset.building);
  select(list.reduce((a,c)=>Math.abs(a.at-player.state.t)<Math.abs(c.at-player.state.t)?a:c,list[0]))
 });
 sel.onchange=()=>select(atIndex(+sel.value));
 all('[data-facade]').forEach(el=>el.onclick=()=>{
  const w=+el.dataset.facade,t=player.state.t,[start,end]=bounds(w);
  controls.go(t>=start&&t<end?t:w===1?36600:34724,w===1?'nSmoke':'sSmoke',1,null,null,false,{soot:true,towers:true,smoke:true,smokeFill:true,fires:true,deckCut:0})
 });
 if($('hereST'))$('hereST').onclick=()=>{$('modal').close();player.inspectWall()};
 $('washST').onchange=e=>player.change('sootWash',e.target.checked);
 $('blendST').onchange=e=>player.change('sootBlend',e.target.checked);
 $('hideST').onchange=e=>player.change('sootClear',e.target.checked);
 function describe(){
  strip=+q.value;let r=WPIX.traces[strip],d=r.range;
  $('wpData').textContent='Frames 35–850 · '+r.n+' of 816 passed the contrast threshold.'+(r.n?' The middle 80% of those positions fall between steps '+d[0]+' and '+d[2]+' of 32 up the floor.':' This strip is a comparison with very little contrast.')
 }
 $('wpGo').onclick=()=>visitWPIX(controls);
 select(atIndex(index));q.onchange=describe;describe()
}
function wpStrip(player,n,g,w,h){
 let r=WPIX.traces[player.opt.strip-1];if(!r||!player.opt.sootIndex)return;
 let pt=r.x[n-WPIX.lo];if(!pt)return;
 let [u,v,d]=pt;u*=w/720;v*=h/480;
 g.save();g.beginPath();g.arc(u,v,Math.max(6,8*w/720),0,2*Math.PI);g.lineWidth=3.7;g.strokeStyle='#0d1f30bb';g.stroke();
 if(d<=25)g.setLineDash([3,3]);
 g.strokeStyle=d>25?'#ffdb85':'#e1f6ff';g.lineWidth=1.6;g.stroke();g.restore()
}
function stripPoint(tr,n){
 let z=S.z[1][tr.f+1]-.92,pt=tr.x[n-WPIX.lo];
 if(pt)z=U.mix(S.z[1][tr.f],S.z[1][tr.f+1],pt[3]/32);
 return wall(1,'E',(tr.c-230)*1.016,z,.15)
}
function studyTools(controls){
 const {player,open}=controls,o=player.opt,s=player.state,world=$('world');
 const bar=document.createElement('div');bar.id='stBar';bar.hidden=true;world.append(bar);
 bar.innerHTML=`<button id="stRead" title="Inspect the source and choose a location"></button><button id="stAir"></button><button id="stMarks" title="Toggle all soot"></button><button id="stModel" title="Include estimated staining from window charts"></button><button id="stDone" title="Exit façade study" aria-label="Exit façade study">×</button>`;
 const label=document.createElement('button');label.id='stPin';label.type='button';label.hidden=true;world.append(label);
 // A free-orbit inspection keeps the current camera, time and layer
 // choices. Signed values encode whether the air is hidden in this view.
 player.inspectWall=()=>{
  player.pause();player.change('soot',true);
  if(o.sootIndex&&sootActive(s.t,o)){player.change('sootClear',true);return}
  player.change('sootIndex',0);player.change('wallView',-Math.abs(o.wallView||3))
 };
 $('stRead').onclick=()=>open('soot');
 label.onclick=()=>{
  const r=sootActive(s.t,o);
  if(!r?.window){open('soot');return}
  const {fl,f,b}=r.window;
  player.pause();
  player.workspace('fires',{case:r.w===1?(o.altNorth?'B':'A'):(o.altSouth?'D':'C'),map:'plan',floor:fl,t:s.t,inspect:faceNames[f]+b});
  $('fiRead')?.scrollIntoView({block:'nearest'})
 };
 $('stAir').onclick=()=>sootActive(s.t,o)?.wide?player.change('wallView',-o.wallView):player.change('sootClear',!o.sootClear);
 $('stModel').onclick=()=>player.change('sootWash',!o.sootWash);
 $('stMarks').onclick=()=>player.change('soot',!o.soot);
 $('stDone').onclick=()=>{
  player.pause();if(s.loop)player.setLoop(null,null,false);player.change('sootIndex',0);player.change('strip',0);
  if(o.wallView){player.camera('custom');player.change('wallWindow',0);player.change('wallView',0)}
  player.change('soot',true)
 };
 let prev=false,last='';
 return (t,active)=>{
  let r=active&&sootActive(t,o),show=!!r;
  if(prev!==show){bar.hidden=!show;world.classList.toggle('inSoot',show);prev=show}
  if(!show){label.hidden=true;return}
  let tr=!r.wide&&player.compare?.current?.id==='R6387'&&WPIX.traces[o.strip-1];
  let earlier=t<r.at?o.sootBlend&&t>r.start?' · estimated':' · before':'';
  const clear=r.wide?o.wallView<0:o.sootClear;
  let key=[r.key,r.code,!!tr,o.strip,o.soot,clear,o.sootWash,earlier].join(',');
  if(last!==key){
   last=key;
   $('stRead').textContent=r.wide?r.key:tr?'WPIX · '+tr.f+'-'+tr.c:r.key+' · F'+r.level+earlier;
   $('stAir').textContent=clear?'Show air':'Hide air';$('stAir').setAttribute('aria-pressed',String(!clear));
   $('stModel').hidden=!o.soot||r.w===7;
   $('stModel').textContent=o.sootWash?'Estimates on':'Estimates off';
   $('stModel').setAttribute('aria-pressed',String(o.sootWash));
   $('stMarks').textContent=o.soot?'Marks on':'Marks off';$('stMarks').setAttribute('aria-pressed',String(o.soot));
   if(r.wide&&!r.window){label.hidden=true;return}
   label.textContent=r.window?side[faceNames[r.window.f]]+' '+r.code+' ↗':tr?tr.f+'-'+tr.c:r.key+' · '+side[r.side]+' '+r.level;
   label.title=r.window?'Read the window history in Fires':tr?'Brightness strip. Select for details.':r.note
  }
  if(r.wide&&!r.window)return;
  let p;
  if(r.window){
   const {fl,f,b}=r.window;
   p=U.bayPosition(r.w,f,b,fl,.24);
   if(r.w===2&&U.sway){
    const v=U.sway.offsets(t,o);
    p[1]+=p[2]<344?U.mix(v[0],v[1],(p[2]-262)/82):U.mix(v[1],v[2],(p[2]-344)/46)
   }
  }else p=tr?stripPoint(tr,player.compare.displayed):centre(r);
  let [x,y,z]=player.view.project(p),[w,h]=player.view.dims;
  label.hidden=x<0||x>=w||y<0||y>=h||z< -1||z>1||!!(tr&&(player.compare.displayed<WPIX.lo||player.compare.displayed>WPIX.hi));
  if(!label.hidden){
   let ix=clamp(x+17,6,w-label.offsetWidth-8),iy=clamp(y-45,4,h-label.offsetHeight-6);
   label.style.transform='translate('+Math.round(ix)+'px,'+Math.round(iy)+'px)';
   label.style.setProperty('--pointerX',(x-ix)+'px');label.style.setProperty('--pointerY',(y-iy)+'px')
  }
 }
}
Object.assign(U,{sootPage,bindSootPage,sootActive,studyTools,wpStrip,stripPoint,sootLens:lens})
})(SiteStudy);
