/* Time series in the held-image plane. Mesh vertices and world extrapolations
   are deliberately not used to measure a velocity. */
((U)=>{
'use strict';
const {smooth,curve,clamp,mn,mx,abs,sourceFrame,sourceTime,recordings}=U;
const {$,all,esc}=U.ui;
let current=null;
function chart(e){
 const m=e.motion,s=m.samples,colour=!!m.signal;
 const title=m.radiusOnly?'Diameter':'Size';
 return `<section class="swBox pfBox" aria-label="Apparent motion in the source">
  <div class="swLegend"><b>`+esc(m.clip)+` · `+s.length+` samples</b><output id="pfFrame"></output></div>
  <div class="swRead" id="pfValues" aria-live="off"><span></span><span></span></div>
  <div class="swPlot"><canvas id="pfGraph" aria-hidden="true"></canvas><input id="pfSeek" type="range" step="1" min="`+s[0][0]+`" max="`+s.at(-1)[0]+`" aria-label="Seek along the measured frames"></div>
  <div class="swButtons" role="group" aria-label="Measurement"><button data-pr-mode="size">`+title+`</button><button data-pr-mode="speed">Velocity</button>`+(colour?'<button data-pr-mode="signal">Colour</button>':'')+`</div>
  <div class="swButtons"><button id="pfCompare">View footage</button><button id="pfPlay">Play at ¼×</button></div>
  <p id="pfNote"></p>
 </section>`
}
function bind(player,e){
 const m=e.motion,clip=recordings[m.clip],s=m.samples,range=$('pfSeek');
 if(!clip||!range)return;
 let mode=m.signal?'signal':'size';
 const lo=s[0][0],hi=s.at(-1)[0];
 const now=()=>clamp(sourceFrame(clip,player.state.t),lo,hi);
 const jump=n=>{player.pause();player.jump(sourceTime(clip,+n));player.request()};
 const draw=(t)=>{
  if(!$('pfGraph'))return;
  let x=sourceFrame(clip,t),f=clamp(x,lo,hi),num=Math.round(f);
  let el=$('pfGraph'),g=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight,r=mn(2,devicePixelRatio||1);
  if(!w||!h)return;
  let key=[num,w,h,mode,x<lo-.5,x>hi+.5].join('_');
  if(key===el.dataset.paint)return;el.dataset.paint=key;
  range.value=num;
  let span=mode==='size',v=mode==='speed',unit=mode==='signal'?'%':m.unit+(v?'/s':'');
  const series=span?(m.radiusOnly?[[3,'Diameter']]:[[3,'Width'],[4,'Height']]):v?[[5,'Right'],[6,'Down']]:[[7,'Red signal']];
  const colours=['#0a7368','#b46219'];
  let heading=(x<lo-.5?'First · ':x>hi+.5?'Last · ':'')+'f '+num;
  $('pfFrame').textContent=heading;
  const fmt=y=>Number(y.toFixed(Math.abs(y)>=100?0:1)).toString();
  let vals=curve(num,s),text=series.map(([j,n],i)=>{
   let y=vals[j-1];let name=v?(i?(y<0?'Up':'Down'):(y<0?'Left':'Right')):n;
   return '<span>'+name+' <strong>'+fmt(abs(y))+' '+unit+'</strong></span>'
  });
  $('pfValues').innerHTML=text.join('');
  range.setAttribute('aria-valuetext',heading+', '+$('pfValues').innerText.replace(/\n/g,', '));
  el.width=Math.round(w*r);el.height=Math.round(h*r);g.scale(r,r);
  let pool=series.flatMap(([j])=>s.map(a=>a[j]));
  let floor=mn(0,...pool),peak=mx(0,...pool);
  if(mode==='signal'){floor=0;peak=100}
  let tick=(peak-floor)/3||1,step=10**Math.floor(Math.log10(tick));
  tick=step*([1,1.5,2,2.5,3,4,5,6,8,10].find(a=>a*step>=tick)||10);
  floor=tick*Math.floor(floor/tick);peak=tick*Math.ceil(peak/tick);
  if(mode==='signal'){floor=0;peak=100;tick=25}
  if(peak<=floor)peak=floor+tick;
  const x0=37,x1=w-9,y0=10,y1=h-18;
  const px=n=>x0+(x1-x0)*(n-lo)/(hi-lo),py=z=>y1-(y1-y0)*(z-floor)/(peak-floor);
  function line(x,y,X,Y,c,width){
   g.beginPath();g.strokeStyle=c;g.lineWidth=width;g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
  }
  g.font='10px ui-monospace,Consolas,monospace';
  g.textAlign='right';g.fillStyle='#4b6666';
  for(let a=floor;a<peak+tick*.5;a+=tick){
   line(x0,py(a),x1,py(a),abs(a)<tick*.01?'#829894':'#cddad6',1);
   g.fillText(fmt(a),x0-5,py(a)+3)
  }
  for(let a of [lo,(lo+hi)/2,hi]){
   g.textAlign=a===lo?'left':a===hi?'right':'center';
   g.fillText((a===lo?'f ':'')+Math.round(a),px(a),h-3)
  }
  series.forEach(([j,n],i)=>{
   g.beginPath();g.strokeStyle=g.fillStyle=colours[i];g.lineWidth=1.8;g.lineJoin='round';
   s.forEach((z,k)=>k?g.lineTo(px(z[0]),py(z[j])):g.moveTo(px(z[0]),py(z[j])));
   g.stroke();
   if(s.length<42)for(let row of s){
    g.beginPath();g.arc(px(row[0]),py(row[j]),2.15,0,Math.PI*2);g.fill()
   }
  });
  line(px(num),y0-4,px(num),y1,'#243f42',1.2);
  series.forEach(([j],i)=>{
   g.beginPath();g.arc(px(num),py(vals[j-1]),3.6,0,Math.PI*2);
   g.fillStyle=colours[i];g.fill();g.strokeStyle='#fff';g.lineWidth=1.1;g.stroke()
  })
 };
 const choose=k=>{
  mode=k;
  for(let b of all('[data-pr-mode]')){
   let yes=b.dataset.prMode===k;b.classList.toggle('active',yes);b.setAttribute('aria-pressed',String(yes))
  }
  $('pfNote').textContent=k==='signal'?'Relative red signal. 100% marks the strongest reading in this interval. Exposure, cropping and smoke affect the curve.':(k==='speed'?'Apparent motion of the marked centre. A change in shape can shift the centre. ':m.radiusOnly?'Diameter of the marked area. ':'Apparent span of the marked area. ')+(m.unit==='m'?'Metres at reference depth':'Pixels')+' in the view held at f '+m.ref+'. Drag the graph to seek.';
  draw(player.state.t);player.request()
 };
 range.oninput=()=>jump(+range.value);
 range.onpointerdown=()=>player.pause();
 for(let b of all('[data-pr-mode]'))b.onclick=()=>choose(b.dataset.prMode);
 $('pfCompare').onclick=()=>player.compare.open(m.clip,Math.round(now()));
 $('pfPlay').onclick=()=>{jump(lo);player.changeSpeed(.25);player.play()};
 current={e,draw};choose(mode)
}
function read(e,t){if(e===current?.e)current.draw(t)}
U.profile={chart,bind,read}
})(SiteStudy);
