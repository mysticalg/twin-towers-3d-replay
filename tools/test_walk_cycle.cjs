/* node tools/test_walk_cycle.cjs · Route timing, stair contacts and footfall direction. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html');
globalThis.window=globalThis;
globalThis.location={search:'',hash:'',protocol:'https:'};
const files=Array.from(html.matchAll(/<script src="([^"?]+\.js)/g),q=>q[1]);
for(const f of files){
 if(f==='lib/peopleForm.js')break;
 if(!f.startsWith('data/')&&f!=='lib/firestudy.js'&&f!=='lib/openings.js'&&files.indexOf(f)>=files.indexOf('lib/interface.js')&&files.indexOf(f)<files.indexOf('lib/egressRoutes.js'))continue;
 vm.runInThisContext(read(f),{filename:f})
}

const {escapeRoutes:R,peopleDesign:D,egressStudy:E}=SiteStudy;
const close=(a,b,eps=2e-6)=>assert(Math.abs(a-b)<eps,a+' vs '+b);
let steps=0,contacts=0,samples=0;
const hRange=[.85,.96,1.05];
for(const w of R.towers)for(const stair of R.stairs[w]){
 for(let k=1;k<stair.v.length;k++){
  const a=stair.v[k-1],b=stair.v[k],dz=b[2]-a[2];
  const n=stair.beats[k]-stair.beats[k-1];
  assert(Number.isInteger(n)&&n>0);
  if(!dz)continue;
  assert.equal(n,R.treadCount(dz));steps+=n;
  const start=stair.nx[k-1],span=stair.nx[k]-start;
  for(const direction of [-1,1])for(const height of hRange){
   let prev=null;
   for(let j=1;j<n*4;j++){
    const u=j/4,at=direction<0?1-u/n:u/n;
    const o=stair.sample(start+span*at,0,{});
    o.stepNumber*=direction;o.stepRise*=direction;
    // Evaluate just after the changeover if the inverse lands on a tread boundary.
    if(j%4===0)o.stepNumber=Math.round(o.stepNumber);
    close(o.stepRun*n,2.8);close(o.stepRise*direction*n,dz);
    if(prev!=null)close(o.stepNumber-prev,.25);
    prev=o.stepNumber;
    const i=Math.floor(o.stepNumber),q=D.feet(o,height,{});
    const a=(i&1)?q.rThigh:q.lThigh,b=(i&1)?q.rBend:q.lBend;
    assert(Object.values(q).every(Number.isFinite));
    if(q.lock>.99999){
     const x=height*(.391*Math.sin(a)+.409*Math.sin(a-b));
     const z=o.z+q.rise+height*(.8-.391*Math.cos(a)-.409*Math.cos(a-b));
     // The same foot must stay still over all samples of one tread.
     close(x+u*o.stepRun,(Math.floor(u+1e-7)+.5)*o.stepRun-Math.min(.041,o.stepRun*.146),.00001);
     close(z,stair.v[k-(direction>0?1:0)][2]+(Math.floor(u+1e-7)+(direction>0?1:0))*o.stepRise,.00001);
     contacts++
    }
   }
  }
 }
}
const actors=E.build().morning.people,shared={};
let marked=0;
for(const t of [33720,36166.13]){
 for(const a of actors){
  if(!a.steps.length||a.at>t||t>=a.end)continue;
  const o=E.state(a,t,shared,true);if(!o||o.away)continue;
  const d=D.wardrobe(a),g=D.motion(a,o,t,d,false);
  assert(Number.isFinite(g.phase+g.amplitude),a.id);
  if(o.p.kind==='stairs'){
   assert(Number.isFinite(o.stepNumber));
   if(o.stepRise&&o.stepEdge>1.15)marked++;
   const again=E.state(a,t,{},true);close(o.stepNumber,again.stepNumber);
   if(o.p.end>t+.02){
    const next=E.state(a,t+.02,{},true);
    assert(next.stepNumber>=o.stepNumber-1e-5,a.id+' walked backwards');
    if(o.p.end>t+.021&&o.p.start<t-.021&&o.index===next.index){
     const last=E.state(a,t-.02,{},true);
     if(o.index===last.index)close(o.speed,Math.abs(next.d-last.d)/.04,.001)
    }
   }
  }else assert(o.stepNumber==null,a.id);
  if(o.kind==='lift'||!o.speed)assert.equal(g.amplitude,0);
  samples++
 }
}
assert(contacts>100000&&marked>100&&steps>10000&&samples>10000);
console.log(steps+' treads, '+contacts+' foot contacts, '+samples+' actor samples and '+marked+' samples away from landings');
