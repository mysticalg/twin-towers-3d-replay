/* Exterior, sectional references, graded cut surfaces and time-varying windows. */
((U)=>{
'use strict';
const {T,S,N,B,V,Q,H,A1,A2,C1,C2,clock,P,Z,mn,mx,abs,cos,sin,exp,rad,tau,mod,clamp,mix,smooth,pulse,color,random,gen,getTick,curve,hermite,hm,signed,faceNames,outward,left,plots,wall,bayPosition,floorAt,paramFlight,approach,pose,place,move,bands,front,Batch,X,Y,up,add,scale,cross,unit,shader,levelTexture,damageMask}=U;
const pale=0xd5d6d4,rib=0xbbc2c5,flint=0x777c7e,floorColor=0x666460;
function outer(w,lo,hi){
 const moving=w===2&&lo===304,b=moving?new U.UpperBatch(1):new Batch();
 // The measured offsets apply at three different heights. Split the skin at
 // those heights so it follows the frame even with the displacement enlarged.
 let z=lo;
 let steps=moving?[...S.z[2].slice(82,97),363,376.92,382.8923,386.5499,390.2075,393.18,393.8651,394.64,398.1069,399.94,401.8]:w===2?[65,131,196,262,...S.z[2].slice(77,82),344,390]:[];
 for(const next of [...steps,hi]){
  if(next>z&&next<=hi){skinBand(w,z,next,b);z=next}
 }
 return b.geom()
}
function skinBand(w,lo,hi,b){
 const [x,y]=S.centre[w],rim=H-S.corner,roof=S.roof[w],roofBand=hi==roof;
 const height=hi-lo,mid=lo+height/2;
 for(let f=0;f<4;f++){
  let n=[...outward[f],0],r=[...left[f],0];
  let t=(a,j=0)=>[a,f,w,j];
  let v=(u,z,d=0)=>wall(w,f,u,z,d);
  let paneLo=mx(lo,1),ps=mx(lo,14.7);
  if(w===2&&hi>286.58){
   let start=-rim;
   for(let j=0;j<20;j++){
    let end=j===19?rim:(-29.5+3*(j+1))*1.016;
    b.rect(v((start+end)/2,(paneLo+hi)/2,-.41),scale(r,end-start),scale(up,-hi+paneLo),0x303c44,t(1));
    start=end
   }
  }else b.rect(v(0,(paneLo+hi)/2,-.41),scale(r,rim*2),scale(up,-hi+paneLo),0x303c44,t(1));
  let a=v(rim,lo),q=wall(w,(f+1)%4,-rim,lo);
  b.face(a,q,add(q,up,height),add(a,up,height),0xe6e5e0,t(2));
  for(let j=-29;j<=29;j++){
   let u=j*1.016,wide=0.492,hh=hi-ps,zc=(ps+hi)/2;
   let shade=.85+.12*random(242+j+f*101);
   let c=scale(color(pale),shade),p=v(u,zc,0);
   b.rect(p,scale(r,wide),scale(up,-hh),c,t(2,j));
   for(let h of [-1,1]){
    let begin=v(u+h*wide*.5,zc,-.21);
    b.rect(begin,scale(n,.42*h),scale(up,hh),flint,t(9,j));
    b.rect(v(u+h*(wide/2-.028),zc,.017),scale(r,.056),scale(up,-hh),0xd1d1c7,t(2,j));
   }
   if(lo===0){
    let group=Math.round(j/3)*3;
    let branch=clamp(group,-28,28)*1.016;
    if(j===group){
     b.cuboid(v(u,4.14,-.22),scale(r,.81),scale(n,.81),[0,0,8.28],pale,t(2,j));
    }
    b.rod(v(branch,8.07,-.16),v(u,14.92,-.16),.60,pale,t(2,j),.42)
   }
  }
  if(lo===0){
   // Schematic recessed doors, centred between existing piers.
   const group=w===1?(f===3?-6.096:f===1?-9.144:null):(f===2?-6.096:f===0?9.144:null);
   if(group!==null)for(const d of [-1.524,1.524]){
    const gate=(a,z,e,ww,h,l,col)=>b.cuboid(v(group+d+a,z,e),scale(r,ww),scale(n,l),[0,0,h],col,t(19));
    gate(0,1.52,-2.26,2.22,3.1,.09,0x172a35);
    gate(0,2.94,-.69,2.24,.19,2.91,0xaca797);
    gate(0,2.858,.39,2.15,.102,.16,0xfbf1c3);
    gate(0,.033,-.83,2.14,.056,2.71,0x756956);
    gate(0,3.13,.11,2.18,.28,.56,0x484c4b);
    for(const side of [-1,1]){
     gate(1.048*side,1.45,-.85,.09,2.88,2.76,0x506068);
     gate(1.021*side,1.445,.21,.09,2.9,.43,0xd1cfc3);
     gate(.926*side,1.44,-.084,.04,2.78,.31,0xc1bdab);
     gate(.872*side,1.28,.18,.053,.66,.061,0xe4e1cc);
     gate(.907*side,1.55,.17,.121,.048,.066,0xd0cebe);
     gate(.907*side,1.01,.17,.121,.048,.066,0xd0cebe);
    }
   }
   for(let z of [1.4,6.81,13.28])b.rect(v(0,z,-.36),scale(r,rim*2),[0,0,-.20],0xb7b7ad,t(2));
   b.cuboid(v(0,.32,-.03),scale(r,rim*2),n,[0,0,.63],0xdbd9cf,t(2));
  }
  if(roofBand){
   b.cuboid(v(0,roof-.46,-.23),scale(r,rim*2),scale(n,.63),[0,0,.97],0xdedcd6,t(2));
   for(let j=-28;j<=28;j+=2){
    b.cuboid(v(j*1.016,roof-4.76,-.1),scale(r,.32),scale(n,.55),[0,0,7.42],0xd6d4d1,t(2));
   }
  }
 }
 if(roofBand){
  let t=[12,0,w,0];
  for(let f=0;f<4;f++){
   let v=(u,d,z)=>wall(w,f,u,roof+z,d);
   let l=v(-rim,0,-.64),r=v(rim,0,-.64),k=wall(w,(f+1)%4,-rim,roof-.64,0);
   if(w===2){
    U.upperLid(b,[x,y,roof-.64],r,l,0x787a79,t);U.upperLid(b,[x,y,roof-.64],k,r,0x787a79,t);
   }else{
    b.tri([x,y,roof-.64],r,l,0x787a79,t);b.tri([x,y,roof-.64],k,r,0x787a79,t)
   }
   for(let j=-28;j<=28;j+=4)b.rod(v(j,-1.08,-.42),v(j,-1.08,.41),.088,0xd8d8d0,t);
   b.rod(v(-28,-1.08,.41),v(28,-1.08,.41),.065,0xe6e2db,t);
   b.rod(v(-27,-3.1,-.18),v(27,-3.1,-.18),.3,rib,t);
  }
  let rng=gen(4878*w);
  for(let j=0;j<22;j++){
   let xx=(rng()-.5)*39,yy=(rng()-.5)*39,h=1+rng()*2.2;
   b.box(x+xx,y+yy,roof-.64+h/2,2.5+rng()*3,1.7+rng()*2,h,0x909594,t);
   b.box(x+xx,y+yy,roof-.62+h,2.3,1.2,.1,0xb6b8b6,t);
  }
  if(w===1){
   // Simplified rooftop equipment. The registered point on the mast is 88.6 m above the roof.
   b.box(x,y,roof+1.48,12.7,12.7,4.1,rib,t);
   for(let z of [4,9,18,25,32,43,54,63,70,87,92,100,106]){
    let h=z<54?2.8:z<80?1.9:1.15;
    b.tube([x,y,roof+z-.4],[x,y,roof+z+.5],h,h,0x99978c,t,10)
   }
   for(let [l,h,r,s,c] of [[3,35,2.34,1.86,0xecebe4],[35,53,1.83,1.62,0xbbbbb4],[53,70,1.68,1.2,0xf9f7ef],[70,85,1.2,1.02,0xabaaa7],[85,105,1.,.73,0xf4f2eb],[105,109.7,.42,.28,rib]]){
    b.tube([x,y,roof+l],[x,y,roof+h],r,s,c,t,14)
   }
   for(let i=0;i<4;i++){
    let a=(i+.5)*tau/4;let ray=(k,h)=>[x+k*cos(a),y+k*sin(a),roof+h];
    b.rod(ray(17,0),ray(1.9,35),.108,flint,t);
    b.rod(ray(25,0),ray(1.3,62),.064,0xb4b5af,t);
    b.rod(ray(3,1),ray(1.6,60),.21,pale,t);
   }
  }else{
   // South rooftop observation deck, perimeter screening and elevator enclosures.
   b.box(x,y,roof+1.1,37.2,43.2,2.78,0xb8b7b2,t);
   b.box(x,y,roof+2.6,37.7,43.5,.18,0xa3a297,t);
   b.box(x,y-1,roof+3.9,17,19,2.6,0x838687,t);
   for(let ss of [-1,1]){
    for(let i=-18;i<=18;i+=2){
     b.rod([x+i,y+21.5*ss,roof+2.6],[x+i,y+21.5*ss,roof+4],.065,flint,t);
     b.rod([x+18.6*ss,y+i,roof+2.6],[x+18.6*ss,y+i,roof+4],.065,flint,t)
    }
    b.rod([x-18.6,y+21.5*ss,roof+4],[x+18.6,y+21.5*ss,roof+4],.09,pale,t);
    b.rod([x+18.6*ss,y-21.5,roof+4],[x+18.6*ss,y+21.5,roof+4],.09,pale,t)
   }
  }
 }
}
function framing(w,lo,hi){
 const build=k=>w===2&&lo===304?new U.UpperBatch(k):new Batch();
 const core=build(2),truss=build(3),deck=build(4),[x,y]=S.centre[w],t=[14,0,w,0];
 let z=S.z[w],zTop=S.roof[w],zmid=(lo+hi)/2;
 for(let [j,[k,u,v]] of S.cores[w].entries()){
  let q=S.cores[1].find(b=>b[0]===k),ww=clamp(q[3]/1e3,.3,1.2),hh=clamp(q[4]/1e3,.3,1.25);
  if(w===2)[ww,hh]=[hh,ww];
  let f=(hi-lo)/4;
  for(let i=0;i<4;i++){
   let r=1.17-.58*((lo+(i+.5)*f)/zTop);
   let dx=r*ww,dy=r*hh;
   core.box(x+u,y+v,lo+(i+.5)*f,dx,dy,f,0x988978,[18,j,w,k])
  }
 }
 const floors=U.makeLiveDecks?U.bending.floorSet[w]:[];
 const order=Array.from({length:110},(_,k)=>k+1);
 let limit=null;
 for(let i of [...order.filter(i=>!floors.includes(i)),...floors]){
  if(z[i]<lo||z[i]>=hi)continue;
  if(!limit&&floors.includes(i))limit=[deck.idx.length,truss.idx.length];
  const zz=z[i]-.18,h=.29;
  let m=[14,0,w,i];
  if(i>1){
   deck.box(x,y,zz,61.94,61.94,h,0x817a71,m);
   if(i>3)for(let f=0;f<4;f++){
    let p=wall(w,f,0,zz-.11,-.78);
    deck.cuboid(p,scale([...left[f],0],60.04),scale([...outward[f],0],.46),[0,0,.56],0x67605a,m)
   }
  }
  // The documented structural floor is drawn from its own frame endpoints below.
  if(w===2&&i===75)continue;
  let u=w===1?20.8:12.8,v=w===1?12.8:20.8;
  let heavy=[7,8,41,42,75,76,108,109].includes(i);
  for(let ss of [-1,1]){
   truss.box(x,y+ss*v,zz-.34,2*u,.17,.49,0xad9781,m);
   truss.box(x+ss*u,y,zz-.34,.17,2*v,.49,0xad9781,m);
   for(let j=-10;j<=10;j++){
    let e=j*2.9;
    truss.box(x+ss*(u+30.4)*.5,y+e,zz-.43,30.4-u,.12,heavy?.74:.18,0xb2a498,m);
    if(Math.abs(e)<u)truss.box(x+e,y+ss*(v+30.4)*.5,zz-.43,.13,30.4-v,heavy?.81:.19,0xa28c79,m);
   }
  }
  if(heavy&&i>8)for(let f=0;f<4;f++)for(let j=-28;j<=26;j+=4){
   let a=wall(w,f,j,z[i],-1.2),b=wall(w,f,j+4,z[i]+3.4,-1.2);
   truss.rod(a,b,.25,0xba9a79,t)
  }
 }
 const all=[core.geom(),deck.geom(),truss.geom()];
 if(limit)for(let i=0;i<2;i++)all[i+1].userData.stop=limit[i];
 return all
}
function exact75(){
 let set=[new Batch(),new Batch(),new Batch(),new Batch()];
 for(let [k,x0,y0,z0,x1,y1,z1] of S.b75){
  let z=S.z[2][75],a=[P[0]+x0,P[1]+y0,z+z0],b=[P[0]+x1,P[1]+y1,z+z1];
  set[k].rod(a,b,[.43,.25,.163,.118][k],[0xd3a067,0xbac9db,0x9fd8c7,0x9aa6af][k],[17,0,2,75])
 }
 return set.map(b=>b.geom())
}
function makeTower(ctx,w){
 const {scene}=ctx,split=w===1?359.6:304,h=S.roof[w],at=clock[w].at,fail=clock[w].fail;
 const lamps=U.deckLights?.(w);
 const burn=U.openings.windowMap(w),surface={lights:lamps?.tex||null,weights:lamps?.weights||new Float32Array(8),lantern:0,overhang:new T.Vector4(0,0,1000,0),cutPlane:new T.Vector4(),coreMap:U.coreMap?.(w,'')||null,sways:new V(),ai:-1,cf:-1,fr:split,wtc:w,site:new T.Vector2(...S.centre[w]),scanZ:500,base:split,entry:S.z[w][clock[w].entry],damage:clock[w].face,edge:0,options:new T.Vector4(0,0,0,0),levels:levelTexture(w),bitten:damageMask(w),firemap:burn.texture};
 const ms=[0,1,2].map(section=>shader(ctx,'TOWER',{...surface,section,walkView:0,walkFirst:-1,inspectBody:new T.Vector4(0,0,0,0),walkSlots:new Float32Array(48),loose:0,peel:0,westActive:0,routeActive:0,standing:0,crossMarks:0}));
 if(w===2){
  ms[1].defines.RELEASE=1;
  for(const i of [0,2])ms[i].defines.RETURN_WALL=1;
 }
 let groups=[new T.Group(),new T.Group()];
 let list=[];
 for(let i=0;i<2;i++){
  let lo=i?split:0,hi=i?h:split,cols=outer(w,lo,hi),[core,deck,truss]=framing(w,lo,hi);
  let items=[new T.Mesh(cols,ms[i]),new T.Mesh(core,ms[i?1:2]),new T.Mesh(deck,ms[i?1:2]),new T.Mesh(truss,ms[i?1:2])];
  if(w===2&&i)for(let m of items)m.frustumCulled=false;
  groups[i].add(...items);list.push(items);scene.add(groups[i])
 }
 const torn=w===1?U.openingStudy.edge(ms[0]):null;
 if(torn)groups[0].add(torn);
 const live=U.makeLiveDecks?.(ctx,w,groups,ms,split);
 let level;
 if(w===2){level=new T.Group();for(let g of exact75())level.add(new T.Mesh(g,ms[2]));scene.add(level)}
 const sectionSteel=U.coreSections.create(ctx,w);
 function update(time,opt){
  const cf=time-fail,ai=time-at,p=pose(w,cf),section=opt.inspect===w,cut=section&&opt.cutaway,show=opt.towers&&(!opt.isolate||opt.inspect===w);
  const scan=section&&opt.slice?mn(h+6,S.z[w][opt.level+1]-(opt.fireRoom?0:opt.fireCut?.49:.17)):1000;
  groups[0].visible=show&&cf<14;groups[1].visible=show&&cf<11;
  place(groups[1],p);
  if(level)level.visible=show&&cf<5.3&&opt.framing&&(!opt.isolate||w===opt.inspect);
  if(!show||cf>=14)return;
  burn.run(time,opt);
  const lantern=lamps?.run(time,opt)||0;
  let d=w===2&&U.sway?U.sway.offsets(time,opt):[0,0,0];
  for(let mat of ms){
   let u=mat.uniforms;u.lantern.value=lantern;u.walkView.value=ctx.walk||ctx.actorRoom?1:0;
   const aim=ctx.actorRoom?.w===w&&ctx.actorRoom.target;
   if(aim)u.inspectBody.value.set(aim.x,aim.y,aim.z+.95,1);
   else u.inspectBody.value.w=0;
   if(ctx.walk||ctx.actorRoom)U.stairWalk.prepare(ctx,w,u);
   let c=ctx.deckCut?.w===w?ctx.deckCut:null;
   if(opt.floorDisplay)u.overhang.value.set(0,0,1000,0);
   if(c)u.cutPlane.value.set(c.dx,c.dy,c.at,1);else u.cutPlane.value.set(0,0,0,0);
   if(U.coreMap)u.coreMap.value=U.coreMap(w,opt.coreGaps&&!opt.floorDisplay&&ai>=.14?U.heatCase(w,opt):'');
   u.loose.value=opt.illustrated&&opt.debris?1:0;
   u.westActive.value=+(w===2&&cf>=3.6&&cf<14&&!!U.westFork?.active(opt));
   u.routeActive.value=cf>=3&&cf<15&&U.steelRoutes?.enabled(w,opt)?(opt.city?2:1):0;
   u.peel.value=w===2&&U.southSpan?.active(opt)?U.southSpan.unzip(cf):0;
   u.standing.value=w===2&&opt.standing&&opt.illustrated&&opt.core&&!cut&&!opt.slice&&!opt.fireCut?1:0;
   u.crossMarks.value=w===1&&opt.crossMarks&&opt.illustrated?1:0;
   u.sways.value.set(...d);u.ai.value=ai;u.cf.value=cf;u.fr.value=U.facadeFront(w,cf);u.scanZ.value=scan;
   let exposed=U.showHeatCut?.(time,opt,w);
   u.options.value.set(opt.fires?1:0,section&&opt.line?1:0,exposed?S.z[w][w===1?92:78]:0,exposed?S.z[w][w===1?100:84]:0);u.edge.value=section?S.z[w][opt.level]:-1
  }
  for(let i=0;i<2;i++){
   let [skin,core,deck,truss]=list[i];
   for(let obj of [deck,truss]){
    const g=obj.geometry;
    g.setDrawRange(0,live&&!opt.floorDisplay?(g.userData.stop??Infinity):Infinity)
   }
   skin.visible=!cut;
   if(torn)torn.visible=show&&ai>.34&&!cut&&!opt.fireCut&&!opt.slice&&!opt.exposeHeat&&!ctx.deckCut&&cf<3.6;
   core.visible=!opt.fireCut&&(opt.core||!cut);
   let moving=opt.fireCut&&opt.floorDisplay?.motion&&ai>=0&&U.bending?.pair(opt.floorDisplay.c,opt.level,time,opt.floorDisplay.blend).any;
   deck.visible=opt.slabs&&!moving;
   truss.visible=!moving&&(!opt.fireCut||opt.fireRoom)&&(opt.framing||(!cut&&ai>=0&&cf<8))
  }
  if(live)live(time,opt,list,scan,ctx.deckCut?.w===w?ctx.deckCut:null)
 }
 return (time,opt)=>{update(time,opt);sectionSteel.update(time,opt,list)}
}
Object.assign(U,{makeTower})
})(SiteStudy);
