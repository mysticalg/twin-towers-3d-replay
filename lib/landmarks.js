/* Street context for the FDNY location reports. Elevation proportions follow
   LPC LP-1719 plates 1–2. WTC 1 and WFC connection follows NCSTAR 1-7 fig 2-1.
   No attempt to resolve exact positions within a building or on a bridge. */
((U)=>{
'use strict';
const {T,Batch,add,scale,unit,cross,up,cos,sin,rad,smooth,C1,C2}=U;
const mark=[29,0,0,0],steel=0x88959a,deep=0x36494d,stone=0xc6b397,band=0xbca585,brick=0x814e3d,glass=0x36454c,light=0xd6c9ac;
function fixture(b,origin,angle){
 const ax=[cos(angle*rad),sin(angle*rad),0],ay=[-ax[1],ax[0],0];
 const pt=(x,y,z)=>add(add(add(origin,ax,x),ay,y),up,z);
 const box=(x,y,z,w,d,h,col)=>b.cuboid(pt(x,y,z),scale(ax,w),scale(ay,d),scale(up,h),col,mark);
 const rod=(a,c,t,col,width=t)=>b.rod(pt(...a),pt(...c),t,col,mark,width);
 const panel=(x,y,z,w,h,col)=>b.rect(pt(x,y,z),scale(ax,-w),scale(up,h),col,mark);
 return {pt,box,rod,panel,ax,ay}
}
function house(ctx,m){
 const base=[336.15,616.7,-1.94],b=new Batch();
 const {pt,box,panel,rod}=fixture(b,base,-1.62);
 // NYC BIN 1001647. The front wall faces Duane, which slopes across the local axes.
 box(0,-12.42,7.77,22.29,24.8,15.57,brick);
 box(0,.02,2.36,22.28,.19,4.77,band);
 for(let j=0;j<12;j++){
  let z=.24+j*.387;
  box(0,.13,z,22.23,.11,.362,stone);
  for(let k=-4;k<=4;k++){
   const x=2.34*k+(j%2?.91:0);
   box(x,.19,z,.024,.02,.35,0x907c68)
  }
 }
 // Three centred arches. The soffits and alternating voussoirs are free-standing geometry.
 for(let x of [-7.52,0,7.52]){
  const head=(a,h,z)=>[x+h*cos(a),z,2.92+1.28*sin(a)];
  box(x,.205,1.45,3.41,.08,2.93,deep);
  for(let j=0;j<21;j++){
   const u=j*Math.PI/21,v=(j+1)*Math.PI/21;
   const arch=(x1,y,r)=>pt(x+cos(x1)*r,y,2.91+sin(x1)*(r-.44));
   b.tri(pt(x,.244,2.89),arch(v,.244,1.73),arch(u,.244,1.73),deep,mark);
   const p=j===10?2.48:2.34,f=j===10?.35:.27;
   b.face(arch(u+.004,f,1.67),arch(u+.004,f,p),arch(v-.004,f,p),arch(v-.004,f,1.67),j%3===1?light:stone,mark);
   rod(head(u,1.68,.31),head(v,1.68,.31),.067,0x846e56)
  }
  for(const dx of [-1.81,1.81])box(x+dx,.25,1.45,.19,.2,2.9,light);
  for(let i=0;i<8;i++){
   const dx=(i-3.5)*.399;
   for(let l=0;l<6;l++)panel(x+dx,.265,.23+.43*l,.366,.391,l<2?0x732d2a:0x435357);
   const h=Math.sqrt(Math.max(0,1-dx*dx/2.87))*1.19;
   panel(x+dx,.263,2.63+h*.5,.35,h,0x49585b);
   box(x+dx,.287,2.98,.381,.046,.062,0x67352c)
  }
  for(const dx of [-1.585,-.79,0,.79,1.585])box(x+dx,.285,1.35,.064,.065,2.68,0x71342d);
  for(let i=0;i<7;i++)box(x,.299,.048+i*.43,3.19,.052,.073,0x692e29);
  box(x,.256,.06,3.5,.15,.12,0x7b6752)
 }
 for(let sign of [-1,1]){
  const x=sign*3.88;
  box(x,.21,1.33,1.18,.11,2.68,0x332f27);
  for(let i=0;i<3;i++)panel(x,.275,.45+i*.91,.91,.73,i===2?glass:0x593a2b);
  box(x,.28,2.71,1.41,.23,.19,light);box(x+.34,.33,1.21,.045,.059,.36,band);
  box(x,.39,.03,1.58,.55,.12,0x987e65);
  box(sign*5.17,.24,1.99,.57,.06,.39,0x4b4134)
 }
 // Raised horizontal bands and the paired and single upper sash openings.
 for(let z of [5.18,5.29,9.34,13.47,13.92,14.16,15.65])box(0,.1,z,22.43,.51,z===13.92?.24:.141,light);
 for(let i=0;i<2;i++){
  let low=5.46+i*4.04;
  for(let z=low;z<low+3.85;z+=.636)box(0,.085,z,22.21,.24,.316,stone);
  for(const x of [-8.63,-6.64,-3.94,-1.07,1.07,3.94,6.64,8.63]){
   let z=low+1.91;
   box(x,.22,z,1.32,.16,2.91,0x907258);
   panel(x,.317,z,1.13,2.69,glass);
   for(let a of [-1,1]){
    box(x+.59*a,.34,z,.055,.062,2.75,0x48372c);
    panel(x,.337,z+a*.65,1.01,1.18,a>0?0x34454c:0x475960)
   }
   box(x,.365,z,.061,.047,2.72,0x564631);
   box(x,.365,z,1.18,.06,.079,0x685744);
   box(x,.265,z-1.45,1.53,.39,.127,light);
   box(x,.21,z+1.48,1.49,.24,.156,light);
   if(i===0)box(x,.263,z+1.53,.32,.29,.39,stone)
  }
 }
 for(let i=-20;i<=20;i++)box(i*.537,.303,13.74,.18,.31,.335,band);
 for(let i=-4;i<=4;i++){
  box(i*2.39,.056,14.91,2.22,.23,.75,band);
  box(i*2.39,.15,14.91,1.97,.11,.52,0x9e846b);
  box(i*2.39,.19,14.91,1.77,.065,.37,stone)
 }
 box(0,-12.2,15.64,22.32,24.7,.18,0x79756e);
 box(0,1.91,-.02,22.55,3.77,.14,0xb3aaa1);
 const obj=b.mesh(m);ctx.scene.add(obj);obj.name='100 Duane Street · facade';
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=80;
 const g=canvas.getContext('2d');g.fillStyle='#cbb794';g.fillRect(0,0,1536,80);
 g.fillStyle='#503c32';g.font='bold 39px Georgia,serif';g.textAlign='center';
 for(const [x,title] of [[254,'LADDER  1'],[768,'F. D. N. Y.'],[1282,'ENGINE  7']])g.fillText(title,x,54);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(21.8,1.12),new T.MeshBasicMaterial({map:tex}));
 sign.position.set(...pt(0,.396,4.975));sign.rotation.order='ZXY';sign.rotation.set(Math.PI/2,0,(180-1.62)*rad,'ZXY');
 sign.scale.y=.48;obj.add(sign);
 return obj
}
function pedestrian(ctx,m){
 const b=new Batch(),wreck=new Batch(),width=12.19,span=60.96,dir=17.15;
 const {pt,box,rod}=fixture(b,[-115,20.6,0],dir);
 const grey=0x94a1a5,white=0xbdc5c4,blue=0x547381;
 // Estimated grade and approaches. Published clear span and width are 200 and 40 feet.
 box(0,0,6.62,99,width,1.11,grey);
 box(0,0,9.46,99,width-.38,4.96,blue);
 for(let y of [-1,1]){
  const c=y*(width/2-.14);
  for(let k=0;k<4;k++)box(0,c,7.44+k*1.42,98.91,.2,.084,white);
  for(let i=-24;i<=24;i++){
   const x=i*2.032;
   box(x,c,9.5,.088,.196,4.41,white);
   if(i%3===0&&i!==24)rod([x,c,7.3],[x+6.096,c,11.82],.22,grey,.15)
  }
  for(const h of [6.3,7.04,11.87,12.26])box(0,c,h,99.1,.43,.2,white);
  box(0,c,6.64,99,.16,.33,deep)
 }
 box(0,0,12.15,99,width,.47,white);
 for(let i=-12;i<=12;i++)box(i*4.064,0,12.43,.152,width,.17,grey);
 for(let u of [-1,1]){
  const x=u*(span/2+.73);
  for(const y of [-4.54,4.54]){
   box(x,y,3,1.46,1.57,6.38,0x929698);
   box(x,y,.44,1.89,2.08,.96,0x808682);
   for(const v of [-1,1])rod([x,y,3],[x+v*2.1,y,6.22],.51,steel,1.19)
  }
  box(x,0,5.9,2.15,width,.66,grey)
 }
 // Connector east of the clear span leads to the north mezzanine area.
 b.box(-48,35,6.55,42,12.2,1.14,grey,mark);
 b.box(-48,35,9.42,42,11.79,4.68,blue,mark);
 for(let i=0;i<20;i++)b.box(-68.5+i*2.11,35,9.47,.145,12.02,4.74,white,mark);
 b.box(-48,35,12.08,42,12.22,.66,white,mark);
 // The canopy is a visual landmark. Its extent and panes are schematic.
 b.box(-43,2,6.8,21.2,42,.21,0x758a8e,mark);
 for(let j=0;j<=14;j++){
  b.box(-43,3*j-19,6.94,21.4,.13,.27,white,mark);
  if(j%4===0)b.box(-52,3*j-19,3.34,.57,.59,6.81,white,mark)
 }
 for(let j=0;j<8;j++)b.box(-53+j*3,2,6.93,.097,42,.23,white,mark);
 const rng=U.gen(3357);
 for(let i=0;i<55;i++){
  let u=rng()*89-44,a=pt(u,rng()*12-6,rng()*1.85),h=.4+rng()*1.38;
  wreck.rod(a,add(a,[rng()*2-1,rng()-.5,rng()*.34],rng()*9+3),h,i%2?grey:steel,mark,h*.6)
 }
 const bridge=b.mesh(m),remains=wreck.mesh(m);
 ctx.scene.add(bridge,remains);bridge.name='North pedestrian bridge · West Street';
 return (t,opt)=>{
  const fallen=smooth(C1+7.8,C1+10.8,t);
  bridge.visible=opt.city&&fallen<1;bridge.scale.z=1-.92*fallen;
  remains.visible=opt.city&&fallen>0;remains.scale.z=Math.max(.002,fallen)
 }
}
U.makeDuaneLandmarks=(ctx,m)=>{
 const fire=house(ctx,m),bridge=pedestrian(ctx,m);
 return (t,opt)=>{fire.visible=opt.city&&!ctx.view.fitted;bridge(t,opt)}
}
})(SiteStudy);
