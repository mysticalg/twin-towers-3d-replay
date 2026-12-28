const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
globalThis.window=globalThis;
function read(f){vm.runInThisContext(fs.readFileSync(path.join(root,f),"utf8"),{filename:f})}
for(const f of ["lib/three.min.js","data/SITE.js","data/NORTH.js","data/SOUTH.js","data/UPRIGHT.js","data/INSIDE.js","data/CORE_SECTIONS.js","north/core-layout.js","north/objects.js","north/spire.js","north/origins.js","north/falling.js","data/NORTH_RELEASES.js","lib/clock.js","lib/fabric.js","lib/northUprights.js","lib/southSpan.js","lib/southSteel.js","lib/southBreak.js","lib/coreBasement.js","lib/coreSections.js","lib/district.js","lib/customs.js","lib/aftermath.js"]){
 vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'),{filename:f})
}
const U=SiteStudy,T=U.T;
U.landingStudy={eligible:()=>true,at:r=>[r.fit.where.x,r.fit.where.y,.164]};
read('lib/districtAir.js');read('lib/coverageStudy.js');read('lib/coverageMesh.js');
const F=U.dustFront,C=U.landingStudy.coverage,[x,y,onset]=F.sources[2];
const approx=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' differs from '+b);
const r={key:4,fit:{where:{x,y},release:onset-20},end:onset-1,floor:85,agent:{}};
const a={base:true,k:0,r,x,y,end:r.end};
const d={r,groups:[a,{}],start:r.end-4,seed:12};
assert.equal(C.displayScale(null,a,r.end),1);
assert.equal(C.displayScale({...d,groups:[a]},a,r.end),1);
assert.equal(C.displayScale(d,a,d.start),1);
const extent=C.displayScale(d,a,r.end);
assert.ok(extent>=.55&&extent<=.79);
const loose=C.displayScale(d,{...a,base:false,k:2},r.end);
assert.ok(loose>=.26&&loose<=.55);
approx(F.arrival(x,y),onset+8.6);
for(let phi=0;phi<6.24;phi+=.1){
 const dt=19+phi*4,dist=F.front(2,onset+dt).d*F.outline(2,phi);
 approx(F.arrival(x+dist*Math.sin(phi),y+dist*Math.cos(phi)),onset+dt);
}
assert.equal(F.arrival(9000,9000),Infinity);
assert.equal(C.patina(a,r.end),0);
assert.equal(C.patina(a,onset+20),1);
assert.ok(C.patina(a,onset+10)<.2);
assert.equal(C.patina({...a,r:{},x:9000},onset+200),1);
assert.equal(C.patina({...a,r:{},x:9000},onset+1),0);
const scene=new T.Scene(),p=C.patches(scene),cfg={enabled:true,mode:'model',stains:true,draw:1};
function draw(t,selected){
 p.reset();p.add(r,t,cfg,selected);p.finish();
 const m=scene.children[0],attrs=m.geometry.attributes;
 if(!p.count)return 0;
 return attrs.shape.getW(0)
}
assert.equal(draw(r.end-1,false),0);
approx(draw(r.end+.5,false),1);
approx(draw(onset+19,false),2);
approx(draw(onset+19,true),-2);
approx(draw(r.end+.5,false),1);
r.agent.record={};assert.equal(draw(onset+28,false),0);
console.log('OK. Front radius, time reversal, detached and intact scale, selection, exclusion.');
