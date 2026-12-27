((U)=>{
'use strict';
const $=k=>document.getElementById(k),review=U.review,fmt=x=>x.toLocaleString('en-US');
const numeric=['lo','hi','left','right','up','down','min'];
const controls=['type','scope','filter','sort',...numeric];
const wp=new Map(WPMOVE.lights.map(v=>[v.ix,v]));
const guides={
 'U002.2697':'The bright spot moves between frames. An enhanced or retimed transfer can also repeat an exposure. This is the Myers view in a different transfer.',
 'R4643.804':'The bright spot changes position in the comparison samples. Check its path before treating it as a fixed flash.',
 'L344.2757':'The retained patch coincides with a broadcast graphic. It is an example of a false detection.'
};
const pagesize=16;
let A,rows=[],page=0,cursor=0,sample=3,current,serial=0,timer=0,wait=0;
const key=i=>A.records[A.source[i]].id+'.'+A.row[i];
const fAbs=(s,f)=>f+(s.delta||0),track=i=>A.flags[i]&1;
const type=i=>track(i)?'Downward track':'Light change';
function format(sec){
 let ms=Math.round(sec*1000),s=Math.floor(ms/1000),t=n=>('0'+n).slice(-2);
 return t(Math.floor(s/3600))+':'+t(Math.floor(s/60)%60)+':'+t(s%60)+'.'+String(ms%1000).padStart(3,'0')
}
function getFilters(){
 let a=Object.fromEntries(controls.map(k=>[k,$(k).value]));
 a.search=$('search').value.trim();return a
}
function setRow(id){
 if(!/^([RLUVX]\d{3,4}[a-z]?)\.\d{1,5}$/.test(id||''))return -1;
 let [code,j]=id.split('.'),r=A.byId.get(code);
 if(!r||+j>=r.total)return -1;
 return r.offset+ +j
}
function readHash(){
 let q=new URLSearchParams(location.hash.slice(1)),id=setRow(q.get('row'));
 for(const k of controls){
  if(q.has(k))$(k).value=q.get(k);
  else $(k).value=k==='scope'?(id>=0&&(!review.local&&!(A.flags[id]&16))?'all':'available'):k==='sort'?'rank':'';
  if($(k).selectedIndex===-1)$(k).selectedIndex=0
 }
 $('search').value=q.get('clip')||q.get('search')||'';
 if(q.get('clip')&&!q.has('scope'))$('scope').value='all';
 $('extra').open=numeric.some(k=>$(k).value);
 filter(id,Number(q.get('sample')??-1))
}
function share(){
 const q=new URLSearchParams();
 for(let [k,v] of Object.entries(getFilters()))if(v)q.set(k,v);
 if(rows.length){
  q.set('row',key(rows[cursor]));
  if(current&&current.i===rows[cursor])q.set('sample',sample)
 }
 history.replaceState(null,'','#'+q)
}
function filter(focus=-1,at=-1){
 stop();++serial;
 let q=getFilters(),sel=[],count=0,link=0;
 let [lo,hi,left,right,up,down,min]=numeric.map((k,i)=>q[k]===''?[0,Infinity,0,Infinity,0,Infinity,0][i]:Number(q[k]));
 let term=q.search.toLowerCase(),mask=new Uint8Array(A.records.length),exact=A.byId.get(q.search.toUpperCase())||A.byId.get(q.search);
 for(let r of A.records)mask[r.slot]=exact?r===exact:(r.id+' '+r.key+' '+r.title).toLowerCase().includes(term);
 let sources=new Set();
 const {flags,f,source,x,y,priority,clip}=A;
 for(let i=0;i<A.count;++i){
  if(!mask[source[i]])continue;
  const k=flags[i],t=k&1,a=fAbs(A.records[source[i]],f[i]);
  if(q.type!==''&&t!==+q.type)continue;
  if(a<lo||a>hi||x[i]<10*left||x[i]>10*right||y[i]<10*up||y[i]>10*down||priority[i]<min*100)continue;
  if(q.scope==='available'&&!review.local&&!(k&16)||q.scope==='linked'&&!clip[i])continue;
  if(q.scope.startsWith('wp')){
   if(!(k&32))continue;
   if(q.scope==='wpNear'&&!(k&64)||q.scope==='wpOther'&&k&64)continue
  }
  if(q.filter==='clear'&&(!(k&2)||k&4)||q.filter==='busy'&&!(k&4)||q.filter==='near'&&(t||!(k&8))||q.filter==='long'&&(!t||!(k&8))||q.filter==='isolated'&&(t||k&8||k&64))continue;
  sel.push(i);count+=t;link+=clip[i]?1:0;sources.add(source[i])
 }
 if(q.sort==='rank')sel.sort((a,b)=>priority[b]-priority[a]||a-b);
 if(q.sort==='duration')sel.sort((a,b)=>A.after[b]+A.before[b]-A.after[a]-A.before[a]||priority[b]-priority[a]);
 rows=sel;cursor=Math.max(0,sel.indexOf(focus));page=Math.floor(cursor/pagesize);
 $('total').textContent=fmt(rows.length)+' records';
 $('tally').textContent=fmt(rows.length-count)+' changes · '+fmt(count)+' tracks · '+fmt(sources.size)+' sources · '+fmt(link)+' timed';
 $('empty').hidden=!!rows.length;$('review').hidden=!rows.length;
 $('download').disabled=!rows.length;
 if(!rows.length){current=null;paintList();share();return}
 select(cursor,at)
}
function paintList(){
 let a=$('list');a.replaceChildren();
 const np=Math.ceil(rows.length/pagesize);
 $('pages').textContent=(np?page+1:0)+' / '+fmt(np);
 $('older').disabled=page===0;$('newer').disabled=page>=np-1;
 for(let j=page*pagesize;j<Math.min(rows.length,(page+1)*pagesize);j++){
  const i=rows[j],s=A.records[A.source[i]],b=document.createElement('button');
  b.setAttribute('aria-current',j===cursor?'true':'false');b.type='button';
  const title=document.createElement('span'),dot=document.createElement('i'),score=document.createElement('i'),line=document.createElement('span');
  title.className='rowtitle';dot.className='dot'+(track(i)?' track':'');
  title.append(dot,key(i));score.textContent=(A.priority[i]/100).toFixed(1);
  line.textContent='f '+fAbs(s,A.f[i])+' · '+type(i)+(A.clip[i]?' · timed':'');
  b.title=s.title;b.append(title,score,line);b.onclick=()=>select(j);a.append(b)
 }
 const active=a.querySelector('[aria-current=true]');
 if(active){const y=active.offsetTop-a.offsetTop;if(y<a.scrollTop||y+active.offsetHeight>a.scrollTop+a.clientHeight)a.scrollTop=Math.max(0,y-.35*a.clientHeight)}
}
function setTags(i,s){
 const f=A.flags[i],wrap=$('classify');wrap.replaceChildren();
 const tag=(text,warn=false)=>{let b=document.createElement('span');b.className=warn?'warn':'';b.textContent=text;wrap.append(b)};
 tag(type(i));tag('Priority '+(A.priority[i]/100).toFixed(2));
 if(f&32)tag(wp.get(A.row[i])?.near?'WPIX · close match':'WPIX · reviewed');
 if(f&2)tag('Contrast check');
 if(f&4)tag('Busy background',true);
 if(f&8)tag(track(i)?'Longer track':'Moving point nearby',!track(i));
 if(s.id[0]==='X')tag(s.delta===null?'Excerpt · relative frames':'Indexed excerpt');
 if(s.id==='U002'||s.id==='U001'||s.id==='U003')tag('Edited transfer',true)
}
function recordLinks(i,s,c){
 const row=A.row[i],x=s.id=== 'R6387'&&!track(i)?wp.get(row):null;
 const alt=$('nearLink'),a=$('replay');
 a.hidden=!c;alt.hidden=true;
 if(c){
  const n=fAbs(s,A.f[i]),t=c.base+(n-c.zero)/c.rate;
  const q=new URLSearchParams({t:t.toFixed(7),view:c.camera!=null?'match':'director',clip:c.id,rate:c.rate<10?'1':'.1'});
  if(x)q.set('pulse',x.ix);else q.set('review',key(i));
  a.href='index.html#'+q
 }
 const note=$('comment');
 if(x){
  let loc=x.level===null?'No wall estimate for this frame.':'If placed on the east wall, the sightline crosses near floor '+Math.floor(x.level)+', cover '+Math.round(x.cover)+'. This gives no depth.';
  note.textContent=WPMOVE.contexts[x.context]+'. '+(x.near?'The candidate is '+x.distance.toFixed(2)+' px from '+x.near+' in the same frame. ':'No track sample is within 4.2 px. ')+loc;
  if(x.near){alt.textContent='Follow '+x.near+' ↗';alt.href='index.html#path='+x.near;alt.hidden=false}
 }else{
  note.textContent=guides[key(i)]||(s.id==='L026'?'This recording includes animation and on-screen graphics. Check the frame context before using any detection.':track(i)?'The track descends in a registered image. It may include a moving edge, debris, noise or a repeated image. The source alone gives no range, identity or landing site.':'A bright area can appear briefly as a moving point crosses the sampling position. Check both sides of the peak for motion. The result does not establish an origin or cause.')
 }
}
async function select(j,at=-1){
 if(j<0||j>=rows.length)return;
 stop();const token=++serial;cursor=j;page=Math.floor(j/pagesize);
 const i=rows[j],s=A.records[A.source[i]],ref=A.f[i],c=CLIPS[A.clip[i]-1];
 current={i,s,ref,c};sample=3;
 paintList();$('prev').disabled=j===0;$('next').disabled=j===rows.length-1;
 $('record').textContent=s.title;$('meta').textContent=key(i)+'   /   '+fmt(j+1)+' of '+fmt(rows.length);
 $('ref').textContent='Reference f '+fAbs(s,ref)+' · '+s.w+' × '+s.h+' px · '+s.rate.toFixed(3)+' fps'+(c?' · '+format(c.base+(fAbs(s,ref)-c.zero)/c.rate)+' EDT ±'+c.err+' s':' · time unassigned');
 setTags(i,s);recordLinks(i,s,c);
 $('sampleData').replaceChildren();$('measures').replaceChildren();$('imageNote').textContent='Loading samples…';
 $('trailCSV').disabled=true;$('play').disabled=true;$('prior').disabled=$('after').disabled=true;
 $('contextTitle').textContent='';$('detailTitle').textContent='';$('stamp').textContent='';
 for(let el of document.querySelectorAll('.viewer canvas'))el.getContext('2d').clearRect(0,0,el.width,el.height);
 for(let el of $('samples').children){el.disabled=true;el.lastChild.textContent='…'}
 try{
  const [info,img]=await Promise.all([review.block(i,ref),review.photo(s.id,A.row[i],A.flags[i]&16).catch(()=>null)]);
  if(token!==serial)return;
  Object.assign(current,{info,img});
  $('imageNote').textContent=img?(review.local?'Local review copy · seven camera-stabilised crops from the source. The small image at left is the full reference frame.':'Web comparison · compressed copies of seven stabilised source crops. The reference frame at left locates the crop.'):'Coordinates only · no public image strip at this position. The plots show measured sample locations. Select With images to restrict results.';
  $('play').disabled=$('trailCSV').disabled=false;
  for(let el of $('samples').children)el.disabled=false;
  const main=info.samples.reduce((j,r,k)=>Math.abs(r.f-ref)<Math.abs(info.samples[j].f-ref)?k:j,0);
  sample=at>=0&&at<=6&&Number.isInteger(at)?at:main;
  draw();measures();share()
 }catch(e){if(token===serial)$('imageNote').textContent='The measurement block could not be opened. Reload this page to retry.'}
}
function grid(g,w,h){
 g.fillStyle='#12232e';g.fillRect(0,0,w,h);
 g.beginPath();
 for(let k=1;k<8;k++){
  g.moveTo(w*k/8,0);g.lineTo(w*k/8,h);g.moveTo(0,h*k/8);g.lineTo(w,h*k/8)
 }
 g.strokeStyle='#2c444d';g.lineWidth=1;g.stroke()
}
function marker(g,x,y,rad,colour){
 g.beginPath();g.arc(x,y,rad,0,Math.PI*2);
 g.strokeStyle='#0e1f2acc';g.lineWidth=rad*.23+2.8;g.stroke();
 g.strokeStyle=colour;g.lineWidth=rad*.17+1;g.stroke()
}
function draw(){
 if(!current?.info)return;
 const {s,ref,c,img,i,info:{samples,path,size}}=current;
 const v=samples[sample],trackPts=path.length?path:samples;
 const marks=$('marks').checked||!img,smooth=!$('pixels').checked,col=track(i)?'#87f6da':'#ffdc83';
 const context=$('scene'),w=context.width,h=context.height,g=context.getContext('2d');
 const sc=Math.min(w/s.w,h/s.h),iw=s.w*sc,ih=s.h*sc,left=(w-iw)/2,top=(h-ih)/2;
 const px=u=>left+(u+.5)*sc,py=v=>top+(v+.5)*sc;
 g.fillStyle='#0e212a';g.fillRect(0,0,w,h);g.imageSmoothingEnabled=smooth;
 if(img)g.drawImage(img,0,0,176,96,left,top,iw,ih);
 else{g.save();g.translate(left,top);grid(g,iw,ih);g.restore()}
 if(marks){
  const x=px(A.x[i]/10),y=py(A.y[i]/10);
  g.lineWidth=2;g.strokeStyle='#f2f9ffcd';g.setLineDash([6,4]);g.beginPath();g.moveTo(left,y);g.lineTo(left+iw,y);g.moveTo(x,top);g.lineTo(x,top+ih);g.stroke();g.setLineDash([]);
  marker(g,x,y,Math.max(12,Math.min(34,sc*size*.35)),col);
  if(!img){
   g.beginPath();let last=null;
   for(let row of trackPts){
    if(last==null||row.f!==last+1)g.moveTo(px(row.u),py(row.v));else g.lineTo(px(row.u),py(row.v));
    last=row.f
   }
   g.lineWidth=2;g.strokeStyle=col;g.stroke();
   for(let row of trackPts){g.fillStyle=col;g.fillRect(px(row.u)-1.5,py(row.v)-1.5,3,3)}
   marker(g,px(v.u),py(v.v),7,'#fff')
  }
 }
 function paint(el,j,big=false){
  const d=el.width,ctx=el.getContext('2d'),u=samples[j];ctx.imageSmoothingEnabled=smooth;
  if(img)ctx.drawImage(img,176+96*j,0,96,96,0,0,d,d);else grid(ctx,d,d);
  if(marks){
   const xy=q=>[(q.x+.5)*d/96,(q.y+.5)*d/96];
   if(!img)for(const r of samples){const [x,y]=xy(r);ctx.fillStyle=col;ctx.fillRect(x-2,y-2,4,4)}
   marker(ctx,...xy(u),big?22:10,col)
  }
 }
 paint($('crop'),sample,true);
 for(let [j,el] of Array.from($('samples').children).entries()){
  el.setAttribute('aria-pressed',String(j===sample));el.lastChild.textContent=fAbs(s,samples[j].f);
  el.title='Source frame '+fAbs(s,samples[j].f);paint(el.firstChild,j)
 }
 $('contextTitle').textContent=(img?'Reference':'Native plot')+' · f '+fAbs(s,ref);
 $('detailTitle').textContent=(img?'Crop':'Sample')+' · f '+fAbs(s,v.f);
 $('stamp').textContent='x '+v.u.toFixed(1)+'  y '+v.v.toFixed(1)+'  ·  '+(sample+1)+' / 7';
 $('prior').disabled=sample===0;$('after').disabled=sample===6
}
function measures(){
 const {i,s,info:z,c}=current,t=track(i);
 const metrics=t?[['Samples',z.path.length],['Drop · registered',z.delta.toFixed(1)+' px'],['Drift',z.side.toFixed(1)+' px'],['Contrast sign',z.polarity>0?'Bright':'Dark']]:
  [['Peak luma',z.polarity],['Rise · levels',z.delta.toFixed(1)],['Change · 1 frame',z.side.toFixed(1)],['Nearby repeats',z.repeats]];
 for(let [name,v]of metrics){
  let el=document.createElement('div'),b=document.createElement('strong');b.textContent=v;el.append(name,b);$('measures').append(el)
 }
 $('readings').textContent=(t?'All '+z.path.length+' track positions':'Seven sampling locations')+' · source pixels';
 for(let row of (t?z.path:z.samples)){
  const tr=document.createElement('tr'),n=fAbs(s,row.f),time=c&&n>=c.lo&&n<=c.hi?format(c.base+(n-c.zero)/c.rate):'—';
  for(let v of [s.delta==null?'—':n,row.f,row.u.toFixed(1),row.v.toFixed(1),time]){
   let cell=document.createElement('td');cell.textContent=v;tr.append(cell)
  }
  $('sampleData').append(tr)
 }
}
function stop(){if(timer)clearInterval(timer);timer=0;$('play').textContent='Play samples'}
function step(j){
 if(!current?.info||j<0||j>6)return;
 stop();sample=j;draw();share()
}
function play(){
 if(!current?.info)return;
 if(timer){stop();share();return}
 timer=setInterval(()=>{sample=(sample+1)%7;draw()},315);$('play').textContent='Pause'
}
function download(groups,name){
 const url=URL.createObjectURL(new Blob(['\uFEFF',...groups],{type:'text/csv;charset=utf-8;'}));
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function exportRows(){
 const blocks=['source,source_record,master,absolute_frame,excerpt_frame,u,v,screen,priority,contrast_check,busy,near_track_or_long,replay_clip,approx_EDT,uncertainty_seconds,wpix_context,wpix_near\r\n'];
 for(let start=0;start<rows.length;start+=4000){
  let data=[];
  for(let i of rows.slice(start,start+4000)){
   const s=A.records[A.source[i]],k=A.flags[i],r=s.id==='R6387'&&wp.get(A.row[i]),c=CLIPS[A.clip[i]-1],f=fAbs(s,A.f[i]);
   data.push([s.id,A.row[i],s.key,s.delta==null?'':f,A.f[i],A.x[i]/10,A.y[i]/10,type(i),A.priority[i]/100,(k>>1)&1,(k>>2)&1,(k>>3)&1,c?.id||'',c?format(c.base+(f-c.zero)/c.rate):'',c?.err??'',r?.context||'',r?.near||''].join(','))
  }
  blocks.push(data.join('\r\n')+'\r\n')
 }
 download(blocks,'image-review-'+rows.length)
}
function csvTrack(){
 const {i,s,info,c}=current;
 const blocks=['record,source_frame,relative_frame,x_pixel,y_pixel,approx_EDT,uncertainty_seconds\r\n'];
 for(let r of (info.path.length?info.path:info.samples)){
  const f=fAbs(s,r.f),exact=c&&f>=c.lo&&f<=c.hi;
  blocks.push([key(i),s.delta==null?'':f,r.f,r.u,r.v,exact?format(c.base+(f-c.zero)/c.rate):'',exact?c.err:''].join(',')+'\r\n')
 }
 download(blocks,key(i))
}
async function init(){
 A=await review.init();
 const st=A.stats;
 $('status').hidden=true;$('app').hidden=false;
 $('local').textContent=(review.local?'Local edition · All '+fmt(A.count)+' strips are available.':'Web edition · '+fmt(st.images)+' strips from the published comparison clips. Other records are coordinate plots.')+' '+fmt(st.sources)+' files and excerpts were screened. '+fmt(st.attempts)+' had intervals selected for analysis. '+fmt(A.records.length)+' returned candidates. Recordings can overlap or repeat the same view.';
 for(let j=0;j<7;j++){
  const b=document.createElement('button'),c=document.createElement('canvas'),s=document.createElement('span');
  b.type='button';b.setAttribute('aria-label','Show sample '+(j+1));b.append(c,s);c.width=c.height=144;b.onclick=()=>step(j);$('samples').append(b)
 }
 for(let k of ['search',...controls])$(k).addEventListener(k==='search'||numeric.includes(k)?'input':'change',()=>{
  clearTimeout(wait);wait=setTimeout(()=>filter(),k==='search'||numeric.includes(k)?180:1)
 });
 $('reset').onclick=()=>{history.replaceState(null,'',location.pathname+location.search);readHash()};
 $('older').onclick=()=>select((page-1)*pagesize);$('newer').onclick=()=>select((page+1)*pagesize);
 $('prev').onclick=()=>select(cursor-1);$('next').onclick=()=>select(cursor+1);
 $('prior').onclick=()=>step(sample-1);$('after').onclick=()=>step(sample+1);$('play').onclick=play;
 $('pixels').onchange=$('marks').onchange=draw;
 $('oneClip').onclick=()=>{$('search').value=current.s.id;filter(current.i,sample)};
 $('download').onclick=exportRows;$('trailCSV').onclick=csvTrack;
 $('copy').onclick=async()=>{
  stop();share();
  try{await navigator.clipboard.writeText(location.href);$('copy').textContent='Copied';setTimeout(()=>$('copy').textContent='Copy link',1500)}
  catch{window.prompt('Link to this record',location.href)}
 };
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select'))return;
  const action={ArrowUp:()=>select(cursor-1),ArrowDown:()=>select(cursor+1),ArrowLeft:()=>step(sample-1),ArrowRight:()=>step(sample+1),' ':play}[e.key];
  if(!action||e.key===' '&&e.target.closest('button,a,summary'))return;
  e.preventDefault();action()
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 addEventListener('hashchange',readHash);
 readHash()
}
init().catch(e=>{$('status').hidden=false;$('status').textContent='Could not open this copy of the measurement index. Check the data folder, then reload.';console.error(e)})
})(SiteStudy);
