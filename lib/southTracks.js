/* Eight visible details, indexed from left to right in G26D148 f34660.
   Fits in world space are conditional on the approximate depth of the strip.
   Two crossing details are independent, with end-on rotation. */
((U)=>{
'use strict';
const {S,C2,X,Y,up,abs,mn,mx,mix,sin,cos,exp,clamp,smooth,add,scale,unit,cross,color,southSpan:R}=U;
const data=window.WALL_STREET,eight=data.eight;
const ref=(eight.frame-data.zero)/data.fps;
const marks=eight.points.map(r=>({...r,at:(r.first-data.zero)/data.fps,end:(r.last-data.zero)/data.fps}));
const chalk=color(0xece3cc),silver=color(0xf7efd6),dark=color(0x342f2a),umber=color(0x764431),pale=color(0xc9bea9);
const a0=eight.right,b0=eight.down,n0=unit(cross(b0,a0));
function poly(r,t){
 const d=t-ref,C=r.coeff;
 let x=C[C.length-1];
 for(let i=C.length-2;i>=0;i--)x=add(C[i],x,d);
 return x
}
function soften(r,t){
 const m=r.id===6?.068:.24;
 if(t<r.at)return r.at-m*Math.tanh((r.at-t)/m);
 if(t>r.end)return r.end+m*Math.tanh((t-r.end)/m);
 return t
}
function displaced(g,j,k,side,q){
 if(g.t<=6.18||g.t>=13.78||k>=18)return q;
 let id=0,w=1;
 if(side===2){id=8;w=smooth(6,17,j)}
 else if(side===1){id=6;w=smooth(-2,3,j)*(1-smooth(3.7,9,k))}
 else if(j<=-24){id=1;w=1-smooth(26,29,-j)*.1;w*=smooth(23,26,-j)}
 else if(j< -18){id=2;w=1-smooth(1,4,abs(j+22))}
 if(!id||w<=0)return q;
 const row=marks[id-1],t=g.t;
 if(!g.shifts)g.shifts={};
 if(!g.shifts[id]){
  const factor=smooth(row.at-(id===6?.58:1.37),row.at,t)*(1-smooth(row.end,id===8?13.78:id===6?9.13:11.42,t));
  g.shifts[id]=scale(poly(row,soften(row,t)),factor)
 }
 return add(q,g.shifts[id],w*(1-smooth(3,18,k)))
}
for(const r of marks)if(r.free){
 r.lastPoint=poly(r,r.end);
 r.lastRate=scale(add(poly(r,r.end+.0001),poly(r,r.end-.0001),-1),5000);
 r.drag=r.id===5?2.87:4.28;
 r.hit=r.end+R.contact(d=>{const p=R.free(r.lastPoint,r.lastRate,d,r.drag);return p[2]-R.deck(p[0],p[1],r.end+d)-.81},0,26)
}
function detail(r,g){
 const t=g.t,[j,k]=r.strip;
 if(!r.free)return R.surface(g,j,k);
 if(t>r.end){
  const p=R.free(r.lastPoint,r.lastRate,mn(t-r.end,r.hit-r.end),r.drag);
  p[2]=mx(R.deck(p[0],p[1],t)+.63,p[2]);return p
 }
 if(t>=r.at)return poly(r,t);
 const a=R.surface(g,j,k),w=smooth(r.at-.62,r.at,t);
 return add(a,add(poly(r,t),a,-1),w)
}
function locate(r,t,g){
 if(r.free&&t>16.78)return detail(r,{t});
 return detail(r,g||R.axes(t))
}
function parts(batch,t,g){
 const member=batch.member,grow=smooth(4.59,7.57,t),down=1-smooth(13.67,14.7,t);
 const a=grow*down;
 for(const r of marks){
  if(t<4.6||(!r.free&&a<.001))continue;
  const p=locate(r,t,g),j=r.id,f=1-smooth(10.13,13.9,t);
  const side=g.nodes[j<5?0:j<7?1:2][0],face=side.out;
  // Square folded end with dark open returns, silver trim and a narrow seam.
  if(j===3||j===4||j===2||j===8||j===6){
   const u=side.side,v=unit(cross(face,u)),w=j===2?.81:1;
   const start=(j===3?.92:j===4?.48:j===6?1.06:.14)*a;
   const h=j===6?.84:j===8?.86:j===2?.59:.46;
   function pt(x,y,z=0){return add(add(add(p,u,x*w),v,start+y*a),face,z)}
   const col=j===2||j===6?dark:umber;
   for(let z=-1;z<=1;z++){
    member(pt(z,0,-.096),pt(z,-h-.38,-.1),.481*w,.4,col,face);
    member(pt(z,.21),pt(z,-.49),.39*w,.092,dark,face,.163);
    member(pt(z,.33,-.13),pt(z,-.24,-.16),.455*w,.091,pale,face,.13);
    member(pt(z-.22,.34,.15),pt(z+.22,.31,.14),.111,.087,chalk,face)
   }
   member(pt(-1.32,-h),pt(1.24,-h),.24,.112,col,face,.079);
   if(j===6)member(pt(.5,-.42),pt(.93,-2.12,.21),.34,.24,dark,face);
   if(j===8)member(pt(-1.54,.31),pt(1.42,.28,.11),.32,.23,chalk,face,.11)
  }
  if(j===1){
   // At left a folded return presents several bright, diagonal edges.
   const theta=.81+.17*clamp(t-ref,-.74,1.34)+.32*(1-f);
   const along=add(scale(a0,cos(theta)),b0,sin(theta)),normal=unit(add(n0,along,-.18));
   const y=unit(cross(normal,along));
   for(let i=0;i<4;i++){
    const lead=add(add(p,y,-1.06*i*a),along,-.24*i);
    const b=add(lead,along,-(9.76+i*.91)*a);
    const u=add(add(b,along,4.45*a),normal,(.11+.24*i)*a);
    member(b,u,.81,.36,pale,normal);
    member(u,lead,.78,.44,i%2?chalk:silver,normal);
    member(u,lead,.21,.09,dark,y,-.49);
    member(lead,add(lead,normal,-.74*a),.74,.132,i>1?dark:umber,along);
    member(b,R.surface(g,-26+.68*i,1.69+i*.19),.16,.14,umber,normal)
   }
  }
  if(!r.free||t<r.at-.47||t>r.hit+.76)continue;
  const h=smooth(r.at-.47,r.at-.02,t)*(1-smooth(r.hit,r.hit+.74,t)),d=t-ref;
  const slim=j===5;
  const theta=slim?-.174-2.57*d:-.84+6.65*d;
  const bend=slim?.073:.86;
  let u=add(scale(a0,cos(theta)),b0,sin(theta)),v=unit(cross(n0,u));
  let n=R.rotate(n0,u,(slim?.6:2.16)*d);
  u=R.rotate(u,v,(slim?.34:.56)*sin(2.9*d-.21));
  const len=(slim?1.73:1.19)*h;
  const lo=add(p,u,-len),hi=add(p,u,len),q=add(p,v,-bend*len);
  member(lo,q,slim?.29:.39,.211,dark,n);
  member(q,hi,slim?.28:.34,.189,dark,n);
  member(lo,q,.092,.061,chalk,n,-.142);
  member(q,hi,.088,.051,pale,n,-.118);
  if(!slim)member(lo,add(lo,v,-.86*h),.34,.33,dark,n)
 }
}
Object.assign(R,{marks,ref,detail,locate,parts,displaced});
})(SiteStudy);
