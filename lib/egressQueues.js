/* Time at each landing. For each direction and lane, sort entrances to the
   lower flight and separate intermediate passage times in the same order.
   No recorded starting level, scheduled exit or impact anchor is shifted. */
((U)=>{
'use strict';
const {escapeRoutes:R,clamp,mix}=U;
const {min,max,abs,floor,cos,PI,sin}=Math;
function arrange(people){
 const pools={};let points=0;
 for(const a of people){
  const w=a.w,s=a.a;
  for(const p of a.steps){
   if(p.kind!=='stairs'||p.lo-p.hi<2||a.responder)continue;
   const n=p.lo-p.hi;
   const times=p.times=new Float32Array(n+1);
   times[0]=p.end;times[n]=p.start;
   const pool=pools[[w,s,a.lane>0].join()]??={r:R.stairs[w][s],items:[]};
   const rate=(p.end-p.start)/(p.d0-p.d1);
   pool.items.push({p,rate,bottom:p.hi,final:p.lo,times,ix:0,cap:0,fst:0,want:0,a});
   points+=n+1
  }
 }
 for(const {r,items}of Object.values(pools)){
  const gap=r.w===1?2.64:r.w===2?1.97:2.18;
  const q=r.levels;
  const order=items.sort((a,b)=>a.p.end-b.p.end);
  for(let f=r.bottom+1;f<q.length;f++){
   const rows=[];
   for(const v of order){
    if(v.bottom>=f||v.final<=f)continue;
    const i=f-v.bottom;
    v.ix=i;const j=v.times[i-1];
    const pace=min(v.rate*.76,.95);
    v.fst=v.p.start+pace*(v.p.d0-q[f]);
    v.cap=max(v.fst,j-pace*(q[f]-q[f-1]));
    v.want=v.p.end-v.rate*(q[f]-v.p.d1);
    rows.push(v)
   }
   rows.sort((a,b)=>a.times[a.ix-1]-b.times[b.ix-1]);
   let upper=1e20;
   for(let i=rows.length-1;i>=0;i--){
    const v=rows[i];
    v.hi=max(v.fst,min(v.cap,upper-gap));upper=v.hi
   }
   let lower=-1e20;
   for(const v of rows){
    const val=min(v.hi,max(lower+gap,v.fst,v.want));
    v.times[v.ix]=val;lower=val
   }
  }
 }
 return points
}
// Split each flight into short strides with a pause near a landing.
// The derivative stays positive to keep steps reversible and ordered.
function coordinate(p,r,t,o){
 const a=p.times,n=a.length-1;
 let lo=0,hi=n;
 while(lo+1<hi){const m=(lo+hi)>>1;if(a[m]>t)lo=m;else hi=m}
 const v=a[lo]-a[hi],u=clamp((t-a[hi])/v),d0=r.levels[p.hi+hi],d1=r.levels[p.hi+lo];
 const easing=2*PI*u;
 o.d=mix(d0,d1,u-.16*sin(easing)/(2*PI));
 o.speed=(d0-d1)/v*(1-.16*cos(easing));
 return o.d
}
U.egressQueues={arrange,coordinate}
})(SiteStudy);
