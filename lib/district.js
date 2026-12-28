/* Original context meshes and short final approach. No interpolation of the earlier flight route. */
((U)=>{
'use strict';
const {T,S,N,B,V,Q,H,A1,A2,C1,C2,clock,P,Z,mn,mx,abs,cos,sin,exp,rad,tau,mod,clamp,mix,smooth,pulse,color,random,gen,getTick,curve,hermite,hm,signed,faceNames,outward,left,plots,wall,bayPosition,floorAt,paramFlight,approach,pose,place,move,bands,front,Batch,X,Y,up,add,scale,cross,unit,shader}=U;
function airframe(w){
 let body=new Batch(),silver=w===1?0xb6bfc6:0x828a91,belly=w===1?0xaeafb0:0x273550,night=0x293541,blue=w===1?0x204884:0x213451,red=w===1?0xad3430:0x994239,white=0xd3d8dc;
 // Local +Y points through the radome. Stations are measured back from the nose.
 let st=[[0,.05,-.74],[-.29,.71,-.71],[-.93,1.32,-.56],[-1.82,1.80,-.37],[-2.7,2.08,-.16],[-3.6,2.25,-.01],[-4.9,2.43,.08],[-6.7,2.51,.12],[-8.6,2.52,.12],[-32.6,2.52,.12],[-35.7,2.43,.18],[-38.5,2.18,.30],[-40.7,1.86,.51],[-42.9,1.55,.79],[-45.8,1,1.18],[-48.51,.21,1.61]];
 function rim([d,r,z],phi){return [r*cos(phi),d,z+r*1.061*sin(phi)]}
 let steps=40;
 for(let i=0;i<st.length-1;i++){
  let a=st[i],b=st[i+1];
  for(let j=0;j<steps;j++){
   let p=j*tau/steps,q=(j+1)*tau/steps;
   let c=sin((p+q)/2)<-.21?belly:silver;
   if(w===1&&i>3&&i<13){
    const n=sin((p+q)/2);if(n>-.221&&n<.335)c=n<.01?blue:n<.156?white:red
   }
   if((i===4||i===5)&&sin((p+q)/2)>.26&&sin((p+q)/2)<.71)c=0x1b2933;
   body.face(rim(a,p),rim(a,q),rim(b,q),rim(b,p),c)
  }
 }
 // Swept, tapered wing with a slight dihedral and a defined leading edge.
 const wing=[[1.52,15.2,27.2,-.94,1.04],[6.7,18.38,26.98,-.67,.8],[11,20.8,27.15,-.22,.63],[18.1,24.7,28.9,.39,.3],[23.785,27.9,30.25,1.04,.15]];
 const horiz=[[.49,39.1,45.84,1.06,.53],[5.71,42.86,46.78,1.71,.34],[9.34,46,47.87,2.07,.15]];
 function plane(points,s){
  for(let i=0;i<points.length-1;i++){
   let [x,f,a,z,h]=points[i],[X,F,A,Z,H]=points[i+1];x*=s;X*=s;
   let l=[x,-f,z],r=[X,-F,Z],u=[x,-a,z],v=[X,-A,Z];
   let p=[x,-mix(f,a,.34),z+h*.51],q=[X,-mix(F,A,.34),Z+H*.51];
   let g=[x,p[1],z-h*.48],m=[X,q[1],Z-H*.48];
   body.face(l,r,q,p,0xadb5bd);body.face(p,q,v,u,0x9099a1);
   body.face(l,g,m,r,0x778392);body.face(g,u,v,m,0x85898d);
   body.tri(l,p,g,0x939aa3);body.tri(r,m,q,0xb4bac0);
   body.rod(l,r,.085,0xced1d4)
  }
 }
 for(let s of [-1,1]){
  plane(wing,s);plane(horiz,s);
  // Doors, cabin windows and pair of nacelles.
  for(let i=0;i<51;i++){
   let d=7.55+i*.58;
   if(abs(19.2-d)<1.02||abs(32.5-d)<.8)continue;
   body.box(s*(2.49-mx(0,d-32)*.036),-d,.64,.064,.246,.305,0x33424f);
  }
  for(let d of [6.61,19.2,32.55,37.6])body.box(s*(d>36?2.23:2.506),-d,.29,.068,.82,1.7,w===1?0xb0b8be:0x9fa5a9);
  let x=9.5*s,z=-2.18;
  let n=(d,h=0)=>[x,-d,z+h];
  body.box(x,-19.7,-.96,.61,4.71,1.55,0x929ca6);
  body.tube(n(16.4),n(17.06),1.37,1.47,0xc7cbce,undefined,22,false);
  body.tube(n(17.06),n(20.04),1.47,1.24,w===1?0x9da6ae:blue,undefined,22,false);
  body.tube(n(20.04),n(21.6),1.24,.72,0x626969,undefined,22,false);
  body.tube(n(16.48),n(16.66),1.27,1.27,0x1b2125,undefined,22);
  body.tube(n(16.40),n(16.49),.06,.34,0x909597,undefined,12);
  for(let a=0;a<18;a++){let u=tau*a/18;body.rod(n(16.45),add(n(16.46),[cos(u),0,sin(u)],1.20),.05,0x515960)}
  let rudder=[[.22*s,-34.7,2.14],[.085*s,-44.05,10.97],[.055*s,-47.18,10.93],[.26*s,-46.46,1.88]];
  body.face(...rudder,w===1?0xa1a9ad:0x223453);
  if(w===1){
   body.tri([.28*s,-42.9,5.3],[.28*s,-44.5,9.3],[.28*s,-45,5.38],red);
   body.tri([.28*s,-40.66,4.3],[.28*s,-42.6,8.1],[.28*s,-43.2,4.38],blue)
  }else for(let i=0;i<3;i++)body.rod([s*.28,-40.2-i*1.18,4.18],[s*.28,-44.67-i*.94,9.71],.48,[0xac4e35,0x909fa7,0x607990][i]);
  for(let i of [6.6,12.5,16.5])body.rod([i*s,-25.6,-.75+i*.04],[i*s,-29.4,-.5+i*.04],.23,0x888c8e)
 }
 body.tube([0,-40.82,2.61],[0,-45.44,10.87],.24,.1,0x88909b);
 return body.geom()
}
function makePlane(ctx,w){
 let c=clock[w],n=outward[c.face],p=approach(w,0).impact;
 let mat=shader(ctx,'AIRCRAFT',{clipLine:new T.Vector2(...n),clipD:p[0]*n[0]+p[1]*n[1]});
 let jet=new T.Mesh(airframe(w),mat);ctx.scene.add(jet);
 return (time,o)=>{
  let t=time-c.at;jet.visible=o.planes&&t>=-5.5&&t<.34;
  if(jet.visible){let a=approach(w,t);jet.position.copy(a.nose);jet.quaternion.copy(a.rotation)}
 }
}
function polygon(b,r,h,c,tag,h0=-.72,c2=c){
 let path=[];for(let k=0;k<r.length;k+=2)path.push(new T.Vector2(r[k],r[k+1]));
 if(path.length>2&&path[0].equals(path[path.length-1]))path.pop();
 let p=path.map(q=>[q.x,q.y,h]);
 for(let [i,j,k] of T.ShapeUtils.triangulateShape(path,[]))b.tri(p[i],p[j],p[k],c2,tag[0]===21?[22,0,0,0]:tag);
 for(let i=0;i<p.length;i++){
  let a=p[i],q=p[(i+1)%p.length],d=h0-h;
  b.face(a,q,add(q,up,d),add(a,up,d),c,tag)
 }
}
function district(ctx){
 let ground=new Batch(),city=new Batch(),outer=new Batch(),rng=gen(9129),cxt=shader(ctx,'ENVIRONMENT');
 const baseTag=[23,0,0,0],streetTag=[24,0,0,0],riverTag=[25,0,0,0];
 ground.rect([0,0,-3.6],[13000,0,0],[0,13000,0],0x93a0a7,riverTag);
 // Shorelines only provide a large-scale orientation outside the city mesh.
 if(window.DISTRICT)for(let ring of DISTRICT.shore)polygon(ground,ring,-2,0x878b8c,baseTag,-3.5);
 else polygon(ground,[-143,-1230,-352,-688,-383,-341,-397,-200,-528,-73,-505,234,-664,271,-785,1100,-860,3130,1190,3130,1016,515,925,-142,583,-751,233,-1087],-2,0x858e92,baseTag,-3.5);
 polygon(ground,[-120,119,211,113,223,-162,-25,-153],-.24,0xafaca5,baseTag,-2.1);
 // Local walking datum. Keep the surrounding blocks and road surfaces at
 // the same height under pedestrians and apparatus in close views.
 polygon(ground,[-202,305,383,305,383,-269,-202,-269],-.097,0xa8a69f,baseTag,-2.12);
 polygon(ground,[-106,120,215,113,221,-152,-34,-149],-.035,0xbeb7aa,baseTag,-.17);
 for(let [name,width,coords] of [...S.roads,...(window.RESPONDERS?.extraRoads||[]),...(window.VEHICLES?.roads||[])]){
  for(let j=0;j<coords.length-2;j+=2){
   let a=[coords[j],coords[j+1],-1.85],b=[coords[j+2],coords[j+3],-1.85],d=add(b,a,-1),e=unit(cross(up,d));
   if(Math.hypot(...d)<.1)continue;
   let near=(a[0]>-223&&a[0]<389&&a[1]>-264&&a[1]<311&&b[0]>-223&&b[0]<389&&b[1]>-264&&b[1]<311);
   if(near)a[2]=b[2]=-.075;
   ground.rect(add(a,d,.5),d,scale(e,width+2.5),0x969a9e,streetTag);
   let center=add(a,d,.5);center[2]+=.05;
   ground.rect(center,d,scale(e,width),0x636d72,streetTag);
   if(width>=10)ground.rect(add(center,up,near?.009:.035),d,scale(e,.18),0xb6ae92,streetTag);
  }
 }
 // Parking surface for the West Street / Vesey group. The street grid
 // crosses a change in the base mesh at this block.
 if(window.VEHICLES){
  const base=[-194,165,-.035],a=16*rad,along=[cos(a),sin(a),0],side=[-sin(a),cos(a),0];
  ground.rect(base,scale(along,38),scale(side,22.6),0x64696a,streetTag);
  for(let i=-2;i<=2;i++)for(let j=-3;j<=4;j++){
   const p=add(add(add(base,along,i*7),side,(j-.5)*2.73),up,.009);
   ground.rect(p,scale(along,5.68),scale(side,.072),0xbabcab,streetTag)
  }
  for(let j of [-1,1])ground.rect(add(add(base,side,10.66*j),up,.012),scale(along,37.58),scale(side,.202),0xc1b99f,streetTag)
 }
 const finance=U.winterGarden?new Batch():null;
 for(let [id,v,f] of S.roofs){
  if(id===-7&&U.makeSeven)continue;
  let col=id===-7?0x897875:id===289||id===246||id===284||id===370?0x8199a0:0x879298;
  function p(i){
   let x=v[3*i]/10,y=v[3*i+1]/10,z=v[3*i+2]/10;
   // The top of the 1 WFC crown is narrower than the block beneath it.
   if(id===289&&z>174.9){x=(x+94)*.56-94;y=(y+252)*.56-252}
   return [x,y,z-.9]
  }
  for(let j=0;j<f.length;j+=3){
   let a=p(f[j]),b=p(f[j+1]),d=p(f[j+2]),flat=abs(a[2]-d[2])+abs(b[2]-a[2])<.02;
   if(flat&&a[2]<1)continue;
   (finance&&(id===299||id===284)?finance:city).tri(a,b,d,flat?0x949b9c:col,[flat?22:21,0,id,a[2]])
  }
 }
 let colors=[0x8c8c88,0x9d948d,0xabb0af,0x898c89,0xa0a19e,0x878481,0x96867c,0x878784,0xb0b0ab];
 if(window.DISTRICT){
  for(let [id,v,f] of DISTRICT.city){
   let p=i=>[v[3*i]*.1,v[3*i+1]*.1,v[3*i+2]*.1];
   let col=colors[Math.floor(random(id)*colors.length)];
   for(let j=0;j<f.length;j+=3){
    let a=p(f[j]),b=p(f[j+1]),d=p(f[j+2]);
    let roof=abs(a[2]-d[2])+abs(b[2]-a[2])<.21;
    if(id===1001028)city.tri(a,b,d,roof?0x463d33:0x453b33,[27,0,id%256,0])
    else city.tri(a,b,d,roof?0x969b9f:col,[roof?22:21,0,id%256,0])
   }
  }
  // The five smaller pinnacles on the nave interrupt the lower edge of the
  // Pollard view. Tips are tied to frame 1186 at the south parapet. Their
  // unobserved cross sections and the stonework are schematic.
  {
   const stone=[27,1,0,0], dark=0x3c3531,light=0x564d41;
   let line=(x,y,z)=>[x,y,z];
   for(let [x,h] of [[290.82,28.61],[294.41,28.96],[298.41,28.97],[302.35,29.06],[306.6,28.85]]){
    let at=z=>line(x,-360.95,z);
    city.box(x,-360.94,20.7,.804,.695,6.38,dark,stone);
    city.box(x,-361.21,18.34,.66,.74,8.22,light,stone);
    city.tube(at(23.42),at(h-2.51),.48,.44,dark,stone,8);
    for(let i=0;i<4;i++){
     const u=i*tau/4+.785,q=z=>[x+.34*cos(u),-360.95+.34*sin(u),z];
     city.tube(q(23.3),q(h-2.21),.095,.086,light,stone,5,false);
     city.tube(q(h-2.36),q(h-1.66),.086,.005,dark,stone,5,false)
    }
    city.tube(at(h-2.61),at(h-2.39),.545,.545,light,stone,8);
    city.tube(at(h-2.39),at(h-.33),.502,.062,dark,stone,8);
    for(let j=0;j<3;j++){
     let z=h-1.39+j*.462,r=.355-j*.093;
     city.tube(at(z),at(z+.237),r,r*.53,light,stone,8,false)
    }
    city.tube(at(h-.494),at(h),.113,.021,dark,stone,8)
   }
   // Follow the eight ridges on the existing roof. Each line ends at the
   // survey apex. Avoid the rectangular glass pattern of nearby buildings.
   let apex=[319.3,-356.,86.1];
   for(let [x,y] of [[323.2,-357.7],[320.9,-359.1],[317.8,-359.],[315.8,-357.3],[315.9,-354.6],[317.9,-353.3],[321.1,-353.5],[323.4,-355.]]){
    let end=[x,y,43.4],d=add(apex,end,-1);
    city.tube(end,apex,.138,.042,light,stone,6,false);
    for(let j=0;j<31;j++){
     let f=j/33+.021,a=add(end,d,f),b=add(a,up,.3);
     city.tube(a,b,.27-.166*f,.133-.066*f,dark,stone,5,false)
    }
   }
   for(let [x,y,z] of [[315.1,-359.8,53.4],[323.6,-352.5,53.8],[323.3,-360.3,53.9],[315.5,-351.9,53.4]]){
    city.tube([x,y,z-.78],[x,y,z+.125],.182,.067,light,stone,6);
    for(let k=0;k<4;k++){
     let xx=x+.61*(k<2?1.:-1.),yy=y+.61*(k%2?1.:-1.);
     city.rod([xx,yy,32.2],[xx,yy,48.5],.22,light,stone);
     city.tube([xx,yy,48.3],[xx,yy,49.54],.131,.007,dark,stone,5)
    }
   }
  }
  for(let [id,h,r] of DISTRICT.context){
   if(id===1001647&&U.makeDuaneLandmarks)continue;
   // BIN 1087217 carries the adjacent tower height over the whole atrium.
   if(id===1087217&&U.winterGarden)continue;
   polygon(outer,r,h-1.56,colors[Math.floor(random(id)*colors.length)],[21,0,id%256,h],-2,0x8e9191);
  }
 }
 else for(let [id,h,rings] of S.city){
  let rgb=colors[Math.floor(rng()*colors.length)];
  for(let r of rings){
   polygon(city,r,h-1.6,rgb,[21,0,id,h],-2,0x93908c);
   let x=0,y=0;for(let j=0;j<r.length;j+=2){x+=r[j];y+=r[j+1]}
   x*=2/r.length;y*=2/r.length;
   if(h>50){
    let height=2+rng()*4;
    city.box(x,y,h-1.6+height/2,6+rng()*4,4+rng()*3,height,0x8c8a87,[22,0,0,0])
   }
  }
 }
 // East parapet of 22 Cortlandt in the Myers foreground. Top two corners and the
 // 32 recesses are back-projected onto the roof in the district survey (BIN 1001069).
 // Width and height of the screen below the visible portion are illustrative.
 if(window.DISTRICT){
  const pt=(q,z,d=0)=>[299.44+1.50*q+d,-74.19+40.74*q,z],tag=[22,0,0,0];
  function strip(l,r,g,h,c,d=0){
   city.face(pt(l,g,d),pt(r,g,d),pt(r,h,d),pt(l,h,d),c,tag)
  }
  strip(0,1,117.3,140.4,0xc3b8a6);
  strip(0,1,139.96,140.44,0x90877b,.04);
  strip(0,1,138.21,139.96,0xbdb29e,.04);
  strip(0,1,137.82,138.21,0xd2c8ba,.06);
  strip(.777,.995,137.58,138.09,0x372e2a,.09);
  strip(.777,.995,138.09,138.74,0x957766,.09);
  strip(.777,.995,138.74,138.92,0xb99880,.1);
  for(let j=0;j<32;j++){
   const q=.0155+j*.0312;
   strip(q-.0021,q+.0021,117.4,136.55,0x867869,.03);
   strip(q+.0012,q+.0032,117.4,136.55,0xd5c9ae,.035);
  }
  city.face(pt(0,140.4),pt(1,140.4),pt(1,140.4,-3.9),pt(0,140.4,-3.9),0x9c9591,tag);
  for(let j of [0,1])city.face(pt(j,117.3),pt(j,140.4),pt(j,140.4,-3.9),pt(j,117.3,-3.9),0xa79d8b,tag)
 }
 if(U.customs){
  cxt.defines.CUSTOMS_GARAGE=1;
  cxt.uniforms.customsOpen={value:0};
  cxt.fragmentShader='uniform float customsOpen;\n'+cxt.fragmentShader;
 }
 const aftermath=U.groundStudy.install(ctx,cxt);
 for(let w=1;w<=2;w++){
  let [x,y]=S.centre[w];
  ground.box(x,y,-.61,71.2,71.2,1.1,0xb5aea6,baseTag);
 }
 const pool=new Batch();
 let fountain=[61,-9,0],pond=[...fountain];pond[2]=.69;
 pool.tube(fountain,pond,22,22,0x8a8b87,baseTag,60);
 pool.tube(add(pond,up,.03),add(pond,up,.17),20.3,20.3,0x658b93,baseTag,60);
 for(let j=0;j<14;j++){
  let a=(j/14-.5)*Math.PI,b=((j+1)/14-.5)*Math.PI;
  pool.tube([61,-9,4.8+3.8*sin(a)],[61,-9,4.8+3.8*sin(b)],3.8*cos(a),3.8*cos(b),0x926744,baseTag,16,false)
 }
 const plaza=pool.mesh(cxt);ctx.scene.add(plaza);
 const grove=new Batch();
 for(let i=0;i<6;i++)for(let j=0;j<9;j++){
  let x=82+i*6,y=-46+j*9;
  if(y<0&&x<100)continue;
  let v=[x,y,-.3],a=add(v,up,4.5);
  grove.rod(v,a,.32,0x635e53,baseTag);
  grove.tube(add(a,up,-1.76),a,1.9,3.05,0x55705c,baseTag,8);
  grove.tube(a,add(a,up,3.1),3.05,1.2,0x687954,baseTag,8)
 }
 const trees=grove.mesh(cxt);ctx.scene.add(trees);
 // Small threshold shelters are conventions for the links to the mall.
 for(const [x,y,vertical] of [[196,-5,false],[200,-89,false],[106,99.6,true]]){
  const trim=0x728281,glass=0x38515a;
  const part=(a,b,z,aa,bb,h,shade)=>ground.box(x+(vertical?b:a),y+(vertical?a:b),z,vertical?bb:aa,vertical?aa:bb,h,shade,streetTag);
  part(-2.9,0,3.52,9.3,12.6,.35,0x85847d);
  part(-5.2,0,1.7,.3,11,3.36,glass);
  for(const side of [-1,1]){
   part(-2.7,side*5.6,1.68,5.5,.22,3.38,trim);
   part(1.1,side*5.6,1.68,.33,.33,3.38,0x8c9595);
   for(let i=0;i<7;i++)part(-4.65+i*.68,side*5.74,1.7,.05,.095,3.4,0x4d5554);
  }
  for(let i=-4;i<=4;i++)part(-2.5,i*1.22,3.75,9,.064,.08,0x566464);
  part(-.5,0,3.04,.14,11,.58,trim);
  for(let i of [-4.9,-3.35,3.35,4.9])part(-.5,i,1.44,.16,.14,2.96,trim)
 }
 // Crosswalks and corner signals. They describe the schematic street grid,
 // not a survey of the markings or signal phases on September 11.
 for(const [x,y,dir,w] of [[230,-7,-.04,16],[233,-88,-.04,16],[227,57,-.04,16],[222,125,-.04,16],[236,-172,-.04,16],[221,205,-.04,16],[-16,130,-.28,9],[-41,214,-.28,9],[139,-168,-.04,11]]){
  const vx=[cos(dir),sin(dir),0],vy=[-sin(dir),cos(dir),0];
  for(let step of [-1,1]){
   const origin=[x+vy[0]*step*7.48,y+vy[1]*step*7.48,-.01];
   for(let i=-6;i<=6;i++)ground.rect(add(origin,vx,i*(w/13)),scale(vx,w/23),scale(vy,3.35),0xbfc1bb,streetTag);
   const a=add(add(origin,vx,step*(w*.5+1.4)),vy,step*3.47);
   ground.tube(a,add(a,up,4.65),.094,.072,0x555c5a,streetTag,7);
   ground.tube(a,add(a,up,.5),.21,.15,0x4c4e4e,streetTag,8);
   ground.box(a[0],a[1],4.34,.37,.51,1.11,0xcb8832,streetTag);
   for(let l=0;l<3;l++){const t=[a[0],a[1]-.27,4.01+l*.317];ground.tube(t,add(t,Y,-.14),.122,.136,0x373938,streetTag,9)}
  }
 }
 // Distant roof masses help separate the drifting edge from the fixed
 // skyline in the long shot. No changes to the close district footprints.
 const outlying=new Batch(),back=[36,0,0,0];
 for(const [style,x,y,h,a,b]of window.HARBOUR_ROOFS||[]){
  if(style===1){
   const f=(z,r)=>outlying.tube([x,y,z],[x,y,z+5.2],r,r*.86,0xb1b0a1,back,8);
   outlying.box(x,y,85,46,48,169,0x596262,back);
   outlying.box(x,y,191.5,30,32,51,0x687170,back);
   outlying.box(x,y,233,26,28,37,0x80807b,back);
   for(let j=0;j<10;j++)f(251.+5.1*j,15.1-1.25*j);
   outlying.tube([x,y,297],[x,y,321],1.72,.36,0xaca799,back,7)
  }else if(style===2){
   const b=.5*52,p=[x-b,y-b,243],q=[x+b,y-b,243],r=[x+b,y+b,h],s=[x-b,y+b,h];
   outlying.box(x,y,122,2*b,2*b,244,0x616970,back);
   outlying.face(p,q,r,s,0xd6cbb4,back);
   outlying.face([x-b,y+b,242],[x+b,y+b,242],r,s,0x686b69,back);
   outlying.tri(p,s,[x-b,y+b,242],0x686b69,back);
   outlying.tri(q,r,[x+b,y+b,242],0x686b69,back)
  }else{
   const tone=colors[Math.floor(random(y+x)*colors.length)];
   outlying.box(x,y,h*.468,a,b,.936*h,tone,back);
   if(h>139.)outlying.box(x,y,h*.967,a*.79,b*.79,.067*h,tone,back);
  }
 }
 const ridges=outlying.mesh(cxt);ridges.name='Harbour • distant rooflines';ctx.scene.add(ridges);
 const landmarks=U.makeDuaneLandmarks?.(ctx,cxt);
 const wfc=U.winterGarden?.install(ctx,finance);
 const g=ground.mesh(cxt),c=city.mesh(cxt);ctx.scene.add(g,c);
 const o2=window.DISTRICT?outer.mesh(cxt):null;if(o2)ctx.scene.add(o2);
 return (time,o)=>{
  c.visible=o.city;g.visible=o.ground;
  trees.visible=o.ground&&time<C2+14;trees.scale.z=1.-.99*smooth(C2+9.5,C2+14,time);landmarks?.(time,o);wfc?.(time,o);
  const offshore=ctx.camera.position.y< -3130&&abs(ctx.camera.position.x)<2680;
  if(o2)o2.visible=o.city&&(!ctx.view.fitted||offshore);
  ridges.visible=o.city&&offshore
  const hidden=smooth(8.6,14,time-C1);
  plaza.visible=o.ground&&hidden<1;plaza.scale.z=1.-.9999*hidden;
  if(U.customs)cxt.uniforms.customsOpen.value=o.city&&time>=C1+U.customs.start?1:0;
  aftermath(time,o)
 }
}
Object.assign(U,{makePlane,district,polygon})
})(SiteStudy);
