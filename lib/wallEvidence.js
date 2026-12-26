/* NCSTAR 1-6, chapter 6. Photo interpretations are plotted independently
   of the floor studies. Nominal floor level is used to locate an edge in
   plan. No vertical drop is derived from a length or a horizontal reading. */
((U)=>{
'use strict';
const {S,H,clock,T,clamp,hm,Batch,mx,mn,abs}=U,F=U.bending;
const {bows,edges}=WALLREADINGS;
const $=id=>document.getElementById(id);
const text=(id,value)=>{let e=$(id);if(e&&e.textContent!==value)e.textContent=value};
const press=(e,on)=>{e.classList.toggle('active',on);e.setAttribute('aria-pressed',String(on))};
const src=(p,title)=>'<a href="https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101279#page='+p+'" target="_blank" rel="noopener">'+title+' ↗</a>';
const faces={E:'East',S:'South',N:'North'},orient={E:90,N:0,S:180};
const inMM=v=>Math.round(v*25.4)+' mm';
const gridPos=c=>Number.isInteger(c)?'Grid '+c:'Bay '+Math.floor(c)+'–'+Math.ceil(c);
const group=(k,choices)=>'<div class="sfGroup">'+choices.map(([v,l])=>'<button data-we'+k+'="'+v+'">'+l+'</button>').join('')+'</div>';
const time=t=>t===33240?'09:14':hm(t);
const times={S:[[34800,'Visibility'],[37379,'Bowing']],N:[[33001,'F81'],[33240,'F81–82'],[35917,'F80–83']],E:[[32622,'F83'],[33689,'Bowing'],[34702,'F83'],[35584,'Bowing'],[35704,'F83']]};
const clampFace=(w,x)=>w===1?'S':x==='N'?'N':'E';
const eventAt=(a,t)=>a.filter(r=>r<=t+.00001).at(-1);
const choose=(w,face,t)=>{
 let bow=bows.filter(b=>b.w===w&&b.d===face&&b.time<=t+.00001).at(-1);
 let snapshots=edges.filter(a=>a[1]===face&&w===2);
 let edgeTime=eventAt(snapshots.map(e=>e[0]),t);
 return {bow,spans:snapshots.filter(a=>a[0]===edgeTime),edgeTime}
};
const pos=(w,d,fl,c,offset=0,h=0)=>{
 let [x,y]=S.centre[w],p=F.xy(w===1?'B':'D',c,H-.44-offset);
 return [x+p[0],y+p[1],S.z[w][fl]+h]
};
const rgb=(inches,w)=>{
 let z=clamp(inches/(w===1?55:20)),p=z<.52?[109,222,213]:[255,196,73],q=z<.52?[255,196,73]:[255,70,83];
 let k=z<.52?z/.52:(z-.52)/.48;
 return p.map((x,i)=>Math.round(x+(q[i]-x)*k))
};
const col=(i,w)=>'rgb('+rgb(i,w).join(',')+')';
const coord=(d,x)=>(d==='N'?230:330)+x;
const vertex=`
 attribute vec3 albedo;
 varying vec3 tint;
 void main(){
  vec3 n=normalMatrix*normal;
  float light=.696+.218*abs(n.z)+.146*dot(n,normalize(vec3(.56,.77,.29)));
  tint=albedo*light;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragment=`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`;
function frame(w,d,lo,hi,shot,mag,show){
 const q=new Batch();
 let P=(f,c,off=0,z=0)=>pos(w,d,f,c,off,z);
 let lens=[coord(d,-29),coord(d,29)];
 // Ghost reference on the undeformed grid. Only adjacent readings are joined.
 for(let c=lens[0];c<=lens[1];c++){
  let dark=c%5===0?0x466069:0x374d57;
  q.rod(P(lo,c),P(hi+1,c),.105,dark)
 }
 for(let f=lo;f<=hi+1;f++){
  q.rod(P(f,lens[0]),P(f,lens[1]),.138,0x415c67,nullTag,.134)
 }
 let {bow,spans}=shot;
 if(bow){
  let lookup=new Map(),pt=(f,c,v)=>P(f,c,v*.0254*mag,(S.z[w][f+1]-S.z[w][f])*.5);
  for(let [f,c,v] of bow.pts)lookup.set(f+'|'+c,v);
  for(let [f,c,v] of bow.pts){
   let p=pt(f,c,v),prev=lookup.get((f-1)+'|'+c),next=lookup.get((f+1)+'|'+c);
   let color=rgb(v,w).map(b=>b*.00384);
   let p0=P(f,c,v*.0254*mag,.87),p1=P(f+1,c,v*.0254*mag,-.87);
   function join(g,adj,u){
    if(adj==null)return u;
    let a=pt(g,c,adj);return p.map((x,i)=>(x+a[i])*.5)
   }
   q.rod(join(f-1,prev,p0),p,.207,color);
   q.rod(p,join(f+1,next,p1),.207,color);
   if(show&&v>0)q.rod(pt(f,c,0),p,.066,0x8babb4);
   q.box(...p,.27,.27,.274,color)
  }
 }
 if(show)for(let [t,face,fl,l,a,b,r] of spans){
  // The thick segment shows only the visible run. White posts are estimated
  // limits at the nearest intact connections, not additional measurements.
  q.rod(P(fl,a,-.41),P(fl,b,-.41),.294,0xffbe6b);
  for(let c of [l,r])q.rod(P(fl,c,-.41,-.6),P(fl,c,-.41,.6),.181,0xfff7d9);
  for(let [c,end] of [[a,l],[r,b]]){
   for(let j=c;j<end;j+=.58)q.rod(P(fl,j,-.41),P(fl,mn(end,j+.28),-.41),.098,0xf8eabd)
  }
 }
 return q.geom()
}
const nullTag=[0,0,0,0];
function create(player,display,get){
 const {app,state:s}=player,view=app.view;
 let w=display.w,d=clampFace(w,get('face')),mag=[1,5,10].includes(+get('wallMag'))?+get('wallMag'):1;
 let angle=['face','oblique','end'].includes(get('angle'))?get('angle'):'face';
 let show=get('extents')!=='0',lo=77,hi=84,shot=null,epoch='',cache='',choice=null,visible=[],hit0=null;
 let mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment});
 let scene=new T.Scene(),mesh;
 scene.background=new T.Color(0x10212b);
 const body=document.createElement('section');body.id='wePanel';body.hidden=true;
 $('sfTowers').after(body);
 let controls=document.createElement('div');controls.id='weHud';controls.hidden=true;
 $('sfOverlay').appendChild(controls);
 controls.innerHTML=`<div id="weLens">`+group('angle',[['face','Face'],['oblique','Oblique'],['end','Along wall']])+`</div>
  <div id="weRead"><strong id="weTitle"></strong><span id="weHint"></span></div>`;
 const btns=(attr,fn)=>{for(let b of document.querySelectorAll('[data-we'+attr+']'))b.onclick=()=>fn(b.getAttribute('data-we'+attr))};
 const mark=(attr,v)=>{for(let b of document.querySelectorAll('[data-we'+attr+']'))press(b,b.getAttribute('data-we'+attr)===String(v))};
 function fit(){
  const [v,h]=view.dims;
  let f=lo+(hi-lo+1)/2,p=pos(w,d,Math.floor(f),coord(d,0),0);
  if(f%1)p[2]+=(S.z[w][Math.ceil(f)]-S.z[w][Math.floor(f)])*.5;
  let a=orient[d]+({face:0,oblique:39,end:80})[angle],e={face:2.2,oblique:12.1,end:3.6}[angle];
  let base=hi-lo+1;
  let span=mx((base*3.75+1.5)*(h<425?1.92:1.37),65*h/v)*(angle==='face'?1.035:angle==='end'?.96:1.18)/mx(1,1.02*h/v);
  player.camera('custom',[...p,a,e,span,angle==='face'?15:angle==='end'?16:18]);mark('angle',angle)
 }
 function seek(t){
  player.pause();player.jump(t);player.request()
 }
 function selectFace(v,advance=true){
  d=clampFace(w,v);epoch=cache='';choice=null;panel();
  if(advance)seek(times[d].at(-1)[0]);
  fit()
 }
 btns('angle',v=>{angle=v;fit()});
 function panel(){
  lo=w===1?92:77;hi=w===1?101:84;
  body.innerHTML=(w===2?group('face',[['E','East wall'],['N','North wall']]):'')+
   `<div class="sfLine"><b>Photographic evidence</b><span id="weNow"></span></div>
   <div id="weTimes">`+times[d].map(([t,k])=>'<button data-wet="'+t+'"><b>'+time(t)+'</b><span>'+k+'</span></button>').join('')+`</div>
   <input type="range" min="`+clock[w].at+'" max="'+(clock[w].fail-.01)+`" step=".01" id="weTime" aria-label="Photograph timeline">
   <div class="sfGroup"><button id="weStart">First record</button><button id="wePlay">Play 60×</button><button id="weLast">Last record</button></div>
   <div id="weModes"><div class="sfLine"><b>Inward scale</b>`+group('mag',[[1,'1×'],[5,'5×'],[10,'10×']])+`</div></div>
   <div id="weScale"><span>0</span><i></i><span>`+(w===1?'55 in':'20 in')+`</span></div>
   <label class="weCheck"><input id="weShow" type="checkbox">`+(d==='N'?'Visible span and limits':'Reference lines'+(w===2?' and span limits':''))+`</label>
   <div id="weFocus"></div><section id="weSnapshots"></section>
   <section class="sfEvidence"><b>How to read the wall</b>
   <p>Grey lines are the original grid. Coloured strokes locate readings at the plotted storeys. Segments connect neighbouring heights only. Select a dot for its value. Blank locations have no reading.</p>`+
   (w===2?`<p>Gold bars show objects interpreted as possible slab edges through windows. White end marks show the estimated nearest intact connections. Bars are drawn at the named floor for location only. Their height is not a measured drop. `+src(252,'Table 6–3')+' · '+src(250,'Interpretation')+`</p><p>Bowing values are placed in the bays where they were printed. Four ambiguous one-digit orange entries in the second diagram are excluded. `+src(251,'Time index')+`</p>`:
   `<p>The photograph has a sparse five-column grid. The maximum plots near grid line 316. Table 6–1 names column 315. Position and inward distance are approximate. `+src(238,'Table 6–1')+' · '+src(243,'Photo grid')+`</p>`)+
   `<p>Measurements remain on screen until the next photograph of that type. The clock may be later than the source. A reading of sideways motion cannot establish a vertical deflection or the failure of a specific seat.</p>
   <div class="sfCitations"><a href="data/wall-bowing.csv" target="_blank">Bowing data</a><a href="data/window-edge-spans.csv" target="_blank">Visible spans</a></div>
   </section>`;
  mark('face',d);mark('mag',mag);
  $('weModes').hidden=$('weScale').hidden=d==='N';
  $('weShow').checked=show;$('weShow').onchange=e=>{show=e.target.checked;epoch='';player.request()};
  btns('face',v=>selectFace(v));btns('t',v=>seek(+v));btns('mag',v=>{mag=+v;mark('mag',mag);player.request()});
  $('weTime').oninput=e=>seek(+e.target.value);
  $('weStart').onclick=()=>seek(times[d][0][0]);$('weLast').onclick=()=>seek(times[d].at(-1)[0]);
  $('wePlay').onclick=()=>{
   if(s.playing)player.pause();
   else{
    if(s.t<clock[w].at||s.t>=times[d].at(-1)[0])seek(times[d][0][0]-2);
    if(s.reverse)player.reverse();player.changeSpeed(60);player.play()
   }
  }
 }
 function highlight(rec){
  choice=rec;cache='';
  if(!rec){$('weFocus').hidden=true;return}
  $('weFocus').hidden=false;
  let isSpan=rec.length>3,txt='';
  if(isSpan){
   let [t,d,f,l,a,b,r]=rec;
   txt='<strong>Possible edge · Floor '+f+'</strong><br>Visible from '+b+' to '+a+' · '+time(t)+'<br>Estimated intact limits '+r+' and '+l+'.'
  }else{
   let [f,c,v]=rec;
   txt='<strong>Floor '+f+' · '+gridPos(c)+'</strong><br>'+v+' in inward · '+inMM(v)+' · '+time(shot.bow.time)+'<br>Reported uncertainty '+(w===1?'at least ':'')+'±'+shot.bow.err+' in.'
  }
  $('weFocus').innerHTML=txt+'<button id="weTrace">Inspect nearby floor model →</button>';
  $('weTrace').onclick=()=>{
   let fl=isSpan?rec[2]:rec[0],c=isSpan?(rec[4]+rec[5])/2:rec[1],f=clamp(fl,w===1?93:79,w===1?99:83);
   let label=display.c;
   let v=F.xy(label,c,H-3);
   player.workspace('failures',{t:s.t,case:label,floor:f,section:'section',axis:d==='E'?'0':'1',at:v.join(',')})
  };
  for(let b of body.querySelectorAll('[data-wespan]'))press(b,shot.spans[+b.dataset.wespan]===rec);
  player.request()
 }
 function detail(){
  let {bow,spans,edgeTime}=shot,html='',r=bow?.pts.slice().sort((a,b)=>b[2]-a[2]||abs(a[0]-80)-abs(b[0]-80))[0];
  if(bow){
   html+='<div class="sfLine"><b>Inward bowing</b><span>'+time(bow.time)+'</span></div><p>'+bow.pts.length+' readings · '+src(bow.page,'Fig. '+bow.fig)+'</p>'+
    '<button id="weMax">Peak near floor '+r[0]+' · '+r[2]+' in</button>'
  }else if(d==='S'&&s.t>=34800){
   html+='<p>At 09:40 no inward bowing could be seen on south columns 301–323. The first plotted readings here are at 10:22:59. '+src(238,'Time index')+'</p>'
  }
  if(spans.length){
   html+='<div class="sfLine"><b>Possible floor edges</b><span>'+time(edgeTime)+'</span></div>'+spans.map((r,j)=>'<button data-wespan="'+j+'"><i></i><b>F'+r[2]+'</b><span>'+r[5]+'–'+r[4]+'</span><span>Limits '+r[6]+'–'+r[3]+'</span></button>').join('');
   html+='<p>Plotted at nominal levels. '+src(252,'Visible ranges')+'</p>';
   if(edgeTime===33001)html+='<p>Table 6–3 lists floor 81. The timeline separately describes an object in floor 79 windows as a possible edge of 80.</p>';
   if(d==='E'&&edgeTime===32622)html+='<p>The extent here uses the visible segment in Table 6–3. The broader timeline also describes a possible run across 310–342.</p>'
  }
  if(!html)html='<p>The first record for this wall is at '+time(times[d][0][0])+'. The reference frame remains uncoloured until then.</p>';
  $('weSnapshots').innerHTML=html;
  if(bow)$('weMax').onclick=()=>highlight(r);
  btns('span',k=>highlight(spans[+k]));
  highlight(r||spans[0]||null)
 }
 function refresh(t){
  if(w!==display.w){w=display.w;selectFace(w===2?'E':'S',true);t=s.t}
  let now=mn(t,clock[w].fail-.01);shot=choose(w,d,now);
  let {bow,spans,edgeTime}=shot,peak=bow?Math.max(...bow.pts.map(p=>p[2])):0;
  let key=[w,d,bow?.time,edgeTime,mag,+show,+(now>=34800)].join('/');
  if(key!==epoch){
   epoch=key;cache='';
   if(mesh){scene.remove(mesh);mesh.geometry.dispose()}
   mesh=new T.Mesh(frame(w,d,lo,hi,shot,mag,show),mat);
   scene.add(mesh);detail()
  }
  text('sfTime',hm(t)+' EDT   /   PHOTO RECORD');
  text('sfName',clock[w].name+' Tower · '+faces[d].toLowerCase()+' wall');
  let reads=[bow?'Bowing '+time(bow.time):'',show&&edgeTime?'Edge '+time(edgeTime):''].filter(Boolean);
  text('sfState',(t>=clock[w].fail?'Last record · ':'')+(reads.join('  ·  ')||'Original grid')+(bow&&mag>1?'  ·  '+mag+'× inward':''));
  text('weNow',hm(t));text('wePlay',s.playing?'Pause':'Play 60×');
  $('weTime').value=now;
  let active=eventAt(times[d].map(x=>x[0]),now);
  mark('t',active);
  let main=bow?'Max. '+peak+' in inward  ·  '+inMM(peak):spans.length&&show?'Gold · Visible span':'Unmeasured area';
  let help=bow?((mag===1?'Actual scale':mag+'× inward')+(show&&spans.length?' · Gold bar at reference level':' · Select a reading')):spans.length&&show?'White · Estimated limits':'Original wall grid';
  text('weTitle',main);text('weHint',help)
 }
 const canvas=$('space');
 function start(e){hit0=[e.clientX,e.clientY]}
 function click(e){
  if(!hit0||display.mode!=='wall'||Math.hypot(e.clientX-hit0[0],e.clientY-hit0[1])>4)return;
  let r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  let closest=null,dist=13;
  for(let [a,b,rec] of visible){let v=Math.hypot(x-a,y-b);if(v<dist){dist=v;closest=rec}}
  if(closest)highlight(closest)
 }
 canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointerup',click);
 function labels(){
  let [W,h]=view.dims;
  let key=[epoch,...view.view,W,h,choice].join('/');
  if(key===cache)return;cache=key;
  const g=player.resizeCanvas($('sfMeasure'),W,h);g.clearRect(0,0,W,h);visible=[];
  let list=$('sfTags');list.replaceChildren();
  let small=W<530,low=small?114:109,high=h-(small?67:77);
  const proj=(f,c,amt,z)=>view.project(pos(w,d,f,c,amt,z));
  const ok=([x,y,z])=>z<1&&z> -1&&x>=5&&x<=W-5&&y>=low-10&&y<=high+17;
  const print=(x,y,str,color='#dbe9eb',size=12)=>{
   g.font='600 '+size+'px ui-monospace, Consolas, monospace';g.strokeStyle='#132431';g.lineWidth=3.4;g.lineJoin='round';g.strokeText(str,x,y);g.fillStyle=color;g.fillText(str,x,y)
  };
  let pin=null,label='',pos0;
  let [x0,y0]=proj(hi+1,coord(d,29),0,0),[xx,yy]=proj(hi+1,coord(d,-29),0,0);
  const step=abs(xx-x0)/58;
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<=58;i++){
   let c=coord(d,29-i),p=proj(hi+1,c,0,.94);
   if(!ok(p))continue;
   if(i===0||i===58||c%(step>11?5:10)===0&&i>2&&i<56&&step>3.8)print(p[0],p[1],''+c,'#a2bec5',small?10:11.5)
  }
  for(let f=lo;f<=hi;f++){
   let p=proj(f,coord(d,31.4),0,(S.z[w][f+1]-S.z[w][f])*.5);
   if(!ok(p))continue;
   print(p[0],p[1],''+f,'#c3dce3',small?10:12)
  }
  let {bow,spans}=shot;
  if(bow)for(let v of bow.pts){
   let [f,c,n]=v,p=proj(f,c,n*.0254*mag,(S.z[w][f+1]-S.z[w][f])*.5);
   if(!ok(p))continue;
   let [x,y]=p,picked=choice===v;
   visible.push([x,y,v]);
   let r=picked?6.1:clamp(step*.32,1.85,4.35);
   g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=col(n,w);g.fill();
   g.strokeStyle=picked?'#fff':'#11242b';g.lineWidth=picked?2:1;g.stroke();
   if(step>21||w===1&&step>7.5){
    if(!picked&&n>0)print(x+(w===1?15:0),y+(w===1?0:12),String(n),'white',11.5)
   }
   if(picked){pin=p;label='F'+f+' · '+n+' in'}
  }
  if(show)for(let v of spans){
   let [,_,f,l,a,b,r]=v;
   for(let j=b;j<=a;j+=.44){
    let p=proj(f,j,-.41,0);
    if(ok(p))visible.push([p[0],p[1],v])
   }
   let p=proj(f,(a+b)*.5,-.41,.06);
   if(!ok(p))continue;
   if(choice===v){pin=p;label='F'+f+' · '+b+'–'+a}
   else if(step>5)print(p[0],p[1]-12,'F'+f+' · '+b+'–'+a,'#ffddab',11.5)
  }
  if(pin&&high-low>33){
   let b=document.createElement('button');b.className='drop';b.textContent=label;b.title='See the value and source in the panel';list.appendChild(b);
   b.style.left=clamp(pin[0]+12,9,W-b.offsetWidth-11)+'px';b.style.top=clamp(pin[1]-38,low,high-b.offsetHeight)+'px';
   b.onclick=()=>$('weFocus').scrollIntoView({block:'nearest'});
   g.beginPath();g.moveTo(pin[0],pin[1]);g.lineTo(parseFloat(b.style.left)+7,parseFloat(b.style.top)+b.offsetHeight-2);g.lineWidth=1.35;g.strokeStyle='#ffedce';g.stroke()
  }
 }
 function activate(active){
  body.hidden=controls.hidden=!active;
  $('sfBody').classList.toggle('wallBody',active);$('sfOverlay').classList.toggle('wallView',active);
  if(active){
   w=display.w;d=clampFace(w,d);cache=epoch='';panel()
  }else{
   $('sfTags').replaceChildren();
   $('sfMeasure').getContext('2d').clearRect(0,0,$('sfMeasure').width,$('sfMeasure').height)
  }
 }
 function close(){
  canvas.removeEventListener('pointerdown',start);canvas.removeEventListener('pointerup',click);
  mesh?.geometry.dispose();mat.dispose();body.remove();controls.remove()
 }
 return {refresh,labels,fit,activate,close,showFace:selectFace,
  hashes(){return {face:d,wallMag:mag,angle,extents:+show}},
  render(ctx){ctx.renderer.setRenderTarget(null);ctx.renderer.render(scene,ctx.camera);return {study:'wall evidence',photos:shot?.bow?.pts.length||0}}
 }
}
U.makeWallStudy=create;U.wallObs={choose,bows,edges,pos};
})(SiteStudy);
