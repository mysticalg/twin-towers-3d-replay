/* WTC 2. Independent moving edges in the break between the upper dark
   column and the falling eastern shoulder. Coordinates in the site grid.
   No source pixels, per-view switches, depth overrides or projected lights. */
((U)=>{
'use strict';
const {C2,mn,mx,abs,cos,sin,exp,clamp,mix,smooth,color,random,add,scale,unit,cross,up,hermite,southSpan:R}=U;
const {pitch,deck,offset,rotate,free}=R;
const floor=3.6576,step=.0853;
const sub=(a,b)=>add(a,b,-1),fade=(a,b,t)=>1-smooth(a,b,t);
const rnd=(i,n=0)=>random(519183+Math.imul(1741,i)+Math.imul(311,n));
const tar=color(0x292b31),edge=color(0xb1ada0),steel=color(0x525357),back=color(0x373436),rust=color(0x734534);
// A1 uses the existing crossing of L430 and R5214. The independent R0639
// view constrains timing. A2 and A3 are short visible edges at assumed
// depths. Their paths in dust and below the skyline are interpolations.
// A4a/b use the two already separated tips in the main fork model.
const tracks=[
 {id:'A1',cols:4,bays:5,at:4.77,n:2,spread:.88,tau:6.35,yaw:-.27,
  knots:[[4.77,89.7,-72.13,302.7],[6.15,95.7,-64.5,302.4],[7.45,96.3,-60.3,302.9]],
  v:[-6.42,-3.4,-14.3],spin:[-.122,.291,.234]},
 {id:'A2',cols:13,bays:4,at:7.14,n:3,spread:1.16,tau:4.92,yaw:-1.57,
  knots:[[7.14,98.44,-85,239],[8.19,98.69,-81,238.7],[10.3,100,-69,233],
   [11.612,104.7,-60,226.1],[12.346,110.2,-58,220.1],[12.98,115.2,-58,214.2],
   [13.881,119.2,-58,198.3],[14.2,121.7,-57,191]],
  v:[6.38,1.1,-22.5],spin:[.15,-.28,.21]},
 {id:'A3',cols:6,bays:3,at:7.51,n:2,spread:1.08,tau:3.76,yaw:.06,
  knots:[[7.51,68,-72.13,238.5],[9.4,68.6,-69.8,237],[11.36,71.5,-65,234],
   [13.113,73.1,-61,228],[14.114,75.1,-56,220.1],[15.349,82.3,-52,210.1],
   [16.45,83.7,-49,200.1],[16.9,84,-48,194]],
  v:[1.1,1.4,-14.9],spin:[.33,.42,.19]},
 {id:'A4a',mark:6,at:8.37,n:1,spread:1.6},
 {id:'A4b',mark:4,at:8.41,n:1,spread:1.43}
];
const streams=[],flakes=[];
let ready=false;
function init(){
 if(ready)return;
 for(const [i,e] of tracks.entries()){
  e.i=i;
  if(e.mark!=null){const m=R.marks[e.mark];e.end=m.end;e.hit=m.hit;continue}
  if(!i)e.knots.push(...U.matchMap.S12.keys.map(k=>k.slice(0,4)));
  const [stop,...last]=e.knots.at(-1);e.end=stop;e.last=last;
  const h=s=>{const p=free(last,e.v,s,e.tau);return p[2]-deck(p[0],p[1],stop+s)-.48};
  e.hit=stop+R.contact(h,0,27);
 }
 ready=true
}
function center(e,t){
 init();
 if(e.mark!=null)return R.detail(R.marks[e.mark],R.axes(mn(e.hit,mx(e.at,t))));
 if(t<=e.end)return hermite(t,e.knots);
 const p=free(e.last,e.v,mn(t,e.hit)-e.end,e.tau);
 p[2]=mx(p[2],deck(p[0],p[1],t)+.48);
 return p
}
function pose(e,t){
 const c=center(e,t);
 if(e.mark!=null)return {c,point:()=>c};
 const i=e.i,d=t-e.at,u=smooth(.05,i===1?5.1:3.36,d),v=smooth(e.end-3,e.end+.8,t);
 const dt=clamp(t-e.end,0,e.hit-e.end),turn=dt+.38*Math.expm1(-dt/.38);
 const pitch0=i===0?.095*u-.36*v:i===1?-.19*u+.44*v:-.41*u+.68*v;
 const roll0=i===0?.215*u+.151*v:i===1?.31*u+.081*v:-.19*u-.14*v;
 const yaw=e.yaw+(i===0?.36*u-.97*v:i===1?1.69*u+.3*v:-.73*u+.51*v)+turn*e.spin[2];
 const along=[cos(yaw),sin(yaw),0],normal=[-along[1],along[0],0];
 const side=rotate(along,normal,-roll0-turn*e.spin[0]);
 const down=rotate(rotate([0,0,-1],normal,-roll0-turn*e.spin[0]),side,pitch0+turn*e.spin[1]);
 const n=unit(cross(side,down)),fold=smooth(e.hit-1.2,e.hit+.25,t),settle=smooth(e.hit-.16,e.hit+.37,t);
 function point(j,k,lift=0){
  const x=(j-.5*(e.cols-1))*pitch,bend=clamp(k/e.bays);
  const shear=(.32+v*.51)*u*bend*bend*sin(.98*j+i*1.6);
  const q=add(add(add(c,side,x),down,k*floor),n,lift+shear);
  const bed=deck(q[0],q[1],t)+.24;
  q[2]=mx(bed,mix(q[2],bed+.18+.52*bend+.38*cos(x*.58)*cos(k),settle));

  return q
 }
 return {c,n,point,side,u,fold}
}
function mesh(e,t,b){
 const {n,point:p,side,u,fold}=pose(e,t);
 const gain=(1-fold*.32)*(e.i===0?.71:.87);
 for(let j=0;j<e.cols;j++){
  const id=e.i*189+j,last=e.bays-u*(.03+.99*rnd(id,8));
  const first=u*(e.i===0?.046:.44)*rnd(id,2);
  for(let k=0;k<last;k++){
   const key=id*13+k,s=mx(k,first),a=mn(k+1,last);
   const p0=p(j,s),p1=p(j,a);
   b.member(p0,p1,.393,.41,rnd(key,9)<.21?rust:steel,n,-.14,gain);
   if(j===0||j===e.cols-1||rnd(key,6)>.71)
    b.member(p0,p1,.453,.062,j===0||k===0?edge:steel,n,.088,gain+.14);
   if(j===e.cols-1||k>0&&rnd(key,8)<.19*u)continue;
   const l=(k===0?first:0)+k;
   const hi=p(j,l),hj=p(j+1,l);
   b.member(hi,hj,k===0?1.17:.94,.158,k===0?tar:back,n,-.061,gain);
   b.member(hi,hj,.085,.24,k===0?edge:steel,n,.04,gain);
   if(rnd(key,4)>.88&&k>0)b.member(hi,p(j+.72,l+.31,-1.62*u),.105,.105,steel,side,0,gain)
  }
 }
}
function fragments(e){
 for(let j=0;j<(e.i<3?48:38);j++){
  const id=2341*e.i+j,f=e.at+.32+(e.hit-e.at-.85)*rnd(id,4);
  const x=rnd(id,12)*((e.cols||1)-1),y=(e.bays||0)*rnd(id,8);
  const p=pose(e,f).point(x,y),v=scale(sub(pose(e,f+.023).point(x,y),p),1/.023);
  v[0]+=14*(rnd(id,3)-.42);v[1]+=12*(rnd(id,2)-.52);v[2]-=9*rnd(id,1);
  const tau=1.77+4.15*rnd(id,18),gap=d=>{const q=free(p,v,d,tau);return q[2]-deck(q[0],q[1],f+d)-.23};
  const stop=R.contact(gap,0,31),size=.21+2.58*rnd(id,7)**3;
  flakes.push({f,p,v,tau,stop,size,spin:.93+3.17*rnd(id,11),axis:unit([rnd(id,21)-.5,rnd(id,22)-.5,rnd(id,23)-.5]),c:[tar,edge,back,rust][j%4]})
 }
}
function make(ctx){
 const b=R.frameBatch(ctx,1440,'South • inner frames and eastern fragments');let last=-1;
 return (time,o)=>{
  const t=time-C2,now=R.active(o)&&t>=mn(outer.birth,tracks[0].at)?(t<42?t:t<=1771?42:mn(t,1782)):-1;
  if(last===now)return;last=now;
  b.start();
  if(now>=0){
   init();
   outer.draw(t,b);
   if(!flakes.length)tracks.forEach(fragments);
   for(const e of tracks)if(t>=e.at&&e.cols)mesh(e,t,b);
   for(const q of flakes){
    const age=t-q.f;if(age<0)continue;
    const d=mn(q.stop,age),p=free(q.p,q.v,d,q.tau),a=rotate(up,q.axis,d*q.spin);
    const left=add(p,a,-q.size*.5),right=add(p,a,q.size*.5);
    for(const r of [left,right])r[2]=mx(deck(r[0],r[1],t)+.32,r[2]);
    b.member(left,right,.12+.055*q.size,.092,q.c,q.axis)
   }
  }
  b.finish()
 }
}
// Sample the actual steel at a fixed interval, independent of drawing
// speed. The first few metres travel with the member, then drag and
// gravity separate the powder from the faster, heavier leading end.
function prepare(){
 if(streams.length)return;
 init();
 for(const e of tracks){
  const i=e.i;
  for(let l=0;l*step<e.hit-e.at;l++){
   const s=e.at+l*step,g=pose(e,s),next=pose(e,s+.02);
   for(let lane=0;lane<e.n;lane++){
    const id=l+lane*317+i*1071;
    const phase=.183*l+2.1*lane+3.91*i;
    const j=(.14+.72*lane/mx(e.n-1,1)+.084*sin(phase))*((e.cols||1)-1);
    const k=(i===0?4.32+.41*lane:i===1?2.35+lane*.62:2.41+.27*lane)+.28*sin(phase*1.8);
    const p=g.point(j,k,-.16),v=scale(sub(next.point(j,k,.21),p),50);
    if(p[2]<deck(p[0],p[1],s)+.44)continue;
    const speed=mn(65,Math.hypot(...v));
    const r=(1.44+.019*speed+.73*rnd(id,2))*e.spread;
    const drive=(.62+.38*smooth(0,18,speed))*(.98+.36*sin(.55*phase)+.26*rnd(id,8));
    const d=smooth(0,1.16,s-e.at)*drive*(i===1?1.37:i===2?1.64:i===0?1.02:1.52);
    const shade=i===0?.11+.24*lane:i===1?.86-.09*lane:i===2?.14:.05+.12*rnd(id,16);
    streams.push({e,lane,r,p,v,d,phase,id,s,shade,drag:.15+.2*rnd(id,4),spin:.92+.56*rnd(id,13),
     gust:.79*sin(phase*.58)+.31*sin(phase*1.58),splay:lane-.5*(e.n-1)})
   }
  }
 }
 streams.sort((a,b)=>a.s-b.s)
}
const slip=(a,tau)=>-tau*Math.expm1(-a/tau);
function advect(q,a){
 const {p,v,drag,phase,splay,spin,gust,e}=q,i=e.i;
 const momentum=slip(a,drag),u=a-momentum,young=slip(u,2.66),angle=phase+spin*young;
 const carry=slip(u,6.84),flight=slip(u,3.44),wake=flight*flight;
 const shear=sin(angle)*young,roll=cos(angle)*young;
 const x=p[0]+v[0]*momentum+u*1.51+(i===2?-.75*carry:0)+(gust+splay*1.81+(i===1?1.92:.38))*carry+.95*shear;
 const y=p[1]+v[1]*momentum-u*2.33+(splay*.72+.41*gust)*carry+1.15*roll;
 // Coarse material falls faster in the first two seconds. Fine powder
 // hangs in the air independently after the source goes behind a roof.
 const z=p[2]+v[2]*momentum-(i===2?8.41:3.12)*carry-(i===2?1.29:1.55)*wake
   +(i===0?.48:.87)*shear-.46*roll+mx(0,u-3.6)*.71-(i>2?1.04*R.downdraft(q.s+a,a,x,p[2]):0);
 return [x,y,mx(.39,z)]
}
function wakes(t,o,ell){
 prepare();
 const thin=o.thinBank?.086:1;
 for(const q of streams){
  const a=t-q.s;if(a<0)break;
  if(a>=28||q.d<=.01)continue;
  const i=q.e.i,drop=mix(.93,.32,smooth(2.44,12.,a));
  const r=q.r*(.82-.97*Math.expm1(-a/1.3))+1.23*slip(a,6.4)+.31*a;
  const fine=.26*fade(8.,27.8,a)*Math.pow(q.r/r,.78);
  const dense=.87*fade(1.2,4.36,a);
  const b=thin*(i===0?.31:i===1?.83:i===2?.57:i===4?.32:1.03)*q.d*smooth(.0,.094,a)*(dense+fine)*drop;
  if(b<.0026)continue;
  const p=advect(q,a),long=1+.43*fade(.72,3.8,a)+.31*abs(q.v[2])/53;
  ell(p,.94*r,r,r*long,b,q.shade,0,.068*q.shade);
  if((q.id&1)||a>=8.9)continue;
  // A torn rail sheds a fine stream next to the end, then a broader roll
  // lower down. Keep the two time scales separate at the return.
  if(i<3&&q.lane===0){
   const u=slip(a,1.81),c=(i===0?1.7:i===2?1.96:2.08)*r;
   const fine=i===0?offset(p,-.73*r,-.28*r,1.39*r):i===1?offset(p,-.62*r,.43*r,1.17*r):offset(p,.21*r,.82*r,1.15*r);
   const d=b*(i===1?1.3:1.55)*fade(.58,2.,a);
   ell(fine,.58*r,.72*r,1.11*r,d,i===1?.82:.074);
   if(i===2)ell(offset(p,-.46*r,1.41*r,.49*r),1.02*r,.89*r,.86*r,d,.093);
   if(i===1)ell(offset(p,-.07*r,-.51*r,.33*r),1.61*r,.95*r,r,1.3*b,.79,0,.17);
   const lip=offset(p,-.17*c+sin(q.phase+u)*r,.42*c,-1.07*c-.2*u);
   ell(lip,c*1.37,c,c*1.21,b*.83,i===0?.31:i===1?.66:.19)
  }
  // A second, slower fraction keeps moving after the thin outer end
  // passes. It rolls outward through the street gap and loses height.
  if(i===3&&q.s>11.39&&q.s<12.54){
   const u=slip(a,3.48),k=slip(a,.213);
   const p0=add(q.p,q.v,k),w=q.phase*.55+.67*a;
   const x=p0[0]+u*2.7+1.63*a+1.7*u*sin(w),y=p0[1]-2.6*a+1.27*u*cos(w);
   const z=p0[2]-13.9*(a-k)+2.81*sin(w);
   const size=4.22+2.31*u+.39*abs(sin(2*w));
   const rate=smooth(11.39,11.98,q.s)*fade(12.14,12.54,q.s);
   const d=thin*smooth(0,.14,a)*rate*fade(4.94,8.8,a);
   const end=[x,y,z];
   ell(end,size,size*1.36,size*1.32,d*2.11,.12);
   for(let k=0;k<5;k++){
    const spin=w+1.31*k;
    const lip=offset(end,.79*size*cos(spin),.71*size*sin(spin),.51*size*sin(1.61*spin));
    ell(lip,size*.71,size*.59,size*.72,1.41*d,.042)
   }
  }
  const theta=q.phase+q.spin*a,side=sin(theta),roll=cos(theta);
  const f=.55+.25*rnd(q.id,18),rr=r*f;
  if(i===3&&q.s>=10.8){
   const tip=offset(p,1.95+.55*r*side,1.25*r,-.91*r);
   ell(tip,r*1.31,r*1.11,r*1.32,b*1.04,.08);
  }
  const w=offset(p,.76*r*side,.85*r*roll,.39*r*sin(theta*.73));
  ell(w,rr,rr,rr*1.23,b*fade(3.8,8.86,a)*.92,q.shade*.53);
  if(a<4.3){
   const lip=offset(p,-.85*r*side,-.71*r*roll,-.53*r*cos(theta*.94));
   ell(lip,.48*r,.55*r,.61*r,b*.67*fade(2.7,4.29,a),q.shade*.77)
  }
 }
}
// A discontinuous column of darker material remains higher up as the
// pale front descends. Centre lines guide broad masses only. Smaller
// rolling lobes have their own positions, rates, and vorticity.
function billow(t,o,ell){
 if(t<4.78||t>34||o.wakeFocus||!o.clouds)return;
 const d=t-8.74,late=smooth(8.54,16.7,t),spread=smooth(6.17,11.63,t);
 const strength=smooth(4.78,7.75,t)*fade(17.5,34,t)*(o.thinBank?.008:1);
 const base=271-54*smooth(8.4,14.68,t)-1.64*mx(0,t-15);
 const over=U.front(2,mn(11,t));
 for(let i=0;i<13;i++){
  const a=i/12,seed=529+i*71;
  const z=base+(370-base)*a+4.7*cos(i*.81+.56*d);
  const x=107+.91*d+18.8*sin(a*3.74+.36)-13.89*late*(1.-a)+3.81*cos(i*.94+.48*d);
  const y=-71.-.81*d-9*late+4.75*cos(i*1.59-.55*d);
  const r=(14.3+7.9*sin(a*3.08)+2.31*cos(i*.91+.6*d))*(1-.15*late);
  const w=strength*(1.+.32*rnd(seed,9))*smooth(over-2,over+37,z);
  const p=[x,y,z];
  const grey=.78+.07*spread;
  const level=smooth(260,318,z),west=offset(p,-25-9*a,-26+11*late,-4.61-6.3*late);
  // More dilute flow on the inside returns to the rising column behind
  // the falling frame and rises more slowly near its lower end.
  ell(west,1.51*r,1.1*r,1.63*r,1.59*w,.42+.32*level,0,.135);
  for(let j=0;j<5;j++){
   const theta=i*.74+j*2.42+.52*t;
   const b=offset(west,-1.09*r*cos(theta),.79*r*sin(theta),.64*r*cos(.63*theta));
   const f=r*(.56+.37*rnd(seed+j,31));
   ell(b,1.2*f,.93*f,f,w*1.12,.29+.22*level,0,.092);
  }
  ell(p,r*1.2,r*1.16,r*1.46,2.89*w,grey,0,.138);
  for(let j=0;j<7;j++){
   const k=seed+j,theta=.818*j+.51*i+.31*d;
   const u=.72+.22*rnd(k,12),v=.44+.26*rnd(k,2);
   const q=offset(p,u*r*cos(theta),u*r*sin(theta),r*(rnd(k,5)-.47)+r*.24*sin(theta+d*.59));
   const g=r*v,h=.73+.22*rnd(k,4);
   ell(q,g,g,g*1.13,w*1.39,h,0,.037);
   if(j%2===0)ell(offset(q,g*.8*cos(2*theta),g*.71*sin(2*theta),.59*g),g*.61,g*.51,g*.66,w*.78,h*.71,.0,.073)
  }
 }
}

// R5214: the low dark rib just beyond the foreground spire. This is a
// separate, outward-moving edge, not the high fork or a control on its dust.
// The outline is intermittently visible. Depth, roll, strip count and the
// motion before and after the sighting are estimates. See docs/south-span.md.
const outer=(()=>{
 const birth=4.38,stop=11.38,cols=15,bays=7,dt=1/12;
 // Anchor on the outside end of the first long crossband. The inboard
 // ends curl back into the wake. Site metres, seconds since WTC 2 onset.
 const keys=[
  [birth,49.91,-72.05,286.8],[4.84,49.75,-70.95,286.18],
  [5.85,48.82,-59.76,282.23],[6.8,47,-39.5,275.2],
  [7.4,46,-25,267.8],[7.8,45,-17.7,261.1],[8.4,43.4,-9.1,255.8],
  [8.91,42.2,-3.2,252.1],[9.51,41.2,3.5,249.7],
  [10.11,40.6,9.2,246],[10.71,40.1,15.1,241.3],
  [11.03,39.99,17.8,238.4],[stop,39.9,20,233.5]
 ];
 const last=keys.at(-1).slice(1),v=scale(sub(last,keys.at(-2).slice(1)),1/(stop-keys.at(-2)[0]));
 const flight=t=>free(last,v,t-stop,9.6);
 const hit=R.contact(t=>flight(t)[2]-.62,stop,stop+20);
 function edgeAt(t){
  if(t<=stop)return hermite(t,keys);
  const p=flight(mn(t,hit));
  return p
 }
 // Rotate a ribbed sheet about its exposed end. All the dust is sampled
 // from points on this same surface, including the three trailing strips.
 function shapeAt(t){
  const age=clamp(t-birth,0,hit-birth),p=edgeAt(t),s=smooth(0,4.9,age);
  const end=mx(0,mn(t,hit)-stop),turn=end+.53*Math.expm1(-end/.53);
  const yaw=-.72*s+.44*smooth(7.4,10.78,t)+.143*turn;
  const a=[cos(yaw),sin(yaw),0],n=[-a[1],a[0],0];
  const side=rotate(a,n,-.29*s+.034*turn);
  const pitch0=.51*s-.64*smooth(7.35,10.79,t)-.42*turn;
  const upright=rotate(rotate(up,n,-.29*s+.034*turn),side,pitch0);
  const face=unit(cross(upright,side)),fold=smooth(hit-1.62,hit+.46,t);
  function point(j,k,r=0){
   const group=Math.floor(j/3),b=clamp((k+.5)/bays);
   const u=j*pitch,z=-k*floor;
   const kink=s*(.073*u-.014*u*u+.21*sin(group*2.52)+b*b*(group-1.4)*.42);
   const q=add(add(add(p,side,u),upright,z),face,kink+r);
   const bed=deck(q[0],q[1],mn(t,hit))+.49;
   q[2]=mx(bed,mix(q[2],bed+.31+.24*cos(u*.78)+.18*sin(k*1.7),fold));
   return q
  }
  return {face,point,side,s,fold}
 }
 function draw(t,b){
  if(t<birth)return;
  const {point,face,side,s,fold}=shapeAt(t);
  const bright=.84-.19*fold;
  for(let j=0;j<cols;j++){
   const id=74321+8*j;
   const end=bays-(.25+1.02*rnd(id,6)+.47*(j%3===2))*s;
   const top=-s*(j<3?.42:.82+rnd(id,5)*.94);
   for(let k=Math.floor(top);k<end;k++){
    const g=id+k,u=mx(k,top),v=mn(end,k+1);
    const p=point(j,u),q=point(j,v);
    b.member(p,q,.4,.38,j===0||j===1?tar:rnd(g,8)<.14?rust:steel,face,0,bright);
    if(j!==0&&rnd(g,12)>.57)b.member(p,q,.432,.061,edge,face,.214,bright+.12);
    if(j===cols-1||k<top||k>=end-.16||(j%3===2&&rnd(g,9)<.25*s))continue;
    const h=point(j,k),m=point(j+1,k);
    b.member(h,m,k===0?1.2:.94,.18,k===0?tar:back,face,-.041,bright);
    if(k<3||rnd(g,7)>.6)b.member(h,m,.188,.21,edge,face,.088,bright+.24);
    if(k>=0&&rnd(g,10)>.92)b.member(h,point(j+.38,k+.23,-2.66*s),.12,.14,steel,side)
   }
  }
 }
 const releases=[];
 function prepare(){
  if(releases.length)return;
  // Stagger release sites along the face so the outer dark edge can be
  // seen between individual rolling blooms. No per-frame particle history.
  for(let m=0;;m++){
   const t=birth+m*dt;
   if(t>=hit)break;
   const g=shapeAt(t),g1=shapeAt(t+.02);
   for(let lane=0;lane<4;lane++){
    const id=97101+913*lane+m,theta=lane*1.4+m*.319;
    const j=0.74+3.81*lane+.6*sin(theta),k=(lane===0?.34:lane===1?.66:lane===2?-.24:2.37)+.49*cos(theta*1.63);
    const p=g.point(j,k,-.2),v=scale(sub(g1.point(j,k,-.2),p),50);
    if(p[2]<2.7)continue;
    const width=lane===0?2.04:lane===1?3.97:lane===2?5.28:4.87;
    const weight=smooth(4.71,6.76,t)*fade(hit-1.1,hit,t)*(.86+.28*sin(.73*theta)+.28*rnd(id,4));
    const light=smooth(7.95,9.81,t);
    releases.push({id,t,p,v,lane,theta,weight,light,r:width*(.84+.44*rnd(id,11)),spin:.77+.6*rnd(id,12),
     tau:.135+.21*rnd(id,1),drift:rnd(id,32)-.5})
   }
  }
 }
 function carry(q,age){
  const {p,v,lane,theta,tau,spin,drift}=q;
  const d=slip(age,tau),a=age-d,w=slip(a,6.9),u=slip(a,3.1),phase=theta+spin*u;
  // Drift away from the rim and down behind it, then disperse in the
  // background wind. The hanging wake outlasts its moving source.
  return [
   p[0]+d*v[0]+1.67*a+w*(1.21+.42*lane+1.1*drift)+1.42*u*cos(phase),
   p[1]+d*v[1]-2.32*a+w*(drift*1.2-.48*lane)+1.32*u*sin(phase),
   mx(.55,p[2]+v[2]*d+u*(1.81*sin(phase+.5)-.41-.55*lane)-u*u*.84+.67*mx(0,a-4))
  ]
 }
 function air(t,o,ell){
  if(t<birth||t>hit+29)return;
  prepare();
  const strength=o.thinBank?.12:1;
  for(const q of releases){
   const a=t-q.t;
   if(a<=0)break;
   if(a>=28||q.weight<.015)continue;
   const {r,lane,light,theta}=q;
   const h=slip(a,2.75),s=slip(a,6.2),rad=r*(.89+.70*h)+1.85*s+.25*a;
   const mist=.38*fade(7.5,28,a)*(r/rad)**.72;
   const plume=(lane===0?1.22:1.55)*fade(1.61,5.91,a);
   const f=strength*q.weight*smooth(.018,lane===0?.24:.14,a)*(mist+plume);
   if(f<.003)continue;
   const dust=U.pulse(q.t,5.68,7.34,10.42,12.62);
   const shade=(.206+.45*(1-light)+.039*lane)*(.85+.21*rnd(q.id,3))+.029*dust;
   const p=carry(q,a),stretch=1.19+.44*fade(.37,3.5,a)+mn(.53,abs(q.v[2])*.013);
   // The heavier hanging wake comes from earlier positions on the
   // same panel. Turbulent spreading is estimated from the outline.
   const loft=dust*smooth(.14,.92,a)*fade(4.8,9.2,a);
   const breadth=rad*(1.+.18*loft);
   ell(p,breadth*.96,breadth,rad*stretch,f,shade,0,.12*shade);
   if(lane>0&&loft>.002){
    const retained=slip(a,2.4),phase=theta+.97*retained;
    const core=offset(p,retained*(1.12+.62*sin(phase)),-1.37*retained,retained*(4.71+.94*cos(phase)));
    const rr=breadth*(.86+.13*sin(phase));
    ell(core,rr,rr*1.09,rr*1.7,f*.82*loft,shade*.85,0,.066);
    if(q.id%2===0)ell(offset(core,-.73*rr,.29*rr,.7*rr),rr*.61,rr*.63,rr*.8,f*.53*loft,shade*.68,0,.047)
   }
   if(a>=6.1||q.id%2)continue;
   const ph=theta+1.1*h,arc=.77*rad;
   const w=offset(p,arc*cos(ph),arc*sin(ph),rad*(.68+.61*cos(.82*ph)));
   ell(w,.66*rad,.57*rad,.83*rad,f*1.39*fade(2.3,6.1,a),shade*.69);
   if(lane>0&&a<3.4){
    const u=offset(p,.61*rad,-.27*rad,-rad*(.67+.45*sin(ph)));
    ell(u,.83*rad,.72*rad,1.05*rad,f*.98*fade(1.32,3.4,a),shade*.58)
   }
  }
 }
 return {birth,hit,stop,keys,edgeAt,shapeAt,draw,air,prepare,releases,carry}
})();


function air(t,o,{ell}){
 if(t<4.74||t>54||!R.show(o)||!o.illustrated||o.peel===false)return;
 billow(t,o,ell);
 if(o.trails){wakes(t,o,ell);outer.air(t,o,ell)}
}
U.southTrace={outer,tracks,center,pose,streams,advect,prepare,init,make,air};
})(SiteStudy);
