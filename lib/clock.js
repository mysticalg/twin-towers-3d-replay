/* Local reconstruction. Plan east = X, plan north = Y, elevation = Z, metres.
   Every render is a pure evaluation at a UTC−04:00 wall-clock second. */
window.SiteStudy = (()=>{
'use strict';
const T=THREE,S=SITE,N=NORTH,B=SOUTH,V=T.Vector3,Q=T.Quaternion,H=S.half;
const A1=31590,A2=32579,C2=35939,C1=37702,E7=62445,C7=62452,START=0,END=64800;
const clock=[null,{at:A1,fail:C1,face:0,entry:96,name:'North',flight:'AA 11'},{at:A2,fail:C2,face:2,entry:81,name:'South',flight:'UA 175'}];
const mn=Math.min,mx=Math.max,abs=Math.abs,cos=Math.cos,sin=Math.sin,exp=Math.exp,rad=Math.PI/180,tau=2*Math.PI,mod=(a,b)=>(a%b+b)%b;
const clamp=(n,a=0,b=1)=>mx(a,mn(n,b)), mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},pulse=(t,start,rise,peak,end)=>smooth(start,rise,t)*(1-smooth(peak,end,t));
const color=(n)=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
function random(i){i=Math.imul(i^i>>>16,0x7feb352d);i=Math.imul(i^i>>>15,0x846ca68b);return ((i^i>>>16)>>>0)/4294967296}
function gen(seed){return ()=>random(++seed)}
function getTick(a,t,field){
 const j=clamp(t,0,a.length-1),n=Math.floor(j),r=a[n],s=a[mn(n+1,a.length-1)],u=j-n;
 return field==null?r.map((v,i)=>mix(v,s[i],u)):mix(r[field],s[field],u)
}
function curve(t,keys){
 let j=0;while(j<keys.length-2&&keys[j+1][0]<t)++j;
 let a=keys[j],b=keys[j+1],w=clamp((t-a[0])/(b[0]-a[0]));
 return a.slice(1).map((n,k)=>mix(n,b[k+1],w));
}
function hermite(t,keys){
 let j=0;while(j<keys.length-2&&keys[j+1][0]<t)++j;
 let a=keys[j],b=keys[j+1],p=keys[mx(0,j-1)],r=keys[mn(keys.length-1,j+2)],d=b[0]-a[0],u=clamp((t-a[0])/d);
 return a.slice(1).map((v,k)=>{k++;let f=(b[k]-p[k])/(b[0]-p[0]),g=(r[k]-a[k])/(r[0]-a[0]);return mix(v,b[k],u*u*(3-2*u))+d*u*(1-u)*((1-u)*f-u*g)})
}
function hm(t,fine=false){
 let k=mx(0,Math.floor(t*100+.0001)),s=Math.floor(k/100),p=x=>('0'+x).slice(-2);
 return p(Math.floor(s/3600))+':'+p(Math.floor(s/60)%60)+':'+p(s%60)+(fine?'.'+p(k%100):'')
}
const signed=(t,k=2)=>(t<-.00001?'−':'+')+abs(t).toFixed(k)+' s';
const faceNames='NESW',outward=[[0,1],[1,0],[0,-1],[-1,0]],left=[[1,0],[0,-1],[-1,0],[0,1]],plots=[null,'NESW','WNES'];
function wall(w,f,u,z,d=0){
 if(typeof f==='string')f=faceNames.indexOf(f);
 const [x,y]=S.centre[w],a=outward[f],b=left[f];
 return [x+(H+d)*a[0]+b[0]*u,y+(H+d)*a[1]+b[1]*u,z]
}
function bayPosition(w,f,k,fl,offset=.1){return wall(w,f,((k%100)-29.5)*1.016,mix(S.z[w][fl],S.z[w][fl+1],.49),offset)}
function floorAt(w,h){let n=1;while(n<110&&S.z[w][n+1]<=h)n++;return n}
const A=[0,0,0],P=S.centre[2],Z=new V(0,0,1);
const paramFlight=[null,{x:-.6096,speed:198.03872,angle:180.3,dive:10.6,pitch:8.6,bank:25,yaw:180.3,offset:.48768},{x:7.04088,speed:242.29568,angle:15,dive:6,pitch:5,bank:38,yaw:12,offset:.18288}];
function approach(w,t){
 const a=paramFlight[w],s=clock[w],h=a.angle*rad,v=a.dive*rad,y=a.yaw*rad,p=a.pitch*rad;
 const impact=wall(w,s.face,w===2?-a.x:a.x,S.z[w][s.entry]+a.offset);
 const axis=new V(sin(h)*cos(v),cos(h)*cos(v),-sin(v)),nose=new V(...impact).addScaledVector(axis,t*a.speed);
 const front=new V(sin(y)*cos(p),cos(y)*cos(p),-sin(p));
 const right=new V(cos(y),-sin(y),0).applyAxisAngle(front,-a.bank*rad);
 const up=new V().crossVectors(right,front);
 const rotation=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(right,front,up));
 return {rotation,nose,front,right,up,axis,impact}
}
const southTail=[[5.27193,21.8848,-4.4918,-60.2897,22.299,3.8],[5.6,23.5,-5,-68.9,23.5,3.85],[6.24,26.6,-6.1,-88.2,25.3,4.0],[7.2,31,-7.7,-123,27.8,4.6],[8.1,37,-10,-168.3,31,6],[9.2,41,-12,-223,34,9],[10.4,42,-13,-293,37,10],[12.9,45,-14,-460,41,12]];
function southPose(t){
 let v=t<=5.27193?getTick(B.motion,mx(0,t*30000/1001)).slice(1):hermite(t,southTail);
 let [dx,dy,dz,east,south]=v;
 const q=new Q().setFromEuler(new T.Euler(south*rad,east*rad,0,'YXZ'));
 const point=new V(...B.pivot),d=new V(dx,dy,dz).add(point).sub(point.clone().applyQuaternion(q));
 return {q,d,tilt:[east,south],roof:point.add(new V(dx,dy,dz)),observed:t>=0&&t<=5.27}
}
function northPose(t){
 let k=mx(0,t*30),m=getTick(N.mast,k),v=mn(28,mx(0,k-147));
 let pin=new V(m[0]+(.30-.0045*v)*v,m[1]-.37*v,m[2]-(.745+.0023*v)*v);
 let axis=new V(m[3]+(.0061-.00015*v)*v,m[4]-.0023*v,m[5]).normalize();
 const right=new V().crossVectors(new V(0,1,0),axis).normalize(),north=new V().crossVectors(axis,right);
 const q=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(right,north,axis));
 let roof=pin.clone().addScaledVector(axis,-88.6);
 if(k>175){let s=(k-175)/30;roof.add(new V(2*s,-3.8*s,-28*s-3.98*s*s))}
 let d=roof.clone().sub(new V(0,0,S.roof[1]).applyQuaternion(q));
 if(t<.02){let f=smooth(0,.02,t);q.slerp(new Q(),1-f);d.multiplyScalar(f)}
 return {q,d,roof,observed:t>=0&&k<=147}
}
function pose(w,t){return w===1?northPose(t):southPose(t)}
function place(o,p){o.quaternion.copy(p.q);o.position.copy(p.d)}
function move(p,xyz){return new V(...xyz).applyQuaternion(p.q).add(p.d).toArray()}
const secondary=[[-4,308,299,286],[0,308,299,286],[1.2,306,298,286],[1.8,305,297,284],[2.4,305,296,282],[3.3,308,294,278],[4,315,291,270],[5,326,284,254],[6,329,272,231],[7,321,253,200],[8,310,229,163],[9,294,199,123],[10,279,161,78],[11,268,118,34],[12,254,82,-9],[13,244,60,-50],[15,205,36,-94],[20,166,22,-146]];
function bands(w,t){return w===2?hermite(t,secondary):getTick(N.bands,mx(0,t*30))}
// The east wall is still visible below the moving edge in the Pollard
// frames. These heights leave a small overlap behind that edge. After the
// wall is obscured the continuation is illustrative. This is a display limit,
// separate from both the roof trajectory and the moving dust envelope.
const lowerSouth=[[0.,304.],[1.6,303.7],[2.7,303.4],[3.19,302.7],
 [3.75,301.4],[4.41,296.],[4.81,289.],[5.52,277.],[5.97,268.],
 [6.67,252.],[7.21,241.],[7.81,225.],[8.59,209.],[9.11,190.],
 [9.93,153.],[10.82,107.],[11.79,56.],[12.84,10.],[13.41,-16.],[14.,-34.]];
