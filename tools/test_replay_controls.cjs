/* Execute with node tools/test_replay_controls.cjs. Exercise the same data
   and timeline functions as the browser, without a GPU or external files. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html');
globalThis.window=globalThis;
globalThis.location={search:'',hash:'',protocol:'https:'};
const files=Array.from(html.matchAll(/<script src="([^"?]+\.js)/g),q=>q[1]);
let ui=false;
for(const f of files){
 if(f==='lib/interface.js')ui=true;
 if(ui&&f.startsWith('lib/')&&!/\/(floorheat|firestudy|egressRoutes|egressQueues|floorActivity|refuge|morning|floorRoutine|egressModel)\.js$/.test(f))continue;
 vm.runInThisContext(read(f),{filename:f})
}
const U=SiteStudy;
vm.runInThisContext(read('lib/layerPanel.js'));
vm.runInThisContext(read('lib/lenses.js').replace('U.lenses=setup','U.inspect={population,towerFire,sevenFire,towerDamage,sevenDamage}'));
const {population,towerFire,sevenFire,towerDamage,sevenDamage}=U.inspect;
const previous=["altNorth","altSouth","charcoal","city","clouds","colorParts","contactMarks","coreGaps","crossMarks","debris","deckBlend","deckContact","deckDatum","deckMotion","exposeHeat","faint","fallFigures","fires","flash","floorBlend","floorHeat","gestures","ground","helicopters","illustrateHeat","illustrated","keepFigures","measured","peel","people","peopleOnly","planes","puffs","reports","ribPoints","rollingDust","roomAir","schematicParts","seven","sevenDamage","sevenDust","sevenFires","showCourse","showPeopleCount","siteSmoke","smoke","smokeFill","soot","sootBlend","sootWash","standing","streetContext","streetPeople","sway","swayBoost","thermal","thinBank","throughDust","tip","towers","tracks","trails","uncertain","vehicles","wakeFocus","windowPeople","windows"];
const {groups,layers,topics}=U.layerPanel;
assert.deepEqual(layers.map(r=>r[1]).sort(),previous);
assert.equal(layers.filter(r=>r[0]==='site'&&r[1]==='helicopters').length,1);
assert.equal(layers.filter(r=>r[0]==='site'&&r[1]==='planes').length,1);
assert.equal(typeof U.opts.helicopters,'boolean');
assert.equal(new Set(topics.map(r=>r[0])).size,9);
for(const [g,id,label,detail] of layers){
 assert(groups.some(r=>r[0]===g));
 assert(label&&detail&&detail.length>=14,id);
 assert(id in U.opts,id);
}
function inspect(mode,t,o=U.opts){
 let pts=[0,0,0,0],outlines=[],sample=[];
 const mark=(k,x,y,z,r,a)=>{
  assert(Number.isFinite(x+y+z+r)&&r>0,mode+' '+t+' '+[x,y,z,r]);
  if(a?.id==='2-R004')sample=[x,y,z];
  pts[k]++
 };
 const wall=vertices=>{assert(vertices.length>2);assert(vertices.flat().every(Number.isFinite));outlines.push(vertices.length)};
 if(mode==='fire'){towerFire(1,t,o,mark);towerFire(2,t,o,mark);sevenFire(t,mark)}
 if(mode==='damage'){towerDamage(1,t,o,mark,wall);towerDamage(2,t,o,mark,wall);sevenDamage(t,mark)}
 if(mode==='people')population(t,mark);
 return {pts,outlines,sample}
}
const allOff={pts:[0,0,0,0],outlines:[],sample:[]};
for(const t of [0,U.A1-.01,64800]){
 for(const mode of ['damage','fire'])assert.deepEqual(inspect(mode,t),allOff);
}
const hour=33720,night=inspect('people',0),roster=U.egressStudy.build().morning;
const count=roster.people.filter(a=>a.at<=0&&a.end>0&&U.egressStudy.current(a,0)).length;
assert(count>700&&night.pts.reduce((sum,x)=>sum+x,0)===count,'Include night shifts');
const morning=inspect('people',hour),next=inspect('people',hour+6);
assert(morning.pts.every((n,k)=>k>2||n>0)&&morning.sample.length===3);
assert(next.sample[2]>morning.sample[2],'The selected firefighter ascends');
assert.deepEqual(inspect('people',hour),morning,'Scrub backwards');
for(const opt of [U.opts,{...U.opts,altSouth:true,altNorth:true,floorBlend:true}]){
 const damage=inspect('damage',hour,opt),fire=inspect('fire',hour,opt);
 assert.equal(damage.outlines.length,2);
 assert(damage.pts[1]>0&&damage.pts[2]>0&&damage.pts[3]===0);
 assert(fire.pts[0]>0&&fire.pts[1]>0&&fire.pts[2]>0);
 assert.equal(inspect('damage',U.C2,opt).outlines.length,1);
 assert.deepEqual(inspect('damage',U.C1,opt),allOff);
 assert(inspect('damage',53820,opt).pts[3]>0&&inspect('fire',53820,opt).pts[2]>0);
 for(const mode of ['damage','fire'])assert.deepEqual(inspect(mode,U.E7,opt),allOff)
}
console.log(layers.length+' switches, '+topics.length+' tools, '+count+' at midnight. All overlay checks passed.');
