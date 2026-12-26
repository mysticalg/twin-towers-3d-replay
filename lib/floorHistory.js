/* Query a point on a published floor surface. Dashed segments are display
   transitions. Support histories use the global-model interval diagrams. */
((U)=>{
'use strict';
const {S,H,T,mn,mx,abs,clock,clamp,hm}=U,F=U.bending;
const $=id=>document.getElementById(id);
const label=(id,v)=>{let el=$(id);if(el.textContent!==v)el.textContent=v};
const faces={N:'North',S:'South',E:'East',W:'West'};
const coord=(x,y)=>abs(x).toFixed(1)+(x<0?' W':' E')+' · '+abs(y).toFixed(1)+(y<0?' S':' N')+' m';
const minute=v=>'+'+(Math.round(v*10)/10)+' min';
const marker=(v,c)=>c>=1&&c<=5?F.status(c,v):'No mark';
function history(player,st,seek,choose,see){
 const pane=document.createElement('div');pane.id='sfTrack';
 $('sfSource').after(pane);
 pane.innerHTML=`<div class="sfLine"><b>At the plan marker</b><span id="fhValue"></span></div>
 <button id="fhChart" aria-label="Seek through the floor history. Arrow keys change the time by one minute"><canvas id="fhPlot"></canvas></button>
 <div class="fhKey"><span><i></i>Contour</span><span id="fhLink">Transition</span><button id="fhLook" title="Cut through the selected point">Section here</button></div>`;
 let area=document.createElement('div');area.id='fhSupports';
 $('sfPhase').after(area);
 area.innerHTML=`<div class="fhSubtitle">Global model · wall connections</div><div id="fhLegend"></div>
 <div id="fhMatrix"></div><div id="fhSelection">Select a time and column to inspect a wall connection.</div>
 <div class="sfGroup"><button id="fhPrev">Previous change</button><button id="fhNext">Next change</button></div>`;
 const target=$('space'),el=$('fhPlot'),btn=$('fhChart');
 let last='',record='',interval=-1,cal,cur=null,pin=null,grab=null,pick=null,samples=null,
      intervalRows=[],changes=[],base='',hover=null;
 const notify=()=>player.request();
 $('fhLook').onclick=()=>see();
 function axes(w,W){
  let a=43,b=W-17,limit=F.limit(w),r=w===2?b-36:b;
  return {a,b,r,limit,x:v=>v>=60&&w===2?b:a+clamp(v/limit)*(r-a)}
 }
 function seekAt(e,release=false){
  let b=el.getBoundingClientRect(),a=axes(st.w,b.width),x=e.clientX-b.left;
  if(st.w===2&&x>(a.r+a.b)*.5){seek(60);return}
  let v=clamp((x-a.a)/(a.r-a.a))*a.limit;
  let m=st.q.list.find(u=>u.t<a.limit&&abs(a.x(u.t)-x)<6);
  seek(m?m.t:Math.round(60*v)/60)
 }
 btn.onpointerdown=e=>{
  if(e.button!==0)return;e.preventDefault();btn.setPointerCapture(e.pointerId);grab=e.pointerId;seekAt(e)
 };
 btn.onpointermove=e=>{
  if(e.pointerId===grab){seekAt(e);return}
  if(!st.q)return;
  let b=el.getBoundingClientRect(),a=axes(st.w,b.width),x=e.clientX-b.left;
  let v=st.w===2&&x>(a.r+a.b)*.5?60:clamp((x-a.a)/(a.r-a.a))*a.limit;
  let q=F.stage(st.c,st.f,v,st.blend,true);
  btn.title=(v>=60&&st.w===2?'Separate +60 min simulation':hm(clock[st.w].at+60*v)+' EDT')+' · '+F.signed(F.read(q,...cur))+' · '+q.text
 };
 btn.onlostpointercapture=()=>{grab=null};
 btn.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  let a=st.q.min;
  if(e.key==='Enter'||e.key===' ')seek((st.q.list.find(f=>f.t>a+.0001)||st.q.first).t);
  else if(e.key==='Home')seek(0);
  else if(e.key==='End')seek(F.limit(st.w)-.0005);
  else seek(clamp(a+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?10:1),0,F.limit(st.w)-.0005))
 };
 function plot(q,v,point){
  let {c,w,f}=st,W=btn.clientWidth,h=78;
  if(W<110)return;
  const px=Math.min(2.5,devicePixelRatio*1.45);
  const [u,d]=point,key=[c,f,u,d,+st.blend,W,h,px].join('/'),slot=Math.round(q.min*120);
  if(last===key+':'+slot)return;
  last=key+':'+slot;
  if(cal!==key){
   let canvas=document.createElement('canvas');canvas.width=Math.round(px*W);canvas.height=Math.round(px*h);
   el.width=canvas.width;el.height=canvas.height;
   let g=canvas.getContext('2d');g.scale(px,px);
   let {a,b,r,x,limit}=axes(w,W);
   let pp=q.list.map(p=>[p.t,F.read(F.stage(c,f,p.t),u,d),p.subs]);
   const valid=pp.some(b=>b[1]!=null);
   let y1=mx(0,...pp.map(p=>p[1]??0)),y0=mn(0,...pp.map(p=>p[1]??0));
   const units=mx(.1,Math.ceil((y1-y0)*10)/10);
   y0=y0<0?Math.floor(y0*10)*.1:0;y1=y1>.004?Math.ceil(y1*10)*.1:0;
   if(y1-y0<.01)y0=-units;
   const y=m=>9+43*clamp((y1-m)/(y1-y0));
   g.clearRect(0,0,W,h);g.fillStyle='#f3f7f6';g.fillRect(a,5,r-a,53);
   g.font='11px system-ui';g.textAlign='right';g.textBaseline='middle';g.lineWidth=1;
   for(let m of [y1,y0]){
    g.strokeStyle='#c5d3d2';g.beginPath();g.moveTo(a,y(m));g.lineTo(r,y(m));g.stroke();
    g.fillStyle='#486269';g.fillText((m<0?'−':m>0?'+':'')+abs(m).toFixed(1)+' m',a-6,y(m))
   }
   if(y1>0&&y0<0){g.strokeStyle='#809c9f';g.beginPath();g.moveTo(a,y(0));g.lineTo(r,y(0));g.stroke()}
   g.textAlign='center';
   for(let t of (w===1?[0,20,40,60,80,100]:[0,10,20,30,40,56,60])){
    if(W<285&&w===2&&(t===10||t===30))continue;
    let p=x(t);
    g.fillStyle=t===60&&w===2?'#984925':'#657c80';
    g.fillText(t+(t===60&&w===2?'*':''),p,69);
    g.strokeStyle='#cad8d5';g.beginPath();g.moveTo(p,5);g.lineTo(p,57);g.stroke()
   }
   if(w===2){
    g.fillStyle='#fcf3e8';g.fillRect(r+8,4,b-r+5,55);
    g.strokeStyle='#b18c66';g.setLineDash([2,3]);g.beginPath();g.moveTo(r+5,3);g.lineTo(r+5,58);g.stroke();g.setLineDash([])
   }
   if(valid){
    g.beginPath();
    let lastV=0,start=true;
    for(let i=0;i<=Math.ceil(limit*2);i++){
     let m=mn(limit-.00005,i/2);
     let val=F.read(F.stage(c,f,m,st.blend,true),u,d);
     if(val==null){start=true;continue}
     if(start){g.moveTo(x(m),y(val));start=false}
     if(!st.blend)g.lineTo(x(m),y(lastV));
     g.lineTo(x(m),y(val));lastV=val
    }
    g.lineWidth=1.65;g.setLineDash(st.blend?[5,3]:[2,2]);g.strokeStyle='#397a72';g.stroke();g.setLineDash([]);
    for(let [t,v,front] of pp)if(v!=null){
     g.lineWidth=1.55;g.strokeStyle='#67401e';g.fillStyle='#ffbb6d';
     g.beginPath();
     if(front)g.arc(x(t),y(v),3.7,0,Math.PI*2);else g.rect(x(t)-3.4,y(v)-3.4,6.8,6.8);
     g.fill();g.stroke()
    }
   }else{
    g.textBaseline='middle';g.fillStyle='#486269';g.fillText('No contour at this point',(a+r)/2,30)
   }
   base={canvas,x,y,valid};cal=key;
   let extra=pp.some(p=>!p[2])?' · square from oblique view':'';
   btn.setAttribute('aria-description',coord(u,d)+'. '+pp.map(([t,v])=>minute(t)+' '+F.signed(v)).join(', ')+extra);
   label('fhLink',(st.blend?'Transition':'Held')+(w===2?' · 60* separate':''))
  }
  const g=el.getContext('2d');g.drawImage(base.canvas,0,0);
  let x=base.x(q.min);
  g.save();g.scale(px,px);
  g.strokeStyle='#163c49a3';g.lineWidth=1.3;g.beginPath();g.moveTo(x,2);g.lineTo(x,59);g.stroke();
  if(v!=null&&base.valid&&q.min>=0){
   g.beginPath();g.arc(x,base.y(v),5.95,0,Math.PI*2);g.strokeStyle='#145156';g.lineWidth=2;g.stroke()
  }
  g.restore()
 }
 function band(b,face){
  let cn=b.querySelector('canvas'),ctx=cn.getContext('2d');
  const u=600,v=5;
  cn.width=u;cn.height=v*59;
  ctx.fillStyle='#e5edeb';ctx.fillRect(0,0,u,cn.height);
  let n=intervalRows.length;
  for(let [i,items] of intervalRows.entries()){
   ctx.fillStyle=i%2?'#dae5e4':'#e5edeb';ctx.fillRect(u*i/n,0,u/n,cn.height);
   for(let [,a,z,m] of items.rows)if(F.aspect(st.c,a)===face){
    ctx.fillStyle=F.colors[m];ctx.fillRect(u*i/n,v*(a%100-1),u/n,v*(z-a+1))
   }
  }
 }
 function support(q){
  let {c,f,w}=st,rows=SUPPORT.globalSettings[c],on=!!rows&&!st.final;
  area.hidden=!on;
  if(!on){record='';return}
  const newKey=c+f;
  let time=clamp(Math.floor(q.min/10),0,rows.length-1);
  if(newKey!==record){
   interval=-2;record=newKey;pin=null;
   intervalRows=rows.map((_,i)=>F.states(c,f,10*i));
   changes=intervalRows.map(({out},i)=>i===0||JSON.stringify(out)!==JSON.stringify(intervalRows[i-1].out)?10*i:null).filter(t=>t!==null);
   let columns=[100,200,300,400],codes=[1,4,5].filter(m=>intervalRows.some(a=>a.rows.some(b=>m===b[3])));
   $('fhLegend').innerHTML=codes.map(m=>'<span><i style="background:'+F.colors[m]+'"></i>'+({1:'Disconnected',4:'Pull',5:'Impact'})[m]+'</span>').join('')||'<span>No marks in these diagrams</span>';
   $('fhMatrix').innerHTML=columns.map(code=>'<button data-wallbase="'+code+'"><span>'+faces[F.aspect(c,code+1)]+' · '+(code+1)+'</span><div><canvas></canvas><i></i></div><span>'+(code+59)+'</span></button>').join('');
   for(let b of $('fhMatrix').querySelectorAll('button')){
    let face=F.aspect(c,+b.dataset.wallbase+1);
    band(b,face);
    function locate(e){
     let r=b.querySelector('canvas').getBoundingClientRect();
     let t=clamp(Math.floor((e.clientX-r.x)/r.width*rows.length),0,rows.length-1);
     let col=(+b.dataset.wallbase)+clamp(1+Math.floor((e.clientY-r.y)/r.height*59),1,59);
     return {t,col}
    }
    b.onpointermove=e=>{hover=locate(e);describe(hover)};
    b.onpointerleave=()=>{hover=null;describe(pin)};
    b.onclick=e=>{
     let {t,col}=e.detail?locate(e):{t:time,col:(+b.dataset.wallbase)+30};
     pin={t,col};describe(pin);
     seek(t*10);
     choose(col)
    }
   }
   $('fhPrev').onclick=()=>{let t=changes.filter(t=>t<st.q.min-.0001).at(-1);if(t!=null)seek(t)};
   $('fhNext').onclick=()=>{let t=changes.find(t=>t>st.q.min+.0001);if(t!=null)seek(t)};
   function reset(){hover=null;describe(null)}
   reset()
  }
  if(interval!==time||pin&&pin.t!==time){
   interval=time;
   for(let b of $('fhMatrix').querySelectorAll('button')){
    let el=b.querySelector('i');
    el.style.left=time*100/rows.length+'%';el.style.width=100/rows.length+'%';
    let col=(+b.dataset.wallbase)+30;
    b.title=faces[F.aspect(c,col)]+' wall · Columns '+(col-29)+' to '+(col+29)+' ↓ · 10 min per block →';
   }
   if(pin){pin.t=time;if(!hover)describe(pin)}
  }
  $('fhPrev').disabled=!changes.some(t=>t<q.min-.0001);
  $('fhNext').disabled=!changes.some(t=>t>q.min+.0001)
 }
 function describe(obj){
  if(!obj){label('fhSelection','Time runs left to right in 10 min blocks. Click to inspect a column.');return}
  let {col,t}=obj,m=intervalRows[t].out[col];
  label('fhSelection',faces[F.aspect(st.c,col)]+' '+col+' · +'+10*t+'–'+10*(t+1)+' min · '+marker(true,m))
 }
 function update(q,p,hide){
  cur=p;pane.hidden=hide;
  if(!hide){
   let v=F.read(q,...p);label('fhValue',(v==null?'':q.mode==='chart'?'≈ ':'')+F.signed(v));
   plot(q,v,p)
  }
  support(q)
 }
 function down(e){pick=[e.clientX,e.clientY]}
 function up(e){
  if(!pick||!st.q||st.mode!=='orbit'||pane.hidden||e.button!==0)return;
  let d=Math.hypot(e.clientX-pick[0],e.clientY-pick[1]);pick=null;if(d>3)return;
  let r=target.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2(2*(e.clientX-r.x)/r.width-1,1-2*(e.clientY-r.y)/r.height),player.app.camera);
  let {origin:o,direction:dv}=ray.ray;
  if(abs(dv.z)<.04)return;
  let [X,Y]=S.centre[st.w],height=S.z[st.w][st.f];
  let pointAt=z=>{let t=(height+z-o.z)/dv.z;return [o.x+t*dv.x-X,o.y+t*dv.y-Y]};
  if((height-o.z)/dv.z<=0)return;
  let start=dv.z<0?st.scale*st.zoom:-st.scale*st.zoom;
  let a=pointAt(start),b=pointAt(-start),n=mn(280,mx(36,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])*7)));
  let last=null;
  for(let i=0;i<=n;i++){
   let z=start*(1-i*2/n),p=pointAt(z);
   if(abs(p[0])>H||abs(p[1])>H){last=null;continue}
   let h=F.read(st.q,...p);
   if(h==null){last=null;continue}
   let err=z-h*st.zoom;
   if(last!=null&&last*err<=0||abs(err)<.001){
    let exact=last==null||abs(err-last)<1e-7?p:pointAt(z+2*start/n*err/(err-last));
    choose(null,exact);return
   }
   last=err
  }
 }
 target.addEventListener('pointerdown',down);target.addEventListener('pointerup',up);
 function close(){target.removeEventListener('pointerdown',down);target.removeEventListener('pointerup',up);pane.remove();area.remove()}
 return {update,close}
}
U.floorHistory=history
})(SiteStudy);
