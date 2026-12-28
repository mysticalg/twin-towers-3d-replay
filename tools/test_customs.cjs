const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const f of ["lib/three.min.js","data/SITE.js","data/NORTH.js","data/SOUTH.js","data/UPRIGHT.js","data/INSIDE.js","data/CORE_SECTIONS.js","north/core-layout.js","north/objects.js","north/spire.js","north/origins.js","north/falling.js","data/NORTH_RELEASES.js","lib/clock.js","lib/fabric.js","lib/northUprights.js","lib/southSpan.js","lib/southSteel.js","lib/southBreak.js","lib/coreBasement.js","lib/coreSections.js","lib/district.js","lib/customs.js","lib/aftermath.js"]){
 vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'),{filename:f})
}
const U=SiteStudy, A=U.customs,G=U.groundStudy,{C1}=U,after=C1+22;
const parts=[], meshes=[];
A.install({},(b,name)=>{
 const mesh=b.mesh(null);
 mesh.name=name;meshes.push(mesh);
 for(const k of ['position','normal','albedo','mark'])
  assert(mesh.geometry.attributes[k].array.every(Number.isFinite),name+' invalid '+k);
 return mesh
},parts);
function show(t,city=true){
 for(let f of parts)f(t,{city});
 return meshes.filter(m=>m.visible).map(m=>[m.name,+m.position.z.toFixed(5)])
}
assert.equal(show(C1).length,1);
assert.equal(show(C1+7).length,1);
assert.equal(show(after,false).length,0);
const post=show(after);assert.equal(post.length,3);
assert(post.some(([s])=>s.includes('garage')));
let last=Infinity;
for(let i=0;i<=135;i++){
 const t=C1+i*.15,z=G.surface(-16,66,t);
 assert(z<=last+1e-5,'centre moves upwards');last=z;
 assert.equal(G.at(6,32,t,-16,66),z);
 assert.equal(G.surface(-30,96,t),32);
}
assert(last<A.levels.at(-1),'B3 daylight');
assert.equal(G.surface(28,73,after),1.35);
for(const shape of A.voids)assert(A.test(shape,-16.5,66.5));
const mid=show(C1+12);show(C1);assert.deepEqual(show(after),post);assert.deepEqual(show(C1+12),mid);
for(const lens of ['garage','up','joint']){
 for(const aspect of [9/16,16/9]){
  const [x,y,z,a,e,h,f]=A.camera(lens,aspect),deg=Math.PI/180;
  const d=h*Math.max(1,1.02/aspect)/2/Math.tan(.5*f*deg);
  const eye=z+d*Math.sin(e*deg),level=A.levels[lens==='joint'?10:11];
  assert(eye>level+.8&&eye<level+2.5,lens+' '+eye);
 }
}
console.log('PASS · WTC 6 frames, clearance, cuts, basement depth and scrub continuity')
