/* Anonymous observations, projected survivor exits and optional illustrative motion.
   Survey projections, timed sightings and memorial totals are different populations. */
((U)=>{
'use strict';
const {T,V,Q,S,H,A1,A2,C1,C2,wall,clock,mix,curve,clamp,smooth,faceNames,rad}=U;
const data=PEOPLE,rows=data.rows,face={N:'North',E:'East',S:'South',W:'West'},fall=rows.filter(r=>r.kind==='fall');
const byID=Object.fromEntries(rows.map((r,i)=>[r.key,Object.assign(r,{idx:i+1})]));
const angle=r=>faceNames.indexOf(r.face)*90;
const fmt=x=>Number(x).toLocaleString('en-US');
const approx=x=>x<.5?'0':x<5?'<10':'≈'+fmt(Math.round(x/10)*10);
const span=x=>x[0]===x[1]?fmt(x[0]):fmt(x[0])+'–'+fmt(x[1]);
function counter(t){
 const towers=[1,2].map(w=>{
  let i=w-1,closed=t>=clock[w].fail;
  let exits=curve(t,data.curve[i])[0]*data.survivors[i];
  let events=fall.filter(r=>r.w===w&&r.t<=t).length;
  const morning=t<A1&&U.morning?U.morning.counts(w,t):null;
  let unknown=closed?0:Math.max(0,(morning?.inside??data.occupancy[i])-exits-events);
  return {w,events,closed,exits,unknown,morning,range:data.losses[i],size:data.occupancy[i]}
 });
 const flights=data.flights.filter(a=>t>=a[1]);
 const passengers=flights.reduce((s,a)=>s+a[2],0),crew=flights.reduce((s,a)=>s+a[3],0);
 let exits=0,events=0,unknown=0;
 for(const x of towers){exits+=x.exits;events+=x.events;unknown+=x.unknown}
 // Sighting counts are folded into a tower's historical outcome exactly once.
 const accounted=t>=C1?data.losses[2]:t>=C2?data.losses[1].map(n=>n+towers[0].events):[events,events];
 const range=accounted.map(x=>x+crew+passengers);
 return {towers,passengers,crew,events,unknown,exits,range,accounted}
}
const test=data.test,first=test.p[0],last=test.p.at(-1),g=9.80665;
const counts=new Map();
function define(r){
 const z=S.z[r.w],base=r.fl||97,fl=r.tag==='south2'?76:base;
 let a=r.bay!=null?(r.bay%100-29.5)*1.016:r.col!=null?(r.col%100-30)*1.016:r.sector==='north'?18:0;
 let width=r.grade==='window'?1.016:r.grade==='near'?5.08:r.grade==='band'?12:r.grade==='floor'?60:r.grade==='column'?3:59;
 let z0=z[fl],z1=z[fl+1],draw=r.fl&&r.grade!=='floor';
 if(!r.fl){
  z0=z[r.w===1?88:74];z1=z[110];
  if(r.grade==='corner'){
   a=({NE:25,SE:25,SW:-25})[r.sector];width=10
  }else if(r.label.startsWith('Upper')||r.label.startsWith('High'))z0=z[99];
  if(r.label.includes('above floor 103'))z0=z[104];
  if(r.label.startsWith('Above floor 98'))z0=z[99];
  if(r.label.startsWith('Above floor 95'))z0=z[96];
  if(/south/i.test(r.label)){width=18;a=r.face==='W'?-20:20}
  if(/north side/i.test(r.label)){width=18;a=r.face==='W'?20:-20}
  if(r.label.includes('centre'))width=14
 }
 // Lines with no usable height have a locator bracket only, never a synthetic height.
 let h=draw?(r.tag==='south2'?z[77]:z[fl]+1.32):(z0+z1)/2;
 let rank=faceNames.indexOf(r.face);
 let key=r.w+r.face+':'+a;
 let n=counts.get(key)||0;counts.set(key,n+1);
 let begin=r.kind==='climb'?r.start:r.tag==='south2'?r.start:r.t;
 let side=[0,.28,-.28,.5,-.5,.73,-.73,.92,-.92][n%9];
 Object.assign(r,{a,h,rank,begin,width,z0,z1,draw:!!draw,side,ordinal:n})
}
for(let r of rows)define(r);
function zone(r){
 return [wall(r.w,r.face,r.a-r.width*.5,r.z0,1),wall(r.w,r.face,r.a+r.width*.5,r.z0,1),
 wall(r.w,r.face,r.a+r.width*.5,r.z1,1),wall(r.w,r.face,r.a-r.width*.5,r.z1,1)]
}
function pointIn(x,y,arr){
 let k=arr.length-2,odd=false;
 for(let i=0;i<arr.length;k=i,i+=2){
  let a=arr[i],b=arr[i+1],c=arr[k],d=arr[k+1];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)odd=!odd
 }
 return odd
}
function support(x,y){
 for(let [id,h,rings] of S.low)if(rings.some(a=>pointIn(x,y,a)))return [id,h];
 const d=Math.hypot(x-61,y+9);
 return d<=22?[8,d<=20.3?.86:.69]:[0,0]
}
function roof(id,h,t,x,y){
 if(U.groundStudy)return U.groundStudy.at(id,h,t,x,y);
 let a=smooth(C2+8,C2+15,t),b=smooth(C1+9,C1+16,t);
 return h*(id===3?1-.36*a-.55*b:id===4?1-.59*a:id===5?1-.14*b:id===6?1-.32*b:1)
}
// Quadratic vertical drag. The reference speed and lateral release assumptions
// are illustrative parameters. Actual posture, wind, release and obstructions are unknown.
function descent(s,v0,vt){
 const a=Math.atanh(v0/vt);
 return vt*vt/g*Math.log(Math.cosh(g*s/vt+a)/Math.cosh(a))
}
function flight(r,assume,offset=0,scatter=0,terminal=53,lateral=r.side){
 const wp=r.tag==='pix'&&assume;
 const begin=wp?test.t:r.begin,t0=wp?test.t:r.t;
 const base=wp?28:r.a+offset;
 const v=.74+.15*(Math.floor(r.ordinal/2)%3)+scatter;
 function pos(t){
  if(wp){
   if(t<first[1]){
    let s=Math.max(0,t-begin);
    return [base,mix(H+.48,first[3],smooth(begin,first[1],t)),Math.max(first[4],test.z-descent(s,0,53))]
   }
   if(t<=last[1]){
    const ix=test.p.findIndex(q=>q[1]>=t),q=test.p[ix],p=test.p[Math.max(ix-1,0)];
    return q.slice(2).map((v,j)=>mix(p[j+2],v,clamp((t-p[1])/Math.max(1e-6,q[1]-p[1]))))
   }
   const dt=t-last[1],k=2.65*(1-Math.exp(-dt/2.65));
   return [last[2]+offset*k/3,last[3]+k*test.y+Math.max(0,scatter)*dt,last[4]-descent(dt,test.speed,terminal)]
  }
  if(r.kind==='climb'||r.tag==='south2'&&t<r.t){
   const f=r.kind==='climb'?clamp((t-begin)/(35879-begin)):clamp((t-begin)/(r.t-begin));
   let z=r.kind==='climb'?mix(r.h,S.z[1][84]+1.7,f):mix(S.z[2][79]+1.32,r.h,f);
   return wall(r.w,r.face,base,z,.48)
  }
  const s=Math.max(0,t-t0),k=7.8*(1-Math.exp(-s/7.8));
  return wall(r.w,r.face,base+lateral*k,r.h-descent(s,0,terminal),.48+Math.max(0,v)*k)
 }
 if(!(r.draw||wp))return null;
 if(r.kind==='climb')return {r,begin,until:35879,t0,finish:35879,pos,location:pos,climb:true};
 // Test intersections with each existing surface from high to low.
 let finish,where;
 let floors=[...new Set(S.low.map(a=>a[1]))].sort((a,b)=>b-a).concat([.86,.69,0]);
 for(let height of floors){
  let lo=t0,hi=t0+20;
  for(let j=0;j<21;j++){let m=(lo+hi)*.5;if(pos(m)[2]>height+.18)lo=m;else hi=m}
  let [x,y]=pos(hi),[id,h]=support(x,y);
  if(height!==h&&height>0)continue;
  finish=hi;where={id,h,x,y};break
 }
 function location(t){
  if(t<finish)return pos(Math.max(begin,t));
  let {x,y,id,h}=where;
  return [x,y,.18+roof(id,h,t,x,y)]
 }
 return {r,wp,begin,t0,finish,where,pos,location,v,lateral}
}
// A small set of release velocities keeps figures legible at a shared opening.
 // Pick a non-overlapping example with minimal change to the baseline.
 // These are display choices. Never treat the resulting scatter as surveyed.
const alternatives=[];
for(let j=0;j<=15;j++)for(let l=-7;l<=7;l++){
 const v=.24+j*.10,side=l*.168;alternatives.push([v,side,(v-.74)**2+side**2])
}
alternatives.sort((a,b)=>a[2]-b[2]);
const chosen=[];
function available(f){
 const {x,y,h}=f.where;
 for(let a=0;a<12;a++)if(support(x+.98*Math.cos(a*Math.PI/6),y+.98*Math.sin(a*Math.PI/6))[1]!==h)return false;
 for(let p of chosen)if(Math.abs(h-p.h)<1&&Math.hypot(x-p.x,y-p.y)<1.87)return false;
 for(let w of [1,2])if(Math.max(Math.abs(x-S.centre[w][0]),Math.abs(y-S.centre[w][1]))<H+1.15)return false;
 return true
}
function fittedExample(r){
 let f=flight(r,false);
 if(!f||f.climb)return f;
 if(!available(f)){
  for(let [v,side] of alternatives){
   let p=flight(r,false,0,v-f.v,53,side);
   if(available(p)){f=p;break}
  }
 }
 chosen.push(f.where);return f
}
const variants=[rows.map(fittedExample),rows.map(r=>r.tag==='pix'?flight(r,true):null)];
const guess=(r,o)=>r&&(variants[o?.wpAssumption?1:0][r.idx-1]||variants[0][r.idx-1]);
const active=o=>rows[o.personIndex-1];
function evidence(r,o){
 const f=guess(r,o);
 if(!f)return 'Area only';
 if(f.wp)return 'Conditional WPIX fit';
 if(f.climb)return 'Last reported level';
 return r.tag==='south2'?'From the last level':r.tag==='south3'?'From the last opening':r.grade==='window'?'Reported opening':'Approximate area'
}
function describe(f,t){
 if(!f)return '';
 if(f.climb)return t>=f.until?'Last reported near F84':'Between reported levels';
 if(t>=f.finish)return 'Estimated resting position';
 if(f.wp&&t>=first[1]&&t<=last[1]){
  const n=Math.round(327+(t-34724)*30000/1001);
  return test.p.some(a=>a[0]===n)?'WPIX sightline · assumed depth':'WPIX gap · interpolated'
 }
 if(f.wp)return t<first[1]?'Estimated start · WPIX test':'Estimated from WP01';
 if(t<f.t0)return 'Climb · estimated between levels';
 return t<=f.t0+.1?'Reported area · model start':'Estimated path'
}
function point(r,o,t){
 const f=guess(r,o);
 return f?f.location(clamp(t,f.begin,f.until??U.END)):wall(r.w,r.face,r.a,r.h,.57)
}
function lens(r,o,t,mode='start'){
 const f=guess(r,o),p=point(r,o,t);
 const a=angle(r);
 if(!f)return [...p,a,0,Math.max(r.z1-r.z0+14,r.width*1.57),24];
 if(mode==='all'){
  let p0=f.pos(f.begin),p1=f.location(f.finish);
  return [...p0.map((v,i)=>(v+p1[i])*.5),a+(r.face==='N'?59:34),12,Math.max(86,p0[2]-p1[2]+65),32]
 }
 const rest=!f.climb&&t>=f.finish;
 // When the South Tower faces WTC 4, keep the camera in the narrow street.
 const close=1-smooth(0,98,p[2]),gap=r.w===2&&r.face==='E';
 const pitch=gap?mix(6,89,1-smooth(47,137,p[2])):mix(5,74,close);
 const span=mix(mode==='follow'?16:r.grade==='band'?25:14,10,close);
 return [...p,a+mix(11,23,close),pitch,span,mix(33,60,close)]
}
function family(r){
 if(r.kind==='climb')return 'Climb';
 return r.grade==='window'?'Opening':r.grade==='near'?'Near opening':r.grade==='band'?'Area':r.grade==='column'?'Column':r.grade==='floor'?'Floor':r.grade==='corner'?'Corner':'Face'
}
const info={support,roof,counter,fmt,approx,span,rows,face,fall,byID,guess,active,lens,point,zone,angle,family,evidence,describe,flight};
U.peopleStudy=info;
// A single neutral figure is used for every record. There are no faces,
// assigned personal characteristics or inferred injuries.
function makePeople(ctx){
 const root=new T.Group();root.name='Anonymous observation models';ctx.scene.add(root);
 const instance=(geo,n)=>{
  let o=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.9,metalness:0,vertexColors:false}),n);
  o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(o);return o
 };
 // Standard-material shading requires its own modest daylight, so bake two
 // soft tones into an unlit, faceted mesh with normal-dependent shading.
 function shapes(geo,capacity){
  let p=instance(geo,capacity);
  p.material.dispose();
  p.material=new T.ShaderMaterial({vertexShader:`
    varying vec3 shade;
    void main(){
     vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
     float s=.50+.40*max(0.,dot(n,normalize(vec3(-.45,.82,.51))))+.12*max(0.,n.z);
     shade=instanceColor*s;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,fragmentShader:`varying vec3 shade;
    void main(){gl_FragColor=vec4(shade,1.);
    #include <colorspace_fragment>
    }`});
  p.setColorAt(0,new T.Color(0xffffff));return p
 }
 const ball=shapes(new T.SphereGeometry(1,10,7),rows.length*14);
 const shaft=shapes(new T.CylinderGeometry(.8,1,1,10),rows.length*15);
 const comps=[ball,shaft],guide=new T.Group();root.add(guide);
 const matrix=new T.Matrix4(),sy=new V(0,1,0),mid=new V(),dir=new V(),quat=new Q();
 const coat=new T.Color(0x74bcb1),slacks=new T.Color(0x364a59),neutral=new T.Color(0xd5d3c8),shoes=new T.Color(0x1d2a33),focus=new T.Color(0xf3ce8f);
 let prior=null,blueprint=[];
 function add(o,p,q,s,c){
  let i=o.count++;matrix.compose(p,q,s);o.setMatrixAt(i,matrix);o.setColorAt(i,c)
 }
 function human(r,f,t,highlight){
  const base=new V(...f.location(t)),a=angle(r),tuck=(r.idx%5)*.13;
  let inAir=!f.climb&&t>=f.t0&&t<f.finish;
  let rest=!f.climb&&t>=f.finish,climb=!inAir&&!rest;
  const k=inAir?clamp((t-f.t0)/(f.finish-f.t0)):rest?1:0,drift=Math.sin(4.3*k+.7*r.ordinal);
  const tilt=climb?-.06:mix(0,Math.PI/2,smooth(0,.94,k))+.19*Math.sin(6.28*k);
  const turn=climb?0:((r.idx%3)-1)*.22*Math.sin(k*3.14);
  const yaw=-a*rad+(rest||inAir?(.3+tuck*1.8)*smooth(0,1,k)*(r.idx%2?1:-1):0);
  const orient=new Q().setFromEuler(new T.Euler(tilt,turn,yaw,'ZXY'));
  const joint=(x,y,z)=>new V(x,y,z).applyQuaternion(orient).add(base);
  function oval(p,x,y,z,c){add(ball,p,orient,new V(x,y,z),c)}
  function limb(p,q,r,c){
   dir.copy(q).sub(p);let h=dir.length();dir.normalize();quat.setFromUnitVectors(sy,dir);
   add(shaft,mid.copy(q).lerp(p,.5),quat,new V(r,h,r),c)
  }
  const top=highlight?focus:coat,neck=joint(0,0,.536),head=joint(0,-.017,.685),hip=joint(0,0,-.03),chest=joint(0,0,.28);
  oval(hip,.176,.123,.144,slacks);oval(chest,.212,.139,.285,top);
  limb(joint(0,0,.09),joint(0,0,.4),.16,top);
  limb(neck,head,.072,neutral);oval(head,.099,.112,.139,neutral);
  for(const side of [-1,1]){
   let a=side,raising=climb?(a===1?.46:.17):inAir?.12*drift*a:0;
   const shoulder=joint(a*.169,0,.418),elbow=joint(a*(climb?.235:rest?.264:.27+.09*drift),climb?-.181:rest?.008:-.045,climb?.48+raising*.19:.158+raising*.7);
   const wrist=joint(a*(climb?.214:rest?.35:.385+.185*drift),climb?-.315:rest?-.013:-.088,climb?.686+raising*.19:-.065+raising);
   oval(shoulder,.088,.094,.094,top);limb(shoulder,elbow,.077,top);oval(elbow,.059,.062,.062,top);
   limb(elbow,wrist,.062,top);oval(wrist,.047,.045,.064,neutral);
   const bend=climb&&a===-1?.22:inAir?.08*(1+a*drift):0;
   const hi=joint(a*.09,0,-.04),knee=joint(a*(.113+.035*k),-.034-bend,-.453+.5*bend),ankle=joint(a*(rest?.175:.14+.055*k),.033+.75*bend,-.838+bend);
   limb(hi,knee,.094,slacks);oval(knee,.071,.07,.07,slacks);limb(knee,ankle,.072,slacks);
   oval(joint(a*(rest?.175:.14+.055*k),-.017+.75*bend,-.866+bend),.06,.112,.06,shoes)
  }
 }
 function stroke(a,c,dash=false,opacity=1,close=false){
  let geo=new T.BufferGeometry().setFromPoints((close?[...a,a[0]]:a).map(p=>new V(...p)));
  let mat=new (dash?T.LineDashedMaterial:T.LineBasicMaterial)({color:c,transparent:true,opacity,depthWrite:false,...(dash?{dashSize:1.2,gapSize:.68}:{})});
  let v=new T.Line(geo,mat);if(dash)v.computeLineDistances();
  guide.add(v)
 }
 function drawGuide(r,f){
  for(const x of [...guide.children]){guide.remove(x);x.geometry.dispose();x.material.dispose()}
  blueprint=[];
  if(!r)return;
  const frame=zone(r);
  if(!f?.wp)stroke(frame,0x92ffed,false,.96,true);
  if(!f)return;
  const sign=f.finish-f.begin;
  let positions=Array.from({length:151},(_,i)=>f.pos(f.begin+sign*i/150));
  stroke(positions,0xffce8b,true,.93);
  if(f.wp){
   let q=[];
   for(let i=0;i<test.p.length;i++){
    if(i&&test.p[i][0]!==test.p[i-1][0]+1){if(q.length>1)stroke(q,0x72fdea);q=[]}
    q.push(test.p[i].slice(2))
   }
   if(q.length>1)stroke(q,0x72fdea)
  }
  if(f.climb)return;
  // Alternate scenarios, not confidence limits. Keep each path tied to its
  // last supported area and evaluate its own first surface intersection.
  for(let side of [-1,1])for(let speed of [0,1]){
   const loc=f.wp?2:Math.min(5,.44*r.width),v=f.wp?1.05:speed?1.38:-.68;
   let h=flight(r,f.wp,side*loc,v,speed?66:42,f.lateral??r.side);
   let values=Array.from({length:97},(_,i)=>h.pos(h.t0+(h.finish-h.t0)*i/96));
   stroke(values,0xebdebe,true,.55);blueprint.push(h)
  }
  const p=f.where,center=p.h+.045;
  stroke(Array.from({length:48},(_,i)=>[p.x+1.43*Math.cos(Math.PI*i/24),p.y+1.43*Math.sin(Math.PI*i/24),center]),0xffda93,false,.9,true)
 }
 const state=ctx.people={root,guide,visible:[],count:0,stored:0,variants:()=>blueprint};
 return(t,o)=>{
  root.visible=!!o.people&&o.towers;
  state.visible.length=0;state.count=state.stored=0;
  if(!root.visible)return;
  const r=active(o),f=guess(r,o);
  let key=r?.key+':'+o.wpAssumption;
  if(prior!==key){prior=key;drawGuide(r,f)}
  let overview=ctx.view.view[5]>160;
  for(let obj of guide.children){obj.material.depthTest=!overview;obj.renderOrder=overview?200:0}
  guide.visible=!!(r&&o.showCourse&&t>=(f?.begin??r.t)-5&&t<=(f?.finish??r.t)+30);
  for(let m of comps)m.count=0;
  for(let row of rows){
   let j=guess(row,o);if(!j||t<j.begin||t>(j.until??Infinity))continue;
   let resting=t>=j.finish&&!j.climb;
   if(resting&&!o.keepFigures)continue;
   if(row.w===2&&t<C2&&o.isolate&&o.level>90)continue;
   if(o.peopleOnly&&r&&row!==r)continue;
   human(row,j,t,row===r);
   state.visible.push(row);
   if(resting)state.stored++;
   state.count++
  }
  for(let m of comps){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 }
}
U.makePeople=makePeople
})(SiteStudy);
