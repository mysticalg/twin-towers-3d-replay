/* Local reproducibility and clearance checks for the 3D windows, not a flight log. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2]||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html');
globalThis.window=globalThis;
globalThis.location={search:'',hash:'',protocol:'https:'};
const files=Array.from(html.matchAll(/<script src="([^"?]+\.js)/g),q=>q[1]);
for(const f of files){
 if(f==='lib/interface.js')break;
 vm.runInThisContext(read(f),{filename:f})
}
if(process.argv[2])for(const v of ['airData.js','airCraft.js','airTraffic.js'])vm.runInThisContext(fs.readFileSync(v,'utf8'),{filename:v});
const U=SiteStudy,T=U.T,R=U.airTracks,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const ctx={scene:new T.Scene(),camera:new T.PerspectiveCamera(27,16/9,.3,16000),renderer:{domElement:{height:1080}},shared:{Sun:{value:new T.Vector3()},Air:{value:new T.Vector3()}}};
const layer=U.makeAirTraffic(ctx);let close=[Infinity],jet=[Infinity],near=[Infinity],fast=[0],tilt=[0],spin=[0],maxPolice=0;
const ids=new Set(R.cues.map(e=>e.id));assert.equal(R.tracks.length,25);assert.equal(ids.size,R.tracks.length);
for(const p of R.tracks){
 assert.equal(R.at(p,p.t-1e-4),null);assert.equal(R.at(p,p.end+1e-4),null);
 for(const [dt,...xyz]of p.pts){
  let q=R.at(p,p.t+dt);assert(dist(xyz,q.point)<.001,p.id)
 }
 let last;
 for(let i=0;i<Math.ceil((p.end-p.t)*5);i++){
  const t=p.t+i*.2,q=R.at(p,t),[x,y,z]=q.point;
  assert([x,y,z,...q.v,q.tilt,q.bank,q.yaw,q.opacity].every(Number.isFinite));
  if(q.speed>fast[0])fast=[q.speed,p.id,t];
  if(Math.abs(q.v[2])>tilt[0])tilt=[Math.abs(q.v[2]),p.id,t];
  if(last){let s=Math.abs(q.yaw-last.yaw)/.2;if(s>spin[0])spin=[s,p.id,t]}
  last=q;
  const members=R.members(t,p.edit?'edit':p.broad?'survey':'');
  maxPolice=Math.max(maxPolice,members.filter(s=>s.crew==='police').length);
  for(const k of members)if(k.id!==p.id){
   const d=dist(q.point,R.at(k,t).point);if(d<close[0])close=[d,p.id,k.id,t]
  }
  for(let j of [1,2,7]){
   const [cx,cy]=j===7?[31,160]:U.S.centre[j],h=j===7?187:418;
   if(j===1&&t>U.C1+4||j===2&&t>U.C2+4)continue;
   const d=Math.hypot(Math.max(0,Math.abs(x-cx)-(j===7?56:32)),Math.max(0,Math.abs(y-cy)-32),Math.max(0,z-h));
   if(d<near[0])near=[d,p.id,j,t]
  }
 }
}
for(let i=-3400;i<=16;i++){
 let dt=i*.01,t=U.A2+dt,plane=U.approach(2,dt);
 for(const p of R.members(t)){
  let pt=R.at(p,t).point;
  for(let x of [0,-18,-36,-49]){
   const v=plane.nose.clone().addScaledVector(plane.front,x),d=dist(v.toArray(),pt);
   if(d<jet[0])jet=[d,p.id,t]
  }
 }
}
console.log({close,jet,near,fast,tilt,spin,maxPolice});
let triangles=0;
for(const c of R.cues){
 const p=R.byId.get(c.id);
 assert(c.t>=p.t&&c.t<=p.end);
 const q=R.at(p,c.t);ctx.camera.position.set(q.point[0]+23,q.point[1],q.point[2]);
 layer.update(c.t,{helicopters:true,flightClip:c.t,flightStudy:p.edit?'edit':p.broad?'survey':''});
 const m=layer.models.get(c.id);assert(m&&m.group.visible,c.id);
 for(let x of m.group.children){
  assert(x.geometry.getAttribute('position').array.every(Number.isFinite));
  assert(x.geometry.getAttribute('normal').array.every(Number.isFinite));
  assert(x.geometry.boundingSphere.radius>3);
  triangles=Math.max(triangles,x.geometry.index.count/3)
 }
 assert(dist(q.point,m.group.position.toArray())<.00001)
}
assert(!R.members(52172).some(p=>p.id==='guard'));
assert.equal(R.tracks.filter(p=>p.edit).length,3);
for(const p of R.tracks.filter(p=>p.edit))assert(!R.members(p.t+.6).some(k=>k.id===p.id));
layer.update(37700,{helicopters:false});assert(!layer.root.visible&&layer.visible.length===0);
layer.update(37700,{helicopters:true});assert(layer.visible.length>=4);
layer.update(37700,{helicopters:true,isolate:true});assert.equal(layer.visible.length,0);
layer.update(6700,{helicopters:true});assert.equal(layer.visible.length,0);
assert(near[0]>25&&close[0]>35&&jet[0]>75&&fast[0]<78&&spin[0]<.60&&maxPolice<=3);
console.log(R.tracks.length+' flight windows, '+R.cues.length+' cues, '+triangles+' triangles at most per mesh');
