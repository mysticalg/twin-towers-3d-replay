/* Orthographic inspection of the Replay steel. Rendering and camera state are
   independent. Reuse this exact lens for matched plates in offline exports. */
((U)=>{
'use strict';
const {T,S,V,Y,up,rad,coreSections:A}=U;
const wire=(pts,col,opacity=1)=>{
 const b=new T.BufferGeometry();
 b.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const m=new T.LineBasicMaterial({color:col,transparent:true,opacity,depthWrite:false});
 const mesh=new T.LineSegments(b,m);mesh.frustumCulled=false;return mesh
};
function create(canvas,renderer=null){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-50,50,50,-50,.1,3200);
 renderer=renderer||new T.WebGLRenderer({canvas,antialias:true,alpha:false,stencil:false,powerPreference:'low-power'});
 renderer.setClearColor(0x0b1d27);camera.up.set(0,0,1);
 const shared={Sun:{value:new V(.48,-.51,.72).normalize()},Air:{value:new V(.11,.18,.23)}};
 const ctx={scene,camera,renderer,shared,sectionStudio:true};
 const sets=[null,A.create(ctx,1),A.create(ctx,2)];
 const fine=U.southSpan.frameBatch(ctx,1200,'Selected members',sets[1].mesh.material);
 const coreScreen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:'varying vec2 v;void main(){float m=clamp(1.-1.57*distance(v,vec2(.44,.54)),0.,1.);gl_FragColor=vec4(mix(vec3(.024,.062,.089),vec3(.093,.191,.23),m*.93),1.);}'
 }));
 coreScreen.frustumCulled=false;coreScreen.renderOrder=-80;scene.add(coreScreen);
 let ratio=1,width=1,height=1;
 // Use Replay’s existing footprint, deposit and perimeter wall rather
 // than drawing a second interpretation of the surroundings.
 const context=[null,null,null];
 function site(w,t,active){
  for(const k of [1,2]){
   const h=k===w&&active&&U.groundStudy?U.groundStudy.mixTime(k,t+U.clock[k].fail):0;
   if(h&&!context[k]){
    const material=new T.ShaderMaterial({
     side:T.DoubleSide,toneMapped:false,vertexShader:`
      attribute vec3 albedo;
      attribute vec4 mark;
      varying vec3 c;
      void main(){
       vec3 d=normalize(mat3(modelMatrix)*normal);
       float v=.45+.52*abs(dot(d,normalize(vec3(.65,-.4,.69))));
       vec3 rgb=mix(vec3(.08,.153,.176),vec3(.43,.63,.67),dot(albedo,vec3(.21,.72,.07)));
       c=(mark.x<29.5?.63:1.)*v*rgb;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'
    });
    context[k]=U.groundStudy.heap(k,(batch,name)=>{
     const mesh=batch.mesh(material);
     mesh.name=name;mesh.visible=false;scene.add(mesh);return mesh
    })
   }
   if(context[k])for(const m of context[k]){
    m.visible=h>0;if(h)m.scale.z=Math.max(.0001,h)
   }
  }
 }
 const guides=[null];
 for(const w of [1,2]){
  const [x,y]=S.centre[w],H=U.H,points=[],cage=[],axes=[],seats=[];
  const outline=(set,h,a,b)=>{for(const k of [-1,1])set.push(x-a,y+b*k,h,x+a,y+b*k,h,x+a*k,y-b,h,x+a*k,y+b,h)};
  for(let n=1;n<=110;n++){
   const h=S.z[w][n];outline(n%5?cage:seats,h,H,H);
   if(n%5===0)outline(axes,h,w===1?20:12.7,w===1?12.7:20)
  }
  for(let a of [-1,1])for(let b of [-1,1])seats.push(x+a*H,y+b*H,0,x+a*H,y+b*H,S.roof[w]);
  for(let i=-80;i<=80;i+=5)points.push(x+i,y-80,0,x+i,y+80,0,x+80,y+i,0,x-80,y+i,0);
  const meta={floor:wire(points,0x6392a5,.26),cage:wire(cage,0x7698a5,.14),seats:wire(seats,0x7fabb4,.39),axis:wire(axes,0x89c3b8,.33)};
  guides.push(meta);scene.add(...Object.values(meta));
 }
 const guide=wire(new Float32Array(6*520),0x84ead5,.58);
 guide.geometry.setDrawRange(0,0);scene.add(guide);
 function resize(x,y,dpr=1){
  width=Math.max(1,x);height=Math.max(1,y);ratio=width/height;
  renderer.setPixelRatio(dpr);renderer.setSize(width,height,false)
 }
 function look([x,y,z,az,el,span]){
  const a=az*rad,b=el*rad;
  camera.left=-ratio*span*.5;camera.right=-camera.left;
  camera.bottom=-span*.5;camera.top=-camera.bottom;
  camera.position.set(x+920*Math.sin(a)*Math.cos(b),y+920*Math.cos(a)*Math.cos(b),z+920*Math.sin(b));
  camera.lookAt(x,y,z);camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 }
 function project(p){
  if(!p)return null;
  const a=new V(...p).project(camera);
  return [(1+a.x)*.5*width,(1-a.y)*.5*height,a.z]
 }
 let current=null;
 function draw(w,t,o,cam){
  const fit=o.fit!=null,[x,y]=S.centre[w];
  const opts={...o};
  const column=opts.column||0,selected=opts.selected||'';
  const late=!o.buried&&w===1&&!fit&&opts.standing!==false&&t>A.onset(1);
  for(const j of [1,2]){
   if(j!==w)sets[j].reset();
   const g=guides[j],on=j===w&&opts.cage!==false&&!o.solo;
   g.cage.visible=g.seats.visible=on&&!o.buried;g.axis.visible=on&&!!o.axis;
   g.floor.visible=on&&cam[2]<cam[5]*.71
  }
  site(w,t,o.context&&!o.solo);
  const states=sets[w].draw(t,opts);
  let focus=states.focus;
  if(!focus&&column&&states.plan.index[column])focus=A.follows(states,column,cameraTargetHeight(cam,opts));

  fine.start();
  if(late&&Spire.tops[column]&&!selected){
   const strands=Spire.strands(U.beams,column,t*30,states.railState);
   // End the highlight at the same seat as the moving post. Below
   // this joint the individually drawn lengths carry their own colour.
   const pro=Spire.profile(U.beams,column);
   let n=pro.length;
   while(n&&pro[n-1][0]<A.foundation.cut-.002)n--;
   strands[strands.length-1].splice(strands.at(-1).length-(pro.length-n));
   for(const nodes of strands)for(let i=1;i<nodes.length;i++)fine.member(nodes[i-1],nodes[i],.68,.76,[.47,.97,.84],Y);
   if(o.tip)focus=strands[0][0]
  }
  fine.finish();
  const buf=guide.geometry.getAttribute('position');
  let n=0;
  function dashed(a,b,num){
   for(let j=0;j<num;j++){
    const v=j/num,u=(j+.54)/num;
    for(const t of [v,u])buf.setXYZ(n++,...a.map((x,i)=>x+(b[i]-x)*t))
   }
  }
  const chosen=A.byName.get(selected);let low=null,high=null;
  if(chosen&&chosen.tower===w){
   const joint=A.samples.filter(s=>A.sampleOn(s,selected));
   const p=[x+chosen.east_m,y+chosen.north_m];
   low=[...p,Math.min(...joint.map(k=>k.model_low_m))];
   high=[...p,Math.max(...joint.map(k=>k.model_high_m))];
   if(fit&&o.fit<.99){
    dashed(low,high,18);
    for(const z of [low[2],high[2]]){
     dashed([p[0]-.81,p[1],z],[p[0]+.81,p[1],z],6);
     dashed([p[0],p[1]-.81,z],[p[0],p[1]+.81,z],6)
    }
    if(states.legs){
     dashed(low,states.legs[0].a,12);dashed(high,states.legs.at(-1).b,12)
    }
   }
  }
  if(o.reference){
   const {id,z,from}=o.reference;
   const axis=states.plan.index[id];
   if(axis){
    const point=[axis.x,axis.y,z];
    if(from)dashed(point,from,31);
    for(const [a,b]of [[-2,0],[0,2]])dashed([point[0]+a,point[1]+b,z],[point[0]-a,point[1]-b,z],14)
   }
  }
  if(n){buf.clearUpdateRanges();buf.addUpdateRange(0,3*n);buf.needsUpdate=true}
  guide.geometry.setDrawRange(0,n);
  if(o.track&&focus)cam=[focus[0],focus[1],focus[2],...cam.slice(3)];
  look(cam);
  renderer.render(scene,camera);
  current={w,t,states,cam,selected,focus,low,high,weld:states.weld,project,plan:states.plan};
  return current
 }
 function cameraTargetHeight(cam,o){return o.zRef??cam[2]}
 return {ctx,sets,camera,renderer,scene,resize,draw,look,project,get current(){return current}}
}
U.coreLens={create};
})(SiteStudy);
