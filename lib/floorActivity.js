/* Optional scenarios on the last modelled upper floor. No figure is a
   headcount at a particular window. Paths never join the exit network. */
((U)=>{
'use strict';
const R=U.escapeRoutes;
const {abs,min,max,round,hypot}=Math;
const maps=new Map(),tracks=new WeakMap(),N=63,H=31;
const xy=k=>[k%N-H,Math.floor(k/N)-H];
const cell=(x,y)=>(H+round(y))*N+H+round(x);
function layout(w,f){
 const key=w+'/'+(U.bending?.floorSet[w]?.includes(f)?f:f>=82?'high':'low');
 if(maps.has(key))return maps.get(key);
 const [cx,cy]=R.centre[w],local=([x,y])=>w===2?[y-cy,cx-x]:[x-cx,y-cy];
 const hard=[];
 for(let a=0;a<3;a++){
  const [x,y,turn]=R.layout(w,a,f);
  hard.push([x,y,turn?1.95:3.14,turn?3.14:1.95])
 }
 for(let i=0;i<5;i++)hard.push([...local(R.lift(w,i,f)),1.77,1.77]);
 for(const [,x,y] of U.S.cores[w])hard.push([...local([cx+x,cy+y]),.71,.86]);
 for(const [x,y,sx,sy] of U.refuge.missing(w,f)){
  // Include a margin between the walker's centre and the missing surface.
  hard.push(w===1?[x,y,sx*.5+.32,sy*.5+.32]:[y,-x,sy*.5+.32,sx*.5+.32])
 }
 const W=N*N,block=new Uint8Array(W);
 for(let k=0;k<W;k++){
  const [x,y]=xy(k);
  block[k]=hard.some(([u,v,dx,dy])=>abs(x-u)<dx&&abs(y-v)<dy)?1:0
 }
 // Check every segment against the expanded footprint of each opening.
 function clear(x,y,u,v){
  const ax=min(x,u),bx=max(x,u),ay=min(y,v),by=max(y,v);
  for(let i=0;i<hard.length;i++){
   const b=hard[i],dx=b[2]-.065,dy=b[3]-.065;
   if(b[0]+dx<ax||b[0]-dx>bx||b[1]+dy<ay||b[1]-dy>by)continue;
   const a=u-x,c=v-y;
   if(abs(a*(b[1]-y)-c*(b[0]-x))<=abs(a)*dy+abs(c)*dx)return false
  }
  return true
 }
 function nearest(x,y){
  const p=cell(U.clamp(x,-H,H),U.clamp(y,-H,H));
  if(!block[p])return p;
  let best=-1,d=Infinity;
  for(let v=max(-H,round(y)-6);v<=min(H,round(y)+6);v++)for(let u=max(-H,round(x)-6);u<=min(H,round(x)+6);u++){
   const k=cell(u,v),dist=(x-u)**2+(y-v)**2;
   if(!block[k]&&dist<d){best=k;d=dist}
  }
  return best
 }
 // Shared distance fields for each destination. No diagonal corner cutting.
 const edges=Array.from({length:W},()=>[]);
 for(let k=0;k<W;k++)if(!block[k]){
  const [x,y]=xy(k);
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
   const i=k+dx+dy*N;
   if(abs(x+dx)>H||abs(y+dy)>H||block[i]||!clear(x,y,x+dx,y+dy))continue;
   edges[k].push(i);edges[i].push(k)
  }
 }
 // Reject isolated cells wedged between a lift opening and a column.
 const startCell=block.findIndex(q=>!q);
 const open=[startCell],seen=new Uint8Array(W);seen[startCell]=1;
 for(let i=0;i<open.length;i++)for(const j of edges[open[i]])if(!seen[j]){seen[j]=1;open.push(j)}
 for(let j=0;j<W;j++)if(!seen[j])block[j]=1;
 const safe=(x,y)=>clear(x,y,x,y)&&!block[cell(x,y)]&&clear(x,y,...xy(cell(x,y)));
 const fields=new Map();
 function route(x,y,u,v){
  const dest=nearest(u,v);let start=nearest(x,y);
  if(dest<0||start<0)return [];
  if(clear(x,y,u,v))return [[u,v]];
  let next=fields.get(dest);
  if(!next){
   next=new Int16Array(W);next.fill(-1);next[dest]=dest;
   const q=new Int16Array(W);let n=1;q[0]=dest;
   for(let i=0;i<n;i++){
    const k=q[i];for(const j of edges[k])if(next[j]===-1){next[j]=k;q[n++]=j}
   }
   fields.set(dest,next)
  }
  if(next[start]<0)return [];
  const pts=[];let cursor=start;
  if(start!==dest&&!clear(x,y,...xy(next[start]))&&clear(x,y,...xy(start))){
   [x,y]=xy(start);pts.push([x,y])
  }
  while(cursor!==dest){
   let i=next[cursor],q=xy(i);
   if(!clear(x,y,...q))break;
   while(i!==dest){
    const b=xy(next[i]);if(!clear(x,y,...b))break;
    i=next[i];q=b
   }
   [x,y]=q;pts.push(q);cursor=i
  }
  if(clear(x,y,u,v))pts.push([u,v]);
  return pts
 }
 const entry=R.stairs[w].map(r=>local(r.gate(f)));
 // Approach from outside the stair footprint, remaining on the slab.
 const targets=entry.map(([x,y],a)=>{
  const [u,v]=R.layout(w,a,f);
  return [u+(x-u)*2.13,v+(y-v)*2.13]
 });
 const m={route,targets,local,nearest,clear,safe,N,edges,xy};maps.set(key,m);return m
}
function plan(a,p){
 const w=a.w,f=a.lastFloor,nav=layout(w,f),rand=U.gen(952732+a.key*1631),z=p.from[2];
 let [x,y]=nav.local(p.from),clock=p.start;
 const legs=[],atEnd=p.end-.01;
 const toWorld=(x,y)=>R.plan(w,x,y,z);
 // A single staging route for the gesture at the impact opening. The
 // approach time and path are illustrative, like all anonymous routes.
 if(w===1&&f===94&&a.id==='1-7821'&&!a.record){
  const at=U.clock[1].at+204;
  const q=U.refuge.zone(1,94,at);
  const x1=5.91,y1=31.17;
  if(nav.safe(x1,y1)){
   const way=U.refuge.route(nav,q,x,y,x1,y1);
   if(way.length){
    const line=R.path([toWorld(x,y),...way.map(([u,v])=>toWorld(u,v))]);
    legs.push({start:at,end:at+line.len/.8+1.1,line,label:'Near the opening · estimated',head:line.at(line.len).yaw,signal:true});
    U.refuge.reserve(a,nav,legs,p);
    return legs
   }
  }
 }
 const approach=nav.targets.map(([u,v],i)=>[i,hypot(x-u,y-v)+rand()*8]).sort((a,b)=>a[1]-b[1])[0][0];
 rand();rand(); // retain the same stable first-response seeds
 const chance=rand();
 if(chance<.64){
  const t=nav.targets[approach],near=nav.nearest(t[0]+rand()*7-3.5,t[1]+rand()*7-3.5),[u,v]=near>=0?xy(near):[x,y];
  const ox=rand()*.68-.34,oy=rand()*.68-.34;
  const [tx,ty]=nav.safe(u+ox,v+oy)?[u+ox,v+oy]:[u,v];
  const start=clock+16+rand()*170;
  const q=U.refuge.zone(w,f,start);
  if(q.local(tx,ty)<.45)walk(tx,ty,'Toward Stair '+R.letters(w)[approach],start,q)
 }
 const h=U.clock[w].at;
 const gathering=U.refuge.gathering(a);
 const stopCount=Math.ceil((p.end-p.start)/180)+2;
 let t=chance<.64?max(clock+24+rand()*110,h+85):h+31+rand()*235;
 for(let i=0;i<stopCount&&t<atEnd;i++){
  const dest=U.refuge.endpoint(a,nav,t,x,y,i);
  if(dest)walk(...dest.target,dest.label,t,dest.q,dest.inward);
  const wait=96+rand()*(i<6?150:237);
  const next=t+wait;
  t=max(next,clock+25);
  if(gathering&&t>gathering.start&&next-wait<gathering.start)t=max(clock+3,gathering.start);
  if(gathering&&t>34320&&next-wait<34320)t=max(clock+4,34320+U.random(a.key*12326)*39);
  if(a.w===1&&a.lastFloor===95&&t>32310&&next-wait<32310&&clock<32330)t=max(clock+2,32310+rand()*7)
 }
 function walk(u,v,label,start,q,inward){
  if(start>=atEnd)return;
  const slot=U.refuge.spot(a,nav,q,u,v,start,inward);if(!slot)return;
  [u,v]=slot;
  const trail=U.refuge.route(nav,q,x,y,u,v);if(!trail.length)return;
  const poly=[toWorld(x,y),...trail.map(([X,Y])=>toWorld(X,Y))],line=R.path(poly);
  if(line.len<(max(abs(u),abs(v))>30.5?.13:.68))return;
  const seconds=line.len/(.49+rand()*.63)+1.1;
  if(start+seconds>atEnd)return;
  const b=line.at(line.len);
  legs.push({start,end:start+seconds,line,label,head:b.yaw});
  clock=start+seconds;[x,y]=trail.at(-1)
 }
 U.refuge.reserve(a,nav,legs,p);
 return legs
}
function track(a){
 if(!a.lastFloor)return [];
 if(!tracks.has(a))for(const v of U.refuge.roster(a))tracks.set(v,plan(v,v.steps.at(-1)));
 return tracks.get(a)
}
function sample(a,t,q){
 q.signal=0;q.waitTime=null;q.press=0;q.tier=-1;q.bay=null;
 const seq=track(a);let last=null,next=null;
 for(let i=0;i<seq.length;i++){
  const e=seq[i];
  if(t<e.start){next=e;break}
  if(t>=e.end){last=e;continue}
  const u=t-e.start,d=e.end-e.start,r=min(.85,d*.25),pace=e.line.len/(d-r);
  const s=u<r?.5*u*u/r:u>d-r?d-r-.5*(d-u)*(d-u)/r:u-.5*r;
  e.line.at(pace*s,0,q);q.speed=pace*min(1,u/r,(d-u)/r);
  q.stride=pace*s;q.action=e.label;
  return
 }
 if(last){
  const k=last.line.v.at(-1);q.x=k[0];q.y=k[1];q.yaw=last.head
 }
 const dx=q.x-R.centre[a.w][0],dy=q.y-R.centre[a.w][1],side=max(abs(dx),abs(dy));
 const moveToward=(start,stop,u)=>start+Math.atan2(Math.sin(stop-start),Math.cos(stop-start))*U.clamp(u);
 if(side>25){
  // Allow a pause at an opening without changing the recorded pathway.
  q.waitTime=t;
  q.still=U.smooth(0,1.7,t-(last?.end??a.cut))*(1-U.smooth(-1.74,0,t-(next?.start??t+6)));
  const angle=abs(dx)>abs(dy)?(dx>0?0:Math.PI):(dy>0?1.571:-1.571);
  let facing=angle+(a.seed-.5)*1.52+(a.seed>.76?1.8:0)+.095*Math.sin(t*.27+a.key);
  if(side>29.5){
   const f=abs(dx)>abs(dy)?(dx>0?1:3):(dy>0?0:2),u=[dx,-dy,-dx,dy][f],j=round(u/1.016+29.5);
   const bay=U.openings.win(a.w,f,a.lastFloor,j,t),gap=U.H-side;
   if(bay?.fire===1&&(bay.smoke===0||bay.smoke===2)){
    const off=u-(j-29.5)*1.016;
    q.tier=gap<.705?0:gap<1.3?1:2;
    q.press=q.still*U.smooth(bay.state.ix?0:.5,bay.state.ix?1:2,t-U.clock[a.w].at);
    q.bay=[f,j];
    facing=angle+Math.atan2(off,gap+.06)+(a.seed-.5)*(q.tier===0?.108:.381)+.047*Math.sin(.62*t+a.key)
   }
  }
  q.yaw=moveToward(q.yaw,facing,(t-(last?.end??a.cut))/1.5)
 }
 if(last?.signal){
  q.signal=q.still;
  q.press=0;q.bay=null;q.tier=-1;
  q.yaw=moveToward(last.head,1.46+.094*Math.sin(.57*t),q.signal);
  q.action='Near the impact opening · illustrative';return
 }
 if(next&&next.start-t<.84)q.yaw=moveToward(q.yaw,next.line.at(0).yaw,1-(next.start-t)/.84);
 q.action=q.press>.3?(q.tier?'Behind a window group':'At an open window'):side>26.2?'Waiting near the windows':'Waiting on this floor'
}
U.floorActivity={sample,track,layout}
})(SiteStudy);
