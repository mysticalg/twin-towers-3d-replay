/* The exported register comes from the 3D model. Use --write to refresh it. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const f of ["lib/three.min.js","data/SITE.js","data/NORTH.js","data/SOUTH.js","data/UPRIGHT.js","data/INSIDE.js","data/CORE_SECTIONS.js","north/core-layout.js","north/objects.js","north/spire.js","north/origins.js","north/falling.js","data/NORTH_RELEASES.js","lib/clock.js","lib/fabric.js","lib/northUprights.js","lib/southSpan.js","lib/southSteel.js","lib/southBreak.js","lib/coreBasement.js","lib/coreSections.js"]){
 vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'),{filename:f})
}
const U=SiteStudy,A=U.coreSections,T=U.T,dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const B=U.coreBasement;
const out=['tower,plan_line,system,wall,wall_base,member,low_el_ft,high_el_ft,east_of_centre_m,north_of_centre_m,role,source_page'];
for(const w of [1,2]){
 const plan=B.build(w),[cx,cy]=U.S.centre[w],z=B.z;
 const exterior=plan.axes.filter(c=>!c.core),gaps=exterior.filter(c=>c.gap);
 assert.equal(new Set(plan.axes.map(q=>q.id)).size,131);
 assert.equal(exterior.length,84);
 assert.equal(plan.base.filter(b=>b.owner<500).length,w===1?84:73);
 assert.equal(plan.base.filter(b=>b.owner>=500).length,w===1?47:51);
 assert.equal(plan.base.filter(b=>b.pier).length,w===2?8:0);
 assert.equal(plan.links.filter(b=>b.kind==='transfer').length,w===2?12:0);
 assert.deepEqual(gaps.map(a=>a.id),w===1?[]:[142,145,230,233,245,251,315,318,409,427,430]);
 const points=new Set();
 for(const b of plan.base){
  const key=b.a.map(x=>x.toFixed(3)).join('/');
  assert(!points.has(key),'overlapping posts '+key);points.add(key)
 }
 for(const c of plan.axes){
  const posts=plan.legs.filter(p=>p.owner===c.id);
  const toBase=posts.filter(b=>b.lo===242);
  assert.equal(toBase.length,c.pair?2:c.gap?0:1);
  if(c.pair){
   for(const e of c.seats)assert(posts.some(p=>p.v===e));
   const [a,b]=c.seats;
   assert(a[1]<c.apex[1]&&b[1]>c.apex[1]);
   assert(Math.abs(dist(a,b)-(c.pair[3]-c.pair[4])*.3048)<.00001)
  }
  if(!c.core){
   const pos=c.face%2?c.x0:c.y0;
   assert(Math.abs(pos-[1,1,-1,-1][c.face]*U.S.half)<.00001)
  }
  const rows=posts.slice();
  if(c.apex)rows.push({id:(c.pair?'PT':'T')+c.id,a:c.apex,lo:c.pair?c.pair[0]:c.gap[2],hi:'',bearing:true});
  for(const b of rows)out.push([w,c.id,c.core?'core':'perimeter',c.side||'',c.core?'':c.gap?'no':'yes',b.id,b.lo,b.hi,
   (b.a[0]-cx).toFixed(4),(b.a[1]-cy).toFixed(4),b.bearing?'bearing':b.pier?'support':c.gap||c.pair?'upper stem':'column',
   c.pair?'Book 3 p'+c.pair[6]:c.core?'Book 3 lower schedules':'Book 2 p'+(w===1?[64,65,67,68]:[69,70,66,71])[c.wall/100-1]].join(','))
 }
 const ctx={sectionStudio:true,scene:new T.Scene(),shared:{}},batch=A.create(ctx,w);
 const spec={feet:true,below:true,scenario:w===1?'A':'C',buried:true,ties:true,braces:true};
 const check=t=>{
  const f=batch.draw(t,spec);
  assert.equal(f.visible,0);
  assert.equal(f.basement.bases,plan.base.length);
  assert.equal(new Set(f.hits.map(r=>r[0])).size,131);
  const a=batch.mesh.instanceMatrix.array.slice(0,16*batch.mesh.count);
  assert(a.every(Number.isFinite));
  for(let j=14;j<a.length;j+=16)assert(a[j]<=.001,'a member above grade');
  return Buffer.from(a.buffer)
 };
 const zero=check(0);batch.draw(8.13,{...spec,buried:false});
 assert.deepEqual(check(32.9),zero);
 assert(batch.draw(8,{...spec,buried:false}).visible>0);
 for(const axis of plan.axes){
  const f=batch.draw(18,{...spec,column:axis.id,solo:true});
  assert(f.basement.focus&&f.hits.length>0,'select '+axis.id);
  if(axis.gap)assert.equal(f.basement.bases,2,"show both bearing posts "+axis.id);
  assert(f.hits.every(h=>h[0]===axis.id));assert(f.focus.every(Number.isFinite))
 }
 const basic=batch.draw(4,{...spec,braces:false,ties:false});
 assert.equal(basic.basement.bases,plan.base.length);
 assert(basic.basement.links<plan.links.length);
 assert.equal(basic.basement.links,plan.links.filter(k=>k.kind==='transfer'||k.kind==='header').length);
 assert(!batch.draw(8,{...spec,below:false,buried:false}).basement);
 console.log('WTC',w,plan.axes.length,'lines selectable,',plan.base.length,'posts to base,',gaps.length,'perimeter lines over openings')
}
const csv=out.join('\n')+'\n',file=path.join(root,'data/basement.csv');
if(process.argv.includes('--write'))fs.writeFileSync(file,csv);
assert.equal(fs.readFileSync(file,'utf8').replace(/\r/g,''),csv);
console.log('PASS · geometry, schedule, full and isolated views, seeks and CSV')
