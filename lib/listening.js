/* Replay recordings. Keep the street comparison on its own editorial clock,
   outside the list of source-to-model alignments. */
(function(U){
'use strict';
const keyed=['S','P','W'];
const time=(t,h=true)=>{
 const n=Math.round(t*100);
 const pad=v=>String(v).padStart(2,'0');
 return (h?pad(Math.floor(n/360000))+':':'')+pad(Math.floor(n/6000)%60)+':'+pad(Math.floor(n/100)%60)+'.'+pad(n%100);
};
function plan(index){
 const windows=keyed.flatMap(k=>index[k].ranges.map(([wall,from,to])=>{
  if(!Number.isFinite(wall)||from>=to)throw Error('Check recording clocks');
  return {k,wall,from,to,end:wall+(to-from)};
 })).sort((a,b)=>a.wall-b.wall);
 const cues=Object.values(index).flatMap(r=>r.marks);
 // Same cut as the full film. The two street clips have no event time.
 const cut=10*3600+54*60+30;
 const comparison=[['C',.18],['M',5.10]].map(([k,offset])=>{
  const [wall,from,to]=index[k].ranges[0],slot=cut+offset;
  if(wall!==null||from>=to)throw Error('Check street clip timing');
  return {k,slot,wall,from,to,end:slot+(to-from)};
 });
 const interlude=t=>Number.isFinite(t)&&t>=cut-8&&t<cut+10;
 return {
  windows,cues,cut,interlude,comparison,
  compareAt(t){
   if(!interlude(t))return null;
   const w=comparison.find(v=>t>=v.slot&&t<v.end);
   return w?{...w,pos:w.from+(t-w.slot)}:null;
  },
  find:id=>cues.find(c=>c.id===id),
  at(t){
   if(!Number.isFinite(t))return null;
   const w=windows.find(v=>t>=v.wall&&t<v.end);
   return w?{...w,pos:w.from+(t-w.wall)}:null;
  },
  next:t=>windows.find(w=>t<w.wall),
  entry(q){
   if(!Number.isFinite(q?.t))return null;
   const w=windows.find(v=>v.k===q.key&&q.src>=v.from&&q.src<v.to);
   return w?Math.max(w.wall,q.t-1.6):null;
  }
 };
}
U.soundPlan=plan;
const encoded=new Map();
U.soundAsset=(tag,b64)=>encoded.set(tag,b64);
U.listen=function(player){
 const index=U.boomIndex, P=plan(index), s=player.state, offline=!!player.audioOnly;
 const $=id=>document.getElementById(id);
 const el=(tag,attr={},label,where)=>{
  const b=document.createElement(tag);
  for(const k of Object.keys(attr))b.setAttribute(k,attr[k]);
  if(label!=null)b.textContent=label;
  if(where)where.append(b);
  return b;
 };
 const ctrl=(where,txt,fn,props={})=>{
  const b=el('button',{type:'button',...props},txt,where);
  b.addEventListener('click',fn);return b;
 };
 const href=(where,txt,url)=>el('a',{href:url,target:'_blank',rel:'noopener noreferrer'},txt+' ↗',where);
 const btn=$('listenToggle'), panel=$('listenPanel'), readout=$('listenStatus'), tabs=$('listenTabs'), list=$('listenList');
 const bar=$('listenGain'), audioMute=$('listenMute'), head=$('listenHead'), start=$('listenStart');
 const art=$('listenWaves'), ctx2=art.getContext('2d'), detail=$('listenNote'), clock=$('listenTime');
 const cursor=$('listenCursor'), variants=$('listenModes');
 let selected='S', chosen='', version='one', armed=false, muted=false, lastPaint=-1, showing='', direct=null;
 const notice=$('listenInterlude'), nowNote=$('listenNow'), skipButton=$('listenSkip'), stopClip=$('listenStop');
 let waiting=null,chain=0,skipPair=false,lastScene='',lastStop='';
 let context=null,gain=null,playing=null,activeTag='',currentLine='',error='',inFlight='',wasOn=false;
 const loads=new Map(), buffers=new Map(), rows=new Map(), volumes=new Map(), buttons=new Map();
 const sampleTags={one:'One octave',listen:'Filtered only'};
 const names={S:'South',P:'North',W:'WTC 7',C:'Streets'};
 function message(text){
  if(currentLine===text)return;
  currentLine=text;readout.textContent=text;
 }
 function open(isOpen,focus=false){
  if(offline)return;
  panel.hidden=!isOpen;btn.setAttribute('aria-expanded',String(isOpen));
  if(focus)(isOpen?$('listenClose'):btn).focus({preventScroll:true});
  if(!isOpen&&direct){direct=null;stop()}
  if(!isOpen){waiting=null;chosen=''}
  if(isOpen){
   const match=P.at(s.t)||(!offline&&P.compareAt(s.t));
   if(!chosen&&!direct){
    if(match&&match.k!==selected)select(match.k);
    else if(!match&&s.t>=index.C.w[0]&&s.t<index.M.w[1])select('C');
   }
   paint(true);
  }
  sync();
 }
 function setting(){
  bar.setAttribute('aria-valuetext',bar.value+'%');
  const silent=muted||bar.valueAsNumber===0;
  if(gain)gain.gain.setTargetAtTime(silent?0:bar.valueAsNumber/100,context.currentTime,.011);
  audioMute.setAttribute('aria-pressed',String(silent));
  audioMute.textContent=silent?'Unmute':'Mute';
  if(btn){btn.classList.toggle('silent',silent);btn.title=silent?'Recorded booms · muted':'Recorded booms · sound and timing'}
 }
 function arm(){
  if(muted||bar.valueAsNumber===0)return;
  try{
   if(!context){
    const Audio=window.AudioContext||window.webkitAudioContext;
    context=new Audio({latencyHint:'playback'});gain=context.createGain();
    gain.connect(context.destination);gain.gain.value=bar.valueAsNumber/100;
   }
   armed=true;
   if(context.state!=='running')context.resume().then(sync).catch(()=>{armed=false;message('Select a marker to enable audio.')});
  }catch(e){armed=false;message('Audio unavailable in this browser.')}
 }
 function getBuffer(k,v){
  const tag=k+'-'+v;
  if(buffers.has(tag))return Promise.resolve(buffers.get(tag));
  if(loads.has(tag))return loads.get(tag);
  const need=new Promise((resolve,reject)=>{
   if(encoded.has(tag))return resolve();
   if(offline)return reject(Error('Missing clip'));
   const script=el('script',{src:'data/'+index[k].assets[v]});
   script.onload=()=>{script.remove();encoded.has(tag)?resolve():reject(Error('Missing clip'))};
   script.onerror=()=>{script.remove();reject(Error('Network error'))};
   document.head.append(script);
  }).then(async()=>{
   const raw=atob(encoded.get(tag)), bytes=new Uint8Array(raw.length);
   for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j);
   const data=await context.decodeAudioData(bytes.buffer);
   // The release files are gapless 24 kHz LAME. Some decoders leave
   // the 1,105 encoder-delay samples and final padding in the buffer.
   const extra=data.duration-index[k].duration;
   if(extra<-.003||extra>.096)throw Error('Invalid clip duration');
   const delay=extra>.044?1105/24000+(extra>.0701 ? .024 : 0):0;
   buffers.set(tag,{data,delay});
   if(!offline)encoded.delete(tag);
   // Hold the current pair for comparison plus the most recent other clip.
   while(buffers.size>3){
    const key=[...buffers.keys()].find(x=>x[0]!==k&&x!==activeTag);
    if(!key)break;
    buffers.delete(key);
   }
   return data;
  }).catch(e=>{
   // On a failed decode, a second attempt should fetch a fresh copy.
   if(!offline)encoded.delete(tag);
   throw e;
  }).finally(()=>loads.delete(tag));
  loads.set(tag,need);return need;
 }
 function stop(){
  if(playing){
   const previous=playing;playing=null;
   previous.node.onended=null;
   try{previous.node.stop()}catch(e){}
   previous.node.disconnect();
  }
  activeTag='';
  if(wasOn){btn?.classList.remove('hearing');wasOn=false}
 }
 function fileTime(){
  return direct?(direct.pos+(direct.anchor===null?0:Math.max(0,context.currentTime-direct.anchor))):null;
 }
 function source(){
  if(direct){
   if(s.playing||s.t!==direct.hold||s.scene!=='replay'){direct=null;return null}
   const {k}=direct,pos=fileTime(),to=index[k].ranges[0][2];
   if(pos>=to){direct=null;return null}
   return {k,pos,to,from:index[k].fileStart,wall:null};
  }
  if(s.scene!=='replay'||!s.playing||s.reverse||s.speed!==1)return null;
  return P.at(s.t)||(!offline&&!skipPair?P.compareAt(s.t):null);
 }
 function drawWave(k){
  const r=index[k], data=r.power;
  if(!volumes.has(k))volumes.set(k,Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
  const x=volumes.get(k),w=art.width,h=art.height;
  ctx2.clearRect(0,0,w,h);ctx2.fillStyle='#79aea9';
  const count=w/5;
  for(let i=0;i<count;i++){
   const a=Math.floor(i*x.length/count), b=Math.max(a+1,Math.floor((i+1)*x.length/count));
   let v=0;for(let j=a;j<b;j++)v=Math.max(v,x[j]);
   const y=Math.max(3,v/255*(h-12));
   ctx2.fillRect(i*5,(h-y)/2,3,y);
  }
  for(const m of r.marks){
   ctx2.fillStyle='#ffd18c';ctx2.fillRect(Math.round(w*(m.src-r.fileStart)/r.duration),0,3,h);
  }
 }
 function paint(force=false,q=null){
  if(panel.hidden)return;
  const now=performance.now();if(!force&&now-lastPaint<55)return;
  lastPaint=now;
  q=q||source()||P.at(s.t);
  const has=q&&q.k===selected,r=index[selected],chosenMark=P.find(chosen);
  const pos=has?q.pos:chosenMark?.key===selected?chosenMark.src:r.fileStart;
  clock.textContent=(has&&q.wall!==null?time(s.t)+' EDT   ·   ':'')+'Clip '+time(pos,false);
  cursor.style.left=(Math.min(1,Math.max(0,(pos-r.fileStart)/r.duration))*100)+'%';
  const highlight=has?(r.marks.find(m=>Math.abs(pos-m.src)<.30)?.id||(!s.playing?chosen:'')):chosen;
  if(showing!==highlight){
   rows.get(showing)?.classList.remove('sounding');rows.get(highlight)?.classList.add('sounding');showing=highlight;
  }
  if(offline&&player.progress)player.progress(q);
 }
 function editorial(q){
  if(offline)return;
  if(!P.interlude(s.t))skipPair=false;
  const active=P.interlude(s.t)&&!skipPair&&!direct&&s.scene==='replay'&&s.playing&&
   !s.reverse&&s.speed===1&&!muted&&+bar.value>0&&armed&&!document.hidden;
  const scene=!active?'':s.t<P.cut?'Next · Two street recordings':s.t<P.cut+5?'1 of 2 · Broadway at Fulton Street':'2 of 2 · Murray Street at West Broadway';
  if(scene!==lastScene){
   lastScene=scene;
   notice.hidden=nowNote.hidden=!scene;
   $('listenScene').textContent=scene;
   nowNote.textContent=scene?scene+' · Recording time unknown':'';
  }
  const action=direct?'Stop clip':active?'Skip audio':'';
  if(action!==lastStop){
   lastStop=action;
   stopClip.textContent=action;
  }
  if(!panel.hidden){
   const hide=!action||!street(selected);
   if(stopClip.hidden!==hide)stopClip.hidden=hide;
   if(active&&street(selected)&&q?.slot&&q.k!==selected){
    selected=q.k;showing='';chosen='';drawWave(q.k);
    rows.forEach(b=>b.classList.remove('sounding'));
   }
  }
 }
 function sync(){
  if(waiting){
   if(s.t!==waiting.t||s.playing||document.hidden||muted||s.speed!==1||s.reverse||version!==waiting.version||s.scene!=='replay')waiting=null;
   else return;
  }
  if(!armed&&panel.hidden)return;
  const q=source();
  editorial(q);
  if(btn){
   const nearby=!q&&s.t>=index.C.w[0]&&s.t<index.M.w[1]&&s.scene==='replay';
   if(nearby!==btn.classList.contains('streets'))btn.classList.toggle('streets',nearby);
  }
  // Give the second street clip time to decode during the first one.
  if(armed&&s.playing&&s.speed===1&&!s.reverse&&!document.hidden&&s.scene==='replay'&&!muted&&+bar.value){
   const warm=k=>{
    const at=k+'-'+version;
    if(!buffers.has(at)&&!loads.has(at)&&error!==at)getBuffer(k,version).catch(()=>{error=at});
   };
   if(!offline&&!skipPair&&P.interlude(s.t)){
    for(const c of P.comparison)if(s.t<c.slot)warm(c.k);
   }else if(!q){
    const upcoming=P.next(s.t);
    if(upcoming&&upcoming.wall-s.t<8)warm(upcoming.k);
   }
  }
  const blocked=document.hidden||!armed||!context||context.state!=='running'||muted||bar.valueAsNumber===0;
  if(!q||blocked){
   stop();
   if(!panel.hidden){
    const range=index[selected].ranges;
    const gap=selected==='W'&&s.t>=range[0][0]&&s.t<P.windows.at(-1).end&&!P.at(s.t);
    let status='Choose a recording or a marker';
    if(muted||bar.valueAsNumber===0)status='Muted';
    else if(s.playing&&(s.speed!==1||s.reverse))status='Sound plays forward at 1×';
    else if(gap)status='Gap in the recording';
    else if(lastScene)status=s.t<P.cut?'Street comparison coming up':'Between recordings';
    else if(skipPair&&P.interlude(s.t))status='Comparison skipped';
    else if(street(selected))status=offline?'Listen on each clip’s clock':'Select a clip or play both in Replay';
    else if(s.playing&&armed)status='Outside recording times';
    message(status);
    paint(false,q);
   }
   return;
  }
  const tag=q.k+'-'+version;
  if(error===tag){
   stop();
   if(direct){direct=null;message('Couldn’t load this recording. Select the clip to retry.')}
   else message('Couldn’t load this recording. Select a marker to retry.');
   return;
  }
  if(!buffers.has(tag)){
   stop();message('Loading '+index[q.k].title+'…');
   if(inFlight!==tag){
    inFlight=tag;
    getBuffer(q.k,version).then(()=>{
     if(inFlight===tag)inFlight='';
     if(player.refresh)player.refresh();
     sync();
    }).catch(()=>{if(inFlight===tag)inFlight='';error=tag;sync()});
   }
   return;
  }
  const now=context.currentTime;
  if(!playing||activeTag!==tag||q.from!==playing.from||Math.abs((now-playing.when)+playing.pos-q.pos)>.090){
   stop();
   const {data:buf,delay}=buffers.get(tag),offset=q.pos-index[q.k].fileStart+delay,duration=Math.min(q.to-q.pos,buf.duration-offset);
   if(duration<.001||offset<0)return;
   const node=context.createBufferSource();node.buffer=buf;node.connect(gain);
   const when=context.currentTime;
   playing={node,when,pos:q.pos,from:q.from};activeTag=tag;
   if(direct){direct.pos=q.pos;direct.anchor=when}
   node.onended=()=>{if(playing?.node===node){if(direct)direct=null;stop();paint(true);sync()}};
   // A duration guard prevents audio crossing a gap even on a stalled GPU.
   node.start(when,offset,duration);
   btn?.classList.add('hearing');wasOn=true;
  }
  if(!panel.hidden){message(index[q.k].title+' · '+sampleTags[version]);paint(false,q)}

 }
 function street(k){return k==='C'||k==='M'}
 function ensure(){
  muted=false;error='';
  if(+bar.value===0)bar.value=75;
  setting();arm();
 }
 function begin(k,id=''){
  const r=index[k],m=P.find(id);
  if(!r||m&&m.key!==k)return;
  waiting=null;direct=null;stop();player.pause();ensure();
  if(k!==selected)select(k);
  chosen=id;showing='';rows.forEach(b=>b.classList.remove('sounding'));
  if(street(k)){
   if(!armed)return;
   // Never jump the simulation clock for an undated street recording.
   direct={k,pos:r.fileStart,hold:s.t,anchor:null};
   const serial=++chain;
   function tick(){if(!direct||direct.k!==k||serial!==chain)return;sync();if(direct)requestAnimationFrame(tick)}
   tick();
  }else{
   player.setLoop(null,null,false);
   if(s.reverse)player.reverse();
   player.changeSpeed(1);
   player.jump(m?P.entry(m):r.ranges[0][0]);
   if(!armed)return;
   if(buffers.has(k+'-'+version))player.play();
   else{
    // Seek first. Hold the cue until the clip is decoded so the very first
    // pulse is audible on a cold cache, even over a slow connection.
    const task={t:s.t,version};
    waiting=task;message('Loading '+r.title+'…');paint(true);
    getBuffer(k,version).then(()=>{
     if(waiting!==task)return;
     waiting=null;
     if(s.t===task.t&&!document.hidden&&!muted&&s.scene==='replay'&&!s.playing&&s.speed===1&&!s.reverse&&version===task.version)player.play();
    }).catch(()=>{if(waiting===task){waiting=null;message('Couldn’t load this clip. Please try again.')}});
   }
  }
  paint(true);sync();
 }
 function chooseVersion(id){
  if(!sampleTags[id]||id===version)return;
  const current=direct?.k,resumeCue=waiting&&s.t===waiting.t&&!s.playing;
  version=id;error='';
  for(const [k,b]of buttons)b.setAttribute('aria-pressed',String(k===version));
  stop();
  if(current){begin(current,current+'01');return}
  if(resumeCue){begin(selected,chosen);return}
  arm();sync();
 }
 function select(k){
  if(!index[k])return;
  waiting=null;
  if(direct){direct=null;stop()}
  selected=k;chosen='';showing='';rows.clear();
  const streets=street(k),info=index[k];
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.key===(streets?'C':k)));
  head.textContent=streets?'Two street recordings':info.title;
  list.replaceChildren();detail.replaceChildren();drawWave(k);
  start.textContent=streets?'Play in Replay':'Play from lead-up';
  start.hidden=streets&&offline;
  $('listenLabels').hidden=streets;
  $('listenStop').hidden=!streets;
  $('listenMap').hidden=!streets;
  if(streets){
   for(const key of ['C','M']){
    const r=index[key], mark=r.marks[0];
    const b=ctrl(list,'',()=>begin(key,mark.id),{class:'listenStreet','aria-label':'Play '+r.title});
    el('b',{},key==='C'?'01':'02',b);el('span',{},r.title,b);el('small',{},r.name,b);
    el('span',{class:'listenWhen'},r.window+' AM est.',b);el('strong',{},'▶',b);
    rows.set(mark.id,b);
   }
   if(!offline)el('p',{},'The comparison plays at 10:54:30 in the model. This is an editing choice. The recording times are unknown. Select a clip to pause the model and listen separately.',detail);
   el('p',{},'The two camera areas are approximate. The clock estimates overlap. We can’t tell whether both cameras picked up the same sound.',detail);
   for(const key of ['C','M']){
    const r=index[key], p=el('p',{},null,detail);
    el('b',{},r.title+' · ',p);el('span',{},r.desc+' ',p);
    href(p,key==='C'?'Chapel pan':'At 8:23',r.urls[0]);href(p,key==='C'?'At 1:07':'Second copy',r.urls[1]);href(p,'Time estimate',r.windowSource);
    if(r.alternate)href(p,'Later estimate',r.alternate);
   }
  }else{
   for(const m of info.marks){
    const offset=(m.offset>=0?'+':'−')+Math.abs(m.offset).toFixed(2)+' s';
    const b=ctrl(list,'',()=>begin(k,m.id),{class:'listenMark','aria-label':'Play '+m.id+' at '+time(m.t)+' EDT'});
    el('b',{},'▶  '+m.id,b);el('span',{},time(m.t),b);el('span',{},offset,b);rows.set(m.id,b);
   }
   el('p',{},'911 Eyewitness · Times follow the replay alignment. Each marker starts up to 1.6 seconds before a peak. The last column measures time from collapse onset.',detail);
   if(k==='W')el('p',{},'This recording is cut in several places. Gaps play in silence.',detail);
  }
  list.scrollTop=0;panel.scrollTop=0;
  paint(true);sync();
 }
 function hash(){
  const key=new URLSearchParams(location.hash.slice(1)).get('hear');
  const m=P.find(String(key).toUpperCase());if(!m)return;
  select(m.key);chosen=m.id;
  if(!street(m.key)&&!s.playing)player.jump(P.entry(m));
  open(true);paint(true);
  const b=rows.get(m.id);
  if(b&&!street(m.key))list.scrollTop=Math.max(0,b.offsetTop-list.offsetTop-40);
 }
 if(!offline){
  btn.onclick=()=>open(panel.hidden);
  $('listenClose').onclick=()=>open(false,true);
  document.addEventListener('pointerdown',e=>{
   if(!panel.hidden&&!panel.contains(e.target)&&!btn.contains(e.target))open(false);
  });
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!panel.hidden){e.stopImmediatePropagation();e.preventDefault();open(false,true)}
  },true);
 }
 for(const [k,label]of Object.entries(names))ctrl(tabs,label,()=>select(k),{'data-key':k});
 for(const [v,label]of Object.entries(sampleTags))buttons.set(v,ctrl(variants,label,()=>chooseVersion(v),{'aria-pressed':String(v===version)}));
 function compare(){
  waiting=null;direct=null;stop();player.pause();ensure();
  skipPair=false;chosen='';showing='';rows.forEach(b=>b.classList.remove('sounding'));
  if(selected!=='C'){selected='C';drawWave('C')}
  player.setLoop(null,null,false);
  if(s.reverse)player.reverse();
  player.changeSpeed(1);player.jump(P.cut-8);
  if(armed)player.play();
  paint(true);
 }
 start.onclick=()=>street(selected)&&!offline?compare():begin(selected);
 stopClip.onclick=()=>{
  if(!direct&&P.interlude(s.t))skipPair=true;
  direct=null;stop();sync();
 };
 if(skipButton)skipButton.onclick=stopClip.onclick;
 audioMute.onclick=()=>{
  const was=muted||+bar.value===0;
  if(was)ensure();
  else{muted=true;direct=null;stop();setting()}
  sync();
 };
 bar.oninput=()=>{muted=false;setting();if(+bar.value)arm();sync()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){waiting=null;direct=null;stop()}else{player.refresh?.();sync()}});
 window.addEventListener('pagehide',()=>{direct=null;stop()});
 window.addEventListener('hashchange',hash);
 setting();select(P.at(s.t)?.k||'S');hash();
 return {arm,sync,begin,plan:P,select,get version(){return version},get active(){return activeTag},get direct(){return !!direct}};
};
})(SiteStudy);
