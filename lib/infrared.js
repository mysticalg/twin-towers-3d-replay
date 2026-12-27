/* Infraspection 5 and 6. The coloured wall insert is a registered sample
   of the display palette. It never feeds the floor temperatures or fire field. */
((U)=>{
'use strict';
const {T,hm,clamp}=U;
const rayView=name=>name==='irRay'||name==='irEnd';
const isInfraView=name=>rayView(name)||name==='irLow'||name==='irVent'||name==='irBand'||name==='irNorth'||name==='irSouth'||name==='irAngle'||name==='irContext';
function irClock(id,n){
 const c=INFRA.clips[id];if(!c)return '';
 let k=0;while(k<c.turns.length&&n>=c.turns[k])k++;
 return hm(c.first+k)
}
function irWindow(t){
 const clips=U.recordings;
 return clips&&t>=clips.R3154.start-.5/clips.R3154.rate&&t<=clips.R3155.end+.5/clips.R3155.rate
}
function drawIR(c,n,g,w,h){
 let k=INFRA.clips[c.id],r=k?.point[n];if(!r||w<20||h<20)return;
 const sx=w/c.width,sy=h/c.height,[u,v,a,b,grade]=r;
 g.save();
 g.beginPath();g.rect(178*sx,3*sy,495*sx,471*sy);g.clip();
 if(grade){
  // Each line evaluated at this frame, kept short to avoid extrapolating up the facade.
  let l=Math.min(98*sy,h*.21),yy=v*sy;
  for(let j=5;j+1<r.length;j+=2){
   let px=r[j]*sx,slope=r[j+1]*sx/sy;
   g.beginPath();g.moveTo(px-slope*l,yy-l);g.lineTo(px+slope*l,yy+l);
   g.strokeStyle=j===5?'#89eed4ce':'#d9e8f884';g.setLineDash([4,4]);g.lineWidth=1.3;g.stroke();g.setLineDash([])
  }
 }
 let x=u*sx,y=v*sy;
 let rx=Math.max(8,a*sx*.68+3),ry=Math.max(6,b*sy*.77+3);
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI);
 g.lineWidth=3.2;g.strokeStyle='#101a27bb';g.stroke();
 g.lineWidth=1.5;g.strokeStyle='#ffdf88';g.stroke();
 for(let [bx,by,key] of (k.tracks[n]||[])){
  // Rebase the trail to the current frame position of the patch so a camera
  // pan is absent from the short relative paths. The centre is the raw point.
  g.beginPath();g.moveTo(sx*bx,sy*by);
  for(let i=n-1;i>=n-7;i--){
   let p=k.point[i];if(!p)break;
   let q=k.tracks[i]?.find(a=>a[2]===key);if(!q)continue;
   g.lineTo(sx*(q[0]+u-p[0]),sy*(q[1]+v-p[1]))
  }
  g.strokeStyle='#93f3ef';g.lineWidth=1.15;g.stroke();
  g.beginPath();g.arc(sx*bx,sy*by,clamp(5*sx,3.2,7.5),0,2*Math.PI);g.stroke()
 }
 g.restore()
}
function beam(p,q,colour,radius=0.32){
 const start=new T.Vector3(...p),axis=new T.Vector3(...q).sub(start),distance=axis.length();
 const n=Math.ceil(distance/(radius*15)),step=distance/n;
 const mat=new T.MeshBasicMaterial({color:colour,toneMapped:false});
 const lines=new T.InstancedMesh(new T.CylinderGeometry(radius,radius,.68*step,10),mat,n);
 lines.frustumCulled=false;
 const spin=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
 for(let j=0;j<n;j++){
  let loc=start.clone().addScaledVector(axis,(j+.51)*step);
  lines.setMatrixAt(j,new T.Matrix4().compose(loc,spin,new T.Vector3(1,1,1)))
 }
 return lines
}
function showRays(group){
 let p=INFRA.patch,guide=new T.Group();
 group.add(guide);
 guide.add(beam(p,INFRA.loc,0x64decb,.24));
 const rows=INFRA.rays.map((r,i)=>{
  let branch=new T.Group();guide.add(branch);
  branch.add(beam(p,r.end,i===1?0xed8263:0xffbd44,.28));
  if(r.face!=='miss'){
   let terminal=new T.Mesh(new T.SphereGeometry(.59,24,12),new T.MeshBasicMaterial({color:0xffbc3a,toneMapped:false}));
   terminal.position.set(...r.end);branch.add(terminal)
  }
  return branch
 });
 return (mode,k)=>{
  guide.visible=mode;
  if(mode)rows.forEach((el,i)=>{el.visible=k===i})
 }
}
function makeInfra(ctx){
 const group=new T.Group();ctx.scene.add(group);group.visible=false;
 const swap=showRays(group),project=U.thermalMesh(ctx,group),vent=U.vent(group);
 const staticNorth=new T.Group();group.add(staticNorth);
 const [x,y,z]=INFRA.patch,[a,b,c,d,n,m]=INFRA.skinExtent;
 const tex=new T.DataTexture(Uint8Array.from(atob(INFRA.skin),b=>b.charCodeAt(0)),n,m,T.RGBAFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 function add(w,h,offset,Y,Z,mat,order){
  let geom=new T.PlaneGeometry(w,h);geom.rotateX(Math.PI/2);geom.rotateZ(Math.PI/2);
  let mesh=new T.Mesh(geom,mat);
  mesh.position.set(x+offset,Y,Z);mesh.renderOrder=order;
  staticNorth.add(mesh)
 }
 // Vertical sensitivity across alternative fits. Lateral width is illustrative.
 let band=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 st;
 void main(){
  vec2 k=min(st,1.-st)/max(fwidth(st),vec2(.00001));
  float stroke=1.-smoothstep(.45,1.65,min(k.x,k.y));
  float a=st.y*15.-st.x*7.;
  float line=(1.-smoothstep(.01,.12,abs(fract(a)-.5)))*(1.-smoothstep(.09,.42,fwidth(a)));
  gl_FragColor=vec4(mix(vec3(.048,.17,.25),vec3(.52,.97,.91),stroke+.64*line),.24+.22*line+.62*stroke);
 }`});
 add(17.4,INFRA.top-INFRA.bottom,.28,y,(INFRA.bottom+INFRA.top)/2,band,35);
 add(b-a,d-c,.32,(a+b)/2,(c+d)/2,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}),36);
 return (t,o)=>{
  const player=U.player;
  const on=isInfraView(player?.state.camera)||player?.compare?.current?.anchor==='I';
  let camera=player?.state.camera,ray=rayView(camera),s=U.irNow(t);
  let shouldFace=ctx.camera.position.x>x||ctx.camera.position.y>IRGUIDE.spot[1];
  group.visible=!!(on&&irWindow(t)&&o.towers&&o.thermal&&shouldFace&&!ctx.deckCut);
  ctx.irOn=group.visible;
  const observe=s&&o.irProject&&!ray,reference=!observe;
  const south=s?.kind?s.south:camera==='irVent'||camera==='irSouth';
  staticNorth.visible=!!(ctx.camera.position.x>x&&!south&&(reference||s?.kind===1&&!o.irBoost));
  staticNorth.children[1].visible=reference;
  vent(!!(!ray&&south&&ctx.camera.position.y>IRGUIDE.spot[1]&&(reference||s?.vent)),reference);
  project(s,group.visible&&observe);
  swap(ray,clamp(Math.round(o.rayAngle),0,2))
 }
}
const irReadout=(id,n)=>id==='R3154'?INFRA.readings.find(([a,b])=>n>=a&&n<=b):null;
Object.assign(U,{makeInfra,rayView,irReadout,isInfraView,irWindow,irClock,drawIR})
})(SiteStudy);
