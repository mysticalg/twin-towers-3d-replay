/* A reversible in-floor routine for long assignments. This never changes
   entry, work floor, departure, egress times, outcomes or reported accounts. */
((U)=>{
'use strict';
const {A1,gen,clamp,mix,escapeRoutes:R}=U;
const {sin,cos,atan2,abs,max,min,floor,PI,hypot}=Math;
const memo=new WeakMap();
const turn=(a,b,r)=>a+atan2(sin(b-a),cos(b-a))*r;
const office=(a,p)=>p.kind==='stand'&&!a.record&&!a.responder&&p.from===p.to&&p.start<A1&&min(A1,p.end)-p.start>=38;
function routine(a,p,f){
 if(memo.has(p))return memo.get(p);
 const w=a.w,at=p.from,[ox,oy]=R.centre[w];
 const local=w===2?[at[1]-oy,ox-at[0]]:[at[0]-ox,at[1]-oy];
 const x=local[0],y=local[1],staff=a.role===1||a.role===2;
 const rand=gen(510223+a.key*47+f*71+w*131);
 const stations=[],speed=.87+rand()*.42;
 const minX=w===7?21:21.9,minY=w===7?9.3:14.15;
 const onY=abs(y)>minY;
 const clearAxis=onY?1:abs(x)>minX?0:-1;
 const wells=R.letters(w).map((_,j)=>R.layout(w,j,f));
 const sx=w===7?35:30.1,sy=w===7?18.45:30.1;
 function clear(dx,dy){
  const u=x+dx,v=y+dy;
  if(abs(u)>sx||abs(v)>sy)return false;
  if(clearAxis===1&&y*v<minY*abs(y)||clearAxis===0&&x*u<minX*abs(x))return false;
  const n=dx*dx+dy*dy;
  for(let j=0;j<wells.length;j++){
   const [a,b]=wells[j],s=clamp(((a-x)*dx+(b-y)*dy)/n);
   if((x+s*dx-a)**2+(y+s*dy-b)**2<3.6*3.6)return false
  }
  return true
 }
 const start=p.start,end=min(A1,p.end),length=end-start;
 const early=a.enter<0||a.shift;
 const short=max(38,min(length,staff?74+rand()*72:97+rand()*152));
 const dwell=staff?4+rand()*7:6+rand()*18;
 const maxRadius=min((short-16)*speed*.35,staff?17:early?13:10);
 if(clearAxis===-1&&f>2){memo.set(p,null);return null}
 for(let i=0;i<28&&stations.length<4;i++){
  const theta=2*PI*rand(),r=(clearAxis<0?3.1:maxRadius)*(.27+.73*rand());
  const dx=r*cos(theta),dy=r*sin(theta);
  if(!clear(dx,dy)||stations.some(s=>hypot(s.dx-dx,s.dy-dy)<1.8))continue;
  const to=R.plan(w,x+dx,y+dy,at[2]),heading=atan2(to[1]-at[1],to[0]-at[0]);
  const goal=abs(uDistance(x+dx,y+dy,w))<2.2;
  const duration=r/(speed*(.92+.12*rand()))+.48;
  const stay=min(short-2*duration-6,dwell*(.61+.71*rand()));
  if(stay<2)continue;
  const offset=2.6+rand()*max(.1,short-2*duration-stay-6);
  stations.push({dx,dy,to,r,heading,duration,stay,offset,goal})
 }
 if(!stations.length){memo.set(p,null);return null}
 // Each cycle starts and ends at the assigned position. Vary both the
 // target and pause so that the agents do not all turn in unison.
 const period=short,count=floor(length/period);
 const base=at,phase=rand()*max(0,length-period*count);
 const path={base,stations,start:start+phase,period,count,end,early,staff,f};
 memo.set(p,path);return path
}
function uDistance(x,y,w){return w===7?min(40-abs(x),21.7-abs(y)):31.8-max(abs(x),abs(y))}
function smooth01(t){const u=clamp(t);return u*u*(3-2*u)}
function step(a,t,out){
 const p=out.p;
 if(!office(a,p))return;
 const d=routine(a,p,out.floor);
 if(!d)return;
 const {start,period,count,stations,base,staff,early}=d;
 const i=max(0,floor((t-start)/period));
 out.routine=true;out.work=early?'Night shift':'At work';
 if(i>=count)return;
 const j=i%stations.length,r=stations[j];
 const mark=start+i*period+r.offset,u=t-mark,arrive=r.duration;
 const home=arrive+r.stay,done=home+arrive;
 if(u<0)out.wake=mark;
 else if(u<home)out.wake=mark+home;
 else if(i+1<count)out.wake=mark-r.offset+period+stations[(i+1)%stations.length].offset;
 const idle=a.seed*PI*2;
 if(u< -1.25||u>done+1.25)return;
 if(u<0){out.yaw=turn(idle,r.heading,smooth01((u+1.25)/1.25));return}
 if(u>done){out.yaw=turn(r.heading+PI,idle,smooth01((u-done)/1.25));return}
 if(u>=arrive&&u<=home){
  out.x=r.to[0];out.y=r.to[1];
  const v=(u-arrive)/(home-arrive);
  out.yaw=r.heading+PI*(.22*smooth01(v*4)+.78*smooth01((v-.76)/.24));
  out.work=r.goal?'By the windows':staff?'Pausing on a round':'Brief stop';
  return
 }
 const reverse=u>home;
 const b=reverse?u-home:u;
 const h=arrive,k=min(.42,h*.24),v=r.r/(h-k);
 const l=b<k?.5*v*b*b/k:b>h-k?r.r-.5*v*(h-b)**2/k:v*(b-.5*k);
 const part=clamp(l/r.r),amt=reverse?1-part:part;
 out.x=mix(base[0],r.to[0],amt);out.y=mix(base[1],r.to[1],amt);
 out.yaw=r.heading+(reverse?PI:0);out.stride=l;
 out.speed=v*min(1,b/k,(h-b)/k);
 out.work=reverse?'Returning to work area':staff?'Walking a round':r.goal?'Walking to windows':'Walking'
}
function next(a,t,current){
 if(!a||a.record||t>=a.end-.1)return null;
 if(current?.wake>t+.2)return {t:current.wake,label:'Next walk'};
 const p=current?.p;
 const q=a.steps.find(v=>v.start>t+.2&&v!==p&&!['stand','post','wait','queue','unknown'].includes(v.kind));
 return q?{t:q.start,label:q.kind==='stairs'?'Stairs':q.kind==='lift'?'Lift':q.kind==='out'?'Outside':q.kind==='walk'&&q.start>=A1&&!a.shift?'Departure':'Next move'}:null
}
U.floorRoutine={step,next,routine,office}
})(SiteStudy);
