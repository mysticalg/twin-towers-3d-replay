/* node tools/test_steel_routes.cjs
   Reproduce the in-scene estimates. These checks establish internal
   consistency, not correspondence of a given donor to the historical steel. */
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
vm.runInThisContext(read('lib/steelInspector.js'),{filename:'lib/steelInspector.js'});
const U=SiteStudy, M=U.steelRoutes, T=U.T;
M.prepare();U.westFork.prepare();
const dist=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]));
const near=(p,q,tol=1e-7)=>assert(dist(p,q)<tol,JSON.stringify([p,q]));
const ctx=()=>({scene:new T.Scene(),shared:{}});
const ids=Object.keys(M.byID);
assert.equal(ids.length,22);
const {WG,GE,GN,F20,F17,B4,B5}=M.byID;
const options={...U.opts,city:true,towers:true,illustrated:true,debris:true,trails:true,clouds:true};
for(const e of M.defs){
 assert(e.claim<=e.rel&&e.rel<e.at&&e.at<e.stop&&e.stop<18,e.id);
 assert.equal(e.base,e.w===1?U.C1:U.C2);
 near(e.origin,U.wall(e.w,e.side,e.j*1.016,U.S.z[e.w][e.floor],-.16));
 near(M.center(e,e.rel),e.origin);
 near(M.flight(e,e.at-e.rel),e.point);
 near(M.center(e,e.at+.00000001),e.point,2e-5);
 near(M.center(e,26),e.seat);
 near(M.velocity(e,0),e.v);
 assert(M.cuts.includes('cf>='+e.claim.toFixed(6)));
 assert(Math.abs(e.first)+0<=29.00001&&e.first+e.cols-1<=29.00001,e.id);
 for(const b of M.defs){
  if(e.index<=b.index||e.side!==b.side||e.w!==b.w)continue;
  assert(Math.abs(e.origin[2]-b.origin[2])>=(e.rise+b.rise)*.5||Math.abs(e.j-b.j)>=(e.cols+b.cols)*.5,e.id+' vs '+b.id)
 }
 for(const b of U.westFork.panels){
  if(e.w!==2||e.side!==b.face)continue;
  const y=e.side===3?1:0;
  assert(Math.abs(e.origin[2]-b.p[2])>=(e.rise+b.bays*3.658)*.5||Math.abs(e.origin[y]-b.p[y])>=(e.cols+b.cols)*.508-.01,e.id+' vs '+b.key)
 }
 for(const wide of [false,true]){
  const v=M.sight(e,e.stop,wide);
  assert.equal(v.length,7);assert(v.every(Number.isFinite)&&v[5]>4&&v[6]>1&&v[6]<122,e.id);
  if(wide){
   const [x,y,z,a,b,h,fov]=v;
   const cam=new T.PerspectiveCamera(fov,1,.01,8000);
   const d=h/(2*Math.tan(fov*Math.PI/360)),t=Math.PI/180;
   cam.position.set(x+d*Math.sin(a*t)*Math.cos(b*t),y+d*Math.cos(a*t)*Math.cos(b*t),z+d*Math.sin(b*t));
   cam.up.set(0,0,1);cam.lookAt(x,y,z);cam.updateMatrixWorld();
   for(let i=0;i<=40;i++){
    const {x,y,z}=new T.Vector3(...M.center(e,U.mix(e.rel,e.stop,i/40))).project(cam);
    assert(Math.max(Math.abs(x),Math.abs(y))<.96&&Math.abs(z)<1,e.id+' plan clipped')
   }
  }
 }
 const elapsed=e.at-e.rel;
 let prev=e.origin[2];
 for(let i=0;i<=120;i++){
  const dt=elapsed*i/120,t=e.rel+dt,q=M.pose(e,t),v=M.velocity(e,dt);
  assert(q.p[2]<=prev+.0001&&v[2]<0,e.id+' descent');prev=q.p[2];
  assert(Math.abs(q.q.length()-1)<1e-7);
  near(M.flight(e,dt+.0001).map((a,i)=>(a-q.p[i])*10000),v,.002);
  for(const j of [-1,0,1])for(const k of [-1,0,1]){
   const [x,y,z]=q.point(e.width*.5*j,e.rise*.5*k);
   const [u,w]=U.S.centre[e.w];
   if(dt>.5)assert(Math.max(Math.abs(x-u),Math.abs(y-w))>U.H-.51||z>=U.facadeFront(e.w,t),e.id+' inside lower façade');
   if(dt<elapsed-.18)assert(z>=U.groundStudy.surface(x,y,t+e.base)-.3,e.id+' entered a pile before contact')
  }
 }
 if(!e.axis){
  const at=e.stop+.51,q=M.pose(e,at);
  let min=100,max=-100;
  for(let j=-4;j<=4;j++)for(let k=-8;k<=8;k++){
   const [x,y,z]=q.point(e.width*j/8,e.rise*k/16);
   const d=z-U.groundStudy.surface(x,y,at+e.base);
   max=Math.max(max,d);min=Math.min(min,d)
  }
  assert(min<=.28&&max>=.2,e.id+' at support '+min+' '+max)
 }
}
assert.equal(WG.w,1);assert.equal(WG.f,'W');assert.equal(WG.cols,3);
assert.equal(WG.kind,'aerial');assert(WG.bare);
const rib=U.winterGarden.ribs[2];
assert(WG.seat[0]>rib[0]&&WG.seat[0]<rib[1]&&WG.seat[1]<U.winterGarden.cy);
assert(GE.seat[0]-WG.seat[0]>40&&GN.seat[1]>U.winterGarden.cy);
assert.equal(F20.cols,3);
assert(Math.abs(dist(M.pose(F20,19).point(0,-F20.rise/2),F20.anchor)-7.62)<.001);
assert(Math.abs(F17.seat[2]-M.wfcZ(17))<1);
assert(M.lineOfImpact(23)===B5.at&&M.lineOfImpact(8)<B5.stop);
assert(B4.at<B5.at&&B4.seat[2]>B5.point[2]);
assert(M.pose(B4,19).point(0,-B4.rise/2)[1]<=M.wallY);
let last=-1;
for(let i=23;i>=8;i--){
 if(i===13)continue;
 const cut=M.lineOfImpact(i),height=M.center(B5,cut)[2];
 assert(last<cut);last=cut;
 assert(Math.abs(height-M.bankZ(i)-6.78)<.01)
}
const c=ctx(),paint=M.make(c),mesh=c.scene.children[0];
function geom(t,o=options){
 paint(t,o);assert(mesh.count<=mesh.instanceMatrix.count);
 return mesh.instanceMatrix.array.slice(0,mesh.count*16)
}
const sample=geom(U.C1+11.5),post=geom(U.C1+40);
assert.equal(geom(U.C2+4).length,0);
assert.deepEqual(sample,geom(U.C1+11.5));
assert.deepEqual(post,geom(U.END-1));assert(post.every(Number.isFinite));
assert.equal(geom(U.C1+16,{...options,debris:false}).length,0);
assert.equal(geom(U.C1+16,{...options,slice:true}).length,0);
assert(geom(U.C1+16,{...options,city:false}).length<post.length);
function air(t,o=options){
 const rows=[];M.air(t,o,{ell:(p,...params)=>rows.push([...p,...params])});
 assert(rows.flat().every(Number.isFinite));return rows
}
const a=air(U.C1+10);assert(a.length>75);
assert(air(U.C1+18).length>0);assert(air(U.C1+30).length>0);assert(air(U.C1+35).length===0);
assert(air(U.C1+10,{...options,trails:false}).length===0);
assert.deepEqual(a,air(U.C1+10));
const g=ctx(),b=new U.Batch();b.box(0,0,1,1,1,1,0x111111);
const draw=U.winterGarden.install(g,b);
draw(U.C1+20,options);
const roof=g.scene.children[1].geometry.attributes;
assert(roof.position.count>30000&&roof.position.count===roof.finalNode.count);
for(const a of Object.values(roof))assert(a.array.every(Number.isFinite));
draw(U.C1+20,{city:false});assert(!g.scene.children.some(n=>n.visible));
const scoped=M.optics({id:'WG',dust:false},options);
assert(scoped.debris&&scoped.city&&!scoped.trails&&!scoped.clouds&&options.clouds);
// Check the explainer's five launch cases against the actual motion model.
const article=read('docs/steel-routes.html');
const cases=article.slice(article.indexOf('const heights='),article.indexOf('function showEnergy()'));
const energyFor=vm.runInNewContext(cases+';motion');
const wg=M.byID.WG;
for(const floor of [70,78,86,94,102]){
 const h=U.S.z[1][floor];
 const v=energyFor(floor);
 const e={...wg,origin:[wg.origin[0],wg.origin[1],h]};
 let a=0,b=16;
 for(let i=0;i<54;i++){
  const mid=(a+b)*.5;
  if(M.flight(e,mid)[2]>e.point[2])a=mid;else b=mid
 }
 const l=-e.tau*Math.expm1(-a/e.tau);
 e.v=[0,1].map(i=>(e.point[i]-e.origin[i]-M.wind[i]*(a-l))/l).concat(e.vz);
 assert(dist(M.flight(e,a),e.point)<1e-7);
 assert(dist(v,[Math.hypot(...e.v.slice(0,2)),Math.hypot(...e.v),Math.hypot(...M.velocity(e,a))])<1e-8);
 if(floor===86){
  assert(dist(e.v,wg.v)<1e-7);
  assert.deepEqual(Array.from(v,x=>(x*x*5/2000).toFixed(2)),['2.34','2.46','9.83'])
 }
}
console.log(M.defs.length+' site pieces, '+M.defs.length*121+' flight samples, all plan cameras, '+post.length/16+' members, segmented vault, deterministic scrubbing and emissions verified.');
