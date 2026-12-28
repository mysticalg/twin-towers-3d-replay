/* Post-collapse district. Coordinates are metres in the original plan.
   Masks follow FEMA 403 chs 3–6, the NOAA 23 Sep aerial and perimeter
   photographs. All heights, boundaries, motion and loose steel are
   schematic. A later photograph cannot recover the piles at 10:29. */
((U)=>{
'use strict';
const {S,H,C1,C2,E7,Batch,smooth,gen,random,mix,add,unit,scale,cross}=U;
const {abs,hypot,cos,sin,exp,min,max,ceil,floor,PI}=Math;
const groundTag=[28,0,0,0],dust=[29,0,0,0],iron=[30,0,0,0],glass=[31,0,0,0];
const seven=[80.6,187.2,-19.2,188.8,-5.2,144,70.2,142.6];
const channel=[-46,60,-38,72,-36,86,-9,84,1,78,10,78,10,52,0,48,-13,45,-27,51,-33,59];
const edge=[0,C1,C2,0,0,0,0,E7];
const tops={1:[],2:[],7:[]};
const grey=[0x8f867a,0xa49684,0x7f7a72,0x847970,0xb7a993,0x82796e];
const rust=[0x755243,0x745d4d,0x5f5249,0x866350,0x6c6055,0x4c4540];
const steel=[0xb0aaa2,0x877b70,0x8d8279,0xb8ab99,0x786e62,0xb8b0a7];
function inside(poly,x,y){
 let yes=false;
 for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
  const x0=poly[i],y0=poly[i+1],x1=poly[j],y1=poly[j+1];
  if((y0>y)!==(y1>y)&&x<(x1-x0)*(y-y0)/(y1-y0)+x0)yes=!yes
 }
 return yes
}
const mixTime=(w,t)=>w===7?smooth(10.4,17.5,t-E7):smooth(9.1,17,t-edge[w]);
const limit=id=>id===5||id===6?C1+8.8:C2+8.1;
// FEMA 4-7. Blue regions, projected from the roof drawing only. The
// lower-level fire zone is hidden under the surviving roof.
function five(x,y){
 const u=60+(x-68)*(202/126),v=77+(99-y)*(153/89);
 return u<=84&&v>=141&&v<155||u>=112&&u<=155&&v>=98&&v<114||
  u>=126&&u<=141&&v>=110&&v<126||
  u>=97&&u<175&&v>=143&&v<163||u>111&&u<157&&v>=151&&v<=177||
  u>=174&&u<=199&&v>=158&&v<206||u>=180&&u<196&&v>=196&&v<229||
  u>=205&&u<225&&v>=177&&v<224
}
function six(x,y){
 return inside(channel,x,y)||((x-28)**2/41+(y-70)**2/295<1)
}
const stages=(id,h,x,y)=>{
 if(id===3){
  const a=y> -56?h:y> -62?53:y> -71?31:y> -111?23:y> -121?36:y> -129?52:64;
  const b=y< -126&&x<19?14:y< -116?9:3;
  return [a,b]
 }
 if(id===4){const a=y>=-57.25?h:y> -65?10:3;return [a,a]}
 if(id===5)return [h,five(x,y)?10:h];
 if(id===6)return [h,U.customs?U.customs.floorAt(x,y):six(x,y)?1.7:h];
 return [h,h]
};
const tileMaps={};
function heightAt(tile,t){
 const {id,h,a,b}=tile;
 return h+(a-h)*smooth(C2+8.1,C2+14.2,t)+(b-a)*smooth(C1+8.8,C1+15.8,t)
}
function at(id,h,t,x,y){
 if(id===8)return h*(1-smooth(8.6,14,t-C1));
 if(!Number.isFinite(x+y)||!tileMaps[id]||t<limit(id))return h;
 if(id===6&&U.customs&&tileMaps[id].get(x,y))return U.customs.surface(x,y,t);
  const row=tileMaps[id],i=row.get(x,y);
 if(i)return heightAt(i,t);
 const [a,b]=stages(id,h,x,y);return heightAt({id,h,a,b},t)
}
function topAt(x,y,t){
 let z=0;
 for(let w of [2,1,7]){
  const k=mixTime(w,t);if(k===0)continue;
  for(let test of tops[w])z=max(z,test(x,y)*k)
 }
 return z
}
function passes(boundaries,step){
 let sorted=[...new Set(boundaries)].sort((a,b)=>a-b),pts=[];
 let a=sorted[0];pts.push(a);
 for(let b of sorted.slice(1)){
  let n=ceil((b-a)/step);
  for(let j=1;j<=n;j++)pts.push(mix(a,b,j/n));
  a=b
 }
 return pts
}

// Each cell has a full-height roof and two target heights. A single
// transform drives its geometry and the replay's surface queries.
function divide(id,h,poly){
 const hotel=id===3,xs=passes(poly.filter((_,i)=>!(i%2)),3.36);
 const ys=passes([...poly.filter((_,i)=>i%2),...(hotel?[-56,-62,-71,-111,-116,-121,-126,-129]:id===4?[-57.25,-65]:[])],3.36);
 const rows=[],all=[];
 function slice(y){
  let ends=[];
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
   let a=poly[j+1],b=poly[i+1];if(a===b||y<min(a,b)||y>max(a,b))continue;
   ends.push(mix(poly[j],poly[i],(y-a)/(b-a)))
  }
  return [min(...ends),max(...ends)]
 }
 const n=6;
 for(let j=0;j<ys.length-1;j++){
  let lo=ys[j],hi=ys[j+1],y=(hi+lo)*.5,row=[];rows.push(row);
  const line=y=>{let [u,v]=slice(y);return Array.from({length:n+1},(_,k)=>mix(u,v,k/n))};
  let l=hotel?line(lo):xs,r=hotel?line(hi):xs;
  for(let i=0;i<l.length-1;i++){
   const x=(l[i]+l[i+1]+r[i]+r[i+1])*.25;
   if(!hotel&&!inside(poly,x,y)){row.push(null);continue}
   let [a,b]=stages(id,h,x,y),p=[[l[i],lo],[l[i+1],lo],[r[i+1],hi],[r[i],hi]];
   let cell={id,h,i,j,p,x,y,a,b};row.push(cell);all.push(cell)
  }
 }
 const index=(xs,x)=>{
  let lo=0,hi=xs.length-1;
  while(hi-lo>1){let k=(hi+lo)>>1;if(xs[k]>x)hi=k;else lo=k}
  return lo
 };
 function get(x,y){
  if(x<xs[0]||x>xs.at(-1)||y<ys[0]||y>ys.at(-1))return;
  let j=index(ys,y);
  if(hotel){
   let [l,r]=slice(y);if(x<l||x>r)return;
   return rows[j][min(n-1,floor(n*(x-l)/(r-l)))]
  }
  return rows[j][index(xs,x)]
 }
 for(let c of all){
  const {i,j}=c;
  c.near=[rows[j-1]?.[i],rows[j][i+1],rows[j+1]?.[i],rows[j][i-1]]
 }
 return {rows,all,get}
}
for(let [id,h,rings] of S.low)if(id>=3&&id<=6)tileMaps[id]=divide(id,h,rings[0]);
const pick=(arr,r)=>arr[floor(r()*arr.length)];
function brokenLow(id,h,poly,make,parts){
 const rng=gen(8101+id*12977),batch=new Map(),crumbs=new Batch(),shell=new Batch(),firstBreak=new Batch();
 const color=id===3?0xc1bcb6:0x757a7d,clad=[21,0,id,h],roof=[22,0,0,0];
 const stages=tileMaps[id], roofTop=id===3?0xaba69e:0xa8a6a1;
 U.polygon(shell,poly,h,color,clad,-2,0x9c9c9a);
 let original=make(shell,'WTC '+id+' · before damage');
 for(let t of stages.all){
  let {a,b,p,x,y}=t;
  const key=a*200+b;
  if(!batch.has(key))batch.set(key,[new Batch(),t]);
  const mesh=batch.get(key)[0],keep=b===h;
  const ring=p.map(q=>[...q,h]);
  let rgb=keep?roofTop:id===6?pick([0x382e27,0x42362e,0x2e2a26],rng):pick(grey,rng);
  mesh.face(...ring,rgb,keep?roof:dust);
  for(let s=0;s<4;s++){
   const v=t.near[s],perimeter=!v;
   if(v&&v.a>=a&&v.b>=b)continue;
   const p0=ring[s],p1=ring[(s+1)%4],low=perimeter?-1.6:0;
   mesh.face(p1,p0,[p0[0],p0[1],low],[p1[0],p1[1],low],
    perimeter?color:pick([0x43362f,0x372e28,0x58483e,0x463f38],rng),perimeter?clad:iron);
   if(id===3&&v&&v.a<a-2){
    // Exposed bays at the edges of the initial break in the hotel.
    let d=unit([p1[0]-p0[0],p1[1]-p0[1],0]);
    const pt=(u,z,q=0)=>[mix(p0[0],p1[0],u)+q*d[1],mix(p0[1],p1[1],u)-q*d[0],z];
    firstBreak.rod(pt(.23,v.a),pt(.26,a+1.48*rng(),.53),.23,pick(steel,rng),iron,.42);
    for(let z=a-.22;z>v.a;z-=3.12){
     firstBreak.rod(pt(-.15,z,.18),pt(1.22,z-.31,.13),.33,pick(grey,rng),iron,.34);
     firstBreak.rod(pt(.66,z,.44),pt(.53,z-1.57*rng(),rng()*3.54),.18,pick(rust,rng),iron,.16)
    }
   }
   if(v&&v.b<b-2){
    const dx=p1[0]-p0[0],dy=p1[1]-p0[1],w=hypot(dx,dy);
    if(w<.1)continue;
    const nx=dy/w,ny=-dx/w,edge=(d,z,q)=>[p0[0]+dx*d+nx*q,p0[1]+dy*d+ny*q,z];
    let stride=id===6?4:3.82;
    for(let z=b-.14;z>v.b+1;z-=stride){
     let reach=.33+1.9*rng();
     crumbs.rod(edge(0,z,.14),edge(1,z-.08,.14),.23,pick(steel,rng),iron,.32);
     if(rng()>.41)crumbs.rod(edge(.5,z,.14),edge(rng(),z-.9*rng(),reach),.15,pick(rust,rng),iron,.23)
    }
    if(rng()>.32)crumbs.rod(edge(.1,v.b,.11),edge(.06,b+rng(),.31),.29,pick(rust,rng),iron);
   }
  }
  if(id===3&&a<h){
   const z=Math.max(3,a-.06);
   if(rng()>.42)firstBreak.rod([x,y,z],[x+4.2*(rng()-.5),y+6*(rng()-.5),z+4.4*rng()],.39,pick(steel,rng),iron,.76);
   firstBreak.cuboid([x,y,z+.27],[2.76+2.5*rng(),.8*rng(),2.44*(rng()-.5)],[-.81*rng(),1.67+1.35*rng(),rng()-.5],[.13,.1,.68+rng()],pick(grey,rng),dust);
   if(rng()<.103)twistedPanel(firstBreak,[x,y,z+1.65],1.89*rng(),3,5.89+8*rng(),rng()-.5,rng,false)
  }
  if(keep&&(id===5||id===6||id===4)){
   const near=t.near.some(v=>v?.b<h);
   const strength=near?.99:id===5?.61:id===6?.42:.76;
   if(rng()<strength){
    const scale=near?1.65:1,rail=3.57*rng(),d=scale*(1+rng()*5.1);
    for(let n=0;n<3;n++){
     let px=x+2.6*rng()-1.3,py=y+2.6*rng()-1.3,ang=rail+.33*rng();
     crumbs.rod([px,py,h+.04],[px+cos(ang)*d,py+sin(ang)*d,h+scale*.68*rng()],.081+.21*rng(),pick(steel,rng),iron,.089+.17*rng())
    }
    if(near){
     crumbs.cuboid([x,y,h+.3],[2*rng()+.72,.64,rng()-.4],[-.9,1.36+1.72*rng(),rng()-.4],[.1,.13,.74],pick(grey,rng),dust);
     if(rng()<.31)crumbs.rod([x,y,h-.35],[x+2*rng(),y+.84*rng(),h+1.12+4.7*rng()],.27,pick(rust,rng),iron)
    }
   }
  }
  if(!keep){
   const deep=id===6||id===5;
   const steelLength=deep?3.4:5.7;
   for(let f=0;f<(deep?2:1);f++){
    let u=.28*(rng()-.5),a=rng()*2*PI,l=steelLength*rng();
    crumbs.rod([x-.6*cos(a),y-.6*sin(a),b+.08],[x+l*cos(a),y+l*sin(a),b+.19+rng()*2.18],.13,deep?pick(rust,rng):pick(steel,rng),iron,.34+u)
   }
   if((deep?rng()<.075:rng()<.054)&&b<h-6)
    crumbs.rod([x,y,b],[x+rng()*2-.83,y+rng()-.5,b+2+7*rng()],.39,0x5d4b3b,iron);
  }else if(rng()<.12){
   let r=rng();
   crumbs.rod([x-1.7,y-.7,h+.09],[x+r*3.8,y+1.65,h+.25],.095,pick(steel,rng),iron,.28)
  }
 }
 const initial=id===3?make(firstBreak,'WTC 3 · initial breach',[0,1,0,0]):null;
 const tiles=[...batch.values()].map(([m,t])=>[make(m,'WTC '+id+' · roof profile',[1,t.a/t.h,t.b/t.h,t.b/t.h]),t]);
 const debris=make(crumbs,'WTC '+id+' · exposed bays',[0,id===4?1:0,1,1]);
 parts.push((t,o)=>{
  let seen=o.city&&t>=limit(id);
  original.visible=o.city&&!seen;
  for(let [mesh,cell]of tiles){
   mesh.visible=seen;
   if(seen)mesh.scale.z=heightAt(cell,t)/h
  }
  if(initial){
   initial.visible=seen&&t>C2+13.51&&t<C1+14.9;
   if(initial.visible)initial.scale.z=(1.-.84*smooth(C1+8.8,C1+15.8,t))*(1.+.037*(1.-smooth(C2+13.5,C2+15.34,t)))
  }
  let dt=t-(id===4?C2:C1);
  debris.visible=seen&&dt>13.67;
  if(debris.visible)debris.scale.z=.995+.005*smooth(13.67,16.8,dt)
 })
}

