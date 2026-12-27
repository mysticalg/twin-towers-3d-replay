/* Street and telephoto records show separate rising streams along the
   edges. Release in world coordinates. Packet centres, speeds and density
   are estimates. These rolls supplement the broader window-source field. */
((U)=>{
'use strict';
const {A1,C1,C2,A2,clamp,smooth,mix,pulse}=U;
const {min,max,sin,cos,floor,exp}=Math;
U.towerWind=(time,o,kit)=>{
 if(!o.smoke||!o.smokeFill||time<A1+93||time>C1+14)return;
 const {rr}=kit,until=time-C2;
 const openView=pulse(until,2.9,4.31,36,49.6);
 const fill=1-(o.wakeFocus?1:o.thinBank?.885:0)*openView;
 if(fill<.002)return;
 const ell=fill>.999?kit.ell:(p,x,y,z,k,a,b,c)=>kit.ell(p,x,y,z,k*fill,a,b,c);
 function column(seed,age,flow,start,end,p,velocity,step,pressure,smoke,soot){
  if(flow<.003)return;
  const n=floor((age-.18*step)/step);
  for(let j=n;j>=n-22;j--){
   const a=age-(j+.18)*step;
   const id=seed+j*5293,phase=rr(id,3)*6.283;
   const clock=age-a;
   const u=clamp((a-.8+.72*rr(id,1))/(end-1.55));
   const amount=flow*pulse(a,.09,1.19,end-3.46,end+.4)*pressure;
   if(amount<.002)continue;
   const [cx,cy,z,w,d,up]=p(u,a,clock);
   const angle=.59*a+phase;
   const x=cx+.24*w*(sin(clock*.65)+.64*cos(angle)),y=cy+d*.26*(cos(clock*.39)+.74*sin(angle));
   const r=.84+.29*rr(id,7);
   const k=amount*(.71+.51*rr(id,4));
   const h=start+z+velocity*a+1.26*cos(.73*clock+angle);
   ell([x,y,h],w*r,d*r,up*r,k,smoke,0,soot);
   for(let k0=0;k0<3;k0++){
    const b=angle+2.39*k0,v=.45+.28*rr(id,k0+11);
    const x1=x+.68*w*cos(b),y1=y+.71*d*sin(b);
    ell([x1,y1,h+.56*up*sin(1.42*b)],v*w,v*d,v*up,k*.66,smoke,0,soot)
   }
  }
 }
 const phase=time-A1;
 const edge=pulse(phase,784,1433,4002,4308)*(1.-smooth(1.2,8.5,until));
 const pix=pulse(phase,2540,2900,3350,3955);
 if(edge>.001){
  // A smaller, lower wisp outside the northeast corner, with a broader
  // anchored curl where the rising plume catches the east wall.
  column(377,phase,.51*edge+1.24*pix,354.9,14.3,
    (u,a,t)=>[38.3+7.15*u,28.4-20.7*u*u,1.38*cos(t*.43),4.7+u*5.1,4.6+u*4.8,7.4+u*3.1],
    5.92,1.16,1.95,.63,.284);
  column(933,phase,pix,344.,11.8,
    (u,a,t)=>[32.4+6.*u,36.85-5*u,2.1*sin(.53*t),3.95+1.5*u,1.89+1.34*u,5.6+u*2.88],
    5.24,1.12,2.46,.68,.235)
 }
 // Early, pale smoke rises from the south impact band. The corner
 // stream bends into the rising mass but remains just outside the wall.
 const early=pulse(time-A2,23.,76.,149.,236.);
 if(early>.002){
  for(let i=0;i<3;i++)column(4929+i*71,time-A2,early,296.5-1.91*i,19.,
    (u,a,t)=>[107.8+12.12*u+3.46*sin(.34*t),-77.12-13.84*i-21.*u*u,1.8*sin(.54*t),13.7+6.74*u,12.82+8.33*u,13.39+6.27*u],
    5.19,1.31,2.91,.42,.045)
 }
 // The lower lip of a stream continues to curl out along the east wall
 // for a short time before the descending streaks overtake it.
 const lip=pulse(until,-51.,-23.,1.86,3.68);
 if(lip>.002){
  const sag=smooth(.16,2.25,until);
  for(let i=0;i<9;i++){
   const k=810+i,s=until*.93+rr(k,6)*6.28;
   const x=99.35+1.15*cos(s*.77)+1.14*sag;
   const y=-78.46-3.94*i+.79*cos(s*.77);
   const z=300.55-.235*(i-4)-4.16*sag+1.42*sin(s);
   const w=2.84+.76*cos(s*.63);
   ell([x,y,z],w,4.19,5.1,lip*(1.53+.54*cos(s)),.699,0,.199);
   ell([x+1.45,y+.86,z-.79],w*.62,2.55,3.41,lip*.74,.624,0,.187)
  }
 }
 const shoulder=pulse(until,1.98,3.96,4.94,7.18);
 if(shoulder>.002){
  column(4493,time-A2,shoulder,297.8,10.13,
    (u,a,t)=>[104.55+16.76*u,-134.27-21.*u,1.41*sin(.44*t),10.4+7.93*u,12.24+8.18*u,11.05+10.72*u],
    6.73,1.18,2.64,.65,.246)
 }
 const shroud=pulse(until,-203.,-41.,12.42,24.5);
 if(shroud>.003){
  // The edge of the mature plume appears from below in the street
  // recordings. Carry thin, high packets around to the lee side.
  for(let m=0;m<2;m++){
   column(3531+m*344,time-A2,shroud,377.,18.3,
    (u,a,t)=>[68.+108.*m+7.36*a+2.1*sin(t*.28),-155.-54.*(1.-m)-6.28*a,.48*a,16.4+7.17*u,19.73+13.*u,15.1+15.4*u],
    2.53,1.36,1.94,.74,.19)
  }
 }
 const late=pulse(until,-481.,-112.,1.81,5.32);
 if(late>.002){
  // Supply the vertical join above the damaged northeast corner without
  // closing the lower windows or the space between the two towers.
  column(65,time-A2,late,310.4,15.34,
    (u,a,t)=>[104.95+8.9*u+1.98*cos(t*.49),-65.36-5.83*u-10.2*u*u,1.9*sin(t*.43),8.9+6.7*u,7.11+7.2*u,10.2+7.*u],
    6.74,1.41,3.72,.625,.312);
  column(7045,time-A2,late,345.6,13.74,
    (u,a,t)=>[101.2+10.7*u+2.6*sin(.6*t),-74.6-7.1*u,2.4*cos(.83*t),12.3+5.32*u,10.47+6.83*u,14.55+8.*u],
    6.22,1.42,2.33,.65,.241);
  column(487,time-A2,late,331.5,16.,
    (u,a,t)=>[103.5+4.7*sin(.23*t)+4.26*u,-68.9-1.47*u,5.67*cos(t*.45),14.45+9.*u,12.74+8.35*u,14.1+6.96*u],
    6.25,1.46,2.68,.71,.144)
 }
};
})(SiteStudy);
