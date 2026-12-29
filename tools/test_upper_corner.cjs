const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html');
globalThis.window=globalThis;
globalThis.location={search:'',hash:'',protocol:'https:'};
const files=Array.from(html.matchAll(/<script src="([^"?]+\.js)/g),q=>q[1]);
for(const f of files){
 if(f==='lib/interface.js')break;
 vm.runInThisContext(read(f),{filename:f})
}

const U=SiteStudy;
const q=(i,o={flash:true,faint:false,puffs:true})=>{
 let dots=[],puffs=[];
 U.upperCornerLights(i*1001/30000,o,(p,r,v)=>dots.push([p,r,v]));
 U.cornerWisp(i*1001/30000,o,{ell:(...a)=>puffs.push(a)});
 return {dots,puffs}
};
const d=q(70),e=q(50,{flash:true,faint:true});
assert.equal(d.dots.length,1);assert.equal(e.dots.length,1);
assert.ok(d.puffs.length>6);assert.ok(d.dots[0][2]>e.dots[0][2]*5);
assert.deepEqual(q(70,{flash:false,puffs:true}).puffs,d.puffs);
assert.equal(q(70,{flash:false,puffs:true}).dots.length,0);
assert.equal(q(70,{flash:true,puffs:false}).puffs.length,0);
assert.equal(q(50).dots.length,0);
assert.ok(q(68).puffs.length>0);
assert.equal(q(120).puffs.length,0);
assert.equal(q(73).dots.length,0);
assert.ok(d.dots[0][0].every((v,j)=>Math.abs(v-[93.9,-68.6,344.4][j])<.18));
let max=0;
for(let t=160;t>0;t-=.25){
 const a=q(t,{flash:true,faint:true,puffs:true});
 assert.deepEqual(a,q(t,{flash:true,faint:true,puffs:true}));
 assert.ok(a.puffs.flat(2).every(Number.isFinite));
 if(a.dots.length)assert.ok(t<53&&t>47||t>69&&t<72);
 max=Math.max(max,a.puffs.length)
}
// Measurements are tied to the source time, not the previously displayed frame.
const opt={...U.opts,towers:true,clouds:true,illustrated:true,trails:true,puffs:true};
const model=U.cloudModel({});
function run(t){
 const out=[];
 model(U.C2+t,opt,(...args)=>{
  assert.ok(args.slice(0,7).every(Number.isFinite));
  assert.ok(args.slice(3,6).every(s=>s>0));
  out.push(args.slice(0,7))
 });
 return out
}
const first=run(8.4);
run(10.2);
assert.deepEqual(run(8.4),first);
assert.ok(first.length>=100);
console.log("South upper corner and wake checks passed");
