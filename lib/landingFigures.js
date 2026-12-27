/* Anonymous figures share the evacuation geometry. No identity linkage.
   The mesh and overlay sample identical positions, including on rewind. */
((U)=>{
'use strict';
const {T,smooth,random,C1,C2,landingStudy:L,peopleDesign:D}=U;
const {min,max,sin,cos,atan2}=Math;
const centre=['',...U.S.centre.slice(1)];
const pics={1:'1-7505',2:'2-8357'};
const which=r=>r.key??(r.row.idx+20139);
// Cache only top surface samples, never time-dependent animation state.
const surfaces=[];
function terrain(mesh,id){
 const g=mesh.geometry,p=g.getAttribute('position'),indices=g.index?.array;
 const tiles=new Map();
 const key=(x,y)=>Math.floor(x/5)+8192*Math.floor(y/5);
 for(let i=0;i<(indices?.length||p.count);i+=3){
  const a=indices?indices[i]:i,b=indices?indices[i+1]:i+1,c=indices?indices[i+2]:i+2;
  const x=p.getX(a),y=p.getY(a),z=p.getZ(a),u=p.getX(b)-x,v=p.getY(b)-y,q=p.getX(c)-x,h=p.getY(c)-y;
  const det=u*h-v*q;if(Math.abs(det)<.0001)continue;
  const plane=[x,y,z,u,v,q,h,p.getZ(b)-z,p.getZ(c)-z,1/det];
  for(let ix=Math.floor((x+min(0,u,q))/5);ix<=Math.floor((x+max(0,u,q))/5);ix++)
   for(let iy=Math.floor((y+min(0,v,h))/5);iy<=Math.floor((y+max(0,v,h))/5);iy++){
    let k=ix+8192*iy;
    if(!tiles.has(k))tiles.set(k,[]);
    tiles.get(k).push(plane)
   }
 }
 surfaces[id]={height(x,y){
  let a=tiles.get(key(x,y)),top=0;if(!a)return 0;
  for(let r of a){
   let dx=x-r[0],dy=y-r[1],u=(dx*r[6]-dy*r[5])*r[9],v=(dy*r[3]-dx*r[4])*r[9];
   if(u>=0&&v>=0&&u+v<=1)top=max(top,r[2]+u*r[7]+v*r[8])
  }
  return top
 }}
}
function over(r,p,t){
 if(t<r.end-1.24)return p;
 let [x,y,z]=p;
 if(!r.layer&&surfaces[1]){
  const q=r.fit.where;r.layer=[0,surfaces[1].height(q.x,q.y),surfaces[2].height(q.x,q.y)]
 }
 let floor=0;
 if(U.groundStudy?.topAt)floor=U.groundStudy.topAt(x,y,t);
 else if(r.layer)floor=max(r.layer[1]*smooth(9.1,17,t-C1),r.layer[2]*smooth(9.1,17,t-C2));
 return [x,y,max(z,floor+.164)]
}
function at(r,t){
 let v=r.fit;
 if(t<r.begin&&r.agent){
  const p=U.egressStudy.state(r.agent,t);
  return p?[p.x,p.y,p.z+.93]:r.origin
 }
 const p=v.location(t);return over(r,p,t)
}
function make(ctx){
 let far=null,near=null,n=0;
 const layer=new T.Group();layer.name='Anonymous position estimates';ctx.scene.add(layer);
 const traces=L.coverage.patches(layer);
 const M=new T.Matrix4(),point=new U.V(),joints=new Float32Array(37);
 const transfer=U.windowTransfer(ctx);
 let current,population=false;
 const frame={shown:0,held:0,released:0};
 const pair=j=>(Math.round(2047*joints[j])+2048)*4096+Math.round(2047*joints[j+1])+2048;
 // An illustrative material on anonymous articulated models only.
 // Use elapsed event seconds, not rendered frame count or wall time.
 function finish(r,t){
  if(!r.agent||r.agent.record||!r.fit||ctx.options.charcoal===false||
     !L.coverage.on(r,current)||t<r.fit.release)return 0;
  const d=L.coverage.plan(r,current.draw);
  if(d.groups.length<2||t<d.start)return 0;
  const u=t-d.start;
  return 1e-9+.48*smooth(0,2.9,u)+.29*smooth(.8,12,u)+.23*smooth(7,141,u)
 }
 function figure(r,t,selected,p,detailed){
  const seed=which(r),f=r.fit,elapsed=t-(f.release??f.t0??r.begin);
  const length=r.end-(f.release??f.t0??r.begin);
  const look=D.look(seed,r.agent?.role??0),scale=look.height;
  const frac=smooth(0,.54,elapsed);
  let yaw=atan2(r.origin[1]-centre[r.w][1],r.origin[0]-centre[r.w][0]);
  if(r.agent&&t<r.begin){
   const prior=U.egressStudy.state(r.agent,t)?.yaw??yaw;
   yaw+=(1-smooth(r.begin-1.54,r.begin,t))*atan2(sin(prior-yaw),cos(prior-yaw))
  }
  yaw+=frac*(random(675*seed)-.5)*1.72;
  const group=detailed&&near.count<near.k?near:far;
  const i=group.count++,a=group.attrs;
  D.joints(seed,length,elapsed,joints);
  if(r.agent?.lastFloor&&elapsed<.33){
   p=p.slice();
   transfer(r,t,look,yaw,joints,p,!population)
  }
  if(elapsed<0)frame.held++;else frame.released++;
  frame.shown++;
  const h=p[2]+(.916*scale-.93)*(1-frac)+scale*joints[36]-(.177-.158*scale)*smooth(-.025,.14,t-r.end);
  a.atYaw.setXYZW(i,p[0],p[1],h,yaw);
  a.dress.setXYZW(i,...look.dress);a.swatch.setXYZW(i,...look.colors);
  a.style.setXYZW(i,look.style[0]+look.role*16384+(selected?131072:0),look.shoulders,look.waist,look.hips);
  const level=finish(r,t);
  a.surfaceState.setXYZW(i,level,random(7141*seed+31),
    !population&&ctx.options.throughDust&&r.agent&&!r.agent.record?1:0,
    level>0?1:0);
  a.rootQ.setXYZW(i,joints[0],joints[1],joints[2],joints[3]);
  for(let k=0;k<4;k++){
   const j=4+k*8;
   a[D.bones[k]].setXYZW(i,pair(j),pair(j+2),pair(j+4),pair(j+6))
  }
  const c=current;
  if(L.coverage.active(c))group.section(i,r,c,t,look,joints,yaw,p[0],p[1],h);
  n++
 }
 function update(t,o,override=null){
  frame.shown=frame.held=frame.released=0;
  population=!!override;
  layer.visible=false;n=0;traces.reset();
  const c=current=override||ctx.landing;
  const own=c?.enabled;
  if(!override&&(own&&c.recover||!o.fallFigures||o.slice||o.cutaway||o.isolate||ctx.deckCut||o.exposeHeat||ctx.view.fitted||(!own&&o.people&&o.peopleOnly&&o.personIndex)))return;
  if(!own&&t<C2)return;
  if(!own){
   current=L.displaySettings;
   current.sections=o.schematicParts!==false;current.stains=o.contactMarks!==false
  }
  // At skyline scales the full-height figure projects below a pixel.
  const h=ctx.view.dims[1],v=ctx.view.view,px=h*1.73/v[5];
  if(!own&&px<.85)return;
  if(!far){far=D.batch(layer,2700,false,true);near=D.batch(layer,414,true,true);
   L.coverage.useBatch(far);L.coverage.useBatch(near)
  }
  far.count=near.count=0;
  const group=own?c.rows:L.model().rows;
  M.multiplyMatrices(ctx.camera.projectionMatrix,ctx.camera.matrixWorldInverse);
  const cam=ctx.camera,coef=h*1.78*cam.projectionMatrix.elements[5]*.5;
  for(let r of group){
   if(!r.fit||own&&c.alone&&r!==c.active)continue;
   if(!own&&!o.towers&&t<r.fit.release)continue;
   if(t<r.begin-(r.agent&&own&&!override?3:0))continue;
   const p=at(r,t);
   point.set(...p).applyMatrix4(M);
   const active=own&&c.active===r;
   if(!active&&(point.x< -1.4||point.x>1.4||point.y< -1.5||point.y>1.5||point.z< -1||point.z>1)){
    if(!L.coverage.on(r,current)||t<r.fit.release||Math.hypot(cam.position.x-p[0],cam.position.y-p[1],cam.position.z-p[2])>v[5]*3+70)continue;
    const data=L.coverage.plan(r,current.draw);
    if(t<data.start||!data.groups.some(a=>{
     if(a.base)return false;
     point.set(...L.coverage.here(a,t)).applyMatrix4(M);
     return Math.abs(point.x)<1.24&&Math.abs(point.y)<1.24&&Math.abs(point.z)<=1
    }))continue
   }
   traces.add(r,t,current,active&&c.clear);
   const size=coef/Math.max(1,Math.hypot(p[0]-cam.position.x,p[1]-cam.position.y,p[2]-cam.position.z));
   figure(r,t,active&&c.clear,p,active||size>24)
  }
  layer.visible=n>0;
  far.finish();near.finish();traces.finish()
 }
 function clear(){layer.visible=false;n=0;traces.reset()}
 return {update,clear,traces,frame,get count(){return n},layer}
}
function optics(ctx,o){
 if(!(ctx.landing?.enabled&&ctx.landing.clear))return o;
 return {...o,clouds:false,smoke:false,puffs:false,trails:false,fires:false,siteSmoke:false,sevenDust:false,illustrateHeat:false,floorHeat:false}
}
L.displaySettings={enabled:true,mode:'model',sections:true,stains:true,draw:1,represented:false};
Object.assign(L,{make,terrain,at,pics,optics})
})(SiteStudy);
