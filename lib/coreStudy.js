/* Independent peak-ratio, axial-load, splice and initial impact studies.
   No failure is inferred from a force, a ratio or the neighbouring floor. */
((U)=>{
'use strict';
const {S,T,clock,clamp,hm,abs,mn,mx,rad,Batch,color,mix}=U;
const {ids,caps,series}=CORE_STUDY;
const $=id=>document.getElementById(id);
const text=(id,t)=>{let el=$(id);if(el.textContent!==t)el.textContent=t};
const on=(b,v)=>{b.classList.toggle('active',v);b.setAttribute('aria-pressed',String(v))};
const src=(pg,title,id=101366)=>'<a href="https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id='+id+'#page='+pg+'" target="_blank" rel="noopener">'+title+' ↗</a>';
const num=v=>v==null?'—':v.toLocaleString('en-GB',{maximumFractionDigits:2}).replace('-','−');
const value=(v,r)=>v==null?'No value':r?v.toFixed(2):num(v)+' kip';
const tiny=k=>k===-1?'Before':k===0?'Impact':'+'+k;
const cap=(k)=>k===-1?'Before impact':k===0?'After impact':'+'+k+' min';
const group=(name,rows)=>'<div class="sfGroup">'+rows.map(([id,k,t])=>'<button data-cs'+name+'="'+id+'"'+(t?' title="'+t+'"':'')+'>'+k+'</button>').join('')+'</div>';
const steel=0x69929f,anchor=0x9db6be;
const names=['Unmarked','Light','Moderate','Heavy','Severed'];
const damage=[steel,0x88dbba,0xffd063,0xff843c,0xff4d53];
const tint={separated:0xff5565,absent:0x627981,warning:0xfca535,negative:0xffab5c,positive:0x54d9ce,ratio:0xf2a975,select:0xffffeb};
const css=c=>'#'+c.toString(16).padStart(6,'0');
const legend=(l)=>l.map(([c,t])=>'<span><i style="background:'+css(c)+'"></i>'+t+'</span>').join('');
const colorAt=(v,r,scale,fail,hot)=>{
 if(fail)return tint.separated;
 if(hot)return tint.warning;
 if(v==null)return tint.absent;
 const a=color(0x567786),b=color(r?v>=1?tint.ratio:tint.positive:v>=0?tint.positive:tint.negative);
 const k=.23+.77*Math.sqrt(clamp(abs(v)/scale));
 return a.reduce((sum,x,i)=>sum+(Math.round(mix(x,b[i],k)*255)<<(2-i)*8),0)
};
const vs=`attribute vec3 albedo;
 varying vec3 tint;
 void main(){
  vec3 n=normalize(normalMatrix*normal);
  tint=albedo*(.68+.245*abs(n.z)+.165*dot(n,normalize(vec3(.36,.63,.73))));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fs=`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`;
function coreView(player,st,get,inspect){
 const root=$('sfOverlay'),canvas=$('space'),s=player.state,view=player.app.view;
 let panel=document.createElement('section');panel.id='csPanel';panel.hidden=true;$('sfTowers').after(panel);
 let hd=document.createElement('div');hd.id='csTray';hd.hidden=true;root.appendChild(hd);
 let scene=new T.Scene(),mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:T.DoubleSide}),mesh;
 scene.background=new T.Color().setHex(0x10212c);
 let w=st.w,key=get('core')||'',proj=['plan','orbit','front'].includes(get('cp'))?get('cp'):'orbit';
 let chosen=ids.includes(+get('col'))?+get('col'):w===1?503:1001;
 let stage=clamp(Math.round(+get('iter')||0),0,4);
 let layer=get('band')==='1',nameIt=get('numbers')!=='0',impactCase=st.c;
 let memo='',page='',active=false,press=null,entries=[],aim=[],d=null,b=null,idx=0,radar='',first=true;
 const params=()=>series[key],splice=()=>key==='Dsplice',hit=()=>key==='impact',ratio=()=>key==='Bzone';
 const fmt=(v)=>value(v,ratio());
 const current=()=>params()?.stages[idx];
 const centre=()=>S.centre[w];
 const chooseKey=()=>w===1?'Bzone':'D83',choices=()=>w===1?[['impact','Impact'],['Bzone','93–99','Peak core ratios'],['B105','Floor 105','Axial loads near the hat truss']]:[['impact','Impact'],['D83','Floor 83'],['D105','Floor 105'],['Dsplice','Splices']];
 const set=(n,v)=>panel.querySelectorAll('[data-cs'+n+']').forEach(b=>on(b,b.getAttribute('data-cs'+n)===String(v)));
 const location=()=>S.cores[w].find(c=>c[0]===chosen);
 const scope=()=>hit()?(w===1?[92,98]:[77,83]):key==='D83'?[82,83]:ratio()?[93,99]:[104,106];
 const stepAt=t=>Math.max(0,params().stages.findLastIndex(a=>a.m<=t+.0000001));
 const call=()=>player.request();
 const dataFor=(id,fl)=>INSIDE.core[impactCase].floors[fl]?.[id]||null;
 const projected=(x,y,z)=>view.project([x+centre()[0],y+centre()[1],z]);
 function seek(time){
  player.pause();player.jump(clock[w].at+(time<0?-1:60*time));call()
 }
 function change(next,reset=true){
  if(!choices().some(([v])=>v===next))next=chooseKey();
  let prev=key;key=next;
  if(splice()){
   if(prev!==key)stage=0;
   if(abs(s.t-(clock[2].at+2400))>.001||s.playing)seek(40)
  }
  if(!splice()&&reset&&(s.t>=clock[w].fail||s.t<clock[w].at-2))seek(hit()?0:w===1?80:20);
  if(!first&&next!==prev){proj=hit()?'orbit':proj;layer=false}
  first=false;memo=page=radar='';layout();if(reset)fit();call()
 }
 function layout(){
  let title=hit()?'Aircraft impact calculation':splice()?'Separate splice check · +40 min':ratio()?'Peak axial demand / capacity':'Axial load at floor '+params().zone;
  let chart=hit()?[-1,0].map(n=>[n,cap(n)]):params().stages.map((a,i)=>[i,splice()?['Start','Step 1','Step 2','Step 3','Step 4'][i]:tiny(a.m)]);
  panel.innerHTML=group('key',choices())+
   '<div class="sfLine"><b>'+title+'</b><span id="csWhen"></span></div>'+
   (hit()?group('case',(w===1?['A','B']:['C','D']).map(c=>[c,'Case '+c+('AC'.includes(c)?' · base':' · more severe')])):'')+
   '<div id="csSteps">'+group('step',chart)+'</div><div class="sfGroup" id="csPlay"></div>'+
   '<div id="csExplain"></div>'+
   '<div class="sfLine"><b>View</b><span id="csCompass"></span></div>'+group('view',[['plan','Plan'],['orbit','Oblique'],['front','Side']])+
   '<div id="csChecks"><label><input id="csIDs" type="checkbox" '+(nameIt?'checked':'')+'>Column labels</label><label><input id="csSingle" type="checkbox" '+(layer?'checked':'')+'>Selected row only</label></div>'+
   '<div id="csColumn"><div class="sfLine"><b>Select a column</b><select id="csPick" aria-label="Core column number">'+ids.map(id=>'<option value="'+id+'">'+id+'</option>').join('')+'</select></div>'+
   '<div id="csValue"></div><div id="csDetail"></div><div id="csTrace"></div><div class="sfGroup"><button id="csZoom">Closer</button><button id="csDeck">Cut nearby floor</button></div></div>'+
   '<div id="csRecords"></div><div id="csMethods"></div>';
  if(splice())$('csPlay').innerHTML='<button id="csLeft">← Previous</button><button id="csRight">Next step →</button>';
  else if(!hit())$('csPlay').innerHTML='<button id="csZero">Before impact</button><button id="csPlayBtn">Play 60×</button>';
  set('key',key);set('view',proj);set('case',impactCase);
  for(let b of panel.querySelectorAll('[data-cskey]'))b.onclick=()=>{if(b.dataset.cskey!==key)change(b.dataset.cskey)};
  for(let b of panel.querySelectorAll('[data-cscase]'))b.onclick=()=>{impactCase=b.dataset.cscase;set('case',impactCase);page=memo='';call()};
  for(let b of panel.querySelectorAll('[data-csstep]'))b.onclick=()=>go(+b.dataset.csstep);
  for(let b of panel.querySelectorAll('[data-csview]'))b.onclick=()=>{proj=b.dataset.csview;fit()};
  if(splice()){
   $('csLeft').onclick=()=>go(stage-1);$('csRight').onclick=()=>go(stage+1)
  }else if(!hit()){
   $('csZero').onclick=()=>seek(-1);
   $('csPlayBtn').onclick=()=>{
    if(s.playing){player.pause();return}
    if(s.t>=clock[w].fail-.06||s.t<clock[w].at-2||idx===params().stages.length-1)seek(-1);
    if(s.reverse)player.reverse();player.changeSpeed(60);player.play()
   }
  }
  $('csIDs').onchange=()=>{nameIt=$('csIDs').checked;radar='';call()};
  $('csSingle').onchange=()=>{layer=$('csSingle').checked;memo='';call()};
  $('csPick').onchange=()=>select(+$('csPick').value);
  $('csZoom').onclick=()=>fit(true);
  $('csDeck').onclick=()=>{
   let [,x,y]=location(),a=INSIDE.core[hit()?impactCase:key[0]].floors;
   let floors=U.bending.floorSet[w],matched=floors.filter(f=>a[f]?.[chosen]);
   let fl=matched.length?matched[Math.floor(matched.length*.5)]:floors.includes(st.f)?st.f:w===1?98:81;
   inspect(hit()?impactCase:key[0],fl,[x,y])
  };
  hd.innerHTML='<div id="csLegend"></div><button id="csActive"></button>';
  $('csActive').onclick=()=>$('csColumn').scrollIntoView({block:'nearest'});
  $('csLegend').innerHTML=legend(hit()?damage.map((c,j)=>[c,names[j]]):splice()?[[tint.positive,'Compression'],[tint.negative,'Tension'],[0xf5a9ff,'Next loss'],[tint.separated,'Removed']]:ratio()?[[tint.positive,'Below 1'],[tint.ratio,'1 or more'],[tint.absent,'Excluded']]:[[tint.positive,'Compression'],[tint.negative,'Tension'],[tint.absent,'Unnumbered']])
 }
 function go(i){
  if(hit())seek(i);
  else if(splice()){
   stage=clamp(i,0,4);let q=params().stages[stage];
   chosen=q.exceed[0]??q.failed.at(-1)??chosen;page='';seek(40)
  }else seek(params().stages[i].m)
 }
 function select(id){if(!ids.includes(id))return;chosen=id;page=memo=radar='';call()}
 function fit(near=false){
  const [X,Y]=centre(),[id,x,y]=location(),[lo,hi]=scope(),f=S.z[w];
  let z=hit()?(f[lo]+f[hi+1])*.5:ratio()?(f[93]+f[99])*.5:key==='D83'?f[83]:f[105];
  let plan=proj==='plan',front=proj==='front',a=w===1?180:90;
  let span=plan?45.5:hit()||ratio()?63:front?39:51;
  let [A,B]=view.dims;
  let relief=clamp((485-B)/211);
  if(B<485)span*=1.04+.51*relief;
  if(near)span=plan?14:hit()||ratio()?34:16;
  let aa=plan||front?a:w===1?150:118,ee=plan?89.98:front?3:hit()||ratio()?24:37;
  let shift=span*mx(1,1.02*B/A)*(.029+relief*.105);
  player.camera('custom',[X+(near?x:0)-shift*Math.sin(aa*rad)*Math.sin(ee*rad),Y+(near?y:0)-shift*Math.cos(aa*rad)*Math.sin(ee*rad),z-(front?0:1.05)+shift*Math.cos(ee*rad),aa,ee,span,plan?9:front?13:20]);
  set('view',proj);call()
 }
 function html(t,when){
  let c=hit()?impactCase:key[0],a=hit()?null:current(),pos=ids.indexOf(chosen),n=hit()?null:a.data[pos];
  let missing=a&&a.failed.includes(chosen),load=n!=null&&!missing;
  let over=a?.exceed.includes(chosen),unit=ratio()?'ratio':'kip';
  let impact=INSIDE.core[c],[,x,y]=location();
  let flags=Object.entries(impact.floors).filter(([fl,m])=>m[chosen]).sort((a,b)=>+a[0]-b[0]);
  let peak=flags.reduce((p,[fl,m])=>mx(p,m[chosen][0]),0);
  const note=()=>src(impact.p,'Table 9–'+impact.num,101015);
  let reads=new Map();
  for(let [fl,r] of flags){
   let [k,v,span]=r[chosen];reads.set(span+' #'+k,'F'+span.replaceAll('-','–')+' · '+names[k]+(v?' · '+num(v)+' in':''))
  }
  $('csPick').value=chosen;
  let line=hit()?(when<0?'Before impact':names[peak]):missing?'Removed':fmt(n);
  text('csActive',chosen+'  ·  '+line);
  set('step',hit()?(when<0?-1:0):idx);
  text('csWhen',hit()?'Case '+c:splice()?'Case D':'Case '+c);
  if(splice()){$('csLeft').disabled=idx<=0;$('csRight').disabled=idx>=4}
  let reasoning='';let rows='';
  if(hit()){
   reasoning='Initial column categories by storey. Red gaps mark spans classified as severed. The model provides no later changes to these categories. '+note();
  }else if(splice()){
   reasoning='<strong>All four iterations use +40 min.</strong> They show a separate check of the upper structure. These are calculation steps with no individual event times. '+src(357,'Fig. 4–126');
   rows='<b>'+a.failed.length+' splices removed</b><p>'+(a.exceed.length?'Over tension capacity for the next step':'The calculation found no further overload at this step.')+'</p>'+
    '<div class="csCols">'+a.exceed.map(id=>'<button class="over" data-cscol="'+id+'">'+id+' · '+num(a.data[ids.indexOf(id)])+' kip</button>').join('')+'</div>'+
    (a.failed.length?'<p>Already removed</p><div class="csCols">'+a.failed.map(id=>'<button class="gone" data-cscol="'+id+'">'+id+'</button>').join('')+'</div>':'')
  }else{
   let tag=ratio()?'Peak over floors 93–99. Values at or above 1 are model ratios. They do not establish that the column failed.':key==='D83'?'At floor 83, blank positions have no number in the source plot.':'Positive values show compression. Negative values show tension. The load is reported at 105, near the hat truss.';
   reasoning=tag+' '+src(a.p,a.ref)+(key==='D105'?' <button id="csCheck">Open +40 min splice check →</button>':'');
   let extras=ids.filter((id,i)=>a.data[i]!=null&&(ratio()?a.data[i]>=1:a.data[i]<0));
   rows='<b>'+(ratio()?'Ratios at or above 1':'Columns in tension')+' · '+extras.length+'</b><div class="csCols">'+extras.map(id=>'<button data-cscol="'+id+'">'+id+' · '+num(a.data[ids.indexOf(id)])+'</button>').join('')+'</div>'
  }
  $('csExplain').innerHTML=reasoning;
  if($('csCheck'))$('csCheck').onclick=()=>change('Dsplice');
  let mat=hit()?'':missing?'Model splice removed in step '+(params().stages.findIndex(q=>q.failed.includes(chosen))):!load?'Unnumbered in this plot':ratio()?'Peak demand / capacity':n<0?'Tension':n>0?'Compression':'No net load';
  $('csValue').innerHTML='<strong>'+line+'</strong><span>'+mat+'</span>';
  let loc=abs(x).toFixed(1)+' m '+(x<0?'W':'E')+' · '+abs(y).toFixed(1)+' m '+(y<0?'S':'N');
  let summary=hit()?'':(key==='B105'||splice()||key==='D105')?'<p>Tension capacity '+num(caps[pos])+' kip'+(over?' · exceeds capacity':missing?' · splice removed':'')+' · '+(w===1?src(303,'Table 4–25'):src(357,'Fig. 4–126a'))+'</p>':'';
  $('csDetail').innerHTML='<p>'+loc+'</p>'+summary+(when>=0?'<p>Case '+c+' impact · '+note()+'<br>'+([...reads.values()].join('<br>')||'No impact category assigned here.')+'</p>':'');
  $('csDetail').innerHTML+='<p><a href="core.html?w='+w+'&mode=breakup&column='+chosen+'" target="_blank" rel="noopener">View this column during collapse ↗</a></p>';
  if(!hit()){
   $('csTrace').innerHTML='<div>'+params().stages.map((v,i)=>{
    let n=v.failed.includes(chosen)?null:v.data[pos];
    let txt=v.failed.includes(chosen)?'Removed':n==null?'—':ratio()?n.toFixed(2):num(n);
    return '<button data-cstrace="'+i+'" class="'+(i===idx?'active':'')+'"><span>'+(splice()?i?'Step '+i:'Start':tiny(v.m))+'</span><b>'+txt+'</b></button>'
   }).join('')+'</div>';
   for(let btn of panel.querySelectorAll('[data-cstrace]'))btn.onclick=()=>{
    let k=+btn.dataset.cstrace;
    if(splice()){stage=k;page='';seek(40)}else go(k)
   }
  }
  $('csRecords').innerHTML=rows;
  for(let btn of panel.querySelectorAll('[data-cscol]'))btn.onclick=()=>select(+btn.dataset.cscol);
  set('col',chosen);
  let detail=hit()?'The plan uses approximate column footprints. The side and oblique views show the storeys. Unmarked positions have no assigned damage category in these tables. Gaps and colours are schematic.':splice()?'This separate check of the top model was run with fixed displacements at its base. The global analysis did not use this sequence of removals. The report identifies the check at 106 in the text and labels the figure at 105. The model here uses the figure level. '+src(312,'Analysis')+' · '+src(313,'Iteration method'):ratio()?'Hollow marks denote positions treated as severed or heavily damaged. The maximum can occur anywhere in this height range. The last chart includes a 5 kip inward force assumption.':'Kip means 1,000 pounds of force. The displayed section shows the value on the marked level. It is held between published stages. '+(w===1?'NIST checked tension capacities at the next level. '+src(248,'Check'):key==='D105'?'The global force diagrams are separate from the four splice iterations. The +43 min plot totals 17,899 kip. '+src(367,'Table 4–36')+' gives 17,915. Both are preserved.':'No number has been filled from a neighbouring level or time.');
  if(!hit()&&!ratio())detail='<p>'+src(a.table,'Reported core total')+' · '+num(a.total)+' kip</p>'+detail;
  $('csMethods').innerHTML='<p>'+detail+'</p><p>Relative size and colour show the model values. Column sections and joints are schematic. These diagrams cannot establish individual failures in the buildings.</p><div class="sfCitations">'+(hit()?'<a href="data/core-impact-cases.csv" target="_blank">Impact table</a>':'<a href="data/core-column-results.csv" target="_blank">Column readings</a><a href="data/core-total-checks.csv" target="_blank">Total checks</a>')+'</div>'
 }

 function build(when){
  let obj=new Batch(),fl=S.z[w],p=S.cores[w],a=hit()?null:current();
  let [lo,hi]=scope(),base=fl[lo],top=fl[hi+(hit()?1:0)],level=hit()||ratio()?top:key==='D83'?fl[83]:fl[105];
  let max=ratio()?1.5:key==='D83'?4500:key==='B105'?1800:1300;
  entries=[];
  let row=chosen/100|0;
  let levels=hit()||ratio()?Array.from({length:hi-lo+(hit()?2:1)},(_,i)=>lo+i):key==='D83'?[82,83]:[104,105,106];
  for(let f of levels){
   let z=fl[f],clr=f===+params()?.zone?0x5c8a99:0x385866;
   for(let k=5;k<=10;k++)if(!layer||row===k){
    let pts=p.filter(([id])=>(id/100|0)===k);
    for(let i=1;i<pts.length;i++){
     let [,x,y]=pts[i-1],[,a,b]=pts[i];obj.rod([x,y,z],[a,b,z],.109,clr)
    }
   }
   if(!layer)for(let i of [1,2,7,8]){
    let pts=[5,6,7,8,9,10].map(r=>p.find(([id])=>id===r*100+(r===8&&i>4?i-1:i)));
    for(let j=1;j<pts.length;j++){
     let [,x,y]=pts[j-1],[,a,b]=pts[j];
     obj.rod([x,y,z],[a,b,z],.115,clr)
    }
   }
  }
  for(let [i,[id,x,y,u,v]] of p.entries()){
   let picked=id===chosen;
   if(layer&&(id/100|0)!==row)continue;
   let load=a?.data[i],lost=a?.failed.includes(id),hot=a?.exceed.includes(id),excluded=load==null;
   let stamp=0;
   let dx=clamp((u??620)*.001,.36,.96),dy=clamp((v??460)*.001,.36,.96),s=hit()||ratio()?1:.9;
   function post(z0,z1,t,mag=1){
    if(z1<z0+.001)return;
    let h=z1-z0,r=(z0+z1)*.5,X=dx*s*mag,Y=dy*s*mag;
    if(w===1){
     obj.box(x,y-Y*.44,r,X,.12*Y,h,t);
     obj.box(x,y+Y*.44,r,X,.12*Y,h,t);
     obj.box(x,y,r,X*.105,Y*.86,h,t)
    }else{
     obj.box(x-X*.44,y,r,X*.12,Y,h,t);
     obj.box(x+X*.44,y,r,X*.12,Y,h,t);
     obj.box(x,y,r,X*.86,Y*.105,h,t)
    }
   }
   let clr=colorAt(load,ratio(),max,lost,hot);
   let loc=[x,y,level+.1];
   if(hit()){
    for(let j=lo;j<=hi;j++){
     let r=when<0?0:(dataFor(id,j)?.[0]||0),z=fl[j],h=fl[j+1]-z;
     stamp=mx(stamp,r);
     let clr=damage[r];
     if(r===4){
      post(z,z+h*.18,clr);post(z+h*.82,z+h,clr);
      obj.box(x,y,z+.145*h,dx+.068,dy+.068,.138,clr);
      obj.box(x,y,z+.855*h,dx+.068,dy+.068,.138,clr)
     }else post(z,z+h,clr);
     if(picked)obj.box(x,y,z+.012,dx+.28,dy+.28,.09,tint.select);
     entries.push({id,x,y,z:z+h*.5,h:r,c:clr,dummy:true})
    }
    clr=damage[stamp];
    obj.box(x,y,top+.01,dx+.04,dy+.04,.132,clr)
   }else if(lost){
    post(base,level-.5,0x6d8d96);post(level+.5,top,0x6d8d96);
    for(let z of [level-.57,level+.57])obj.box(x,y,z,dx+.2,dy+.2,.18,clr)
   }else if(excluded){
    for(let z of [base,top])obj.box(x,y,z,.6,.6,.082,tint.absent)
   }else{
    post(base,top,clr);
    obj.box(x,y,level,dx+.19,dy+.19,.23,hot?0xee85fc:clr);
    if(!ratio()){
     let bar=mn(1.05,.34+.6*Math.sqrt(abs(load)/max));
     obj.tube([x,y,level-.045],[x,y,level+.045],bar,bar,clr,undefined,14)
    }
   }
   let rid=hit()?stamp:lost||excluded?0:load;
   if(picked){
    for(let z of [top+.1,base-.08])obj.box(x,y,z,dx+.24,dy+.24,.1,tint.select)
   }
   entries.push({id,x,y,z:loc[2],c:clr,load:rid,excluded:!hit()&&excluded,hot,lost,stamp,mag:hit()?stamp/4:lost||excluded?0:abs(load)/max})
  }
  if(mesh){scene.remove(mesh);mesh.geometry.dispose()}
  mesh=obj.mesh(mat);mesh.position.set(...centre(),0);scene.add(mesh);radar=''
 }
 function refresh(t){
  if(!active)return;
  let when=(t-clock[w].at)/60;
  if(splice()&&(s.playing||abs(when-40)>.0001)){
   key='D105';page=memo='';layout()
  }
  idx=hit()?+(when>=0):splice()?stage:stepAt(when);
  let row=[key,w,hit()?impactCase:'',idx,chosen].join('/'),sig=row+'/'+layer;
  if(memo!==sig){memo=sig;build(when)}
  if(page!==row){page=row;html(t,when)}
  text('sfName',clock[w].name+' · Core '+(hit()?'impact':splice()?'splices':ratio()?'93–99':'at '+params().zone));
  let head=hm(t)+' EDT  /  '+(splice()?'SIMULATION':('CASE '+(hit()?impactCase:key[0])));
  text('sfTime',head);
  let whenLabel=hit()?(when<0?'Before impact':'Initial damage'):(when<0?'Before impact':(abs(when-current().m)<.0001?'':'Holding ')+cap(current().m));
  text('sfState',splice()?'Model +40 min · Iteration '+idx+' of 4':(ratio()?'Peak ratio':hit()?'Model':'Load')+' · '+whenLabel);
  if($('csPlayBtn'))text('csPlayBtn',s.playing?'Pause':'Play 60×');
  text('csCompass',proj==='plan'?'North '+(w===1?'↑':'→'):'Drag to rotate')
 }
 function labels(){
  if(!active)return;
  let [W,L]=view.dims,key=[W,L,memo,+nameIt,...view.view].join(':');
  if(radar===key||W<6||L<6)return;radar=key;
  let g=player.resizeCanvas($('sfMeasure'),W,L);
  g.clearRect(0,0,W,L);
  let list=$('sfTags');list.replaceChildren();aim=[];
  let top=mn(112,L*.409),bottom=L-(W<565?45:64);
  const near=a=>a[0]>0&&a[0]<W&&a[1]>0&&a[1]<L&&abs(a[2])<1;
  let pt=entries.map(e=>({...e,pos:projected(e.x,e.y,e.z)})).filter(r=>near(r.pos));
  let lift=(a,b)=>a.dummy===b.dummy?(a.id===chosen||a.hot?1:0)-(b.id===chosen||b.hot?1:0)||b.pos[2]-a.pos[2]:a.dummy?-1:1;
  pt.sort(lift);
  const ring=(x,y,r,c,l)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=l;g.stroke()};
  const outline=(s,x,y,c,pt)=>{
   g.font='600 '+pt+'px system-ui';g.lineWidth=3.5;g.lineJoin='round';g.textBaseline='middle';g.textAlign='center';
   g.strokeStyle='#0c202b';g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)
  };
  let reserved=[],step=L/view.view[5]*mn(1,W/L);
  for(let p of pt){
   let [x,y]=p.pos;
   if(p.dummy){
    if(abs(view.view[4])<74)aim.push([x,y,p.id,14]);
    if(p.h===4&&abs(view.view[4])<74&&step>8){
     let r=clamp(step*.37,2.2,5.6);
     g.beginPath();g.moveTo(x-r,y-r);g.lineTo(x+r,y+r);g.moveTo(x+r,y-r);g.lineTo(x-r,y+r);g.strokeStyle='#ff7883';g.lineWidth=1.9;g.stroke()
    }
    continue
   }
   let focus=p.id===chosen,expanded=focus||p.hot||p.lost;
   let r=clamp(step*(.294+.41*Math.sqrt(clamp(p.mag))),2.5,13);
   let radius=r+(focus?4:0);
   aim.push([x,y,p.id,mx(10,radius+4)]);
   g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=p.excluded?'#14262f':css(p.c);g.fill();
   ring(x,y,r,p.excluded?'#86a1ad':'#0a1723',1.2);
   if(focus||p.hot)ring(x,y,r+2.6,p.hot?'#fba1ff':'#ffffd4',focus?2.4:1.7);
   if(p.lost){
    g.beginPath();g.moveTo(x-.5*r,y-.5*r);g.lineTo(x+.5*r,y+.5*r);g.moveTo(x+.5*r,y-.5*r);g.lineTo(x-.5*r,y+.5*r);
    g.lineWidth=2.25;g.strokeStyle='white';g.stroke()
   }
   if((!nameIt&&!focus)||x<14||x>W-14||y<top||y>bottom)continue;
   if(step<7.8&&!focus&&!p.hot&&![501,508,1001,1008].includes(p.id))continue;
   let size=expanded?(step<8?10.5:12.6):step>=13?11.6:10.5;
   let dx=0,dy=-r-10.5;
   if(y+dy<top+3)dy=-dy;
   if(y+dy>bottom)dy=-abs(dy);
   let ok=(a,b)=>!reserved.some(([u,v])=>abs(a-u)<33&&abs(b-v)<14);
   if(!ok(x,y+dy)){
    if(ok(x,y-dy))dy=-dy;
    else if(!expanded)continue;
    else{dx=x>W/2?-(r+19):r+19;dy=0}
   }
   reserved.push([x+dx,y+dy]);
   outline(''+p.id,x+dx,y+dy,p.hot?'#ffb4ff':focus?'#fff9c9':p.lost?'#ff9391':'#dce8e9',size)
  }
  let v=view.view,az=v[3]*rad,el=v[4]*rad;
  if(abs(v[3]-(w===1?180:90))>.025||abs(v[4]-89.98)>.03)text('csCompass','Drag to rotate');
  let x=W-42,y=L-104;
  if(W>525&&L>380){
   let a=-mn(1,mx(-1,Math.sin(az))),b=Math.cos(az)*Math.sin(el);
   let l=Math.hypot(a,b);if(l<.05)return;
   a=-a/l;b=b/l;
   g.strokeStyle='#a2c7c9';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+20*a,y+20*b);g.stroke();
   outline('N',x+30*a,y+30*b,'#cae5e4',12)
  }
 }
 function down(e){press=[e.clientX,e.clientY]}
 function up(e){
  if(!active||!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>4)return;
  let r=canvas.getBoundingClientRect(),p=e.clientX-r.left,q=e.clientY-r.top,dist=1.01,id=0;
  for(let [x,y,n,sz]of aim){
   let d=Math.hypot(x-p,y-q)/sz;
   if(d<dist){id=n;dist=d}
  }
  if(id){select(id);$('csColumn').scrollIntoView({block:'nearest'})}
 }
 function activate(v){
  if(v===active&&(!v||w===st.w))return;
  active=v;panel.hidden=hd.hidden=!v;
  $('sfBody').classList.toggle('coreBody',v);root.classList.toggle('coreView',v);
  $('sfTags').replaceChildren();
  $('sfMeasure').getContext('2d').clearRect(0,0,$('sfMeasure').width,$('sfMeasure').height);
  if(v){
   let sw=w!==st.w;w=st.w;
   impactCase=first&&(w===1?['A','B']:['C','D']).includes(get('impactCase'))?get('impactCase'):st.c;
   if(sw){chosen=w===1?503:1001;key=key==='impact'?'impact':chooseKey()}
   change(key,false);
   $('sfBody').scrollTop=0;
   if(!get('pov')||sw)fit()
  }
 }
 function close(){
  canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);
  mesh?.geometry.dispose();mat.dispose();panel.remove();hd.remove()
 }
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);
 return {activate,refresh,labels,close,fit:()=>fit(),hashes(){return {core:key,cp:proj,col:chosen,numbers:+nameIt,band:+layer,iter:stage,impactCase}},
  render(ctx){ctx.renderer.setRenderTarget(null);ctx.renderer.render(scene,ctx.camera);return {study:'core',key,idx}}}
}
U.coreView=coreView
})(SiteStudy);
