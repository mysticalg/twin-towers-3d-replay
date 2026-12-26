/* Upper fronts constrained by R4626, L098 and R0891. The colour field,
   underside, individual rolls and continuation in obscured areas are visual estimates. */
((U)=>{
'use strict';
const {P,S,mx,mn,abs,exp,sin,cos,clamp,mix,smooth,pulse,curve,hermite,tau,wall}=U;
function impactUA(t,o,k){
 if(t<.13||t>76)return;
 const {off,ell,ball,folds,ray,mix3,rr}=k;
 const pos=(x,y,z)=>[P[0]+x,P[1]+y,300+z];
 function plume(x,rx,ry,rz,id,tau0,heat,dust=0,dark=.26){
  if(tau0<=.001||mn(rx,ry,rz)<.075)return;
  let fire=o.fires?heat:0,smoke=o.smoke?(1-heat)*(1-dust):0,grey=o.clouds?(1-heat)*dust:0;
  const layer=smoke+grey+fire;if(layer<=.004)return;
  ell(x,rx,ry,rz,tau0*layer,smoke*(1-dark)/layer,fire/layer,smoke*dark/layer);
 }
 // A scalloped upper rim and larger, darker overturning folds on the underside.
 // Their dimensions scale with the fitted envelope. Body motion varies continuously at a seek.
 function envelope(a,side){
  const east=side===1;
  let [x,y,zt,dx,dy,dz]=a;
  let h=zt-dz,p=pos(x,y,h),id=138*side;
  let rise=smooth(east?.55:.6,east?.68:.78,t),out=1.-smooth(30,76,t);
  let optical=rise*out;
  const origin=mx(0,t-.55);
  if(optical<.001)return;
  let brighten=east?.79:1.;
  let burn=1.-smooth(east?7.91:8.02,east?10.14:9.86,t);
  let shock=1.-smooth(1.19,3.8,t),ash=smooth(7.,16.,t);
  let hot=(.981+.019*shock)*burn;
  plume(p,dx*(1.033+.076*shock),dy*(1.033+.076*shock),dz,id,(8.38+shock*5.)*optical,hot,.092*ash,.16);
  // Deep rolling crown. Only part of the outer surface remains luminous.
  const roll=mn(2.76,.232*origin+.501*(1.-exp(-origin*.94)));
  for(let j=0;j<48;j++){
   const seed=id*83+j*11,phi=(j%16)*tau/16+.078*rr(seed,11)+.066*Math.floor(j/16)+.11*sin(t*.48+j*.44);
   let meridian=[.24,1.08,2.19][Math.floor(j/16)]+.25*(rr(seed,3)-.5);
   let theta=meridian+roll*(.48+.36*rr(seed,7));
   let rx=cos(phi),ry=sin(phi);
   let m=sin(theta),u=rx*m,v=ry*m,w=cos(theta);
   let rad=(.257+.188*rr(seed,1))*(.96+.08*cos(2*theta+j));
   let dist=.993-.79*rad+.055*(rr(seed,4)-.5);
   let q=off(p,u*dx*dist,v*dy*dist,w*dz*dist);
   let cooling=smooth(1.25+1.35*rr(seed,5),2.68+1.37*rr(seed,2),t);
   let bright=rr(seed,9)+.31*w+.23*ry-.21*rx+.13*cos(phi*4+t*.94);
   let coal=1.-smooth(.14,.685,bright);
   let surface=clamp(.988-cooling*(.06+.93*coal)-.15*rr(seed,12));
   if(w<-.35)surface*=1.-.66*cooling*smooth(2.5,5.8,t);
   let rem=1-smooth(7.34+rr(seed,6)*1.64+(east?.18:0),8.83+rr(seed,8)*1.81,t);
   let fire=surface*rem;
   fire=mix(fire,rem,.66*smooth(.04,.66,w)*smooth(3.1,6.71,t));
   if(!east&&rx>.17)fire*=1.-.66*smooth(1.32,2.9,t)*(1.-smooth(5.7,7.9,t));
   let f=optical*(1.97+2.13*rr(seed,7));
   let dust=clamp(.027+.136*ash+(east&&ry<0?.37:.037)*cooling+(1.-coal)*.222*cooling);
   plume(q,dx*rad,dy*rad,dz*rad*1.04,seed,f,fire,dust,.28);
   // Finer curls move around the perimeter of the larger surface cells.
   let fringe=optical*(1.-smooth(12.,25.,t));
   if(fringe>.001&&j%4!==2){
    let turn=theta+.52*sin(t*1.4+phi*4)+.18*rr(seed,6);
    let a=phi+.59*sin(meridian*4+t*.77);
    let r1=.55*rad,glow=clamp((.86-.91*coal+.35*w+.31*sin(j+.93*t))*1.44);
    let sc=(.952-.27*rad);
    let b=off(q,rad*.60*dx*cos(a)*sin(turn),rad*.61*dy*sin(a)*sin(turn),rad*dz*.58*cos(turn));
    let edgeHot=mix(fire,glow*rem,cooling*.98);
    plume(b,dx*r1,dy*r1,dz*r1,seed+601,(1.2+1.9*rr(seed,4))*fringe,edgeHot,dust,.19)
   }
  }
  // Patches of the front face become opaque before the last glowing material at the rim.
  let cloak=optical*smooth(1.63,3.78,t);
  if(cloak>.0001){
   for(let j=0;j<22;j++){
    let id0=id+j*43,v=rr(id0,14),val=(j+.83)/22;
    let φ=val*tau,ω=1.86+.38*cos(φ*4+t*.68)+.86*v+.33*sin(φ*3-t*.54);
    let d=.757+.108*v;
    let r=.222+.207*rr(id0,4);
    let xq=off(p,d*dx*cos(φ)*sin(ω),d*dy*sin(φ)*sin(ω),d*dz*cos(ω));
    let fringe=clamp(.84-rr(id0,3)*.75+.22*cos(φ*5+t*.39));
    let opacity=(2.13+2.5*rr(id0,2))*cloak*(.26+.81*fringe);
    if(!east&&cos(φ)>.23)opacity*=1.37;
    let fire=burn*clamp(.18+.49*sin(t*.67+j*1.22)-smooth(4.2,8.,t)*.51);
    plume(xq,dx*r,dy*r,dz*r,id0,opacity,fire,.035+ash*.19,.17)
   }
  }
 }
 if(t>.554)envelope(hermite(t,BLAST2.E),1);
 if(t>.627)envelope(hermite(t,BLAST2.N),2);
 // A smaller lobe below the north cloud and transfer at the corner.
 if(t>.62&&t<19.6){
  let b=hermite(t,BLAST2.N),a=hermite(t,BLAST2.E);
  let [x,y,zt,dx,dy,dz]=b,g=1-exp(-mx(0,t-.62)*1.63),damp=pulse(t,.62,.84,6.1,19.6);
  let fill=pulse(t,.62,.91,9.85,18.2);
  const f=mix3([a[0],a[1]+a[4]*.55,a[2]-a[5]],[x+.27*dx,y,zt-dz],.41);
  const lift=mx(0,t-3.45),δ=smooth(3.4,6.72,t);
  let src=pos(x-3.-7*g,32.+(.8*y-24.)*g,-6.-3*g+lift*lift*1.87/(1.+.15*lift));
  let power=(1.-smooth(2.54,5.67,t));
  plume(src,15.3*g,19.6*g,12.5*g,381,damp*3.6,power,.18);
  let flick=1.-smooth(4.87,8.12,t);
  let q=pos(f[0],f[1],f[2]-5+δ*12);
  plume(q,dx*.77,dy*.76,dz*.81,910,fill*6.27,flick,.01);
  for(let j=0;j<12;j++){
   let key=612+j,a1=j*tau/12,r=.19+.27*rr(key,4);
   let g=off(q,dx*.39*cos(a1),dy*.47*sin(a1),(.16*sin(j*1.62+t*.71)+.26*δ)*dz);
   plume(g,dx*r,dy*r,dz*r,key,fill*2.9,flick*(.6+.4*cos(j*.86+t*.81)),.067)
  }
 }
 // The entry plume on the south face reads pale in the east view. A smaller flame
 // is visible to its west and again against the wall beneath the main rising front.
 if(t<48){
  const age=mx(0,t-.17),v=1-exp(-age/1.28),d=mx(0,t-3.3),e=mx(0,t-1.75);
  const ext=27*v+.67*e,amp=pulse(t,.17,.68,12,42);
  for(let j=0;j<9;j++){
   let seed=218+j,s=j/8;
   const x=29.8-s*47.8+e*1.74*(.45+rr(seed,2)),y=-33.-ext*(.53+.52*rr(seed,5))-2.94*d;
   const h=(2.2-9.*s+4.56*sin(s*6.2))*v+.86*e+.72*d*d/(1+.094*d);
   const r=(11.3+9.8*rr(seed,1))*v+.95*e;
   const power=pulse(t,1.65+1.9*s,3.38+1.19*s,6.72,10.32)*smooth(.59,.91,s);
   let a=pos(x,y,h);
   // Ejecta occupy the interval back to the opening. Near-wall folds are
   // particularly important when the corner is backlit or partly hidden.
   for(let i=0;i<5;i++){
    let l=(i+.11)*.2;
    let h1=mix(-2.4+s*6.,h,l)+(.91+rr(seed,i+9)*4.34)*v;
    let o1=pos(mix(29-45*s,x,l),mix(-32.5,y,l),h1+sin(i+j*1.35+t*.22)*3.);
    let w=mx(1.26,r*(.73+.42*l))+v*4.;
    plume(o1,w,w*1.14,w*1.19,seed+501+i,amp*(1.-smooth(8.,24.,t))*2.83,power*.45,.82-.14*s,.25);
   }
   plume(a,r,r*1.14,r*1.33,seed,3.11*amp,power,.936-.085*s,.51);
   for(let n=0;n<8;n++){
    let θ=n*2.4+.25*t,ph=(n+.5)*.25-1,s0=Math.sqrt(1.-ph*ph),d0=r*(.477+.313*rr(seed,n*7));
    let q=off(a,d0*cos(θ)*s0,d0*sin(θ)*s0,d0*ph*1.42);
    let r0=r*(.38+.31*rr(seed,n+2));
    plume(q,r0,r0,r0*1.21,seed+n,amp*2.72,power*(.92+.08*sin(n*3+t)),.899-.092*s,.7)
   }
  }
  // The warm narrow return beneath the rising front remains attached
  // to the wall while the lobe above it leans away from the building.
  if(t>1.21&&t<24.1){
   let foot=hermite(t,BLAST2.E),[xb,yb,zb,rx,ry,rz]=foot;
   let spread=1.-exp(-.65*(t-1.21)),flame=pulse(t,3.62,5.36,7.44,9.85);
   const stem=pulse(t,1.21,2.81,12.68,24.1);
   for(let j=0;j<21;j++){
    let key=488+j,u=(j%7)/6,v=(Math.floor(j/7)-1),swirl=.58*t+.73*j;
    let x=mix(37.5+v*4.3,xb+v*rx*.42,u)+4*cos(swirl);
    let y=mix(-24+v*13.,yb+v*ry*.37,u)+5.*sin(swirl*.96);
    let h=mix(1.43+mx(0,t-8.1)*6.17,zb-1.52*rz,u)+6.*sin(swirl);
    let r=(6.4+5.54*rr(key,4)+.45*mx(0,t-6))*spread;
    let dust=smooth(8.18,12.9,t)*.81+(.61-.45*smooth(2.,5.,t))*(1.-smooth(8.18,12.9,t));
    let power=(.52+.41*cos(swirl*.77))*flame;
    plume(pos(x,y,h),r*1.29,r*1.12,r*(1.44+.037*t),key,stem*(1.96+.96*rr(key,2)),power,dust,.22)
   }
  }
  // Near-wall curling stream under the eastern cap.
  let burn=pulse(t,3.6,5.43,8.65,10.15);
  if(burn>.001){
   for(let j=0;j<16;j++){
    let s=j/15,h=1.74+10.7*s+sin(s*5.+t*1.54)*4.;
    let x=pos(23+s*11,-50+26*s,h);
    let r=4.74+rr(j,5)*5.32;
    plume(x,r,r*.87,r*.83,423+j,burn*2.37,burn*(.57+rr(j,2)*.41),.49)
   }
  }
 }
 // The shaded lower curtain remains visible below the northern front after
 // the bright cap rises out of it. A vertical velocity gradient elongates it.
 if(t>.89&&t<34.9){
  let b=hermite(t,BLAST2.N),[x,y,z,rx,ry,rz]=b;
  let amp=pulse(t,.89,1.68,13.4,34.9);
  for(let j=0;j<25;j++){
   let key=574+j*43,φ=j*2.4;
   let section=(j+.5)/25;
   let side=.57*sin(φ),front=.62*cos(φ);
   let dt=mx(0,t-6.1);
   let zz=mix(-3.8+dt*4.91,z-rz*1.49,section)+sin(φ*.94+t*.61)*6.;
   let px=mix(13+15*sin(φ)+1.3*dt,x+side*rx,section);
   let py=mix(52+22*cos(φ)-dt*1.7,y+front*ry,section);
   let r=(.22+.237*rr(key,2))*ry;
   let hot=pulse(t,.9,1.49,3.7,6.93)*(.53+.47*sin(j+1.71*t))*(.39+section*.61);
   let shade=.016+.09*(1.-section)+.268*smooth(7.,22.,t);
   plume(pos(px,py,zz),r*1.4,r*1.13,r*1.76,key,amp*(1.76+1.21*rr(key,5)),hot,shade,.53)
  }
 }
 if(t<14&&o.clouds){
  // The east face throws a darker layer out ahead of the orange band.
  let v=1-exp(-mx(0,t-.25)*1.44);
  for(let i=0;i<15;i++){
   const r=(5.3+5.97*rr(i,18))*v,s=i/14;
   let phase=pulse(t,.23+.15*s,.86,3.16,7.68);
   let p=pos(32+(14.4+rr(i,5)*8.2)*v+mx(0,t-2.4)*2.4,-21+48*s+4.65*sin(i*.848+t*.63),-4.56+sin(i*2.45+t)*2.7+.86*t);
   plume(p,r*.91,r*1.1,r*1.15,901+i,phase*(1.36+.66*rr(i,16)),.01,.341+.22*rr(i,9),.16)
  }
  // Several short initial vents. Times follow the clock of the window records.
  const packets=[['S',5,81,.17,17],['E',41,82,.23,9],['E',38,82,.26,8],['E',30,82,.26,8],['E',16,81,.30,7],['E',3,81,.40,6],['E',45,81,.50,6],['N',25,78,.56,13],['N',38,78,.86,14],['N',53,76,.89,11],['N',45,76,.91,10],['E',28,76,.99,11],['E',36,75,1.01,10]];
  for(let i=0;i<packets.length;i++){
   let [f,k,level,dt,r]=packets[i],age=t-dt;
   if(age<=0)continue;
   let v=1.-exp(-age*.94),u=1.-exp(-age*1.86);
   let q=wall(2,f,(k-29.5)*1.016,S.z[2][level]+1.22+2.2*age-.22*age*age,.4+1.49*r*v);
   let amt=2.96*pulse(age,0,.12,.75,level<78?11.8:3.29);
   folds(q,.68*r*u,105+i,t,6,amt,.071,0,.148,1.,1.16)
  }
 }
 // Dust and fine light material peel off below both fronts. Its lower edge falls
 // while the larger cells above it continue to climb.
 if(t>.52&&t<60&&o.clouds){
  for(let j=0;j<64;j++){
   let id=731+j*19,east=j<31,u=rr(id,1),a=t-(.52+rr(id,4)*1.91);
   if(a<=0)continue;
   let age=mn(a,24),v=1.-exp(-age*.92);
   let slow=1.25+rr(id,6)*3.4,lift=8.72*(1-exp(-age*.152));
   let speed=1.72+2.93*rr(id,9);
   let x=east?32+(16+16*rr(id,5))*v:(-4+34*u)+(12+20*rr(id,5))*v;
   let y=east?-16+46*u:32+(22+43*rr(id,8))*v;
   let d=mx(0,age-1.52);
   for(let z=0;z<5;z++){
    let f=(z+.21)*.231;
    let v0=1-exp(-age*.61);
    let fall=d*(slow+speed*(4.-z))*(.48+.49*(1.-exp(-d*.51)));
    let p=pos(x+1.93*d+1.84*v*cos(.84*t+id),y-2.7*d+2.7*v*sin(t*.75+id),3.1+lift+(rr(id,8)-.54)*v0*19.-fall);
    let r=(1.62+5.16*rr(id,7))*v0+.643*d;
    let hz=(2.6+v0*6.3+dtSafe(d,z))*(.79+.52*u);
    let tau=(east?1.26:.98)*pulse(a,.13,1.23,5.+z*.88,15.+z*3.44)*(.38+.72*rr(id,2))/(1.+d*.092);
    if(p[2]+hz<0.||tau<.001)continue;
    ell(p,r,r*1.24,hz,tau,.122,0,.03)
   }
  }
 }
 // The thinning bright veil is distinct in the near-east and southeast views at +13 to +30.
 if(o.clouds&&t>5&&t<48){
  let amp=pulse(t,5.21,12.9,21.2,48);
  for(let j=0;j<32;j++){
   let id=930+j,d=t-5,φ=t*.144+j*2.41,j0=rr(id,4);
   let q=pos(37.+d*1.95+j0*11+22*cos(φ),25+52*rr(id,9)-d*1.48+26*sin(φ),-3.+d*(3.33+2.51*rr(id,7))+sin(φ*.81)*21.);
   let r=(6.+d*.85)*(.69+.54*rr(id,6));
   ell(q,r,r*1.3,r*1.84,amp*1.04,.18,0,.034)
  }
 }
}
function dtSafe(d,j){return mn(59,d*(3.38-.57*j))}
U.impactUA=impactUA
})(SiteStudy);

