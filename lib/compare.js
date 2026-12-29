/* The video shows a re-encoded ordinal window, with no motion interpolation.
   At low or negative rates the master clock requests individual source frames. */
((U)=>{
'use strict';
const {A1,A2,C1,C2,START,END,mn,mx,abs,clamp,hm,signed,mod,curve}=U;
const {$,all,esc,ico,icon,option,link,toast,popup,popupClose,dialog}=U.ui;
const puffWindow={U003:[60870,60888],L430:[295,308],R5214:[1870,1882]};
function puffLink(c,t){
 const fr=Math.round(sourceFrame(c,t)),range=puffWindow[c.id];
 if(!range)return null;
 return 'docs/east-puffs.html#'+c.id+(fr>=range[0]&&fr<=range[1]?'-'+fr:'')
}
const recordings=Object.fromEntries(CLIPS.map(c=>[c.id,c]));
const sourceFrame=(c,t)=>c.zero+(t-c.base)*c.rate;
const sourceTime=(c,n)=>c.base+(n-c.zero)/c.rate;
const imageCurves=Object.fromEntries(MATCHES.series.filter(q=>q.image).map(q=>[q.key,q.image]));
function trackedTarget(e,c,n){
 let a=imageCurves[e.key]?.[c.id];
 if(!a||n<a[0][0]||n>a.at(-1)[0])return null;
 return a.length===1?a[0].slice(1):curve(n,a)
}
const clipGroups={A:'North impact',B:'South impact',S:'South collapse',N:'North collapse',F:'Fires and lead-up',I:'Infrared · Infraspection',W:'WTC 7 · Late afternoon'};
const inRig=(rig,f)=>!!rig&&(rig.intervals||[rig.interval]).some(([a,b])=>f>=a&&f<=b);
const rigRanges=rig=>(rig.intervals||[rig.interval]).map(v=>v.join('–')).join(', ');
function groups(fn){
 let str='',used=new Set();
 for(let [anchor,heading] of Object.entries(clipGroups)){
  let list=CLIPS.filter(r=>anchor==='F'?!['A','B','S','N','7','I'].includes(r.anchor):r.anchor===(anchor==='W'?'7':anchor));
  if(list.length)str+=fn(list,heading)
 }
 return str
}
function compare(player){
 const {view,state:s}=player;
 let video=$('foot'),pane=$('compare'),choose=$('whichClip'),select=$('sourceSlider'),msg=$('clipMessage');
 let current=null,frame=null,shownFrame=-1,playing=false,pending=false,key='',last='',generation=0,markOn=true,blocked=false,seekPending=null;
 let frameElapsed=-1,ended=false;
 const ghost=$('ghost'),blend=$('imageMix'),mode=$('mixType'),amt=$('mixAmt'),readout=$('mixText');
 let how=0;
 function mixImage(){
  let rig=matched(),yes=current&&rig&&s.camera==='match'&&s.scene==='replay'&&msg.hidden;
  let covered=yes&&inRig(rig,frame);
  blend.hidden=!covered;
  let on=!!(how&&covered&&video.readyState>=2&&frame!=null&&abs(frame-shownFrame)<=1&&!video.seeking);
  $('world').classList.toggle('mixing',on);ghost.hidden=!on;
  if(!on)return;
  if(ghost.width!==current.width||ghost.height!==current.height){ghost.width=current.width;ghost.height=current.height}
  ghost.getContext('2d',{alpha:false}).drawImage(video,0,0,current.width,current.height);
  ghost.style.opacity=how===1?(+amt.value)/100:1;
  ghost.style.clipPath=how===2?'inset(0 '+(100-amt.value)+'% 0 0)':'none'
 }
 function setMode(value){
  how=mod(value,3);mode.textContent=['Blend','Blend →','Wipe →'][how];
  mode.title=['Show the fitted recording as a layer','Switch to a sliding wipe','Return to 3D only'][how];
  amt.hidden=readout.hidden=how===0;readout.textContent=amt.value+'%';
  mixImage();player.request()
 }
 mode.onclick=()=>setMode(how+1);
 amt.oninput=()=>{readout.textContent=amt.value+'%';mixImage()};
 amt.onpointerdown=()=>player.pause();
 function resize(){
  if(!current)return;
  let w=$('clipArea').clientWidth,h=$('clipArea').clientHeight;
  let rw=mn(w,h*current.sar),rh=mn(h,w/current.sar);
  let image=$('clipImage');image.style.width=rw+'px';image.style.height=rh+'px';
  image.style.left=((w-rw)*.5)+'px';image.style.top=((h-rh)*.5)+'px';
  let wr=$('world').getBoundingClientRect(),box=$('clipArea').getBoundingClientRect();
  let across=Math.abs(wr.top-pane.getBoundingClientRect().top)<16;
  view.fitBox(rw>1&&rh>1&&across?{w:rw,h:rh,cy:box.top-wr.top+h/2}:null);
  player.resizeCanvas($('clipMarks'),rw,rh);drawTarget();mixImage()
 }
 function drawTarget(){
  if(!current)return;
  let inspect=$('clipDetail'),key=s.selected?.key;
  inspect.hidden=!key||s.mode==='evidence';
  if(key&&inspect.dataset.key!==key){
   inspect.textContent=key+' · Info';inspect.title='Reopen '+key+' at the current time';
   inspect.dataset.key=key;inspect.onclick=()=>player.workspace('evidence',{key,fromMark:true,group:[]})
  }
  let c=$('clipMarks'),w=c.clientWidth,h=c.clientHeight,g=c.getContext('2d');
  g.clearRect(0,0,w,h);
  if(markOn&&current?.anchor==='I'&&shownFrame>=0){U.drawIR?.(current,shownFrame,g,w,h);U.guideImage?.(current,shownFrame,g,w,h)}
  if(markOn&&current?.id==='R6387'&&shownFrame>=0)U.wpStrip?.(player,shownFrame,g,w,h);
  player.motion?.draw(current,shownFrame,g,w,h,markOn);
  player.samples?.draw(current,shownFrame,g,w,h,markOn);
  U.southStudy.overlay(player,current,shownFrame,g,w,h,markOn);
  if(!markOn||!s.selected||shownFrame<0)return;
  let shot=(s.selected.shots||[]).find(q=>q.id===current.id);
  let m=trackedTarget(s.selected,current,shownFrame)||U.clipTarget?.(s.selected,current,shownFrame);
  if(!m&&!s.selected.mark&&shot&&abs(shownFrame-shot.f)<=3)m=[shot.x,shot.y,shot.r*.42];
  if(!m)return;
  let x=m[0]*w/current.width,y=m[1]*h/current.height,r=clamp((m[2]||17)*w/current.width,9,35);
  g.strokeStyle='#0f1e27d9';g.lineWidth=3.4;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
  g.strokeStyle='#ffe49e';g.lineWidth=1.6;g.stroke()
 }
 function matched(){
  let c=current;return c&&c.camera!=null?(U.cameras||SOUTH.cameras)[c.camera]:null
 }
 // Inspect the existing model at the image-registration cue. No image
 // is passed to the renderer. Restore hidden layers when leaving this view.
 const bend=$('wallBend');
 const veil=['clouds','trails','smoke','rollingDust','siteSmoke','puffs','fires','flash'];
 let prior=null;
 function markBend(){
  bend.hidden=current?.id!=='U004';
  bend.textContent=prior?'Restore layers':'Wall bend';
  bend.title=prior?'Return to the previous dust, smoke and fire settings':'Inspect the outer frame at f 34511 with the dust hidden';
  bend.setAttribute('aria-pressed',String(!!prior));
 }
 function releaseBend(){
  if(!prior)return;
  for(const key of prior)if(!player.app.opt[key])player.change(key,true);
  prior=null;markBend()
 }
 function seeBend(){
  if(current?.id!=='U004')return;
  if(prior){releaseBend();return}
  prior=veil.filter(key=>player.app.opt[key]);
  for(const key of prior)player.change(key,false);
  player.jump(sourceTime(current,34511));setMode(0);
  if(matched())player.camera('match',null,matched());
  markBend();toast('Estimated wall shape · dust hidden · f 34511')
 }
 bend.onclick=seeBend;
 const exposure=$('cameraTone');
 function refreshCurve(){
  exposure.hidden=!(current&&s.camera==='match'&&U.comparisonTone.can(current.id));
  const active=!!player.app.opt.recordingTone;
  exposure.classList.toggle('active',active);
  exposure.setAttribute('aria-pressed',String(active))
 }
 exposure.onclick=()=>{
  const active=!player.app.opt.recordingTone;
  player.change('recordingTone',active);refreshCurve();
  toast(active?'Model · approximate camera exposure':'Model · original lighting')
 };
 function matchButton(){
  refreshCurve();
  let rig=matched(),btn=$('lockClip');btn.hidden=!rig;
  btn.classList.toggle('active',s.camera==='match');
  btn.textContent=s.camera==='match'?'Free camera':'Match camera';mixImage()
 }
 function stop(){
  if(!video.paused)video.pause();playing=false;pending=false
 }
 function message(text,act=''){
  if(!text){msg.hidden=true;msg.dataset.what='';return}
  if(!msg.hidden&&text===msg.dataset.what)return;
  msg.hidden=false;msg.dataset.what=text;msg.innerHTML=esc(text)+(act?'<button id="backToClip">'+esc(act)+'</button>':'');
  if(act)$('backToClip').onclick=()=>player.jump(clamp(s.t,current.start,current.end))
 }
 function open(code,n=null,seek=true,fit=true){
  let c=recordings[code];if(!c)return;
  popupClose();if(s.scene!=='replay')player.closeWorkspace();
  player.pause();
  if(seek&&innerWidth<845&&s.mode!=='replay'&&player.desk)player.desk.collapsePanel();
  if(c!==current){
   if(current){player.motion?.reset();player.samples?.reset()}
   releaseBend();stop();generation++;current=c;s.source=c.id;last='';blocked=false;shownFrame=-1;seekPending=null;ended=false;
   video.muted=true;video.src=c.url;video.preload='auto';video.load();
   choose.value=c.id;select.min=c.lo;select.max=c.hi;select.step=1
  }
  const study=$('wallPuffs');
  study.hidden=!puffWindow[c.id];
  if(!study.hidden)study.href=puffLink(c,s.t);
  markBend();pane.hidden=false;$('studio').classList.add('comparing');$('clipMenu').classList.add('active');
  let cam=matched();if(cam&&fit&&!cam.infra)player.camera('match',null,cam);else if(s.camera==='match')player.camera('director');
  if(c.anchor==='I'&&fit&&!U.isInfraView?.(s.camera))player.camera('irContext');
  matchButton();
  if(seek){
   if(c.anchor==='I'&&n==null&&(s.t<c.start||s.t>c.end))n=c.id==='R3154'?62:191;
   if(n!=null)player.jump(sourceTime(c,clamp(n,c.lo,c.hi)));
   else if(s.t<c.start||s.t>c.end)player.jump(clamp(c.base,c.start,c.end))
  }
  player.rescale();player.request()
 }
 function close(){
  if(!current)return;
  player.samples?.reset();player.motion?.reset();releaseBend();stop();generation++;current=null;s.source=null;view.fitBox(null);mixImage();seekPending=null;video.removeAttribute('src');video.load();
  if(s.camera==='match')player.camera('director');
  pane.hidden=true;$('studio').classList.remove('comparing');$('clipMenu').classList.remove('active');player.rescale()
 }
 function step(dir){
  if(!current){toast('Choose a source under Footage first.');return}
  player.pause();let c=current,n=clamp(Math.round(sourceFrame(c,s.t))+dir,c.lo,c.hi);
  player.jump(sourceTime(c,n));player.request()
 }
 function frameTag(n){
  if(!current)return;
  if(n<current.lo||n>current.hi)return;
  let desc=current.id+'  ·  f '+n+'  /  '+current.hi;
  if(current.anchor==='I')desc+=' · IR '+U.irClock(current.id,n);
  if($('clipPosition').textContent!==desc)$('clipPosition').textContent=desc;
  if(!handling)select.value=n;
  $('prevFrame').disabled=n<=current.lo;$('nextFrame').disabled=n>=current.hi
 }
 function seekVideo(sec){
  if(video.readyState<1){seekPending=sec;return}
  if(video.seeking){seekPending=sec;return}
  seekPending=null;
  if(abs(video.currentTime-sec)>1e-5)video.currentTime=sec
 }
 let gen=0;
 function sync(){
  if(!current)return;
  let c=current,n=sourceFrame(c,s.t),f=clamp(Math.round(n),c.lo,c.hi);
  if(!Number.isFinite(n))return;
  frame=f;frameTag(f);if(exposure.getAttribute('aria-pressed')!==String(!!player.app.opt.recordingTone))refreshCurve();
  let inside=n>=c.lo-.5&&n<=c.hi+.5;
  if(!inside){
   stop();message('This recording covers '+hm(c.start,true)+' – '+hm(c.end,true)+' EDT.','Return to excerpt');mixImage();
   return
  }
  if(video.error){message('This video cannot be decoded here. Try a browser with H.264 playback.');return}
  message('');
  let sec=(f-c.lo+.365)/c.rate;
  let live=s.playing&&s.speed>=.25&&s.speed<=(c.id==='U002'?8:3)&&!s.reverse&&!blocked;
  if(live){
   if(!pending&&video.paused){
    if(!playing)seekVideo(sec);
    video.playbackRate=s.speed;pending=true;
    let g=generation;video.play().then(()=>{if(g===generation){pending=false;playing=true}}).catch(e=>{if(g===generation){pending=false;if(e.name!=='AbortError')blocked=true}})
   }else{
    if(video.playbackRate!==s.speed)video.playbackRate=s.speed;
    if(abs(video.currentTime-sec)>mx(.092,1.6/c.rate)&&!video.seeking&&video.readyState>=2)seekVideo(sec)
   }
  }else{
   if(!video.paused||playing)stop();
   if(video.readyState<1||Math.floor(video.currentTime*c.rate+.0001)+c.lo!==f||video.seeking&&last!==sec)seekVideo(sec)
  }
  let rig=matched();
  let label='±'+(c.err??'?')+' s est. · '+Number(c.rate.toFixed(3))+' fps';
  if(c.anchor==='I'){
   let q=U.irReadout(c.id,f);
   label='EDT ±'+c.err+' s · '+(q?'Display '+q[2]+' '+q[3]:'relative signal')
  }
  if(rig&&s.camera==='match'){
   let [lo,hi]=rig.interval;
   if(rig.infra)label=U.irGrade(c.id,f)+(U.irReadout(c.id,f)?' · '+U.irReadout(c.id,f)[3]:' · ±15 s');
   else label=inRig(rig,f)?'Fitted view · ±'+c.err+' s':f>=lo&&f<=hi?'Pan · no camera fit here':'Outside camera fit · f '+lo+'–'+hi;
  }
  if($('alignLabel').textContent!==label)$('alignLabel').textContent=label;
  if(video.readyState>=2&&!video.seeking)shownFrame=clamp(Math.floor(video.currentTime*c.rate+.0001)+c.lo,c.lo,c.hi);
  const puffs=puffLink(c,s.t);
  if(puffs&&$('wallPuffs').getAttribute('href')!==puffs)$('wallPuffs').setAttribute('href',puffs);
  drawTarget();mixImage();last=sec
 }
 function notes(){
  let c=current;if(!c)return;
  let rig=matched(),extra=rig?'<p>The image registration is intended for frames '+rigRanges(rig)+'. The outline in the reconstruction bounds the original picture. There may be changes of zoom or framing outside this interval.</p>':'<p>This clip has an estimated time alignment. The 3D camera is independent.</p>';
  if(puffWindow[c.id])extra+='<h3>South Tower · East wall</h3><p>Two small puffs appear about one floor apart. The upper outline is near floors 70–71, the lower near 69–70. Only part of each opening is visible.</p><p>'+link(puffLink(c,s.t),'Compare the moving edges frame by frame')+' · '+link('data/east-puffs.csv','Measurements')+'</p>';
  if(c.id==='U004')extra+='<h3>Outer frame · South Tower</h3><p>Choose Wall bend to pause at f 34511, about 3.17 seconds after the model onset. This is the closest background match to an engineering illustration from October 2002. The recording largely hides the lower joint. The bend and release of individual panels are estimates.</p><p>'+link('docs/south-frame.html','See how the reference was aligned')+'</p>';
  if(c.id==='R6387')extra+='<p>The east wall is aligned over 816 frames. The root mean square residual on the 18 grid intersections used in the fit is 0.97 pixels. The marked strip tracks a vertical brightness change. Neither soot density nor temperature can be obtained from that contrast.</p><p>'+link('docs/soot.html','Façade study')+' · '+link('data/wpix-landmarks.csv','Landmarks')+' · '+link('data/wpix-pan.csv','Pan')+'</p>';
  if(c.anchor==='I')extra='<p>Camera follow uses an estimated viewpoint for '+IRGUIDE.clips[c.id].indices.length+' frames. The lower patch itself anchors parts of the sequence. The two upper views use the bright edge on the east wall as a reference. In the gaps the view can move between positions but no colours are projected.</p><p>'+link('data/infrared-camera.csv','Frame references')+' · '+link('data/infrared-wtc2.csv','South Tower signal')+'</p><p>The printed scale runs from 15 to 120 °C. It clips at the high end. The colours describe the displayed signal only. The principal bright area, a lower patch and isolated moving points need separate interpretation.</p><p>'+link('docs/infrared.html','Infrared study')+' · '+link('data/infrared-patch.csv','Tracked positions')+'</p>';
  if(c.anchor==='7'){
   if(rig)extra+='<p>'+esc(c.id==='L466'?'The static view uses nine landmarks. Their root mean square error is 1.67 pixels.':'The skyline camera uses eight landmarks with a root mean square error of 1.58 pixels. The pan follows background features over 1,536 frames.')+' These figures are residuals on the landmarks used in the fit. They do not bound errors elsewhere in 3D.</p><p>'+link('data/seven-camera.csv','Landmarks')+' · '+link('data/seven-pan.csv','Pan')+' · '+link('data/seven-edge-traces.csv','Edge tracks')+'</p>';
   extra+='<p>'+link('docs/afternoon.html','WTC 7 and site smoke')+'</p>';
  }
  const masks={"R4626":[5835],"R4627":[3678,5746],"R4628a":[2658],"R6387":[147,417,567,801],"R5214":[1292,1772,1821,1892,1982,2132],"U003":[59905,60339,60660,61014],"L430":[141,237,330,381],"U001":[766,889,1012,1085,1162,1281],"L419":[39,165],"L462":[335],"R2142":[6132,6352,6465,6567,6698,6821,6989],"L466":[154,245,334,394]};
  if(U.comparisonTone.can(c.id))extra+='<p>Exposure adjusts the brightness and colour of the reconstructed image to approximate the recording. The source and the 3D cloud stay unchanged. The outline and motion checks use the original lighting.</p>';
  const views=masks[c.id];
  if(views){
   const i=sourceFrame(c,s.t);
   const n=views.reduce((x,y)=>Math.abs(x-i)<=Math.abs(y-i)?x:y);
   extra+='<p>'+link('docs/smoke-motion.html#'+c.id+'-'+n,'Compare smoke outlines · frame '+n)+'</p>'
  }
  if(rig?.notes)extra+='<p>'+esc(rig.notes)+'</p><p>'+link('data/camera-controls.csv','Control points')+' · '+link('data/camera-poses.csv','Camera poses')+'</p>';
  dialog(c.title,'<p>'+esc(c.notes)+'</p>'+extra+'<table>'+[
   ['Recording',c.id+' · '+c.view],['Collection',c.id==='U004'?'NIST · Release 27, G26D148':c.clip[0]==='R'?'NIST Cumulus Video · Release 14':c.clip[0]==='U'?'Additional camera transfer':c.clip[0]==='V'?'Earlier study':'Additional sources'],['Source raster',c.width+' × '+c.height],['Displayed aspect',c.sar.toFixed(3)],['Window',c.lo+'–'+c.hi+' of '+c.count+' decoded frames'],['Event time',hm(c.start,true)+' – '+hm(c.end,true)+' EDT'],['Clock anchor','f '+c.zero+' = '+hm(c.base,true)+' EDT'],['Timing allowance','±'+c.err+' s, approximate'],['Encoded frame rate',c.encoded.toFixed(5)],['Study frame rate',c.rate.toFixed(5)],['Non-increasing source timestamps',c.nonmono]
   ].map(([a,b])=>'<tr><td>'+a+'</td><td>'+esc(b)+'</td></tr>').join('')+'</table><h3>Source file name</h3><p class="mono">'+esc(c.path)+'</p><p>Frame numbers start at 0 in decoded picture order. The silent H.264 excerpt preserves that order. During playback the video may briefly trail the model. Pause and step for a frame comparison.</p><p>'+link(c.url,'Open excerpt')+' · '+link('data/source-map.csv','Source table')+'</p>')
 }
 function menu(){
  let txt='<h3>Compare a recording</h3><p>Pick a view to line it up with the replay. A fitted camera is available for clips marked ◇.</p>';
  let item=c=>'<button class="'+(current===c?'active':'')+'" data-clip="'+esc(c.id)+'"><span>'+esc(c.title)+(c.camera!=null?' ◇':'')+'</span><small>'+esc(c.id)+'</small></button>';
  if(current)txt+='<button id="optClose" class="primary">Close comparison</button><hr>';
  let now=CLIPS.filter(q=>s.t>=q.start&&s.t<=q.end);
  if(now.length)txt+='<h3>At this time</h3><div class="list">'+now.map(item).join('')+'</div><hr>';
  txt+=groups((rows,heading)=>'<h3>'+heading+'</h3><div class="list">'+rows.map(item).join('')+'</div>');
  popup('clipMenu',txt,el=>{
   all('[data-clip]',el).forEach(b=>b.onclick=()=>open(b.dataset.clip));
   if($('optClose'))$('optClose').onclick=()=>{popupClose();close()}
  },360)
 }
 choose.innerHTML=groups((rows,h)=>'<optgroup label="'+esc(h)+'">'+rows.map(c=>option(c.id,c.title+' · '+c.id)).join('')+'</optgroup>');
 choose.onchange=()=>open(choose.value);
 U.southStudy.bindVideo(player);
 $('clipClose').onclick=close;$('clipNotes').onclick=notes;
 $('lockClip').onclick=()=>{
  if(s.camera==='match'){view.zoom(1);player.camera('custom')}
  else if(matched())player.camera('match',null,matched());
  matchButton()
 };
 $('prevFrame').onclick=()=>step(-1);$('nextFrame').onclick=()=>step(1);
 $('overlay').classList.add('active');
 $('overlay').onclick=()=>{markOn=!markOn;$('overlay').classList.toggle('active',markOn);drawTarget();player.request()};
 let handling=false;
 select.onpointerdown=()=>{player.pause();handling=true};select.onpointerup=select.onchange=select.onpointercancel=()=>handling=false;
 select.oninput=()=>{if(current)player.jump(sourceTime(current,+select.value))};
 video.addEventListener('loadedmetadata',()=>{if(current){resize();sync();player.request()}});
 // A new clip paused on its first picture has no seek event.
 video.addEventListener('loadeddata',()=>{if(current&&!video.seeking)player.request()});
 video.addEventListener('seeked',()=>{
  if(!current)return;
  if(seekPending!==null){let sec=seekPending;seekPending=null;seekVideo(sec)}
  if(video.seeking)return;
  shownFrame=clamp(Math.floor(video.currentTime*current.rate+.0001)+current.lo,current.lo,current.hi);
  drawTarget();mixImage();if(current.id==='R6387'&&!s.playing)player.request()
 });
 video.addEventListener('error',()=>{if(current)sync()});
 new ResizeObserver(resize).observe($('clipArea'));
 return {open,close,stop,resize,seeBend,matchButton,menu,notes,sync,step,get current(){return current},get displayed(){return shownFrame}}
}
Object.assign(U,{recordings,sourceFrame,sourceTime,compare});
})(SiteStudy);
