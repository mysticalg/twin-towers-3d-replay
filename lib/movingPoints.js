/* Single-camera traces. Coordinates are samples on the video image, never depths.
   Frame indices refer to the source, independently of playback rate and screen size. */
((U)=>{
'use strict';
const {clamp,sourceTime,sourceFrame,recordings}=U,{$,option,esc,link}=U.ui;
const wp='R6387',data=WPMOVE;
const paths=data.items.map(v=>({...v,clip:wp}));
for(const [clip,ir] of Object.entries(INFRA.clips)){
 const dict=new Map();
 for(const [f,pts] of Object.entries(ir.tracks)){
  const p=ir.point[f];
  for(const [u,v,key] of pts){
   if(!dict.has(key))dict.set(key,{clip,key,kind:'ir',dir:'Infrared',trace:[],
    note:'A small moving return in the recorded display. Motion is relative to the lower patch. Neither the material nor the temperature can be determined from this trace.'});
   dict.get(key).trace.push([+f,u,v,u-p[0],v-p[1]])
  }
 }
 paths.push(...dict.values())
}
const perFrame={},byKey=new Map(),pulses=new Map(),flashes={};
for(const [i,p] of paths.entries()){
 p.id=i+1;p.lo=p.trace[0][0];p.hi=p.trace.at(-1)[0];p.frame=new Map(p.trace.map(r=>[r[0],r]));
 byKey.set(p.key,p);
 const f=perFrame[p.clip]??={};
 for(const row of p.trace)(f[row[0]]??=[]).push(p)
}
for(const l of data.lights){
 pulses.set(l.ix,l);(flashes[l.frame]??=[]).push(l)
}
const fName=l=>'L'+String(l.ix).padStart(3,'0');
function lens(c,f){
 if(c.id===wp)return f>=35&&f<=850;
 return !!IRGUIDE.clips[c.id]?.poses[f]
}
function motionTools({player,go,open}){
 const {state:s,opt:o,compare,view}=player;
 let pk=paths[0],pick=data.lights.find(l=>l.ix===216),kind='all',mode='all',selectedFrame=null;
 let highlighted=null;
 const bar=$('traceOpen'),pool=[];
 const world=document.createElement('button');
 world.id='filmSight';world.type='button';world.hidden=true;
 world.setAttribute('aria-haspopup','dialog');$('world').append(world);
 const active=()=>paths[o.pathIndex-1],light=()=>pulses.get(o.lightId-1);
 function reset(){
  o.pathIndex=o.lightId=0;
  for(const b of pool)b.hidden=true;
  bar.hidden=world.hidden=true;highlighted=null
 }
 function caption(){
  let c=compare.current;
  if(!c)return '';
  const p=active(),l=light();
  if(c.id===wp&&l)return fName(l)+' · Light change';
  if(c.id===p?.clip)return p.key+' · Track details';
  if(c.id===wp&&o.pathIndex===-1)return 'Moving points';
  return ''
 }
 function run(p,n=p.lo,play=false,loop=true){
  pk=p;selectedFrame=null;
  const c=recordings[p.clip],ir=p.clip!==wp;
  const speed=p.hi-p.lo<60?.1:.25;
  go(sourceTime(c,n),c.camera!=null?'match':'director',speed,p.clip,n,false,
   {pathIndex:p.id,lightId:0,strip:0,...(ir?{irGrid:false,thermal:true,irProject:true}:{})});
  if(loop)player.setLoop(sourceTime(c,p.lo),sourceTime(c,p.hi+.46));
  if(play)player.play()
 }
 function jump(key){
  const p=byKey.get(key);
  if(p)run(p)
 }
 function show(l){
  pick=l;selectedFrame=null;
  const c=recordings[wp];
  go(sourceTime(c,l.frame),'match',.1,wp,l.frame,false,
   {pathIndex:byKey.get(l.near)?.id||0,lightId:l.ix+1,strip:0});
  player.setLoop(sourceTime(c,Math.max(c.lo,l.frame-6)),sourceTime(c,Math.min(c.hi,l.frame+6.46)))
 }
 function pulse(value){
  if(!/^L?\d{1,3}$/.test(value))return;
  const l=pulses.get(+value.replace(/^L/,''));
  if(l)show(l)
 }
 function inspect(p,l,n){
  player.pause();
  selectedFrame=n;
  if(l){pick=l;mode='all';p=byKey.get(l.near)||p}
  if(p){pk=p;kind='all'}
  highlighted=l?'light':'path';
  open('motion')
 }
 bar.onclick=()=>inspect(active(),light(),compare.displayed);
 world.onclick=bar.onclick;
 function hit(index,p,l,n,x,y){
  if(!pool[index]){
   const b=document.createElement('button');b.type='button';b.className='filmPoint';
   b.setAttribute('aria-haspopup','dialog');
   b.onclick=()=>inspect(...b.observation);$('clipImage').appendChild(b);pool.push(b)
  }
  const b=pool[index],name=l?fName(l)+' · '+data.contexts[l.context]:p.key+' · '+p.dir;
  b.observation=[p,l,n];b.hidden=false;b.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px)';
  if(name!==b.title){b.title=name;b.setAttribute('aria-label','Inspect '+name)}
 }
 function draw(c,n,g,w,h,on){
  world.hidden=true;
  const here=perFrame[c.id],chosen=c.id===active()?.clip?active():null,l=c.id===wp?light():null;
  bar.hidden=!here;
  const title=l?fName(l):chosen?.key||'Tracks';
  if(here&&bar.textContent!==title)bar.textContent=title;
  let count=0;
  if(!on||!here||w<20||h<20||n<0){for(const b of pool)b.hidden=true;return}
  const sx=w/c.width,sy=h/c.height,sc=clamp(w/610,.73,1.25);
  g.save();
  const line=(colour,a)=>{
   g.lineWidth=a+2.1;g.strokeStyle='#14202ba8';g.stroke();g.lineWidth=a;g.strokeStyle=colour;g.stroke()
  };
  function badge(x,y,text,colour){
   g.font='bold '+Math.round(12*sc)+'px "Segoe UI",sans-serif';g.textBaseline='middle';
   const tw=g.measureText(text).width+10,hh=18*sc;
   let a=clamp(x+tw+14>w?x-12-tw:x+12,1,w-tw-1),b=clamp(y-hh-5,1,h-hh);
   g.fillStyle='#102830e8';g.beginPath();g.roundRect(a,b,tw,hh,4);g.fill();
   g.fillStyle=colour;g.fillText(text,a+5,b+hh*.46)
  }
  function target(u,v,title){
   // Draw only on a matching camera pose at the displayed video frame.
   // The button is removed immediately when orbit, playback lag or a gap breaks the correspondence.
   if(!view.fitted||s.camera!=='match'||!lens(c,n)||n!==Math.round(sourceFrame(c,s.t)))return;
   const {xmin,ymin,rw,rh}=view.lockParams(s.t);
   world.hidden=false;world.style.transform='translate('+(xmin+rw*u/c.width).toFixed(2)+'px,'+(ymin+rh*v/c.height).toFixed(2)+'px)';
   world.title=title+' · Camera sightline only. Depth unknown.';world.setAttribute('aria-label',world.title)
  }
  for(const p of here[n]||[]){
   const focus=chosen===p,ir=c.id!==wp,row=p.frame.get(n),[,u,v]=row,x=sx*u,y=sy*v;
   if(!ir&&(chosen&&!focus||!chosen&&o.pathIndex!==-1&&(o.sootIndex||l||o.strip)))continue;
   const colour=p.kind==='strip'?'#f7d281':p.dir==='Down'?'#ffbb81':'#86f7e7';
   if(!ir||focus){
    g.beginPath();g.moveTo(x,y);
    for(let z=n-1;z>=n-(focus?20:9);--z){
     const last=p.frame.get(z);if(!last)break;
     let [,a,b,r,t]=last;
     if(ir){const q=INFRA.clips[p.clip].point[n];a=r+q[0];b=t+q[1]}
     else{
      const [ax,bx,tx,ty]=data.moves[n];a=ax*r-1.125*bx*t+tx;b=ax*t+bx*r/1.125+ty
     }
     g.lineTo(a*sx,b*sy)
    }
    line(colour,focus?1.6:1.1);
    g.beginPath();g.arc(x,y,(focus?8:5)*sc,0,Math.PI*2);line(colour,focus?1.8:1.35)
   }
   if(focus&&l?.frame!==n){badge(x,y,p.key,colour);target(u,v,p.key)}
   hit(count++,p,null,n,x,y)
  }
  if(!l&&o.pathIndex===-1&&c.id===wp){
   for(const v of flashes[n]||[]){
    const x=sx*v.u,y=sy*v.v;
    g.beginPath();g.rect(x-8,y-8,16,16);line('#ffde76',1.45);hit(count++,null,v,n,x,y)
   }
  }
  if(l?.frame===n){
   let x=sx*l.u,y=sy*l.v;
   g.beginPath();g.rect(x-10*sc,y-10*sc,20*sc,20*sc);line('#ffe397',2);
   badge(x,y,fName(l),'#ffe397');hit(count++,null,l,n,x,y);target(l.u,l.v,fName(l))
  }
  for(let j=count;j<pool.length;j++)pool[j].hidden=true;
  g.restore()
 }
 function page({act}){
  if(!highlighted){pk=active()||pk;pick=light()||pick}
  return '<div class="traceIntro"><div><h3>Moving points and light changes</h3><p>Follow a point in one recording. A ring in the matched view shows the same line of sight. Depth, identity and landing place remain unknown.</p></div>'+
   link('atlas.html','Open footage index','traceAtlas')+'</div>'+
   '<div class="studyActions three">'+act('Two-field descent',()=>run(paths[0],333,true),'WPIX · 40 samples','hot')+
   act('Second descent',()=>run(paths[1],215,true),'WPIX · 25 samples')+
   act('Infrared descent',()=>run(byKey.get('IR6D01'),176,true),'Tape 6 · 27 samples')+
   '</div><div class="tracePick"><label for="pathList">Track</label><select id="pathFilter" aria-label="Track group">'+
    Object.entries({all:'All 45',Down:'Down',Up:'Up',Across:'Across',Local:'Strip',Infrared:'Infrared'}).map(([v,k])=>option(v,k,v===kind)).join('')+
    '</select><select id="pathList"></select></div><div class="dayDatum" id="pathDetail"></div>'+
    '<div class="studyActions">'+act('Open track',()=>run(pk),'First observation · paused')+
    act('Loop at slow speed',()=>run(pk,pk.lo,true),'Replay measured frames','hot')+'</div>'+
    '<div class="tracePick"><label for="lightList">Light</label><select id="lightFilter" aria-label="Appearance group">'+
    Object.entries({all:'All 604',unpaired:'Unpaired 82',...data.contexts}).map(([v,k])=>option(v,k,v===mode)).join('')+
    '</select><select id="lightList"></select></div><div class="dayDatum" id="lightDetail"></div>'+
    '<div class="studyActions">'+act('Inspect frame',()=>show(pick),'Open the comparison at the peak','hot')+
    act('Show all WPIX marks',()=>go(34724,'match',.25,wp,327,false,{pathIndex:-1,strip:0}),'Circles for paths · squares for changes')+
    '</div><p class="quiet">Of 604 WPIX light changes, 468 are close to a moving point and 54 to the bright tip of a strip. A match requires a separation of at most 4.2 source pixels in the same frame. One point may pass many detections. The remaining 82 include orange areas and fine wall details. The counts screen for changes, not separate events.</p>'+
    '<div class="dayLinks">'+link('docs/motion.html','How to read the tracks')+link('data/wpix-moving-points.csv','2,936 samples')+link('data/wpix-light-changes.csv','604 changes')+link('atlas.html#clip=R6387','WPIX index')+'</div>'
 }
 function bind(){
  const sel=$('pathList'),f=$('pathFilter'),q=$('lightList'),e=$('lightFilter');
  const detail=$('pathDetail'),event=$('lightDetail');
  function describe(){
   const p=pk,c=recordings[p.clip],first=p.trace[0],last=p.trace.at(-1),shift=last.map((v,i)=>v-first[i]);
   const current=p.frame.get(selectedFrame)||first,lost=p.hi-p.lo+1-p.trace.length;
   let st=p.kind==='ir'?'Infraspection '+p.key[2]:p.kind==='fields'?'WPIX · fields checked':'WPIX';
   const label=p.kind==='ir'?'Relative to the patch':'Relative to the wall';
   detail.innerHTML='<b>'+p.key+' · '+st+'</b><p>'+esc(p.note)+'</p><div class="traceFacts">'+
    '<span>f '+p.lo+'–'+p.hi+' · '+((p.hi-p.lo)/c.rate).toFixed(2)+' s</span><span>'+p.trace.length+' samples · '+lost+' missing</span>'+
    '<span>'+label+' · Δx '+shift[3].toFixed(1)+' · Δy '+shift[4].toFixed(1)+' px</span></div>'+
    '<div class="traceMap"><canvas width="320" height="240" role="img" aria-label="Path in a camera-stabilised frame"></canvas><div><label for="traceFrame">Inspect a sample</label><output id="tracePos"></output><input id="traceFrame" type="range" aria-label="Sample number" min="0" max="'+(p.trace.length-1)+'"><button type="button" id="visitPoint">Show this frame</button></div></div>';
   let a=$('traceFrame'),ctx=detail.querySelector('canvas').getContext('2d');
   a.value=p.trace.indexOf(current);
   const draw=()=>{
    let row=p.trace[+a.value];
    $('tracePos').textContent='f '+row[0]+' · '+row[1].toFixed(1)+', '+row[2].toFixed(1)+' px';
    const xx=p.kind==='ir'?first[1]-first[3]:0,yy=p.kind==='ir'?first[2]-first[4]:0;
    const u=r=>(r[3]+xx)*320/720,v=r=>(r[4]+yy)/2;
    ctx.fillStyle='#173038';ctx.fillRect(0,0,320,240);ctx.strokeStyle='#2e4a52';ctx.lineWidth=1;
    for(let i=1;i<8;i++)for(let j=1;j<6;j++)ctx.strokeRect(i*40-40,j*40-40,40,40);
    ctx.strokeStyle='#9ff4db';ctx.lineWidth=2.7;ctx.beginPath();
    let prev=-2;
    for(const r of p.trace){
     if(r[0]===prev+1)ctx.lineTo(u(r),v(r));else ctx.moveTo(u(r),v(r));
     prev=r[0]
    }
    ctx.stroke();ctx.fillStyle='#fce2a0';
    for(const r of p.trace)ctx.fillRect(u(r)-1,v(r)-1,2,2);
    ctx.beginPath();ctx.arc(u(row),v(row),7,0,Math.PI*2);ctx.lineWidth=3;ctx.strokeStyle='#ffbb61';ctx.stroke()
   };
   a.oninput=draw;draw();
   $('visitPoint').onclick=()=>run(p,p.trace[+a.value][0],false,false)
  }
  function fill(){
   const a=paths.filter(p=>kind==='all'||p.dir===kind);
   if(!a.includes(pk))pk=a[0];
   sel.innerHTML=a.map(p=>option(p.key,p.key+' · '+p.dir+' · f '+p.lo+'–'+p.hi,pk===p)).join('');describe()
  }
  function describeLight(){
   const l=pick,detail=l.near?'Separation from '+l.near+' · '+l.distance.toFixed(2)+' px.':'No track sample within 4.2 px.';
   const wall=l.level==null?'Outside the working grid or camera interval.':'Sightline at the east wall near floor '+Math.floor(l.level)+', cover '+Math.round(l.cover)+'. This assumes wall depth.';
   event.innerHTML='<b>'+fName(l)+' · f '+l.frame+' · '+esc(data.contexts[l.context])+'</b><p>Image centre '+l.u.toFixed(1)+', '+l.v.toFixed(1)+' px. '+detail+' '+wall+
    '</p><div class="dayLinks">'+(l.near?'<button id="pointLink" type="button">Select '+l.near+'</button>':'')+link('atlas.html#row=R6387.'+l.ix,'Inspect seven frames')+'</div>';
   if(l.near)$('pointLink').onclick=()=>{pk=byKey.get(l.near);kind='all';f.value=kind;selectedFrame=l.frame;fill();sel.focus()}
  }
  function fillLight(){
   const ls=data.lights.filter(l=>mode==='all'||mode===l.context||mode==='unpaired'&&!l.near);
   if(!ls.includes(pick))pick=ls[0];
   q.innerHTML=ls.map(l=>option(l.ix,fName(l)+' · f '+l.frame+' · '+(l.near||data.contexts[l.context]),l===pick)).join('');describeLight()
  }
  sel.onchange=()=>{pk=byKey.get(sel.value);selectedFrame=null;describe()};
  f.onchange=()=>{kind=f.value;fill()};
  e.onchange=()=>{mode=e.value;fillLight()};
  q.onchange=()=>{pick=pulses.get(+q.value);describeLight()};
  fill();fillLight();
  if(highlighted==='light')q.focus();else if(highlighted==='path')sel.focus();
  highlighted=null
 }
 return {page,bind,jump,pulse,caption,draw,reset}
}
U.motionTools=motionTools
})(SiteStudy);
