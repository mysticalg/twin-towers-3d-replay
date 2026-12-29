(() => {
'use strict';
const {views,rolls}=window.eastPuffData;
const $=id=>document.getElementById(id);
const bands=[$('upper'),$('lower')];
const ticksPerSecond=60000/1001;
const names=['Upper','Lower'];
const fmt=n=>n.toLocaleString('en-US');
const dots=n=>n.toFixed(1)+' m';
const seconds=n=>'+'+n.toFixed(3)+' s';
const replay=(id,t)=>'../index.html#clip='+id+'&view=match&t='+(35939+t).toFixed(6)+'&rate=0.125';
const notes={
 U003:'Riesman’s close-up is a 59.94 fps transfer. The dark edge at left is a foreground building. Black at the bottom marks the edge of the recording.',
 L430:'This wider view has about two source pixels per metre near the openings. The changing zoom has been removed.',
 R5214:'This wider view was reserved to check the model. Watch the gap between the recorded and reconstructed edges. No timing shift has been applied to close the gap.'
};
const allowance={U003:0.94,L430:0.66,R5214:0.83};
let id='U003',camera=views[id],index=0,playing=false,anim=0;
let charts=[];
function row(parent,values){
 const tr=parent.insertRow();
 for(const cell of values){
  const td=tr.insertCell();
  if(cell instanceof Node)td.append(cell);
  else td.textContent=cell;
 }
 return tr;
}
for(const [key,name,f,lo,hi,t0,t1,v]of rolls){
 const a=document.createElement('a');
 a.href=replay('U003',(f-60564)/ticksPerSecond);
 a.textContent=name+' ↗';
 row($('rollRows'),[key,a,'+'+t0.toFixed(2)+' – '+t1.toFixed(2)+' s',lo===hi?lo:lo+'–'+hi,v.toFixed(1)+' m/s']);
}
function svg(parent,tag,attr={},text=''){
 const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [name,value]of Object.entries(attr))node.setAttribute(name,value);
 if(text)node.textContent=text;
 parent.appendChild(node);
 return node;
}
function layout(j,ceiling){
 const el=bands[j], box=el.querySelector('.graph');
 const [v0,v1]=camera.rates[j],points=camera.samples[j];
 const start=camera.frames[0][0],end=camera.frames.at(-1)[0];
 const w=Math.max(266,Math.round(box.clientWidth)),h=168,l=32,r=w-10,bottom=137;
 const x=t=>l+(t-start)*(r-l)/(end-start);
 const y=value=>bottom-value/ceiling*(bottom-17);
 const delta=(a,n)=>a[n]-points[0][n];
 const text={fill:'#46626a','font-size':12};
 const colors=['#944800','#056957'];
 const values=[v0,v1].map(v=>v.toFixed(1)+' m/s');
 el.querySelectorAll('strong').forEach((node,i)=>node.textContent=values[i]);
 box.replaceChildren();
 const s=svg(box,'svg',{viewBox:'0 0 '+w+' '+h,role:'img','aria-label':names[j]+' puff. Horizontal travel in metres against time from onset in seconds. Recording '+values[0]+', model '+values[1]+'.'});
 for(let m=0;m<=ceiling;m+=2){
  svg(s,'line',{x1:l,y1:y(m),x2:r,y2:y(m),stroke:m?'#d2dfdb':'#8fa9a3'});
  svg(s,'text',{...text,x:l-5,y:y(m)+4,'text-anchor':'end'},m+(m===ceiling?' m':''));
 }
 for(let i=0;i<=4;i++){
  const t=start+i*(end-start)/4;
  svg(s,'text',{...text,x:x(t),y:bottom+21,'text-anchor':i===0?'start':i===4?'end':'middle'},'+'+(t/ticksPerSecond).toFixed(2)+(i===4?' s':''));
 }
 const line=svg(s,'line',{y1:7,y2:bottom,stroke:'#435858','stroke-width':1.1});
 const heads=colors.map((color,i)=>{
  const d=points.map((a,p)=>(p?'L':'M')+x(a[0]).toFixed(2)+' '+y(delta(a,i+1)).toFixed(2)).join('');
  svg(s,'path',{d,stroke:color,'stroke-width':2.6,fill:'none','stroke-linejoin':'round','stroke-dasharray':i?'6 4':'none'});
  return svg(s,'circle',{r:i?3.45:5.6,stroke:color,'stroke-width':i?1.3:2.1,fill:i?color:'#f6f9f7'});
 });
 const reading=el.querySelector('.reading');
 s.style.cursor='crosshair';
 s.addEventListener('click',e=>{
  const rect=s.getBoundingClientRect();
  const pos=(e.clientX-rect.left)*w/rect.width;
  const tc=start+(pos-l)*(end-start)/(r-l);
  seek(closest(camera.frames,0,tc));
 });
 return t=>{
  const a=points.find(v=>v[0]===t);
  for(const p of ['x1','x2'])line.setAttribute(p,x(t));
  heads.forEach((node,k)=>{
   node.style.display=a?'':'none';
   if(a){node.setAttribute('cx',x(t));node.setAttribute('cy',y(delta(a,k+1)))}
  });
  reading.textContent=a?'Travel so far  ·  '+dots(delta(a,1))+' recorded  /  '+dots(delta(a,2))+' in 3D':
   (t<points[0][0]?'The leading edge is still indistinct.':'The edge merges with the larger cloud.');
 };
}
function closest(arr,col,goal){
 let best=0;
 for(let i=1;i<arr.length;i++)if(Math.abs(arr[i][col]-goal)<Math.abs(arr[best][col]-goal))best=i;
 return best;
}
function redraw(){
 const all=camera.samples.flatMap(group=>group.flatMap(a=>[a[1]-group[0][1],a[2]-group[0][2]]));
 const ceiling=Math.max(4,Math.ceil(Math.max(...all)/2)*2);
 charts=bands.map((e,j)=>layout(j,ceiling));
 charts.forEach(draw=>draw(camera.frames[index][0]));
}
function switchTo(key,idx){
 stop();
 id=key;
 camera=views[id];
 index=idx;
 for(const btn of document.querySelectorAll('[data-camera]'))btn.setAttribute('aria-pressed',String(btn.dataset.camera===id));
 $('source').textContent=id+'  ·  '+(key==='U003'?'59.94':'29.97')+' fps  ·  Estimated sync ±'+allowance[key]+' s';
 $('viewNote').textContent=notes[id];
 $('frame').max=camera.frames.length-1;
 const tbody=$('rawBody');
 tbody.replaceChildren();
 for(const [tick,no,sec] of camera.frames){
  const fields=camera.samples.flatMap(seq=>{
   const v=seq.find(a=>a[0]===tick);
   return v?[v[1].toFixed(2),v[2].toFixed(2)]:['—','—'];
  });
  const a=document.createElement('a');
  a.href='#'+key+'-'+no;a.textContent=fmt(no);
  a.addEventListener('click',e=>{e.preventDefault();seek(closest(camera.frames,0,tick))});
  row(tbody,[a,seconds(sec),...fields]);
 }
 for(const name of ['leftView','rightView']){
  const img=$(name);
  img.style.height=camera.frames.length*100+'%';
  img.src='../data/'+camera.img;
 }
 $('study').hidden=false;
 redraw();
 paint(false);
}
function paint(link=true){
 const [tick,no,sec]=camera.frames[index];
 $('frame').value=index;
 $('frame').setAttribute('aria-valuetext',camera.name+', frame '+fmt(no)+', '+seconds(sec));
 $('frameNo').textContent='Frame '+fmt(no);
 $('clock').textContent=seconds(sec);
 $('prev').disabled=index===0;
 $('next').disabled=index===camera.frames.length-1;
 const shift=-100*index/camera.frames.length;
 $('leftView').style.transform='translateY('+shift+'%)';
 $('rightView').style.transform='translate(-50%,'+shift+'%)';
 Array.from($('levels').children).forEach((v,i)=>v.style.top=camera.levels[index][i]+'%');
 for(const draw of charts)draw(tick);
 for(const tr of $('rawBody').rows)tr.setAttribute('aria-current',String(tr.rowIndex===index+1));
 document.querySelector('.replay').href=replay(id,sec);
 $('linkFrame').href='#'+id+'-'+no;
 if(link&&!playing)remember();
}
function remember(){
 const hash='#'+id+'-'+camera.frames[index][1];
 try{if(location.hash!==hash)history.replaceState(null,'',hash)}catch{}
}
function stop(){
 if(!playing)return;
 cancelAnimationFrame(anim);
 playing=false;
 $('play').setAttribute('aria-pressed','false');
 $('play').setAttribute('aria-label','Play at one eighth speed');
 $('play').title='Play at one eighth speed';
 $('play').querySelector('path').setAttribute('d','M6 4v16l13-8Z');
 remember();
}
function seek(n){
 stop();
 index=Math.min(camera.frames.length-1,Math.max(0,n));paint();
}
function start(){
 if(playing){stop();return}
 playing=true;
 $('play').setAttribute('aria-pressed','true');
 $('play').setAttribute('aria-label','Pause comparison');
 $('play').title='Pause comparison';
 $('play').querySelector('path').setAttribute('d','M6 5v14h3V5ZM15 5v14h3V5Z');
 const duration=8000*(id==='U003'?1:2)/ticksPerSecond;
 const t0=performance.now()-index*duration;
 function step(now){
  if(!playing)return;
  const next=Math.floor(Math.max(0,now-t0)/duration)%camera.frames.length;
  if(next!==index){index=next;paint(false)}
  anim=requestAnimationFrame(step);
 }
 anim=requestAnimationFrame(step);
}
$('frame').addEventListener('input',e=>seek(+e.target.value));
$('prev').addEventListener('click',()=>seek(index-1));
$('next').addEventListener('click',()=>seek(index+1));
$('play').addEventListener('click',start);
for(const btn of document.querySelectorAll('[data-camera]')){
 btn.addEventListener('click',()=>{
  const key=btn.dataset.camera;
  switchTo(key,closest(views[key].frames,0,camera.frames[index][0]));
  remember();
 });
}
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target===$('frame'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(index+(e.key==='ArrowRight'?1:-1))}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function restore(){
 const hash=location.hash.slice(1).split('-');
 const key=Object.hasOwn(views,hash[0])?hash[0]:'U003';
 const target=Number(hash[1]);
 const frames=views[key].frames;
 const i=Number.isFinite(target)?closest(frames,1,target):closest(frames,0,key==='U003'?313:key==='L430'?320:326);
 switchTo(key,i);
}
restore();
window.addEventListener('hashchange',()=>{if(/^#(U003|L430|R5214)\b/.test(location.hash))restore();else stop()});
window.addEventListener('resize',redraw);
})();
