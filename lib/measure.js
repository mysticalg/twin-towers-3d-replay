/* Image measurements are time bounded. A wall reference represents direction of view,
   not a claim about an object's depth. Raw raster centres are used in the film pane. */
((U)=>{
'use strict';
const {mn,mx,abs,clamp,curve,hm,floorAt}=U;
const src=window.IMAGE_PATHS||{groups:[],rows:[]},blocks=new Map(),tracks=[],index={};
const groups=Object.fromEntries(src.groups.map(g=>[g.tag,g]));
const clips=Object.fromEntries(CLIPS.map(c=>[c.id,c]));
const fmt=x=>(x>0?'+':'')+x.toFixed(1);
function build(put){
 for(let r of src.rows){
  let group=groups[r.group],c=clips[group.k],data=r.data,a=data[0],b=data.at(-1);
  if(!c)continue;
  let wtc=group.wtc,at=c.base+(a[0]-c.zero)/c.rate,until=c.base+(b[0]-c.zero)/c.rate;
  let face=r.face,title=group.headline+' · '+r.key;
  let remark=group.where;
  let levels='';
  if(!r.noPlane){
   let f=floorAt(wtc,a[5]),g=floorAt(wtc,b[5]);
   levels='≈'+f+(g!==f?' to '+g:'')+' in projection'
  }
  const good=r.sign>0?'lighter':'darker';
  let phrase='The '+good+' feature moves '+r.dy+' px down'+(Math.abs(r.dx)>.2?' and '+abs(r.dx)+' px '+(r.dx<0?'left':'right'):'')+' after camera correction. ';
  if(r.support)phrase+=r.n+' first-field centres. '+r.m+' checks on the intervening fields, with a median difference of '+r.de.toFixed(2)+' px.';
  else phrase+=r.n+' measured centres in '+(b[0]-a[0]+1)+' pictures. A smooth fit to the image track has a mean separation of '+r.fit+' px.';
  let e=put('Local video',{key:r.key,wtc,face,at,until,levels,title,kind:'Debris',basis:r.support?'Field check':'Image candidate',detail:phrase,method:remark+' '+group.criteria,limits:'This is a short path of image contrast. It may be part of a longer path, a changing gap, a reflection or a tracking error. Separate views can repeat a feature. The track ends at the last measured point. Material, distance from the wall and landing are unknown.',nviews:1,shots:r.shots,uncertainty:c.err,track:r,dataLinks:[['Segments','falling-segments'],['All centres','falling-centres']]},'Tracks');
  r.clip=c;r.start=a[0];r.end=b[0];r.meta=group;
  e.lookup+=' '+c.title.toLowerCase()+' '+r.group.toLowerCase()+' '+(r.sign<0?'dark negative':'bright light positive')+' falling';
  tracks.push(e);index[r.key]=e;
  for(let s=Math.floor(at-.03);s<=Math.floor(until+.05);s++){
   if(!blocks.has(s))blocks.set(s,[]);
   blocks.get(s).push(e)
  }
 }
}
function samples(e,t){
 let r=e.track,c=r.clip;
 return curve(c.zero+(t-c.base)*c.rate,r.data)
}
function at(e,t){return e.track.noPlane?null:samples(e,t).slice(2,5)}
function target(e,c,n){
 let r=e.track;
 if(!r||c!==r.clip||n<r.start||n>r.end)return null;
 let q=curve(n,r.data);
 return [q[0],q[1],mx(7,mn(18,(r.shots[0].r||25)*.32))]
}
function show(e,t,opt){
 if(!opt.measured||!opt.debris||e.track.noPlane||t<e.at-.016||t>e.until+.016)return false;
 const p=U.player;
 if(p?.state.camera==='match'&&p.compare?.current&&p.compare.current!==e.track.clip)return e===p.state.selected;
 return true
}
function draw(time,o,grain,hot,light){
 let data=blocks.get(Math.floor(time));
 if(!data||!o.measured||!o.debris)return;
 for(let e of data){
  if(!show(e,time,o))continue;
  let r=e.track,q=samples(e,time),p=q.slice(2,5),lum=clamp(q[5]/245),a=clamp(q[6]/69);
  let off=.15;
  if(e.face.includes('N'))p[1]+=off;if(e.face.includes('S'))p[1]-=off;
  if(e.face.includes('E'))p[0]+=off;if(e.face.includes('W'))p[0]-=off;
  let rad=r.group==='CS'?.038:.091;
  let col=r.sign<0?[.13,.11,.11]:[.4+.58*lum,.37+.57*lum,.36+.54*lum];
  hot(p,rad,rad,rad*(1.6+.64*a),.06,.06,0,col);
  if(o.flash&&r.sign>0)light(p,rad*2,(.1+a*.32)*lum,[1.,.89,.71])
 }
}
function chart(e){
 let r=e.track,d=r.data,start=r.start,stop=r.end;
 const pct=q=>8+284*(q[0]-start)/(stop-start);
 const coords=d.map(q=>[pct(q),75-70*q[6]/255]);
 let ax='<path d="M8 5V75H292 M8 40H292" fill="none" stroke="#bfd1cd" stroke-width=".8"/>';
 let lines='',dots='';
 for(let i=0;i<d.length;i++){
  let a=d[i],p=coords[i];
  if(i&&a[0]-d[i-1][0]<=1)lines+='<path d="M'+coords[i-1].join(' ')+' L'+p.join(' ')+'" fill="none" stroke="#397066" stroke-width="1.2"/>';
  dots+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="2.6" fill="'+(a[0]%1?'#c26621':'#136e65')+'"><title>f '+a[0]+' · '+a[6]+'</title></circle>'
 }
 let lower=r.support?'<div class="signalsKey"><span>First field</span><span>Other field</span></div>':'';
 let text='<div class="signals"><div class="cap"><b>Source luma</b><small>0–255 · registered crop</small></div><svg class="sampleChart" viewBox="0 0 300 84" role="img" aria-label="Luma values in time, with gaps between detections">'+ax+lines+dots+'<path id="samplePosition" fill="none" stroke="#3e2316" stroke-width="1.25"/></svg><input type="range" min="'+start+'" max="'+stop+'" step="1" value="'+r.shots[0].f+'" id="sampleSeek" aria-label="Study this source frame"><div class="cap"><small>f '+start+'</small><b id="sampleValue"></b><small>f '+stop+'</small></div>'+lower;
 if(r.support)text+='<p>Other field matches <b>'+Math.round(r.support[0]*100)+'%</b> · reversed order '+Math.round(r.support[1]*100)+'%</p>';
 return text+'</div>'
}
function read(e,t){
 let r=e.track,el=document.getElementById('sampleSeek');if(!el||!r)return;
 let n=r.clip.zero+(t-r.clip.base)*r.clip.rate,y=Math.round(n);
 if(y<r.start||y>r.end)y=null;
 let s=document.getElementById('sampleValue');if(s.dataset.sample===String(y))return;
 let pos=document.getElementById('samplePosition');
 if(y==null){s.textContent='Outside interval';pos.setAttribute('d','')}
 else{
  el.value=y;let x=8+284*(y-r.start)/(r.end-r.start);
  pos.setAttribute('d','M'+x+' 2V81');
  let q=r.data.find(v=>v[0]===y);s.textContent='f '+y+' · '+(q?'Y '+q[6]:'between samples')
 }
 s.dataset.sample=String(y)
}
function bind(player,e){
 const seek=document.getElementById('sampleSeek');if(!seek)return;
 let c=e.track.clip;
 function move(){
  player.pause();
  if(player.compare.current!==c)player.compare.open(c.id,+seek.value);
  else player.jump(c.base+(+seek.value-c.zero)/c.rate)
 }
 seek.oninput=move;
 const svg=seek.previousElementSibling;
 svg.onclick=ev=>{
  const box=svg.getBoundingClientRect(),f=clamp(((ev.clientX-box.left)/box.width*300-8)/284);
  seek.value=Math.round(e.track.start+(e.track.end-e.track.start)*f);move()
 };
 read(e,player.state.t)
}
U.measures={build,at,draw,tracks,index,show,chart,bind,read,groups,blocks};
U.clipTarget=target;
})(SiteStudy);

