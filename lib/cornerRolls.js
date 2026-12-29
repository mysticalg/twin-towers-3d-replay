/* Rolling edges in U003. Dimensions are held-plane estimates.
   Along-sight depth and the fill shaded below/behind each crest are illustrative.
   Some regions are connected parts of the same cloud. */
((U)=>{
'use strict';
const {mx,mn,clamp,mix,exp,sin,cos,hermite,smooth,pulse,matchMap}=U;
const shapes=Object.values(matchMap).filter(d=>d.region&&/^Y\d+$/.test(d.key));
const uvw=(p,x,y,z=0)=>[p[0]-.61678*x-.40738*y+.67352*z,p[1]+.78661*x-.35039*y+.5084*z,p[2]-.02888*x-.84337*y-.53656*z];
const head=(d,t)=>{
 let v=d.region;
 let [x,y,z,rx,ry]=hermite(t,v),delay=mx(0,t-v.at(-1)[0]);
 if(delay>0){
  let h=mn(v.length-1,4),a=v[v.length-h-1],b=v.at(-1);
  let f=.88*(1.-exp(-delay/.88))/(b[0]-a[0]);
  x+=clamp((b[1]-a[1])*f,-8,8)+.86*delay;
  y+=clamp((b[2]-a[2])*f,-8,8)-.82*delay;
  z+=clamp((b[3]-a[3])*f,-8,8)-2.16*delay*delay;
  rx+=(.94+.26*rx)*delay;ry+=(1.03+.33*ry)*delay
 }
 return [[x,y,z],rx,ry]
};
// Near the corner the two films separate dark material on the north
// from lighter overlapping curls on the lit side. Keep the two layers
// continuous in time and anchored to the same standing façade.
function veil(t,o,kit){
 if(!o.smoke||t< -237||t>24)return;
 const {ell,rr,folds,off}=kit;
 const exposure=pulse(t,-237,-108,7.6,20.);
 const open=smooth(.43,3.34,t),move=mx(0,t-2.33);
 // The lower boundary on the shaded wall sweeps under the bright rolls.
 for(let i=0;i<12;i++){
  let u=i/11,phase=1.72*i;
  let z0=304-3.7*sin(u*3.49)+3.5*(1.-smooth(0,.28,u));
  let drift=1.-exp(-mx(0,t-4.2)*.41);
  for(let b=0;b<6;b++){
   let height=b*6.45+1.25*sin(t*.68+phase+b);
   let z=z0+height-mn(59.,(1.7+1.65*u)*mx(0,t-4.01))-.7*open;
   let x=94.1-49.7*u+1.8*sin(.356*t+phase+b*.88)+2.2*drift;
   let y=-69.95+1.58*b+.68*sin(t*.37+i)+drift*(14.+17.*u);
   let r=(3.8+2.47*rr(120+i,b)+b*.91+drift*4.72)*(.61+.43*smooth(0,.32,u));
   let shade=rr(18+i,b)*.17+.344;
   let clear=smooth(.61,1.87,t)*(1.-smooth(5.,9.3,t))*(1.-smooth(311.,334.,z))*smooth(58.,86.,x);
   y-=clear*(2.1+3.3*u);
   let amp=exposure*(1.-.998*smooth(4.31,6.24,t))*(1.-.97*clear)*(.89+rr(i,2+b))*(.4+.6*smooth(.01,.32,u))*(1.-.73*smooth(1.84,7.3,move));
   ell([x,y,z],1.29*r,1.02*r,r*(1.39+rr(i,b)*.48),amp*2.74,shade,0,.995-shade);
   if(b<3){
    let a=sin(phase+t*.92+b*.71);
    let q=[x-r*.47,y+r*.46,z+r*(.39*a-.72)];
    ell(q,r*.77,r*.76,r,amp*1.72,.58,0,.407)
   }
  }
 }
 // Sunlit shoulder to the left of the damaged column, before and during
 // the tip. The front is drawn in the space between recorded margins.
 for(let i=0;i<11;i++){
  let age=t-.26*i;
  let q=(.69+.31*sin(.47*t+i*2.753));
  let p=[101.43+q+7.52*open-1.42*i/11,-80.79+.81*sin(1.54*t+i)+3.52*open,304.42+3.7*i+sin(t*1.38+i*.83)-1.13*move];
  let rs=4.13+i*.46+q,op=exposure*(1.-smooth(.54,2.84,age));
  ell(p,rs,1.21*rs,rs*1.46,op*3.91,.54,0,.28);
  if(i<5){
   let a=off(p,.37*rs,.14*rs,rs*(q*.38-.45));
   folds(a,rs*.78,456+i,age,8,op*2.62,.48,0,.14,1.,1.21)
  }
 }
}
function connect(t,o,kit,centers){
 if(!o.clouds||t<.34||t>11.2)return;
 const {ell,rr,mix3,off}=kit;
 kit.jets(false);
 const wall=[97.8512,-72.7988,302.4251];
 const site=(x,y,d)=>uvw(wall,x*(1.-d/542.),y*(1.-d/542.),d);
 const lift=smooth(.72,2.63,t),split=smooth(2.55,4.16,t),turn=smooth(3.1,5.3,t);
 // The two crests roll in opposite directions. The central veil thins as they
 // separate. Its base follows the falling corner for only the first seconds.
 let [xx,yy,rx,ry,dep]=hermite(t,[
 [.34,-1.3,-2.6,1.71,2.16,-1.63],[.75,-1.31,-2.81,2.1,3.11,-1.23],
 [1.13,-1.13,-2.74,2.9,3.62,-.89],[1.49,-.39,-2.35,3.41,3.98,-.63],
 [1.91,.28,-1.73,3.9,4.11,-.11],[2.4,1.19,-.73,4.4,5.17,.21],
 [2.9,2.58,.73,4.76,5.6,1.08],[3.37,3.83,2.22,5.61,5.31,2.3],
 [3.96,6.7,4.3,6.6,6.9,4.39],[4.7,9.9,6.54,8.36,7.83,6.73],
 [5.9,12.64,3.2,11.52,11.53,8.7]]);
 let centre=site(xx,yy,dep),power=pulse(t,.34,.91,2.71,4.44);
 if(power>.001){
  // Recessed material close to the moving face. Shade increases to the north.
  ell(centre,rx*.94,rx,ry*1.04,3.19*power,.27,0,.185);
  for(let j=0;j<16;j++){
   let θ=j*2.39996+.27*t,sy=sin(θ),ux=cos(θ);
   let r=.77+.16*rr(j,6),h=.28+.224*rr(j,7);
   let p=uvw(centre,rx*r*ux,ry*r*sy,-rx*(.29+.16*rr(j,12)));
   let edge=clamp(.45+.63*ux);
   let opacity=3.43*power*(.59+.44*rr(j,22))*(1.-.63*smooth(.25,.9,sy));
   ell(p,rx*h,rx*h,ry*h,opacity,.12+.23*edge,0,.041+.18*edge);
  }
 }
 // A sunlit lower shoulder slopes down across the visible east ribs.
 // Broad folds remain behind Y04, which rolls out of this layer.
 let shoulder=pulse(t,.34,1.33,2.79,5.71);
 if(shoulder>.001)for(let j=0;j<10;j++){
  let u=j/9,age=mx(0,t-.52-.32*u),w=(1.-exp(-age*1.24));
  let x=-3.3-12.*u-1.3*turn-1.4*w*u;
  let y=-3.92+u*4.27+2.35*w+1.11*sin(4*u+t*.67)-2.*split;
  let d0=-.65-.46*Math.abs(x)+.65*w;
  let p=site(x,y,d0);
  let r=(2.16+.97*w+1.67*u+.32*sin(j*2.4+t*.58))*(.82+.33*lift);
  let g=shoulder*2.84;
  ell(p,r*.94,r*1.18,r*1.35,g,.155+.14*u,0,.073+.14*u);
  for(let i=0;i<4;i++){
   let k=153+j*17+i,θ=k*2.4+.43*t;
   let h=uvw(p,r*.61*cos(θ),r*.8*sin(θ),r*(.32+.45*rr(k,2)));
   let l=r*(.36+.21*rr(k,4));
   ell(h,l,l*.93,l*.95,g*.73,.08+.16*u,0,.034+.09*u)
  }
 }
 // Recesses connecting the upper and lower crests, each at its own depth.
 // The gap over the orange trace widens first. No filled elliptical ring.
 for(let [a,b,w,h,light,below,offset] of [
  [4,6,.89,.84,.13,.1,-.29],[6,7,.86,.88,.22,.12,-.39],[7,8,.83,.77,.26,.47,-.65],
  [7,9,.86,.87,.33,.3,-.9],[2,7,.71,.79,.31,.33,-.89],[4,5,.6,.74,.15,.43,-.64],
  [6,5,.62,.67,.23,.45,-.79],[10,8,.76,.64,.42,.47,-1.12],[10,9,.67,.71,.49,.48,-.86],
  [2,13,.73,.68,.42,.36,-1.1],[13,14,.83,.98,.12,.25,-.36],[5,15,.77,.89,.25,.4,-.86],
  [13,15,.71,.92,.22,.38,-.54],[9,8,.64,.83,.24,.44,-.56]]){
  let m=centers[a],n=centers[b];if(!m||!n)continue;
  let d=mn(m[3],n[3])*smooth(.84,1.42,t);
  if(a===6&&b===7)d*=1.-.93*smooth(2.79,3.93,t);
  if(b===13&&a===2)d*=.37;
  if(a===10&&b===8)d*=smooth(4.41,5.29,t);
  if(d<.005)continue;
  for(let i=0;i<9;i++){
   let f=(i+.5)/9;
   let x=mx(1.19,mix(m[1],n[1],f))*w,y=mx(1.39,mix(m[2],n[2],f))*h;
   let v=mix3(m[0],n[0],f),s=sin(f*3.14);
   let seed=a*9+b*119+i*267;
   let dep=mx(x,y);
   let u=uvw(v,(rr(seed,4)-.5)*x*.39,y*(below-.17*s),(offset-.23*s)*dep);
   let grey=light,soot=mn(.97-grey,.087+.143*s);
   ell(u,x*1.2,x*1.19,y*1.23,2.85*d,grey,0,soot);
   if(i%2){
    let p=uvw(u,(rr(seed,7)-.5)*x*.86,-.67*y,.47*x);
    ell(p,x*.76,x*.78,y*.71,2.26*d,.68*light,0,soot*.51)
   }
  }
 }
 // Material below the right cheek. Keep the lower upright distinct until
 // it joins the much larger downward front.
 for(let a of [7,8,9,10,12,13,14,15]){
  let q=centers[a];if(!q)continue;
  let [p,x,y,f]=q,s=mx(x,y);
  let later=a>=13;
  if(a===10||a===12)f*=smooth(3.8,5.11,t);
  for(let j=0;j<5;j++){
   let u=j*.25,r=(.89+.23*u)*s;
   let b=uvw(p,x*(.16+.18*sin(j+t*.46)),y*(.85+1.46*u),-s*(.82+.67*u));
   let heat=later?.17+.22*u:.24+.29*u;
   let dark=later?.14+.19*u:.24+.19*u;
   ell(b,r*.91,r,1.23*r,f*(2.44-.71*u),heat,0,dark)
  }
 }
}
function rolls(t,o,kit){
 if(t<.34||t>10.2||!(o.clouds||o.puffs))return;
 let {ell,rr,mix3,jets,folds}=kit;
 let centers={};
 for(let d of shapes){
  let j=+d.key.slice(1),main=d.kind==='Cloud';
  if(main?!o.clouds:!o.puffs)continue;
  const v=d.region,first=v[0][0],last=v.at(-1)[0];
  let a=t-first,trail=t-last,big=j>=6&&j<=9,late=j>12;
  let span=j===1?.47:j===2||j===3?.97:j<=5?1.85:j===11?1.67:j===10||j===12?1.52:2.08;
  let f=pulse(t,first-(j===1?.033:.117),first+.061,last+.043,last+span);
  if(f<.002)continue;
  jets(!main);
  let [p,x,y]=head(d,t);
  centers[j]=[p,x,y,f];
  let low=mn(x,y),size=Math.sqrt(x*y),seed=748+j*394;
  // Separate the two local lobes and retain the dark pocket below the crowns.
  let shade=[0,.229,.251,.232,.061,.052,.198,.113,.201,.291,.047,.091,.053,.021,.028,.059][j];
  let soot=j===9?.172:j===6?.074:big?.034:j===1?.166:j===3?.15:.019;
  let gain=f*(j===1?2.93:j<=3?3.07:big?8.94:late?8.72:6.76);
  
  ell(p,x*1.06,x*1.02,y*1.14,gain*.78,shade,0,soot);
  if(j===1){
   const root=[95.41,-71.57,304.51];
   for(let i=0;i<7;i++){
    let b=i/6,u=mix3(root,p,b);
    let w=mn(.65,y)*(.41+.54*b)+.17;
    ell(u,w*1.12,w,w,gain*.61,.31,0,.085)
   }
  }
  let n=big?47:late?39:27;
  // Curvature is attached to the advancing lip and moves with it.
  for(let i=0;i<n;i++){
   let k=seed+i,q=i*2.39996+.32*a,h=(i+.5)*2/n-1,b=Math.sqrt(1.-h*h);
   let off=(.656+.208*rr(k,2)+.084*sin(q*2+.69*a))*b;
   let u=cos(q)*off,v=sin(q)*off,z=.78*h;
   if(j===8||j===10){v=h*.62;z=.74*sin(q)*b;u=cos(q)*off+.08*sin(5.*h)}
   if(j===4||j===11||j===14||j===15){v+=.27*u*(j===15?-1:.45)}
   let px=uvw(p,x*u,y*v,size*z);
   let hsize=.219+rr(k,3)*.243;
   let r=hsize*mix(low,size,.67);
   let qx=.68*r+.32*x*hsize,qy=.72*r+.28*y*hsize;
   let warm=clamp(shade-.101*mx(0,-v)+.054*rr(k,6)+.109*mx(0,v),.009,.57);
   let weight=gain*(.39+.27*rr(k,4));
   ell(px,qx,qx*.93,qy,weight,warm,0,soot);
   if(z>-.15&&x>1.5&&y>1.45){
    let at=uvw(px,r*.39*cos(q+1.54*a),r*.43*sin(q+1.54*a),r*.6);
    ell(at,qx*.51,qx*.47,qy*.42,weight*.8,shade*.66,0,soot*.85)
   }
  }
  // Each bright edge grades into a substantially darker body. Position of
  // that rear boundary is weakly constrained in the aligned recordings.
  if(main||j===8||late||j===10||j===12){
   let factor=j===6?.79:j===7?1.04:j===9?1.34:late?1.04:.96;
   let high=uvw(p,.08*x,.64*y,-.78*size),mid=uvw(p,.13*x,y*1.21*factor,-1.11*size);
   ell(high,x*1.06,x,y*1.18*factor,gain*.91,.31,0,.182);
   ell(mid,x*.91,x*.97,y*1.21*factor,gain*.77,.44,0,.414);
  }
 }
 // The lower prongs join with the upper lip once the upright widens.
 for(let [i,j,w,r,s,k] of [[2,3,.31,.34,.41,3],[8,7,.75,.72,.12,5],[8,9,.83,.73,.27,7],[10,11,.68,.54,.1,4],[10,12,.59,.54,.08,6],[13,14,.48,.53,.23,5]]){
  if(!centers[i]||!centers[j])continue;
  let [p,x,y]=centers[i],[q,u,v]=centers[j];
  jets(i!==8);
  let until=mn(matchMap['Y'+String(i).padStart(2,'0')].region.at(-1)[0],matchMap['Y'+String(j).padStart(2,'0')].region.at(-1)[0]);
  let g=(1.-smooth(until,until+1.15,t))*(i===2?.29+.68*smooth(2.23,2.79,t):1.);
  for(let m=1;m<k;m++){
   let f=m/k,a=mix3(p,q,f),rx=mix(x,u,f)*w,ry=mix(y,v,f)*r;
   let b=uvw(a,0,-.62*mn(ry,rx)*sin(f*3.14),i===8?-.46*ry:.16*ry);
   ell(b,rx,rx,ry,2.78*g,s,0,s*.41)
  }
 }
 jets(false);connect(t,o,kit,centers)
}
// The observed crests share the same advected centre for shading
// and density. Fade at the ends of each individual observation.
const crests=[6,7,8,9,10,12,13,14,15,5,11,4].map(n=>shapes.find(d=>+d.key.slice(1)===n));
U.cornerLights=function(t,o,centres,weights){
 const f=60564+t*(60000/1001);
 const outer=[0,1,9,10];
 for(let n=0;n<crowns.length+outer.length;n++){
  const i=n+crests.length;
  weights[i].set(1,0,0,1);
  if(!o.clouds)continue;
  const j=outer[n-crowns.length];
  const sample=n<crowns.length?crownAt(n,f):skirtAt(j,f);
  if(!sample)continue;
  const [p,a,b,gain,age]=sample;
  const phase=age*(n<crowns.length?(n%2===0?.42:-.49):(j%2===0?-.66:.72));
  centres[i].set(...p,1/(1.25*a));
  weights[i].set(1/(1.24*b),gain,sin(phase),cos(phase));
 }
 if(t<.35||t>8.3)return;
 for(let i=0;i<crests.length;i++){
  let d=crests[i],v=d?.region;
  weights[i].set(1,0,0,1);
  if(!v||!(d.kind==='Cloud'?o.clouds:o.puffs))continue;
  let amount=pulse(t,v[0][0]-.05,v[0][0]+.41,v.at(-1)[0]-.14,v.at(-1)[0]+1.59);
  if(amount<.002)continue;
  let [p,x,y]=head(d,t);
  centres[i].set(...p,1/Math.max(.7,x*1.32));
  const phase=(i%2?-1:1)*(.38+.042*(i%4))*(t-v[0][0]);
  weights[i].set(1/Math.max(.7,y*1.22),amount,sin(phase),cos(phase));
 }
};
// Unitless, periodic 3D field of overlapping rolls. Red stores a signed
// displacement, GBA the outward gradient for light at a moving surface.
// It is seeded once and contains no camera, plate or time information.
U.foldVolume=function(T){
 const n=96,bytes=new Uint8Array(n*n*n*4),rand=U.gen(54703);
 for(let i=0;i<bytes.length;i+=4){bytes[i+1]=bytes[i+2]=bytes[i+3]=128}
 const wrap=i=>(i+n)%n;
 function ball(x,y,z,a,b,c){
  const w=Math.ceil(a),h=Math.ceil(b),r=Math.ceil(c),i=Math.round(x),j=Math.round(y),k=Math.round(z);
  for(let l=k-r;l<=k+r;l++){
   const dz=(l-z)/c;
   for(let m=j-h;m<=j+h;m++){
    const dy=(m-y)/b,q=dy*dy+dz*dz;
    if(q>=1)continue;
    let row=(wrap(l)*n+wrap(m))*n;
    for(let o=i-w;o<=i+w;o++){
     const dx=(o-x)/a,s=dx*dx+q;
     if(s>=1)continue;
     const p=(row+wrap(o))*4,dist=Math.sqrt(s);
     const key=Math.round(255*(1.-dist));
     if(key<=bytes[p])continue;
     const f=127.4/Math.max(.015,dist);
     bytes[p]=key;bytes[p+1]=128+f*dx;bytes[p+2]=128+f*dy;bytes[p+3]=128+f*dz;
    }
   }
  }
 }
 // A second, offset row catches the lip as the first curls behind it.
 for(let j=0;j<424;j++){
  const x=n*rand(),y=n*rand(),z=n*rand(),r=10.4+4.31*rand();
  const a=r*(.8+.51*rand()),b=r*(.84+.41*rand()),c=r*(.68+.36*rand());
  ball(x,y,z,a,b,c);
  if(j%3===0){
   const u=rand()*6.2832;
   ball(x+.37*a*cos(u),y+.42*b*sin(u),z-.51*c,a*.65,b*.67,c*.72);
  }
 }
 const tex=new T.Data3DTexture(bytes,n,n,n);
 tex.format=T.RGBAFormat;tex.type=T.UnsignedByteType;
 tex.minFilter=tex.magFilter=T.LinearFilter;
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;
 tex.needsUpdate=true;
 return tex
};

// The two pale bands below the northeast rolls. Timing uses 60000/1001
// samples relative to U003 60564. Five values after each local tick describe
// a rounded leading lobe in site metres (centre XYZ, width and height radii).
// The edge, not a specific parcel of material, is followed. The hidden side,
// separation from the wall and continuation into the bank are estimates.
const returns=[
 {name:'Upper east return',wall:[98.5962,-78.21,262.97],fade:[304,307,339,378],keys:[
  [304,98.62,-78.21,262.97,0.37,.23],[306,99.65,-78.35,262.87,0.61,.48],
  [308,100.59,-78.45,262.79,0.82,.71],[312,101.91,-78.53,262.69,1.17,1.03],
  [316,102.75,-78.57,262.67,1.46,1.32],[320,103.54,-78.64,262.75,1.71,1.56],
  [324,104.29,-78.77,262.92,1.95,1.71],[330,105.40,-79.05,263.26,2.29,1.85],
  [336,106.51,-79.37,263.59,2.63,2.03],[348,108.67,-80.89,264.37,3.43,2.31],
  [365,110.23,-81.16,263.91,4.27,3.37],[378,111.73,-81.43,262.28,5.62,4.84]]},
 {name:'Lower east return',wall:[98.5962,-77.95,259.03],fade:[310,313,340,383],keys:[
  [310,98.60,-77.95,259.03,0.29,.22],[312,99.59,-78.09,258.95,0.57,.51],
  [314,100.54,-78.23,258.89,0.83,.74],[316,101.44,-78.38,258.86,1.07,.87],
  [320,103.01,-78.72,258.89,1.50,1.11],[324,104.38,-79.18,258.99,1.89,1.38],
  [328,105.55,-79.75,259.12,2.24,1.61],[332,106.53,-80.36,259.28,2.55,1.83],
  [338,107.97,-81.31,259.53,3.00,1.91],[348,109.7,-82.42,260.18,3.65,2.45],
  [365,112.98,-83.2,258.36,4.61,3.31],[383,114.79,-83.84,254.69,6.47,5.05]]}
];
function lobesAt(r,t){
 const tick=t*(60000/1001);
 return [...hermite(tick,r.keys),pulse(tick,...r.fade)]
}
function shelves(t,o,kit){
 if(!o.puffs||t<5||t>6.4)return;
 const {ell,jets,rr,mix3}=kit;
 jets(true);
 for(let j=0;j<returns.length;j++){
  const r=returns[j], [x,y,z,rw,rh,amount]=lobesAt(r,t);
  if(amount<.001)continue;
  const time=t-r.fade[0]*1001/60000;
  // The measured contour encloses both the head and the lacy edge.
  // Place the denser part just inside it to allow for the surrounding
  // curls and the width of the reconstruction kernel.
  const edge=smooth(.006,j?.077:.084,time);
  const front=smooth(.079,.272,time);
  const slip=.62*smooth(.022,.245,time);
  const p=[x+slip-(j?.88+.014*front:.86-.041*front)*edge,
           y+slip*.77+(j?.112+.291*front:.176-.243*front)*edge,z-(j?.27:.103)*edge-.23*slip];
  const gain=amount*(6.43+1.39*j);
  // The throat remains attached briefly. Its width and height depend
  // on the age of the part of the front passing that wall opening.
  const detach=smooth(.62,1.08,time);
  for(let i=0;i<12;i++){
   const f=detach*.79+(1.-detach*.79)*i/12,k=j*410+i,neck=mix3(r.wall,p,f);
   const a=.48+.49*f,swirl=sin(5.3*f-7.3*time+j);
   const w=mx(.54,rw*a),h=mx(.48,rh*a*(1.11+.04*j));
   neck[1]+=.22*w*swirl;
   neck[2]+=.03;
   neck[2]+=.105*h*sin(7.*f-4.9*time+j);
   ell(neck,.75*w,w*1.16,h,gain*(.48+.073*swirl)*(1.-.79*detach),.047+.04*rr(k,3),0,.019);
   const end=1.-.71*f,span=(.54+.56*smooth(0,.21,time))*end;
   for(const s of [-1,1]){
    const side=[neck[0]-.13*w,neck[1]+span*s,neck[2]+s*h*.147];
    ell(side,w*.73,w*.86,h*.928,gain*.41,.025+.078*rr(k,2+s),0,.013);
   }
  }
  ell(p,rw,rw*1.02,rh*(1.083+.39*j),gain,.042,0,.008);
  for(let i=0;i<15;i++){
   const seed=i+j*173,ang=2.39996*i+time*(j?1.9:-1.52);
   const h=1.-2.*(i+.5)/15,arm=Math.sqrt(1.-h*h);
   const a=[p[0]+.63*h*rw,p[1]+.61*rw*arm*cos(ang),p[2]+.69*rh*arm*sin(ang)];
   const s=.32+.19*rr(seed,4);
   ell(a,rw*s,rw*s,rh*(s+.04),gain*.51,.02+.11*rr(seed,6),0,.009)
  }
 }
 jets(false)
}
// Broad connecting volumes originally spread over the ribbed wall
// ahead of the two smaller fronts. Constrain only this near-wall fill,
// retaining the continuous volume on the adjoining faces and above.
function separate(t,o,put){
 if(t<2.53||t>7.65)return put;
 const phase=pulse(t,2.53,3.61,5.84,7.35);
 const [h]=hermite(t,[[2.53,295],[3.33,291],[3.92,282],[4.5,277],[5.22,274.2],[5.55,270.1],[5.93,259.1],[6.35,242],[7.35,207]]);
 return (x,y,z,rx,ry,rz,d,sm=0,fl=0,dk=0,jet=false)=>{
  if(z-rz<h+16&&z+rz>h-58&&x+rx>74&&y+ry>-99&&fl<.31){
   const k=phase*smooth(84,97,x+.38*rx)*(1-smooth(118,142,x-.25*rx))*
    smooth(-96,-84,y+.21*ry)*(1.-smooth(-74.,-67.,y-.16*ry));
   const cut=k*smooth(-2.,6.,h-z+rz*.84);
   if(cut>.001){
    const depth=mx(0,h-(z-.86*rz));
    z+=cut*mn(depth*.57,rz*.58);
    rz*=1.-cut*.42;
    d*=1.-cut*(.74+.26*smooth(1,5,depth));
   }
  }
  // The more distant broad envelope starts behind these crests.
  // Hold back the coarse haze, retaining individual jets and wakes.
  if(!jet&&rx>1.3&&z>268&&x>79&&y>-146&&fl<.2){
   const hand=pulse(t,3.28,4.96,6.03,7.35)*
    smooth(269,300,z)*(1.-smooth(338,359,z))*smooth(79,99,x)*
    (1.-smooth(142,185,x))*smooth(-146,-97,y)*(1.-smooth(-73,-35,y));
   const soft=hand*smooth(1.3,6.,rx);
   d*=1.-.998*soft;
   x-=7.1*soft;y-=3.5*soft;
  }
  if(sm>.28&&rx>1.63&&z+rz>246&&x>81&&y>-101&&fl<.01){
   // Coarse smoke outside the east face was washing out the relief
   // of the rolls. It moves above them as the tilted wall comes down.
   const haze=pulse(t,3.42,4.94,6.42,7.35)*smooth(247,271,z+.46*rz)
    *(1.-smooth(319,366,z-.54*rz))*smooth(85,109,x)
    *smooth(-101,-75,y)*(1.-smooth(-38,-4,y))*smooth(1.67,5.7,rx)*smooth(.28,.54,sm);
   d*=1.-.997*haze;
  }
  put(x,y,z,rx,ry,rz,d,sm,fl,dk,jet)
 }
}
U.cornerReturns=returns;U.lobesAt=lobesAt;U.cornerShelves=shelves;U.separateCorner=separate;



// Crest at the upper corner of the turning block. The arch opens up at
// its western end as the lower fingers grow. Register the points to the
// same site frame as the other rolls, including when viewed from behind.
// Frame followed by four XYZ triplets. Depth is the uncertain component.
const arch=[
 [60840,-23,-19,-19, -14,-25,-17, -6,-29,-16, -4,-26,-14],
 [60864,-26,-24,-16, -15,-28,-14, -6,-32.9,-13, -3.7,-29.5,-11],
 [60877,-28,-27,-13, -16,-31,-10, -8,-34.4,-10.7, -3,-30.2,-9],
 [60886,-30,-29,-10, -18,-33,-7.6, -7,-34.6,-9.7, -2.4,-29.5,-8],
 [60896,-32,-31,-8, -21,-34,-5.4, -6,-35.1,-8.2, -1.7,-29.6,-6],
 [60905,-33,-31,-6, -23,-37,-2.3, -6,-35.4,-7.3, -1.4,-30.1,-4],
 [60916,-36,-32,-4, -24,-38,-.2, -7,-36.4,-5.7, -.8,-31.3,-2],
 [60924,-37,-33,-1.2, -25,-38,2.3, -8,-36,-3.7, -.7,-31.6,-1.1],
 [60949,-39,-33,2, -27,-37,5., -9,-35,.6, .5,-30.7,1.6]
];
function upperArch(f,kit){
 const strength=pulse(f,60825,60866,60912,60960);
 if(strength<.001)return;
 const {ell,rr}=kit,age=(f-60840)*1001/60000;
 const row=hermite(f,arch),knots=[0,1,2,3].map(i=>[i,...row.slice(3*i,3*i+3)]);
 const rise=smooth(60838,60909,f);
 const p=(x,y,d)=>uvw([97.8512,-72.7988,302.4251],x*(1-d/542),y*(1-d/542),d);
 // Cool shadow on the far side of the tilting corner.
 for(let i=0;i<5;i++){
  let [x,y,d]=hermite(i*.68,knots);
  ell(p(x-4,y-5,d-4),13,12,10,strength*5.46,.43,0,.48);
  // A recessed dark shelf catches the tilted facade, leaving a slot
  // between the more exposed leading rim and the teeth underneath.
  ell(p(x-3,y+4,d+3.5),11,12,8,strength*6.52,.31,0,.58);
  ell(p(x-6,y+5,d+5),11,11,7,strength*2.52,.37,0,.53);
  ell(p(x-11,y-3,d-1),12,14,14,strength*3.12,.38,0,.53);
 }
 for(let i=0;i<=26;i++){
  const u=i*3/26.,a=i/26.;
  let [x,y,d]=hermite(u,knots);
  const rc=(1.43+2.3*(1.-a)+.94*rise)*(.8+.23*rr(i,811));
  d+=8.9-1.76*rise+.64*cos(2.4*u);
  const root=p(x,y,d),q=2.739*i+.88*age;
  const pipe=p(x,y-.69*rc,d+.54*rc);
  ell(pipe,.69*rc,.71*rc,.69*rc,strength*3.1,.091,0,.091);
  const lip=p(x,y+.71*rc,d+rc*.16);
  ell(lip,rc,rc,1.28*rc,strength*5.88,.36,0,.52);
  ell(root,rc,rc*1.07,rc*.94,strength*5.81,.117,0,.081);
  ell(uvw(root,.34,1.8,-.62),rc,rc,rc*1.13,strength*1.43,.5,0,.34);
  for(let j=0;j<4;j++){
   const phi=q+j*1.57079,h=rc*(.33+.21*rr(i,j+9));
   ell(uvw(root,.54*rc*sin(phi)*a,.63*rc*cos(phi),.68*rc*sin(phi)),
    h*1.1,h,h*.89,strength*3.21,.13+.127*cos(phi),0,.034);
  }
 }
}


// Secondary fronts. The skirt is visibly diffuse while the leading
// shoulders curl. No new (unseen) vent is inferred from these shapes.
const skirts=[
 // Following the north-facing edge between the Y10 and Y12 runs.
 [[60762,29,9.3,-5.8,1.91,1.33],[60783,30,10.32,-4.4,2.43,1.97],[60799,31.64,10.74,-3.2,3.38,2.46],[60832,33.6,10.96,-0.9,4.82,3.16],[60854,34.43,8.11,1.43,5.22,3.86],[60877,36.1,4.8,3.66,5.43,4.29],[60901,36.5,0.79,5.3,6.78,5.78],[60917,36.5,-0.91,6.14,7.08,6.31],[60934,36.5,-1.24,7.1,7.59,7.22],[60955,36,-1.08,8.02,8.18,8.52]],
 [[60784,35.05,9.2,-5,1.4,0.96],[60799,37.3,8.88,-4.16,2.09,1.97],[60832,42,6.7,-2.16,2.92,2.5],[60854,44,2.93,-0.77,4.46,3.3],[60877,46.99,0.21,0.55,5.35,4.14],[60901,49.5,-1.64,1.91,5.84,4.73],[60917,50.3,-2.89,2.84,6.52,5.04],[60934,50.8,-3.5,3.7,7.31,5.73],[60947,51.5,-3.2,4.2,8.51,6.15]],
 [[60818,38.4,12.23,-4.38,0.91,0.69],[60836,45.6,7.31,-3.28,2.25,1.95],[60854,47.4,5.6,-2.74,3.84,3.31],[60877,51,3,-1.31,4.58,4.94],[60901,53.31,-0.48,0.15,5.02,5.44],[60917,53.7,-2.8,1.16,5.24,6.12],[60934,54.1,-3.92,2.94,5.78,6.49],[60954,54.96,-4.28,3.93,6.31,7.88]],
 // Secondary round under the crossing at the east return.
 [[60779,5.,17.6,8.5,1.43,1.52],[60799,6.06,17.26,11.17,2.83,2.6],[60815,6.46,15.9,12.62,3.11,2.95],[60848,7.5,13.52,15.64,3.87,4.06],[60877,7.9,10.39,19.,4.25,4.63],[60910,8.94,7.54,22.21,4.87,5.51],[60954,9.44,4.89,24.61,6.53,7.74]],
 [[60789,7.96,20.11,10.47,1.21,.94],[60800,9.18,22.94,11.84,2.03,1.73],[60820,9.86,24.62,13.88,2.93,2.73],[60845,9.77,26.7,16.92,4.21,4.05],[60877,7.3,30.83,20.61,5.4,5.11],[60914,7.01,33.5,24.02,6.71,6.86],[60968,6.13,40.14,26.4,8.12,9.71]],
 [[60800,1.82,17.88,10.41,1.17,1.34],[60828,3.43,21.46,14.,2.36,3.97],[60855,4.02,24.25,17.15,2.8,4.76],[60877,3.98,25.92,19.34,4.24,6.68],[60917,4.97,27.3,23.67,5.41,8.1],[60962,5.73,31.23,26.7,6.58,9.96]],
 [[60848,7.31,31.06,15.54,1.23,1.56],[60865,11.,34.14,18.71,2.82,2.05],[60877,14.25,36.22,20.3,3.56,2.01],[60897,17.43,34.42,21.25,4.3,3.03],[60917,19.83,32.1,23.,5.21,4.27],[60948,21.62,31.37,26.,6.66,5.22]],
 // The outer ledge rounds the corner and curls under the main sunlit cap.
 [[60811,13.1,21.8,10.,1.3,1.65],[60830,15.93,23.03,12.4,2.06,2.81],[60856,21.2,24.01,13.51,3.57,3.56],[60877,25.91,23.42,15.39,4.84,4.93],[60905,29.43,21.04,17.88,5.21,6.01],[60946,32.67,23.38,21.61,6.74,8.41]],
 // Infill past the sheared northeast ribs under Y05.
 [[60723,-1.55,4.05,4.12,.9,.67],[60750,-2.86,6.48,5.51,1.14,1.71],[60780,-4.21,8.51,7.06,2.23,2.17],[60799,-5.87,8.43,8.3,3.41,2.37],[60823,-7.13,5.47,10.54,3.57,2.75],[60858,-6.89,1.81,12.18,3.91,3.21],[60891,-6.6,.53,13.61,4.22,3.52],[60938,-6.28,-3.66,15.15,5.19,4.06]],
 // The outer lips rise by different amounts as the skirt drifts down.
 [[60813,34.5,6.7,-4.61,1.31,0.82],[60832,38.1,4.1,-3.18,2.4,1.86],[60854,39.7,-0.4,-2.03,3.17,2.06],[60877,41.2,-4,-0.17,3.85,2.41],[60901,41.2,-7.1,1.73,4.22,3.24],[60917,41.1,-8.8,2.25,5.47,4.06],[60934,41.1,-9.5,3.3,5.8,4.94],[60951,40.8,-9.41,4.6,6.7,5.62]],
 [[60843,41.8,0.68,-0.09,0.88,0.72],[60854,43.8,-2,1.93,1.52,1.3],[60865,45.6,-3.91,3.4,2.16,1.71],[60877,46.5,-5.71,4.87,2.88,1.94],[60889,46.6,-6.91,6.16,3.31,2.47],[60901,46.52,-8.8,7.11,3.88,2.91],[60917,46.8,-11,8.08,4.21,3.45],[60934,47.2,-12.4,8.91,4.83,4.32],[60954,48.31,-12.55,9.2,5.46,5.08]],
 [[60783,23.74,10.24,-5.4,0.75,0.64],[60799,24.28,10.61,-4.56,1.43,1.02],[60832,24.68,8.06,-2.01,2.95,2.37],[60854,25.61,4.69,-0.41,3.57,3.21],[60877,27.63,1.63,1.82,4.01,3.39],[60901,28.61,-0.99,4.1,5.11,4.22],[60917,29,-1.21,5.92,5.43,4.84],[60934,30,-0.83,7.31,6.46,5.81],[60957,31.56,-0.27,8.16,7.91,6.84]]
];
function skirtAt(j,f){
 const path=skirts[j],age=(f-path[0][0])*1001/60000;
 const gain=pulse(f,path[0][0]-5,path[0][0]+14,path.at(-1)[0]-7,path.at(-1)[0]+64);
 if(gain<.001)return null;
 const [x,y,d,a,b]=hermite(f,path),k=1.-d/542.;
 return [uvw([97.8512,-72.7988,302.4251],x*k,y*k,d),a,b,gain,age];
}
function skirt(t,kit){
 const f=60564+t*60000/1001;
 const {ell,rr}=kit;
 for(let j=0;j<skirts.length;j++){
  const sample=skirtAt(j,f);if(!sample)continue;
  const [p,a,b,gain,age]=sample,r=Math.sqrt(a*b);
  if(j===8){
   // The leading curls cover the edge of the opening before the glow fades.
   const density=gain*.36*pulse(f,60750,60797,60815,60879);
   for(let i=0;i<5;i++){
    const q=uvw(p,.31*a*i,(.54-.29*i)*b,2.1+.15*i);
    ell(q,1.12*a,a,1.18*b,density*(4.51-.47*i),.127,0,.097);
    ell(uvw(q,.12*a,.49*b,.04*r),1.29*a,1.16*a,1.49*b,density*5.34,.32,0,.32);
   }
  }
  const pale=j===4||j===5||j===6||j>=9;
  const side=j<=2;
  const ink=side?.109:pale?.047:.095;
  const tail=uvw(p,-.27*a,1.12*b,-.59*r);
  ell(tail,r*1.34,r*1.31,1.47*b,gain*2.81,.3,0,.24);
  ell(p,a,a*.96,b,gain*6.8,ink,0,.015);
  for(let i=0;i<19;i++){
   const id=432+j*711+i,theta=i*2.39996+age*((j%2)?.72:-.66);
   const u=1.-2.*(i+.5)/19,arc=Math.sqrt(1.-u*u);
   const v=arc*cos(theta),w=arc*sin(theta);
   const root=uvw(p,u*a*.81,(v*.72+.15*u)*b,w*.86*r);
   const rad=r*(.225+rr(id,4)*.26);
   const shadow=mx(.031,ink+.11*v-.071*w);
   ell(root,rad*1.21,rad,rad*.97,gain*4.31,shadow,0,.04);
   const q=uvw(root,.4*rad*cos(theta),-.53*rad,.57*rad);
   ell(q,rad*.62,rad*.64,rad*.58,gain*3.44,shadow*.54,0,.014);
  }
  if(side){
   // A diffuse fringe travels with these folds and falls behind them.
   const haze=gain*(.15+.85*smooth(60782,60898,f))*(j===2?.64:.83);
   for(let i=0;i<4;i++){
    const low=uvw(p,-.33*a+.05*i*a,(1.69+.68*i)*b,(.12-.22*i)*r);
    ell(low,a*1.62,a*1.65,b*(1.85+.31*i),haze*(4.04-.32*i),.319,0,.093);
    const shoulder=uvw(low,-.2*a,-.14*b,.24*r);
    for(let k=0;k<5;k++){
     const id=i*17+k,theta=2.399*k+.43*age;
     const q=uvw(shoulder,sin(theta)*a*.89,cos(theta)*b*.76,.53*r);
     const s=r*(.44+.37*rr(id,j+119));
     ell(q,s,s*.97,s*1.22,haze*4.3*(1.-i*.172),.24+.041*i,0,.164);
    }
    const veil=uvw(p,-1.19*a+.18*i*a,(1.28+.77*i)*b,(1.58+.042*i)*r);
    ell(veil,a*1.51,a*1.5,b*1.77,haze*(.263-.032*i),.14,0,.049);
   }
  }
 }
}


// Short, separately timed rolls at the eastern lip. The X/Y offsets are
// metres on the fixed site tangent used in corner-side-fit.csv, *not* UVs
// on any live camera. Depth is an estimate constrained by the two side views.
// Columns: U003 frame, right, down, depth, lateral and vertical semiaxes.
const crowns=[
 // Isolated rise at the far end above the foreground roof.
 [[60843,-43,-9.8,-7.9,3.7,3.3],[60861,-45.1,-11.5,-7.5,4.8,4.1],[60877,-46.4,-12.5,-7.,5.7,4.55],[60893,-48.1,-13.94,-5.8,6.23,5.05],[60914,-50.55,-15.02,-4.7,7.21,5.6],[60948,-54.8,-15.62,-3.5,9.09,6.55]],
 // Broken chain along the upper surface. The nearer cap turns outward.
 [[60804,-19.4,-7.4,-2.15,2.8,2.6],[60820,-22.3,-9.63,-1.14,3.16,2.89],[60843,-25.2,-11.42,.62,4.31,3.39],[60863,-27.47,-12.84,2.01,4.73,4.12],[60877,-29.37,-14.01,2.8,4.95,4.37],[60896,-31.78,-14.96,3.16,5.24,4.7],[60917,-34,-16.02,4.15,6.08,5.27],[60952,-38.22,-16.83,5.7,8.21,7.24]],
 [[60793,-13.8,-7.26,-1.83,2.93,2.39],[60820,-15.2,-10.61,.46,3.26,3.61],[60843,-17.63,-12.15,2.22,4.14,4.06],[60862,-20.43,-13.75,3.55,4.43,4.51],[60877,-22.52,-14.56,5.7,4.86,4.83],[60893,-23.72,-15.7,7.84,5.2,5.14],[60912,-25.47,-16.66,9.53,6.22,5.82],[60952,-27.88,-16.7,11.4,8.85,8.52]],
 [[60805,-10.6,-8.91,-1.28,2.48,2.06],[60826,-11.82,-10.94,.17,3.06,3.24],[60849,-12.38,-13.41,2.71,4.11,4.17],[60865,-13.30,-15.39,5.43,4.58,4.3],[60877,-13.64,-16.58,7.35,5.4,4.72],[60894,-11.85,-18.69,9.14,5.63,5.35],[60914,-8.71,-22.34,10.87,6.28,6.58],[60948,-7.54,-27.8,12.33,8.24,8.15]],
 // Brighter lower return isolated by a saddle from the upper chain.
 [[60784,-5.08,-2.44,1.6,1.83,1.12],[60805,-5.86,-3.26,3.21,2.81,1.42],[60832,-7.03,-4.8,4.92,3.83,1.8],[60854,-8.2,-6.05,6.47,4.82,2.31],[60877,-9.36,-8.63,8.74,5.64,2.95],[60896,-8.23,-10.73,10.6,6.28,3.57],[60915,-6.28,-14.37,11.72,6.67,4.03],[60947,-5.67,-17.94,12.82,8.21,5.61]],
 // North side of the bright Y14 shelf and the rounded end below it.
 [[60806,8.88,19.64,9.44,1.76,1.45],[60824,10.89,20.12,11.4,2.83,2.41],[60843,13.21,20.2,13.4,3.25,3.58],[60859,14.11,19.31,15.36,4.32,4.19],[60877,15.47,18.31,17.23,5.12,4.98],[60896,16.52,17.82,19.42,6.20,5.28],[60920,17.6,18.01,21.62,7.49,6.23],[60958,19.08,20.88,23.35,9.01,8.48]],
 [[60817,3.76,24.2,10.23,.83,.55],[60833,5.86,27.39,11.3,1.77,1.26],[60854,9.72,29.75,13.67,2.98,2.18],[60867,12.44,30.88,14.79,3.37,2.29],[60877,14.54,31.39,15.83,4.,2.61],[60894,17.17,31.13,17.11,4.67,3.42],[60920,19.19,33.27,20.06,6.25,5.17],[60954,20.52,39.49,22.77,8.74,7.59]],
 // Narrow hook under the upper pair, then the round shoulder slipping
 // past it. Width, height and depth can only be estimated where they meet.
 [[60816,.9,5.4,1.22,.42,.51],[60833,2.,2.6,3.22,1.12,1.37],[60854,3.3,.7,6.3,1.73,1.88],[60877,4.5,-1.2,9.81,2.47,3.05],[60901,5.4,-2.9,13.9,3.72,3.48],[60934,7.1,-3.5,18.22,4.09,4.88]],
 [[60779,28.6,13.1,-6.96,.91,.83],[60790,32.9,12.4,-5.67,1.89,1.46],[60799,33.5,11.3,-4.2,3.51,2.31],[60812,34.8,9.9,-2.81,4.35,2.75],[60826,36.4,8.4,-2.14,4.82,3.26],[60840,37.8,6.1,-1.53,5.06,3.53],[60856,38.9,3.5,.19,5.79,4.22],[60877,40.9,.3,2.46,6.17,4.83],[60917,43.2,-4.6,5.78,7.32,6.74],[60949,45.1,-6.34,7.3,9.91,7.16]],
 // Inner edge of the raised cheek. The skirt drops behind this row.
 [[60824,18.4,16.61,3.86,1.06,1.21],[60833,19.5,15.5,4.92,1.97,1.72],[60854,22.1,12.1,6.78,2.69,2.31],[60877,23.5,8.7,8.51,3.1,2.88],[60901,24.1,4.6,10.78,3.66,3.94],[60917,24.4,2.3,12.37,4.27,4.5],[60934,24.5,1.,13.5,5.1,6.11]],
 // Two small returns either side of the falling corner. The left fold
 // turns back under the shelf as the denser part passes in front.
 [[60773,-4.2,7.5,6.91,.68,.49],[60790,-5.,9.,9.45,2.03,1.32],[60799,-5.7,9.3,10.4,2.54,1.61],[60812,-6.6,9.8,11.85,3.01,2.48],[60840,-8.9,10.3,13.66,3.36,2.84],[60877,-10.,11.2,16.16,4.72,3.54],[60901,-9.6,10.2,17.5,5.59,4.34],[60934,-8.8,7.8,19.83,6.71,6.22]],
 [[60788,7.4,21.9,9.8,1.21,.91],[60799,6.5,22.6,12.77,2.43,1.96],[60812,5.4,23.,14.13,2.79,2.26],[60826,3.8,23.5,15.71,3.21,2.57],[60854,2.8,24.,18.45,4.62,3.77],[60877,3.2,24.2,20.13,5.9,4.41],[60917,4.1,23.5,23.11,6.57,5.61],[60943,5.8,23.9,24.88,8.06,8.54]]
];
function crownAt(j,f){
 const path=crowns[j],age=(f-path[0][0])*1001/60000;
 const gain=pulse(f,path[0][0]-11,path[0][0]+15,path.at(-1)[0]-7,path.at(-1)[0]+70);
 if(gain<.001)return null;
 const [x,y,d,a,b]=hermite(f,path),k=1-d/542.;
 const shoulder=smooth(60830,60894,f);
 const inset=j<3?(j===0?2.4:1.03):0.;
 const drift=j<=2?-3.3*shoulder:0.;
 const h=j===0?4.8:j<=2?.45:0.;
 const p=uvw([97.8512,-72.7988,302.4251],(x+inset)*k,(y+h)*k,d+drift);
 return [p,a,b,gain,age];
}
function ridge(t,o,kit){
 if(!o.clouds||t<2.39||t>8.03)return;
 const f=60564+t*60000/1001;
 const {ell,rr}=kit;
 kit.jets(false);
 upperArch(f,kit);skirt(t,kit);
 for(let j=0;j<crowns.length;j++){
  const sample=crownAt(j,f);if(!sample)continue;
  const [p,a,b,gain,age]=sample,r=Math.sqrt(a*b);
  // A shaded underside, a rolled rim and individual outward heads. Offsets
  // rotate with age so the caps are continuous on pauses and rewinds.
  const rear=uvw(p,-.1*a,.59*b,-.65*r);
  ell(rear,1.13*a,1.18*a,1.36*b,gain*5.67,.38,0,.35);
  if(j<=3){
   const under=uvw(p,.17*a,1.04*b,-.24*r);
   ell(under,1.5*a,1.29*a,1.69*b,gain*5.88,.39,0,.48);
   const dark=uvw(p,-.24*a,-.19*b,-1.47*r);
   const belly=uvw(p,-.11*a,.49*b,.47*r);
   ell(belly,1.55*a,1.47*a,1.59*b,gain*5.21,.27,0,.29);
   if(j===3||j===2){ // Deepening crease underneath the higher shelf
    const end=uvw(p,.88*a,-.014*b,-.52*r);
    ell(end,1.25*a,1.27*a,1.24*b,gain*4.42,.163,0,.189);
    ell(uvw(end,.06*a,.71*b,-.21*r),1.47*a,1.38*a,1.52*b,gain*7.14,.23,0,.51);
   }
   ell(dark,1.89*a,1.78*a,1.95*b,gain*4.23,.28,0,.65);
  }
  ell(p,1.01*a,.99*a,b,gain*6.23,.095,0,.026);
  if(j===8){
   const mist=smooth(60767,60795,f)*(1.-smooth(60814,60863,f));
   const base=uvw(p,-1.41*a,.28*b,.37*r);
   for(let i=0;i<5;i++){
    const q=uvw(base,-.21*a*i,.13*b*i+.5*sin(i*2.9-age),(.61-.21*i)*r);
    const size=1.33*r;
    ell(q,size,size,size,mist*1.63,.21,0,.25);
    ell(uvw(q,0,.97*size,-.56*r),size*1.21,size*1.2,size*1.4,mist*2.3,.46,0,.32);
   }
   // Join the pale curl to the narrower hook at its inside edge.
   for(let i=0;i<6;i++){
    const l=i/5;
    const foot=uvw(p,a*(-1.73+2.19*l),b*(.15+sin(l*3.28)*.34),-.15*r);
    const s=(.68+.22*sin(2.72*l))*r;
    ell(foot,s,s,.87*s,gain*5.92,.087,0,.073);
    const belt=uvw(foot,-.53*s,.47*s,.91*s);
    ell(belt,1.12*s,1.09*s,1.02*s,gain*.92,.122,0,.135);
    ell(uvw(foot,0,1.26*s,-.4*s),1.34*s,1.33*s,1.49*s,gain*3.74,.27,0,.26);
   }
  }
  if(j===5||j===6){
   // Several short surges under the lower ledge turn back on themselves.
   const tongue=uvw(p,-.58*a,.47*b,.71*r);
   for(let i=0;i<8;i++){
    const t=i/7;
    const crest=uvw(tongue,(1.7*t-.23)*a,b*(1.08-.98*sin(2.8*t)),.34*r*cos(t*2.+.58*age));
    const s=(.459+.128*sin(t*7+age))*r;
    ell(crest,s*(1.3-.44*t),s,1.29*s,gain*4.63,.108,0,.069);
    ell(uvw(crest,.31*s,.68*s,-.09*s),1.36*s,1.27*s,1.27*s,gain*3.41,.213,0,.27);
   }
  }
  const n=j>6?12:j===4?19:24;
  for(let k=0;k<10;k++){
   const u=k*.22-1.,v=sin(k*1.53+.86*age),w=cos(k*1.53+.86*age);
   const at=uvw(p,.76*u*a,(-.29+.44*v+.18*u)*b,(1.04+.17*w-.32*u*u)*r);
   const rad=r*(.321+.154*rr(22,j+k))*(j===4?1.16:1.);
   ell(at,rad*1.11,rad,rad*.79,gain*6.43,.054,0,.02);
   ell(uvw(at,rad*.16,rad*.74,-.31*rad),rad*1.22,rad,rad*1.22,gain*7.13,.43,0,.31);
  }
  for(let i=0;i<n;i++){
   const seed=1581+j*61+i,turn=i*2.39996+age*(j%2===0?.42:-.49);
   const h=2.*(i+.5)/n-1.,arc=Math.sqrt(1.-h*h);
   const u=h,v=.73*arc*cos(turn),w=.78*arc*sin(turn);
   const at=uvw(p,u*a*.86,(v+.12*h)*b,w*r);
   const size=(.23+.27*rr(seed,1))*r;
   const ink=.029+.22*mx(0,v)+.05*rr(seed,2);
   ell(at,size,size*.91,size*1.06,gain*4.13,ink,0,.017);
   if(w>-.05){
    const q=uvw(at,.51*size*sin(turn),-.49*size*cos(turn),.54*size);
    ell(q,size*.61,size*.56,size*.54,gain*2.93,ink*.49,0,.019)
   }
  }
 }
}
U.cornerRidge=ridge;

U.cornerVeil=veil;U.cornerRolls=rolls;
})(SiteStudy);
