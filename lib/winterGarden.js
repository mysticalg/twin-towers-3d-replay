/* Winter Garden and 3 WFC, on the existing model grid. Dimensions and
   observation limits in docs/steel-routes.html. The glass is all geometry. */
((U)=>{
'use strict';
const {T,Batch,gen,clamp,mix,smooth,C1,steelRoutes:R}=U;
const {PI,abs,sin,cos,max,min,hypot,sqrt}=Math;
const cy=6.72,ribs=[[-242.1,-231.9,13.9,5],[-231.9,-215.8,16.76,8],[-215.8,-201.4,14.36,7],[-201.4,-187.4,11.93,7]];
const steel=[29,0,0,0],teal=0x4d7676,cream=0xa9b8ae;
const z20=f=>R.wfcZ(f);
const footprint=[-242.1,-21,-177,-10,-166,-5,-159,3,-159,23,-167,29,-203,33,-242.1,33];
const tower=[-246,38.1,-185,38.1,-177.3,28,-168.8,28.7,-164.1,36.5,-169,108,-246,108];
function damageClock(t){
 const {F20,F17,GS}=R.byID;
 const h=R.center(F20,t)[2];
 return [t<F20.at?110:max(z20(17),h-4.1-6.08*smooth(F20.at+.2,F20.stop,t)),
  smooth(GS.at,GS.stop,t),smooth(F17.at,F17.stop,t),t]
}
function install(ctx,blocks){
 R.prepare();
 const {WG,GE,GS,GN}=R.byID,r=gen(397011);
 const b=new Batch(),node=[];
 // A single draw call for the glass, truss ribs, galleries and partially
 // collapsed extension. Vertex endpoints and their clock are immutable.
 function move(at,fn){
  while(node.length/4<b.pos.length/3){
   const j=3*node.length/4,x=b.pos[j],y=b.pos[j+1],z=b.pos[j+2];
   const p=fn?fn(x,y,z):[x,y,z];
   node.push(p[0],p[1],p[2],at||0)
  }
 }
 const bar=(a,c,w=.116,ink=teal,d=w)=>b.rod(a,c,w,ink,steel,d);
 const box=(x,y,z,l,w,h,c)=>b.box(x,y,z,l,w,h,c,steel);
 // Retain both western bays. Open the smaller south hole under WG and the
 // larger neighbouring north hole under GN. These are local roof
 // coordinates, independent of camera, viewing direction and frame rate.
 const hole=(x,y,z)=>{
  if(x< -215.79||z<21)return 0;
  if(((x+206.6)/5.42)**2+((y+.12)/2.5)**2<1.13)return 1;
  if(((x+196.8)/5.9)**2+((y-13.79)/5.44)**2<1.25)return 2;
  return 0
 };
 function sheet(a,c,d,f,colour,seed){
  const x=(a[0]+d[0])/2,y=(a[1]+d[1])/2,z=(a[2]+d[2])/2;
  const h=hole(x,y,z),m=x> -211&&seed<(x> -187.5?.25:.045);
  const at=(h===1?WG:h===2?GN:GE).at;
  const tag=[42,.28+.55*seed,0,0];
  if(h){
   // A perimeter shard stays on its mullion. Larger fragments separate
   // into the atrium. These triangles tessellate one pane before contact.
   // Use a private sequence so the rest of the site keeps its exact shape.
   const corners=[a,c,d,f],jag=gen(118027+Math.round(x*7+y*31+z*137));
   const along=(a,b,u)=>a.map((v,j)=>mix(v,b[j],u));
   const ctr=along(along(a,d,.24+.52*jag()),along(c,f,.28+.46*jag()),.6);
   const cx=h===1?-206.6:-196.8,sy=h===1?-.12:13.79;
   const kick=(x-cx)*.09,side=(y-sy)*.065;
   const down=(x,y,z)=>{
    const angle=.56+2.58*jag(),dx=x-cx,dy=y-sy;
    const xx=x+2*kick+jag()*2-1,yy=y+2*side+jag()*2-1,zz=6.32+.31*jag();
    move(at+.03+.014*hypot(dx,dy)+.08*jag(),(i,j,k)=>[
     xx+(i-x)*cos(angle)+(k-z)*sin(angle),yy+j-y,zz+.12*(k-z)-.1*(i-x)])
   };
   for(let j=0;j<4;j++){
    const u=corners[j],v=corners[(j+1)%4],mid=along(u,v,.15+.69*jag());
    const test=along(ctr,mid,1.68);
    if(hole(...test)){
     b.tri(u,v,ctr,colour,tag);down(x,y,z)
    }else{
     const tip=along(mid,ctr,.18+.53*jag());
     b.tri(u,v,tip,colour,tag);
     const z0=tip[2],length=hypot(tip[0]-mid[0],tip[1]-mid[1]);
     const dz=(.4+.55*jag())*length;
     move(at+.015,(i,j,k)=>Math.abs(k-z0)<.0001?[i+.13*kick,j+.07*side,k-dz]:[i,j,k]);
     b.tri(u,tip,ctr,colour,tag);down(x,y,z);
     b.tri(tip,v,ctr,colour,tag);down(x,y,z)
    }
   }
   // Consume the same sequence as a single falling pane.
   r();r();r();r();
   return
  }
  b.face(a,c,d,f,colour,tag);
  if(m){
   const xx=x+4*(r()-.5),yy=y+4*(r()-.5),zz=6.5+r()*.73;
   move(at+.19*r(),(i,j,k)=>[xx+.36*(i-x),yy+.24*(j-y),zz+.14*(k-z)])
  }else move()
 }
 // Steel-trussed semicircular barrel vault, west to east.
 for(const [u,v,radius,n] of ribs){
  const segments=26;
  const point=(i,k,inset=0)=>[mix(u,v,i/n),cy+(radius-inset)*cos(PI*k/segments),22.77+(radius-inset)*sin(PI*k/segments)];
  for(let i=0;i<=n;i++){
   const truss=i===0||i===n||i===Math.round(n/2);
   for(let j=0;j<segments;j++){
    const a=point(i,j),c=point(i,j+1),q=point(i+.5,j+.5);
    const h=hole(...q);
    const ink=truss?0x597878:0x557374;
    bar(a,c,truss?.216:.078,ink,truss?.254:.086);
    if(truss){
     const m=point(i,j,1.07),l=point(i,j+1,1.07);
     bar(m,l,.13,cream);bar(a,m,.078,cream);bar(j%2?a:c,j%2?l:m,.076,cream)
    }
    if(i<n)bar(a,point(i+1,j),.072,0x446369);
    if(h){
     const d=h===1?WG:GN;
     const sag=(h===1?2.63:5.87)*(.72+.58*r()),dev=1.37*(r()-.5);
     // Displace shared endpoints together. A rib can sag or split,
     // without disconnected bars materialising above the panel.
     move(d.at+.05*r(),(x,y,z)=>{
      const dx=h===1?(x+206.6)/6.5:(x+196.8)/7.2;
      const dy=h===1?(y+.12)/3.38:(y-13.79)/6.6;
      const k=smooth(.03,.59,1-dx*dx-dy*dy);
      return [x+k*(.32*sin(.71*y)+.16*dev),y-k*.23*cos(x),z-k*(.14*sag+(h===1?2.09:5.9))]
     })
    }else move();
    if(i<n){
     const v=r();sheet(a,point(i+1,j),point(i+1,j+1),c,v<.21?0x698b89:v<.76?0x769695:0x7f9a94,v)
    }
    if(i===0&&u===ribs[0][0]){
     const low=q=>[q[0],q[1],6.4];
     sheet(a,c,low(c),low(a),0x507275,1);bar(a,low(a),.106,teal)
    }else if(i===0){
     const p=ribs[ribs.findIndex(k=>k[0]===u)-1][2];
     sheet(a,c,point(i,j+1,radius-p),point(i,j,radius-p),0x416b6b,.56)
    }
   }
   for(const side of [-1,1]){
    const x=point(i,0)[0],y=cy+side*radius;
    bar([x,y,6.2],[x,y,22.86],truss?.42:.12,truss?cream:teal);
    if(i<n){
     const u=point(i+1,0)[0];
     sheet([x,y,6.2],[u,y,6.2],[u,y,22.78],[x,y,22.78],0x4e7478,1)
    }
   }
   move()
  }
 }
 // Smaller eastern half dome over the ceremonial staircase.
 const shell=(k,j)=>[-187.4+11.94*sin(k*PI/36)*sin(j*PI/22),
   cy+11.94*cos(k*PI/36)*sin(j*PI/22),22.77+11.94*cos(j*PI/22)];
 for(let k=0;k<36;k++)for(let j=0;j<11;j++){
  const a=shell(k,j),c=shell(k,j+1),d=shell(k+1,j+1),f=shell(k+1,j);
  bar(a,c,k%4?.081:.166,teal);bar(c,d,.103,teal);
  move();sheet(a,c,d,f,0x769897,r())
 }
 // Side galleries, stepped roofs and a broken stair landing. Separate the
 // tower fragments from the roof and bridge material in the pile.
 box(-208,cy,2.9,68,41,6.04,0x958875);
 box(-208,cy,6.05,68,40,.28,0x61564a);
 for(let j=0;j<19;j++)box(-177.38-j*.37,cy,6.32+j*.178,.41,12.6+j*.26,.18,0xc5b89d);
 for(let j=0;j<11;j++)for(const s of [-1,1]){
  const x=-238.31+6.15*j,a=cy+s*17.34,d=s===1?13.93:12.37-.6*j;
  const z=j<5?20.6:21.65;
  box(x,a+s*d*.5,z/2-1.14,6.16,d,z-.12,0x9a8b7c);
  box(x,a+s*d*.5,z-.67,6.16,d,.54,0xb4b1a6);
  bar([x,a,5.9],[x,a,z],.47,0x998b7f);
  for(let f=1;f<=4;f++){
   box(x,a,f*3.7+2.79,6.16,1.07,.32,cream);
   box(x,a,f*3.7+1.42,5.66,.67,2.49,0x2f4348)
  }
 }
 move();
 const deform=(x,y,z)=>{
  const breakage=smooth(-180.9,-160.2,x)*(.84+.11*sin(x*1.19-y*.27));
  return [x+breakage*1.23,y+sin(x+z)*.59*breakage,
    .6+(z-.6)*(1-breakage)+breakage*1.94*cos(y*.57+.19*x)]
 };
 for(let j=0;j<5;j++){
  const x=-175.6+j*3.68;
  for(let i=0;i<9;i++){
   const y=-4.4+i*4.06;
   for(let level=1;level<=5;level++){
    const h=level*4.13;
    box(x,y,h,3.63,4.03,.32,level===5?0x9b9d93:0x8b8173);
    bar([x-1.71,y-1.93,h-4.15],[x-1.71,y-1.93,h],.39,0x745746);
    bar([x-1.79,y-1.94,h-.37],[x+1.82,y-1.94,h-.37],.21,0x91614c,.49);
    if(j===4||i===0||i===8){
     const d=i===0||i===8;
     const p=d?[x,y+(i===0?-1:1)*1.97,h-2.03]:[x+1.83,y,h-2.03];
     box(...p,d?3.48:.14,d?.14:3.85,3.96,0x506c6d)
    }
    const slip=1.8*r()-1,dy=2.3*r()-1.35,mute=.44+.93*r();
    move(GE.at+.032*(4-j)+.036*(5-level)+.13*r(),(u,v,w)=>{
     const p=deform(u,v,w);
     return [p[0]+slip,p[1]+dy,p[2]*mute+slip*(v-y)+dy*(u-x)]
    })
   }
  }
 }
 // 3 WFC. Floors are approximate elevations in this site's datum.
 // Keep the adjacent slabs horizontal as they cantilever past the missing
 // southeast column. Remove only the corner cladding in the shader.
 for(let i=17;i<=26;i++){
  const start=b.pos.length/3;
  const z=z20(i),cut=5.65+1.12*r();
  box(-179,42.33,z+1.67,.21,8.34,3.64,0x2e2924);
  box(-175.6,45.92,z+1.67,7.05,.2,3.65,0x312f29);
  for(let k=0;k<6;k++){
   const width=6.63-r()*2.28-(i===20&&k<3?.55:0);
   box(-178.93+width*.5,38.91+1.14*k,z,width,1.14,.25,0x98897a)
  }
  bar([-178.68,38.58,z-.12],[-178.8+cut,38.69+r()*.71,z-.47*r()],.32,0x795846,.43);
  bar([-172.8,45.4,z-.12],[-173.3,39.12,z-.71*r()],.24,0x6e4939,.39);
  for(let j=0;j<5;j++){
   const x=-178+4.74*r(),y=38.47-.61*r();
   bar([x,y,z-.26],[x+3.34*r()-1.1,y-1.64*r(),z-.31-r()*3.18],.071+.12*r(),j<2?0xb6a696:0x745447)
  }
  for(let j=0;j<4;j++){
   const x=-178.44+1.37*j;
   box(x,38.38,z+.14,.58+r()*.74,.22,.23+r()*.47,0xb6b0a1)
  }
  const hit=R.byID.F20;
  const t=hit.at+hit.duration*(1-Math.sqrt(clamp((i-17)/9)));
  for(let j=0;j<8;j++){
   const side=j%2===1,x=side?-172.22:-177.7,y=side?43.5:38.01;
   const f=()=>r()-.5;
   const p=[x-.22+f()*.83,y+.24+.82*f(),z+r()*2.8];
   const l=[x+1.4*f()+.53,y+f()*.98-.88,z-.14];
   bar(p,l,.19,j%3===0?0xbcb4aa:0x5c392b,.17+1.06*r());
   bar(l,[l[0]-1.1*r(),l[1]+1.1*r(),l[2]-.81],.12,0x876d61)
  }
  for(let j=start;j<b.pos.length/3;j++)b.tag[4*j+1]=-t
 }
 move();
 // A broken setback. As the original extension folds down, the bridging
 // beams and the slabs at each level fold at different elevations.
 const oct=[[-185.7,38.2],[-184.8,34.2],[-177.3,28],[-168.8,28.7],[-164.1,36.5],[-166.18,44.6],[-172.3,44.6],[-172.3,38.2]];
 for(let f=2;f<10;f++){
  const z=f*4.02;
  for(let j=0;j<oct.length;j++){
   const a=oct[j],k=oct[(j+1)%oct.length],c=[-173.5,36.5,z];
   b.tri([...a,z],[...k,z],c,0x867869,steel);
   bar([...a,z],[...a,z+3.91],.4,0x795849);
   bar([...a,z],[...k,z],.33,0x986246,.49);
   move(GS.at+.057*(9-f)+.079*r(),(x,y,h)=>[x+.76*sin(z+x),y+sin(z*.8+y),min(8.02,h)+max(0,h-8)*(.21+.113*cos(x*.52+y*.34))+r()*.036])
  }
 }
 // The setback is open on two sides. The original survey mesh has no
 // internal return behind it. Add the bays that are exposed as it folds.
 for(let i=0;i<9;i++){
  const z=8.04+i*3.57;
  for(let j=0;j<6;j++){
   const x=-184.51+2.17*j;
   box(x,38.46,z+1.73,2.19,.37,3.57,0x81786c);
   if(r()>.29)box(x,38.25,z+1.63,1.34,.11,2.26,0x333536);
   else bar([x,38.24,z],[x+.8*r(),37.35,z+1.92],.142,0x8d7465)
  }
  box(-172.57,41.63,z+1.73,.3,7.15,3.57,0x756658);
  for(let j=0;j<3;j++)box(-172.384,39.41+2.15*j,z+1.6,.13,1.21,2.11,0x393d40);
 }
 move();
 // A low angular deposit and torn strips of cladding to support the two
 // much larger incoming wall assemblies. No photograph is used as a map.
 const stack=(x,y,z=0)=>{
  const a=((x+161)/21)**2+((y-16)/19)**2;
  const c=((x+168)/15)**2+((y-28)/12)**2;
  return max(0,9.5*(1-a),15.3*(1-c))+z
 };
 const deposit=(x,y)=>[x,y,.1+stack(x,y)*(.7+.51*r())];
 const rows=Array.from({length:14},(_,k)=>Array.from({length:15},(_,i)=>deposit(-183+i*3.46,-3+k*3.24)));
 for(let j=0;j<rows.length-1;j++)for(let k=0;k<rows[j].length-1;k++){
  const a=rows[j][k],q=rows[j][k+1],d=rows[j+1][k+1],l=rows[j+1][k];
  if(max(a[2],q[2],d[2],l[2])<.3)continue;
  b.tri(a,q,d,0x7f7060,steel);b.tri(d,l,a,0x978572,steel)
 }
 const pileStart=node.length/4;
 move(GE.at+.01);
 for(let i=pileStart;i<node.length/4;i++)b.pos[i*3+2]=.01;
 for(let j=0;j<420;j++){
  const x=-180+39.3*r(),y=.3+35.7*r(),zz=stack(x,y);
  const z=max(.38,zz*(.73+.51*r()));
  const heavy=j%7===1,rust=j%4===0;
  const a=[x,y,z],f=[x+2.79+r()*6,y+r()*6.1-3,z+2.2*r()-.81];
  const ink=[0x743c2b,0x705847,0x9e9488,0xa5674e,0xa29180,0x64564e][j%6];
  bar(a,f,heavy?.47:.16,ink,heavy?.66:.32);
  if(heavy){
   bar(f,[f[0]+2.4*r(),f[1]+3.61*r()-1.5,f[2]+1.47*r()],.46,ink,.65);
   bar([x,y+.22,z+.15],[f[0],f[1]+.27,f[2]+.14],.081,rust?0xae795f:0xbfaea0,.72)
  }
  const start=node.length/4;
  move(GE.at+.04+r()*.51);
  for(let i=start;i<node.length/4;i++){
   b.tag[4*i+1]=-node[4*i+3];b.pos[i*3]-=2.36;b.pos[i*3+2]+=1.34+z*.17
  }
 }
 // Debris already belonging to the damaged structures. Draw it only as
 // those structures come down, separate from the incoming moving steel.
 for(let i=0;i<336;i++){
  const north=r()>.54,xx=north?-167:-161,yy=north?26:12;
  const x=xx-10.87+20*r(),y=yy+14*r()-7,z=2+r()*(north?15:8.18);
  const clr=[0x91604b,0x8c6958,0xb8aa98,0x824638,0x46433c][i%5];
  bar([x,y,z],[x+8*r()-3,y+8*r()-4,z+4*r()-1.4],.12+.32*r(),clr,.16+.46*r());
  const fwd=node.length/4;
  move((north?GS:GE).at+.12+r()*.7);
  // Start these small broken rafters and deck edges inside the extension.
  for(let j=fwd;j<node.length/4;j++){
   b.tag[j*4+1]=-node[j*4+3];
   const i=j*3;b.pos[i]+=(xx-x)*.72;b.pos[i+1]+=(yy-y)*.34;
   b.pos[i+2]+=north?19:8.18
  }
 }
 const state=new T.Vector4(),mat=U.shader(ctx,'ENVIRONMENT',{wfcStage:state});
 mat.defines.WFC_SITE=1;
 const skin=blocks.mesh(mat);
 skin.name='2 & 3 World Financial Center · granite elevations';
 const roofMat=U.shader(ctx,'ENVIRONMENT');
 roofMat.defines.GARDEN=1;
 const garden=b.mesh(roofMat);
 garden.name='Winter Garden · telescoping vault and eastern galleries';
 garden.geometry.setAttribute('finalNode',new T.Float32BufferAttribute(node,4));
 ctx.scene.add(skin,garden);
 return (t,o)=>{
  skin.visible=garden.visible=!!o.city;
  if(o.city)state.set(...damageClock(t-C1))
 }
}
U.winterGarden={install,footprint,tower,cy,ribs,damageClock}
})(SiteStudy);
