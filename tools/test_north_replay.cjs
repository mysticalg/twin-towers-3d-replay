/* node tools/test_north_replay.cjs
   Replay must be able to start at the comparison cut, seek backwards to
   the first jets, and resolve the original North geometry without a movie. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
globalThis.window=globalThis;
globalThis.location={search:'',hash:'',protocol:'file:'};
for(const [,f]of read('index.html').matchAll(/<script src="([^"?]+\.js)/g)){
 if(f==='lib/interface.js')break;
 vm.runInThisContext(read(f),{filename:f})
}
const U=SiteStudy,detail=U.northDetail;
function geometry(n,tip=true,illustrated=true){
 const mesh=[];
 detail.geometry(n,{tip,illustrated},mesh);
 assert.equal(mesh.length%27,0);
 assert(mesh.every(Number.isFinite));
 assert(mesh.length/9<=46000,'vertex capacity at '+n);
 return mesh
}
const first=geometry(265.2),d=detail.source(),s=d.scene,parts=d.parts;
assert(first.length>5000);
assert.equal(d,detail.source());
for(const k of ['ridges','outflow','profiles','crown','hanging']){
 const bytes=fs.readFileSync(path.join(root,'north','data',k+'.bin'));
 assert(Buffer.from(d[k]).equals(bytes),k)
}
const tips=parts.assembly.edges.filter(q=>q.id.startsWith('Fork'));
assert.equal(tips.length,10);
assert.deepEqual(geometry(405.33,false,false),geometry(405.33,false,false));
assert(geometry(355,true,true).length>geometry(355,false,true).length);
assert(geometry(355,true,false).length<geometry(355,true,true).length);
for(let n of [67,103.5,164,232,268,326.5,401,417,557.8,612,660])geometry(n);
assert.deepEqual(geometry(265.2),first);
Object.assign(s,{parts,windows:d.windows,showWindows:true,showTrails:true,
 armPath:EastWake.armHistory(d.sections.arm),turning:d.smallParts.find(p=>p.id==='M105'),wake:[]});
for(let k=0;k<=95;k+=5){
 const q=parts.frames[175+k-parts.lo][0][0];
 s.wake.push([(175+k)/30,...q.slice(0,3).map((x,j)=>x+.52*q[j+3]+.85*q[j+6]),6.25+.014*k])
}
let stamps,links,moment;
const draw=makeField(s,d.ridges,1,(x,y,z,r,previous)=>{
 assert(Number.isFinite(x+y+z+r));
 stamps++;if(previous)links++;
 moment+=x*.7+y*.9+z*r
},()=>{});
function field(n,mode=1,selection=null,trails=true){
 s.showWindows=!selection;s.onlyOutlets=selection;s.showTrails=trails;
 stamps=links=moment=0;
 draw(n,mode,new Float32Array(120),false);
 return {stamps,links,moment}
}
const body=field(265),early=field(164),air=field(164,2);
assert(early.stamps>3300&&body.stamps>8000&&air.stamps>900);
assert(field(265,1,null,false).stamps<body.stamps);
assert.deepEqual(field(265),body);
const jets=['eastLobe','westLobe','northJet','westJet'];
for(const key of jets){
 const track=key==='westJet'?d.windows[key]:parts.jets[key];
 const t=Math.floor((track.first+track.last)*.5);
 assert(field(t,2,[key]).stamps>0,key);
 assert.equal(field(t,2,['unknown']).stamps,0,key);
 assert.equal(field(track.first-12,2,[key]).stamps,0,key);
}
assert.deepEqual(field(164,2),air);
assert.deepEqual(field(164),early);
console.log('North Replay: 10 branch paths, isolated jets, wakes, seek, full tables and vertex budget OK.',body,early,air);
