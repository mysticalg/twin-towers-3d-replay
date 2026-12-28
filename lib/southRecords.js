/* Keep the selected point in the source image separate from the approximated
   position on a piece. Evidence time ranges stop at the last usable frame. */
((U)=>{
'use strict';
const {C2,southSpan:R,southStudy:study,clamp,mn,mx}=U;
const data=window.WALL_STREET,entries=[],dots=[],{elapsed}=study;
const point=(id,f,x,y,r=28)=>({id,f,x,y,r});
const mark=i=>'WF'+i;
const related=R.marks.map(m=>mark(m.id));
const note='The visible trace is in image coordinates. Depth, the connections between ends and motion after occlusion are estimates.';
const modeled='Shape reference only. Neither the particular piece, its release time nor its final position can be established from this photograph.';
const source=(p,i)=>'docs/wall-street.html#panel='+p+'&f='+(p==='fork'?34660:35112)+(i?'&mark='+i:'');
const at=(r,s)=>r.source[s-r.first];
function row(key,title,kind,basis,lo,hi,loc,more={}){
 const entry={key,title,kind,basis,at:C2+lo,until:C2+hi,wtc:2,loc,wallStudy:true,...more};
 entries.push(entry);return entry
}
for(const r of R.marks){
 const [x,y]=at(r,34660);
 const cap=r.id===3||r.id===4,short=r.id===6;
 const label=mark(r.id);
 const first=r.first,last=r.last;
 const detail=r.detail+' The detail is visible in '+(last-first+1)+' consecutive frames of G26D148.'+(cap?' The projected gap between the high ends grows from about 62 to 79 pixels. The path turns downward. The images alone cannot establish a bounce.':'');
 const e=row(label,r.id+' · '+r.name,cap?'Fork':r.id===1?'Trail':'Debris',short?'Partial view':'Image track',r.at,r.end,
  t=>R.locate(r,clamp(t,r.at,r.end)),{
    face:'E',scope:source('fork',r.id),mark:r.id,ref:34660,first,last,method:'Follow the same high-contrast point from frame '+first+' to '+last+'. Select a frame in the recording to compare the visible mark with the fit.',
    shots:[point('U004',34660,x,y)],uncertainty:.94,detail,
    limits:(short?'The notch remains partly covered throughout this brief trace. Its identity is particularly uncertain. ':'')+note,
    dataLinks:[['Eight tracks','south-eight'],...(cap?[['Pair of tips','south-ribs']]:[])],
    related:related.filter(k=>k!==label).concat('SF1','SF2'),
    target:f=>{const q=at(r,f);return q&&[q[0],q[1],14,q[3]]}
  });
 dots.push(e)
}
const lines=[
 ['Tall broken line','A tall, uneven upright becomes visible through a narrow opening. It stays nearly fixed as the dust passes and slips downward near the end of the trace.'],
 ['Finer upright','A finer vertical detail is intermittently legible on the right side of the opening. Its projection is near the edge of the estimated South core.'],
 ['North Tower reference','This short bright streak aligns with the image of the North Tower. It stays outside the projected width of the South core.']
];
for(const [idx,info] of lines.entries()){
 const id='ABC'[idx],key='WU'+id,stems=data.stems.filter(q=>q[0]===idx);
 const first=stems[0][1],last=stems.at(-1)[1],byFrame=new Map(stems.map(q=>[q[1],q.slice(2,4)]));
 const e=row(key,id+' · '+info[0],idx<2?'Motion':'Damage','Image track',elapsed(first),elapsed(last),t=>R.anchor(t,idx),{
  wtc:idx===2?1:2,mark:id,stem:true,scope:source('uprights',id),ref:35112,first,last,shots:[point('U004',35112,...byFrame.get(35112),44)],
  uncertainty:.94,detail:info[1],method:'Compare the three lines against two fixed foreground buildings as the camera moves. The table includes the modelled core limits at the height of each image sample.',
  limits:idx===2?'A separate image reference. The track alone cannot identify damage or show what made the mark.':'Consistent with a remnant in projection. It is not possible to identify an individual column or establish its true height from this line.',
  dataLinks:[['Upright tracks','south-uprights']],related:['WUA','WUB','WUC','SX1'].filter(k=>k!==key),
  target:f=>byFrame.has(f)?[...byFrame.get(f),24,false]:null
 });
 dots.push(e)
}
row('SF1','Upper fork clears the lower wall','Fork','Illustrated motion',R.start,16.35,t=>R.surface(R.axes(t),-16,4.6),{
 detail:'The broken upper section moves outward, opening a gap above the lower wall. It turns in the air as the central strip rotates away. In this illustration the outermost end reaches the street.',
 limits:'The visible ends guide the upper motion. The lower edge is hidden. Its break height and time, the separation distance, the later rotation and the street contact are estimates. The images do not determine what drove the motion.',
 method:'Watch the high ends move away in the side view. Restore dust to see where the two sections are hidden.',related:['WF1','WF3','WF4','WF8','SF2','SF7','ST1'],lens:'sTurn',face:'E'
});
row('SF2','Moving edge in two views','Motion','Paired image tracks',R.a,R.b,t=>R.observed(clamp(t,R.a,R.b)),{
 face:'E',nviews:2,
 detail:'A dark edge moves outward and down in 37 simultaneous pairs of frames. Over the middle of that interval, the fitted contrast feature travels at about 27 m/s.',
 method:'The viewing rays cross at roughly 25°. The table lists both image locations, their ray intersection, the smooth fit and the distances back to each image point.',
 shots:[point('L430',386,226.985,447.639),point('R5214',1957,44.183,398.549)],
 limits:'The edge might follow dust. The comparison cannot prove it is one of the two tall tips or establish the speed, mass or energy of a solid piece.',
 related:['SF1','WF3','WF4'],dataLinks:[['37 pairs','south-edge']]
});
const titles=['Torn panel above the hotel','Curved section of wall','Bright horizontal fragment','Inclined six-rib section'];
const descriptions=[
 'A section with exposed reddish backing and parallel bright skins rolls onto its side above the hotel. Several ends are missing.',
 'This separate grille curls across the descending cloud. Crossbands remain attached to some of the bent ribs.',
 'A small horizontal object with raised ends appears below a much larger curtain of falling debris. Its outline guides the model.',
 'Several bright, nearly parallel lines lean through the dust. In the illustration a short section separates at a seam on the outer side of the longer face.'
];
for(const [i,e] of R.units.entries())row(e.key,titles[i],'Debris','Photo interpretation',e.t,e.until,
 t=>R.partPose(e,t).pt((e.row-1)*.5,e.bays*.5),{
  detail:descriptions[i],limits:modeled,lens:i<2?'sPanels':i===3?'sBlade':null,face:i<2?'W':i===3?'E':'S',
  related:i<2?[i?'SF3':'SF4','SF1','SF5']:['SF1','SF3','ST1']
 });
row('SF7','Lower wall stays nearer the tower','Debris','Illustrated motion',5.91,15.93,t=>R.lower(R.axes(t),-16,15.4),{
 face:'E',detail:'The upper fork moves out ahead. A second, lower section stays near the original face, then tips and falls on its own shorter path.',
 method:'Look across the gap between the lower wall and the fork. A length of wall splits horizontally in this interpretation. The two sides of the break follow independent paths.',
 limits:'Dust hides the break. The separation time and level, the three lower strips and the later trajectory are estimates. The video alone cannot establish a force or cause.',
 scope:source('fork'),related:['SF1','WF1','WF3','WF4','SF6','ST1'],lens:'sSplit'
});
row('ST1','Dust streaming from the moving edge','Trail','Illustrated motion',5.12,32.47,t=>{
 R.prepareAir();
 const birth=clamp(t-.73,4.27,12.89);
 const i=Math.round((birth-R.paths[0][0].s)/(R.paths[1][0].s-R.paths[0][0].s));
 return R.advection(R.paths[i][0],t)
},{
 detail:'Fresh dust forms beside the moving ends. After they pass, older dust stays aloft in separate trails that widen and drift together. The sun catches the lower ridge while the upper return is darker.',
 method:'Step through the changing outlines in G26D148. Switch between the dense trails and the thinner inspection view to compare their positions against the panel.',
 limits:'Dust thickness, eddy motion and hidden volumes are estimates. A trail alone cannot tell us what produced the dust.',scope:source('fork'),related:['SF1','SF2','WF1','WF3','WF8'],lens:'sWake'
});
row('SX1','Marks on the North Tower wall','Damage','Photo interpretation',8.94,35,t=>[U.H+.32,-17.42,230.22],{
 wtc:1,face:'E',detail:'The photographs show a short group of dark and bright edges by the corner and a second cluster lower on the wall. The lighter streak in the later Wall Street view provides a separate reference.',
 limits:'Shape and placement are approximate. The moment of formation and any link to a particular falling fragment are unresolved.',scope:source('uprights','C'),related:['WUC','WUB'],lens:'sScar'
});
// The two short comparison clips have separate clocks and cameras.
// A plume guide brackets an area, not necessarily a single member.
const westPixels=[[1485,157,241],[1460,191,293],[1460,216,300],[1460,247,285],[1460,270,298],
 [1460,288,297],[1460,328,295],[1460,374,345],[1460,387,287]];
const notes='docs/west-forks.html',westKeys=U.westFork.panels.map(q=>'Z'+q.key);
for(const [i,q] of U.westFork.panels.entries()){
 const [f,x,y]=westPixels[i],lo=(q.seen[0]-1210)*1001/30000,hi=(q.seen[1]-1210)*1001/30000;
 row(westKeys[i],q.key+' · '+q.title,i?'Trail':'Debris',i?'Dust guide':'Dark strip',lo,hi,t=>U.westFork.centre(q,clamp(t,lo,hi)),{
  family:'West',face:q.west?'W':'S',lens:i?'sWestSteel':'sWestBar',scope:notes+'#west',
  detail:i?'A separate tongue of material descends along the edge of the cloud. The emitting panel shows one possible source.':'A slender dark strip moves outward and downward in WCBS Dub4 17. The estimated strip turns against a lighter background.',
  method:i?'Follow the crest at the marked times. Camera motion is estimated against the skyline.':'Follow the centre of the dark line in frames 1464–1505. The 3D path fits a subset of those image positions.',
  shots:[point('R5192',f,x,y,i?23:15)],limits:'Depth, size, composition and the subsequent landing are uncertain. Dust is tracked separately from the steel.',related:westKeys.filter(k=>k!==westKeys[i]).slice(0,5)
 })
}
const abcEnds=[
 ['Upright above the dust','Upright and dust','sABC',7.97463,10.97763,2724,374,230,'The cap moves inward as the shaft descends. The rim is clearest in frames 2710–2732.'],
 ['Inclined edge','Inclined end','sArc',11.612,14.2,2832,336,328,'A dark edge tilts across a pale return, then slips behind it.'],
 ['Lip on the pale column','Late pale rim','sRim',13.11,16.9,2885,396,307,'A short dark feature appears along the pale crest near the foreground roof. Its connection to the earlier edge is unresolved.'],
 ['Material carried outward','Outer dust curl','sCurl',11.55,17.2,2832,130,376,'A separate curl travels outward. Its paler material stays aloft after the faster pieces descend.']
];
for(const [i,[title,label,lens,lo,hi,f,x,y,detail]] of abcEnds.entries()){
 const track=U.southTrace.tracks[i],key='ZA'+(i+1);
 const shots=[point('R0639',f,x,y,20)];
 if(i===3)shots.push(point('R0639',2959,216,364,21));
 row(key,title,i===3?'Trail':'Debris',i===0?'Multi-view track':'Visual guide',lo,hi,
  t=>U.southTrace.center(track,clamp(t,lo,hi)),{
   family:'ABC',face:'N',lens,scope:notes+'#abc',detail,shots,
   method:'Use '+label+' to inspect the short feature from another angle. The clock follows the cap registered against two other camera views.',
   limits:'The marked points describe appearances. They do not identify a particular member, establish a single continuous path behind dust or measure vapour content.',
   related:['ZA1','ZA2','ZA3','ZA4','SF1'].filter(r=>r!==key)
  })
}
function build(put){
 for(const entry of entries)put(entry.mark?'Wall Street':entry.key==='SF2'?'Paired footage':'South wall study',entry,'SouthWall')
}
function show(e,t,o){
 if(!e.wallStudy||t<e.at-.00002||t>e.until+.00002)return false;
 const which=U.player.state.camera;
 if(e.family){
  if(o.tracks||e.lens===which)return true;
  return e.family==='West'?(which==='sWest'||which==='sWestSteel'||which==='match'&&U.player.state.source==='R5192')
       :which==='match'&&U.player.state.source==='R0639'
 }
 if(/^s(West|ABC|Arc|Rim|Curl)/.test(which)&&!o.tracks)return false;
 if(U.player.state.camera==='sSplit')return e.key==='SF1'||e.key==='SF7';
 if(e.mark)return true;
 if(o.tracks)return true;
 const camera=U.player.state.camera;
 if(e.key==='SF2')return false;
 if(camera==='sRibs'||camera==='sStems'||camera==='match'&&U.player.state.source==='U004')return false;
 if(camera==='sPanels'||camera==='sBlade'||camera==='sScar')return e.lens===camera;
 if(t>C2+7.36&&t<C2+9.62||t>C2+22.73&&t<C2+25.98)return false;
 return e.key==='SF1'||e.key==='ST1'||e.key==='SX1'&&t>C2+19||e.key==='SF5'&&camera!=='sTurn'
}
const earlier=U.clipTarget;
U.clipTarget=(e,c,n)=>e.wallStudy&&e.target&&c.id==='U004'?e.target(n):earlier?.(e,c,n);
let badges=[];
function overlay(player,current,f,g,w,h,showMarks){
 badges=[];
 const c=g.canvas,on=showMarks&&current?.id==='U004'&&f>=0&&player.app.opt.ribPoints;
 c.classList.toggle('hasRibs',on);
 if(!on)return;
 const xScale=w/current.width,yScale=h/current.height;
 const small=w<452,sz=small?8:10;
 g.save();g.font='bold '+(small?10:11)+'px system-ui';g.textAlign='center';g.textBaseline='middle';
 for(const row of dots){
  const q=row.target(f);if(!q)continue;
  const [a,b,,partial]=q,x=a*xScale,y=b*yScale;
  const selected=player.state.selected?.key===row.key;
  const k=row.stem?'ABC'.indexOf(row.mark):row.mark-1;
  const lift=row.stem?35:(k%2===0?26:46);
  let x1=clamp(x+((row.stem?1.1*k-1:k-3.5)*4),sz+3,w-sz-3),y1=clamp(y-lift,sz+4,h-sz-4);
  while(badges.some(o=>Math.hypot(o.x1-x1,o.y1-y1)<2*sz+2)&&y1>3*sz+3)y1-=2*sz+2;
  const ink=partial||selected?'#ffd08a':'#a2f3db';
  g.beginPath();g.moveTo(x,y-4);g.lineTo(x1,y1);g.lineWidth=2.8;g.strokeStyle='#10262ee6';g.stroke();
  g.strokeStyle=ink;g.lineWidth=1;g.stroke();
  for(const [u,v,r]of [[x,y,4],[x1,y1,sz]]){
   g.beginPath();g.arc(u,v,r,0,2*Math.PI);g.strokeStyle='#15272d';g.lineWidth=3;g.stroke();
   if(r===sz){g.fillStyle=selected?'#785324':'#10262ee8';g.fill()}
   g.strokeStyle=ink;g.lineWidth=1.1;g.stroke()
  }
  g.fillStyle=ink;g.fillText(String(row.mark),x1,y1+.5);
  badges.push({x,y,x1,y1,key:row.key})
 }
 g.restore()
}
function bindVideo(player){
 const c=document.getElementById('clipMarks');
 function near(ev){
  if(player.compare.current?.id!=='U004'||!badges.length)return;
  const b=c.getBoundingClientRect(),x=ev.clientX-b.left,y=ev.clientY-b.top;
  let found,margin=15;
  for(const q of badges){
   const d=mn(Math.hypot(x-q.x,y-q.y)+4,Math.hypot(x-q.x1,y-q.y1));
   if(d<margin){found=q;margin=d}
  }
  return found
 }
 c.addEventListener('pointermove',ev=>{c.style.cursor=near(ev)?'pointer':''});
 c.addEventListener('click',ev=>{
  const q=near(ev);if(!q)return;
  player.pause();
  player.workspace('evidence',{key:q.key,fromMark:true,group:badges.filter(r=>r!==q).map(r=>r.key)})
 })
}
Object.assign(study,{entries,dots,build,show,overlay,bindVideo});
})(SiteStudy);
