/* Optional scenarios on the last modelled upper floor. No figure is a
   headcount at a particular window. Paths never join the exit network. */
((U)=>{
'use strict';
const R=U.escapeRoutes;
const {abs,min,max,round,hypot}=Math;
const maps=new Map(),tracks=new WeakMap(),N=61,H=30;
const xy=k=>[k%N-H,Math.floor(k/N)-H];
const cell=(x,y)=>(H+round(y))*N+H+round(x);
function layout(w,f){
 const key=w+'/'+(f>=82?82:78);
 if(maps.has(key))return maps.get(key);
 const [cx,cy]=R.centre[w],local=([x,y])=>w===2?[y-cy,cx-x]:[x-cx,y-cy];
 const hard=[];
 for(let a=0;a<3;a++){
  const [x,y,turn]=R.layout(w,a,f);
  hard.push([x,y,turn?1.95:3.14,turn?3.14:1.95])
 }
 for(let i=0;i<5;i++)hard.push([...local(R.lift(w,i,f)),1.77,1.77]);
 for(const [,x,y] of U.S.cores[w])hard.push([...local([cx+x,cy+y]),.71,.86]);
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
 const open=[0],seen=new Uint8Array(W);seen[0]=1;
 for(let i=0;i<open.length;i++)for(const j of edges[open[i]])if(!seen[j]){seen[j]=1;open.push(j)}
 for(let j=0;j<W;j++)if(!seen[j])block[j]=1;
 const safe=(x,y)=>clear(x,y,x,y)&&!block[cell(x,y)];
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
 const m={route,targets,local,nearest,clear,safe};maps.set(key,m);return m
}
function plan(a,p){
 const w=a.w,f=a.lastFloor,nav=layout(w,f),rand=U.gen(952732+a.key*1631),z=p.from[2];
 let [x,y]=nav.local(p.from),clock=p.start;
 const legs=[],atEnd=p.end-.01;
 const toWorld=(x,y)=>R.plan(w,x,y,z);
 const approach=nav.targets.map(([u,v],i)=>[i,hypot(x-u,y-v)+rand()*8]).sort((a,b)=>a[1]-b[1])[0][0];
 const sx=x<0?-1:1,sy=y<0?-1:1;
 const byX=abs(x)>abs(y),side=byX?sx:sy;
 const settle=()=>byX?[side*(24+rand()*5),U.clamp(y+rand()*19-9,-28,28)]:[U.clamp(x+rand()*19-9,-28,28),side*(22+rand()*7)];
 let stop=settle();
 const seq=[];
 const chance=rand();
 if(chance<.64){
  const t=nav.targets[approach],[u,v]=xy(nav.nearest(t[0]+rand()*7-3.5,t[1]+rand()*7-3.5));
  const ox=rand()*.68-.34,oy=rand()*.68-.34;
  const [tx,ty]=nav.safe(u+ox,v+oy)?[u+ox,v+oy]:[u,v];
  seq.push([tx,ty,'Toward Stair '+R.letters(w)[approach],16+rand()*170])
 }
 if(chance<.91)seq.push([...stop,'Moving away from the core',chance<.64?30+rand()*205:40+rand()*328]);
 for(let j=0;j<13;j++){
  const d=(rand()-.5)*(j<4?24:15),l=(rand()-.5)*5;
  const u=byX?U.clamp(stop[0]+l,-29,29):U.clamp(stop[0]+d,-29,29);
  const v=byX?U.clamp(stop[1]+d,-29,29):U.clamp(stop[1]+l,-29,29);
  seq.push([u,v,'Changing position on this floor',j>3?180+rand()*670:81+rand()*376])
 }
 for(const [u,v,label,wait]of seq){
  clock+=wait;if(clock>=atEnd)break;
  const trail=nav.route(x,y,u,v);if(!trail.length)continue;
  const poly=[toWorld(x,y),...trail.map(([X,Y])=>toWorld(X,Y))],line=R.path(poly);
  if(line.len<1.24)continue;
  const seconds=line.len/(.49+rand()*.63)+1.1;
  if(clock+seconds>atEnd)break;
  const b=line.at(line.len);
  legs.push({start:clock,end:clock+seconds,line,label,head:b.yaw});
  clock+=seconds;[x,y]=trail.at(-1)
 }
 return legs
}
function track(a){
 if(!a.lastFloor)return [];
 if(!tracks.has(a))tracks.set(a,plan(a,a.steps.at(-1)));
 return tracks.get(a)
}
function sample(a,t,q){
 const seq=track(a);let last=null;
 for(let i=0;i<seq.length;i++){
  const e=seq[i];
  if(t<e.start)break;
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
 q.action='Waiting on this floor'
}
U.floorActivity={sample,track,layout}
})(SiteStudy);
