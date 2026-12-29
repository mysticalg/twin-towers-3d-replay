/* Run with node tools/test_south_wakes.cjs. Uses the shipped script order.
   This test has no DOM, footage files, 3D renderer or camera projection. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html');
globalThis.window=globalThis;
globalThis.location={search:'',hash:'',protocol:'https:'};
const files=Array.from(html.matchAll(/<script src="([^"?]+\.js)/g),q=>q[1]);
assert(!files.some(x=>/wallDust|westLight|daylight\.js/.test(x)));
for(const f of files){
 if(f==='lib/interface.js')break;
 vm.runInThisContext(read(f),{filename:f})
}
const U=SiteStudy,R=U.southSpan,A=U.southTrace,W=U.westFork;
assert.equal(W.panels.length,9);assert.equal(A.tracks.length,5);
const o={...U.opts,clouds:true,towers:true,peel:true,trails:true,illustrated:true,debris:true};
W.prepare();A.prepare();
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(const [tag,model]of [['west',W],['inner',A]]){
 const groups=model===W?W.panels:A.tracks;
 for(const e of groups){
  assert.ok(e.hit>e.at||e.hit>e.t);
  const seq=model.streams.filter(q=>q.e===e);
  assert.ok(seq.length>30);
  for(const q of seq){
   assert.ok(q.s<=e.hit+.001);
   assert.ok(dist(model.advect(q,0),q.p)<1e-5,'Detached origin');
   assert.ok(model.advect(q,2).every(Number.isFinite));
  }
 }
 const emit=(t,opt={})=>{
  const rows=[];
  model.air(t,{...o,...opt},{ell:(p,...v)=>{const r=[...p,...v];assert(r.every(Number.isFinite));assert(Math.min(...v.slice(0,3))>0);rows.push(r)}});
  return rows
 };
 assert.equal(emit(3).length,0);
 assert.equal(emit(9,{trails:false,clouds:false}).length,0);
 assert.equal(emit(9,{peel:false}).length,0);
 const first=emit(9.12);assert(first.length>110);
 const after=emit(26,{clouds:false});assert(after.some(r=>r[6]>.003),'Suspended dust disappeared after contact');
 assert.deepEqual(emit(9.12),first,'Dust depends on seek order');
 assert(!emit(57).length);
 console.log(tag,groups.length,'groups',model.streams.length,'releases',first.length,'kernels at +9.12 s')
}
for(const k of U.matchMap.S12.keys)assert.ok(dist(A.center(A.tracks[0],k[0]),k.slice(1,4))<1e-5);
const rim=A.outer;rim.prepare();
let maxCount=0;let lo=10000;
for(let i=0;i<=60*28;i++){
 const t=i/60;let members=0;
 function member(a,b,w,d,c,n){
  assert.ok([...a,...b,w,d,...c,...n].every(Number.isFinite));
  for(const p of [a,b]){
   if(p[2]<410&&Math.abs(p[1])<32)lo=Math.min(lo,p[0]);
   assert.ok(p[2]>=.28);
  }
  ++members
 }
 rim.draw(t,{member});maxCount=Math.max(maxCount,members);
}
assert.ok(maxCount>240 && maxCount<600);
assert.ok(lo>32,'The moving sheet must clear the other tower');
assert.ok(rim.edgeAt(10.2)[1]>rim.edgeAt(8.4)[1]);
assert.ok(rim.edgeAt(10.2)[2]<rim.edgeAt(8.4)[2]);
assert.ok(rim.releases.length>520);
assert.deepEqual([...new Set(rim.releases.map(q=>q.lane))],[0,1,2,3]);
for(const q of rim.releases){
 const s=rim.carry(q,0);assert.ok(dist(s,q.p)<.00001);
 assert.ok(q.t<=rim.hit);assert.ok(rim.carry(q,8).every(Number.isFinite))
}
const collect=t=>{let q=[];rim.air(t,o,(p,...s)=>q.push([...p,...s]));return q};
const pair=collect(8.4);
assert.ok(pair.length>200 && collect(10.2).length>300);
const views=RIGS.find(r=>r.id==='R5214');
assert.equal(views.frameAtZero,1712);
assert.equal(views.poses.length,views.interval[1]-views.interval[0]+1);
assert.ok(views.poses.every(p=>p.length===8&&p.every(Number.isFinite)));
assert.ok(collect(rim.hit+8).length>100);
assert.ok(collect(52).length===0);
assert.deepEqual(collect(8.4),pair);
console.log('Woolworth view',rim.hit,'maxMembers',maxCount,'min x against north face',lo,'kernels at +8/+10/+15/+28',...[8,10,15,28].map(t=>collect(t).length));
for(const [id,zero] of [['R0639',2462],['R5192',1210]]){
 const a=RIGS.find(x=>x.id===id),b=CLIPS.find(x=>x.id===id);
 assert.equal(a.frameAtZero,zero);
 assert.equal(a.interval[1]-a.interval[0]+1,a.poses.length);
 assert.equal(b.camera,id);
 assert.ok(!b.url.includes(':'));
}
for(const [key,,a,t,b] of U.southStudy.shots){
 for(const s of [a,(t+a)/2,t,(t+b)/2,b]){
  const view=U.southStudy.lens(key,s);
  assert(view.length===7&&view.every(Number.isFinite)&&view[5]>0,key);
 }
}
console.log('Passed • deterministic wakes, clock, position and viewpoint checks');
