/* Continuous material between the measured rims. U003, L430 and U001
   bound different surfaces of the moving volume. All intermediary structure,
   optical extinction and colour are model assumptions. */
((U)=>{
'use strict';
const {smooth,pulse,hermite,mn,mx,clamp,abs,sin,cos,mix,exp}=U;
const origin=[97.8512,-72.7988,302.4251],east=[-.61678,.78661,-.02888],down=[-.40738,-.35039,-.84337],out=[.67352,.5084,-.53656];
function pt(x,y,d){
 const k=1.-d/542.;
 return [origin[0]+k*(x*east[0]+y*down[0])+d*out[0],origin[1]+k*(x*east[1]+y*down[1])+d*out[1],origin[2]+k*(x*east[2]+y*down[2])+d*out[2]]
}
function margin(x,y,face){
 let i=face===0?0:1;
 const v=x*east[i]+y*down[i];
 return ((i===0?98.5962:-72.0538)-origin[i]-v)/(out[i]-v/542.)
}
// Interior layers have to stop beneath the visible lip of each roll.
// Use distances to the fixed site axes of the marks. A broader ellipsoid is
// pulled back as a whole. This cannot cut a hole through the silhouette.
function beneath(t,send,strong=false){
 if(t<.44||t>8.7)return send;
 const shells=[];
 for(let j=1;j<=16;j++){
  const n=j===16?'S04':'Y'+String(j).padStart(2,'0');
  let a=U.matchMap[n],v=a.region||a.keys;
  let f=pulse(t,v[0][0]-.09,v[0][0]+.13,v.at(-1)[0]+.12,v.at(-1)[0]+(j===16?.51:j<=3?.61:j<=5?1.15:1.93));
  if(f<.005)continue;
  let [x,y,z,r,s]=hermite(t,v);
  let delay=mx(0,t-v.at(-1)[0]);
  if(j===16){let a=hermite(t,U.matchMap.S04.shape);r=.52*a[0];s=.56*a[1]}
  r+=.81*delay;s+=1.32*delay;
  shells.push([x,y,z,r,s,f,j])
 }
 if(strong)for(let j of [16,18]){
  let v=U.matchMap['Y'+j].colour;
  if(t<v[0][0]-.14||t>v.at(-1)[0]+.32)continue;
  let [x,y,z,a,b]=hermite(t,v);
  let f=pulse(t,v[0][0]-.14,v[0][0]+.14,v.at(-1)[0],v.at(-1)[0]+.32);
  shells.push([x,y,z,mx(1.,a),mx(1.,b),f,j+1])
 }
 if(!shells.length)return send;
 return (p,rx,ry,rz,g,sm=0,fl=0,soot=0)=>{
  if(g<.001||p[2]<246||p[2]>365||p[0]<31.||p[1]<-101)return send(p,rx,ry,rz,g,sm,fl,soot);
  let back=0.,maxR=0.;
  const w=.56*rx+.44*ry,h=.32*w+.68*rz;
  let r=.58*w+.42*rz;
  for(let [x,y,z,a,b,f,j] of shells){
   let l=p[0]-x,m=p[1]-y,n=p[2]-z;
   let s=l*out[0]+m*out[1]+n*out[2];
   let first=.82*r-.19*mn(a,b);
   if(s< -first || s>34.+r)continue;
   let u=(l*east[0]+m*east[1]+n*east[2])/mx(1.16,a+.53*w);
   let v=(l*down[0]+m*down[1]+n*down[2])/mx(1.22,b+.51*h);
   let q=u*u+v*v;
   let edge=j===16?3.94:j===7||j===6?2.86:j===8?2.68:2.42;
   if(q>=edge)continue;
   let weight=f*(1.-smooth(.42,edge,q));
   let deep=s+first+mx(.17,.09*a);
   let cut=deep*weight;
   if(cut>back){back=cut;maxR=r}
  }
  if(back>.002){
   let d=mn(back,(strong?2.84:2.18)*maxR+(strong?4.3:2.45));
   p=[p[0]-out[0]*d,p[1]-out[1]*d,p[2]-out[2]*d];
   g*=1.-smooth(.39*r,1.23*r,back-d)
  }
  send(p,rx,ry,rz,g,sm,fl,soot);
 }
}
function shape(t,o,kit){
 if(t< -36||t>14||!o.smoke&&!o.clouds)return;
 const {jets,rr,off}=kit;
 const ell=beneath(t,kit.ell);
 jets(false);
 const drift=mx(0,t-2.48),sweep=smooth(1.3,4.4,t),drop=smooth(2.24,5.98,t),lift=smooth(.42,1.69,t);
 const body=pulse(t,-36.,-21.,4.62,6.69);
 // A rising layer against the north perimeter. Keep the ridged, brighter edge
 // ahead of this layer, and the obscured recess in front of the retreating wall.
 if(o.smoke){
  for(let i=0;i<=18;i++){
   let x=2.53+(i*.93+.073*i*i)*(1.+.28*drop);
   let floor=6.83+3.06*smooth(0.,8.,x)+1.73*sin(2.3+i*.41+.5*t)+drop*(14.+8.*rr(76,i))+.97*drift;
   let skipfire=1.-pulse(t,-36.,-21.,.28,1.42)*smooth(12.3,17.4,x)*(1.-smooth(21.1,24.,x));
   let base=1.34+.097*x+.51*lift+.252*drift;
   let weight=body*smooth(3.4,8.14,x)*(1.-smooth(39.,63.,x));
   for(let j=0;j<10;j++){
    let n=11807+i*569+j,r=base*(.77+.29*rr(n,3));
    let y=floor-j*.99*base+.61*sin(i*2.08+.89*t+.53*j);
    let a=x+.38*base*cos(.73*t+1.42*i+1.26*j);
    let north=margin(a,y,1);
    let d=mx(north+.63*r,-4.5-.86*x)+(.46+.33*rr(n,5))*sweep*r;
    let p=pt(a,y,d);
    let smoke=.69+.095*rr(n,1),shade=.99-smoke;
    let g=weight*(j===0?.61:1.)*(1.-(1.-skipfire)*pulse(y,.4,3.,7.75,10.8));
    ell(p,1.39*r,r,1.44*r,4.79*g,smoke,0,shade);
    if(j<5){
     let m=off(p,-.33*r,.62*r,.57*r*sin(.48*t+n));
     ell(m,.88*r,.79*r,1.13*r,2.12*g,.64,0,.35)
    }
   }
  }
  // Hold the shaded face behind the bank once the upper part has shifted.
  let weight=body*smooth(1.14,2.81,t);
  if(weight>.005)for(let i=0;i<12;i++){
   let u=i/11,x=1.23+u*(25.+21.*drop);
   for(let j=0;j<5;j++){
    let yy=-5.7+j*(3.8+drop*1.62)+.9*sin(i+t*.81);
    let z=margin(x,yy,1);
    let hollow=3.02*mx(0.,1.-abs(x-7.)/6.);
    let d=mx(z+.67,-6.14-.82*x)+drop*3.2-.48*hollow;
    let r=3.62+u*1.94+.54*drift;
    let p=pt(x,yy,d);
    let a=weight*(.23+.73*smooth(5.43,12.81,x))*smooth(2.1,6.,x);
    ell(p,r*.94,r*.99,r*1.49,a*5.29,.51+.14*u,0,.33+.02*u)
   }
  }
 }
 if(!o.clouds||t<.01)return;
 // Two upper shoulders extend well above the small jets. Their centres
 // follow the wall motion but the lower margin advances independently.
 const [left0,right0,top0,bottom0,dx]=hermite(t,[
  [0.,-2.5,1.,-4.6,-.33,.08],[.79,-3.7,2.,-5.,.32,.6],
  [1.24,-3.31,5.6,-7.61,1.32,.92],[1.58,-3.36,8.2,-9.61,2.07,1.11],
  [1.97,-3.51,10.9,-11.63,2.71,1.22],[2.43,-3.63,14.3,-12.86,3.22,1.74],
  [2.88,-4.36,18.1,-12.37,4.88,2.22],[3.33,-4.81,23.2,-13.61,7.27,2.67],
  [3.89,-5.81,27.1,-15.66,10.86,3.21],[4.44,-6.25,30.6,-18.14,15.13,3.7],
  [5.18,-6.6,34.7,-20.71,17.91,4.61],[5.74,-7.71,37.68,-23.46,21.7,5.11],
  [6.53,-9.8,43.9,-23.3,28.16,6.85],[8.72,-16.,47.,-18.,39.,8.85]]);
 let density=pulse(t,.08,.87,5.24,7.39);
 const part=smooth(2.74,4.27,t);
 const rr0=1.31+.59*lift+.84*sweep+1.94*drop;
 for(let i=0;i<18;i++){
  let u=i/17,x=mix(left0,right0,u);
  let h=clamp((x+1.93)/(8.6+19.11*part));
  let width=mx(rr0*1.14,(right0-left0)/7.9),r=width*(.86+.214*rr(i,2));
  let shade=smooth(.78,13.,x);
  let depth=-.38-.64*mx(x,0.)-.1*abs(x)+.93*lift+dx*.29;
  let valley=exp(-((h-.396)**2)*27.1)*part;
  let crown=top0+.76*sin(i*.83+t*.51)+valley*6.2+4.8*smooth(.68,1.,u);
  let bottom=bottom0+.38*sin(.39*t+i*.63)+.66*smooth(.16,.81,u);
  for(let j=0;j<9;j++){
   let seed=i*317+j+7048,v=j/8;
   let x0=x+r*.23*sin(i+t*.79+v*3.2);
   let y=mix(crown,bottom,v);
   let deep=depth-.96*r-.013*y+.4*sin(i*1.62+t*.73)-mx(0.,x)*.17-3.13*part;
   let p=pt(x0,y,deep);
   let w=r*(.75+.26*rr(seed,4));
   let vertical=mx(w,(bottom-crown)/3.53);
   let curtain=smooth(.38,1.,v);
   let grey=.109+.19*shade+.21*curtain+.11*valley;
   let dark=.093+.108*shade+.22*curtain+.21*valley;
   let a=5.41*density*(1.-.36*valley)*(.76+.41*rr(seed,15));
   if(j===8){a*=.46;vertical=mx(.83*r,vertical*.47)}
   ell(p,w*1.14,w*1.11,vertical,a,grey,0,dark);
   if(j%2===0){
    let b=pt(x0+.63*r*cos(i+t*.79),y-.13*r,deep+.56*r);
    ell(b,.73*r,.76*r,vertical*.76,a*.63,grey*.91,0,dark*.89)
   }
  }
 }
 // The shaded north return deepens well below the illuminated strip.
 // Its lower edge runs obliquely across the face, with a narrow gap
 // immediately beside the damaged corner. Never tie it to roof descent.
 const rise0=pulse(t,.58,2.23,4.47,6.74);
 const [furthest,heel,skirt,side,reach]=hermite(t,[
 [.58,22.,1.,11.7,1.25,1.1],[1.31,24.,2.21,13.,1.41,1.41],
 [1.89,26.,3.31,14.,1.84,1.52],[2.49,30.,4.11,16.,1.82,1.86],
 [2.87,34.,5.42,17.,2.06,2.51],[3.32,38.,6.57,18.32,2.72,3.74],
 [3.71,40.,8.01,23.,3.14,4.68],[4.09,43.,11.74,27.,3.37,5.31],
 [4.6,46.3,17.21,32.21,4.48,6.85],[5.2,50.,23.41,39.45,5.36,9.2],
 [6.24,54.,37.,53.,7.85,13.24],[7.47,57.,57.,72.,11.74,19.55],
 [9.78,65.,86.,98.,13.14,23.36]]);
 const plunge=smooth(3.12,5.73,t);
 if(rise0>.001)for(let i=0;i<16;i++){
  let u=i/15,run=mix(3.38-4.*plunge,furthest,u);
  let L=skirt+(heel-skirt)*(1.-smooth(.01,.35,u))+1.61*cos(10.*u+.73*t);
  let top=-9.+2.*sin(8.*u+t*.76);
  let x0=run+.57*cos(4.8*i+t*.63);
  let cut=1.-smooth(.77,.98,u);
  let gain=rise0*smooth(.039,.31,u+.26*plunge)*(.71+.29*cut);
  let w=side+1.24+u*1.43;
  for(let j=0;j<10;j++){
   let k=7606+20*i+j,b=j/9;
   let x=x0+.36*w*sin(4.77*i+t*.69+j*.87);
   let y=mix(top,L,b);
   let z=margin(x,y,1)+reach*.47;
   // Beyond the near corner, keep a grey return ahead of the moving block.
   let near=-2.92-.855*x+.77*mx(0.,y-4.)*.58;
   let d=mx(z,near)+(.41*rr(k,12)+.15*sin(1.73*i+t*.66))*w-1.9;
   d-=2.89*(1.-plunge)*(1.-smooth(2.,12.,x));
   let h=mx(w*1.26,(L-top)/5.45);
   let p=pt(x,y,d);
   let f=gain*(.76+.36*rr(k,3))*(1.-.36*smooth(.82,1.,b));
   let grey=.557+.134*rr(k,2)+.047*b;
   ell(p,w*1.32,w*1.26,h*1.16,6.48*f,grey,0,.997-grey);
   if(j%2===1){
    let q=off(p,-.28*w,.73*w,.31*h);
    ell(q,1.07*w,w,h,4.64*f,.61,0,.349);
   }
  }
 }
 // Rolling undercut at the base of the arch. The tight caps remain
 // brightest, with the half-lit connecting layer distinctly behind them.
 if(t>1.76&&t<9.8){
  let open=smooth(2.04,3.52,t);
  let spill=smooth(3.55,5.42,t),drop=mx(0.,t-5.3);
  for(let i=0;i<=13;i++){
   let u=i/13;
   let x=2.43+u*(6.6+12.41*open+9.*spill)+3.13*spill+.73*cos(t*.69+i*2.46);
   let start=-3.63+1.42*sin(i+.78*t)-4.84*spill;
   let end=3.+(5.86+8.1*spill)*open+7.91*drop+1.6*sin(.67*t+i*1.23);
   let lamp=smooth(1.84,3.19,t)*(1.-smooth(5.32,7.11,t));
   let edge=smooth(.16,.49,u);
   for(let j=0;j<7;j++){
    let v=j/6,seed=32647+13*i+j;
    let y=mix(start,end,v),a=x+.81*sin(i*.87+j*.72+t*.51);
    let r=(1.31+1.76*open+1.47*spill+2.71*drop)*(.81+.34*rr(seed,3));
    let d=-3.72-.51*a+1.66*v+(2.31+2.7*spill)*open+.5*r*cos(i*2.76+v*4.87+.72*t);
    let p=pt(a,y,d);
    let light=.23+.19*v+.08*edge;
    let g=(.23+.77*smooth(.22,.57,u))*(.8+.33*rr(seed,7));
    let s=4.81*g*lamp;
    ell(p,1.13*r,1.21*r,r*1.45,s,light,0,.177+.17*edge+.05*v);
    if(v<.67&&u>.25){
     let q=pt(a-.17*r,y-.26*r,d+.71*r);
     ell(q,r*.83,.92*r,.79*r,s*.66,light*.69,0,.093+.1*v)
    }
   }
  }
 }
 // Two low downturned ridges merge under the bright returns at Y13 and Y14.
 // They thicken outward before obscuring the orange points.
 if(t>3.23&&t<10.6){
  let inc=smooth(3.39,4.63,t),fill=smooth(4.17,5.71,t),tail=mx(0.,t-5.6);
  let power=pulse(t,3.28,4.3,5.73,7.67);
  for(let i=0;i<10;i++){
   let u=i/9,x=3.47+1.16*i+(u-.43)*(8.65*inc+18.9*fill+8.1*tail);
   let rise=7.32*sin(.82+2.*u)+6.9*fill;
   let high=14.5-rise*inc+1.4*cos(t+i*.71)+.93*tail*tail;
   let low=19.6+9.22*inc+9.12*fill+10.5*tail+1.87*sin(t*1.13+i);
   let r=(1.43+inc*2.06+fill*1.88+tail*1.59)*(.78+.47*rr(i,18));
   for(let j=0;j<7;j++){
    let v=j/6,k=81841+j+i*123,y=mix(high,low,v);
    let a=x+1.26*sin(t*.9+i*2.19+j*.7);
    let near=mn(margin(a,y,1),margin(a,y,0));
    let d=mx(.53*near,near+2.8-4.3*u)+2.39*inc+1.14*fill+3.7*tail+.62*r*sin(k+t*.7);
    let p=pt(a,y,d);
    let shade=smooth(.34,.78,u)+.33*v;
    let light=.129+.29*shade,shadow=.082+.233*shade;
    let g=power*(.17+.83*smooth(-.09,.29,u+.28*fill))*(.56+.46*rr(k,5));
    ell(p,r*1.09,r*1.21,r*1.41,5.67*g,light,0,shadow);
    let c=pt(a+.38*r,y-.31*r,d+.64*r);
    ell(c,.81*r,.76*r,.89*r,3.75*g,.74*light,0,.71*shadow)
   }
  }
 }
 // Fine light ridges running almost vertically beside the turning edge.
 // Their lower ends retract as the darker space between the two arcs appears.
 const foot=1.-smooth(2.74,4.7,t);
 if(foot>.001){
  for(let i=0;i<13;i++){
   let x=-3.82+.62*i+.16*sin(i*.47+t*1.5);
   let f=smooth(.63,1.7,t);
   for(let j=0;j<9;j++){
    let k=486+i*46+j,l=j/8;
    let y=mix(-7.61,1.27+2.07*smooth(1.34,2.72,t),l);
    let r=(.76+.41*rr(k,1))*(1.+.46*lift);
    let a=3.72*foot*density*(.77+.32*rr(k,6));
    let d=-2.93+1.1*lift-.11*x+.86*l+.34*sin(i+j*.61+t*1.16);
    let p=pt(x+.27*cos(1.43*t+j*.62),y,d);
    let side=smooth(-1.84,2.,x);
    let br=.076+.136*side,sm=.181+.17*side;
    ell(p,r,r,r*1.24,a,sm,0,br);
    if(i%2===0&&j%2===0){
     let q=pt(x-.15*r,y-.21*r,d+.64*r);
     ell(q,.73*r,.64*r,.69*r,a*.82,sm*.61,0,br*.5);
    }
   }
  }
 }
}
U.shoulders=shape;
U.recessKit=(t,kit)=>t>=.44&&t<7.58?{...kit,ell:beneath(t,kit.ell,true)}:kit;
})(SiteStudy);
