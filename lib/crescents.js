/* Crest lines measured in the held Pollard shot. Each line sweeps a
   three-dimensional volume with its own velocity and growth. All cameras
   see the same geometry, including the hidden sides of each return. */
((U)=>{
'use strict';
const {mx,mn,clamp,smooth,hermite,mix,pulse,cos,sin,exp}=U;
const T=window.FOLDS;
if(!T)return;
const [R,D,V]=T.basis,[X,Y,Z]=T.camera,[cx,cy]=T.offset,[fx,fy]=T.focus;
const k0=T.distance;
function space(u,v,d){
 let w=k0-d,h=(u-cx)*w/fx,n=(v-cy)*w/fy;
 return [X+h*R[0]+n*D[0]-w*V[0],Y+h*R[1]+n*D[1]-w*V[1],Z+h*R[2]+n*D[2]-w*V[2]]
}
// World-space support of the underside as the outer wall remains in view.
// Retreat individual volumes by different amounts to keep a broken margin.
// A small contribution beyond this limit remains as diffuse haze.
function lower(t,send){
 if(t<2.82||t>10.6)return send;
 const v=hermite(t,T.bottom),key=T.widths,blend=pulse(t,2.82,3.34,8.48,10.59);
 let drop=mx(0.,t-T.bottom.at(-1)[0]);
 return (x,y,z,a,b,c,M,g,l,k,j)=>{
  if(z<98.||z>343.||y< -229.||y> -72.||x<29.||x>208.||l>.1)return send(x,y,z,a,b,c,M,g,l,k,j);
  let dx=X-x,dy=Y-y,dz=Z-z;
  let depth=V[0]*dx+V[1]*dy+V[2]*dz;
  let d=k0-depth;
  if(d< -76.||d>182.)return send(x,y,z,a,b,c,M,g,l,k,j);
  let u=cx-fx*(R[0]*dx+R[1]*dy+R[2]*dz)/depth;
  let r=.21*a+.21*b+.58*c;
  let span=(.58*a+.42*b)*fx/depth;
  if(u+span<512.||u-span>802.)return send(x,y,z,a,b,c,M,g,l,k,j);
  let w=cy-fy*(D[0]*dx+D[1]*dy+D[2]*dz)/depth;
  let i=1;while(i<key.length-1&&u>key[i])i++;
  let z0=mix(v[i-1],v[i],clamp((u-key[i-1])/(key[i]-key[i-1])))+drop*(43.+9.*drop);
  let width=fy/depth*r;
  let edge=w+.835*width-z0;
  if(edge<=-6.)return send(x,y,z,a,b,c,M,g,l,k,j);
  // The far side of the corner is hidden behind the lower tower. It is
  // observed independently from the north, so the wall limit stops there.
  let old=smooth(99.4,118.,x)*(1.-smooth(-97.,-72.,y))*smooth(-9.,19.,d);
  let gap=smooth(3.61,5.31,t)*smooth(90.,106.,x+.56*a)*
    (1.-smooth(-103.,-78.,y-.46*b))*smooth(8.,26.,d);
  let side=mx(old,gap);
  let wt=side*blend*smooth(516.,557.,u+.28*span)*(1.-smooth(745.,800.,u-.25*span))*
    smooth(-75.,-26.,d)*(1.-smooth(123.,182.,d));
  let excess=edge/(width+4.);
  let high=wt*smooth(-.09,1.19,excess);
  M*=1.-.997*high;
  if(M<.000025)return;
  let pull=wt*mn(1.09*width,.89*mx(0.,edge+.11*width))*depth/fy;
  x-=D[0]*pull;y-=D[1]*pull;z-=D[2]*pull;
  let n=1.-.437*wt*smooth(.16,1.32,excess);
  send(x,y,z,a*n,b*n,c*n,M,g,l,k,j)
 }
}
// shade, power, fraction of ridge span, projected thickness, tangent drift
// beyond the last marks, and phase. The angular detail is illustrative.
const style={
 G21s:[.674,7.4,.92,1.07, 2.4,1.7],
 G21r:[.146,7.7,.99,.94, 4.5,2.1],
 G22a:[.063,8.2,1.06,.92,12.,1.5],
 G22b:[.046,6.9,.94,.99,18.,1.6],
 G23t:[.915,6.8,.94,.93, 3.3,5.4],
 G24a:[.079,6.4,.91,1.01, 1.2,2.4],
 G24b:[.059,6.93,1.,1.23, 3.2,1.9],
 G24c:[.044,6.9,.95,1.26, 4.6,-.6],
 G24d:[.032,6.95,.94,1.16,5.4,4.1],
 G25a:[.074,6.94,.94,1.19, 11.6,.71],
 G25b:[.36,7.28,.95,1., 16.,.9],
 G26r:[.087,7.6,.97,.97, 21.7,1.32],
 G27r:[.19,6.81,.96,1., -1.5,4.09],
 G27d:[.64,6.91,1.,.99,3.5,.65],
 G28p:[.51,6.41,1.,1.04,-1.4,.95]
};
function crests(t,o,kit){
 if(t<2.74||t>13.5)return;
 const {ell,off,rr,jets}=kit;
 let id=0;
 for(const [key,records] of T.curves){
  id++;
  let puff=key.slice(0,3)!=='G23'&&key.slice(0,3)!=='G27';
  if(puff?!o.puffs:!o.clouds)continue;
  let t0=records[0][0],dt=mx(0,t-records.at(-1)[0]),age=t-t0;
  let amp=pulse(t,t0-.31,t0+.12,8.36,11.18);
  if(amp<.0001)continue;
  let [shade,A,L,H,fall,phase]=style[key];
  let [x,y,u,v,curve,w,d]=hermite(t,records);
  const after=dt*dt/(dt+.55),k=2247+247*id;
  const roots=records[0],ends=records.at(-1),near=records.at(-2);
  // Continue the terminal tangent before the loose material settles.
  let m=(dt>0?.38*(1.-exp(-dt/.38)):mn(0.,age))/(dt>0?ends[0]-near[0]:records[1][0]-roots[0]);
  let h=j=>dt>0?(ends[j]-near[j])*m:(records[1][j]-roots[j])*m;
  x+=h(1);y+=h(2);u+=h(3);v+=h(4);
  d+=h(7)+after*1.52;
  w=mx(3.,w+h(6)+dt*3.14);
  let radius=w*(k0-d)/fx*H;
  let number=key==='G22b'?3:key==='G23t'?8:key.startsWith('G24')?12:8;
  let outline=key==='G27r'||key==='G24a'||key==='G24b'||key==='G24c';
  let sine=key==='G21r'||key==='G23t';
  let freq=sine?.71:.53;
  jets(puff);
  for(let j=0;j<number;j++){
   let a=j/(number-1),b=.5+L*(a-.5),l=k+217*j;
   let tail=4.*a*(1.-a);
   let theta=phase+j*2.36+t*freq;
   let sw=1.+.128*sin(theta*.71)+.104*cos(1.03*t+j*.84);
   let r=radius*sw*(.86+.27*rr(l,6))*(.83+.17*tail);
   let r1=mix(x,u,b)+w*(.14*sin(theta)+.051*sin(t*.631+2.*j));
   let r2=mix(y,v,b)+curve*tail+w*(.23*cos(.72*theta+2.3)+.205*sin(1.17*j+phase+.48*t));
   let depth=d+radius*(.223*sin(1.2*theta)+.201*tail);
   let q=space(r1,r2,depth);
   q=off(q,.93*after,-2.13*after,-(fall+1.49*after)*after);
   let opacity=A*amp*(.71+.34*rr(l,1));
   let f=shade;
   if(key==='G21s')f+=.121*(1.-smooth(.17,.81,a));
   if(key==='G21r')f+=.152*(1.-smooth(.04,.69,a));
   if(key==='G27r')f+=.17*(1.-smooth(.03,.69,a));
   if(key==='G27d')f+=.194*smooth(5.6,7.14,t);
   if(key==='G24a'||key==='G24b')f+=.476*smooth(7.68,9.42,t);
   if(key==='G28p')f-=.347*pulse(t,3.15,4.01,5.58,6.97);
   let grey=clamp(f*(.84+.22*rr(l,9)));
   let k1=mn(.98-grey,.035+.11*f);
   ell(q,r*1.09,r*1.04,r*(outline?.89:1.12),opacity,grey,0,k1);
   for(let m=0;m<6;m++){
    let n=l+91*m,a=m*2.4+theta*.518;
    let x1=.67*cos(a),x2=.64*sin(a),x3=.42*cos(a*1.41+.78*t);
    let rad=r*(.42+.231*rr(n,4));
    let g=off(q,r*x1,r*x2,r*x3);
    let grey1=grey*(.85+.14*rr(n,5));
    ell(g,rad*1.09,rad,rad*(outline?.93:1.17),.66*opacity,grey1,0,k1);
    if(m%2===0&&r>1.8){
     let z=off(g,rad*.71*cos(theta+.6*m),rad*.51*sin(theta+.59*m),rad*.57*sin(2.*a+.1*t));
     ell(z,.55*rad,.64*rad,.57*rad,.51*opacity,grey1*.87,0,k1)
    }
   }
  }
 }
 jets(false)
}
U.underBank=lower;U.crestBank=crests
})(SiteStudy);

