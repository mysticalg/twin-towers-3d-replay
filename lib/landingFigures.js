/* Anonymous figures share the evacuation geometry. No identity linkage.
   The mesh and overlay sample identical positions, including on rewind. */
((U)=>{
'use strict';
const {T,smooth,random,C1,C2,landingStudy:L}=U;
const {min,max,sin,cos,hypot,atan2,PI}=Math;
const centre=['',...U.S.centre.slice(1)];
const clothing=['70a79e','93b8c2','526675','887062','b5a384','7993a3','439686','47687b','746981','95acb7','687c89','718c93','91b6c7','c2c5bc','9d775d'].map(x=>U.color(parseInt(x,16)));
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
 return [x,y,max(z,floor+.20)]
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
 let geo=null,mesh=null,attribute={},n=0;
 const layer=new T.Group();layer.name='Anonymous position estimates';ctx.scene.add(layer);
 function build(){
  const spec=U.landingGeometry();geo=spec.geometry;
  for(let name of ['atYaw','dress','gait','waiting','settle']){
   const a=new T.InstancedBufferAttribute(new Float32Array(4*2700),4);
   a.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,a);attribute[name]=a
  }
  mesh=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:spec.vertexShader,fragmentShader:spec.fragmentShader,defines:{LANDING:1}}));
  mesh.frustumCulled=false;mesh.name='Position estimates';layer.add(mesh)
 }
 const M=new T.Matrix4(),point=new U.V();
 function figure(r,t,selected,p){
  const seed=which(r),u=random(seed*147+505),f=r.fit;
  const tau=t-(f.release??f.t0??r.begin),remaining=r.end-t;
  const held=tau<0;
  const fwd=smooth(0,.91,tau),soften=smooth(.02,1.16,remaining);
  const air=fwd*soften;
  const turn=seed%2===0?-1:1,angle=PI*(u>.5?.5:-.5);
  const rot=turn*(.58+.31*random(seed*117));
  const phases=6.283*random(seed*711);
  const fall=max(0,tau+min(remaining,0)),sway=sin(phases+2.6*fall);
  const ease=smooth(-.06,.52,tau);
  let tilt=ease*(angle+(turn*1.18*sin(tau*1.32+phases)-.31)*soften);
  let yaw=atan2(r.origin[1]-centre[r.w][1],r.origin[0]-centre[r.w][0]);
  let roll=(1-soften)*(.59-u*1.31)+soften*(.57*sway+.21*turn);
  if(held&&r.agent&&t<r.begin){
   const from=U.egressStudy.state(r.agent,t)?.yaw??yaw;
   yaw+=(1-smooth(r.begin-1.15,r.begin,t))*atan2(sin(from-yaw),cos(from-yaw))
  }
  const spin=rot*(1.8+min(fall,11)*.51);
  yaw+=ease*(spin+.21*air*cos(phases+2*fall));
  const color=clothing[seed%clothing.length],scale=.92+.097*u;
  // A neutral posture keeps body orientation synthetic and non-identifying.
  const settle=smooth(-.46,0,-remaining);
  attribute.atYaw.setXYZW(n,p[0],p[1],p[2]-.93*(1.-scale)*(1.-ease)+.028*settle,yaw);
  attribute.gait.setXYZW(n,phases+2.71*fall,air*.78,0,0);
  attribute.waiting.setXYZW(n,0,0,0,0);
  attribute.dress.setXYZW(n,...color,scale);
  attribute.settle.setXYZW(n,tilt,ease*roll,(.34+.51*random(seed*619))*(.60*ease+.55*air),selected?1:0);n++
 }
 function update(t,o){
  layer.visible=false;n=0;
  const c=ctx.landing;
  const own=c?.enabled;
  if(own&&c.recover||!o.fallFigures||o.slice||o.cutaway||o.isolate||ctx.deckCut||o.exposeHeat||ctx.view.fitted||(!own&&o.people))return;
  if(!own&&t<C2-3)return;
  // At skyline scales the full-height figure projects below a pixel.
  const h=ctx.view.dims[1],v=ctx.view.view,px=h*1.73/v[5];
  if(!own&&px<1.14)return;
  if(!geo)build();
  const group=own?c.rows:L.model().rows;
  M.multiplyMatrices(ctx.camera.projectionMatrix,ctx.camera.matrixWorldInverse);
  for(let r of group){
   if(!r.fit||own&&c.alone&&r!==c.active)continue;
   if(t<r.begin-(r.agent?3:0))continue;
   const p=at(r,t);
   point.set(...p).applyMatrix4(M);
   if(point.x< -1.4||point.x>1.4||point.y< -1.5||point.y>1.5||point.z< -1||point.z>1)continue;
   figure(r,t,own&&c.active===r&&c.clear,p)
  }
  if(n>0){
   layer.visible=true;geo.instanceCount=n;
   for(let a of Object.values(attribute)){
    a.clearUpdateRanges?.();a.addUpdateRange?.(0,n*4);a.needsUpdate=true
   }
  }
 }
 return {update,get count(){return n},layer}
}
function optics(ctx,o){
 if(!(ctx.landing?.enabled&&ctx.landing.clear))return o;
 return {...o,clouds:false,smoke:false,puffs:false,trails:false,fires:false,siteSmoke:false,sevenDust:false,illustrateHeat:false,floorHeat:false}
}
Object.assign(L,{make,terrain,at,pics,optics})
})(SiteStudy);