function front(w,t){
 if(w===1)return t<.01?359:mn(359,getTick(N.bands,t*30,2)+11.5+7.5*smooth(2,7,t));
 return t<.01?304:mn(304,hermite(t,lowerSouth)[0])
}
// Wall height is independent of the leading dust edge. The detailed
// North renderer uses the upper block's lowest joint coupled to band 1
// (north/render.js, joinZ). Keep the façade behind the filmed late puffs.
// Blend out only after the lower wall is obscured in the West Street views.
function facadeFront(w,t){
 if(w!==1)return front(w,t);
 if(t<=0)return 359.6;
 const tick=30*t;
 let height=getTick(N.bands,tick,1);
 if(tick<114){
  const pose=northPose(t),up=new V(0,0,1).applyQuaternion(pose.q);
  const z=move(pose,[0,0,S.roof[1]])[2];
  const joint=z-53.2*up.z+32*(abs(up.x)+abs(up.y));
  height=mix(joint,height,smooth(62,114,tick))
 }
 return mn(359.6,mix(height,front(1,t),smooth(10.16,14,t)))
}
const baseQuality={high:[1.25,.78,160,144],regular:[1,.62,128,112],draft:[.84,.44,96,80]};
const labels={}; const study={T,S,N,B,V,Q,H,A1,A2,C1,C2,E7,C7,START,END,clock,A,P,Z,mn,mx,abs,cos,sin,exp,rad,tau,mod,clamp,mix,smooth,pulse,color,random,gen,getTick,curve,hermite,hm,signed,faceNames,outward,left,plots,wall,bayPosition,floorAt,paramFlight,approach,pose,place,move,bands,front,facadeFront,baseQuality,labels};
return study
})();
