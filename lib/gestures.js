/* Small intent-based gestures sampled from the replay clock. These have
   no effect on queues, times, path selection or documentary accounts.
   All angles in radians. Local +X forward, +Y left, +Z up. */
((U)=>{
'use strict';
const {peopleDesign:D,clamp,smooth}=U;
const {max,min,abs,cos,sin,floor}=Math;
// Keep travel times and route positions independent of animation.
// One half-cycle per physical tread, including turns and descending
// flights. A stable distance scale on level routes avoids phase jumps
// under acceleration. Swing and stance use the same phase as the arms.
function gait(a,o,p,out){
 const onRoute=o.stepNumber!=null;
 const stair=onRoute&&o.stepRise!==0;
 const amp=o.kind==='lift'||o.away?0:clamp(o.speed*1.46);
 if(onRoute){
  out.phase=Math.PI*(o.stepNumber%2);
  out.amplitude=smooth(.004,.13,o.speed)*clamp((stair?.72:o.stepRun/.632)/p.height,.43,1)
 }else{
  out.phase=(o.stride*4.637/p.height+2*Math.PI*a.seed)%(2*Math.PI);
  out.amplitude=amp
 }
 return out
}
// Contacts in the longitudinal plane. During a step one sole stays
// fixed above a tread while the other passes it. Raise early when
// climbing. Clear the nosing before lowering the foot on descent.
function feet(o,h,q){
 const t=o.stepNumber,i=floor(t),u=t-i,r=o.stepRise/h,d=o.stepRun/h;
 const lift=r>0?smooth(0,.68,u):smooth(.32,1,u);
 const offset=min(.041/h,d*.146);
 const x0=(.5-u)*d-offset,z0=r*((r>0?1:0)-u);
 const x1=x0+d*(2*smooth(0,1,u)-1);
 const z1=z0+r*(2*lift-1)+.104*16*u*u*(1-u)*(1-u);
 const l1=.391,l2=.409;
 const hip=min(.025/h,z0+Math.sqrt(max(.01,.799**2-x0*x0))-.8,z1+Math.sqrt(max(.01,.799**2-x1*x1))-.8);
 const blend=smooth(0,1.05,o.stepEdge);
 q.rise=h*hip;
 q.lock=blend;
 for(let leg=0;leg<2;leg++){
  const moving=(i&1)!==leg;
  const dx=moving?x1:x0,drop=.8+hip-(moving?z1:z0);
  const bend=Math.acos(clamp((dx*dx+drop*drop-l1*l1-l2*l2)/(2*l1*l2),-1,1));
  const thigh=Math.atan2(dx,drop)+Math.atan2(l2*sin(bend),l1+l2*cos(bend));
  if(leg){q.rThigh=thigh;q.rBend=bend}else{q.lThigh=thigh;q.lBend=bend}
 }
 return q
}
function pose(){return {body:[0,0,0,0],left:[0,0,0,0],right:[0,0,0,0],label:'',blink:0}}
function motion(a,o,t,p,enabled=true,result=pose()){
 const {period,offset,hand}=p,role=a.role,crew=role===4,helper=role===2||role===3||role===5||role===6;
 gait(a,o,p,result);
 const stride=result.phase,speed=result.amplitude;
 let forward=crew?.114:.018+max(0,p.age-51)*.0016;
 const steps=o.kind==='stairs'||(o.stepNumber!=null&&o.stepRise!==0),walk=cos(stride)*speed,stance=1-speed;
 const near=!!o.estimate&&o.waitTime!=null?o.still||0:0;
 const need=near&&Math.max(Math.abs(o.x-U.escapeRoutes.centre[a.w][0]),Math.abs(o.y-U.escapeRoutes.centre[a.w][1]))>26.2;
 const emergency=t>U.A1;
 result.label='';result.blink=0;result.crouch=0;
 const {body,left,right}=result;
 const breath=t*(1.23+.45*a.seed)+offset;
 const phase=offset+t,cycle=floor(phase/period);
 let u=phase-cycle*period;
 const tone=U.random(cycle*98179+107*p.key+9561);
 const k=enabled?smooth(.11,.91,u)*(1.-smooth(period*.32,period*.49,u)):0;
 const side=tone<.33?-hand:hand,act=side===1?left:right;
 const gap=max(.024,(p.waist-.93)*.21+.037);
 for(let i=0;i<2;i++){
  let r=i?right:left,s=i?-1:1;
  r[0]=(crew?.19:-.08)-walk*s*(crew?.218:.375);
  r[1]=gap+(crew?.106:.023)+.023*abs(walk);
  r[2]=crew?.76+.25*speed:.185+.28*speed;
  r[3]=0
 }
 body[0]=forward+.069*speed+max(0,o.slope)*.091;
 body[1]=-.108*walk;
 body[2]=(steps?.232:-.027)+.018*speed*cos(stride*2);
 body[3]=-.31*body[1];
 if(!enabled||a.record)return result;
 const active=emergency?smooth(U.A1,U.A1+3,t):0;
 body[0]+=.008*cos(breath)+.009*stance*sin(.44*breath);
 body[1]+=.065*sin(.46*breath)*stance;
 body[2]+=.025*sin(.84*breath)+.03*cos(.623*breath);
 body[3]+=(.09+.13*stance)*sin(breath*.44+.14*sin(t*1.1))+.079*sin(breath*.96);
 result.blink=abs((phase%4.173)-1.384)<.067?1:0;
 function arm(r,a,b,c,d,weight){
  r[0]+=(a-r[0])*weight;r[1]+=(b-r[1])*weight;
  r[2]+=(c-r[2])*weight;r[3]+=(d-r[3])*weight
 }
 let label='';
 if(o.routine&&speed<.12&&tone<.54){
  if(tone<.24){
   label='Checking the time';arm(left,.34,.05,1.54,.66,k);arm(right,.30,.12,1.12,.48,k);
   body[2]+=.46*k;body[3]-=.24*k
  }else if(tone<.4){
   label='Stretching';arm(left,.36,.83,.56,.23,k);arm(right,.32,.89,.66,.28,k);
   body[0]-=.094*k;body[2]-=.17*k;body[1]+=.12*k
  }else{
   label='Looking to the side';body[1]+=side*.54*k;body[3]+=side*.73*k;
   arm(act,-.12,.34,.74,.24,k)
  }
 }else if(a.id==='1-7821'&&o.signal){
  // Brief raised-arm sweeps and rests, driven only by replay time. The
  // edited example contains repeated and reversed material. It cannot
  // establish how often, or at what exact clock time, someone signalled.
  const s=o.signal,dt=t-34200;
  const beat=dt+.43*sin(.38*dt)+.85*sin(.173*dt);
  const phase=((beat+1.85)%12.7+12.7)%12.7;
  const lift=smooth(.14,1.21,phase)*(1-smooth(4.96,6.27,phase));
  const sweep=sin(3.83*beat+.4*sin(2.36*beat));
  const wave=lift*s;
  arm(left,.85+.07*cos(1.38*dt),.241,.64,.096,s);
  arm(right,.21+.08*sin(1.21*dt),.17,.45,.07,s);
  arm(right,2.39+.148*sin(3.83*beat),.87+.46*sweep,.62+.26*cos(3.83*beat),.1-.44*sweep,wave);
  body[0]+=.176*s-.078*wave;
  body[1]+=.12*wave*sweep-.054*s;
  body[2]+=.16*s+.09*cos(.99*beat)*s;
  body[3]+=.184*sin(.76*dt)*s;
  result.label=wave>.34?'Signalling · estimated':'Near the opening · estimated';
  return result
 }else if(need&&o.press>0){
  const reach=o.press,at=o.tier===0,second=o.tier===1;
  const rest=U.random(45073*a.key+855);
  const dip=.5+.5*cos(.38*t+1.22*offset),low=rest<.34;
  const pitch=at?.765+.127*dip+.069*a.seed:second?.316+.159*dip:.16+.158*dip;
  const lean=pitch*reach;
  result.crouch=reach*(low?(at?.93:1.32)+.34*dip:.11+.32*dip);
  body[0]+=lean;body[1]+=(at?.09:.36)*sin(.42*t+offset)*reach;
  body[2]+=(-.91*pitch+.19*sin(.73*t+offset)+(low?.11:0))*reach;
  body[3]+=reach*(at?.18:.43)*sin(.69*t+offset);
  if(at){
   // Keep forearms forward of the sill. Knees and hips take the weight.
   label=low?'Bending at the opening':'Bracing at the opening';
   arm(left,pitch+.44,.036,.83,.052,reach);arm(right,pitch+.58,.025,.91,.09,reach);
   if(tone<.36){
    label='Signalling';
    arm(act,pitch+1.88+.13*sin(u*3.1),.07+.069*sin(u*4.9),.82+.17*sin(4.7*u),.1,k*reach)
   }else if(tone<.74){
    body[2]+=.47*k*reach;
    arm(act,pitch+.68,.03,1.22,.16,k*reach)
   }else{
    arm(act,pitch+.27,.18,2.12,.38,k*reach)
   }
  }else{
   label=low?'Crouching near the window':'Leaning toward the window';
   arm(left,pitch+.56,.15,1.16,.13,reach);
   arm(right,pitch+.35,.12,1.31,.23,reach);
   if(tone<.57)arm(act,pitch+.26,.13,2.26,.49,k*reach);
   else body[3]+=hand*.63*k*reach
  }
  if(k<.44)label=at?'Bracing at the opening':'In the window group';
 }else if(need){
  body[0]+=near*(.05+.055*a.seed);
  arm(side===1?right:left,.7,.14,.41,0,near*.63);
  if(tone<.56){
   // An open hand, raised briefly, with a small sweep of the forearm.
   label='Signalling';arm(act,1.67+.084*sin(3.2*u),.68+.34*sin(u*4.13),.96+.19*sin(4.2*u),.09,k*near);
   body[2]-=.154*k*near;body[1]+=.29*k*side;
  }else if(tone<.77){
   label='Looking down';body[2]+=.53*k*near;body[0]+=.092*k*near;
   arm(act,1.11,.16,.32,.02,k*near)
  }else{
   label='Turning back';body[1]+=side*.52*k;body[3]+=side*.88*k
  }
 }else if(crew&&tone<.47&&active>0){
  label='Hand to radio';arm(act,.16,.21,2.38,.48,k*active);
  body[2]+=.31*k;body[3]+=side*.39*k
 }else if((helper||crew)&&tone<.72&&active>0){
  label=steps?'Indicating stairs':'Indicating direction';
  arm(act,(steps?1.07:1.36)+.095*cos(u*2.7),.33,.19,.02,k*active);
  body[1]+=side*.26*k;body[3]+=side*.29*k
 }else if(active>0&&tone<.23&&(o.estimate||o.upper||t>U.C2&&o.p?.street)){
  label='Hand to face';arm(act,.51,.034,2.36,.52,k*active);
  body[2]+=.241*k;body[0]+=.067*k;body[3]+=side*.21*k
 }else if(steps&&tone<.68){
  label='Reaching to the side';
  arm(act,.143,.5,.51+.1*sin(u),.007,k)
 }else if(tone<.39&&speed<.46){
  label='Adjusting sleeve';
  arm(left,-.043,.12,1.16,.43,k);arm(right,.36,.13,1.34,.67,k);
  body[2]+=.47*k;body[3]+=.17*k
 }else if(tone<.83){
  label=speed>.1?'Glancing back':'Looking around';
  body[1]+=side*(steps?.165:.39)*k;body[3]+=side*(steps?.38:.82)*k;
  body[2]+=(tone-.59)*k
 }else{
  label='Nodding';body[2]+=.17*k*cos(u*4.15);body[3]+=side*.44*k
 }
 if(k>.44||need&&o.press>.3)result.label=label;
 return result
}
Object.assign(D,{motion,pose,feet,gait})
})(SiteStudy);
