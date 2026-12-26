/* Full replay, in site metres. The reconstructed contour fields drive the
   vertices themselves, including the soffit, the cut edges and the trusses.
   Fields are signed vertical movement in the floor subsystem models. The
   truss geometry is schematic. Missing contour areas are left open. */
((U)=>{
'use strict';
const {S,H,T,clock,clamp,mn,mx,abs}=U,F=U.bending;
const {n}=F,N=n*n,rz=.126;
const index=(x,y)=>y*n+x;
const dd=H*2/(n-1);
const zAt=(w,f)=>S.z[w][f];
const beam=16,slab=15;
const solid=(col,tag)=>[U.color(col),tag];
const tileSize=16;
function geom(count,xyz,colors,tags,tri,boxes){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage));
 const norms=new Int8Array(3*count);
 for(let j=2;j<norms.length;j+=3)norms[j]=127;
 g.setAttribute('normal',new T.BufferAttribute(norms,3,true));
 g.setAttribute('mark',new T.BufferAttribute(tags,4));
 g.setAttribute('albedo',new T.BufferAttribute(colors,3,true));
 g.setIndex(new T.BufferAttribute(tri,1));
 if(boxes){
  const keys=['restBlock','atBlock','stepBlock','rotBlock','turnBlock'];
  for(let i=0;i<keys.length;i++){
   const a=new Float32Array(count*4);
   let k=0;
   for(let [to,packet] of boxes){
    let r=packet[i];
    for(;k<to;k++)a.set(r,4*k)
   }
   g.setAttribute(keys[i],new T.BufferAttribute(a,4))
  }
 }
 g.computeBoundingSphere();g.boundingSphere.radius+=3;
 return g
}
function ink(tags,colors,i,q,w,f){
 const [c,id]=q;
 colors[i*3]=Math.round(c[0]*255);colors[i*3+1]=Math.round(c[1]*255);colors[i*3+2]=Math.round(c[2]*255);
 tags[i*4]=id;tags[i*4+2]=w;tags[i*4+3]=f
}
// Build a closed top, soffit and exposed edge at each valid boundary. South
// 82 and 83 are tiled on construction so each part can inherit the existing
// release transform. Copies of a shared edge have identical grid samples.
function surface(w,f,release){
 const [x,y]=S.centre[w],z=zAt(w,f);
 const size=release?tileSize:128;
 const tiles=[];
 let count=0;
 for(let r=0;r<128;r+=size)for(let c=0;c<128;c+=size){
  const l=mx(1,c),b=mx(1,r),rt=mn(n-2,c+size),t=mn(n-2,r+size);
  const stride=rt-l+1,total=stride*(t-b+1);
  tiles.push({l,b,rt,t,stride,total,start:count});count+=2*total
 }
 const xyz=new Float32Array(count*3),address=new Uint16Array(count);
 const tags=new Uint8Array(count*4),colors=new Uint8Array(count*3);
 const boxes=release?[]:null,upper=release?new U.UpperBatch(4):null;
 const top=solid(0xaa9e8f,slab),bottom=solid(0x887d70,slab);
 const base=new Float32Array(count);
 for(let {l,b,rt,t,stride,total,start} of tiles){
  let k=start;
  for(let face=0;face<2;face++)for(let i=b;i<=t;i++)for(let j=l;j<=rt;j++){
   xyz[3*k]=x+j*dd-H;xyz[3*k+1]=y+H-i*dd;xyz[3*k+2]=base[k]=z-rz*face;
   ink(tags,colors,k,face?bottom:top,w,f);
   address[k++]=index(j,i)
  }
  if(release)boxes.push([k,upper.packet([x+(l+rt)*dd*.5-H,y+H-(b+t)*dd*.5,z-.063],[15,0,w,f])])
 }
 const tri=new Uint16Array((n-1)*(n-1)*12+65536);
 const g=geom(count,xyz,colors,tags,tri,boxes);
 let last,sideKey;
 function topology(mask,cut){
  let next=cut?.key;
  if(last===mask&&sideKey===next)return;
  last=mask;sideKey=next;
  let num=0;
  const ok=k=>(!mask||Number.isFinite(mask[k]))&&abs(k%n-64)+abs(((k/n)|0)-64)<=124;
  function front(a,b,c,r){
   tri[num++]=a;tri[num++]=b;tri[num++]=c;
   tri[num++]=a+r;tri[num++]=c+r;tri[num++]=b+r
  }
  function rim(a,b,r){
   tri[num++]=a;tri[num++]=a+r;tri[num++]=b;
   tri[num++]=a+r;tri[num++]=b+r;tri[num++]=b
  }
  for(let {l,b,rt,t,stride,total:r,start} of tiles){
   for(let i=b;i<t;i++)for(let j=l;j<rt;j++){
    const k=index(j,i),a=start+(i-b)*stride+j-l,u=a+stride,c=a+1,d=u+1;
    const A=ok(k),B=ok(k+n),C=ok(k+1),D=ok(k+1+n);
    // Same diagonal as PlaneGeometry and the fire room's moving floor.
    if(A&&D&&B!==C&&abs(j-63.5)+abs(i-63.5)>122){
     if(B)front(a,u,d,r);else front(a,d,c,r);
     rim(a,d,r)
    }
    if(A&&B&&C){
     front(a,u,c,r);
     if(j===1||!ok(k+n-1)||cut?.ix===j)rim(a,u,r);
     if(i===1||!ok(k-n+1)||cut?.iy===i)rim(c,a,r);
     if(!D)rim(u,c,r)
    }
    if(B&&C&&D){
     front(c,u,d,r);
     if(j===n-3||!ok(k+2))rim(d,c,r);
     if(i===n-3||!ok(k+n*2))rim(u,d,r);
     if(!A)rim(c,u,r)
    }
   }
  }
  if(num>tri.length)throw Error('Floor index capacity');
  g.index.needsUpdate=true;g.setDrawRange(0,num)
 }
 function bend(vals){
  for(let i=0;i<count;i++)xyz[3*i+2]=base[i]+vals[address[i]];
  g.attributes.position.needsUpdate=true
 }
 topology(null);
 return {g,topology,bend}
}
// Centre lines follow the same orientation, spacing and member depth as
// the inspection view. Interpolate each rod end separately so long members
// follow local curvature instead of floating on a chord across an entire bay.
const templates={};
function frameTemplate(w){
 if(templates[w])return templates[w];
 const bars=[],loc=(u,v,h)=>w===1?[v,u,h]:[-u,v,h];
 const steel=solid(0x968b7e,beam),toe=solid(0x776b5f,beam),ridge=solid(0xb3a496,beam);
 function rod(a,b,h,d,c){bars.push([a,b,h,d,c])}
 function truss(line,L){
  const steps=Math.ceil(L/.955),a=-.169,b=-.98;
  for(let j=0;j<steps;j++){
   let q=j/steps,r=(j+1)/steps;
   rod(line(q,a),line(r,a),.085,.072,ridge);
   rod(line(q,b),line(r,b),.075,.066,steel);
   rod(line(q,j%2?b:a),line(r,j%2?a:b),.052,.052,steel);
   if(j%4===0)rod(line(q,a),line(q,b),.044,.044,toe)
  }
  rod(line(1,a),line(1,b),.071,.071,steel)
 }
 function lengthwise(line,lo,hi,z,d,h,col,n){
  for(let j=0;j<n;j++){
   rod(line(lo+(hi-lo)*j/n,z),line(lo+(hi-lo)*(j+1)/n,z),h,d,col)
  }
 }
 const L=31.25,cu=13.13,cv=19.8,bevel=2*H-S.corner-L-.20;
 for(let side of [-1,1]){
  for(let j=-14.5;j<=14.5;j++){
   truss((r,z)=>loc(side*(cu+(L-cu)*r),j*2.032,z),L-cu)
  }
  for(let j=-5.5;j<=5.5;j++){
   truss((r,z)=>loc(j*2.032,side*(cv+(L-cv)*r),z),L-cv)
  }
  lengthwise((q,z)=>loc(cu*side,q,z),-cv,cv,-.397,.24,.55,steel,36);
  lengthwise((q,z)=>loc(q,cv*side,z),-cu,cu,-.353,.197,.455,steel,26);
  lengthwise((q,z)=>loc(L*side,q,z),-bevel,bevel,-.252,.19,.253,toe,62);
  lengthwise((q,z)=>loc(q,L*side,z),-bevel,bevel,-.252,.19,.253,toe,62);
  for(let s of [17.78,22.86,27.94])
   lengthwise((q,z)=>loc(side*s,q,z),-29.464,29.464,-.439,.055,.092,toe,29)
 }
 for(let x=-4;x<=4;x++)lengthwise((q,z)=>loc(x*3.23,q,z),-cv,cv,-.269,.15,.28,toe,20);
 for(let y=-6;y<=6;y++)lengthwise((q,z)=>loc(q,y*3.16,z),-cu,cu,-.269,.15,.28,toe,13);
 return templates[w]=bars
}
function beams(w,f,release){
 const bars=frameTemplate(w),cnt=bars.length,bn=8*cnt;
 const xyz=new Float32Array(bn*3),tags=new Uint8Array(bn*4),colors=new Uint8Array(bn*3);
 const base=new Float32Array(bn),uvs=new Float32Array(cnt*4);
 const samples=new Uint16Array(cnt*2),validAt=new Uint16Array(cnt*3);
 const tri=new Uint16Array(cnt*36);
 const boxes=release?[]:null,upper=release?new U.UpperBatch(3):null;
 const [x,y]=S.centre[w],z=zAt(w,f);
 const {unit,cross,add}=U;
 const ref=[0,1,2,0,2,3,4,7,6,4,6,5,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
 if(bn>65535)throw Error('Truss index capacity');
 let k=0,e=0;
 for(let [a,b,h,d,c] of bars){
  let axis=unit(add(b,a,-1)),u=unit(cross(axis,abs(axis[2])>.98?U.X:U.up)),v=cross(axis,u);
  let m=[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5];
  validAt[e*3]=F.ind(a[0],a[1]);validAt[e*3+1]=F.ind(m[0],m[1]);validAt[e*3+2]=F.ind(b[0],b[1]);
  for(let p of [a,b]){
   let i=k>>2,q=(p[0]+H)/dd,l=(H-p[1])/dd;
   samples[i]=index(q|0,l|0);uvs[2*i]=q-(q|0);uvs[2*i+1]=l-(l|0);
   for(let j=0;j<4;j++){
    let r=(j===0||j===3?-.5:.5)*d,s=(j<2?-.5:.5)*h;
    xyz[3*k]=x+p[0]+u[0]*r+v[0]*s;
    xyz[3*k+1]=y+p[1]+u[1]*r+v[1]*s;
    xyz[3*k+2]=base[k]=z+p[2]+u[2]*r+v[2]*s;
    ink(tags,colors,k,c,w,f);k++
   }
  }
  if(release)boxes.push([k,upper.packet([x+m[0],y+m[1],z+m[2]],[16,0,w,f])]);
  e++
 }
 const g=geom(bn,xyz,colors,tags,tri,boxes);
 let last,wa=null;
 function topology(mask){
  if(last===mask)return;
  last=mask;
  let j=0;
  for(let i=0;i<cnt;i++){
   if(mask&&(!Number.isFinite(mask[validAt[3*i]])||!Number.isFinite(mask[validAt[3*i+1]])||!Number.isFinite(mask[validAt[3*i+2]])))continue;
   for(let t=0;t<36;t++)tri[j++]=i*8+ref[t]
  }
  // Reweight where the interpolation stencil touches an open contour.
  wa??=new Float32Array(cnt*8);
  for(let i=0;i<samples.length;i++){
   const j=samples[i],k=4*i,u=uvs[i*2],v=uvs[i*2+1];
   let a=0;
   for(let t=0;t<4;t++){
    const ok=!mask||Number.isFinite(mask[j+(t&1)+(t>>1)*n]);
    a+=(wa[k+t]=ok?(t&1?u:1-u)*(t>1?v:1-v):0)
   }
   if(a>0)for(let t=0;t<4;t++)wa[k+t]/=a
  }
  g.index.needsUpdate=true;g.setDrawRange(0,j)
 }
 function bend(vals,depth){
  for(let i=0;i<samples.length;i++){
   const j=samples[i],k=i*4;
   let d=wa[k]*vals[j]+wa[k+1]*vals[j+1]+wa[k+2]*vals[j+n]+wa[k+3]*vals[j+n+1];
   if(depth){
    let scale=wa[k]*depth[j]+wa[k+1]*depth[j+1]+wa[k+2]*depth[j+n]+wa[k+3]*depth[j+n+1];
    let a=z-rz+d;
    for(let s=0;s<4;s++)xyz[3*(k+s)+2]=a+(base[k+s]-z+rz)*scale;
    continue
   }
   xyz[3*k+2]=base[k]+d;xyz[3*k+5]=base[k+1]+d;
   xyz[3*k+8]=base[k+2]+d;xyz[3*k+11]=base[k+3]+d
  }
  g.attributes.position.needsUpdate=true
 }
 topology(null);
 return {g,topology,bend}
}
function stageValues(q,a,apply){
 if(!q||!apply||!q.a&&!q.b){a.fill(0);return}
 let {ga,gb,k,delay,mask}=q;
 if(!mask){
  for(let i=0;i<N;i++){
   let l=ga[i],r=gb[i];
   a[i]=Number.isFinite(l)?(Number.isFinite(r)?l+(r-l)*k:l):(r||0)
  }
 }else{
  for(let i=0;i<N;i++){
   let l=ga[i],r=gb[i];
   a[i]=Number.isFinite(l)?(Number.isFinite(r)?l+(r-l)*(k+(delay-k)*mask.a[i]):l):(r||0)
  }
 }
}
// Both the full replay and its section use this one chart clock. Never
// advance it into the separate +60 min South analysis after collapse.
function sample(w,f,t,o){
 let c=U.heatCase(w,o),m=(mn(clock[w].fail,t)-clock[w].at)/60;
 return F.stage(c,f,m,o.deckBlend,true)
}
function makeLiveDecks(ctx,w,groups,ms,split){
 const floors=F.floorSet[w],rows=[];
 (ctx.liveDecks??=[null,[],[]])[w]=rows;
 for(let f of floors){
  let z=zAt(w,f),k=z>=split?1:0,release=k===1&&w===2;
  let a=surface(w,f,release),b=beams(w,f,release);
  let mat=ms[k?1:2];
  let plate=new T.Mesh(a.g,mat),frame=new T.Mesh(b.g,mat);
  plate.name='WTC '+w+' · deck '+f;frame.name='WTC '+w+' · framing '+f;
  if(release)plate.frustumCulled=frame.frustumCulled=false;
  groups[k].add(plate,frame);
  rows.push({w,f,z,plate,frame,a,b,k,values:new Float32Array(N),key:'',frKey:''})
 }
 const closure=U.deckClosure(w,rows);
 return function run(t,o,list,scan,cut){
  for(let i of rows){
   let {f,z,k,a,b,plate,frame}=i,models=list[k];
   const visible=!o.floorDisplay&&z-3.7<scan;
   plate.visible=visible&&models[2].visible;
   frame.visible=visible&&models[3].visible;
   if(i.guide)i.guide.visible=false;
   if(o.floorDisplay)continue;
   if(cut&&o.deckDatum&&plate.visible&&t<clock[w].fail){
    let guide=i.guide??=datum(w,f,groups[k]);
    let [x,y]=S.centre[w],b=cut.at+.049;
    guide.visible=true;guide.rotation.z=-cut.face*Math.PI*.5;
    let off=w===2&&U.sway?U.sway.offsets(t,o):[0,0,0];
    guide.position.set(x+b*cut.dx,y+b*cut.dy+U.mix(off[0],off[1],(z-262)/82),z+.017)
   }
   let q=sample(w,f,t,o),apply=o.deckMotion&&q.min>=0;
   i.q=q;
   // Keep damage openings in a level comparison. The reference changes
   // displacement alone. Impact is spread through the model in a fraction
   // of a second, without assigning a particular time to individual beams.
   let mask=t-clock[w].at>=.14&&q.first?F.data(q.first):null;
   const key=q.c+'/'+(mask?1:0)+'/'+(apply?F.stageKey(q):'level');
   if(key!==i.key){
    stageValues(q,i.values,apply);
    i.key=key;i.mask=mask
   }
  }
  if(o.floorDisplay)return;
  const lower=closure(t,o);
  for(let m of ms)m.uniforms.overhang.value.copy(lower);
  for(let i of rows){
   const {a,b,frame,plate,mask,colliding}=i;
   const key=i.press||i.key;
   const real=colliding?i.sag:i.values;
   if(!i.k)plate.frustumCulled=frame.frustumCulled=!colliding;
   if(plate.visible){
    a.topology(mask,cut);
    if(i.surfaceKey!==key){a.bend(real);i.surfaceKey=key}
   }
   if(frame.visible&&i.frKey!==key){
    b.topology(mask);b.bend(real,colliding?i.blockDepth:null);i.frKey=key
   }
  }
 }
}
function liveCut(t,o){
 let w=o.deckCut;
 if(!o.towers||o.floorDisplay||o.floorFailure||o.fireCut||!clock[w]||o.isolate&&o.inspect!==w)return;
 if(t>=clock[w].fail+5)return;
 const face=[0,1,2,3].includes(o.deckSide)?o.deckSide:clock[w].face;
 const [dx,dy]=U.outward[face];
 const q=clamp(Math.round(o.deckAt/dd),-62,62);
 return {w,face,dx,dy,q,at:q*dd,ix:dx?64+q*dx:-1,iy:dy?64-q*dy:-1,key:w+'/'+face+'/'+q}
}
function datum(w,f,group){
 const pts=[],g=new T.BufferGeometry(),color=0xffc778;
 for(let i=-40;i<40;i++){
  pts.push(i*.76,0,0,i*.76+.42,0,0)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const mesh=new T.LineSegments(g,new T.LineBasicMaterial({color,transparent:true,opacity:.92,depthWrite:false,depthTest:true}));
 group.add(mesh);mesh.renderOrder=8;mesh.name='Nominal floor '+f;
 return mesh
}
const gaps={};
function coreMap(w,c){
 if(gaps[c])return gaps[c];
 const data=new Uint8Array(64*112*4);
 if(c&&typeof INSIDE!=='undefined'){
  const marks=INSIDE.core[c].floors;
  for(let [i,[id]] of S.cores[w].entries())for(let f=1;f<110;f++){
   const at=k=>marks[k]?.[id]?.[0]===4?255:0,j=4*(f*64+i);
   data[j]=at(f);data[j+1]=at(f-1);data[j+2]=at(f+1);data[j+3]=255
  }
 }
 const tex=new T.DataTexture(data,64,112,T.RGBAFormat);
 tex.magFilter=tex.minFilter=T.NearestFilter;tex.needsUpdate=true;
 return gaps[c]=tex
}
U.coreMap=coreMap;U.liveCut=liveCut;
U.makeLiveDecks=makeLiveDecks;
U.deckSample=sample;
})(SiteStudy);
