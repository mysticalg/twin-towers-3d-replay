// Clock, orientation, async image loads and release without a GPU.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),images=[];
let wake=0,allocated=0,dropped=0;
class Image{
 constructor(){images.push(this);this.naturalWidth=this.naturalHeight=2160}
 removeAttribute(k){assert.equal(k,'src');this.aborted=true}
}
class Texture{
 constructor(img){this.img=img;allocated++}
 dispose(){assert.ok(!this.dropped);this.dropped=true;dropped++}
}
class Vector{set(...v){this.value=v}fromArray(v){this.value=v}}
const T={Texture,Vector2:Vector,LinearFilter:1};
const U={T,C2:35939,smooth:(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),
 cameras:{U004:{frameAtZero:34416,interval:[34436,34780],
   poses:Array.from({length:345},(_,i)=>[0,0,0,0,0,720+i,540-i])}},
 player:{state:{camera:'match',scene:'replay'},compare:{current:{id:'U004'}},request(){wake++}}};
vm.runInNewContext(fs.readFileSync(path.join(root,'lib/wallDust.js'),'utf8'),{SiteStudy:U,Image});
let targets=0,draws=0;
const ctx={renderer:{setRenderTarget:()=>{},render:()=>{draws++}}},ray={};
const options={smoke:true,clouds:true,puffs:true,trails:true,wallDustFit:true};
const a=U.wallDust.init(ctx,ray,(source,uniforms)=>uniforms,(w,h)=>{
 assert.equal(w,720);assert.equal(h,540);targets++;
 return {texture:{},dispose(){targets--}}
});
const show=(n,o={})=>a.apply(35939+n*1001/60000,{...options,...o});
const get=k=>images.findLast(x=>x.src.includes('r'+String(k).padStart(2,'0')+'.webp')&&!x.aborted);
for(const n of [20,39,745])assert.equal(show(n),null);
for(const key in options)assert.equal(show(498,{[key]:false}),null);
for(const key of ['thinBank','wakeFocus','cutaway','slice'])assert.equal(show(498,{[key]:true}),null);
assert.equal(images.length,0);
assert.equal(show(498),null);
assert.equal(images.length,3);
assert.equal(a.state(),'loading');
const late=get(56).onload;
assert.equal(show(636),null);
late();assert.equal(allocated,0,'retired frame must not win a seek');
get(73).onload();assert.equal(wake,1);
let u=show(636);
assert.equal(a.state(),'ready');
assert.equal(u.study9.value.img,get(73));
assert.deepEqual(ray.wallCentre.value.value,[(720+298)/1440,(540-298)/1080]);
assert.equal(draws,1);assert.equal(targets,1);
U.player.state.camera='custom';U.player.compare.current=null;
assert.equal(show(636),u);assert.equal(draws,1);
assert.equal(a.state(),'ready','the medium must remain active while orbiting');
assert(Math.abs(u.tile9.value-6)<.00001);
assert(Math.abs(ray.wallActive.value-1)<.00001);
assert.equal(show(498),null);
assert.equal(dropped,1);
get(56).onerror();assert.equal(a.state(),'unavailable');
a.retry();assert.equal(show(498),null);
get(56).onload();
u=show(498);
assert.equal(ray.wallActive.value,1);
show(498.25);
[(720+229.125)/1440,(540-229.125)/1080].forEach((x,i)=>assert(Math.abs(ray.wallCentre.value.value[i]-x)<1e-9));
assert.equal(show(499).study9.value.img,get(56));
assert.equal(show(498,{thinBank:true}),null);
assert.equal(u.study9.value,null);
assert.equal(a.state(),'off');
assert.equal(ray.wallMedium.value,null);
assert.equal(ray.wallActive.value,0);
assert.equal(targets,0);
for(const direction of [1,-1]){
 U.player.state.reverse=direction<0;
 for(let i=0;i<=666;i++){
  const tick=direction>0?46+i:712-i;
  const k=Math.floor((tick-46)/8);
  if(!show(tick))images.findLast(x=>x.onload&&x.src.includes('r'+String(k).padStart(2,'0')+'.webp')).onload();
  const v=show(tick),slot=+v.study9.value.img.src.match(/r(\d\d)\.webp/)[1];
  assert(Math.abs(slot*8+v.tile9.value-(tick-46))<1e-5);
  assert.equal(slot,k);
  assert.ok(fs.existsSync(path.join(root,v.study9.value.img.src.split('?')[0])));
  assert(allocated-dropped<=3)
 }
}
a.release();assert.equal(allocated,dropped);
console.log('U004 OK. 667 samples forward and reverse, registration, free orbit, layer isolation, rapid seek, retry and bounded texture disposal.');
