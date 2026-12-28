/* Walkthrough stairwells use the Population centre lines. The half-turns,
   open sides, steps, rails and visual route limits are schematic. */
((U)=>{
'use strict';
const {S,T,clock,clamp}=U;
const {abs,min,max,round,PI,atan2}=Math;
const entry=-1.4,end=1.4,outer=2.61,pad=.154;
const planes=[],atlas=new Map(),palette=[0x6ac1ac,0x78afd6,0xb6a4d3];
const disabled=(r,t)=>t>=clock[r.w].at&&r.cut;
const tag=r=>'ABC'[r.a];
function flights(w,f){
 if(!planes[w]){
  const R=U.escapeRoutes,list=Array.from({length:112},()=>[]);
  for(const r of R.stairs[w])for(const item of r.flights){
   const {f,s,h,h1,a,b}=item;
   const [x,y]=s.to(0,0,h),[ux,uy]=s.to(1,0,h);
   const dx=round(ux-x),dy=round(uy-y),half=b+.5*R.width(w,a);
   const cut=w===1?f===92:a!==0&&f===78;
   const slot=s.to((entry+outer)*.5,0,h);
   const depth=.5*(outer-entry)+.014;
   const opening=[slot[0]-S.centre[w][0],slot[1]-S.centre[w][1],
    dx?depth:half+.05,dx?half+.05:depth];
   list[f].push({w,f,s,h,h1,b,a,half,cut,x,y,dx,dy,opening,mid:(h+h1)/2})
  }
  planes[w]=list
 }
 return planes[w][f]||[]
}
const along=(r,x,y)=>(x-r.x)*r.dx+(y-r.y)*r.dy;
const across=(r,x,y)=>(y-r.y)*r.dx-(x-r.x)*r.dy;
function contains(r,x,y){
 const u=along(r,x,y),v=across(r,x,y);
 return u>entry&&u<outer+.067&&abs(v)<r.half+.067
}
function inside(r,u,v){
 return u>=entry&&u<=outer-pad&&abs(v)<=r.half-pad&&(u>=end+pad||abs(v)>=pad)
}
function fraction(u,v){
 const slope=.5*clamp((u-entry)/(end-entry));
 return v>0?slope:1-slope
}
function climb(r,u,v,storey){
 const k=fraction(u,v),lower=storey(r.w,r.f),upper=storey(r.w,r.f+1);
 const floor=k<.5?lower:upper;
 const height=lower.height+(upper.height-lower.height)*k;
 const foot=lower.z+(upper.z-lower.z)*k-.013;
 const headroom=lower.next-lower.z+(upper.next-upper.z-lower.next+lower.z)*k;
 return {w:r.w,f:floor.f,deck:floor,stair:r,progress:k,height,foot,
  cap:foot+min(height+.76,max(height,headroom-.51))}
}
function outside(q,x,y,t){
 if(!q)return true;
 for(const f of [q.f-1,q.f])for(const r of flights(q.w,f)){
  if(contains(r,x,y))return false
 }
 return true
}
// Keep schematic office and lobby positions clear of the open shaft.
 // Route records, timings and selected identities are never edited here.
function clearLanding(deck,q){
 for(const f of [deck.f-1,deck.f])for(const r of flights(deck.w,f)){
  const u=along(r,q.x,q.y),v=across(r,q.x,q.y);
  if(u<=entry-.21||u>=outer+.27||abs(v)>=r.half+.27)continue;
  const left=u-entry+.21,right=outer+.27-u,side=r.half+.27-abs(v);
  if(side<min(left,right)){
   const d=v>0?side:-side;
   q.x-=d*r.dy;q.y+=d*r.dx
  }else{
   const d=left<right?-left:right;
   q.x+=d*r.dx;q.y+=d*r.dy
  }
 }
}
// Only enter a flight from its mouth. Tall landings can be reached from
// both runs. Never jump through the centre rail or teleport to a level.
function move(q,x,y,nx,ny,t,space){
 const r=q?.stair;
 if(r){
  const u=along(r,nx,ny),v=across(r,nx,ny);
  if(u<=entry){
   const deck=space.storey(r.w,r.f+(q.progress>.5?1:0));
   return space.test(deck,nx,ny,t)?(deck.f===1?null:deck):false
  }
  if(!inside(r,u,v))return false;
  if(disabled(r,t)&&abs(v)<pad)return 'cut';
  return climb(r,u,v,space.storey)
 }
 const floor=q||space.room(nx,ny,1.62,t);
 if(floor)for(const k of [floor.f-1,floor.f])for(const well of flights(floor.w,k)){
  if(!contains(well,nx,ny))continue;
  const u=along(well,nx,ny),v=across(well,nx,ny);
  if(along(well,x,y)<=entry&&inside(well,u,v)&&((v>0)===(k===floor.f))){
   return climb(well,u,v,space.storey)
  }
 }
 return space.test(q,nx,ny,t)?q:false
}
// Resume at the closest run beneath a flying or shared eye. A half-flight
// can lie behind the eye-level storey or across a transfer.
function land(q,x,y,z,t,storey){
 if(!q)return;
 let best,diff=Infinity;
 for(let f=q.f-2;f<=q.f+1;f++)for(const r of flights(q.w,f)){
  const u=along(r,x,y),v=across(r,x,y);
  if(!inside(r,u,v)||disabled(r,t)&&abs(v)<pad)continue;
  const next=climb(r,u,v,storey),eye=next.foot+next.height;
  const d=abs(eye-z)+(z<eye-.06?.68:0);
  if(d<diff&&z>next.foot-.04&&z<next.cap+1.36){best={x,y,z:eye,q:next};diff=d}
 }
 return best
}
function start(w,f,a,down=false){
 const r=flights(w,f-(down?1:0)).find(m=>m.a===a);
 if(!r)return;
 const [x,y,z]=r.s.to(-2.23,r.b*(down?-1:1),S.z[w][f]);
 return {r,x,y,z,bearing:atan2(r.dx,r.dy)*180/PI,down}
}
// Each deck is cut by the run below it. This also handles the six transfer
// elevations where a single shaft centre through the tower is incorrect.
function slots(w,f){
 const id=128*w+f;
 if(atlas.has(id))return atlas.get(id);
 const v=new Float32Array(48);
 for(let i=0;i<4;i++)for(const r of flights(w,f-2+i)){
  v.set(r.opening,12*i+4*r.a)
 }
 atlas.set(id,v);return v
}
function prepare(ctx,w,u){
 const q=ctx.walk?.room||ctx.actorRoom;
 const f=q?.w===w?q.f:0;
 u.walkFirst.value=f?f-1:-1;
 if(f)u.walkSlots.value=slots(w,f)
}

// One opaque mesh and one small label sheet per storey. Retain just the
// four storeys at the eye. No second renderer, depth pass or animation loop.
function signs(w,f){
 const el=document.createElement('canvas');el.width=384;el.height=384;
 const g=el.getContext('2d');
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineCap='round';
 for(const r of flights(w,f)){
  const y=128*r.a+64,c='#'+palette[r.a].toString(16);
  g.fillStyle='#192d34';g.fillRect(0,y-64,384,128);
  g.strokeStyle=c;g.lineWidth=3;g.strokeRect(6,y-58,372,116);
  g.fillStyle=c;g.fillRect(147,y-46,90,92);
  g.fillStyle='#163137';g.font='bold 74px Arial';g.fillText(tag(r),192,y+6);
  g.fillStyle='#f2f4eb';g.font='bold 43px Arial';
  g.fillText(f,94,y+3);g.fillText(f+1,290,y+3);
  g.strokeStyle=c;g.lineWidth=7;
  for(const d of [-1,1]){
   const x=192+154*d;
   g.beginPath();g.moveTo(x,y+d*20);g.lineTo(x,y-d*20);
   g.moveTo(x-12,y-d*7);g.lineTo(x,y-d*20);g.lineTo(x+12,y-d*7);g.stroke()
  }
 }
 const tex=new T.CanvasTexture(el);tex.anisotropy=2;return tex
}
const vert=`
attribute vec3 albedo;
attribute vec4 mark;
varying vec4 paper;
varying vec3 tint;
varying vec3 n;
varying vec3 site;
void main(){
 n=normal;tint=albedo;paper=mark;
 site=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
}`;
const frag=`
uniform sampler2D signs;
varying vec4 paper;
varying vec3 tint;
varying vec3 n;
varying vec3 site;
void main(){
 float d=length(cameraPosition-site);
 float facing=dot(n,normalize(vec3(-.31,.42,.89)));
 float light=.78+.23*facing;
 vec3 c=tint*light;
 if(paper.x>.5&&paper.x<1.5)c=texture2D(signs,paper.yz).rgb;
 if(paper.x>1.5&&paper.x<2.5)c=tint;
 if(paper.x>2.5){
  vec2 uv=paper.yz;
  float foot=smoothstep(.0,.23,uv.y);
  float end=1.-abs(uv.x-.5)*2.;
  float edge=.77+.23*smoothstep(.0,.18,end);
  float line=1.-smoothstep(.0,.03,abs(uv.y-.41));
  c*=edge*(.71+.3*foot+.06*line);
 }
 c=mix(c,vec3(.17,.2,.235),smoothstep(5.,53.,d)*.34);
 gl_FragColor=vec4(c,1.);
}`;
function mesh(w,f,cut){
 const card=signs(w,f),q=new U.Batch();
 const bright=[2,0,0,0];
 for(const r of flights(w,f)){
  const {b,a,half,h,h1,mid,s}=r,tone=palette[a],wide=2*b-.08;
  const to=s.to;
  const block=(x,y,z,l,dz,t,c,tags)=>{
   if(r.dx)q.box(...to(x,y,z),l,dz,t,c,tags);
   else q.box(...to(x,y,z),dz,l,t,c,tags)
  };
  const panel=(x,cy,z,width,height,col,mode,v0=0,v1=1)=>{
   const p=(u,v)=>to(x,cy+width*(.5-u),z+height*(v-.5));
   const i=q.tag.length;
   q.quad(p(0,0),p(1,0),p(1,1),p(0,1),col);
   for(const [j,u,v]of [[0,0,v0],[1,1,v0],[2,1,v1],[3,0,v1]]){
    q.tag[i+4*j]=mode;q.tag[i+4*j+1]=u;q.tag[i+4*j+2]=v
   }
  };
  // Independent risers, darker undersides, a narrow contrasting nosing.
  const n=U.escapeRoutes.treadCount((h1-h)*.5);
  const step=(end-entry)/n,rise=(h1-h)*.5/n;
  for(const d of [1,-1]){
   const base=d===1?h:mid;
   const at=(j,off,top)=>to((entry+step*j)*d,d*b+off,base+j*rise+top);
   for(let j=0;j<n;j++){
    const x=(entry+step*(j+.5))*d,z=base+(j+1)*rise;
    block(x,d*b,z-rise*.5-.04,step+.004,wide,rise+.076,0x56666e);
    block(x,d*b,z-.021,step+.003,wide-.002,.038,j%2?0xb0b4b1:0xb7bab7);
    block(x-d*(step*.5-.021),d*b,z-.004,.042,wide-.022,.009,j===0||j===n-1?0xeac17c:0xe4dbc3)
   }
   for(const side of [-1,1]){
    const off=side*(wide*.5-.044);
    const rail=(i,z)=>at(i,off,z);
    q.rod(rail(0,-.035),rail(n,-.035),.092,0x414f56,undefined,.135);
    q.rod(rail(0,.52),rail(n,.52),.024,0x52636c);
    q.tube(rail(-.17,.97),rail(n+.17,.97),.031,.031,0xd0a260,undefined,7);
    for(let j=0;j<=6;j++){
     const i=n*(j/6);
     q.rod(rail(i,.025),rail(i,.966),.028,0x475e67)
    }
   }
  }
  // The turn is visible from the floor. The long faces are left open as
  // a cutaway so that the direction of travel is legible from outside.
  block(1.993,0,mid-.079,1.24,2*half+.1,.153,0xa4a9a6);
  block(-2.054,0,h-.042,1.30,2*half+.086,.091,0x7f9194);
  block(-2.04,0,h+.005,1.27,.047,.009,tone);
  block(-2.667,0,h+.005,.071,2*half,.009,tone);
  for(const d of [1,-1]){
   const v=d*(half-.044);
   q.rod(to(1.4,v,mid+.97),to(2.54,v,mid+.97),.05,0xd0a260);
   q.rod(to(1.4,v,mid+.52),to(2.54,v,mid+.52),.027,0x50616a);
   q.rod(to(2.51,v,mid),to(2.51,v,mid+.97),.035,0x475e67);
   block(2.62,v,mid+.48,.051,.055,.97,0x52636c)
  }
  const z0=h-.035,delta=h1-h;
  block(2.667,0,z0+.5*delta,.086,2*half+.126,delta,0x687880);
  panel(2.62,0,z0+.5*delta,2*half+.125,delta,0xcbd2ce,3);
  block(2.607,0,mid+.795,.023,half*2+.08,.091,tone);
  block(2.582,0,mid+1.27,.049,1.24,.448,0x53606a);
  panel(2.552,0,mid+1.27,1.2,.4,0xffffff,1,1-(a+1)/3+.002,1-a/3-.002);
  if(delta>2.5){
   block(2.54,0,mid+1.78,.13,.97,.088,0x465963);
   block(2.474,0,mid+1.77,.028,.89,.056,0xfff1c6,bright)
  }
  if(cut&&r.cut){
   // A dashed boundary is an annotation, not an inferred physical barrier.
   for(let j=0;j<6;j++)for(const z of [.096,.79]){
    block(1.505+j*.186,0,mid+z,.125,.022,.045,0xff8969,bright)
   }
  }
 }
 // At a change in shaft position, follow the same level corridor as the
 // Population simulation. Chevrons point toward the lower-numbered flight.
 for(const r of U.escapeRoutes.stairs[w])for(const room of r.rooms){
  if(room.f!==f)continue;
  const pts=room.v,line=palette[r.a];
  for(let j=1;j<pts.length;j++){
   const [x,y,h]=pts[j],[x0,y0]=pts[j-1];
   const d=Math.hypot(x0-x,y0-y);
   if(d<.015)continue;
   const a=(x0-x)/d,b=(y0-y)/d;
   const pt=(u,v,z)=>[x+u*a-v*b,y+u*b+v*a,h+z];
   q.rod(pt(0,0,.014),pt(d,0,.014),.094,0x253a42,bright,.006);
   q.rod(pt(0,0,.021),pt(d,0,.021),.043,line,bright,.005);
   const count=round(d/2.7);
   for(let i=0;i<count;i++){
    const u=d*(i+.5)/count;
    for(const side of [1,-1])q.rod(pt(u+.094,0,.026),pt(u-.079,.13*side,.026),.053,line,bright,.004)
   }
  }
 }
 const mat=new T.ShaderMaterial({uniforms:{signs:{value:card}},vertexShader:vert,
  fragmentShader:frag,side:T.DoubleSide,toneMapped:false});
 const item=q.mesh(mat);
 item.name='Stair flights · '+w+' / '+f;
 return {item,cut,free(){item.removeFromParent();item.geometry.dispose();mat.dispose();card.dispose()}}
}
function make(ctx){
 const g=new T.Group(),parts=new Map();
 g.name='Walkthrough · stair flights';g.visible=false;ctx.scene.add(g);
 let stamp=-1;
 function update(t,opt){
  const q=ctx.walk?.room||ctx.actorRoom;
  const show=q&&opt.towers&&t<clock[q.w].fail;
  g.visible=!!show;
  if(!show){
   if(parts.size){for(const p of parts.values())p.free();parts.clear();stamp=-1}
   return
  }
  const {w,f,z}=q,hit=t>=clock[w].at;
  g.position.y=w===2?U.windowExterior.shift(z+1,U.sway?.offsets(t,opt)):0;
  const key=w*256+f*2+(hit?1:0);
  if(key===stamp)return;
  stamp=key;
  const live=new Set();
  for(let k=f-2;k<=f+1;k++){
   if(!flights(w,k).length)continue;
   const cut=hit&&flights(w,k).some(r=>r.cut);
   const id=w*256+k*2+(cut?1:0);
   live.add(id);
   if(!parts.has(id)){
    const p=mesh(w,k,cut);parts.set(id,p);g.add(p.item)
   }
  }
  for(const [id,p]of parts)if(!live.has(id)){p.free();parts.delete(id)}
 }
 return {update,layer:g}
}
U.stairWalk={make,prepare,flights,land,outside,clearLanding,move,start,tag,disabled,slots}
})(SiteStudy);