// 130 Liberty. FEMA 403 ch. 6 uses elevator numbers (there is no 13).
// Edges of floor openings follow fig. 6-5. Their torn edges, assumed
// arrival time and the inclinations of the embedded steel are estimates.
const bankZ=f=>28.1+3.7084*(f-6-(f>=14?1:0));
function bank(make,parts,h=170.69){
 const covers=new Batch(),plug=new Batch(),lips=[],paths=U.steelRoutes;
 const closed=new Batch(),opened=new Batch(),tag=[21,0,130,h],rgb=0x545c60;
 const y=-183.2,x=74,R=129.8,back=-239,r=gen(21711);
 U.polygon(closed,[x,back,R,back,R,y,x,y],h,rgb,tag,-2,0x999996);
 const wall=(l,u,z1,z2,at=y,c=rgb,t=tag)=>opened.face([u,at,z1],[l,at,z1],[l,at,z2],[u,at,z2],c,t);
 wall(x,R,-1,h,back);
 for(let l of [x,R])opened.face([l,y,-2],[l,back,-2],[l,back,h],[l,y,h],rgb,tag);
 opened.face([x,back,h],[R,back,h],[R,y,h],[x,y,h],0x999996,[22,0,0,0]);
 wall(x,R,-1,bankZ(8));
 const interior=0x27231f;
 // Separate, much smaller penetration into the edge of the 29th
 // floor. The bottom of B4 is caught at the slab edge, not left in air.
 const slab=bankZ(29),left=93.64,right=96.34,up=slab+1.93;
 wall(x,R,bankZ(24),slab-.48);wall(x,R,up,h);
 wall(x,left,slab-.48,up);wall(right,R,slab-.48,up);
 wall(left,right,slab-.48,up,y-1.69,interior,iron);
 for(let j=0;j<6;j++){
  const u=left+.45*j,d=[.09,.21,.64,.53,.25,.15][j];
  opened.box(u+.23,y-.77-.5*d,slab-.24,.47,1.54-d,.35,0x796f61,iron);
  opened.rod([u,y,up],[u+.32,y+.21-d,up-.18-.74*d],.075,0x988e82,iron,.17);
  opened.rod([u,y-d,slab-.19],[u+.35,y+d,slab-.36-1.05*d],.11,0x776857,iron,.12)
 }
 for(const a of [left,right])opened.rod([a,y-1.44,slab-.14],[a,y+.24,slab-.32],.18,0x674939,iron,.27);
 for(let f=8;f<=23;f++){
  if(f===13)continue;
  let base=bankZ(f),top=bankZ(f===12?14:f+1),mid=(base+top)*.5;
  let narrow=f>=19,deeper=f>=11&&f<16;
  let l=(deeper?86:90)+.68*(r()-.5),u=(narrow?98:106)+.64*(r()-.5);
  let depth=(f===8?1:f===23?2:deeper?12.7:f<19?8.1:5.4)*(.83+.27*r());
  wall(x,l,base,top);wall(u,R,base,top);
  // Lower bays remain covered until the leading edge passes them.
  covers.face([u,y+.01,base],[l,y+.01,base],[l,y+.01,top],[u,y+.01,top],rgb,tag);
  lips.push({until:paths?.lineOfImpact(f)??10.93,count:covers.idx.length});
  wall(l,u,base,top,y-depth,interior,iron);
  for(let i of [l,u]){
   opened.face([i,y,base],[i,y-depth,base],[i,y-depth,top],[i,y,top],0x382e28,iron);
   opened.rod([i,y,base],[i,y-.3,top],.24,0x584637,iron,.46);
   opened.rod([i,y,base],[i+(i===l?1:-1)*3*r(),y+.62*r(),base-.9*r()],.28,0x907868,iron,.13)
  }
  const jag=(f===8?.16:r()*1.67);
  opened.face([l,y-depth-1,base],[u,y-depth-1,base],[u,y-depth+jag,base-.46*r()],[l,y-depth+jag,base],0x908379,iron);
  if(f===8||f===23){
   opened.face([l,y,base],[u,y,base],[u,y-depth,base],[l,y-depth,base],0x62584c,iron)
  }
  if(f>=16&&f<19)opened.rod([98.3,y-1.24,base],[98.3,y-1.24,top],.51,0x6a5748,iron);
  for(let b=0;b<4;b++){
   let a=mix(l,u,r());
   opened.rod([a,y-depth,base],[a+1.8*r()-1,y-depth*r(),base-1.55*r()],.11,pick(rust,r),iron,.18)
  }
  for(let i=0;i<20;i++){
   const col=x+.23+i*2.75;
   if(col+2.44>l&&col<u||r()>(col<106?.89:.35))continue;
   wall(col,col+2.42,base+.66,top-.38,y+.065,pick([0x292a29,0x303131,0x3d3c38,0x423e39],r),glass);
   if(r()<.24)opened.rod([col,y+.081,top-.38],[col+1.5,y+.7,mid],.094,0x9c9488,iron)
  }
 }
 lips.reverse(); // Highest intact floor first, including every lower face.
 // The hanging assembly and the separate upper column now arrive from
 // WTC 2. The rubble behind the lower assembly gathers on the eighth floor.
 const z=bankZ(8);
 for(let i=0;i<42;i++){
  const u=90.4+14.69*r(),d=.21-2.76*r();
  plug.rod([u,d,0],[u+2.11*r()-1,d+.94*r(),.62+r()*5.69],.33,pick(rust,r),iron,.46)
 }
 const full=make(closed,'130 Liberty · intact',[1,1,1,1]),split=make(opened,'130 Liberty · north wall opening');
 const skin=make(covers,'130 Liberty · intact lower bays'),sill=make(plug,'130 Liberty · floor 8 deposit');
 sill.position.set(0,y,z);
 parts.push((t,o)=>{
  const d=t-C2,hit=d>=(paths?.byID.B4.at??10.54);
  full.visible=o.city&&!hit;split.visible=o.city&&hit;
  const intact=split.visible?lips.find(row=>d<row.until)?.count||0:0;
  skin.visible=intact>0;
  if(intact)skin.geometry.setDrawRange(0,intact);
  const k=smooth(lips.at(-1).until-.14,lips.at(-1).until+.74,d);
  sill.visible=o.city&&k>0;
  if(sill.visible)sill.scale.z=k
 })
}

