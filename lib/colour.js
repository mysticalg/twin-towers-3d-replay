/* Relative light in the U003 close-up. Density, depth, streak lengths and count
   illustrate the image footprint. No temperature, load or material is inferred. */
((U)=>{
'use strict';
const {curve,matchMap,sin,cos,exp,mix,smooth,pulse,clamp,mn,mx,random}=U;
const rr=(n,j)=>random(124567+379*n+51*j);
const get=(id,t)=>{
 const k=matchMap['Y'+id]?.colour;
 if(!k)return;
 let f=pulse(t,k[0][0]-(id>17?.55:.084),k[0][0]+.04,k.at(-1)[0]-.03,k.at(-1)[0]+(id===17?.59:.26));
 if(f<.001)return;
 let [x,y,z,a,b,c,bright,tilt]=curve(t,k);
 return [[x,y,z],a,b,f,mx(0,c),mx(0,bright),tilt]
};
// The two transverse axes are fixed in site coordinates, even in orbit view.
const off=(p,x,y,z)=>[p[0]-.61678*x-.40738*y+.67352*z,p[1]+.78661*x-.35039*y+.5084*z,p[2]-.02888*x-.84337*y-.53656*z];
function colourAir(t,o,kit){
 if(!o.fires||t< -1.12||t>5.38)return;
 let {ell}=kit;
 for(let j of [16,17,18,19]){
  let a=get(j,t);if(!a)continue;
  if(j===17&&!o.debris)continue;
  let [p,x,y,f,c,n,lean]=a;
  let heat=f*Math.pow(c,.41);
  // Short, partially obscured colour along the moving lip. The offsets
  // through the haze are assumed and do not identify a burning object.
  if(j===18)p=off(p,-.19,-.16,1.24+1.41*smooth(.69,1.89,t));
  if(j===16)p=off(p,.16,-.22,.38+.46*smooth(1.6,2.97,t)+3.06*pulse(t,2.52,3.51,4.4,4.92));
  if(heat<.005)continue;
  if(j===17){
   // A thin haze behind the brighter, individually animated streaks.
   for(let i=0;i<11;i++){
    let v=(i-5)/5,q=off(p,v*x*lean*.58,v*y,-.46);
    let r=(.49+.14*cos(i+t*8))*mx(.54,x),ry=mx(r,y*.31);
    let d=.37*heat*(1.-.54*v*v);
    ell(q,r,r,ry,d,.09,.88,.025)
   }
   continue
  }
  let big=j===16,later=smooth(2.77,3.68,t);
  let g=(big?1.28+.24*later:j===18?1.43:1.38)*heat/mx(1.,.64*Math.sqrt(x*y));
  let depth=mx(.54,mn(x,y)*.88),intensity=big?.74+.049*later:j===18?.85:.94;
  let r=mx(.4,mn(x,y));
  let side=mx(.36,x*(big?1.06:.84));
  ell(p,side,side,mx(.5,y),g*.44,.05,intensity,.01);
  if(big&&t>2.91&&t<4.86){
   // The light is a narrow oblique band behind a partly detached curl.
   // Keep the upper part attached to its measured moving end.
   const k=pulse(t,2.91,3.58,4.27,4.85);
   for(let j=0;j<8;j++){
    let h=2*j/7-1.,s=mx(.43,side*(.58+.17*sin(j*2.39+1.9*t)));
    let q=off(p,-.57*h*x+.43,y*(h*1.41-.39),2.02+.19*h);
    ell(q,s,s*.78,s*1.06,g*k*.449,.17,.695,.012);
   }
  }
  // The observed warm patch is diffuse through the intervening dust.
  // Retain a veil near its front, with short, ragged boundaries.
  if(big||j===18)for(let i=0;i<11;i++){
   let v=i/10,θ=i*2.4+t*.63;
   let s=mx(.56,side*(.82+.34*cos(θ)*cos(θ)));
   let q=off(p,side*.32*sin(θ),(.5-v)*y*(big?2.18:1.52),1.+v*(big?2.9:1.46));
   ell(q,s,s,mx(y*.62,s),g*(big?.157:.127),.22,big?.59:.55,.068)
  }
  let N=big?31:15;
  for(let k=0;k<N;k++){
   let seed=j*597+k,h=2*(k+.5)/N-1;
   let arg=2.3999*k+t*1.16;
   let radial=Math.sqrt(1.-h*h)*(.56+.51*rr(seed,1));
   let vx=cos(arg)*radial*.94+h*lean*.99,vy=h*.92;
   let q=off(p,x*vx,y*vy,depth*(.74*sin(arg)*radial+.28));
   let s=(.31+rr(seed,2)*.39)*(.62*r+.38*Math.sqrt(x*y));
   let bright=(.53+.43*rr(seed,3)+.177*sin(t*7.38+seed*6.3))*(1.-.31*h*h);
   let amp=g*bright,rise=j===18?1.48:1.13;
   ell(q,s*.92,s,s*rise,amp,.042,intensity,.016)
  }
 }
}
function colourPoints(t,o,hot,light){
 if(t< -1.12||t>6.62||!(o.fires||o.debris))return;
 if(o.fires)for(let j of [16,18,19]){
  let a=get(j,t);if(!a)continue;
  let [p,x,y,f,c,n,lean]=a,mag=f*Math.pow(c,.43);
  if(mag<.008)continue;
  let early=1.-smooth(2.74,3.35,t),base=j===16?.18+.23*early:j===19?.52:.184;
  let count=j===16?27:16;
  for(let i=0;i<count;i++){
   let k=j*124+i,r=2.39996*i+.21*sin(t*7+i);
   let v=(2*i+1)/count-1,x0=Math.sqrt(1.-v*v)*cos(r);
   let q=off(p,x*(.75*x0+v*lean*.77),y*(v*.81+.11*sin(11.63*t+i)),.31+rr(k,2)*.46);
   let s=mx(.31,.8*Math.sqrt(x*y))*(.77+.68*rr(k,3));
   light(q,s,mag*base*(.57+.4*sin(9.71*t+i*1.35)),[1,.23+.14*rr(k,4),.042])
  }
 }
 if(!o.debris||!o.illustrated)return;
 const a=get(17,t);
 if(!a)return;
 let [p,x,y,f,c,n,lean]=a;
 // Deterministic spray. Launch times are stratified. Vertical displacement follows
 // gravity with a spread of terminal speeds, then the view envelope sets visibility.
 let count=367,k1=Math.floor((t-.89)*count),late=smooth(2.56,3.77,t);
 let col=clamp(.12+.74*Math.sqrt(c)+.29*n);
 let width=mx(.36,x),height=mx(.93,y+.93);
 let v0=mx(0,t-1.17);
 for(let i=mx(0,k1-1450);i<=k1;i++){
  let k=i+3987,born=.89+(i+rr(k,1))/count,age=t-born;
  if(age<0||age>3.42||born>3.94)continue;
  let launch=3.76+3.64*rr(k,3),terminal=15+29*rr(k,4);
  let d=terminal*age+(launch-terminal)*(1.-exp(-9.81*age/terminal))*terminal/9.81;
  let start=1.12+mx(0,born-1.46)*3.29;
  let h=302.2-start-d;
  let dz=h-p[2],v=-dz/(.837*height);
  if(Math.abs(v)>2.18)continue;
  let taper=(1-smooth(.59,1.88,Math.abs(v)));
  let amp=col*taper*f*(.42+.58*rr(k,6));
  if(amp<.021)continue;
  let spread=(.53+.61*rr(k,2))*(.56+.42*mn(1.74,age));
  let sx=(rr(k,8)+rr(k,9)-1)*width*1.53*spread+clamp(lean,-.67,.67)*v*.49*width;
  let sy=(rr(k,11)-.5)*width*1.63;
  let q=off(p,sx,-dz*.814,.54+sy-.53*dz);
  q[2]=h;
  let flick=.74+.24*sin(i*45.1+t*29.31);
  let len=(.092+.31*rr(k,12)*mn(1.7,.51+age))*flick;
  let r=(.019+.064*rr(k,13)**1.68)*Math.sqrt(amp)*1.07;
  let glow=.34+.32*rr(k,15)+.14*flick;
  hot(q,r,r,len*mx(.35,Math.sqrt(amp)),.084*sin(k+.83*t),.11*cos(k),0,[.42+.79*glow,.118+.402*glow,.034+.139*glow]);
  if(o.fires)light(q,.214+.245*rr(k,14),amp*flick*(.49-.17*late),[1.,.35+.19*rr(k,7),.082])
 }
}
U.colourAir=colourAir;U.colourPoints=colourPoints
})(SiteStudy);
