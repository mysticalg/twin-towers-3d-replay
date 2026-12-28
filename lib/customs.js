/* WTC 6 · FEMA 403 figures 4-8 through 4-10, and the CBS garage walk.
   The source register in docs/ground-zero.html#six separates roof, basement
   observations and reconstructed edges. Coordinates are in the replay grid. */
((U)=>{
'use strict';
const {T,C1,Batch,gen,smooth,mix,add,scale,unit,cross}=U;
const {min,max,cos,sin,PI,hypot}=Math;
const iron=[30,0,0,0],dust=[29,0,0,0],deck=[32,0,0,0],soot=[33,0,0,0];
const z1=-4.8768,z2=-7.9248,z3=-10.9728,bed=-14.02;
const levels=[32,28,24,20,16,12,8,4,0,z1,z2,z3];
const footprint=[[-71,64],[-43,64],[-43,43],[10,43],[10,56],[51,56],[51,100],[-71,100]];
// Observed plan proportions, registered to the existing footprint. The level
// outlines contract below the roof. No underground edge is a surveyed point.
const outline=[[-41.4,61.4],[-37.7,72],[-36,85],[-25,86.1],[-10,84.1],[-1.2,77.8],[8.5,77.1],[7.8,55.9],[1.1,54.9],[-5.5,49.7],[-14,46.6],[-24.4,52],[-33.1,56.6]];
const centre=[-16.5,66.5];
const left=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k));
const lit=[0xb1a18a,0xb9afa1,0x82929c,0xa28e76,0x817360,0x978a79],metal=[0x53463c,0x604537,0x886556,0x867565,0x69513e,0x927863];
const pick=(s,r)=>s[Math.floor(r()*s.length)];
const loop=(a,fn)=>a.forEach((p,i)=>fn(p,a[(i+1)%a.length],i));
const v3=(p,z)=>[p[0],p[1],z];
function rim(j){
 const r=gen(6206+j),path=[];
 const k=[1,.982,.992,.98,.998,.974,.975,.955,.91,.855,.794,.703][j];
 loop(outline,(p,q)=>{
  const n=Math.ceil(hypot(q[0]-p[0],q[1]-p[1])/2.55);
  for(let i=0;i<n;i++)path.push(left(centre,left(p,q,i/n),k+.045*(r()-.48)))
 });
 return path
}
const rims=levels.map((_,j)=>rim(j));
const east=Array.from({length:22},(_,i)=>{
 const a=2*i*PI/22;
 return [28+6.6*cos(a)+.77*sin(7*a),72+14.8*sin(a)+.55*cos(5*a)]
});
const flat=a=>a.flatMap(p=>p);
const voids=rims.map(flat),slot=flat(east);
function test(points,x,y){
 let inHole=false;
 for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
  const a=points[i+1],b=points[j+1];
  if((a>y)!==(b>y)&&x<points[i]+(points[j]-points[i])*(y-a)/(b-a))inHole=!inHole
 }
 return inHole
}
function bedAt(x,y){
 const dx=x-centre[0],dy=y-centre[1];
 return bed+.55+min(2.35,.006*dx*dx+.009*dy*dy)+.32*sin(x*.84+y*.11)+.11*cos(y*1.6)
}
function floorAt(x,y){
 if(test(slot,x,y))return 1.35;
 for(let j=0;j<levels.length;j++)if(!test(voids[j],x,y))return levels[j];
 return bedAt(x,y)
}
const start=8.8,finish=15.8;
function surface(x,y,t){
 const h=floorAt(x,y);if(h===32)return h;
 return max(h,32-(32-bed)*smooth(start,finish,t-C1))
}
function sheet(mesh,path,holes,z,col,tag,thick=.2){
 const vec=p=>p.map(([x,y])=>new T.Vector2(x,y));
 const points=path.concat(...holes),faces=T.ShapeUtils.triangulateShape(vec(path),holes.map(vec));
 for(const face of faces){
  const [a,b,c]=face.map(i=>points[i]);
  mesh.tri(v3(a,z),v3(b,z),v3(c,z),col,tag);
  if(thick)mesh.tri(v3(c,z-thick),v3(b,z-thick),v3(a,z-thick),0x555253,deck)
 }
 if(thick)for(const hole of holes)loop(hole,(p,q)=>mesh.face(v3(p,z),v3(q,z),v3(q,z-thick),v3(p,z-thick),0xae9e8c,dust))
}
function edgeSteel(m,hole,z,r,pitch){
 const light=z>0?lit:metal;
 loop(hole,(p,q,i)=>{
  const vec=unit([q[0]-p[0],q[1]-p[1],0]),normal=[-vec[1],vec[0],0];
  const tint=pick(light,r),a=v3(p,z-.29),b=v3(q,z-.29);
  if(i%4!==2&&r()>.12)m.rod(a,b,.137,tint,iron,.24);
  if(r()>.24){
   let reach=.37+r()*1.7,d=add(a,normal,reach);
   d[2]-=r()*min(pitch-.5,3.6);
   m.rod(a,d,.09+r()*.12,pick(metal,r),iron,.12);
   if(r()>.58){
    let end=add(d,vec,r()*1.04);end[2]-=.22+r()*.75;
    m.rod(d,end,.046,0x59514a,iron)
   }
  }
  if(r()>.69&&z>0){
   const h=add(a,normal,.35+r()*2.11),u=add(b,normal,.52+r()*1.27);
   h[2]-=.58+2.15*r();u[2]-=.44+2.45*r();
   m.face(a,b,u,h,pick(lit,r),dust);
   m.rod(h,u,.123,pick(metal,r),iron,.31);
   m.rod(h,a,.17,pick(metal,r),iron,.19)
  }
  if(i%4===0){
   const mid=add(a,normal,-.154);
   const end=add(mid,normal,.11+r()*.41);end[2]+=pitch*(r()>.34?1:.56);
   m.rod(mid,end,.26,pick(metal,r),iron,.32)
  }
  if(r()>.55){
   const a=v3(p,z+.009),b=v3(q,z+.022);
   let d=add(a,normal,r()*1.81);d[2]-=r()*.84;
   m.tri(a,b,d,pick(lit,r),dust)
  }
 })
}
function garageCar(m,foot,yaw,slope,tint,burn){
 const f=[cos(yaw)*cos(slope),sin(yaw)*cos(slope),-sin(slope)],s=[-sin(yaw),cos(yaw),0],u=cross(f,s);
 const pos=(x,y,z)=>add(add(add(foot,f,x),s,y),u,z);
 const box=(x,y,z,l,w,h,c)=>m.cuboid(pos(x,y,z),scale(f,l),scale(s,w),scale(u,h),c,soot);
 const trim=burn?0x584c43:0x99a6a7,tyre=burn?0x493c30:0x222124;
 box(0,0,.51,4.46,1.77,.49,tint);
 box(.05,0,.79,4.15,1.75,.13,tint);
 box(-.19,0,1.38,1.91,1.54,.09,trim);
 box(-.24,0,.93,2.21,1.41,.4,0x302e2d);
 for(let t of [-1,1]){
  box(t*2.24,0,.391,.11,1.74,.138,trim);
  for(let j of [-1,1]){
   let a=pos(t*1.419,j*.77,.32),b=pos(t*1.419,j*.929,.32);
   m.tube(a,b,.327,.327,tyre,soot,12);
   m.tube(b,add(b,s,.021*j),.191,.191,trim,soot,10);
   m.rod(pos(t*1.45-.17,j*.8,.83),pos(t*.89-.18,j*.73,1.37),.078,trim,soot);
   box(t*2.237,j*.56,.664,.035,.39,.127,burn?0x74604b:t<0?0x783731:0xb9bdaa)
  }
 }
}
function joint(m,off){
 // Illustrative setting for the split shown by CBS. No bay number assigned.
 const x=4.2,y=70.6,base=z2-.58,top=z1+.21,split=z2+.76;
 const c=0x976f56;
 m.box(x,y,(split+base)*.5,1.05,1.16,split-base,c,soot);
 m.box(x,y,split-.04,1.14,1.24,.085,0x574033,soot);
 m.box(x+off,y+.11*off,(split+top)*.5+.02,1.03,1.12,top-split-.04,c,soot);
 m.box(x+off,y+.11*off,split+.08,1.08,1.16,.085,0x745444,soot);
 for(let side of [-1,1]){
  m.box(x+off,y+side*.582+.11*off,top-.87,.25,.048,1.67,0x765339,soot);
  m.box(x+off+side*.534,y+.11*off,top-.87,.046,.26,1.67,0x765339,soot)
 }
 m.rod([x+off,y,split+1.32],[x+off+4.9,y,top],.42,0x604734,soot,.45)
}
function garage(m,r){
 // Approximate basement bays and services. Offsets keep the B3 view aligned
 // through the daylight shaft without using a screen-space cutout.
 const region=[[-42.9,43.1],[9.9,43.1],[9.9,99.9],[-42.9,99.9]];
 loop(region,(p,q)=>m.face(v3(p,-.02),v3(q,-.02),v3(q,bed-.8),v3(p,bed-.8),0x3c3b38,deck));
 for(const x of [-39,-29.85,-20.7,-11.55,-2.4,6.75]){
  for(const y of [46,55.15,64.3,73.45,82.6,91.75]){
   let top=0;
   for(let j=8;j<=11;j++)if(test(voids[j],x,y))top=levels[j]-.22;
   if(top>bed+1)m.box(x,y,(top+bed)*.5,.67,.67,top-bed,0x827b6f,deck)
  }
 }
 for(const [z,j]of [[z1,9],[z2,10],[z3,11]]){
  sheet(m,region,[rims[j]],z,0x827e73,deck,.23);
  edgeSteel(m,rims[j],z,r,3.04);
  for(const y of [88.1,92.2,96.6]){
   m.box(-16,y,z+2.65,52.1,.29,.34,0x555351,soot);
   m.tube([-42.8,y-.35,z+2.49],[9.7,y-.35,z+2.49],.055,.055,0x4b443f,soot,7)
  }
  for(let x=-40;x<7;x+=2.75)m.box(x,87.7,z+.009,.085,5.12,.019,0xafa48e,deck);
  for(const x of [-37.7,7.81])m.box(x,71.2,z+2.64,.29,53,.26,0x635950,soot);
  for(let j=0;j<66;j++){
   const x=r()*44-39,y=84+r()*9,w=.05+r()*.31;
   m.box(x,y,z+w*.13,w,.16+r()*.45,w*.42,pick(lit,r),dust)
  }
 }
 garageCar(m,[-23.9,82.98,z3+.025],-.68,0,0x546f85,false);
 garageCar(m,[-12.47,80.39,z3-.39],-1.32,.41,0x715b4b,true);
 garageCar(m,[-4.98,84.14,z3+.05],-1.01,0,0x776758,true);
 garageCar(m,[-33.1,87.5,z3+.04],-1.45,0,0x656568,true);
 garageCar(m,[-22.8,70.18,bedAt(-22.8,70.18)+.12],.87,.24,0x6d5a48,true);
 garageCar(m,[-28.4,83.22,z2+.014],-1.37,.08,0x755d45,true);
 for(let x=-42.82;x<8.7;x+=1.5)for(let y=43.12;y<99.8;y+=1.5){
  const p=(a,b)=>[a,b,bedAt(a,b)];
  const a=p(x,y),b=p(x+1.5,y),c=p(x+1.5,y+1.5),d=p(x,y+1.5);
  m.tri(a,b,c,pick(lit,r),dust);m.tri(a,c,d,pick(lit,r),dust);
  if(r()<.39&&test(voids[11],x,y)){
   const s=[x,y,a[2]+.11];
   m.rod(s,add(s,[(r()-.5)*6.8,(r()-.5)*6.8,r()*1.93]),.18,pick(metal,r),iron,.29)
  }
 }
}
function install(ctx,make,parts){
 const r=gen(456256),shell=new Batch(),before=new Batch(),steel=new Batch(),inside=new Batch(),closures=[];
 const clad=[21,0,6,32],roof=[22,0,0,0];
 U.polygon(before,footprint.flat(),32,0x757a7d,clad,-2,0x9c9c9a);
 const full=make(before,'WTC 6 · original envelope',[1,1,0,0]);
 // Parts of the facade stay in place around the much larger central loss.
 loop(footprint,(p,q,face)=>{
  const n=Math.ceil(hypot(q[0]-p[0],q[1]-p[1])/3.03);
  for(let j=0;j<n;j++){
   const a=left(p,q,j/n),b=left(p,q,(j+1)/n);
   const south=face===2&&j>1&&j<n-2;
   if(!south){
    shell.face(v3(a,32),v3(b,32),v3(b,-.09),v3(a,-.09),0x797a79,clad)
   }else{
    steel.rod(v3(a,0),v3(a,32),.37,r()>.4?0x514a42:0x8b7c6a,iron,.57);
    for(let z=4;z<=32;z+=4){
     steel.rod(v3(a,z-.18),v3(b,z-.18),.28,pick(metal,r),iron,.37);
     if(r()>.6)steel.rod(v3(b,z-.42),add(v3(b,z-.42),[r()-.5,-r()*2,-r()*3.2]),.13,pick(metal,r),iron)
    }
   }
  }
 });
 for(let j=0;j<=8;j++){
  const z=levels[j];
  sheet(shell,footprint,j===8?[rims[j]]:[rims[j],east],z,j===0?0xaaa59a:0x807768,j===0?roof:deck);
  edgeSteel(steel,rims[j],z,r,3.99);
  if(j<8)edgeSteel(steel,east,z,r,3.99);
 }
 sheet(shell,east,[],1.35,0x574e45,dust);
 for(let i=0;i<55;i++){
  const x=28+8*(r()-.5),y=72+22*(r()-.5);
  steel.rod([x,y,1.35],[x+4*r()-2,y+2*r(),1.4+4.4*r()],.2,pick(metal,r),iron,.28)
 }
 // Retain and expose parts of the frame, rather than drawing a solid wall
 // around the void. The structural grid is indicative at this resolution.
 for(let x=-38.86;x<=7.2;x+=9.144)for(let y=46.25;y<98;y+=9.144){
  if(test(voids[0],x,y))continue;
  steel.box(x,y,16,.43,.43,32,0x574c46,iron);
  for(let z=4;z<32;z+=4)steel.box(x,y,z-.29,.66,.66,.46,0x493b34,iron)
 }
 for(let j=1;j<8;j++){
  const z=levels[j];
  for(let k=0;k<14;k++){
   const [x,y]=rims[j][Math.floor(r()*rims[j].length)];
   const a=[x,y,z],b=[x+3.8*(r()-.5),y+4.2*(r()-.5),z-1-r()*4.2];
   steel.rod(a,b,.09+r()*.18,pick(metal,r),iron,.14);
   if(r()>.5)steel.rod(b,add(b,[r()*1.52,-r()*.74,-r()*.37]),.07,0x6d5842,iron)
  }
 }
 // Cross-braced facade fragments lodged on the inner edges.
 for(const [a,b] of [[[-35,68,23],[-25,64,-9]],[[2,59,19],[-15,63,-10]],[[-12,80,27],[-18,78,6]]]){
  for(let j=0;j<4;j++){
   const d=[1.02*j,.32*j,0];
   steel.rod(add(a,d),add(b,d),.23,0x786451,iron,.31);
   if(j<3)for(let f=.1;f<.97;f+=.15){
    const p=add(left(a,b,f),d);steel.rod(p,add(p,[1.06,.32,0]),.21,0x6b564a,iron,.52)
   }
  }
 }
 garage(inside,r);
 joint(inside,-.22);
 const open=make(shell,'WTC 6 · open floor decks',[0,0,1,1]);
 const rim=make(steel,'WTC 6 · exposed framing',[0,0,1,1]);
 const below=make(inside,'WTC 6 · garage and broken slab edges');
 // Temporary intact centres descend in sequence. The timing between roof
 // impact and the last basement edge is illustrative and fully seekable.
 for(let j=0;j<levels.length;j++){
  const z=levels[j],fill=new Batch();
  sheet(fill,rims[j],[],z,j===0?0x9c9c9a:0x736855,j===0?roof:deck);
  if(j<8)sheet(fill,east,[],z,0x877f73,dust);
  closures.push(make(fill,'WTC 6 · moving slab '+j))
 }
 parts.push((t,o)=>{
  const dt=t-C1,post=dt>=start;
  full.visible=o.city&&!post;
  open.visible=o.city&&post;rim.visible=o.city&&post;
  below.visible=o.city&&post;
  const front=32-(32-bed)*smooth(start,finish,dt);
  closures.forEach((mesh,j)=>{
   const dst=Math.min(levels[j],front);
   mesh.visible=o.city&&post&&dst>bed+.15&&(j===0||front>levels[j]-.01);
   if(mesh.visible)mesh.position.z=dst-levels[j]
  })
 })
}
const views={
 roof:[-14,67,10,180,78,83,42],
 edge:[-17,66,9,151,61,56,60],
 garage:[-18,74,-7.2,0,-9.2,18.5,70],
 up:[-18,61.71655435087718,0.92,0,-32,31.479419997979146,78],
 joint:[4.25,70.56,-6.9048,225,2,2.8,56]
};
function camera(name,aspect){
 const v=views[name].slice();
 // Keep the camera body on the garage side of the edge in portrait.
 const k=max(1,1.02/aspect);
 if(!['roof','edge'].includes(name))v[5]/=k;
 return v
}
U.customs={install,views,camera,footprint,rims,voids,test,levels,bedAt,floorAt,surface,start,finish};
})(SiteStudy);