// Nonuniform profiles in plan. Local maxima below are illustrative
// dimensions, not recovered September 11 survey elevations. Catch the
// broken apron, raised edges and depressions beneath the standing frames.
const profiles={
 1:{limit:[-100,-117,144,91],step:2.8,
    ridges:[[3,-4,44,39,11.9],[-23,13,20,24,7],[-5,-27,32,19,9],[22,8,20,26,6],
      [44,-20,20,22,8.5],[41,-41,23,43,6],[7,-48,24,20,8],[76,-1,36,55,4.8],
      [-53,8,31,22,4.1],[-17,0,15,12,-6],[-2,9,18,16,-5],[0,47,25,14,3.9]]},
 2:{limit:[-61,-184,220,14],step:2.86,
    ridges:[[74,-99,58,42,11.4],[46,-128,26,21,7.6],[96,-94,31,26,8.7],
     [45,-89,28,32,5.9],[61,-86,14,15,-4.9],[10,-113,29,21,6.9],
     [62,-131,30,13,6.2],[32,-51,37,30,5.2],[112,-119,25,20,5.7],
     [138,-94,33,21,4.9],[171,-99,35,26,5.3],[123,-75,21,28,5.7],
     [88,-156,14,23,3.7],[-11,-72,28,30,3.2]]},
 7:{limit:[-57,95,108,214],step:2.62,
    ridges:[[21,164,36,27,13.1],[54,171,25,23,11.7],[5,164,27,19,7.37],
     [50,145,24,14,5.4],[-12,151,14,24,6.56],[32,131,30,21,6.9],
     [32,174,9,22,-5.2],[59,182,24,15,4.63],[10,192,24,9,2.6]]}
};
function hill(w){
 const d=profiles[w],s=d.step,[x0,y0,x1,y1]=d.limit,cols=ceil((x1-x0)/s),rows=ceil((y1-y0)/s);
 const data=new Float32Array((cols+1)*(rows+1)),stride=cols+1,rng=gen(26149*w);
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  let x=x0+i*s,y=y0+j*s,z=0;
  for(let [cx,cy,wx,wy,peak]of d.ridges){
   let q=((x-cx)/wx)**2+((y-cy)/wy)**2;
   if(q<5)z+=peak*exp(-q)
  }
  z*=smooth(0,3,min(i,cols-i,j,rows-j));
  if(w===1&&y>28)z*=1-smooth(28,48,y);
  if(w===7){
   const gate=smooth(-44,-16,x)*smooth(96,126,y)*(1-smooth(77,98,x))*(1-smooth(184,202,y));
   z*=gate;
  }
  if(w===2&&y< -139)z*=smooth(-178,-140,y);
  z-=.48;
  if(z>0)z+=smooth(.0,4.,z)*(sin(.23*x+.079*y)*.93+.85*cos(.28*y-.12*x)+2.53*(rng()-.5));
  z+=smooth(0,1,z+.34)*(sin(.1*x+.14*y)+cos(.181*x-.025*y)+1.33*(rng()-.5));
  data[i+j*stride]=max(0,z)
 }
 const point=(i,j)=>[x0+s*i,y0+s*j,data[i+j*stride]];
 // Use the visible triangles themselves during walk and figure placement.
 function height(x,y){
  const u=(x-x0)/s,v=(y-y0)/s,i=floor(u),j=floor(v);if(i<0||i>=cols||j<0||j>=rows)return 0;
  let k=i+j*stride,a=u-i,b=v-j;
  return a>=b?(1-a)*data[k]+(a-b)*data[k+1]+b*data[k+stride+1]:
   (1-b)*data[k]+(b-a)*data[k+stride]+a*data[k+stride+1]
 }
 tops[w].push(height);
 return {cols,rows,point,height}
}
const piles={1:hill(1),2:hill(2),7:hill(7)};
const rimPlans={
 1:[
  // North wall above the south edge of the Customs House.
  {p:[-25.4,H],d:[1,0],lean:.112,a:[14,22,29,33,29,25,27,30,28,36,39,44,49,51]},
  {p:[-H,-14],d:[0,1],lean:.29,a:[18,19,31,35,26,24,31,25]},
  {p:[H,16.1],d:[0,-1],lean:.22,a:[36,29,30,25,19,15]}
 ],
 2:[
  {p:[98.6,-95.5],d:[0,-1],lean:.104,a:[17,21,27,27,24,26,31,19,16,24,22]},
  {p:[87.8,-135.7],d:[-1,0],lean:.25,a:[18,22,30,34,36,26,22,25,29,36,30,25,19]},
  {p:[35,-121.8],d:[0,1],lean:.19,a:[20,25,21,18]}
 ]
};
function wallRemains(w,b,r){
 for(let {p,d,a,lean}of rimPlans[w]){
  const n=[-d[1],d[0]],length=a.length*3.048;
  const place=(v,z,h=0)=>{
   let s=h+max(0,z-7)*(lean+.049*cos(.3*v))+.23*sin(.38*v)*min(z/14,1);
   return [p[0]+d[0]*v+n[0]*s,p[1]+d[1]*v+n[1]*s,z]
  };
  for(let i=0;i<a.length;i++){
   const v=(i+.5)*3.048,c=pick(steel,r);
   b.rod(place(v,0),place(v,8.07),.83,c,iron,.75);
   for(let j=-1;j<=1;j++){
    const u=v+1.016*j;
    b.rod(place(v,7.85),place(u,14.93),.46,c,iron,.55);
    const stop=a[i]+(r()-.46)*4.3;
    let z=14.85,h=0;
    while(z<stop){
     const next=min(z+7.32,stop),shift=next===stop?.8*(r()-.5):.06*(r()-.5);
     b.rod(place(u,z,h),place(u,next,shift),.347,r()<.43?c:pick(steel,r),iron,.4);
     z=next;h=shift
    }
   }
   for(let z=15.16;z<=a[i]-.56;z+=3.66){
    if(r()<.066&&z>23)continue;
    const left=max(0,v-1.53),right=min(v+1.53,length);
    const low=place(left,z-.57,.028),high=place(right,z-.57,.028);
    b.face(low,high,place(right,z+.5),place(left,z+.5),pick(rust,r),iron);
    if(r()>.34)b.rod(place(left,z+.51,.047),place(right,z+.51,.047),.12,c,iron,.13)
   }
  }
 }
}

