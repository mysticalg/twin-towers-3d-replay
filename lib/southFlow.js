/* Dust shed at each moving lip, with short overlapping returns and older,
   slower parcels. Source image motion constrains the first eight outlets.
   The rates of shedding, airflow and hidden volumes are illustrative. */
((U)=>{
'use strict';
const {abs,mn,mx,sin,cos,exp,mix,smooth,pulse,add,scale,unit,cross,random,hermite,southSpan:R}=U;
const {offset}=R,ss=smooth,rr=(i,n)=>random(Math.imul(467,i)+n*231+481531);
const fade=(a,b,t)=>1-ss(a,b,t),phase=(t,q)=>t*.73+q*2.39996;
const clock=4.18,step=.086;
const paths=[];
// Shape controls for two changing ridges. Constrain a position on
// the envelope, not the motion of one particle from frame to frame.
const upper=[
 [4.47,103,-74,310,4.3],[5.47,113,-84,314,6.5],[6.14,122,-92,312,8.43],
 [6.64,130,-96.1,315,9.2],[7.14,136,-98.6,319,9.68],[7.64,144,-109.5,318,8.43],
 [8.1415,150,-118.5,315.3,8.21],[8.642,155,-127.4,310.4,7.4],[9.142,158,-133.8,304.3,6.98],
 [9.643,161,-138.8,298.2,6.79],[10.31,165,-145.8,292.2,7.24],[10.978,168,-151.4,286.7,7.23],
 [12.4,172,-161,265,8.4],[14.83,179,-174,236,13],[18.42,186,-184,184,19]];
const lower=[
 [4.47,109,-125.7,277.3,5.3],[5.47,118,-136.5,276.6,6.31],[6.14,131,-139.5,274.1,6.85],
 [6.64,142,-143.3,274.7,7.18],[7.14,149,-147.7,275.2,8.49],[7.64,156,-150.6,277,9.13],
 [8.1415,162,-152.4,277.1,9.44],[8.642,171,-152.2,274.2,8.97],[9.142,179,-154.6,269.3,8.12],
 [9.643,186,-163.2,262.2,8.27],[10.31,193,-171.7,255.9,8.79],[10.978,199,-178.3,250.2,9.5],
 [12.4,210,-186,225,12.63],[14.83,222,-197,187,17.6],[18.42,229,-207,156,24]];
function ridges(t){return [hermite(t,upper),hermite(t,lower)]}
// Relative strength, size, shaded fraction, shedding rate and crosswind
// for the eight visible ends, then two attached returns on the long fork.
const channels=[
 [1.3,1.19,.072,1.21,-2.64],[.84,.83,.24,.88,-1.26],
 [1.14,.87,.138,1.24,-.75],[1.08,.91,.059,1.07,.49],
 [.68,.71,.247,.83,-.48],[.87,.797,.072,.89,.62],
 [.71,.75,.212,.79,-.77],[1.25,1.19,.034,1.36,1.78],
 [.96,.93,.26,.91,-.12],[1.14,1.09,.063,1.34,2.34],
 // Flanks and heel. Dust dragged up from lower on the moving face.
 [1.34,1.29,.06,1.48,-2.81],[1.26,1.21,.105,1.51,-1.75],
 [1.17,1.45,.19,1.64,.39],[1.01,1.21,.09,1.67,2.17],
 [1.31,1.61,.049,1.39,-2.35],[1.09,1.52,.18,1.51,.68],
 [1.17,1.64,.083,1.35,1.88],[1.02,1.67,.13,1.47,-1.78]];
const ribs=[[-27,8],[-12,9.6],[-4,15.7],[19,13.9],[-24,18.6],[10,21.8],[27,25.2],[-14,28.3]];
function sample(g,j){
 if(j>=10)return R.surface(g,...ribs[j-10]);
 if(j===8)return R.surface(g,2,8.7);
 if(j===9)return R.surface(g,27,5.3);
 return R.detail(R.marks[j],g)
}
function prepare(){
 if(paths.length)return;
 let prev;
 for(let i=-1;i<145;i++){
  const s=clock+i*step,g=R.axes(s),positions=channels.map((_,j)=>sample(g,j));
  if(prev)paths.push(positions.map((p,j)=>{
   const id=i+291*j,v=scale(add(p,prev[j],-1),1/step);
   const speed=Math.hypot(...v);
   const [power,size,soot,rate,wind]=channels[j];
   const broken=j===4||j===6;
   let amount=ss(5,17,speed)*ss(4.62,6.21,s);
   if(j>=10)amount=ss(2.1,11,speed)*ss(4.18,6.5,s);
   // The outer two ends have continuous fine-scale emitters after the split.
   if(broken)amount*=.83*ss(6.52,7.98,s)*fade(8.36,8.93,s);
   return {p,v,s,j,id,speed,power,size,soot,rate,wind,amount,broken}
  }));
  prev=positions
 }
}
const liftTime=(t,tau)=>-tau*Math.expm1(-t/tau);
// The return flow below the eastern edge carries released dust down
// faster after the leading wave passes. Only material already in the air
// moves with it. The release point always stays on the moving steel.
function downdraft(t,age,x,z){
 if(t<=8.62||age<=0||x<99||z<1.)return 0;
 const u=mn(t-8.62,age),reach=u-liftTime(u,.92);
 const drop=15.8*reach*ss(99,153,x);
 return mn(drop,z*(.68+.19*ss(40,150,z)))*ss(0.,18.,z)
}
function advection(e,t){
 const {id,p,v,size,wind,j,s}=e,a=t-s;
 // Wind velocity is approached asymptotically, while the faster source
 // keeps moving out and down. Crosswise roll breaks up each envelope.
 const w=liftTime(a,.43+.47*rr(id,11)),k=rr(id,13),dawn=ss(8.4,11.8,s);
 const damp=w*(.257+.32*k),rise=liftTime(a,.85+rr(id,12));
 const zeta=2.56*s+1.65*j-.71*a,twist=sin(zeta)+.47*sin(5.4*s+a*.94+j);
 const gust=(.5+.751*rise+.51*a)*twist;
 const yaw=(.31+.5*rise+.38*a)*cos(zeta);
 const x=p[0]+v[0]*damp+(a-w)*(1.81+.37*k)+gust+rise*(.41+.52*wind);
 const y=p[1]+v[1]*damp-(a-w)*2.21+yaw+wind*(rise+.28*a);
 // The broad outer fan settles into two denser curtains. Late dust
 // responds to entrainment by the descending front, lagging its source.
 const age=mx(0,a-2.15),g=age-liftTime(age,3.87);
 const rim=wind<-1.4?-1:wind>1.25?1:0;
 const entrain=g*(.41+.59*ss(6.33,10.62,s));
 const z=p[2]+v[2]*damp-(a-w)*(2.51+1.42*rr(id,8))+(1-dawn)*rise*2.1+.62*gust;
 return [x+.44*g,y+rim*(2.54+.23*sin(s*2.1))*g,z-(5.17+.63*sin(s*1.17+j*.51))*entrain-downdraft(t,a,x,z)]
}
function streams(t,o,kit){
 if(!o.trails||t<clock||t>50||o.peel===false||!o.illustrated)return;
 prepare();
 const {ell}=kit;
 const focus=o.thinBank?.38:1;
 for(let i=0;i<paths.length;i++){
  const band=paths[i],a=t-band[0].s;
  if(a<0)break;
  if(a>32)continue;
  // Short, fast-moving folds feed slower, broader plumes. Keep the
  // suspended part after contact and fade each age separately.
  const newDust=ss(0,.128,a),dissolve=fade(11.85,31.8,a);
  const spread=mn(a,3.4)+liftTime(mx(0,a-3.4),3.9);
  for(const e of band){
   const {id,s,j,speed,p,power,size,soot,rate,wind,amount}=e;
   if((j>=10&&i%2===1)||amount<.006||p[2]<R.deck(p[0],p[1],s)+1.6)continue;
   const late=ss(8.71,11.32,s),w=ss(.18,2.81,a);
   const r0=(1.74+.033*speed+.86*rr(id,5))*size;
   const grow=(1.09+.58*rr(id,6))*spread+.71*Math.sqrt(spread);
   const r=(r0+grow*rate)*(.86+.16*size+late*.066)*(1-late*(.316-.09*ss(2,9,a)));
   // A faster fold sweeps a deep wake. Distinct shafts on the
   // outside are paler, while the interior broadens in shadow.
   const web=j>=10,edge=j===0||j===7||j===9||j===10||j===14||j===16;
   let strength=amount*power*focus*(.81+.37*rr(id,2))*(2.74+2.47*late)*(web?1.44:1);
   const lane=edge?1.41:web?.58:j===3||j===6?.59:.96;
   strength*=mix(1,lane,late)*dissolve*(.049+.951*newDust)*Math.pow(r0/(r0+grow),1.19+.59*ss(6.5,16.,a));
   // Shallow material mixes into the return first. Narrow, coherent
   // filaments at either margin persist for longer than the web.
   const rim=Math.abs(wind)>1.27;
   const loss=ss(3.9,13.56,a);
   const flank=web?(rim?.189:.058):(rim?.236:.082);
   strength*=Math.exp(Math.log(flank)*loss);
   if(strength<.0028)continue;
   let [x,y,z]=advection(e,t);
   // Shed down the sheet before rolling into the return. Avoid a fixed
   // pale bank above the end that has already swept through this gap.
   const pass=ss(6.42,9.36,t)*ss(-166,-95,y)*ss(115,200,z);
   const drag=pass*ss(.52,4.46,a);
   y-=drag*12.;z-=drag*(12.+6.14*mn(9.,a));strength*=1.-.61*drag;
   const grey=(edge?.64:1.13)*soot*(.84+.44*rr(id,3))+w*.018;
   const h=mx((web?.103:.074)*abs(e.v[2])+.54*r,r*(1.12+.41*late+.21*w));
   if(web&&a>1.4&&o.clouds){
    // Material carried off the back of the sheet sits farther inboard
    // than the dust launched from the passing outer edge.
    const a1=ss(1.4,4.7,a)*fade(7.9,11.47,a)*strength;
    if(a1>.003)ell([x-1.19*r,y+.22*r,z+.38*r],1.53*r,r*1.19,h*1.19,a1*.71,.14+.5*grey)
   }
   ell([x,y,z],r*.97,r,h,strength,grey,0,grey*.116);
   if((web?(i+j)%3===0:(i+j)%2===0)&&a<10.45){
    const ang=.88*a+ss(0,3,a)*1.21+2.4*i+.67*j,shade=cos(ang);
    const px=x+.84*r*shade,py=y+.87*r*sin(ang),pz=z+.31*r*cos(j+ang*.82);
    ell([px,py,pz],r*.64,r*.56,h*.74,strength*.82*fade(7.65,10.45,a),grey*.63);
    if(a<5.8)ell([px+r*.39,py-r*.25,pz+.36*r],r*.38,r*.41,h*.43,strength*.78*fade(4.29,5.8,a),grey*.46)
   }
  }
 }
}
// A separate narrow feed wraps each leading edge. Wider ridges begin
// underneath and travel with the shedding lip, feeding the older plume.
function cuffs(t,o,kit){
 if(!o.clouds||o.peel===false||!o.illustrated||t<4.06||t>16.64)return;
 const {ell}=kit,g=R.axes(t);
 const strength=pulse(t,4.07,5.91,14.71,16.64)*(o.thinBank?.041:1);
 const stage=ss(7.14,8.85,t),turned=ss(8.91,12.17,t);
 for(let j=0;j<10;j++){
  const [power,size,shade,rate,wind]=channels[j];
  const p=sample(g,j);
  if(p[2]<1.25)continue;
  const arm=j===4||j===6;
  const green=arm?.54*pulse(t,6.74,7.96,8.67,10.61):1;
  const mid=j===2||j===3;
  const angle=2.41*j+(t-8.1)*(1.6+j*.13);
  const dt=mn(4,t-4);
  for(let n=0;n<9;n++){
   const id=46*j+n,theta=angle+n*2.39;
   const lip=n<4;
   const r=(lip?1.4+1.86*rr(id,2):3.21+2.92*rr(id,3))*size;
   const d=(lip?1.11:1.55)*r;
   const side=(sin(theta)+.23*wind)*d;
   const f=(mid?.36:.67)*cos(theta)*d+1.41*(1-stage);
   const dz=lip?-.81*n-.61*stage+1.68*turned*n:-4.17-1.45*(n-4)-3.23*stage+(11+1.88*(n-4))*turned;
   const x=p[0]+f+.86*(n%2)-1.33;
   const y=p[1]+side+.38*sin(n*3.1+t);
   const z=p[2]+dz+.52*r*sin(1.8*theta+dt);
   const a=(lip?1.67:2.2)*power*green*strength*(1-turned*.82);
   ell([x,y,z],r*1.16,r,r*1.24,a,shade*.63);
   const k=(.42+.17*rr(id,7))*r;
   ell([x+.81*r,y-.39*r,z+.26*r],k,k*.89,k*1.22,a*.78,shade*.51)
  }
 }
}
function rolls(t,o,kit){
 if(!o.clouds||t<3.97||t>20.96)return;
 const [top,foot]=ridges(t),{ell}=kit;
 const active=pulse(t,3.97,5.72,13.75,20.96)*(o.thinBank?.008:1);
 // The pale bank sits behind the folded return. It drops as the leading
 // ends emerge, then overtakes their trail. Depth is poorly constrained.
 const rear=pulse(t,6.18,8.03,9.17,11.38);
 const seat=foot.slice();seat[0]-=17.39*rear;seat[1]+=14.43*rear;seat[2]+=11.83*rear;seat[3]*=1+.066*rear;
 // Clusters around a broad parent are advanced by different angular speeds.
 // The main roll casts a shadow onto its own trailing side.
 function cloud(center,u,v,h,rad,grey,key,energy,n=11){
  const age=t-8.14,w=rad/8,s=ss(0,4.14,t)-.45*ss(12.4,20.96,t);
  const [px,py,pz]=center,r=center[3]*w*(1.-.37*ss(9.56,15.44,t));
  const x=px+u*s,y=py+v*s,z=pz+h*s-(center===top?60:key>=110&&key<=117?54-2.85*(key-110):24)*ss(8.83,14.2,t);
   grey=mix(grey,.77,.76*ss(7.14,8.55,t)*fade(9.36,12.,t)*ss(261,301,z));
  ell([x,y,z],1.13*r,r,1.19*r,energy*active,grey,0,grey*.064);
  for(let i=0;i<n;i++){
   const id=113*key+i,theta=key*1.107+2.399*i+.197*age;
   const spin=.87*cos(i*1.7)+(.48+.48*rr(id,11))*age;
   const sh=r*(.66+.32*rr(id,4));
   const dx=sh*(.96*cos(theta)+.22*cos(spin)),dy=sh*(.98*sin(theta)-.18*cos(spin)),dz=sh*.86*sin(spin);
   const m=[x+dx,y+dy,z+dz],rr1=r*(.32+.28*rr(id,1));
   const shade=grey*(1-.2*cos(spin));
   const a=active*energy*(.43+.64*rr(id,3));
   ell(m,rr1*1.16,rr1,rr1*1.14,a,shade,0,.038*shade);
   for(let f=0;f<3;f++){
    const phase=theta+f*2.39+age*(.76+.31*rr(id,12));
    const b=rr1*(.43+.16*rr(id,6+f));
    ell([m[0]+rr1*.9*cos(phase),m[1]+rr1*.87*sin(phase),m[2]+rr1*.78*sin(1.72*phase)],
        b*1.28,b,b*.98,a*.91,shade*.94)
   }
  }
 }
 // The higher, darker return has separate upward crowns and an undercut.
 const spin=ss(7.24,9.95,t),up=ss(8.1,10.97,t);
 cloud(top,-2.8,-8.8,-.1,7.81,.44,51,3.82);
 cloud(top,0,-3.6,.8,6.52,.214,52,4.65);
 cloud(top,2.1,3.1,-2.1,6.97,.183,53,4.61);
 cloud(top,2.58,9.39,-5.69,5.22,.16,54,5.61);
 cloud(top,1.31,12.,-11,4.38,.29,55,4.69);
 cloud(top,-4,2.8,-9.12,8.28,.48,56,4.54);
 cloud(top,-9,-8.62,-14.1,10.6,.47,57,5.1);
 cloud(top,-12.4,-2.12,7.36,8.1,.66,58,4.81);
 // Dust drawn between the lit ridge and its dark return. It starts
 // further back than the tips and catches up as the face falls away.
 const bank=pulse(t,5.34,7.78,10.34,13.6);
 cloud(top,-2.83,1.2,-18.8,8.51,.21,63,3.5*bank,9);
 cloud(top,-1.14,11.,-21.7,8.41,.18,64,2.6*bank,9);
 cloud(top,-.73,17.9,-29.85,7.38,.13,65,3.4*bank,12);
 cloud(top,1.42,-8.91,-21.66,9.34,.19,66,3.9*bank);
 cloud(top,1.54,-5.54,-31.51,8.61,.095,67,3.2*bank);
 cloud(top,-2.87,4.62,-33.22,8.86,.089,68,3.71*bank);
 cloud(top,4.7,-9.13,-14,5.14,.27,69,3.3*bank);
 cloud(top,-7.5,20.81,-25.71,8.64,.224,70,2.3*bank);
 cloud(top,3.72,14.56,-22.75,7.4,.094,72,2.9*bank);
 cloud(top,1.35,8.06,-13.89,6.73,.18,73,3.51*bank);
 cloud(top,-2.14,-12.,-10.4,9.13,.403,74,4.67*bank);
 cloud(top,-12.26,8.81,-26.44,9.77,.23,71,3.1*bank);
 const d=mn(2.63,mx(-2.3,t-8.14));
 for(let n=0;n<8;n++){
  const f=n/7,shape=mix(4.24,7.27,spin);
  const p=top.map((q,i)=>mix(q,foot[i],f));
  const bend=sin(Math.PI*f);
  cloud(p,2.5*bend+1.5,2.7+9.52*up*bend,1.21,shape+.46*sin(1.4*d+n),.34-.16*f,110+n,4.65*up*(1-.31*f),7)
 }
 // The brighter, rising return and the older material below it.
 cloud(seat,-1.4,-1.2,-1.16,6.85,.026,201,5.4);
 cloud(seat,-3.7,-9.75,-7.95,7.12,.041,202,5.8);
 cloud(seat,-1.8,-18.97,-14.43,6.47,.048,203,5.82);
 cloud(seat,-4.8,-24.78,-19.94,5.11,.072,204,6.1);
 cloud(seat,-7.44,-14.32,-26.34,12.21,.061,205,4.8);
 cloud(seat,-4.91,-20.76,-34.41,8.4,.064,206,4.62);
 cloud(seat,-6.19,-6.31,-16.68,8.67,.079,207,5.17);
 cloud(seat,-8.6,1.52,-7.45,7.47,.081,208,5.2);
 cloud(seat,-11.66,11.2,-3.96,6.17,.062,209,4.83);
 cloud(seat,-14.22,18.8,-7.14,5.98,.077,210,4.61);
 cloud(seat,-5.22,10.18,-1.21,5.38,.037,211,4.63)
}
// Entrainment across the width of the falling face. Individual wakes
// at the leading edge fuse into a thicker, rolling skirt farther down.
function skirts(t,o,kit){
 if(!o.clouds||t<3.82||t>19.9)return;
 const {ell}=kit,g=R.axes(t);
 const strength=pulse(t,3.82,5.2,13.06,19.9)*(o.thinBank?.009:1);
 const below=ss(9.23,12.35,t);
 for(let n=0;n<16;n++){
  const j=-28+3.67*n;
  const h=rr(n,13);
  for(let m=0;m<6;m++){
   const id=n*32+m,theta=1.84*n+1.67*m+(t-7)*(.74+.36*rr(id,17));
   const stage=ss(6.63,8.03,t);
   const k=(m?m*2.719+.95:1.5+1.34*stage)+.67*cos(theta);
   // Dust reaches each height with the descending edge. Previously
   // the entire curtain emitted at once, including still-attached rows.
   const entered=ss(-7.25,8.7,R.datum(k)-R.seam(g,j));
   if(entered<.002)continue;
   const q=R.surface(g,j,k);
   const w=(4.88+2.77*rr(id,18)+m*.507)*(1-.446*below);
   const dx=2.37+.72*m+1.99*cos(theta);
   const dz=-3.16*stage-1.13*m+2.37*sin(theta)+(9.66+1.63*m)*below;
   const x=q[0]+dx,y=q[1]+h+2.63*sin(theta),z=q[2]+dz;
   const grey=.018+.086*rr(id,19);
   const a=(1.31+1.12*rr(id,6))*strength*entered*(m===0?.98:.84);
   ell([x,y,z],1.21*w,w,1.23*w,a,grey);
   for(let i=0;i<4;i++){
    const b=theta*.91+i*2.4,dl=w*(.53+.21*rr(id,i));
    const p=[x+.8*w*cos(b),y+.8*w*sin(b),z+.64*w*sin(1.57*b+.13*t)];
    ell(p,dl,dl*1.08,dl*1.27,a*.86,grey*.71)
   }
  }
 }
 // The shadowed roof is intermittently lost behind a crown as the
 // illuminated bank moves across its lower side.
 const haze=pulse(t,3.46,5.12,6.44,8.72)*(o.thinBank?.01:1);
 if(haze>.005){
  const pose=U.pose(2,t);
  for(let i=0;i<14;i++){
   const [x,y,z]=U.move(pose,[R.E-.42-4.81*i,R.cy-38,U.S.roof[2]-5.53+2.72*cos(t+i)]);
   const r=11.35+4.34*rr(i,38);
   ell([x,y,z],r*1.21,r,r*1.29,(.14+.11*rr(i,43))*haze,.67,0,.19)
  }
  for(let i=0;i<18;i++){
   const theta=i*2.17+t*.72;
   const [x,y,z]=U.move(pose,[R.E+9.13+5.11*cos(theta),R.cy-40+i*4.44,U.S.roof[2]-5.14+6*sin(theta)]);
   const r=11.7+4.9*rr(i,4);
   ell([x,y,z],r*1.04,r*1.24,r*1.97,(.28+.21*rr(i,7))*haze,.64,0,.23);
   ell([x-3.4,y+3.48,z-1.34*r],r,r*1.18,r*1.31,.48*haze,.37,0,.26)
  }
 }
}
// The early corner was open between the simulated window smoke and the
// first descending bank. Short-lived rolls stay at the southeast corner,
// then feed the first lower ridge. All points are in site metres.
function shoulders(t,o,kit){
 if(!o.clouds||t<.07||t>9.15||o.thinBank)return;
 const {ell}=kit;
 const early=pulse(t,.07,1.53,5.58,8.49),roll=ss(0.,6.,t);
 const drift=mx(0.,t-1.5);
 const sweep=t*2.9;
 for(let j=0;j<6;j++){
  const u=j/5,y=-133+50*u-1.69*drift;
  const x=101.+3.47*t+2.72*sin(2.2*u+roll);
  const z=294.+3.67*u+1.8*sin(4.16*u+roll)-drift*drift*.63;
  const size=(.51+.49*ss(.03,1.53,t))*(8.9+.72*t);
  const q=1.31+.29*sin(5.31*u-1.2*t);
  ell([x,y,z],size*1.29,size*1.64,size*1.75,early*q,.21+.38*ss(.6,.9,u));
  for(let k=0;k<6;k++){
   const a=k*1.047+.15*sweep+j*.24;
   const r=size*(.51+.18*cos(3.4*u+k*.8+roll));
   const p=[x+size*(.67+.41*cos(a)),y+.919*size*sin(a),z+size*(1.13*cos(a)+.21*sin(a+t))];
   ell(p,r*.89,r*1.11,r*1.33,early*q*.84,.31+.28*u);
  }
 }
 // Darker smoke runs up the corner of the upper block. The roof edge
 // crosses this stream briefly before the body rolls away from it.
 for(let i=0;i<7;i++){
  const h=i/6,a=h*3.-t*.63,extent=1.2+.46*sin(1.7*t-i);
  const p=[102.+t*1.91+3.1*sin(a),-139.+5.*cos(a),312.+16.7*i-1.69*t];
  const r=11.72+4.84*roll+3.15*h;
  ell(p,r*1.21,r*1.23,r*1.92,early*(1.42-.36*h),.812,0,.079);
  ell([p[0]-r*.72,p[1]-2.71,p[2]+3.01],r*.73,r*.93,r*.91,early*extent,.726,0,.091);
 }
}
function flow(t,o,kit){
  streams(t,o,kit);
  if(o.wakeFocus)return;
  shoulders(t,o,kit);cuffs(t,o,kit);rolls(t,o,kit);skirts(t,o,kit)
}
Object.assign(R,{flow,downdraft,ridges,prepareAir:prepare,paths,advection});
})(SiteStudy);
