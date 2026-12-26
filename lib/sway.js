/* Measurements in millimetres of projected travel. One view, two transfers. */
((U,A)=>{
'use strict';
const {A2,clamp,hm,mix,abs,mx,mn}=U;
const {$,all}=U.ui;
const timeIndex=t=>(t-A2-A.start)*A.rate;
const sample=(a,u)=>{
 if(u<0||u>=a.length-1)return null;
 let i=Math.floor(u);
 if(a[i]==null||a[i+1]==null)return a[Math.round(u)];
 return mix(a[i],a[i+1],u-i)
};
function offsets(t,opt){
 if(!opt.sway||t<A2||t>A2+380)return [0,0,0];
 let k=timeIndex(t);
 return A.model.map(a=>(sample(a,k)||0)*(opt.swayBoost?.008:.001))
}
let limit=35,x0=-2,x1=35;
const colors=['#087869','#b76019','#66778b'];
const dir=n=>n==null?'Hidden':abs(n)<5?'0 cm':Math.round(abs(n)/10)+' cm '+(n>0?'N':'S');
function chart(){
 return `<section class="swBox" aria-label="South Tower oscillation measurements">
 <div class="swLegend"><b>East face · lateral shift</b><output id="swTimer"></output></div>
 <div class="swRead"><span>Lower <strong id="swLow"></strong></span><span>Upper <strong id="swHigh"></strong></span></div>
 <div class="swPlot"><canvas id="swGraph" aria-hidden="true"></canvas><input type="range" id="swSeek" aria-label="Seek along the sway trace, in seconds from impact" step=".025"></div>
 <div class="swLegend swKey"><span>≈ 70</span><span>≈ 100–108</span><span>8× copy · lower</span></div>
 <div class="swButtons"><button data-sw-range="35">35 s</button><button data-sw-range="175">3 min</button><button data-sw-range="668">Full</button></div>
 <div class="swButtons swJumps"><button data-sw-at="1.75">First swing</button><button data-sw-at="8.75">Return</button><button data-sw-at="19.875">+19.9 s</button></div>
 <div class="swButtons"><button id="swRaw">Archive</button><button id="swFast">8× copy</button><button id="swPlay">Play at 8×</button></div>
 <label class="swScale"><input id="swBoost" type="checkbox"> Magnify model movement 8×</label>
 <p class="quiet" id="swCaption">Tap the graph to seek. Gaps mark weak or missing detail. The graph and footage always use the original displacement scale.</p></section>`
}
const archive=['R4626','R4627','R4628a','R4628b'];
function clipAt(t){
 return archive.map(k=>U.recordings[k]).find(c=>c&&t>=c.start-.004&&t<=c.end+.004)
}
function paint(t,player){
 let canvas=$('swGraph');if(!canvas||!canvas.clientWidth)return;
 let w=canvas.clientWidth,h=canvas.clientHeight,g=player.resizeCanvas(canvas,w,h),dt=t-A2,u=timeIndex(t);
 let low=sample(A.low,u),high=sample(A.top,u),copy=sample(A.fast,u),inside=dt>=A.start&&dt<A.stop;
 const xmin=28,xmax=w-6,ym=h*.448;
 const py=n=>ym-n*(ym-8)/575,px=x=>xmin+(x-x0)/(x1-x0)*(xmax-xmin);
 let c=clipAt(t),ff=U.recordings.U002,valid=ff&&t>=ff.start&&t<=ff.end;
 $('swLow').textContent=!inside?'—':low!=null?dir(low):copy!=null?dir(copy)+'*':'Gap';
 $('swHigh').textContent=inside?dir(high):'—';
 $('swTimer').textContent=inside?(dt>=0?'+':'')+dt.toFixed(2)+' s':'Off trace';
 $('swSeek').value=clamp(dt,x0,x1);$('swSeek').setAttribute('aria-valuetext',hm(t,true)+' EDT');
 $('swRaw').disabled=!c;$('swFast').disabled=!valid;
 $('swRaw').classList.toggle('active',archive.includes(player.compare.current?.id));
 $('swFast').classList.toggle('active',player.compare.current?.id==='U002');
 $('swBoost').checked=player.opt.swayBoost;
 $('swCaption').textContent=!c&&valid?'* The supplied crop is the only available transfer here. The archive trace has a gap.':'Tap the graph to seek. Gaps mark weak or missing detail. Magnification affects only the model.';
 g.clearRect(0,0,w,h);g.textAlign='left';g.lineWidth=1;g.font='10px Consolas,monospace';g.textBaseline='middle';
 for(let j=-400;j<=400;j+=200){
  let y=py(j);g.fillStyle='#56696b';g.fillText(j===0?'0':(j>0?'N':'S')+abs(j)/10,0,y);
  g.fillStyle=j?'#d9e3df':'#a7bab6';g.fillRect(xmin,Math.round(y),xmax-xmin,1)
 }
 g.textBaseline='bottom';g.textAlign='center';
 for(let j=0;j<=x1;j+=limit===35?5:limit===175?30:120){
  let x=px(j);g.fillStyle='#4d676c';g.fillText(j+'s',Math.min(w-12,x),h);
  if(j===0){g.fillStyle='#adc2bc';g.fillRect(x,6,1,ym*2-12)}
 }
 g.save();g.beginPath();g.rect(xmin,2,xmax-xmin,ym*2-4);g.clip();
 let i0=Math.max(0,Math.floor((x0-A.start)*A.rate)),i1=mn(A.low.length-1,Math.ceil((x1-A.start)*A.rate));
 for(let j of [1,0,2]){
  let data=[A.low,A.top,A.fast][j];g.strokeStyle=colors[j];g.lineWidth=j===2?1.1:1.8;
  g.setLineDash(j===2?[2,4]:[]);g.beginPath();let start=true;
  for(let i=i0;i<=i1;i++){
   let v=data[i];if(v==null){start=true;continue}
   let x=px(A.start+i/A.rate);if(start){g.moveTo(x,py(v));start=false}else g.lineTo(x,py(v))
  }
  g.stroke()
 }
 g.setLineDash([]);
 if(dt>=x0&&dt<=x1){
  g.fillStyle='#16353c';g.fillRect(px(dt)-.65,0,1.3,h);
  for(let [n,c0] of [[low??copy,colors[0]],[high,colors[1]]])if(n!=null){
   g.beginPath();g.arc(px(dt),py(n),3.3,0,Math.PI*2);g.fillStyle=c0;g.fill();g.strokeStyle='#fff';g.stroke()
  }
 }
 g.restore()
}
function bind(player,e){
 const s=player.state,range=$('swSeek');
 const setRange=n=>{
  limit=n;x0=n===35?-2:n===175?-5:-18;x1=n;
  range.min=x0;range.max=x1;
  for(let b of all('[data-sw-range]'))b.classList.toggle('active',+b.dataset.swRange===limit);
  player.request()
 };
 const jump=dt=>{
  player.pause();player.jump(A2+dt);
  const c=player.compare.current;
  if(c?.view==='ME'&&(s.t<c.start||s.t>c.end)){
   let chosen=clipAt(s.t)||U.recordings.U002;
   if(chosen&&s.t>=chosen.start&&s.t<=chosen.end)player.compare.open(chosen.id,null,false)
  }
 };
 setRange(e.key==='SW03'?668:s.t>A2+180&&s.t<A2+668?668:35);
 range.oninput=()=>jump(+range.value);
 range.onpointerdown=()=>player.pause();
 for(let b of all('[data-sw-range]'))b.onclick=()=>setRange(+b.dataset.swRange);
 for(let b of all('[data-sw-at]'))b.onclick=()=>{setRange(35);jump(+b.dataset.swAt)};
 $('swBoost').onchange=e=>{player.change('sway',true);player.change('swayBoost',e.target.checked)};
 $('swRaw').onclick=()=>{let c=clipAt(s.t);if(c)player.compare.open(c.id,null,false)};
 $('swFast').onclick=()=>player.compare.open('U002',null,false);
 $('swPlay').onclick=()=>{
  player.pause();
  if(s.reverse)player.reverse();
  player.setLoop(A2-1.25,A2+mn(652.8,limit),true);
  player.jump(A2-1.25);player.changeSpeed(8);
  player.compare.open('U002',null,false);player.play()
 }
}
function refresh(t,player){
 let el=$('swScaleNotice'),active=player.opt.sway&&player.opt.swayBoost&&t>=A2&&t<=A2+380&&player.state.scene==='replay';
 if(el){el.hidden=!active;if(active&&!el.onclick)el.onclick=()=>player.change('swayBoost',false)}
 if(player.state.selected?.sway)paint(t,player)
}
U.sway={offsets,refresh,bind,chart}
})(SiteStudy,SWAY);

