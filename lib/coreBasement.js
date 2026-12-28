/* Below-grade frame in the tower coordinate system. References and
   limitations in docs/basement.html. This is a design overlay at ALL times.
   The overlay never supplies motion, survivor counts or inferred failures. */
((U)=>{
'use strict';
const {S,color}=U,ft=.3048,inch=.0254;
const z=el=>(el-310)*ft,levels=[242,253,264,274,284,294,310];
const planCache=new Map();
// Book 3: 3-B3-2,4,5,7. Stations in feet from the north grid. Keep
// the measured spacing relative to each existing core centreline.
//             apex  chord    axis      south  north  depth in.  PDF
const transfers={
 507:[310,286.5,57+11/12,70,48.75,52,132],
 707:[296,286.5,63.25,70.5,50,30,134],
 806:[296,286.5,63.25,70.5,50,30,135],
 1007:[310,290,57+11/12,71.5,50.25,52,137]
};
// Book 2, SB-125 to SB-128. End stations are the adjacent full posts.
// The 100-wall header sits between EL 294 and 310. Its height is scaled.
const openings=[
 [139,148,300,284,[142,145]],
 [227,236,284,264,[230,233]],
 [242,248,310,300,[245]],
 [248,254,284,264,[251]],
 [312,321,310,294,[315,318]],
 [406,412,284,264,[409]],
 [424,433,284,264,[427,430]]
];
const faceNames=['North','East','South','West'];
const attachments=new Map();
for(const a of openings)for(const id of a[4])attachments.set(id,a);
function build(w){
 if(planCache.has(w))return planCache.get(w);
 const [cx,cy]=S.centre[w],axes=[],legs=[],links=[],linksById={},index={},corners=[];
 const at=(line,e)=>[line.x,line.y,z(e)];
 function add(id,x,y,extra){
  const q={id,x:cx+x,y:cy+y,x0:x,y0:y,...extra};
  axes.push(q);index[id]=q;linksById[id]=[];
  return q
 }
 function post(q,x,y,lo,hi,b,d,id=q.id,flags={}){
  if(hi<=lo)return;
  const a=[x,y,z(lo)],v=[x,y,z(hi)];
  const s={a,v,b,d,id,owner:q.id,lo,hi,...flags};
  legs.push(s);return s
 }
 function link(a,b,width,depth,kind,ids,face=-1){
  const k={a,b,width,depth,kind,ids,face};
  links.push(k);for(const id of ids)linksById[id]?.push(k)
 }
 for(const [id,x,y] of S.cores[w]){
  const pair=w===2&&transfers[id],last=w===2&&id===1001;
  const q=add(id,x,y,{core:true,pair,last});
  const [b,d]=U.coreSections.style(w,id,0);
  if(!pair){
   post(q,q.x,q.y,242,310,b,d,id,{last});
   continue
  }
  const [head,chord,centre,s,n,width]=pair;
  const apex=at(q,head),bearings=[];
  for(const [name,station]of [['S',s],['N',n]]){
   const yy=q.y+(centre-station)*ft;
   const l=post(q,q.x,yy,242,chord,width*inch,20*inch,name+id,{pier:true});
   bearings.push(l.v);
   link(l.v,apex,width*inch*.83,.39,'transfer',[id],1)
  }
  link(bearings[0],bearings[1],.48,.39,'transfer',[id],1);
  post(q,q.x,q.y,head,310,b,d);
  q.apex=apex;q.seats=bearings
 }
 for(let i=0;i<4;i++){
  const wall=100*(1+i),face=(i+(w===2?3:0))%4;
  const stations=[];
  for(let j=0;j<=20;j++){
   const u=(j===0?-96-2/3:j===20?96+2/3:10*(j-10))*ft;
   const id=wall+(j===0?1:j===20?59:j*3);
   const gap=w===2?attachments.get(id):null;
   const h=S.half,[x,y]=[[u,h],[h,-u],[-u,-h],[-h,u]][face];
   const q=add(id,x,y,{face,side:faceNames[face],gap,wall,slot:j,core:false});
   stations.push(q);
   const sz=(j===0||j===20)?.58:.78;
   post(q,q.x,q.y,gap?gap[2]:242,310,sz,sz)
  }
  corners.push([stations[0],stations[20]]);
  function pos(j,e){
   let a=Math.floor(j),b=Math.ceil(j);
   return at({x:U.mix(stations[a].x,stations[b].x,j-a),y:U.mix(stations[a].y,stations[b].y,j-a)},e)
  }
  for(const h of [242,264,284,294,310]){
   for(let j=0;j<20;j++){
    link(pos(j,h),pos(j+1,h),.31,h===310?.66:.4,'tie',[stations[j].id,stations[j+1].id],face)
   }
  }
  function diag(j,a,k,b){
   const enter=stations.filter(r=>r.gap&&r.slot>Math.min(j,k)-.001&&r.slot<Math.max(j,k)+.001);
   if(enter.some(q=>Math.min(a,b)<q.gap[2]))return;
   link(pos(j,a),pos(k,b),.23,.24,'brace',[stations[j].id,stations[k].id],face)
  }
  // Five diamond bays. The two outside diagonals run into the short
  // end bays. Omit any standard diagonal that would cross a portal.
  for(let j=0;j<5;j++){
   let centre=2+4*j,left=4*j,right=left+4;
   for(let e of [242,284]){
    diag(left,e,centre,264);diag(right,e,centre,264)
   }
  }
  for(let j=4;j<20;j+=4){diag(j,284,j+1,294);diag(j,284,j-1,294)}
  diag(0,284,1,294);diag(20,284,19,294);
  if(w===2)for(const [l,r,top,low,ids] of openings){
   if(l-wall<=0||l-wall>=60)continue;
   const lo=index[l].slot,hi=index[r].slot;
   const a=pos(lo,low),b=pos(hi,low),c=pos(index[ids[0]].slot,top),d=pos(index[ids.at(-1)].slot,top);
   const owners=[l,...ids,r];
   link(a,c,.48,.43,'header',owners,face);
   link(b,d,.48,.43,'header',owners,face);
   if(![242,264,284,294,310].includes(low))link(a,b,.4,.36,'header',owners,face);
   if(ids.length===2){
    const mid=pos(.5*(lo+hi),low);
    if(![294,310,284].includes(top))link(c,d,.42,.34,'header',owners,face);
    for(const pt of [c,d])link(pt,mid,.23,.22,'strut',owners,face)
   }
   if(low>=284&&ids.length===2){
    link(pos(lo,242),pos(hi,264),.23,.22,'brace',owners,face);
    link(pos(hi,242),pos(lo,264),.23,.22,'brace',owners,face)
   }
   for(const id of ids)index[id].apex=pos(index[id].slot,top)
  }
 }
 for(let j=0;j<4;j++){
  const a=corners[j][1],b=corners[(j+1)%4][0];
  for(const h of levels)link(at(a,h),at(b,h),.29,.35,'tie',[a.id,b.id])
 }
 const data={w,index,axes,legs,links,linksById,base:legs.filter(p=>p.lo===242),z};
 planCache.set(w,data);
 return data
}
const pier=color(0x99bdc9),wall=color(0x6b929f),shoe=color(0x4c7180),tie=color(0x4f7482),transfer=color(0xefab72);
const fade=color(0x344f5b),mint=color(0x89efd4),amber=color(0xffde92),diag=color(0x80aab5);
function draw(w,spec,frame,bar,box){
 const data=build(w),{column,solo}=spec,up=U.up;
 const portal=solo&&data.index[column]?.gap;
 // Keep the two bearings when a wall transfer is isolated.
 // Muted flanking steel provides context without stealing a pick.
 const filter=id=>!solo||!column||id===column;
 const out=frame.basement={data,posts:0,bases:0,links:0,focus:null,legHits:[]};
 function hit(id,a,b){
  frame.hits.push([id,a,b]);out.legHits.push([id,a,b]);
  if(column===id&&!out.focus)out.focus=a.map((v,j)=>(v+b[j])*.5)
 }
 for(const l of data.legs){
  const id=l.owner;
  const context=portal&&(portal[0]===id||portal[1]===id);
  if(!filter(id)&&!context)continue;
  const q=data.index[id],selected=column===id;
  const c=selected?mint:context?wall:column?fade:l.pier?transfer:q.core?pier:wall;
  const {a,v,b,d}=l;
  if(l.lo===242){
   out.bases++;
   const pad=selected?mint:column?fade:shoe;
   bar([a[0],a[1],a[2]-.13],a,b+.33,d+.33,pad,U.Y);
   for(const j of [-1,1]){
    const off=j*(b+.26)*.25;
    bar([a[0]+off,a[1],a[2]-.59],[a[0]+off,a[1],a[2]-.13],.19,d+.36,pad,U.Y)
   }
  }
  out.posts++;
  if(l.last){
   const f=U.coreSections.foundation;
   const low=[a[0],a[1],f.bottom],top=[a[0],a[1],f.bottom+f.length];
   box(low,top,b,d,amber,U.Y,'box');
   frame.last=[low,top];hit(id,low,top);
   box(top,v,b,d,c,U.Y,'box');hit(id,top,v);
   continue
  }
  if(q.core||selected)box(a,v,b,d,c,U.Y,'box');
  else bar(a,v,b,d,c,U.Y);
  if(!context)hit(id,a,v)
 }
 for(const k of data.links){
  const tr=k.kind==='transfer'||k.kind==='header';
  if(solo){
   const match=portal?k.ids.includes(column):k.kind==='transfer'&&k.ids.includes(column);
   if(!match||!tr&&k.kind!=='strut')continue
  }
  if(k.kind==='tie'&&spec.ties===false)continue;
  if((k.kind==='brace'||k.kind==='strut')&&spec.braces===false)continue;
  const sel=k.ids.includes(column);
  const c=sel&&tr?mint:column&&!sel?fade:tr||k.kind==='strut'?transfer:k.kind==='tie'?tie:diag;
  bar(k.a,k.b,k.width,k.depth,c,k.kind==='tie'?up:k.face%2===0?U.Y:U.X);
  out.links++
 }
 for(const q of data.axes)if(q.apex&&filter(q.id)){
  const [x,y,h]=q.apex;
  const above=[x,y,h],below=[x,y,h-(q.pair ? .149 : .12)];
  bar(below,above,q.pair?1.08:.94,q.pair ? .79 : .94,column===q.id?mint:column?fade:transfer,U.Y);
  hit(q.id,below,above);
  if(q.id===column)out.focus=q.apex;
  if(q.gap&&q.gap[2]===310){
   // A bearing can meet the floor datum directly, without a basement stem.
   const [left,right,,,siblings]=q.gap,which=q.id===siblings[0]?left:right;
   hit(q.id,atSupport(data.index[which],q.gap[3]),above)
  }
 }
 if(out.focus)frame.focus=out.focus
}
function atSupport(q,h){return [q.x,q.y,z(h)]}
U.coreBasement={build,draw,levels,z,openings,transfers}
})(SiteStudy);
