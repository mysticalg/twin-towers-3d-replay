/* Articulated strips, cladding, spandrels and broken frames.
   No recognisable wall section is treated as an identified recovered object. */
((U)=>{
'use strict';
const {T,S,C2,C1,up,X,Y,mn,mx,abs,cos,sin,exp,clamp,mix,smooth,pulse,color,random,gen,add,scale,unit,cross,front,Batch,shader,southSpan:R}=U;
const {cx,cy,E,pitch,K,km,offset,deck,rotate}=R;
const rr=(i,n=0)=>random(Math.imul(991,i)+n*137+730519);
const sub=(a,b)=>add(a,b,-1),blend=(p,q,w)=>add(p,sub(q,p),w);
const silver=color(0xe9e6d9),alloy=color(0xc9cacc),grey=color(0xa5a6a0),rust=color(0x884b33),red=color(0x9c6345),
 steel=color(0x544d47),shade=color(0x3a3834),black=color(0x242322),end=color(0x9f836e);
const tint=(rgb,n)=>[rgb[0]*n,rgb[1]*n,rgb[2]*n];

// One dynamic draw call for the aluminium cover strips and the exposed steel.
// Endpoints are structural nodes. The broad face stays aligned with the wall.
function frameBatch(ctx,limit,name,material){
 const cube=new Batch();cube.box(0,0,0,1,1,1,0xffffff);
 const m=new T.InstancedMesh(cube.geom(),material||shader(ctx,'STEEL'),limit);
 m.name=name;m.frustumCulled=false;m.visible=false;
 m.instanceMatrix.setUsage(T.DynamicDrawUsage);
 m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage);
 const M=m.instanceMatrix.array,C=m.instanceColor.array;
 ctx.scene.add(m);
 let n=0;
 function member(a,b,w,d,c,normal=X,lift=0,bright=1){
  let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=Math.sqrt(x*x+y*y+z*z);
  if(l<.006||w<.004||d<.002)return;
  let i=16*n,j=3*n,ax=x/l,ay=y/l,az=z/l;
  let sx=normal[1]*az-normal[2]*ay,sy=normal[2]*ax-normal[0]*az,sz=normal[0]*ay-normal[1]*ax;
  let v=sx*sx+sy*sy+sz*sz;
  if(v<.0001){if(abs(ay)<.75){sx=az;sy=0;sz=-ax}else{sx=-ay;sy=ax;sz=0}v=sx*sx+sy*sy+sz*sz}
  v=1/Math.sqrt(v);sx*=v;sy*=v;sz*=v;
  const nx=ay*sz-az*sy,ny=az*sx-ax*sz,nz=ax*sy-ay*sx;
  M[i]=sx*w;M[i+1]=sy*w;M[i+2]=sz*w;M[i+3]=0;
  M[i+4]=nx*d;M[i+5]=ny*d;M[i+6]=nz*d;M[i+7]=0;
  M[i+8]=x;M[i+9]=y;M[i+10]=z;M[i+11]=0;
  M[i+12]=a[0]+.5*x+lift*nx;M[i+13]=a[1]+.5*y+lift*ny;M[i+14]=a[2]+.5*z+lift*nz;M[i+15]=1;
  C[j]=c[0]*bright;C[j+1]=c[1]*bright;C[j+2]=c[2]*bright;n++
 }
 function start(){n=0}
 function finish(){
  if(n>limit)throw new Error(name+' capacity exceeded');
  m.count=n;m.visible=n>0;
  if(n)for(const a of [m.instanceMatrix,m.instanceColor]){
   a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
  }
 }
 return {m,start,member,finish}
}
function tag(j,k){return (j+30)*97+k}
function part(j){return j< -4?0:j<6?1:2}
function lip(j){
 if(j>=-28&&j<=-25)return 2.2+.31*abs(j+26);
 if(j>=-24&&j<=-22)return .47+abs(j+22)*.17;
 if(j>=3&&j<=5)return .74+.13*abs(j-4);
 if(j>=10&&j<=13)return .69+.12*abs(j-11);
 if(j>=19&&j<=21)return .22+.15*abs(j-20);
 // Ragged breaks in groups of two or three bays. The leading notch remains.
 if(j>=-26&&j<=-5){
  // Two three-rib high points, shorter neighbouring groups and a deep cleft.
  const span=j<=-25?3.5:j<=-22?1.55:j<=-19?2.12:j<=-16?0:j<=-13?.95:j<=-10?1.82:j<=-7?0:1.08;
  return span===0?0:span+rr(j,21)*.156
 }
 const q=Math.floor((j+29)/3);
 return (q===0||q===18?2:q===7||q===8?3:q===14?1:0)+(rr(q,3)<.28?1:0)+.78*rr(tag(j,0),12)
}
function sheet(batch,t,o){
 const g=R.axes(t),twist=g.twist,member=batch.member,opening=smooth(R.start,R.start+1.15,t);
 const close=smooth(14.86,15.9,t),early=smooth(7.3,8.35,t),shred=smooth(8.21,10.28,t);
 const edge=o.colorParts?color(0x66daca):alloy;
 R.parts?.(batch,t,g);
 const row=[];
 for(let k=0;k<=K;k++){
  row.push(Array.from({length:57},(_,i)=>R.surface(g,i-28,k)))
 }
 const startJ=j=>lip(j)*opening;
 const norm=(j,k)=>k<km?g.nodes[part(j)][k].out:R.lowerPose(g,part(j)).out;
 const apart=smooth(R.split,R.split+.67,t);
 for(let j=-28;j<=28;j++){
  const i=j+28,lipJ=startJ(j),mid=part(j)===1;
  const first=Math.floor(lipJ),last=K,join=R.seam(g,j);
  for(let k=first;k<last;k++){
   const avail=R.level(k)-join;
   if(avail<=0)break;
   if(t>=bladeAt&&j>=23&&k>=15&&k<23)continue;
   const id=tag(j,k),n=norm(j,k);
   let a=row[k][i],b=row[k+1][i],u=rr(id,2);
   if(avail<R.level(k)-R.level(k+1))b=[E,cy+j*pitch,join];
   if(k===first)a=blend(a,b,lipJ-first);
   if(k===km-1&&t>=R.split){
    // Use only the flying side of the seam. Even the return flanges,
    // glazing and back braces end here, with no hidden cross-connection.
    b=R.upper(g,j,km);
    const shorten=apart*(.064+.58*rr(Math.floor(i/3)+73,51)+.17*rr(id,5));
    b=blend(b,a,shorten);
    const delta=unit(sub(b,a)),w=apart*(.28+1.24*rr(id,77));
    member(b,add(add(b,delta,w),n,.51*w*(u-.5)),.17,.19,u<.36?red:grey,n,-.21);
    if(u<.66)member(add(b,n,-.34),add(add(b,delta,.69*w),n,-.61*w),.094,.082,steel,n)
   }
   if(k===km){
    a=blend(a,b,apart*(.19+.69*rr(id,7)));
    if(apart>0&&u<.72){
     const p=add(a,unit(sub(a,b)),apart*(.36+.85*u));
     member(a,p,.22,.194,red,n,-.19)
    }
   }
   // Exposed box column with a separate bright skin. Broken return flanges
   // keep their real depth at grazing angles and inside the fork.
   const scar=rr(id,10)*.63+.37*rr(Math.floor(i/3)*101+Math.floor(k/3),32);
   const highEnd=j>=-25&&j<=-5&&k<=7,tip=highEnd&&(abs(j+17)<=1||abs(j+8)<=1);
   // Deeper strips retain cladding and glazing until the fold reaches
   // them. Tear the aluminium downwards from its actual free end.
   const loose=smooth(7+7*rr(id,92),32+14*rr(id,93),avail);
   const cover=highEnd?scar>.21:scar>(.17+.20*opening+.19*twist+.08*close)*loose||j===-20;
   const h=mx(.23,1-(.34+.33*rr(id,3))*opening);
   member(a,b,.37,.39,u<.32?red:steel,n,-.225,.79+u*.54);
   if(cover){
    const damage=!tip&&((scar<.52&&k===first)||rr(id,83)<.033);
    const f=damage?add(a,n,(.23+.94*u)*twist):a;
    member(f,b,.492,.052,edge,n,-.012,mix(.975,.84+.26*rr(id,7),loose));
    if(highEnd){
     // Dark depth between light outer returns is legible from below, too.
     member(a,b,.16,.075,grey,n,-.444,.79+.35*u);
     if(rr(id,47)<.38)member(add(a,n,.08),blend(a,b,.37),.16,.035,silver,n,.038)
    }
   }else if(u>.8){
    member(add(a,n,.18*twist),blend(a,b,h),.27,.065,silver,n,.022,.8)
   }
   if(k===0&&tip&&t<15.5){
    const axis=unit(sub(a,b)),len=twist*(.79+.25*u)*(1-smooth(14.57,15.12,t));
    const q=add(add(a,axis,len),n,(.19*rr(id,31)-.085)*twist);
    member(a,q,.319,.358,shade,n,-.18);
    member(add(a,n,-.36),add(q,n,-.42),.126,.134,red,n);
    if(j===-17||j===-8){
     const h=g.nodes[0][0].side;
     for(const w of [-.23,.32]){
      const p=add(a,axis,w*twist);
      member(add(p,h,-1.21),add(p,h,1.21),.25,.132,steel,n,-.018)
     }
    }
   }else if(k===first&&j%3!==0){
    const p=add(a,unit(sub(a,b)),twist*(.26+.91*rr(id,9)));
    member(a,add(p,n,twist*(.88*u-.38)),.13,.16,end,n,-.16);
    if(j%2)member(add(a,n,-.34),add(p,n,-.64),.085,.05,grey,n)
   }
   // Spandrel webs. A through-tear is open from the free edge down to
   // a common heel, without long connections stretching across the gap.
   if(j===28||k<mx(first+1,Math.ceil(startJ(j+1)))||R.level(k)<=R.seam(g,j+1))continue;
   if(t>=bladeAt&&j===22&&k>=15&&k<=23)continue;
   const breakHere=(j===-5||j===5);
   const seam=breakHere?(1-smooth(k<km?7.02:6.4,k<km?7.52:7.16,t)):1;
   if(seam<.005||(k===km&&apart>.11))continue;
   const q=row[k][i+1],strut=u<.33?rust:shade;
   const fracture=rr(id,6)<twist*.094;
   if(!fracture)member(a,blend(a,q,seam),.932,.111,strut,n,-.30,.72+.43*u);
   else member(a,add(blend(a,q,.65),n,-.5),.49,.068,rust,n,-.22);
   if(!fracture&&rr(id,12)>.53)member(a,blend(a,q,seam),.12,.15,grey,n,-.11);
   // A few torn seats, deck chords and dark patches still attached at the back.
   if(!breakHere&&rr(id,46)>.841&&k<31){
    const r=add(a,n,-.58-rr(id,17)*2.86);
    member(a,r,.18,.16,steel,Y);
    member(r,add(b,n,-.32),.091,.14,rust,Y);
    if(u>.54)member(add(q,n,-.4),r,.44,.09,shade,up)
   }
   if(!highEnd&&(!breakHere||loose<.91)&&rr(id,64)>(.2+.56*opening+.13*twist)*loose){
    member(a,b,1.02,.062,loose<.3?steel:black,n,-.432,mix(.88,.62+.6*rr(id,18),loose))
   }
  }
 }
}

// Secondary sections reproduce the rib spacing, missing ends and curved
// spandrel shapes in still photographs. Heights, times and paths are examples.
// The inclined six-rib fragment separates from the existing mesh.
 // Preserve its pre-release shape and velocity at the seam.
const bladeAt=8.78;
const bladeOrigin=t=>R.surface(R.axes(t),25.5,19);
const cut=R.axes(bladeAt),bp=bladeOrigin(bladeAt);
const bv=scale(sub(bladeOrigin(bladeAt+.002),bladeOrigin(bladeAt-.002)),250);
const units=[
 {key:'SF3',t:6.52,p:[cx-U.H,-103,243],v:[-6.36,-.99,-13.4],r:7.5,row:13,bays:6,spin:.296,roll:.196,tilt:-.83},
 {key:'SF4',t:7.14,p:[cx-U.H,-126,222.1],v:[-2.14,-2.15,-13.7],r:7.84,row:11,bays:8,spin:-.139,roll:-.254,tilt:-.54},
 {key:'SF5',t:4.69,p:[79,cy-U.H,279.4],v:[14.2,-10.1,-15.2],r:4.96,row:3,bays:2,spin:1.31,roll:.43,tilt:.35},
 {key:'SF6',t:bladeAt,p:bp,v:bv,r:8.94,row:6,bays:8,spin:.016,roll:.137,tilt:.031}
];
for(const e of units){
 e.until=e.t+R.contact(d=>{
  const p=R.free(e.p,e.v,d,e.r);
  return p[2]-deck(p[0],p[1],d+e.t)-1.2
 },0,14)
}
function partPose(e,t){
 const floor=mx(0,e.until-e.t),d=clamp(t-e.t,0,floor+.65);
 const drift=mx(0,d-floor),air=d-.24*(-Math.expm1(-d/.24))-.79*drift;
 const pos=R.free(e.p,e.v,d,e.r),small=e===units[2],curved=e===units[1],blade=e===units[3];
 if(drift>0){
  const braked=R.free(e.p,e.v,floor+.18*(-Math.expm1(-drift/.18)),e.r);
  pos[0]=braked[0];pos[1]=braked[1]
 }
 const ang=e.spin*air,turn=e.roll*air,lean=e.tilt*smooth(.32,6,d);
 const ax=small?[0,-1,0]:blade?X:[-1,0,0],ay=small?X:Y;
 const rot=v=>rotate(rotate(rotate(v,ax,ang),ay,lean),up,turn);
 const face=rot(blade?R.lowerPose(cut,2).out:ax),width=rot(blade?R.lowerPose(cut,2).side:ay),height=rot(up);
 const f=smooth(.12,3.5,d),factor=1-smooth(floor-.06,floor+.6,d)*.56;
 function pt(j,k,dx=0){
  const y=(j-.5*(e.row-1))*pitch,z=((e.bays*.5)-k)*3.6576;
  const a=curved?.127*f:.012*f;
  const q=a*z;
  const arc=a>.00001?sin(q)/a:z;
  const h=a>.00001?(1-cos(q))/a:0;
  const bow=curved?.47*f*sin(y*.69)+.14*y*f:.22*f*sin(y*.37+k*.7);
  let p=add(add(add(pos,width,y),height,arc),face,dx+h+bow);
  if(blade){
   const raw=R.surface(cut,23+j,15+k,2);
   const lift=add(pos,[6.43,1.75,0],air*exp(-d*.073));
   p=add(add(lift,rot(sub(raw,bp))),face,dx+bow*.6)
  }
  const stop=deck(p[0],p[1],t);
  p[2]=mx(stop+.25+.45*abs(sin(1.38*k+j*.47))+drift*.84,stop+(p[2]-stop)*factor);
  return p
 }
 return {pt,face,width,height,d,f}
}
function broken(batch,e,t){
 if(t<e.t)return;
 const {pt,face,width,height,f}=partPose(e,t);
 const rib=batch.member,small=e===units[2],curved=e===units[1],blade=e===units[3];
 if(small){
  const a=pt(1,.25),b=pt(1,1.75);
  rib(a,b,.62,.41,shade,face);
  rib(a,b,.58,.086,silver,face,.22);
  for(let k=0;k<2;k++){
   const p=k?b:a,q=k?1.91:.085;
   rib(p,pt(1.8,q,.27),.28,.28,alloy,face);
   rib(p,pt(.4,q,-.1),.212,.2,red,face);
   rib(pt(.7,q),pt(1.8,q,.22),.27,.075,silver,face,.19)
  }
  rib(pt(.7,.35),pt(1.4,.39),.38,.16,steel,face);
  return
 }
 function limit(j){
  if(blade)return (j<2?1.18:j<4?.14:.71)+rr(j,11)*.36;
  if(curved)return (j<2?.3:j<4?.82:j<6?1.26:j<9?1.79:2.65)+rr(j,7)*.38;
  return (j<3?0:j<6?.56:j===6?.95:j<9?1.6:2.69)+rr(j,9)*.32
 }
 for(let j=0;j<e.row;j++){
  let lo=limit(j)*f,hi=e.bays-mx(0,.92*rr(j,3)-.56)*f;
  for(let k=Math.floor(lo);k<hi;k++){
   const id=7010+tag(j,k),q=rr(id,13),k0=mx(lo,k),k1=mn(hi,k+1);
   const a=pt(j,k0),b=pt(j,k1),n=unit(cross(sub(b,a),width));
   const normal=n[0]*face[0]+n[1]*face[1]+n[2]*face[2]<0?scale(n,-1):n;
   const uncut=k0>lo,cover=blade?k>lo+.28||q>.5:!curved&&(k>lo+.86||q>.69);
   rib(a,b,.38,.4,q<.5?red:steel,normal,-.2,.8+.4*q);
   if(cover){
    rib(a,b,.485,.07,silver,normal,.032,(blade?1.23:.86)+.15*q);
    if(blade&&j%3===0)rib(a,b,.44,.08,alloy,normal,-.4,1.16)
   }
   if(j<e.row-1&&uncut&&k>=limit(j+1)*f){
    rib(a,pt(j+1,k),.95,.13,curved?steel:rust,normal,-.26);
    rib(a,pt(j+1,k),.15,.13,curved?red:grey,normal,-.086)
   }
   if(!uncut||k1===hi){
    const l=uncut?hi:lo,r=uncut?1:-1;
    for(let h=0;h<3;h++){
     const x=.22*h-.22,w=((h+q)%2-1)*.46*f;
     rib(pt(j+x,l,-.31),pt(j+x+w,l+r*(.09+.31*rr(id,h))*f,-.3+(.7*q-.25)*f),.1,.07,h===2?alloy:red,normal)
    }
   }
   if(j+1<e.row&&(j+1)%3===0&&q<.55)rib(a,pt(j+1,k+.31,-1.3*f),.095,.082,red,width)
  }
 }
}
Object.assign(R,{frameBatch,units,partPose,broken,sheet,bladeAt});
U.makeSouthSteel=ctx=>{
 const frame=frameBatch(ctx,12600,'South • released wall strips');
 const pieces=R.more?.(ctx);
 let key='';
 return (time,o)=>{
  const t=time-C2;
  let next=R.active(o)&&t>=R.start?(t<24?t:t<=1771?24:mn(t,1780))+' '+!!o.colorParts:'off';
  if(key!==next){
   frame.start();
   if(next!=='off'){
    sheet(frame,t,o);
    for(const e of units)broken(frame,e,t)
   }
   frame.finish();key=next
  }
  pieces?.(time,o)
 }
};
})(SiteStudy);
