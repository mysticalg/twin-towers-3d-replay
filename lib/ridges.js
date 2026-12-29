/* South Tower. Curves fitted from the two distant views. The surrounding
   volumes, obscured surfaces, rates after a mark ends and brightness are
   illustration. No camera-dependent translations or texture cutouts. */
((U)=>{
'use strict';
const {mx,mn,clamp,smooth,hermite,mix,pulse,cos,sin,exp}=U;
const table=window.RIDGES;
if(!table)return;
// A crest has tangent B, height H and normal A. Positive transverse
// displacement is to the west as seen from the north-northeast.
const at=(p,u,v,w)=>[p[0]-.846*u+.533*w,p[1]+.533*u+.846*w,p[2]+v];
const shapes=[
 // key, aspect, depth, inclination, central bend, dark fraction, relief, fade,
 // settling, arc width, number of scallops
 ['S13',1.06,.94,.43,.22,.326, .37, 17.12, 3.2, 1., 15],
 ['S14',1.08,.89,-.59,-.06,.061,.38,21.93,1.7,.698,11],
 ['S15',1.06,.84,.51,.16,.295,.42,20.98,2.9,.91,14],
 ['S16',.99,.97,-.014,.23,.44,.61,10.14,3.4,.88,13],
 ['S17',1.02,.77,-.18,.15,.237,.59,10.74,6.8,.92,12],
 ['S18',1.,.89,-.21,.17,.336,.37,20.88,5.6,.91,11],
 ['S19',.98,.64,-.15,.38,.044,.18,15.01,17.,1.16,18],
 ['S20',1.01,.74,-.06,.07,.094,.21,14.61,18.,.94,13],
 ['S21',.99,.96,.16,-.11,.113,.22,14.1,21.,.86,12]
];
function readCurve(k,t){
 const path=table[k],start=path[0],last=path.at(-1),elapsed=t-last[0];
 const a=elapsed>=0?path.at(-2):start,b=elapsed>=0?last:path[1];
 const dt=elapsed>=0?1.24*(1.-exp(-elapsed/1.24)):mn(0.,t-start[0]);
 const q=hermite(t,path);
 for(let i=0;i<5;i++)q[i]+=dt*(b[i+1]-a[i+1])/(b[0]-a[0]);
 return q
}
function ridges(t,o,kit){
 if(t<3.51||t>26.||!(o.puffs||o.clouds))return;
 let {ell,rr,jets}=kit;
 let bodies={};
 for(let s=0;s<shapes.length;s++){
  const [key,aspect,depth,incline,bow,grey,relief,end,rate,spread,num]=shapes[s];
  const src=table[key],start=src[0][0],last=src.at(-1)[0],age=mx(0.,t-last);
  const puff=(s===1||s===4||s===8);
  const strength=pulse(t,start-(s===1?.64:.79),start+.34,last-.17,end);
  if(strength<.001)continue;
  let [x,y,z,W,H]=readCurve(key,t);
  if(s===0)H*=1.-.136*smooth(5.9,7.11,t);
  if(s===7||s===8){
   let fall=smooth(7.51,10.93,t);
   H*=1.-.39*fall;z-=fall*6.6;
   W*=1.-.23*fall;
  }
  let fall=age*age/(age+.91),b=.88+smooth(0.,1.,age)*.081;
  let w=mx(2.64,aspect*W+1.26*age),h=mx(2.54,H+1.59*age);
  let n=mn(w,h),v=smooth(4.19,6.21,t);
  let pos=[x+fall*1.46,y-fall*2.46,z-fall*(rate+.76*fall)];
  // The larger luminous head rolls under the dark one. Only the high,
  // thin edge remains visible at the end of the paired measurements.
  let bias=s===0?8.+6.*v:s===1?.46:s===3?8.85:s===4?10.52:s===5?11.21:s===6?5.91:s===7?6.83:s===8?5.86:1.42;
  pos=at(pos,0.,0.,bias);
  // A narrow bright lip turns over a thicker, darker stem. Keep
  // its guide and the separated steel edge independent.
  const fold=s===1?pulse(t,5.82,7.75,13.21,19.71):0.;
  if(s===1){
   w*=.861+.065*fold;
   pos=at(pos,1.33*fold,.23*fold,0.);
  }
  let vertical=h>w,seed=81987+s*711;
  bodies[key]={p:pos,w,h,alpha:strength,grey};
  if(puff?!o.puffs:!o.clouds)continue;
  jets(puff);
  let a=strength*(.53+.47*smooth(start-.52,start+.47,t));
  let rad=mx(2.06,n*depth);
  let power=(s===1?7.72:6.76)*a;
  let fill=mx(.031,grey+.114+.215*fold);
  ell(pos,.82*w+.21*rad,.64*rad+.4*w,h*.98,power,fill,0,.051+.136*grey);
  // A thinner curved exposed surface, with individual changing edges.
  let phase=t*(.24+.15*rr(seed,39));
  for(let j=0;j<num;j++){
   let k=seed+j*249,u=(j+.5)*2./num-1.;
   let arg=j*2.4+.758*s+phase;
   let half=Math.sqrt(1.-u*u),tip=1.-u*u;
   let depthF=(.69*half+.117*sin(arg)+.18*rr(k,8));
   let up=u*.914;
   let bend=incline*up+bow*tip;
   let c=vertical?bend:up,d=vertical?up:bend;
   let corr=n*(.118+.13*rr(k,11));
   let q=at(pos,c*w+corr*sin(arg),d*h+corr*cos(arg*1.431),rad*depthF);
   let a0=(.59+.35*half)*(.461+.265*rr(k,2));
   let r=n*a0*spread,rh=r*(.8+.39*rr(k,4));
   let dim=clamp(grey*(.83+.28*rr(k,7))*(1.07-.22*d)+.03*cos(arg),.006,.84);
   dim+=fold*(.07+.19*smooth(-.61,.51,d))*(1.-.73*smooth(.01,.52,c));
   let shadow=.012+.162*dim+.034*fold;
   let pw=power*(.62+.33*rr(k,9));
   ell(q,1.07*r,r,rh,pw,dim,0,shadow);
   for(let l=0;l<4;l++){
    let phi=arg+1.571*l,sg=k+17*l;
    let small=rr(sg,15)*.31+.36,ss=r*small,fwd=.29+.54*rr(sg,7);
    let p=at(q,r*.61*cos(phi),rh*.71*sin(phi),r*fwd);
    let tone=dim*(.55+.53*rr(sg,4));
    ell(p,ss,ss,small*rh,pw*.83,tone,0,shadow*.67);
    if(l===1||l===2){
     let point=at(p,ss*.62*cos(phi+.89),ss*.73*sin(phi-.68),ss*.56);
     ell(point,.53*ss,.6*ss,.62*ss,pw*.66,tone*.9,0,shadow*.53)
    }
   }
  }
  if(s===1||s===2){
   // The bright tip and inner vertical fold have individual wakes.
   let lead=s===1,low=mn(121.,28.+mx(0,t-5.01)*(lead?7.93:12.1));
   let width=n*(lead?.87:1.05),lag=mn(1.,(t-4.4)/6.);
   let rise=mx(0.,t-7.04);
   for(let j=0;j<15;j++){
    let f=j/14,k=seed+j*57,sway=.447*t+f*3.24;
    let c=-(lead?(19.+10.25*lag):(6.34+2.34*lag))*f;
    c-=smooth(7.4,10.74,t)*(lead?6.63:1.92)*smooth(.03,.58,f);
    let q=at(pos,c+2.05*sin(sway),-low*f,-(lead?11.6:20.1)*f+1.62*sin(sway+.81));
    let r=width*(.64+.21*rr(k,4)+.33*f),rw=mx(low/8.,r*1.42);
    let g=power*(lead?.76:.68)*(1.-.77*smooth(.56,1.,f));
    let tone=grey+.049+.139*f+fold*(.178+.029*cos(t*.83-j*.37));
    if(lead&&fold>.001){
     const vertical=smooth(.03,.32,f);
     const broad=(.79+.71*vertical)*r,lean=5.8+6.3*vertical;
     // Turn material back into the shadow. Preserve scalloped gaps
     // along the inner face where this band peels away from the dust.
     const wide=at(q,-lean-.92*cos(sway),1.61*cos(sway),-4.67+1.46*sin(sway+.62));
     const spin=t*.336+j*1.31;
     ell(wide,broad*1.27,broad*1.19,rw*1.46,g*fold*.83,.53+.076*cos(sway),0,.13);
     const rim=at(wide,-.69*broad,.36*rw*cos(spin),.29*broad*sin(spin));
     ell(rim,broad*.81,broad*.79,rw*.88,g*fold*.664,.378+.081*sin(spin),0,.076);
     const lo=at(q,.49*r*cos(spin*2.61),-.47*r,.38*r);
     ell(lo,r*.68,r*.75,r*.83,g*fold*.93,.27+.164*vertical,0,.054)
    }
    ell(q,r*(1.+fold*.14),r,rw,g,tone,0,.091+.054*fold);
    for(let i=0;i<3;i++){
     let m=sway+1.97*i+1.14*j;
     let a=at(q,.79*r*cos(m),.76*rw*cos(m+.84),.66*r*sin(m));
     let s=r*(.37+.23*rr(k,14+i));
     ell(a,s,s,1.36*s,g*.83,tone*.81,0,.063)
    }
   }
  }
 }
 jets(false);
 if(!o.clouds)return;
 // Blend only where the adjacent measured crests touch. A shared dark
 // recess sits behind the two light columns.
 for(let [i,j,scale,shade,end] of [[13,16,.74,.576,9.1],[13,17,.91,.64,10.5],[17,19,.84,.42,8.79],
  [18,13,.83,.58,17.5],[14,15,.56,.59,13.27],[20,21,.64,.28,10.5],[20,19,.56,.12,9.86],[15,16,.75,.58,8.21]]){
  let a=bodies['S'+i],b=bodies['S'+j];
  if(!a||!b||t>=end)continue;
  for(let j=1;j<8;j++){
   let f=j/8,u=4*f*(1.-f);
   let q=kit.mix3(a.p,b.p,f);
   let r=scale*mix(mn(a.w,a.h),mn(b.w,b.h),f);
   let g=mn(a.alpha,b.alpha)*(1.-smooth(end-1.19,end,t));
   q=at(q,.118*r*cos(2.47*j+.31*t),r*.19*sin(t*.51+j),-r*(.14+.74*u));
   ell(q,r,r,1.27*r,4.67*g,shade,0,.127)
  }
 }
}
function roofMist(t,o,kit){
 if(!o.clouds||t<2.95||t>16.24)return;
 const {ell,off,rr}=kit;
 let wake=pulse(t,2.95,4.81,7.48,10.66),build=smooth(4.68,6.38,t);
 let arc=hermite(t,[
  [2.95,107.,392.,340.,298.,6.8],[4.32,115.2,390.,338.,296.,9.23],
  [5.23,120.,382.,335.,291.,10.6],[5.83,123.,372.,332.,282.,11.69],
  [6.32,126.,356.,333.,282.,10.57],[7.3,131.,314.,296.,248.,12.04],
  [8.23,135.,282.,259.,206.,13.2],[9.14,135.,229.,206.,159.,15.2],
  [10.35,137.,281.,216.,91.,22.44],[12.57,138.,244.,152.,35.,24.6],[15.34,138.,195.,124.,7.,29.]
 ]);
 let [x,top,crest,foot,r]=arc;
 for(let i=0;i<8;i++){
  let u=i/7,q=sin(2.38*i+t*.42);
  let u0=x-29.+(32.+r*.17)*u+1.74*q;
  let y0=-70.45+3.77*q-3.17*u-4.2*build;
  let back=3.27+2.41*sin(t*.43+i*.82);
  // Thin upright smoke visible through the veil until the ridge swallows
  // it. At the upper edge, leave a faint portion of the leaning corner.
  for(let j=0;j<10;j++){
   let v=j/9,high=smooth(.5,.94,v),k=i*243+j*754+842;
   let z=mix(foot,top,v)+5.*cos(2.73*j+1.45*i+t*.56);
   let xx=u0+(v-.45)*9.36+r*.218*cos(1.19*j+u*.76+t*.61);
   let yy=y0-back*v+r*.18*sin(t*.61+2.73*j);
   let rad=r*(.861+.273*rr(k,12));
   let height=mx(rad*1.09,(top-foot)/6.43);
   let outer=smooth(.73,1.,u);
   let a=pulse(z,foot-17.,foot+14.,top-14.,top+18.);
   let along=smooth(crest-7.,crest+14.,z);
   let power=wake*a*(1.-.54*outer)*(.79+.42*rr(k,11));
   let v0=1.-smooth(5.61+.17*u,6.11+.11*u,t);
   power*=mix(.826,mix(.84,.0039,v0),along)*(1.-.27*outer);
   let g=.147+.41*along+.041*rr(k,8);
   let body=[xx,yy,z];
   ell(body,rad*1.23,rad*1.17,height,power*5.54,g,0,.09+.119*along);
   for(let b=0;b<3;b++){
    let a=.31*t+1.25*j+2.094*b+i*.86;
    let pos=off(body,.77*rad*cos(a),rad*(.48*sin(a)+.22),height*.52*cos(a*1.63));
    let n=.47+.26*rr(k,b);
    ell(pos,rad*n,rad*n,height*n,power*3.8,g*.877,0,.09+.082*along)
   }
  }
 }
}
// Shaded return behind the narrow fork. The two distant videos show
// the sloping light band developing well below the separate tips. Its far
// side, depth and continuation below the frame are inferred.
function returnBand(t,o,kit){
 if(!o.clouds||t<5.87||t>=36.8)return;
 const {ell,off,rr}=kit;
 const dt=mx(0.,t-8.3),f=mn(1.,dt/5.7);
 let behind=pulse(t,5.87,7.66,18.42,36.78);
 let crest=pulse(t,7.31,10.46,16.77,28.86);
 let [x1,y1,z1,x2,y2,z2,r,turn]=hermite(t,[
  [5.87,102.,-84.,291.,54.,-56.,310.,7.,6.],
  [7.66,100.,-89.,284.,48.,-54.,317.,9.,8.],
  [8.63,99.,-94.,280.,46.,-53.,320.,10.3,11.],
  [9.81,98.,-98.,275.,45.,-51.,323.,11.74,10.],
  [10.56,97.,-101.,271.,43.,-51.,325.,12.44,9.],
  [11.79,96.,-104.,269.,42.,-52.,326.,13.11,6.2],
  [12.5,96.,-105.,269.,41.,-52.,327.,13.66,5.33],
  [13.7,96.,-108.,272.,40.,-54.,329.,14.3,5.82],
  [14.6,96.,-111.,273.,40.,-55.,330.,15.32,5.47],
  [16.41,97.,-116.,275.,42.,-57.,333.,16.93,3.26],
  [18.61,100.,-125.,271.,45.,-63.,336.,18.72,1.47],
  [22.51,106.,-145.,251.,53.,-78.,333.,22.33,-4.3],
  [29.42,123.,-180.,202.,71.,-116.,311.,29.41,-11.],
  [36.82,149.,-217.,150.,96.,-158.,277.,35.83,-22.]
 ]);
 for(let i=0;i<24;i++){
  let u=(i+.5)/24,peak=4.*u*(1.-u),k=3794+173*i;
  let phase=.414*t+2.173*i,roll=1.73*t+.58*i;
  let inner=smooth(.41,.96,u),width=r*(.87+.23*rr(k,2)+.22*peak-.29*inner);
  let x=mix(x1,x2,u)+turn*.73*peak+2.3*sin(phase);
  let y=mix(y1,y2,u)-turn*.76*peak+2.9*cos(phase*.68);
  let z=mix(z1,z2,u)+turn*peak+1.41*cos(phase)+.83*sin(roll);
  let base=[x,y,z];
  let batt=width*(.74+.32*rr(k,12));
  let amp=behind*(.82+.31*rr(k,5))*(1.-.42*inner);
  let grey=.446+.17*inner+.154*rr(k,11);
  let p=at(base,.4,-.23*width,-1.11*width);
  ell(p,width*1.14,width*1.14,width*1.62,amp*5.2,grey,0,.227);
  let lower=at(p,-2.7*peak,-1.33*width,-.47*width);
  ell(lower,1.37*width,1.42*width,width*1.85,amp*2.58,grey-.064,0,.19);
  let drop=at(lower,3.7*peak,-1.53*width,-.2*width);
  ell(drop,1.26*width,1.39*width,width*1.86,amp*1.41,grey-.083,0,.177);
  let tone=.27+.26*inner+.094*rr(k,9);
  ell(base,batt*1.12,batt,batt*1.23,amp*4.88,tone,0,.126);
  if(crest<.001)continue;
  let now=crest*(.81+.31*rr(k,13));
  // Discontinuous light ridges along the lower half of the sloping arm.
  let u0=(.53+.31*peak)*batt;
  let lip=at(base,2.*cos(phase),width*(.17*cos(phase*.78)-.16*inner),u0);
  let d=.178+.172*smooth(.54,.92,u)+.04*cos(phase);
  ell(lip,.84*batt,.89*batt,.93*batt,now*4.56,d,0,.096);
  for(let j=0;j<6;j++){
   let angle=2.39996*j+phase*.64,n=57*j+k;
   let q=at(lip,batt*.61*cos(angle),batt*.72*sin(angle),batt*(.47+.37*sin(1.4*angle+.77*t)));
   let a=batt*(.31+.26*rr(n,10)),sh=d*(.79+.36*rr(n,6));
   ell(q,a*1.1,a,a*1.36,now*3.84,sh,0,.079);
   let m=at(q,.61*a*cos(roll+j),.81*a*sin(phase+j),.43*a);
   ell(m,.58*a,.61*a,.73*a,now*2.41,sh*.84,0,.064)
  }
 }
 // A ragged bank of older smoke is visible through the V at the top.
 // Thin it along the high western opening where a patch of sky remains.
 for(let j=0;j<18;j++){
  let u=j/17,ang=.33*t+j*1.173,k=7291+37*j;
  let g=mn(19.,dt),l=g*.46,edge=.11+smooth(.12,.74,u)*.86;
  let pos=[37.+25.*u+2.68*sin(ang)+l,-71.7-21.63*u-1.13*g+1.71*cos(ang*.6),327.5+25.*u+.33*g+4.7*sin(ang)];
  let b=(.78+.41*rr(k,12))*(13.1+.43*g+4.5*u);
  let a=behind*(1.41+.91*edge);
  ell(pos,b*1.13,b,b*1.37,a,.631,0,.302);
  for(let i=0;i<4;i++){
   let theta=2.4*i+ang,m=b*(.48+.21*rr(k,5+i));
   let q=off(pos,.66*b*cos(theta),.64*b*sin(theta),.96*b*sin(theta+.38));
   ell(q,m,m,1.23*m,a*.42,.619,0,.316)
  }
 }
}
U.ridgeCrests=ridges;U.upperSmoke=roofMist;U.returnBand=returnBand
})(SiteStudy);
