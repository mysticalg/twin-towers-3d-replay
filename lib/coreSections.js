/* Connected core members in plan metres. Each pose depends only on the clock.
   See docs/core-sections.md for the difference between a recovered length,
   a measured outline, an impact calculation and a possible sequence of motion. */
((U)=>{
'use strict';
const {S,T,clock,V,Q,color,X,Y,clamp,mix,smooth,random,pose,move,add,scale,unit,cross,rad,southSpan:R}=U;
const {samples,stock,offset}=CORE_SECTIONS;
const {abs,max,min,hypot,floor,cos,sin}=Math;
const steel=color(0x998e82),edge=color(0xbca594),dark=color(0x645e56);
const blue=color(0x78a1ae),light=color(0xb4d0d8),tie=color(0x587781),muted=color(0x455e6a);
const brace=color(0x94c3cb);
const heat=color(0xfbb668),cap=color(0xffde92),mint=color(0x79e2c7),ghost=color(0x304955);
const rr=(k,n)=>random(Math.imul(k,8303)+n*4073+801);
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mid=(a,b,t=.5)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const spin=(q,p)=>new V(...p).applyQuaternion(q).toArray();
const rotary=(axis,angle)=>new Q().setFromAxisAngle(new V(...axis),angle);
const bundle=s=>s.joint||s.sample;
const byName=new Map(samples.map(s=>[s.sample,s]));
const sampleOn=(s,k)=>s&&k&&(bundle(s)===bundle(byName.get(k)||{}));
const split=w=>w===1?359.6:304;
const onset=w=>w===1?196/30:5.68;
const protectedHeight=(w,id)=>w===1?(Spire.tops[id]||0):R.spines.find(s=>s.id===id).h;
const northFit=[501,503,601,602,504];
// Use the original North study's five independent position/orientation
// series. They are contrast features. None is an identified steel sample.
const released=FallingSections.prepare(NORTH_RELEASES,{columns:stock}).sections;
for(const a of released){
 const measured=a.id==='arm'?Object.keys(NORTH_RELEASES.frames[3]).map(Number):
  a.tr.poses.flatMap((p,i)=>p[6]?[a.join+i]:[]);
 a.supports=new Set(measured);a.firstMeasured=measured[0];a.lastMeasured=measured.at(-1)
}
function traceAt(a,tick){
 const p=FallingSections.sample([a.tr],tick,true)[0];
 const b=a.long?0:-.5*a.length;
 return {pose:p,o:add(p.p,p.x,b+.5*a.length),
  r:new Q().setFromUnitVectors(new V(0,0,1),new V(...p.x).negate()),
  d:max(0,(tick-a.start)/30),a:add(p.p,p.x,a.length+b),b:add(p.p,p.x,b),
  measured:tick>=a.firstMeasured-1e-6&&tick<=a.lastMeasured+1e-6&&a.supports.has(Math.round(tick))}
}
function drawTracks(ctx){
 const m=new T.Group();m.name='North • five released sections';ctx.scene.add(m);
 const table=new Map();
 for(const a of released){
  const src=FallingSections.shapeAt(a.id,1),raw=FallingSections.shapeAt(a.id,0);
  const g=new T.BufferGeometry();
  for(const [label,vals,skip,size]of [['position',src,0,3],['normal',src,3,3],['home',raw,0,3],['tone',src,6,1]]){
   const data=[];for(let i=skip;i<vals.length;i+=7)for(let j=0;j<size;j++)data.push(vals[i+j]);
   g.setAttribute(label,new T.Float32BufferAttribute(data,size))
  }
  const uniforms={tint:{value:new V()},bend:{value:0}};
  const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:
   'attribute vec3 home;attribute float tone;uniform float bend;uniform vec3 tint;varying vec3 shade;void main(){'+
   'vec3 n=normalize(mat3(modelMatrix)*normal);vec3 p=mix(home,position,bend);'+
   'shade=tint*tone*(.71+.55*max(0.,dot(n,vec3(.52,-.58,.62))));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:'varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.);}'});
  const obj=new T.Mesh(g,mat);obj.matrixAutoUpdate=false;obj.frustumCulled=false;obj.visible=false;
  obj.name='Trace '+a.id;table.set(a,obj);m.add(obj)
 }
 function start(){m.visible=true;for(const obj of table.values())obj.visible=false}
 function draw(a,q,selected){
  const obj=table.get(a),{p,x,y,z,bend}=q.pose;
  obj.visible=true;obj.matrix.set(x[0],y[0],z[0],p[0],x[1],y[1],z[1],p[1],x[2],y[2],z[2],p[2],0,0,0,1);
  obj.matrixWorldNeedsUpdate=true;
  const u=obj.material.uniforms;
  u.bend.value=Number.isFinite(bend)?bend:1;
  const tint=ctx.sectionStudio?(selected?mint:color(0x96c8ed)):
    a.id==='bright'?color(0xe5ded3):a.id==='dark'?color(0x57545a):color(0x959187);
  u.tint.value.set(...tint)
 }
 return {m,start,draw}
}
function carrier(a,tick){
 const [x,y]=a.home.p,base=Spire.tops[a.column]||0;
 const k=min(tick,a.free);
 const root=base&&k>196?Spire.tip(U.beams,a.column,k):[x,y,base];
 const delta=a.support(k),end=[x+delta[0],y+delta[1],a.lo+delta[2]];
 const at=h=>mid(root,end,clamp((h-base)/(a.lo-base)));
 return {root,end,at}
}
const style=(w,id,h)=>{
 const shapes=stock[id];
 let k=0;
 while(k+1<shapes.length&&S.z[w][shapes[k+1][0]]+offset<=h)k++;
 let [,b,d]=shapes[k];
 return w===1?[b*.001,d*.001]:[d*.001,b*.001];
};
function latePoint(s,h,t){
 // The original two projected WTC 2 anchor patches are unchanged up to release.
 const a=R.spine(s,min(t,s.fold),-10).node(h);a[2]=h;return a
}
// Datum at the lobby. The depth is a representative section, not a
// survey of the elevation of a particular footing. See core-base.csv.
const foundation={bottom:-70*.3048,length:36*.3048,cut:S.z[1][9]};
const baseTop=(w,id)=>{
 if(w!==1)return 0;
 // Narrow group inside WTC 1's perimeter. The post spacing, position
 // across the plan and uneven tops are a fit to a silhouette only.
 return ({603:8.6,604:13.9,605:17.7,606:9.2,703:18.6,704:23.5,705:19.9,706:16.1,
          803:16.3,804:21.6,805:18.9,903:7.3,904:12.7,905:9.1})[id]||0
};
function lowSeat(p){
 const {strip:q,key,w}=p,cut=foundation.cut;
 if(p.hi>cut+.001||p.lo>=cut-.001)return;
 const seed=3109*w+q.id,above=p.lo>=q.stump-.001;
 p.atFoot=true;
 if(!above){
  p.kept=true;p.release=Infinity;return
 }
 // A small number of connected bays rotate about a low end. The
 // camera constraints are on tips high above, never on this clock.
 const heel=q.stump;
 const leading=w===1&&q.heel>cut;
 const group=2*floor(q.id/100)+((q.id%100)>4?1:0);
 // Leave a narrower supporting bay until the fitted spire begins its descent.
 const last=leading&&[501,502,503,601,602].includes(q.id);
 const low=last?31.96+.38*rr(seed,41):leading?28.85+1.1*rr(group,52)+.74*rr(seed,41):
  q.s?q.s.fold-(q.s.high?.64:.46)+.19*rr(seed,42):11.29+.86*rr(group,27)+.48*rr(seed,40);
 p.release=low;
 const first=q.spans.find(s=>s.lo>=heel-.001);
 const away=(w===1&&q.id===706?-1.97:w===1&&q.id===803?1.0:
  (q.id%4===1?Math.PI:0)+Math.atan2(q.y0+.9,q.x0+.73)+(rr(group,4)-.5)*1.64+(rr(seed,14)-.5)*1.77);
 const sign=rr(seed,3)<.5?-1:1;
 const plane=new V(-sin(away),cos(away),0);
 const duration=(1.27+.251*Math.sqrt(cut-heel))*(.91+.18*rr(seed,21));
 const dir=[cos(away),sin(away),0];
 const scatter=(rr(seed,13)-.5)*1.92;
 p.touch=duration;p.cluster=null;p.arm=null;
 p.hinge={duration,heel,plane,dir,sign,theta:away,scatter,
  tear:first!==p&&p.lo-heel>3,dist:1.85+4.5*rr(seed,16),
  contact:.39+2.14*rr(seed,26),bend:.17+.57*rr(key,25)};
}
function atFoot(p,t){
 if(p.kept){
  const angle=smooth(11,14.8,t)*(p.id===603?.095:p.id===905?.113:.024);
  const r=rotary(X,-angle);
  return {o:plus([p.strip.x,p.strip.y,0],spin(r,[0,0,p.mid])),r,d:0}
 }
 if(t<=p.release)return {o:p.start,r:new Q(),d:0};
 const {duration,heel,plane,dir,sign,scatter,tear,dist:run,contact,bend}=p.hinge;
 const d=t-p.release,k=clamp(d/duration),fall=smooth(.12,.96,k);
 // Rotation starts near the heel. Higher intervals travel with it
 // until a seat opens. Each interval rotates without changing length.
 const slope=p.w===1&&[706,803].includes(p.id)&&heel>12;
 const pitch=(slope?.54:1.537)*k*k*(3-2*k),peel=tear?smooth(.25,.94,k):0;
 const yaw=peel*sign*bend*2.23;
 const r=new Q().setFromAxisAngle(plane,pitch);
 const hook=spin(r,[0,0,p.lo-heel]);
 const root=add([p.strip.x,p.strip.y,mix(heel,slope?2.35:contact,fall)],dir,fall*run);
 root[0]+=scatter*dir[1]*fall;root[1]-=scatter*dir[0]*fall;
 r.premultiply(rotary(U.up,yaw)).multiply(rotary(U.up,.28*sign*fall));
 const o=plus(plus(root,hook),spin(r,[0,0,p.span*.5]));
 return {o,r,d}
}
function model(w,scenario='',standing=true){
 const z=S.z[w],cut=split(w),C=S.centre[w],roof=S.roof[w],parts=[],axes=[],ties=[],index={};
 const target=standing&&w===2;
 const gaps=scenario?INSIDE.core[scenario].floors:{};
 for(const [id,x,y]of S.cores[w]){
  const source=samples.filter(s=>s.tower===w&&s.column===id);
  const s=target?R.spines.find(q=>q.id===id):null;
  const heel=standing?protectedHeight(w,id):0;
  const strip={x:x+C[0],y:y+C[1],id,x0:x,y0:y,spans:[],source,heel,s};
  axes.push(strip);index[id]=strip;
  strip.stump=baseTop(w,id);
  const marks=new Set([0,roof,cut,heel,foundation.cut,strip.stump]),joints=new Set();
  const trace=standing&&w===1?released.find(a=>a.column===id):null;
  strip.trace=trace;
  // Three-storey intervals are a convention. An assigned length takes precedence.
  for(let f=3;f<=110;f+=f===75?2:3)joints.add(z[f]+offset);
  for(const a of source){
   const p=z[a.from_floor]+offset,q=z[a.to_floor]+offset;
   for(const h of joints)if(h>p+.02&&h<q-.02)joints.delete(h);
   joints.add(p);joints.add(q);
   marks.add(a.model_low_m);marks.add(a.model_high_m);
  }
  if(source.some(a=>a.joint)){
   const a=source.find(v=>v.end==='top'),b=source.find(v=>v.end==='base');
   // One welded body. No nominal joint, including the presentation split,
   // is allowed to divide its retained 8 ft and 16 ft.
   for(const h of [...marks])if(h>a.model_low_m&&h<b.model_high_m)marks.delete(h)
  }
  for(const j of joints)if(j<roof&&j>0&&!source.some(v=>v.model_low_m+.01<j&&j<v.model_high_m-.01||
    v.joint&&abs(j-z[80]-offset)<.02))marks.add(j);
  for(const [f,group]of Object.entries(gaps))if(group[id]?.[0]===4){
   marks.add(z[+f]);marks.add(z[+f+1])
  }
  if(trace){
   // Reserve the fitted interval exactly once in the surrounding column.
   for(const h of [...marks])if(h>=trace.lo-.012&&h<=trace.hi+.012)marks.delete(h);
   marks.add(trace.lo);marks.add(trace.hi)
  }
  const breaks=[...marks].filter(h=>h>=0&&h<=roof).sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.012);
  let owner=null; // a run, possibly spanning several stock lengths
  const piers=3*floor((floor(id/100)-5)/2)+(id%100<=3?0:id%100<=5?1:2);
  for(let i=1;i<breaks.length;i++){
   const a=breaks[i-1],b=breaks[i],h=(a+b)*.5,f=U.floorAt(w,h);
   if(gaps[f]?.[id]?.[0]===4){owner=null;continue}
   // An incompatible damage case must never be drawn as a recovered length.
   const sample=source.find(v=>v.model_low_m<=h&&v.model_high_m>=h&&
    (v.joint?abs((b-a)-7.3152)<.01:abs((b-a)-v.length_m)<.02));
   const upper=h>cut,base=h<heel;
   const fitted=trace&&h>trace.lo&&h<trace.hi?trace:null;
   const shoe=trace&&!base&&h<trace.lo?trace:null;
   const joined=sample?.joint&&source.filter(v=>v.joint===sample.joint).length===2;
   const key=10007*w+id*503+floor(a*7);
   const band=floor((f>=77?f-77:f-3)/9)+(f>=77?9:0);
   const packet=piers*100+band;
   // Several stock lengths can remain a single connected moving run.
   if(!owner||a===foundation.cut||a===strip.stump||(a<foundation.cut&&a>strip.stump+3.5&&rr(1000*w+id,61)<.76)||owner.trace||fitted||shoe!==owner.shoe||owner.packet!==packet||owner.base!==base||owner.upper!==upper||sample||owner.sample||
      owner.hi-owner.lo>24||rr(key,2)<.125){
    owner={w,id,strip,lo:a,hi:b,upper,base,sample,joined,key,packet,trace:fitted,shoe,pieces:[],j:parts.length};
    if(joined)owner.sample=source.find(v=>v.end==='base');
    parts.push(owner);strip.spans.push(owner)
   }else owner.hi=b;
   owner.pieces.push([a,b,...style(w,id,h)]);
  }
 }
 // Keep a neighbouring set of two to six columns under one rigid motion
 // at first. They can rotate separately once their shared seats open.
 const packets=new Map();
 for(const p of parts){
  const k=p.packet+(p.upper?10000:0);
  if(p.hi<=foundation.cut+.001||p.base||p.sample||p.shoe||p.trace)continue;
  const g=packets.get(k)||{key:k,centre:[0,0,0],n:0};
  g.centre=plus(g.centre,[p.strip.x,p.strip.y,(p.lo+p.hi)/2]);
  g.n++;p.cluster=g;packets.set(k,g)
 }
 for(const g of packets.values())g.centre=scale(g.centre,1/g.n);
 for(const p of parts){
  const {id,strip:q,hi,lo,key,w,upper,base}=p;
  p.span=hi-lo;p.mid=(hi+lo)*.5;
  p.start=[q.x,q.y,p.mid];
  p.axis=unit([q.x0+.4,q.y0-.6,0]);
  const pk=p.cluster?.key??key,[gx,gy,gz]=p.cluster?.centre||p.start;
  const fallBias=w===2?-.28*(gx-C[0])/13+.13*(gy-C[1])/20:.16*(gy-C[1])/13;
  const local=.085+.37*rr(pk,3)+fallBias;
  // Timing is a visual interpolation from the two cap fits and visible remnants.
  // Surface puffs never enter this calculation.
  p.release=base?(q.s?q.s.fold+min(.57,(q.heel-p.mid)/350)*(.5+rr(key,3)):Infinity):
   upper?(w===1?2.99:3.38)+2.02*(gz-cut)/(S.roof[w]-cut)+local:
   (w===1?1.38:2.08)+(w===1?10.69:10.62)*Math.pow(clamp(1-gz/cut),.631)+local;
  if(p.shoe)p.release=p.shoe.free/30;
  if(p.trace)p.release=p.trace.start/30;
  if(p.sample?.joint)p.release=2.72;
  if(p.sample?.sample==='C-80')p.release=2.67;
  if(p.sample?.sample==='HH')p.release=3.34;
  const theta=Math.atan2(gy-C[1],gx-C[0])+.88*(rr(pk,5)-.5);
  p.spinAxis=[-sin(theta),cos(theta),0];
  p.swing=(.093+.194*rr(pk,7))*(rr(pk,44)<.2?-1:1)*(base?.71:1);
  p.twist=(rr(pk,31)-.5)*.57;
  p.spread=(.65+1.96*rr(pk,3))*(base?.49:1);
  p.unlink=.79+1.46*rr(pk,33)+.4*rr(key,68);
  p.roll=(rr(key,42)-.5)*.83;
  p.initial=new Q();p.vel=[0,0,0];p.origin=p.start;
  if(upper){
   const a=pose(w,p.release),e=.02;
   p.initial=a.q;p.origin=move(a,p.start);
   p.vel=scale(sub(p.origin,move(pose(w,p.release-e),p.start)),1/e)
  }else if(base&&q.s){
   p.origin=mid(latePoint(q.s,p.lo,p.release),latePoint(q.s,p.hi,p.release));
   p.initial.setFromUnitVectors(new V(0,0,1),new V(...sub(latePoint(q.s,hi,p.release),latePoint(q.s,lo,p.release))).normalize())
  }
  // Reach contact with downward speed inherited from the cap.
  if(p.shoe){
   const a=carrier(p.shoe,p.shoe.free),b=carrier(p.shoe,p.shoe.free-1);
   p.origin=mid(a.at(lo),a.at(hi));p.vel=scale(sub(p.origin,mid(b.at(lo),b.at(hi))),30);
   p.initial.setFromUnitVectors(new V(0,0,1),new V(...sub(a.end,a.root)).normalize());
   p.movedSpan=dist(a.at(lo),a.at(hi))
  }
  if(p.cluster){
   const g=p.cluster;
   p.arm=spin(p.initial,sub(p.start,g.centre));
   if(upper){
    const e=.02;
    const c=move(pose(w,p.release),g.centre);
    p.vel=scale(sub(c,move(pose(w,p.release-e),g.centre)),1/e)
   }
  }
  const g=base?8.76:8.9;
  p.g=g;p.touch=(p.vel[2]+Math.sqrt(p.vel[2]*p.vel[2]+2*g*max(.1,p.origin[2]-.45)))/g;
  p.rest=.46+rr(key,28)*1.81;
  lowSeat(p);
 }
 // Floor framing and diagonal bracing are different systems. Ordinary
 // floors get beams. Brace locations below the roof are representative
 // bays in the zones in NCSTAR 1-2A, pp. 3, 28 and Figs. 3-4/3-5.
 const braces=[];
 const schedule=(ax,bx,h,hb,f,kind,oa=null,ob=null,width=0,depth=0)=>{
  const a=piece(ax,h),b=piece(bx,hb);if(!a||!b)return;
  const d=[bx.x-ax.x,bx.y-ax.y,hb-h];
  if(oa&&ob){d[0]+=ob[0]-oa[0];d[1]+=ob[1]-oa[1]}
  const l=hypot(...d);
  if(l<.08)return;
  const heavy=[7,8,9,41,42,43,75,76,77,107,108,109,110].includes(f);
  // Most separations are released at a seat, leaving a single length.
  // A minority show a torn end. The order, side and turn are estimates.
  const key=ax.id*499+f+17*bx.id,choice=rr(key,16);
  const split=choice<.42?0:choice<.84?1:.14+.72*rr(key,13);
  const hang=.58+1.21*rr(key,21),skew=rr(key,23)-.5;
  const seat=Math.min(.22,.16*(style(w,ax.id,h)[0]+style(w,bx.id,hb)[0]));
  const same=a.cluster&&a.cluster===b.cluster;
  const joint=min(a.release,b.release)+(same?min(a.unlink,b.unlink):.23);
  (kind==='beam'?ties:braces).push({a,b,h,hb,oa,ob,l,d,f,kind,split,joint,hang,skew,seat,
    width:width||(kind==='beam'?heavy?.258:.213:.286),
    depth:depth||(kind==='beam'?heavy?.48:.365:.328)})
 };
 const pairs=new Set();
 // Use plan proximity across the missing seat in row 800. Pair each
 // line to the next row in both directions, including the east edge.
 for(const ax of axes){
  const i=floor(ax.id/100);
  const link=bx=>{
   if(!bx)return;
   const id=ax.id*1200+bx.id;
   if(pairs.has(id)||pairs.has(bx.id*1200+ax.id))return;
   const gap=hypot(ax.x-bx.x,ax.y-bx.y);
   if(gap>9.05)return;
   pairs.add(id);
   for(let f=2;f<=110;f++)schedule(ax,bx,z[f]-.23,z[f]-.23,f,'beam');
   const end=v=>Math.abs(v.x0)>19.8||Math.abs(v.y0)>12.1;
   const edge=end(ax)&&end(bx);
   // Selected edge bays use paired diagonals around plant areas.
   // The individual seats and intersections are estimates.
   if(!edge||gap<3.45)return;
   for(const [low,high,kind]of [[1,3,'lobby'],[7,9,'plant'],[41,43,'plant'],[75,77,'plant']]){
    const u=z[low]+.15,v=z[high]-.23;
    schedule(ax,bx,u,v,low,kind);
    schedule(ax,bx,v,u,low,kind)
   }
  };
  link(index[ax.id+1]);
  for(const row of [i-1,i+1]){
   let best,dist=Infinity;
   for(const other of axes)if(floor(other.id/100)===row){
    const n=hypot(other.x-ax.x,other.y-ax.y);
    if(n<dist){dist=n;best=other}
   }
   link(best)
  }
 }
 // Inclined members of the North roof graph. Retain the local offsets,
 // rotating the diagram for WTC 2 and scaling the last roof interval.
 const rz=v=>v<z[110]?v:min(roof-.012,z[110]+(v-z[110])*(roof-z[110])/(417.344-z[110]));
 const adjust=p=>w===1?[p[1],p[2],0]:[-p[2],p[1],0];
 for(const [a,b,v,d]of CORE_SECTIONS.hat){
  schedule(index[a[0]],index[b[0]],rz(a[3]),rz(b[3]),107,'hat',adjust(a),adjust(b),v*.001,d*.001)
 }
 return {w,scenario,standing,parts,axes,index,ties,braces}
}
function piece(ax,h){return ax.spans.find(p=>h>=p.lo&&h<p.hi)}
function state(p,t,capPose,seats=null){
 const {w,upper,base,strip:q,release,mid:h}=p;
 if(p.atFoot)return atFoot(p,t);
 if(p.trace)return traceAt(p.trace,30*t);
 if(t<=release){
  if(p.shoe){
   const q=seats?.get(p.shoe)||carrier(p.shoe,30*t);
   seats?.set(p.shoe,q);
   const a=q.at(p.lo),b=q.at(p.hi);
   return {o:mid(a,b),r:new Q().setFromUnitVectors(new V(0,0,1),new V(...sub(b,a)).normalize()),d:0,a,b}
  }
  if(upper)return {o:move(capPose,p.start),r:capPose.q,d:0};
  if(base&&q.s){
   const a=latePoint(q.s,p.lo,t),b=latePoint(q.s,p.hi,t);
   return {o:mid(a,b),r:new Q().setFromUnitVectors(new V(0,0,1),new V(...sub(b,a)).normalize()),d:0,a,b}
  }
  return {o:p.start,r:p.initial,d:0}
 }
 const d=t-release,fall=min(p.touch,d);
 // Positive contact blends to rest. A new physical landing site cannot be
 // inferred, so the free trajectories end at the handover to the site layer.
 const land=smooth(max(0,p.touch-.65),p.touch+.31,d),u=fall;
 const k=(u-.25*(1-Math.exp(-4*u)));
 const angle=p.swing*k/(1+.17*k)+.25*p.swing*sin(k*.81);
 const swing=rotary(p.spinAxis,angle).multiply(rotary(U.up,p.twist*k/(1+.19*k)));
 const shared=sub(spin(swing,p.arm||[0,0,0]),p.arm||[0,0,0]);
 const separate=max(0,u-p.unlink),releaseAngle=p.roll*separate*separate/(.73+separate);
 const r=rotary(p.axis,releaseAngle).multiply(swing).multiply(p.initial);
 const zdir=spin(r,U.up);
 let lateral=unit([zdir[0],zdir[1],0]);
 if(hypot(lateral[0],lateral[1])<.01)lateral=p.axis;
 if(land>0)r.premultiply(new Q().slerp(new Q().setFromUnitVectors(new V(...zdir),new V(...lateral)),land));
 const o=plus(add(p.origin,p.vel,u),shared);
 o[0]+=.91*p.axis[1]*releaseAngle;o[1]-=.91*p.axis[0]*releaseAngle;
 const drift=p.spread*k/(1+.083*k);
 o[0]+=p.spinAxis[1]*drift;o[1]-=p.spinAxis[0]*drift;
 o[2]=max(mix(.11,p.rest,land)+abs(spin(r,U.up)[2])*p.span*.5,o[2]-.5*p.g*u*u);
 return {o,r,d}
}
function node(p,st,h){
 if(st.a)return mid(st.a,st.b,(h-p.lo)/p.span);
 const {x,y,z,w}=st.r,v=(h-p.mid)*(p.movedSpan?p.movedSpan/p.span:1);
 return [st.o[0]+2*(x*z+w*y)*v,st.o[1]+2*(y*z-w*x)*v,st.o[2]+(1-2*(x*x+y*y))*v]
}
// Each polyline is parameterised by material distance. The lengths are held
// constant throughout the fold and inverse fit. Angles are visual estimates.
const forms={
 'C-65':[[.39,0],[.08,.68],[.11,1.59],[.09,2.39],[.33,2.86]],
 'C-71':[[.46,0],[.1,1.08],[.44,2.07]],
 'C-80':[[.39,0],[.28,.095],[.33,-.035]],
 'C-155':[[.18,0],[.26,.12],[.31,.33],[.25,.46]],
 'HH':[[.43,0],[.08,.57],[.05,1.63],[.07,2.35],[.37,2.69]],
 'C-90':[[.22,0],[.26,.12],[.28,.24],[.24,.41]],
 'C-30':[[.35,0],[.29,.48],[.36,.82]]
};
function shape(p,amount){
 const whole=p.span,key=p.sample.sample;
 const out=[];let a=[0,0,-whole*.5];
 function next(length,angle,heading=0){
  const u=angle*amount,b=add(a,[cos(heading)*sin(u),sin(heading)*sin(u),cos(u)],length);
  out.push({a,b});a=b
 }
 if(p.joined){
  // At nominal F80 + 3 ft. The lower web bends east, the upper part SSW.
  const b=p.strip.source.find(s=>s.end==='top'),lower=b.length_m;
  next(.5*lower,-.94);next(.5*lower,0);
  const seam=a;
  next(2.65,0);next(.38,.49,-112.5*rad);next(.38,1.32,-112.5*rad);
  next(whole-lower-3.41,2.47,-112.5*rad);
  const correct=sub([0,0,-whole*.5+lower],seam);
  for(const v of out){v.a=plus(v.a,correct);v.b=plus(v.b,correct)}
  out[1].joint=true
 }else{
  const legs=forms[key]||[[1,0]];
  for(const [portion,angle]of legs)next(portion*whole,angle)
 }
 const middle=mid(out[0].a,out.at(-1).b);
 return out.map(v=>({a:sub(v.a,middle),b:sub(v.b,middle),joint:v.joint}))
}
function folded(p,st,amount){
 return shape(p,amount).map(v=>({a:plus(st.o,spin(st.r,v.a)),b:plus(st.o,spin(st.r,v.b)),joint:v.joint}))
}
// Interpolate between stations on one piece of the fitted spire. A
// split has two seats at the same original height, one on each side.
// Never interpolate a joint through the air between them.
function remnantSeat(p,t,cache,raw){
 const k=clamp(t*30,0,1210);
 let curve=cache.get(p.id);
 if(!curve){
  const pro=Spire.profile(U.beams,p.id),pts=Spire.stations(U.beams,p.id,k,raw);
  curve=h=>{
   let i=1;
   while(i<pro.length-1&&h<pro[i][0])i++;
   if(i===pro.breakAt)i++;
   const hi=pro[i-1][0],lo=pro[i][0];
   return mid(pts[i],pts[i-1],clamp((h-lo)/(hi-lo)))
  };
  cache.set(p.id,curve)
 }
 const h=p.mid,a=curve(h-.06),b=curve(h+.06),v=new V(...sub(b,a));
 const r=v.lengthSq()>1.e-9?new Q().setFromUnitVectors(new V(0,0,1),v.normalize()):new Q();
 return {o:curve(h),r,d:0,curve}
}
function material(){
 return new T.ShaderMaterial({toneMapped:false,vertexShader:[
 'varying vec3 shade;',
 'void main(){',
 'vec3 n=normalize(mat3(instanceMatrix)*normal);',
 'vec3 p=(instanceMatrix*vec4(position,1.)).xyz;',
 'vec3 L=normalize(vec3(.43,-.56,.79));',
 'vec3 V=normalize(cameraPosition-p);',
 'float edge=pow(1.-abs(dot(n,V)),2.);',
 'shade=instanceColor*(.70+.42*max(0.,dot(n,L))+.14*abs(dot(n,vec3(.3,.85,.3)))+.08*edge);',
 'gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}'
 ].join('\n'),fragmentShader:'varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.);}'})
}
function create(ctx,w){
 const studio=!!ctx.sectionStudio;
 const kit=R.frameBatch(ctx,studio?33000:26000,clock[w].name+' • core sections',studio?material():undefined);
 const {member:bar,m}=kit,tracks=w===1?drawTracks(ctx):null;
 const rails=w===1?U.northUprights(ctx):null;
 const models=new Map();
 let cacheKey='',frame=null;
 function getModel(c,late){
  const mode=c+'-'+Number(late);
  if(!models.has(mode))models.set(mode,model(w,c,late));
  return models.get(mode)
 }
 function flanged(a,b,width,depth,c,n,form,sharp=1){
  const d=max(.022,min(.085,depth*.086)),t=max(.021,width*.088);
  bar(a,b,width,d,c,n,(depth-d)*.5,sharp);
  bar(a,b,width,d,c,n,-(depth-d)*.5,.9*sharp);
  if(form==='wide flange')bar(a,b,t,depth-1.74*d,c,n,0,.77*sharp);
  else{
   const side=unit(cross(n,sub(b,a)));
   for(const k of [-1,1])bar(a,b,depth-1.6*d,t,c,side,k*(width-t)*.5,.81*sharp)
  }
 }
 function drawPiece(p,st,hot,focus,selected,analytical,spec){
  const {id,strip:q,sample,key,span,mid:h}=p;
  const c=studio?(hot?(selected?cap:heat):focus?mint:spec.isolating?ghost:spec.feet&&p.kept?heat:p.atFoot&&st.d>2?tie:p.base?blue:light):steel;
  const n=spin(st.r,Y);
  if(p.base&&p.w===2&&q.s.high&&p.hi>=q.heel-.002&&st.d<3){
   const top=node(p,st,p.hi);
   const phase=smooth(7.5,13.8,frame.t);
   if(phase>0)for(let j=0;j<3;j++){
    let foot=plus(top,spin(st.r,[(j-1)*.11,.08*cos(j),-.26]));
    const tip=add(foot,spin(st.r,[rr(key,52+j)-.52,rr(key,21+j)-.45,.6+1.27*rr(key,83+j)]),phase);
    bar(foot,tip,.125,.106,studio?light:edge,n)
   }
  }
  if(sample){
   const amount=analytical?1-spec.fit:smooth(.05,.91,st.d);
   const legs=folded(p,st,amount);
   let [width,depth]=style(w,id,h);
   // Show the small insert over the fitted line when inspecting the
   // remnant. Its centreline and length are unchanged.
   if(studio&&p.base&&w===1&&!analytical){width+=.082;depth+=.082}
   // Bend rotations are about a transverse axis. Recompute a consistent
   // flange normal on each leg, including pieces which fold past 90 degrees.
   let axis=n;
   for(const l of legs){
    const tangent=unit(sub(l.b,l.a));
    let side=unit(cross(axis,tangent));
    if(hypot(...side)<.05)side=spin(st.r,X);
    axis=unit(cross(tangent,side));
    flanged(l.a,l.b,width,depth,c,axis,sample.form);
    if(l.joint){
     const weld=l.b,u=scale(tangent,.041);
     bar(sub(weld,u),plus(weld,u),width+.065,depth+.065,studio?mint:dark,axis);
     if(selected)frame.weld=l.b
    }
   }
   if(selected){frame.legs=legs;frame.highlight=p;frame.focus=st.o}
   if(studio&&hot)frame.hits.push([sample.sample,legs[0].a,legs.at(-1).b]);
   return
  }
  for(let j=0;j<p.pieces.length;j++){
   const [lo,hi,b,d]=p.pieces[j],a=node(p,st,lo),v=node(p,st,hi);
   const k=studio?(focus?1.08:spec.isolating?.61:.91):1;
   if(studio&&p.atFoot&&(spec.feet||focus))flanged(a,v,b*k,d*k,c,n,'box');
   else if(studio&&focus&&lo>305)flanged(a,v,b*k,d*k,c,n,'wide flange');
   else bar(a,v,b*k,d*k,c,n,0,.91+.13*rr(key,j+7));
   if(studio&&(focus||!spec.isolating&&lo>110)&&lo>0){
    const u=scale(unit(sub(v,a)),min(.09,.16*(hi-lo)));
    bar(a,plus(a,u),b*k+.058,d*k+.058,focus?cap:muted,n)
   }
  }
  if(studio&&focus)frame.hits.push([id,node(p,st,p.lo),node(p,st,p.hi)]);
 }
 function reset(){if(rails)rails(0,false);if(tracks)tracks.m.visible=false;m.visible=false;cacheKey='';frame=null}
 function draw(t,spec={}){
  const {scenario='',standing=true,selected='',column=0,solo=false,fit=null}=spec;
  const analytical=fit!=null;
  const key=[t,scenario,+standing,selected,column,+solo,fit,spec.feet,spec.below,spec.ties,spec.braces,spec.tint,spec.minZ,spec.maxZ,spec.row].join('/');
  if(key===cacheKey&&frame){m.visible=m.count>0;return frame}
  cacheKey=key;
  const plan=getModel(analytical?'':scenario,standing&&!analytical);
  const showRails=!!rails&&!analytical&&standing&&!solo;
  const raw=rails&&rails(t,showRails);
  const remnants=new Map();
  const capPose=pose(w,analytical?0:t),states=new Array(plan.parts.length);
  frame={plan,states,t,hits:[],weld:null,focus:null,legs:null,highlight:null,visible:0,airborne:0,beams:0,bracing:0,ends:0,rails:showRails,railState:raw};
  const cfg={fit,feet:spec.feet,isolating:studio&&!!(selected||column)},seats=new Map();
  kit.start();tracks?.start();frame.traces={};
  for(const p of plan.parts){
   const {id,strip:q}=p;
   const focus=column===id;
   const chosen=sampleOn(p.sample,selected);
   if((solo&&!focus&&!chosen)||spec.row&&(floor(id/100)!==spec.row&&!focus))continue;
   const seated=p.base&&w===1&&!p.atFoot&&!analytical;
   if(!analytical&&!p.atFoot&&(p.trace?30*t>p.trace.landing().stop:t>p.release+p.touch+.34))continue;
   const st=seated?remnantSeat(p,t,remnants,raw):state(p,analytical?0:t,capPose,seats);
   if(!st)continue;
   if(analytical&&chosen){
    const u=1-fit;
    // Workbench offset in a local view, never a claimed recovery position.
    st.o=plus(p.start,[u*(min(5,p.span*.63)+1.76),-.39*u,0]);
    st.r=rotary(Y,u*1.32).multiply(rotary(U.up,u*.43));
   }
   if(!chosen&&((spec.minZ!=null&&st.o[2]+p.span*.51<spec.minZ)||
      (spec.maxZ!=null&&st.o[2]-p.span*.51>spec.maxZ)))continue;
   states[p.j]=st;
   frame.visible++;if(st.d>0)frame.airborne++;
   if(p.trace){
    tracks.draw(p.trace,st,focus);
    frame.traces[p.trace.id]=st;
    if(focus&&!frame.highlight)frame.focus=st.o;
    continue
   }
   if(seated&&showRails&&!p.sample)continue;
   const hot=studio&&p.sample&&(spec.tint!==false||chosen)&&(!cfg.isolating||chosen||focus);
   drawPiece(p,st,hot,focus,chosen,analytical,cfg)
  }
  // A single brace or floor beam keeps its original length. If its
  // seats separate, draw two free ends with a fixed total length.
  // The crossing and release times are illustrative. No thermal loss
  // of strength is inferred from a bend in a single view.
  function attach(group,isBrace){
   const accent=studio?(isBrace?brace:tie):edge;
   const c=studio&&cfg.isolating?(isBrace?brace:muted):accent;
   for(const link of group){
    const {a,b,f,h,hb,oa,ob,l,d,width,depth,split:u}=link;
    const A=states[a.j],B=states[b.j];if(!A&&!B)continue;
    if(analytical&&(sampleOn(a.sample,selected)||sampleOn(b.sample,selected)))continue;
    let x=A&&(A.curve?A.curve(h):node(a,A,h)),y=B&&(B.curve?B.curve(hb):node(b,B,hb));
    if(oa&&x)x=plus(x,spin(A.r,oa));
    if(ob&&y)y=plus(y,spin(B.r,ob));
    const gap=x&&y?dist(x,y):Infinity;
    const intact=x&&y&&gap>.0001;
    const line=intact?scale(sub(y,x),1/gap):null;
    const onset=Number.isFinite(link.joint)?smooth(link.joint,link.joint+.42,t):0;
    const v=max(smooth(link.seat,link.seat+.23,abs(gap-l)),onset);
    if(intact&&v<=.001){
     if(!isBrace)frame.beams++;else frame.bracing++;
     // A small change in centre spacing stays within the end seats.
     const slack=(gap-l)*.5;
     bar(add(x,line,slack),add(y,line,-slack),width,depth,c,U.up);
     continue
    }
    function end(p,st,fraction,sign){
     if(!p||!fraction)return;
     // Keep the free end on a sphere centred at the other seat. Do
     // not let widening or narrowing column spacing stretch the steel.
     const axis=scale(spin(st.r,d),sign/l);
     const turn=link.hang*v;
     const local=unit([axis[0]+link.skew*.14,axis[1]-link.skew*.14,0]);
     const pitch=Math.asin(clamp(axis[2],-1,1))-turn;
     const target=[local[0]*cos(pitch),local[1]*cos(pitch),sin(pitch)];
     const direction=line&&v<1?unit(mid(scale(line,sign),target,v)):target;
     if(line&&v<1)p=add(p,line,sign*(gap-l)*.5*(1-v));
     // An end that meets grade slides without stretching the member.
     const len=l*fraction;
     if(p[2]<0)return;
     const q=add(p,direction,len);
     if(q[2]<0){
      const run=Math.sqrt(max(0,len*len-p[2]*p[2]));
      const xy=Math.hypot(direction[0],direction[1]);
      q[0]=p[0]+run*(xy>1e-8?direction[0]/xy:1);
      q[1]=p[1]+run*(xy>1e-8?direction[1]/xy:0);
      q[2]=0
     }
     frame.ends++;
     bar(p,q,width,depth,c,spin(st.r,U.up))
    }
    end(x,A,u,1);end(y,B,1-u,-1)
   }
  }
  if(studio&&spec.below){
   // The dotted continuations show the plan grid down to an approximate
   // rock level. Only the 36 ft remnant has an assigned identity here.
   const z=foundation.bottom;
   for(const q of plan.axes){
    const {x,y,id}=q;
    if(solo&&column!==id)continue;
    const [b,d]=style(w,id,.1),last=w===2&&id===1001;
    const near=last?z+foundation.length:z;
    const paint=last?cap:column===id?mint:muted;
    bar([x,y,z-.16],[x,y,z+.05],b+.45,d+.45,paint,Y);
    if(last){
     flanged([x,y,z],[x,y,near],b,d,cap,Y,'box');
     frame.hits.push([id,[x,y,z],[x,y,near]]);
     frame.last=[[x,y,z],[x,y,near]];
     if(column===id)frame.focus=[x,y,(z+near)*.5]
    }
    for(let h=near;h<-.2;h+=2){
     bar([x,y,h],[x,y,min(0,h+.89)],.102,.102,column===id?mint:ghost,Y)
    }
   }
  }
  if(!solo&&spec.ties!==false)attach(plan.ties,false);
  if(!solo&&spec.braces!==false)attach(plan.braces,true);
  kit.finish();
  return frame
 }
 function update(time,o,list){
  const t=time-clock[w].fail;
  const cut=o.inspect===w&&o.cutaway;
  if(!o.towers||(o.isolate&&o.inspect!==w)||(!o.core&&cut)||t<0&&!(o.core&&o.framing)||
     o.fireCut||o.slice&&o.inspect===w||o.floorDisplay||o.exposeHeat&&o.inspect===w){
    reset();return
  }
  for(const group of list)group[1].visible=false;
  const scenario=o.coreGaps&&time>=clock[w].at?U.heatCase(w,o):'';
  draw(t<0?-1:min(t,1210/30),{scenario,standing:!!o.core&&(w===1||!!(o.standing&&o.illustrated)),ties:o.core,braces:o.core});
 }
 return {draw,update,reset,getModel,mesh:m,get frame(){return frame}}
}
function follows(frame,id,h){
 const p=piece(frame.plan.index[id],h);
 if(!p)return null;
 const st=frame.states[p.j];if(!st)return null;
 if(p.sample&&frame.highlight===p){
  let d=h-p.lo;
  for(const leg of frame.legs){
   const l=dist(leg.a,leg.b);if(d<=l+.001)return mid(leg.a,leg.b,clamp(d/l));d-=l
  }
 }
 return node(p,st,h)
}
U.coreSections={foundation,baseTop,released,traceAt,model,piece,state,node,shape,folded,create,samples,byName,sampleOn,protectedHeight,northFit,style,follows,onset,bundle};
})(SiteStudy);
