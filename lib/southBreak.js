/* WTC 2 • short-lived upright framing and separate falling material.
   Geometry beyond a visible patch is illustrative. No inferred joints,
   column numbers, flight paths or damage times are observations. */
((U)=>{
'use strict';
const {S,C1,C2,H,X,Y,up,mn,mx,abs,cos,sin,exp,clamp,mix,smooth,pulse,color,random,add,scale,unit,cross,front,southSpan:R}=U;
const {cx,cy,pitch,offset,deck,rotate}=R;
const rr=(i,n=0)=>random(Math.imul(i,9139)+88409+157*n);
const silver=color(0xece8d9),alum=color(0xbbbab1),ash=color(0x887967),rust=color(0x864c33),char=color(0x443833),steel=color(0x635749),black=color(0x292828);
const mag=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const onset=5.68;
// Structural axes only. At the handover the short ends follow the same
// descending front as the solid tower mesh. Vary exposure by strip.
const peaks={706:216.7,805:237.4,804:231.48,904:234.2,905:238.6,906:222.5,1004:212.5,1005:214,908:217.87,1007:213.6};
const last=[804,805,904,905,906,908,1004,1005,1007,706];
const spines=S.cores[2].map(([id,u,v],i)=>{
 const a=S.cores[1].find(k=>k[0]===id);
 const high=last.includes(id),bright=id===805||id===905||id===908;
 const h=peaks[id]??(81+98*rr(i,1)-.71*abs(v));
 const lump=id===908||id===1007;
 // A shifts down slightly relative to the North wall reference at the
 // end of U004. B is obscured before it can constrain a release time.
 const fold=high?(lump?24.44:24.232)+.101*rr(i,42)-(id===905?.065:0):13.1+8.6*rr(i,18);
 const dx=high?(lump?.68:-.22)+.29*(rr(i,30)-.5):rr(i,9)*4.6-2.3;
 const dy=high?(lump?.28:id===905?-.45:.55)+.19*(rr(i,31)-.5):rr(i,8)*4.6-2.3;
 return {id,u,v,w:clamp(a[4]/1e3,.30,1.25),d:clamp(a[3]/1e3,.3,1.2),h,high,bright,fold,i,lump,dx,dy}
});
const byId=Object.fromEntries(spines.map(s=>[s.id,s]));
function spine(s,t,f=front(2,t)){
 const d=mx(0,t-s.fold),shift=(s.high?.199:.47)*d*d;
 const fall=4.38*d*d,stage=smooth(7.8,15,t),height=mx(s.h,f+4.+(rr(s.i,10)-.5)*9);
 const grow=smooth(6,12,t),turn=stage*smooth(0,4.8,d),tilt=.45*sin(s.i+.4);
 const top=mx(0,height-fall),shrink=smooth(1,8,top);
 function node(h){
  const k=h/height,flex=grow*k*k,hinge=mx(0,k-.34);
  const xf=flex*(s.dx+.12*sin(.17*h+s.i))+shift*(s.lump?-1:1)*hinge+.39*turn*sin(12*k+s.i);
  const yf=flex*(s.dy+.073*cos(.3*h+s.i))+shift*(s.lump?1:.53)*hinge+tilt*turn*cos(14*k);
  const z=mx(.48,h-fall+turn*hinge*tilt*2);
  // Correct in the horizontal image direction only, with zero shift at
  // the root. These two illustrative supports cannot determine depth.
  const lateral=(s.id===905?.30:s.id===908?.426:0)*stage*k*k;
  return [cx+s.u+xf+.615*lateral,cy+s.v+yf+.789*lateral,z]
 }
 return {top,height,fall,node,shrink,turn}
}
function anchor(t,idx=0){
 if(idx===2)return [H+.21,-7.01,221.1];
 const p=spine(byId[idx===0?905:908],t);
 return p.node(idx===0?221.7:207.4)
}
function remains(batch,t){
 const bar=batch.member,f=front(2,t),states=spines.map(s=>spine(s,t,f));
 for(const s of spines){
  const {i,id,w,d,high,bright}=s;
  const {top,height,fall,node,shrink,turn}=states[i];
  if(top<1)continue;
  const count=mx(1,Math.ceil(top/(high?13:24))),rise=(height-fall)/count;
  const tint=bright?alum:rr(i,15)>.61?steel:ash;
  for(let j=0;j<count;j++){
   const h=fall+j*rise,p=node(h),q=node(h+rise),k=(1.17-.58*(h+.5*rise)/415)*shrink;
   bar(p,q,w*k,d*k,tint,Y,0,.93+.21*rr(i*37+j,23));
   if(high&&h>145){
    bar(p,q,.1,d*k*.97,char,Y,-.007);
    const u=offset(p,w*k*.37,0,0),v=offset(q,w*k*.37,0,0);
    bar(u,v,.162,.095,bright?silver:alum,Y,-.51*d*k,.98)
   }
  }
  if(top<8)continue;
  let e=node(height);
  const open=smooth(7.5,13.8,t)*shrink;
  for(let j=0;j<3;j++){
   const k=i*7+j;
   let p=offset(e,(j-1)*.24,.26*cos(j*3.04),-.5);
   bar(p,offset(p,open*(1.61*rr(k,53)-.86),open*(1.85*rr(k,37)-.9),(.73+1.7*rr(k,2))*open),.131,.118,j===2?steel:ash,Y)
  }
  // Intermittent floor beams and torn terminal webs between exposed members.
  for(let n=30;n<=65;n++){
   const h=S.z[2][n],key=i*91+n;
   if(h<fall+1.25||h>=height||h>f+5&&h<129)continue;
   if(h<f-2||rr(key,1)>(high?.79:.22))continue;
   const a=node(h);
   for(let j=0;j<2;j++){
    const other=byId[id+(j?100:1)],b=other&&states[other.i];
    const c=b&&b.height>h&&h>b.fall+1.1?b.node(h):null;
    const joined=c&&mag(c,a)<7.79&&rr(key,j+31)>(high?.33:.54);
    if(joined){
     bar(a,c,.28,.17,rr(key,8)>.46?ash:char,up);
     if(rr(key,9)>.7)bar(a,b.node(h-.68),.102,.092,steel,up)
    }else if(rr(key,j+13)>.48){
     const k=.63+rr(key,18)*2.48;
     const tip=offset(a,(j?k:.4)*(rr(key,9)>.5?1:-1),j?.53:k,-rr(key,j+91)*(.92+.67*turn));
     bar(a,tip,.204,.124,rr(key,j)>.57?silver:char,up);
     if(rr(key,28)>.74)bar(tip,offset(tip,.15,-.21,-1.58),.078,.11,rust)
    }
   }
  }
 }
}
// Localised torn returns on the lower east wall of WTC 1. The timing and
// placement interpolate the still image. No causative object is specified.
function scars(batch,time){
 const bar=batch.member,t=time-C2;
 const front1=time<C1?500:front(1,time-C1);
 for(let i=0;i<88;i++){
  const group=i<12?0:i<55?1:i<76?2:3;
  const u=group===0?rr(i,21)*.04:group===1?(i-12)/43:.92+.08*rr(i,22);
  // Several undamaged bright columns separate the two marked patches.
  if(group===1&&(u>.17&&u<.29||u>.62&&u<.74||rr(i,29)<.28))continue;
  const v=rr(i,6)-.5,j=group===3?29.5+Math.round(v*2.7):group===0?29+Math.floor(2*rr(i,4)):Math.round(26-u*19+v*(group===1?2.4:1.97));
  const y=-pitch*j,z=group===3?229.1+rr(i,42)*7.82:group===0?244.3+v*4.6:240.4-21.6*u+(rr(i,11)-.5)*(group===1?4.48:12.68);
  if(z>front1)continue;
  const age=t-8.94-u*1.75-.21*rr(i,61),f=smooth(0,.16,age);
  if(f<=0)continue;
  const side=rr(i,19)>.5?1:-1,tilt=(.24+.79*rr(i,20))*f;
  const length=f*(.97+1.86*rr(i,9)),a=[H+.008,y,z];
  const b=offset(a,tilt*.87,side*f*(.04+rr(i,2)*.37),-.56*length);
  const c=offset(b,.36*tilt,side*f*.24,-length*.38);
  bar(a,offset(a,.001,0,-length),.424,.083,rr(i,5)>.41?steel:ash,X,.051);
  bar(a,b,.21+.23*rr(i,7),.072,rr(i,32)>.51?silver:alum,X);
  if(rr(i,37)>.26)bar(b,c,.242,.052,rr(i,43)>.56?alum:ash,X)
 }
}
// Individual strips lift away from the high edge, then tumble independently.
// Their distribution is based on the photographs, not individual track claims.
const flakes=[];
function prepare(){
 if(flakes.length)return;
 for(let i=0;i<97;i++){
  const when=5.92+.093*i;
  const g=R.axes(when),g2=R.axes(when-.062);
  for(let j=0;j<(i<40?15:12);j++){
   const id=i*41+j,u=rr(id,35),front=i<41&&j<7,lip=front?-.1:rr(id,14);
   const rib=front?-27+35*rr(id,4):rr(id,4)*56-28;
   const level=front?.48+1.79*rr(id,3):.24+29*lip;
   const p=R.surface(g,rib,level),v=scale(add(p,R.surface(g2,rib,level),-1),1/.062);
   if(p[2]<19)continue;
   // Several sizes of narrow skin, including the bright turned edge and
   // a darker backing. Smaller pieces leave a more slowly falling curtain.
   const light=rr(id,6),h=rr(id,31);
   const tiny=h<.57,long=h>.922;
   const len=tiny?.17+.76*u:long?2.42+2.28*u:.75+1.58*u;
   const width=tiny?.076+.18*rr(id,91):.31+.235*rr(id,91);
   const push=front?1:1.34;
   const vel=offset(v,push*(10*rr(id,12)-1.08),push*(22*rr(id,32)-13.18),push*(13.8*rr(id,23)-2.1));
   const normal=unit([.84,2*(rr(id,17)-.5),.61*(rr(id,18)-.5)]);
   const axis=unit([rr(id,21)-.5,rr(id,33)-.5,rr(id,39)-.5]);
   const spin=(.72+4.81*rr(id,19))*(rr(id,41)<.5?1:-1);
   const drag=1.16+rr(id,11)*(tiny?1.81:5.13);
   const col=light<.38?silver:light<.55?alum:light<.76?black:light<.84?rust:char;
   flakes.push({p,v:vel,t:when+.092*rr(id,37),normal,axis,spin,drag,width,len,tiny,long,col,bend:rr(id,1)-.5})
  }
 }
}
function scatter(batch,t){
 if(t<5.92||t>50)return;
 prepare();
 const bar=batch.member;
 for(const e of flakes){
  const {p,v,axis,spin,drag,width,len,tiny,long,col,bend,normal}=e;
  const a=t-e.t;if(a<0)break;
  const d=mn(35,a),r=R.free(p,v,d,drag);
  const dz=r[2]-deck(r[0],r[1],t);
  if(dz<.05||r[2]<0)continue;
  const fade=smooth(0,.12,a)*smooth(.05,len,dz)*(1-smooth(25,35,a));
  const angle=spin*d;
  const n=rotate(normal,axis,angle),h=rotate(up,axis,angle);
  const lo=add(r,h,-.5*len*fade),hi=add(r,h,.5*len*fade);
  if(!long||abs(bend)<.2)bar(lo,hi,width*fade,tiny?.044:.078,col,n);
  else{
   const elbow=add(r,n,len*bend*.48);
   bar(lo,elbow,width*fade,.066,col,n);
   bar(elbow,hi,width*fade,.068,col,n);
   bar(lo,hi,.067,.054,steel,n,-.04)
  }
 }
}
function more(ctx){
 const bars=R.frameBatch(ctx,5100,'South • brief upright remnants');
 const bits=R.frameBatch(ctx,4200,'South • tumbling cladding');
 const marks=R.frameBatch(ctx,390,'North • loosened east returns');
 let prev=null;
 return(time,o)=>{
  const t=time-C2,core=!U.coreSections&&R.show(o)&&o.illustrated&&o.core&&o.standing&&!o.fireCut&&t>=onset&&t<35;
  const spray=R.active(o)&&t>5.92&&t<50;
  const wall=o.towers&&o.crossMarks&&o.illustrated&&(!o.isolate||o.inspect===1)&&!(o.inspect===1&&(o.cutaway||o.slice))&&t>=8.94&&time<C1+14;
  const state=core||spray||wall&&(t<11.76||time>=C1)?time:wall?'marks':'off';
  const next=[state,core,spray,wall].join('/');
  if(next===prev)return;
  bars.start();bits.start();marks.start();
  if(core)remains(bars,t);
  if(spray)scatter(bits,t);
  if(wall)scars(marks,time);
  bars.finish();bits.finish();marks.finish();prev=next
 }
}
Object.assign(R,{anchor,spines,spine,more,flakes});
})(SiteStudy);
