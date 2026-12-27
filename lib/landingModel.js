/* Separate, optional, anonymous scenarios. A model ID is a route key.
   Nothing here attaches a name, an injury or an outcome to a route.
   The 103 observations are a DIFFERENT data set. Never sum these sets. */
((U)=>{
'use strict';
const {S,H,move,pose,front,random,clock,END}=U;
const {min,max,sin,cos,exp,hypot,abs,atanh,log,cosh}=Math;
const towers=['','North','South'];
const floorTime=new Map(),g=9.80665;
const deck=(w,h)=>{
 const n=w*10000+Math.round(h*10);
 if(!floorTime.has(n)){
  let a=0,b=16;
  for(let i=0;i<16;i++){const m=(a+b)/2;if(front(w,m)>h)a=m;else b=m}
  floorTime.set(n,b)
 }
 return floorTime.get(n)
};
const nearBase=(x,y,w)=>max(abs(x-S.centre[w][0]),abs(y-S.centre[w][1]))<H;
// Same plan boundary used by the plaza. This covers the original block
// from Vesey to Liberty, with WTC 7 on a separate block to the north.
const site=[[-106,120,0],[215,113,0],[221,-152,0],[-34,-149,0],[-106,120,0]];
const within=(x,y)=>site.slice(0,4).every(([a,b],i)=>{
 const [c,d]=site[i+1];return (c-a)*(y-b)-(d-b)*(x-a)<=0
});
const district=(x,y)=>nearBase(x,y,1)||nearBase(x,y,2)?'tower':within(x,y)?'site':'outside';
const match=(r,where)=>!where||!!r.fit&&(r.band===where||
 where==='roof'&&r.fit.where.id>0&&r.fit.where.id!==8||where==='out'&&r.fit.outward);
const zone=(x,y,id)=>{
 if(id)return id===8?'Plaza fountain':id===130?'130 Liberty St':'WTC '+id+' roof';
 if(nearBase(x,y,1))return 'North footprint';
 if(nearBase(x,y,2))return 'South footprint';
 return within(x,y)?'Site ground':'Outside the WTC block'
};
const level=(id,h,t,x,y)=>U.peopleStudy.roof(id,h,t,x,y);
const terrain=(x,y,t)=>{
 const [id,h]=U.peopleStudy.support(x,y);
 return {id,h,z:level(id,h,t,x,y)}
};
function scenario(r,variant=0){
 const w=r.w,origin=r.origin,t0=r.begin,z=origin[2];
 const mark=w===1?359.6:304;
 const top=z>=mark;
 const seed=r.key;
 // Use the displayed roof transform while the upper section is coherent.
 // Else use the time at which the displayed lower wall reaches the floor.
 const held=top?(w===1?3.42:3.78)+random(seed*2159+171)*.91:deck(w,z);
 const release=t0+held;
 const during=t=>top?move(pose(w,max(0,t-t0)),origin):origin;
 const A=during(release),B=during(release-.05);
 const base=S.centre[w],rx=A[0]-base[0],ry=A[1]-base[1];
 const peripheral=min(1,hypot(rx,ry)/H),dir=Math.atan2(ry,rx);
 // Some perimeter routes receive an illustrative outward component.
 // There is no measured ejection speed or inference of a pressure source.
 const ox=origin[0]-base[0],oy=origin[1]-base[1];
 const margin=max(abs(ox),abs(oy)),outward=z>36&&margin>H-7.8&&random(seed*149+622)>.6;
 const normal=abs(ox)>abs(oy)?(ox>0?0:Math.PI):(oy>0?1:-1)*Math.PI/2;
 const direction=outward?normal+(random(seed*187+71)-.5)*1.25+.51*variant:dir+(random(14179+seed*41)-.5)*3.4+.74*variant;
 const scatter=(outward?5.3+random(seed*717+122)*5.6:(.38+random(seed*717+122)*1.68)*(.18+.82*peripheral))*(1+variant*.65);
 const vx=20*(A[0]-B[0])+scatter*cos(direction);
 const vy=20*(A[1]-B[1])+scatter*sin(direction);
 const vt=53+10*variant,vz=max(0,min(vt*.85,20*(B[2]-A[2])));
 const arg=atanh(vz/vt),norm=cosh(arg);
 function free(t){
  const dt=max(0,t-release),lon=-7.8*Math.expm1(-dt/7.8);
  return [A[0]+vx*lon,A[1]+vy*lon,A[2]-vt*vt/g*log(cosh(g*dt/vt+arg)/norm)]
 }
 // Detect entry into neighbouring building volumes between height samples
 // as well as crossings of their roofs. Stop at first contact.
 const heightAt=t=>{let [x,y,h]=free(t);return h-terrain(x,y,t).z-.18};
 let a=release,b=a+.10;
 for(let i=0;i<200&&heightAt(b)>0;i++){a=b;b+=.1}
 for(let j=0;j<14;j++){let m=(a+b)*.5;if(heightAt(m)>0)a=m;else b=m}
 const end=free(b),[x,y]=end,q=terrain(x,y,b);
 let where={x,y,h:q.h,id:q.id},side=end[2]<q.z-.20;
 // A side encounter does not imply an instantaneous jump to the roof.
 // Keep the last outside XY and let the point descend by that face.
 if(side){
  const [x0,y0]=free(a),outside=terrain(x0,y0,a);
  where={x:x0,y:y0,h:outside.h,id:outside.id,beside:q.id};
  const start=b;b+=.10;
  while(free(b)[2]>level(where.id,where.h,b,where.x,where.y)+.18&&b-start<20)b+=.1;
  let lo=start;
  for(let j=0;j<14;j++){
   let m=(lo+b)*.5;if(free(m)[2]>level(where.id,where.h,m,where.x,where.y)+.18)lo=m;else b=m
  }
 }
 const finish=b;
 function location(t){
  if(t<=t0)return origin;
  if(t<=release)return during(t);
  if(t>=finish)return [where.x,where.y,level(where.id,where.h,t,where.x,where.y)+.18];
  let p=free(t);return side&&t>=a?[where.x,where.y,p[2]]:p
 }
 return {top,outward,release,finish,where,location,vx,vy,vz}
}
function paths(r){
 if(r.samples)return r.samples;
 if(!r.fit)return [];
 let list=[r.fit];
 if(r.row){
  const f=r.fit;
  for(let sign of [-1,1])for(let far of [0,1])list.push(U.peopleStudy.flight(r.row,false,sign*min(5,.44*r.row.width),far?1.38:-.68,far?66:42,f.lateral))
 }else list.push(scenario(r,-1),scenario(r,1));
 return r.samples=list
}
function index(records){
 const byID=new Map(),rows=[];
 for(let r of records){
  if(r.fit){
   let {where:q,finish:t}=r.fit;
   r.band=district(q.x,q.y);r.zone=zone(q.x,q.y,q.id);r.end=t;
   if(q.beside)r.zone='Beside '+zone(q.x,q.y,q.beside).replace(' roof','');
  }else r.zone='No endpoint';
  rows.push(r);byID.set(r.id,r)
 }
 return {rows,byID}
}
let sims=null,observations=null;
const eligible=a=>a&&a.w<3&&!a.record&&a.exit==null&&a.end===clock[a.w].fail&&(a.unresolved||a.responder);
function model(){
 if(sims)return sims;
 const E=U.egressStudy,records=[];
 for(let a of E.build().people){
  if(!eligible(a))continue;
  const begin=clock[a.w].fail,p=E.state(a,begin-.0001);
  if(!p)continue;
  const r={id:a.id,w:a.w,agent:a,key:a.key,begin,origin:[p.x,p.y,p.z+.93],floor:p.floor,role:a.role};
  r.fit=scenario(r);records.push(r)
 }
 return sims=index(records)
}
function falls(){
 if(observations)return observations;
 const P=U.peopleStudy;
 return observations=index(P.fall.map(row=>{
  const fit=P.guess(row,{wpAssumption:false});
  return {id:row.key,w:row.w,row,begin:fit?.begin??row.t,floor:row.fl,origin:fit?fit.location(fit.begin):P.point(row,{},row.t),fit}
 }))
}
function distance(r){
 const [x,y]=r.fit.location(r.end);
 return hypot(x-r.origin[0],y-r.origin[1])
}
const get=mode=>mode==='falls'?falls():model();
const surface=(r,t=r.end)=>r.fit.location(max(t,r.end));
const offsets=(p,w)=>[p[0]-S.centre[w][0],p[1]-S.centre[w][1]];
U.landingStudy={get,model,falls,paths,eligible,towers,zone,distance,offsets,surface,terrain,supportAt:terrain,site,within,district,match}
})(SiteStudy);
