/* Floor plan overlays use the site axes. Texture rows start on plan north,
   including WTC 2, whose stair coordinates are rotated relative to WTC 1. */
((U)=>{
'use strict';
const {T,H,clock,escapeRoutes:R,fireData:F,openings:O}=U;
const {min,max,abs,floor}=Math;
const allowed=(w,f,t)=>w<3&&f>=(w===1?92:78)&&t>=clock[w].at&&t<clock[w].fail;
function layer(scene){
 const group=new T.Group();scene.add(group);
 const N=INTERIOR.n,tex=new Map();
 function texture(a){
  if(tex.has(a))return tex.get(a);
  const v=new T.DataTexture(F.getField(a),N,N,T.RedFormat);
  v.minFilter=v.magFilter=T.LinearFilter;v.needsUpdate=true;tex.set(a,v);
  return v
 }
 const field=new T.Mesh(new T.PlaneGeometry(2*H,2*H),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{prev:{value:null},next:{value:null},weight:{value:0}},
  vertexShader:`varying vec2 st;void main(){
   st=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`uniform sampler2D prev,next;uniform float weight;varying vec2 st;
  void main(){
   float v=mix(texture2D(prev,st).r,texture2D(next,st).r,weight);
   if(v<.31)discard;
   vec3 c=mix(vec3(.77,.35,.136),vec3(.97,.25,.064),smoothstep(.42,.70,v));
   c=mix(c,vec3(1.,.78,.28),smoothstep(.78,1.,v));
   float iso=(1.-smoothstep(.001,.014,abs(v-.704)))*.52;
   gl_FragColor=vec4(mix(c,vec3(1.,.87,.55),iso),smoothstep(.31,.86,v)*.72);
  }`
 }));
 // The office slab is translucent. Blend above it, below people and pins.
 field.renderOrder=-1;group.add(field);
 function bars(opacity,limit){
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity,depthWrite:false}),limit);
  m.frustumCulled=false;group.add(m);m.count=0;return m
 }
 const gaps=bars(.91,840);
 const frames=bars(.54,1300),band=bars(.97,800),panes=bars(.225,400);
 const matrix=new T.Matrix4(),color=new T.Color();
 const gapsAt=new Map();
 function slice(w,b){
  const code=w*200+2*b;if(gapsAt.has(code))return gapsAt.get(code);
  const o=U.outlines[w],x=o.cx-(b-29.5)*o.p,points=o.outline,ends=[];
  for(let i=0;i<points.length;i++){
   const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length];
   if((x<ax)===(x<bx))continue;
   const y=ay+(by-ay)*(x-ax)/(bx-ax);
   ends.push(U.S.z[w][U.clock[w].entry]+(o.cy-y)*1.016/o.p)
  }
  ends.sort((a,b)=>a-b);gapsAt.set(code,ends);return ends
 }
 function box(m,w,s,b,z,width,depth,h,d,ink){
  if(m!==band&&s===U.clock[w].face){
   const a=slice(w,b),end=z+.5*h;
   let low=z-.5*h;
   for(let i=0;i+1<a.length;i+=2){
    if(a[i]>=end||a[i+1]<=low)continue;
    if(a[i]>low+.012)bar(m,w,s,b,(low+a[i])*.5,width,depth,a[i]-low,d,ink);
    low=a[i+1];
    if(low>=end)return
   }
   if(end>low+.012)bar(m,w,s,b,(low+end)*.5,width,depth,end-low,d,ink)
  }else bar(m,w,s,b,z,width,depth,h,d,ink)
 }
 function bar(m,w,s,b,z,width,depth,h,d,ink){
  const [x,y]=U.wall(w,s,(b-29.5)*1.016,z,d);
  matrix.makeScale(s%2?depth:width,s%2?width:depth,h);
  matrix.setPosition(x,y,z);const i=m.count++;
  m.setMatrixAt(i,matrix);m.setColorAt(i,color.set(ink))
 }
 let previous='';
 function update(c,t,wideShot){
  const {w,floor:f}=c;
  group.visible=!wideShot&&c.charts&&allowed(w,f,t)&&!c.subgrade;
  if(!group.visible)return;
  const at=R.height(w,f),h=min(4.2,f<107?R.height(w,f+1)-at:3.78);
  const q=F.fieldAt(w===1?'A':'C',f,t,true,false);
  field.visible=!!q.a;
  if(q.a){
   const u=field.material.uniforms;u.prev.value=texture(q.a);u.next.value=texture(q.b);u.weight.value=q.x;
   field.position.set(...R.centre[w].slice(0,2),at+.024)
  }
  const m=U.refuge.zone(w,f,t);
  const observation=w===1&&f===95&&t>=32400&&t<=32520;
  const key=[w,f,m.step,observation].join('/');
  if(key===previous)return;previous=key;
  gaps.count=frames.count=band.count=panes.count=0;
  const [cx,cy]=R.centre[w];
  for(const [x,y,sx,sy] of U.refuge.missing(w,f)){
   const i=gaps.count++;
   matrix.makeScale(sx,sy,.04);
   matrix.setPosition(cx+x,cy+y,at+.066);
   gaps.setMatrixAt(i,matrix);gaps.setColorAt(i,color.set(0x281e31))
  }
  for(let s=0;s<4;s++){
   const {fc,sm}=m.faces[s];
   for(let i=1;i<=58;i++){
    let fire=fc[i],smoke=sm[i];
    const inside=observation&&s===3&&i>=41&&i<=47;
    if(inside)fire=i===42?0:1;
    const hot=fire>=2&&fire<=4,fog=smoke===1;
    const accent=hot?0xff723b:fog?0x9499af:fire===1?0x60e7cf:smoke===2?0xb1b8c3:0x718c9a;
    box(frames,w,s,i-.5,at+h*.46,.139,.136,h*.92,0,0x93b1bb);
    if(i===58)box(frames,w,s,58.5,at+h*.46,.139,.136,h*.92,0,0x93b1bb);
    box(frames,w,s,i,at+.29,1.03,.215,.58,0,0x5d7d89);
    if(fire===0||hot||fog||smoke===2)box(panes,w,s,i,at+1.67,.82,.045,2.16,-.04,hot?0xfa672d:fog?0x1a2734:0x88b7cb);
    if(fire===1||hot||fog||smoke===2){
     box(band,w,s,i,at+.627,.855,.26,.10,-.082,accent);
     box(band,w,s,i,at+.082,.86,hot?1.26:.59,.09,hot?-.67:-.39,accent)
    }
    if(inside&&i!==42)box(band,w,s,i,at+h*.75,.90,.18,.095,-.12,0x8ef8d7)
   }
  }
  for(const z of [frames,band,panes,gaps]){
   z.instanceMatrix.needsUpdate=true;
   if(z.instanceColor)z.instanceColor.needsUpdate=true
  }
 }
 return update
}
U.windowView={allowed,layer}
})(SiteStudy);
