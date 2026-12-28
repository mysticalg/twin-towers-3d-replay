/* Two separate experiments. A synthetic distribution describes recovery
   coverage. An independent random draw assigns paths to six mannequin
   sections. Recovery CANNOT be inverted to get a break-up or impact.
   No names, reports, observed falls or known finds are input to either. */
((U)=>{
'use strict';
const {T,gen,smooth,mix,landingStudy:L,peopleDesign:D}=U;
const {abs,sin,cos,atan2,hypot,min,max,floor,sqrt}=Math;
// Adams et al. (2022), Forensic Science International 340, 111440.
// N, percentage mean / SD / median from table 2. Each q is an invented
// monotone quantile curve (increments .05). It fits the three summaries
// and approximates the boxes in figure 4. No access to individual data.
const rows=[
 {w:1,hi:true,label:'North · 92+',n:764,m:37.33,sd:36.53,med:20,q:[1,1.467,1.943,2.463,3.106,4.015,5.413,7.316,9.951,13.858,20,29.845,40.878,51.443,61.008,70.447,82.344,92.356,98.246,100,100]},
 {w:2,hi:true,label:'South · 77+',n:390,m:34.01,sd:35.6,med:15,q:[1,1.357,1.837,2.468,3.21,3.979,4.666,5.595,7.181,10.024,15,23.359,32.918,42.322,51.409,61.585,76.202,89.249,97.338,100,100]},
 {w:1,hi:false,label:'North · ≤91',n:86,m:76.19,sd:32.4,med:95.5,q:[6.48,13.534,20.398,27.161,34.813,45.88,65.109,82.719,93.032,95.5,95.5,98.702,99.553,99.553,99.553,99.553,100,100,100,100,100]},
 {w:2,hi:false,label:'South · ≤76',n:30,m:81.1,sd:18.9,med:87.5,q:[32.047,41.29,49.972,57.717,64.372,70.1,75.536,79.994,83.291,85.622,87.5,89.763,91.883,93.617,94.945,96.04,97.25,98.316,99.119,99.651,100]}
];
const code=r=>r.w-1+(r.floor>=(r.w===1?92:77)?0:2);
const sample=(row,rank)=>{let j=min(19,floor(20*rank));return mix(row.q[j],row.q[j+1],20*rank-j)};
const weights=[40,10,8,8,17,17]; // 100 illustrative display units, NOT body mass
const names=['Torso','Head','Left arm','Right arm','Left leg','Right leg'];
const ok=r=>!!r?.agent&&!!r.fit&&L.eligible(r.agent)&&r.floor>0&&!r.row&&!r.agent.record;
const normalize=n=>Number.isInteger(+n)&&+n>0&&+n<=9999?+n:1;
function shuffle(a,s){
 for(let j=a.length-1;j>0;j--){const k=floor(s()*(j+1));[a[k],a[j]]=[a[j],a[k]]}
 return a
}
let seed=-1,table=new Map(),stats=[];
function build(n){
 n=normalize(n);
 if(n===seed)return;
 seed=n;table.clear();stats=[];
 const groups=rows.map(()=>[]);
 for(let r of L.model().rows)if(ok(r))groups[code(r)].push(r);
 for(let i=0;i<4;i++){
  const group=groups[i],m=group.length,src=rows[i];
  const rng=gen(14535201+n*20107+i*1201);
  shuffle(group,rng);
  let av=0,ss=0,median=0;
  for(let j=0;j<m;j++){
   const r=group[j],pct=sample(src,(j+.5)/m);
   av+=pct;ss+=pct*pct;
   if(abs(j-(m-1)*.5)<=.5)median+=pct/(m%2?1:2);
   const rr=gen(8390021+4693*r.key+85609*n);
   let balance=pct;
   const per=Array(6).fill(0);
   for(let k of shuffle([0,1,2,3,4,5],rr)){
    const value=min(weights[k],max(0,balance));per[k]=value/weights[k];balance-=value
   }
   table.set(r,{pct,per,src,seed:n,r})
  }
  av/=max(1,m);stats.push({m,mean:av,median,sd:sqrt(max(0,ss/max(1,m)-av*av))})
 }
}
function details(r,n){if(!ok(r))return null;build(n);return table.get(r)}
const eligible=c=>!!c?.enabled&&!c.recover&&c.mode==='model';
const active=c=>eligible(c)&&!!c.sections;
const on=(r,c)=>active(c)&&ok(r);
const yawOf=(r,t)=>{
 const [x,y]=U.S.centre[r.w];
 return atan2(r.origin[1]-y,r.origin[0]-x)+smooth(0,.54,t-r.fit.release)*(U.random(675*r.key)-.5)*1.72
};
const Y=new T.Quaternion(),Q=new T.Quaternion(),A=new T.Vector3(),B=new T.Vector3(),Z=new T.Vector3(0,0,1);
// World-space reference points of the existing two-link rig. Its frame
// is reused at release, including the shoulder/hip width of this model.
function joint(k,out,look,joints,yaw){
 const arm=k<4,side=k%2===0?1:-1;
 Y.setFromAxisAngle(Z,yaw);
 if(k<2)return out.set(0,0,k?.738:.284).applyQuaternion(Q.fromArray(joints)).applyQuaternion(Y).multiplyScalar(look.height);
 const j=(arm?4:20)+(side<0?4:0);
 out.set(0,side*(arm?.211*look.shoulders:.098*look.hips),arm?.544:0).applyQuaternion(Q.fromArray(joints));
 out.add(A.set(0,0,arm?-.288:-.391).applyQuaternion(Q.fromArray(joints,j)));
 out.add(A.set(0,0,arm?-.02:-.055).applyQuaternion(Q.fromArray(joints,j+8)));
 return out.applyQuaternion(Y).multiplyScalar(look.height)
}
const support=(x,y,t)=>{
 const s=L.supportAt(x,y,t);
 return max(s.z,U.groundStudy?.topAt?.(x,y,t)||0)
};
const radii=[.18,.132,.079,.079,.105,.105];
const ground=(p,t)=>p.base?L.at(p.r,t)[2]-.164:max(U.peopleStudy.roof(p.id,p.h,t,p.x,p.y),U.groundStudy?.topAt?.(p.x,p.y,t)||0);
const frac=(a,t)=>-Math.expm1(-max(0,t-a.start)/a.tau)*a.tau;
function raw(a,t){
 const q=max(0,t-a.start),h=frac(a,t);
 return [a.from[0]+a.vx*h,a.from[1]+a.vy*h,a.from[2]+(a.vz+9.81*a.tau)*h-9.81*a.tau*q]
}
function position(a,t){
 if(a.base)return L.at(a.r,t);
 if(t>=a.end)return [a.x,a.y,ground(a,t)+a.radius];
 return raw(a,t)
}
const tmp=new Float32Array(37);
function plan(r,n){
 const data=details(r,n);if(!data||data.paths)return data;
 const {release,where}=r.fit;
 const rng=gen(r.key*3181+554737*data.seed+15491),span=max(0,r.end-release);
 const look=D.wardrobe(r.agent);
 // Independent of completeness. A closed mannequin can be incomplete
 // in the recovery model, or six sites can account for all 100 units.
 const start=release+min(span*.66,.38+span*(.05+rng()*.46));
 const order=shuffle([1,2,3,4,5],rng);
 const count=span<.45?0:floor(rng()*6);
 const main={base:true,k:0,r,start,end:r.end,x:where.x,y:where.y,id:where.id,h:where.h,radius:.164};
 const paths=[main],groups=[main];
 const p=L.at(r,start),q=L.at(r,start-.035);
 const yaw=yawOf(r,start);
 D.joints(r.key,span,start-release,tmp);
 const h0=p[2]+(.916*look.height-.93)*(1-smooth(0,.54,start-release))+look.height*tmp[36];
 let last=r.end,farthest=0;
 for(let k=1;k<6;k++){
  if(order.indexOf(k)>=count){paths[k]=main;continue}
  const d=joint(k,B,look,tmp,yaw);
  const dir=6.283185*rng(),speed=.47+rng()*1.92;
  const from=[p[0]+d.x,p[1]+d.y,h0+d.z];
  const a={k,r,start,from,tau:3.8+2.32*rng(),radius:radii[k]*look.height,
   vx:(p[0]-q[0])/.035+speed*cos(dir),vy:(p[1]-q[1])/.035+speed*sin(dir),
   vz:(p[2]-q[2])/.035+1.6*(rng()-.55),
   spin:(rng()-.5)*4.2,pitch:(rng()-.5)*3.83};
  let lo=start,hi=start+.12;
  // Earliest intersection with the illustrated roof or debris surface.
  const free=t=>{const [x,y,z]=raw(a,t);return z>support(x,y,t)+a.radius};
  while(hi<start+21&&free(hi)){lo=hi;hi+=.12}
  for(let j=0;j<13;j++){const t=(lo+hi)/2;if(free(t))lo=t;else hi=t}
  let [x,y,z]=raw(a,hi);
  // Side contact stops lateral motion at the outer edge of the building.
  if(support(x,y,hi)+a.radius-z>.075){
   a.lock=lo;[x,y]=raw(a,lo);
   const freeZ=t=>raw(a,t)[2]>support(x,y,t)+a.radius;
   while(hi<start+21&&freeZ(hi)){lo=hi;hi+=.12}
   for(let j=0;j<13;j++){const t=(lo+hi)/2;if(freeZ(t))lo=t;else hi=t}
  }
  const {id,h}=L.supportAt(x,y,hi);
  Object.assign(a,{x,y,id,h,end:hi});
  paths[k]=a;groups.push(a);last=max(last,hi);farthest=max(farthest,hypot(x-where.x,y-where.y))
 }
 for(let a of groups){
  a.items=paths.map((v,k)=>v===a?k:-1).filter(k=>k>=0);
  a.total=a.items.reduce((v,k)=>v+weights[k]*data.per[k],0);
  a.zone=L.zone(a.x,a.y,a.id)
 }
 return Object.assign(data,{paths,groups,start,last,farthest})
}
function finish(r,c){return on(r,c)?plan(r,c.draw).last:r?.end}
function here(a,t){if(a.lock&&t>a.lock&&t<a.end)return [a.x,a.y,raw(a,t)[2]];return position(a,t)}
function current(c,r,t){
 const data=on(r,c)&&plan(r,c.draw);
 return data&&c.part>=0&&t>=data.start?here(data.paths[c.part],t):L.at(r,t)
}
// A display convention for split, anonymous symbols. Independent of
// study percentages, hidden regions, impact locations and flight paths.
function displayScale(d,a,t){
 if(!d||d.groups.length<2||t<=d.start)return 1;
 const u=U.random(d.r.key*1297+d.seed*863+a.k*7333);
 const target=a.base?.55+.24*u:.26+.29*u;
 return mix(1,target,smooth(d.start,d.start+min(.98,max(.08,(a.end-d.start)*.55)),t))
}
const visits=new WeakMap();
function patina(a,t){
 const key=a.base?a.r:a;
 let dust=visits.get(key);
 if(dust===undefined&&U.dustFront?.arrival){
  dust=U.dustFront.arrival(a.x,a.y);visits.set(key,dust)
 }
 // An estimated colour change, with a faster transition in the dust.
 const age=t-a.end;
 return max(smooth(4,185,age),t>dust?smooth(0,8,t-max(a.end,dust)):0)
}
L.coverage={displayScale,patina,rows,names,weights,code,ok,normalize,details,plan,sample,active,eligible,on,joint,here,ground,current,finish,
 stats:n=>{build(n);return stats}}
})(SiteStudy);
