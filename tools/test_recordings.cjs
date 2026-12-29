/* Deterministic timing and input tests, no network or real audio devices. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.resolve(__dirname,'..',n),'utf8');
const runtime={SiteStudy:{},URLSearchParams,atob,console},U=runtime.SiteStudy;
const execute=n=>vm.runInNewContext(read(n),runtime,{filename:n});
const archive={R3154:{start:300}};U.recordings=archive;
execute('data/sound-index.js');assert.equal(U.recordings,archive);execute('lib/listening.js');
const info=U.boomIndex,p=U.soundPlan(info),html=read('index.html'),js=read('lib/player.js');
assert.equal(p.cues.length,28);
assert.equal(new Set(p.cues.map(x=>x.id)).size,28);
assert.equal(p.windows.length,7);
// The film splice has no absolute source timestamp, even during playback.
assert.equal(p.cut,39270);
assert.equal(p.compareAt(p.cut),null);
assert.equal(p.compareAt(p.cut+4.9),null);
assert.equal(p.compareAt(p.cut+10),null);
assert.equal(p.interlude(p.cut-8),true);
assert.equal(p.interlude(p.cut+10),false);
for(const [k,slot,from,d] of [['C',39270.18,1.29,4.68],['M',39275.10,2,4.73]]){
 const clip=p.compareAt(slot);
 assert.equal(p.at(slot),null);
 assert.equal(clip.k,k);assert.equal(clip.wall,null);
 assert.ok(Math.abs(clip.pos-from)<1e-6);
 assert.ok(Math.abs(clip.end-slot-d)<1e-6);
 assert.equal(p.compareAt(clip.end),null);
}
assert.equal(p.at(null),null);
assert.equal(p.at(39004),null);
assert.equal(p.at(41000),null);
assert.equal(p.at(62442.5),null);
for(const w of p.windows){
 assert.equal(p.at(w.wall-.001),null);
 assert.equal(p.at(w.wall).k,w.k);
 assert.equal(p.at(w.end),null);
}
for(const c of p.cues){
 if(c.t==null){
  assert.ok(['C01','M01'].includes(c.id));assert.equal(p.entry(c),null);
  continue;
 }
 const w=p.at(c.t);
 assert.ok(w&&w.k===c.key);
 assert.ok(Math.abs(w.pos-c.src)<.00002,c.id);
 assert.ok(Math.abs(c.t-info[c.key].zero-c.offset)<.00002);
 assert.ok(p.entry(c)>=w.wall&&p.entry(c)<c.t);
}
for(const [k,r] of Object.entries(info)){
 assert.deepEqual(Object.keys(r.assets).sort(),['listen','one']);
 assert.equal(r.marks.some(m=>'review'in m),false);
 for(const [v,f] of Object.entries(r.assets)){
  const str=read('data/'+f);
  assert.ok(str.startsWith("SiteStudy.soundAsset('"+k+'-'+v+"','"));
  assert.ok(str.length>r.duration*14000);
  execute('data/'+f);
 }
}
assert.ok(html.indexOf('lib/listening.js')<html.indexOf('lib/player.js'));
assert.ok(js.includes('player.sound?.sync()')&&js.includes('player.sound?.arm()'));
const ids=new Map(),events={},sources=[],times={time:0};
class E{
 constructor(){this.children=[];this.classList={contains(){return false},add(){},remove(){},toggle(){}};this.style={};this.dataset={};this.hidden=false;this.value='76';this.offsetTop=0;this.width=900;this.height=92}
 focus(){this.focused=true}
 get valueAsNumber(){return +this.value}
 setAttribute(k,v){this[k]=v;if(k==='data-key')this.dataset.key=v}
 addEventListener(name,cb){this['on'+name]=cb}
 append(el){this.children.push(el)}
 replaceChildren(){this.children=[]}
 getContext(){return {clearRect(){},fillRect(){}}}
}
for(const m of html.matchAll(/id="(listen\w+)"/g)){assert.ok(!ids.has(m[1]));ids.set(m[1],new E())}
const get=n=>{const out=ids.get(n);assert.ok(out,n);return out};
get('listenPanel').hidden=true;get('listenInterlude').hidden=true;get('listenNow').hidden=true;
runtime.document={getElementById:get,createElement:()=>new E(),hidden:false,addEventListener:(name,cb)=>events[name]=cb};
runtime.location={hash:''};
runtime.requestAnimationFrame=()=>1;
runtime.performance={now:()=>++times.time*80};
let now=10,ctx;
runtime.window={addEventListener:(name,cb)=>events[name]=cb,AudioContext:class{
 constructor(){ctx=this;this.state='running'}
 get currentTime(){return now}
 createGain(){return {gain:{setTargetAtTime(){}},connect(){}}}
 async decodeAudioData(data){return {duration:(data.byteLength-332)/12000}}
 createBufferSource(){return {connect(){},disconnect(){},start(...args){sources.push({node:this,args})},stop(){this.stopped=true}}}
}};
const state={scene:'replay',reverse:true,speed:4,t:37300,playing:false};
let lens;
const mock={state,jump(t){assert.ok(Number.isFinite(t));state.t=t},pause(){state.playing=false;lens?.sync()},play(){state.playing=true;lens.sync()},reverse(){state.reverse=!state.reverse},changeSpeed(n){state.speed=n},setLoop(a,b,enabled){assert.equal(enabled,false)}};
const done=()=>new Promise(ok=>setImmediate(ok));
async function test(){
 lens=U.listen(mock);
 assert.equal(lens.version,'one');assert.equal(ctx,undefined);
 lens.begin('S','S01');
 assert.equal(state.playing,false);
 await done();
 assert.equal(state.speed,1);assert.equal(state.reverse,false);assert.equal(lens.active,'S-one');
 const first=sources.at(-1);
 assert.ok(Math.abs(first.args[1]-(18.19-1.6-10+1105/24000))<1e-6);
 state.t+=5;lens.sync();assert.equal(first.node.stopped,true);
 state.speed=1.5;lens.sync();assert.equal(lens.active,'');
 state.speed=1;lens.sync();assert.equal(lens.active,'S-one');
 state.reverse=true;lens.sync();assert.equal(lens.active,'');
 lens.begin('P','N01');await done();assert.equal(lens.active,'P-one');
 get('listenModes').children[1].onclick();await done();assert.equal(lens.active,'P-listen');
 get('listenModes').children[0].onclick();await done();assert.equal(lens.active,'P-one');
 get('listenMute').onclick();assert.equal(lens.active,'');
 get('listenMute').onclick();assert.equal(lens.active,'P-one');
 lens.begin('W','W01');await done();
 assert.equal(lens.active,'W-one');assert.ok(Math.abs(sources.at(-1).args[2]-2.04)<.0001);
 state.t=62448;lens.sync();assert.equal(lens.active,'');
 state.t=62451.15;lens.sync();assert.equal(lens.active,'W-one');
 const oldTime=state.t;
 lens.begin('C','C01');await done();
 assert.ok(lens.direct);assert.equal(lens.active,'C-one');
 assert.equal(state.playing,false);assert.equal(state.t,oldTime);
 now+=5;lens.sync();assert.equal(lens.active,'');assert.equal(lens.direct,false);
 lens.begin('M','M01');await done();assert.equal(lens.active,'M-one');assert.equal(state.t,oldTime);
 runtime.document.hidden=true;events.visibilitychange();assert.ok(!lens.active);
 runtime.document.hidden=false;events.visibilitychange();
 runtime.location.hash='#hear=C01';events.hashchange();assert.equal(get('listenPanel').hidden,false);assert.equal(state.t,oldTime);
 runtime.location.hash='#hear=N03';events.hashchange();assert.equal(state.t,p.entry(p.find('N03')));
 lens.begin('S','S02');mock.jump(720);lens.sync();await done();assert.equal(state.playing,false);
 // Switching mix during the first load should preserve the selected lead-in.
 runtime.document.head={append(script){
  const key=Object.keys(U.boomIndex).find(k=>Object.values(U.boomIndex[k].assets).some(f=>script.src==='data/'+f));
  assert.ok(key);script.remove=()=>{};
  execute(script.src);script.onload()
 }};
 lens.begin('S','S04');
 get('listenModes').children[1].onclick();await done();
 assert.equal(lens.active,'S-listen');
 assert.equal(state.t,p.entry(p.find('S04')));
 mock.pause();assert.equal(lens.active,'');
 const decoder=ctx.decodeAudioData;
 ctx.decodeAudioData=async()=>{throw Error('test decoder failure')};
 const hold=state.t;
 lens.begin('C','C01');await done();
 assert.equal(lens.active,'');assert.equal(lens.direct,false);assert.equal(state.t,hold);
 ctx.decodeAudioData=decoder;
 lens.begin('C','C01');await done();assert.equal(lens.active,'C-listen');
 assert.equal(state.t,hold);get('listenStop').onclick();assert.equal(lens.active,'');
 // The full 1x timeline must play both, even if the listener never opens Booms.
 get('listenModes').children[0].onclick();
 get('listenClose').onclick();
 state.t=39262;mock.play();await done();
 assert.equal(get('listenInterlude').hidden,false);
 assert.equal(lens.active,'');
 for(const [t,k,d] of [[39271,'C',3.86],[39276,'M',3.83]]){
  state.t=t;lens.sync();await done();
  assert.equal(lens.active,k+'-one');assert.equal(lens.direct,false);
  assert.equal(get('listenPanel').hidden,true);
  assert.equal(get('listenInterlude').hidden,false);
  assert.match(get('listenNow').textContent,/Recording time unknown/);
  assert.ok(Math.abs(sources.at(-1).args[2]-d)<.00001);
  const prior=sources.at(-1);mock.pause();assert.equal(prior.node.stopped,true);
  assert.equal(get('listenInterlude').hidden,true);
  mock.play();assert.equal(lens.active,k+'-one');
  state.speed=2;lens.sync();assert.equal(lens.active,'');
  state.speed=1;lens.sync();assert.equal(lens.active,k+'-one');
  state.reverse=true;lens.sync();assert.equal(lens.active,'');
  state.reverse=false;lens.sync();
  if(k==='C'){state.t=39274.9;lens.sync();assert.equal(lens.active,'')}
 }
 get('listenSkip').onclick();assert.equal(lens.active,'');
 assert.ok(state.playing);assert.equal(get('listenInterlude').hidden,true);
 state.t=39281;lens.sync();state.t=39271;lens.sync();
 assert.equal(lens.active,'C-one');
 get('listenToggle').onclick();
 assert.equal(get('listenPanel').hidden,false);
 assert.doesNotMatch(get('listenTime').textContent,/EDT/);
 assert.equal(get('listenStart').textContent,'Play in Replay');
 get('listenStart').onclick();assert.equal(state.t,39262);assert.equal(state.playing,true);
 assert.equal(get('listenStatus').textContent,'Street comparison coming up');
 state.t=39276;lens.sync();assert.equal(lens.active,'M-one');
 assert.match(get('listenNow').textContent,/Murray Street/);
 get('listenStop').onclick();assert.equal(lens.active,'');assert.ok(state.playing);
 assert.equal(get('listenStatus').textContent,'Comparison skipped');
 state.t=39281;lens.sync();assert.equal(get('listenNow').hidden,true);
 lens.begin('M','M01');await done();assert.ok(lens.direct);assert.equal(state.t,39281);
 assert.equal(state.playing,false);get('listenStop').onclick();assert.equal(lens.active,'');
 console.log('28 recording markers, 10 assets, one octave, mute, seeking, late loads, playback rate, source gaps and two independent street clocks and the labelled 1x comparison passed.');
}
test().catch(e=>{console.error(e);process.exitCode=1});
