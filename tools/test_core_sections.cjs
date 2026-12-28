/* No network, DOM or WebGL required. Run with node tools/test_core_sections.cjs. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
for(const f of ["lib/three.min.js","data/SITE.js","data/NORTH.js","data/SOUTH.js","data/UPRIGHT.js","data/INSIDE.js","data/CORE_SECTIONS.js","north/core-layout.js","north/objects.js","north/spire.js","north/origins.js","north/falling.js","data/NORTH_RELEASES.js","lib/clock.js","lib/fabric.js","lib/northUprights.js","lib/southSpan.js","lib/southSteel.js","lib/southBreak.js","lib/coreBasement.js","lib/coreSections.js"]){
 vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'),{filename:f})
}
const U=SiteStudy,A=U.coreSections,T=U.T,dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
assert.equal(A.samples.length,12);
assert.equal(new Set(A.samples.map(a=>a.tower+'-'+a.column)).size,9);
for(const w of [1,2]){
 const ctx={sectionStudio:true,scene:new T.Scene(),shared:{}};
 const set=A.create(ctx,w);
 for(const scenario of w===1?['','A','B']:['','C','D']){
  const plan=set.getModel(scenario,true);
  assert.equal(plan.axes.length,47);
  const keys=plan.parts.filter(p=>p.sample);
  console.log('WTC',w,scenario||'as built',plan.parts.length,'connected runs',keys.map(p=>p.sample.sample));
  for(const q of plan.axes){
   let end=0;
   for(const p of q.spans){
    assert(p.hi>p.lo);
    assert(p.lo>=end-.0001);
    if(!scenario)assert(abs(p.lo-end)<.03);
    if(p.base)assert(p.hi<=q.heel+.01);
    end=p.hi;
    if(p.sample){
     for(const k of [0,.26,.97,1]){
      const parts=A.shape(p,k);
      assert(Math.abs(parts.reduce((s,a)=>s+dist(a.a,a.b),0)-p.span)<.002);
      for(let i=1;i<parts.length;i++)assert(dist(parts[i-1].b,parts[i].a)<1e-7)
     }
    }
   }
   assert(Math.abs(end-U.S.roof[w])<.01);
  }
  for(const t of [-.2,0,1,3.17,4,5.6799,5.68,6.53,6.54,7.92,10,11.8,13,14,15,17,19,22,23.22,24.29,25.45,27.8,29,33,37]){
   const a=set.draw(t,{scenario});
   let n=0;
   for(const p of plan.parts){
    const s=a.states[p.j];if(!s)continue;
    let k=dist(A.node(p,s,p.lo),A.node(p,s,p.hi));
    assert(Number.isFinite(k)&&(p.shoe||Math.abs(k-p.span)<.12),'bad length '+p.id+' @ '+t+' s = '+k+' vs '+p.span);
    n++;
   }
   assert.equal(n,a.visible);
   assert(set.mesh.instanceMatrix.array.slice(0,16*set.mesh.count).every(Number.isFinite));
   if(t===0)assert.equal(a.airborne,0)
  }
  if(scenario&&w===2){
   assert(!A.piece(plan.index[903],294.26));
   if(scenario==='C'){
    const p=A.piece(plan.index[801],U.S.z[2][80]+.9144);
    assert(p.joined&&Math.abs(p.span-7.3152)<1e-4);
    assert.equal(A.piece(plan.index[801],304.01),p);
   }
  }
 }
 const typical=w===1?'A':'C';
 const frame=set.draw(0,{scenario:typical});
 assert(frame.beams>8700&&frame.bracing>220,'missing original framing');
 const diagonals=set.draw(0,{scenario:typical,ties:false});
 const horizontals=set.draw(0,{scenario:typical,braces:false});
 assert.equal(diagonals.beams,0);assert.equal(diagonals.bracing,frame.bracing);
 assert.equal(horizontals.bracing,0);assert.equal(horizontals.beams,frame.beams);
 for(const t of [195.999/30,196.001/30]){
  const q=set.draw(t,{scenario:typical}),s=set.draw(t-.0002,{scenario:typical});
  assert(Math.abs(q.beams-s.beams)<20&&Math.abs(q.bracing-s.bracing)<6,'frame replacement @ '+t)
 }
 for(const r of A.samples.filter(b=>b.tower===w)){
  const p=frame.plan.parts.find(p=>A.sampleOn(p.sample,r.sample));
  assert(p,'assigned stock missing '+r.sample);
  const sweep=Number.isFinite(p.release)?[-1,p.release,p.release+.92,p.release+p.touch-.55]:[-1,6.53,12.398,22,29.704,32.6];
  for(const t of sweep){
   const s=set.draw(t,{selected:r.sample,solo:true,scenario:typical});
   assert(s.focus?.every(Number.isFinite)&&s.legs?.length,'lost sample '+r.sample+' @ '+t);
   assert.equal(s.visible,1);
   assert(Math.abs(s.legs.reduce((n,e)=>n+dist(e.a,e.b),0)-p.span)<.002,'deformed length '+r.sample);
   if(r.joint)assert(s.weld?.every(Number.isFinite))
  }
  for(const fit of [0,.22,.57,.79,1]){
   const a=set.draw(0,{selected:r.sample,fit,column:r.column});
   assert(a.focus&&a.legs?.length,'Missing '+r.sample);
   if(fit===1){
    const p=a.legs[0].a,q=a.legs.at(-1).b;
    assert(Math.abs(p[0]-U.S.centre[w][0]-r.east_m)<.002);
    assert(Math.abs(q[1]-U.S.centre[w][1]-r.north_m)<.002);
    if(r.joint)assert(Math.abs(a.weld[2]-(U.S.z[2][80]+.9144))<.0002);
    else {assert(Math.abs(r.model_low_m-p[2])<.003);assert(Math.abs(r.model_high_m-q[2])<.003)}
   }
  }
 }
 // Ground Zero constrains final appearance, not release times. Check the
 // kinematics independently from the source tracks at the high ends.
 const plan=set.getModel(typical,true),feet=plan.parts.filter(p=>p.atFoot);
 assert.equal(new Set(feet.map(p=>p.id)).size,47);
 const still=plan.axes.filter(a=>a.stump>0);
 assert.equal(still.length,w===1?14:0);
 const postTops=[];
 for(const q of plan.axes){
  const run=q.spans.filter(p=>p.atFoot);
  assert.equal(run[0].lo,0);
  assert(abs(run.at(-1).hi-A.foundation.cut)<1e-6);
  assert(abs(run.reduce((s,p)=>s+p.span,0)-A.foundation.cut)<1e-5);
  assert(abs(run.filter(p=>p.kept).reduce((s,p)=>s+p.span,0)-q.stump)<1e-5);
  const upper=run.filter(p=>!p.kept);
  assert(upper.every(p=>Number.isFinite(p.release)&&p.release===upper[0].release));
  for(const p of run){
   const times=p.kept?[-1,11,13,25,40]:[0,...[-1e-6,0,1e-6,.11,.33,.55,.85,1].map(k=>p.release+k*p.hinge.duration),40];
   let previous;
   for(const t of times){
    const st=A.state(p,t),a=A.node(p,st,p.lo),b=A.node(p,st,p.hi);
    assert(abs(dist(a,b)-p.span)<1e-5,'base length '+q.id+' at '+t);
    assert(Math.min(a[2],b[2])>-.0001,'member below lobby datum '+q.id);
    if(t<=0)assert(dist(a,[q.x,q.y,p.lo])<1e-5&&dist(b,[q.x,q.y,p.hi])<1e-5);
    if(previous&&abs(t-p.release)<.00001)assert(dist(previous,b)<.0002,'jump at release');
    if(p.kept&&t===40&&abs(p.hi-q.stump)<.0001)postTops.push(b[2]);
    previous=b;
   }
  }
 }
 if(w===1){
  assert.equal(postTops.length,14);assert(Math.max(...postTops)>23&&Math.min(...postTops)<8);
  const at=t=>plan.axes.filter(a=>a.spans.find(p=>p.atFoot&&!p.kept).release>t);
  assert(at(27).length>at(31.65).length);
  assert(at(31.65).length>=3&&at(32.85).length===0);
 }
 const atGrade={scenario:typical,feet:true,below:true,ties:true,braces:true};
 const late=set.draw(40,atGrade);
 assert(feet.every(p=>late.states[p.j]),'low members disappeared');
 assert.equal(!!late.last,w===2);
 if(w===2){
  const {x,y}=plan.index[1001],[a,b]=late.last;
  assert(dist(a,[x,y,-21.336])<.0001&&abs(dist(a,b)-10.9728)<.00001);
  assert(b[2]<0);
  assert(!set.draw(34,{...atGrade,solo:true,column:905}).last);
  assert(set.draw(34,{...atGrade,solo:true,column:1001}).last);
  assert(!set.draw(34,{...atGrade,below:false}).last)
 }
 const baseHash=t=>{set.draw(t,atGrade);return Buffer.from(set.mesh.instanceMatrix.array.slice(0,16*set.mesh.count).buffer)};
 const stateT=w===1?31.53:24.128,initial=baseHash(stateT);
 baseHash(40);baseHash(0);assert.deepEqual(baseHash(stateT),initial);
 console.log('Low frame',w,feet.length,'runs,',postTops.length,'estimated posts, below-grade record',!!late.last);
 const hash=t=>{set.draw(t);return Buffer.from(set.mesh.instanceMatrix.array.slice(0,16*set.mesh.count).buffer)};
 const before=hash(8.49);hash(23.71);hash(-.1);assert.deepEqual(hash(8.49),before)
}
// Check every supported sample against the detailed North study. Pixels
// between these samples are interpolated and are deliberately omitted here.
// At the observed start of each puff, the outlet must still sit on a wall.
vm.runInThisContext(fs.readFileSync(path.join(root,'data/CORE_OUTLETS.js'),'utf8'));
assert.equal(CORE_OUTLETS.length,9);
for(const p of CORE_OUTLETS){
 const t=p.keys[0][0];
 assert(U.facadeFront(p.w,t)>p.pos[2]+1,p.key+' appears after the wall');
}
for(const [tick,height]of [[252,211.72],[262,203.37],[276,211.72],[281,203.37]]){
 assert(U.facadeFront(1,tick/30)>height+6)
}
assert(U.facadeFront(1,14)<-8);
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'');
const falling=new Map(read('north/data/falling-sections.csv').trim().split(/\r?\n/).slice(1).map(l=>{
 const [id,k,,x,y,z]=l.split(',');return [id+'/'+k,[+x,+y,+z]]
}));
const contours=JSON.parse(read('north/data/remnants.json')).frames[3];
const engine=w=>A.create({sectionStudio:true,scene:new T.Scene(),shared:{}},w);
const north=engine(1);
let checked=0;
for(const q of A.released){
 for(const k of q.supports){
  const p=q.id==='arm'?contours[k][0].slice(0,3):falling.get(q.id+'/'+k);
  const s=north.draw(k/30,{scenario:'A',column:q.column,solo:true});
  assert(s.traces[q.id]?.measured&&dist(p,s.traces[q.id].pose.p)<.00001,q.id+' at '+k);
  checked++
 }
}
assert.equal(checked,349);
console.log('Matched',checked,'North fit samples across five contours and sections.');

// Reproject the supporting geometry against the Wall Street marks in the
// original 1440 x 1080 image. C is the separate reference on the North wall.
const south=engine(2);
const rig=JSON.parse(read('data/WALL_STREET.js').split('window.RIGS.push(')[1].split(');')[0]);
const dot=(a,b)=>a.reduce((z,x,i)=>z+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
function project(p,frame){
 const i=frame-rig.interval[0],v=sub(p,rig.origins[i]);
 const [a,e,r,sx,sy,u,k,d]=rig.poses[i].map((b,j)=>j<3?b*Math.PI/180:b);
 const [ca,ce,cr]=[a,e,r].map(Math.cos),[sa,se,sr]=[a,e,r].map(Math.sin);
 const x=dot(v,[-ca,sa,0]),y=dot(v,[-sa*se,-ca*se,ce]);
 const f=d/(d-dot(v,[sa*ce,ca*ce,se]));
 return [u+sx*f*(cr*x+sr*y),k-sy*f*(cr*y-sr*x)]
}
const obs=new Map();
for(const row of read('data/south-uprights.csv').trim().split(/\r?\n/).slice(1)){
 const [name,i,,,u,v]=row.split(',');
 if(!obs.has(+i))obs.set(+i,{});
 obs.get(+i)[name]=[+u,+v]
}
const med=a=>{const b=a.sort((x,y)=>x-y);return .5*(b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])};
const comparison=['source_frame,feature,source_u,source_v,model_u,model_v,reference_du,reference_dv,raw_px,relative_px'];
for(const [name,column,z,count]of [['A',905,221.7,55],['B',908,207.4,40]]){
 const err=[],rel=[];
 for(const [i,s]of obs){
  if(!s[name])continue;
  const t=(i-rig.frameAtZero)/rig.rate;
  const shot=south.draw(t,{scenario:'C',column,solo:true});
  const pred=project(A.follows(shot,column,z),i);
  const offset=sub(s.C,project(U.southSpan.anchor(t,2),i));
  const d=sub(s[name],pred);
  err.push(Math.hypot(...d));rel.push(Math.hypot(...sub(d,offset)));
  comparison.push([i,name,...[...s[name],...pred,...offset,err.at(-1),rel.at(-1)].map(x=>x.toFixed(4))].join(','))
 }
 assert.equal(err.length,count);
 const m=med(err),r=med(rel);
 console.log(name,count,'South frames. Median pixels',m.toFixed(2),'relative to C',r.toFixed(2));
 assert(m<5.4&&r<1.55)
}
const report=comparison.join('\n')+'\n';
if(process.argv.includes('--export'))fs.writeFileSync(path.join(root,'data/core-south-check.csv'),report);
else assert.equal(read('data/core-south-check.csv').replace(/\r\n/g,'\n'),report);
// A detached rail must never link a free end to the standing stump.
// Evaluate the actual instancing data, not just the projected tip picks.
{
 const d=U.beams,ms=Spire.members(d.levels),ramp=(x,l,h)=>{let f=Math.max(0,Math.min(1,(x-l)/(h-l)));return f*f*(3-2*f)};
 function memberAt(data,i,a,t){
  const pos=(j,k)=>{const q=Math.floor(j)*3+k;return a[q]+(a[q+3]-a[q])*(j%1)};
  return [0,1].map(side=>{
   const j=i+side*6,h=data[i+18+side],r=1-ramp(t,291-.56*Math.max(0,h-186),382)*ramp(h,74,185);
   return [0,1,2].map(c=>{const p=pos(data[j],c);return p+(pos(data[j+1],c)-p)*data[j+2]+data[j+3+c]+(c===2?0:data[i+21+side*2+c]*r)})
  })
 }
 for(const sec of [0,22,24.7,25.3,26,27,28,29.704,31,32.45,33,36,40]){
  const t=sec*30,a=Spire.state(d,t);
  for(let i=0;i<ms.length;i+=25){
   const len=dist(...memberAt(ms,i,a,t));
   assert(len<17,`overspanned spire member ${i/25} at ${sec}s, ${len} m`);
  }
  for(const column of [506,606,507,607]){
   const runs=Spire.strands(d,column,t);
   assert.equal(runs.length,2);
   for(const run of runs)for(let i=1;i<run.length;i++){
    assert(dist(run[i-1],run[i])<10,`highlight across break on ${column} at ${sec}s`)
   }
   const gap=dist(runs[0].at(-1),runs[1][0]);
   if(!sec)assert(gap<.01);
   if(sec===29.704&&(column===506||column===606))assert(gap>95);
  }
 }
 console.log(ms.length/25,'North spire members checked, including both edges of the break at +29.704 s')
}
console.log('PASS · continuity, lengths, weld, impact gaps, projected positions and seeking');
function abs(x){return Math.abs(x)}
