/* Same anonymous scenarios as the floor view. The replay's opaque glass,
   columns, floor edges and smoke decide what can be seen from outside. */
((U)=>{
'use strict';
const {T,H,escapeRoutes:R,egressStudy:E,windowView,wall}=U;
const {max,min,abs,floor,round}=Math;
const toward=['North','East','South','West'];
function anchor(w,f,t,face=null){
 const west=w===1&&f===95&&t>=32310&&t<=32760;
 const zone=U.refuge.zone(w,f,t);
 const westRow=west&&(face===3||face===null);
 let u=14.5*1.016,side=westRow?3:face;
 if(!westRow){
  const [x,y]=R.centre[w],bays=Array.from({length:4},()=>new Float32Array(60));
  let score=0;
  // Frame the group most likely to be visible through the charted openings.
  for(const a of E.build().people){
   if(a.w!==w||a.lastFloor!==f||t<a.cut)continue;
   const q=E.state(a,t);if(!q?.estimate)continue;
   const dx=q.x-x,dy=q.y-y,j=abs(dx)>abs(dy)?dx>0?1:3:dy>0?0:2;
   if(face!==null&&face!==j)continue;
   const z=max(abs(dx),abs(dy)),bay=[dx,-dy,-dx,dy][j]/1.016+29.5,k=round(bay);
   if(z<26||k<1||k>58)continue;
   const {fc,sm}=zone.faces[j];
   const visible=fc[k]===1?(sm[k]===1?.4:1):.006;
   const wt=visible*(1-abs(k-bay)*1.36)/(1+(H-z)*.22);
   for(let m=max(3,k-5);m<=min(56,k+5);m++)bays[j][m]+=wt*(1-abs(m-k)*.16)
  }
  for(let j=0;j<4;j++)for(let k=3;k<=56;k++)if(bays[j][k]>score){
   u=(k-29.5)*1.016;side=j;score=bays[j][k]
  }
  if(!score){
   const bank=zone.best.find(b=>b.face===face)||zone.best[0];
   side=face??bank.face;u=(bank.bay-29.5)*1.016
  }
 }
 const corner=w===1&&f>=103&&f<=106&&f!==105&&t>=33120&&t<35460;
 return [...wall(w,side,u,R.height(w,f)+(corner?1.59:1.48),-.6),90*side,corner?3.5:1.7,corner?4.83:west&&side===3?5.6:8.3,16]
}
// Match the vertex shader for the oscillation of the South Tower.
function shift(z,d){
 if(!d)return 0;
 if(z<262)return d[0]*Math.pow(max(0,z/262),1.42);
 return z<344?U.mix(d[0],d[1],(z-262)/82):U.mix(d[1],d[2],(z-344)/46)
}
// Feet follow the two triangles in the actual deformed plate.
function surface(row,x,y){
 if(!row)return -.035;
 const {n}=U.bending,a=row.colliding?row.sag:row.values;
 const u=(.5+x/(H*2))*(n-1),v=(.5-y/(H*2))*(n-1);
 const i=floor(u),j=floor(v),k=j*n+i,r=u-i,s=v-j;
 return r+s<=1?a[k]*(1-r-s)+a[k+1]*r+a[k+n]*s:
  a[k+1+n]*(r+s-1)+a[k+n]*(1-r)+a[k+1]*(1-s)
}
function make(ctx){
 const {scene,camera,view}=ctx,outer=new T.Group();scene.add(outer);
 outer.name='Inside open windows · upper floor estimates';
 let people=null,rows=null;
 const p=new T.Vector3(),vp=new T.Matrix4(),fr=new T.Frustum();
 const info={target:null,drawn:0,spots:[]};
 function build(){
  people=U.makeWalkers(outer,true);
  const floors=new Map();rows=[];
  for(const a of E.build().people)if(a.lastFloor){
   const f=a.lastFloor,w=a.w,key=w*120+f;
   if(!floors.has(key)){
    const [x,y]=R.centre[w],z=R.height(w,f);
    const box=new T.Box3(new T.Vector3(x-H,y-H-1,z),new T.Vector3(x+H,y+H+1,z+2.1));
    const row={w,f,x,y,z,box,slab:ctx.liveDecks?.[w]?.find(v=>v.f===f),group:[]};
    rows.push(row);floors.set(key,row)
   }
   floors.get(key).group.push(a)
  }
 }
 function update(t,opt){
  info.spots.length=0;info.opening=null;info.focus=null;info.target=null;info.drawn=0;let best=.97;outer.visible=false;
  const [tx,ty,tz,,,span]=view.view;
  if(!opt.windowPeople||view.fitted||ctx.deckCut||opt.exposeHeat||opt.isolate||opt.slice||opt.cutaway||opt.floorFailure||
   t<U.A1||t>=U.C1||span>108||tz<224||tz>475)return;
  if(!people)build();
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  fr.setFromProjectionMatrix(vp);
  const d=U.sway?.offsets(t,opt),cam=camera.position,q={};
  people.begin(0,t,view.dims[1]*1.74/span);
  for(const {w,f,group,x,y,z,box,slab} of rows){
   if(!windowView.allowed(w,f,t)||!fr.intersectsBox(box))continue;
   const dy=w===2?shift(z+1,d):0;
   for(const a of group){
    if(ctx.showStreetActor&&!ctx.showStreetActor(a))continue;
    if(t<a.cut||!E.state(a,t,q,true)?.estimate)continue;
    if(max(abs(q.x-x),abs(q.y-y))<23.5&&span>56)continue;
    q.z+=surface(slab,q.x-x,q.y-y);
    q.y+=dy;
    if(!fr.containsPoint(p.set(q.x,q.y,q.z+1.22))&&span<55){
     p.z+=.65;if(!fr.containsPoint(p))continue
    }
    if(q.press>.1&&span<32){
     p.set(q.x,q.y,q.z+1.36).applyMatrix4(vp);
     const score=p.x*p.x+p.y*p.y+.079*q.tier;
     if(score<best&&p.z>=-1&&p.z<=1){
      const [face,bay]=q.bay;
      const [nx,ny]=U.outward[face];
      const eyeInside=max(abs(cam.x-x),abs(cam.y-y))<H;
      if(eyeInside?E.floorAt(w,cam.z)===f:(cam.x-x)*nx+(cam.y-y)*ny>H-.5){
       best=score;info.focus={id:a.id,w,f,face,bay}
      }
     }
    }
    if(ctx.walk?.room?.w===w&&Math.hypot(cam.x-q.x,cam.y-q.y)<.46&&abs(q.z+1-cam.z)<1.3)continue;
    if(q.signal>.99&&a.id==='1-7821')info.opening=[q.x,q.y,q.z+1.32];
    people.add(q,true,false,false);
    // Do not pick people on the opposite face through an opaque tower.
    const inside=max(abs(cam.x-x),abs(cam.y-y))<H;
    if(inside?E.floorAt(w,cam.z)===f:(cam.x-x)*Math.sign(q.x-x)>H-.5&&abs(q.x-x)>23||(cam.y-y)*Math.sign(q.y-y)>H-.5&&abs(q.y-y)>23)
     info.spots.push(a,q.x,q.y,q.z)
   }
  }
  people.finish();info.drawn=people.bodies;outer.visible=info.drawn>0;
  // Only offer the return button when the camera target is at the wall.
  // The count is a rendering statistic. It cannot measure visible people.
  if(span>22)return;
  for(const w of [1,2]){
   const [x,y]=R.centre[w],dx=tx-x,dy=ty-y;
   const side=abs(dx)>abs(dy)?dx>0?1:3:dy>0?0:2;
   const f=E.floorAt(w,tz);
   if(!windowView.allowed(w,f,t)||tz>R.height(w,110)+4||abs(max(abs(dx),abs(dy))-H)>3.5)continue;
   if([cam.y-y,cam.x-x,y-cam.y,x-cam.x][side]<H)continue;
   info.target={w,f,side,face:toward[side],u:[dx,-dy,-dx,dy][side]};
   break
  }
 }
 return {update,info}
}
U.windowExterior={make,anchor,surface,shift}
})(SiteStudy);