function twistedPanel(b,p,ang,width,length,pitch,r,seven){
 const turn=PI*.5+ang,tip=sin(pitch),k=cos(pitch);
 const axis=[cos(ang)*k,sin(ang)*k,tip],side=[cos(turn),sin(turn),0],norm=unit(cross(axis,side));
 const bend=(r()-.5)*.11,torsion=(r()-.5)*.19;
 const pt=(u,v)=>add(add(add(p,axis,v),side,u),norm,bend*v+u*v*torsion*.54);
 const bay=seven?2.72:1.016;
 for(let i=0;i<=width;i++){
  const u=bay*(i-width*.5),top=.5*length*(1-.28*r()**3),bottom=-.5*length*(1-.32*r());
  const rgb=r()<.44?pick(steel,r):pick(rust,r);
  b.rod(pt(u,bottom),pt(u,top),seven?.43:.32,rgb,iron,.44);
  if(i===width)continue;
  for(let j=-.41*length;j<top;j+=3.68){
   const a=pt(u,j),c=pt(u+bay,j);
   if(r()>.11)b.face(a,c,pt(u+bay,j+.76),pt(u,j+.76),pick(rust,r),iron)
  }
 }
}
function heap(w,make){
 const b=new Batch(),r=gen(72249+w*11),terrain=piles[w],{point,height,rows,cols}=terrain;
 const fragments=new Batch();
 const granite=[0x948779,0x9b8f81,0x898276,0x988e7e,0x807b71,0xa4998a];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  let a=point(i,j),q=point(i+1,j),p=point(i+1,j+1),u=point(i,j+1);
  if(max(a[2],p[2],q[2],u[2])<.024)continue;
  b.tri(a,q,p,pick(granite,r),dust);b.tri(p,u,a,pick(granite,r),dust);
  const x=mix(a[0],p[0],r()),y=mix(a[1],p[1],r()),z=height(x,y);
  if(z<.2)continue;
  const hot=smooth(.2,8,z),ang=PI*(.24*r()+.5*floor(r()*2)-.12)+.586*sin(.11*x+.046*y);
  if(r()<.11+.33*hot){
   const size=.77+2.39*r()+r()**6*6.8;
   fragments.rod([x,y,z-.16],[x+cos(ang)*size,y+sin(ang)*size,z+r()*1.86],.18+(.48*r()**3),
    r()>.45?pick(steel,r):pick(rust,r),iron,.134+.5*r())
  }
  if(r()<.14+.129*hot){
   const fall=.5+2*r(),v=[fall*cos(ang),fall*sin(ang),r()*.79];
   let side=unit([-sin(ang),cos(ang),r()-.48]),h=.2+1.21*r();
   fragments.cuboid([x,y,z+.19],v,scale(side,1.8*r()+.4),scale(unit(cross(v,side)),h),pick(grey,r),dust)
  }
  if(r()<.054*hot){
   twistedPanel(fragments,[x,y,z+.82],ang,2+floor(3*r()),5+13*r(),1.33*(r()-.5),r,w===7)
  }
 }
 if(w!==7)wallRemains(w,fragments,r);
 // In the later aerial two broad gridded fragments traverse the eastern
 // and western shoulders of the WTC 7 pile. Treat them as visual guides.
 const sheets=U.steelRoutes&&w!==7?[]:w===1?[[-44,20,-.35,9,29,-.43],[23,29,.21,10,37,-.24],[54,11,-.31,7,24,.18],[-32,-32,-1,9,21,-.58]]:
  w===2?[[46,-103,.44,12,22,.24],[108,-88,-.33,8,32,-.19],[28,-133,.51,11,26,-.38],[129,-99,.29,10,22,-.11],[40,-64,-.92,7,30,.24]]:
  [[-11,160,.72,6,24,.38],[62,163,-.5,7,28,-.34],[15,146,.24,6,22,.22]];
 for(let [x,y,a,n,h,l]of sheets)twistedPanel(fragments,[x,y,height(x,y)+.83],a,n,h,l,r,w===7);
 const state=[0,w===2?1:0,w===7?0:1,1];
 return [make(b,'WTC '+w+' · deposit field',state),make(fragments,'WTC '+w+' · perimeter and scattered steel',state)]
}
function install(ctx,material){
 const parts=[],bands={},occlusion=U.siteOcclusion(material);
 const make=(batch,title,stages)=>{
  let mesh=batch.mesh(material);if(stages)occlusion.bake(mesh,stages);
  mesh.name=title;mesh.visible=false;ctx.scene.add(mesh);return mesh
 };
 for(let [id,h,footprints] of S.low){
  if(id===6&&U.customs)U.customs.install(ctx,make,parts);
  else if(tileMaps[id])brokenLow(id,h,footprints[0],make,parts);
  else if(id===130)bank(make,parts,h)
 }
 return function update(t,o){
  for(let part of parts)part(t,o);
  for(let w of [1,2,7]){
   let k=mixTime(w,t),on=k>0&&(w===7?o.seven&&!o.isolate:o.towers);
   if(on&&!bands[w])bands[w]=heap(w,make);
   if(bands[w])for(let mesh of bands[w]){
    mesh.visible=on;if(on)mesh.scale.z=max(.0001,k)
   }
  }
  occlusion.update(t)
 }
}
function surface(x,y,t){
 if(U.customs&&tileMaps[6].get(x,y))return U.customs.surface(x,y,t);
 let z=topAt(x,y,t);
 for(let id=3;id<=6;id++){
  let cell=tileMaps[id].get(x,y);if(cell)z=max(z,heightAt(cell,t))
 }
 return z
}
U.groundStudy={at,topAt,install,surface,heap,bankZ,tileMaps,piles,seven,inside,mixTime};
})(SiteStudy);
