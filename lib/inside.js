/* Eye-level inspection. Fixed to a storey. The camera is free to cross
   reference walls and does not imply a traversable route. */
((U)=>{
'use strict';
const {S,H,clamp,mn,mx,mix,sin,cos,rad,mod,clock}=U;
const $=id=>document.getElementById(id);
const {getField,temperature,fieldAt}=U.fireData;
const span=H*2;
// Pick a cool vantage with a direct view toward a strong region of the
// selected chart. This is only a view selection, not a fire locator.
function sight(w,q){
 let pick=w===2?[17,3,6,3,58]:[-7,17,99,3,58];
 if(!q.a)return pick;
 const sample=(x,y)=>Math.max(0,temperature(q,.5+x/span,.5-y/span)/255);
 let score=-1e6;
 const edge=(x,y)=>mx(Math.abs(x),Math.abs(y));
 const core=(x,y)=>Math.abs(x)<(w===2?14.85:22.35)&&Math.abs(y)<(w===2?22.35:14.85);
 for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
  const x=i*3.85,y=j*3.85;
  if(core(x,y)||sample(x,y)>.615)continue;
  for(let k=0;k<32;k++){
   let a=k*11.25,b=sin(a*rad),c=cos(a*rad),px=x+12*b,py=y+12*c;
   if(edge(px,py)>31.6||core(px,py)||core(x+3*b,y+3*c)||core(x+6*b,y+6*c)||core(x+9*b,y+9*c))continue;
   let heat=0,contrast=0,clear=0;
   for(let m=-2;m<=2;m++){
    let dx=x+m*c*2.5,dy=y-m*b*2.5;
    const v=(t)=>edge(dx+t*b,dy+t*c)<=30.85?sample(dx+t*b,dy+t*c):0;
    let front=mx(v(8),v(11),v(14),v(17)),near=mx(v(2.5),v(4.5));
    heat+=mx(0,front-.52)*(m===0?2:1);
    clear+=mx(0,near-.51);
    contrast+=Math.abs(front-near)
   }
   let weight=heat*3.5-clear*5+contrast*.156-(edge(px,py)-16)*.024-1.8*sample(x,y)-.08*Math.abs(edge(x,y)-21);
   if(weight>score){score=weight;pick=[x,y,a,3.3,57]}
  }
 }
 return pick
}
function roomView(player,paint){
 const {app}=player;
 let root=document.createElement('div');
 root.id='fiInRoom';root.hidden=true;
 root.innerHTML=`<div id="fiRoomMap"><div><span>Plan N ↑</span><span id="fiLook"></span></div><canvas id="fiInset" width="404" height="404" aria-label="Floor position. Select a point to move the camera."></canvas>
 <div id="fiMove"><button data-step="-1 0" title="Move left (A)" aria-label="Move left">←</button><button data-step="0 1" title="Move forward (W)" aria-label="Move forward">↑</button><button data-step="0 -1" title="Move back (S)" aria-label="Move back">↓</button><button data-step="1 0" title="Move right (D)" aria-label="Move right">→</button></div></div><span id="fiInteriorStatus"></span>`;
 $('fiBody').append(root);
 let map=$('fiInset'),ctx=map.getContext('2d'),under=document.createElement('canvas');
 under.width=under.height=404;
 let x=0,y=0,a=0,e=0,fov=58,w,fl,key='',mapKey='',dirKey='',hasHeat=false;
 function atLevel(t,opts){
  let h=1.56;
  if(opts?.motion&&t>=clock[w].at&&U.bending){
   let B=U.bending,sh=B.pair(opts.c,fl,t,opts.blend);
   if(sh.any){
    let lo=B.read(sh.a,x,y,0),hi=B.read(sh.b,x,y,0)+S.z[w][fl+1]-S.z[w][fl];
    h=lo+clamp(hi-lo-1.10,.24,1.56)
   }
  }
  let d=9.35,b=sin(rad*a),c=cos(rad*a),p=cos(e*rad);
  let [X,Y]=S.centre[w],z=S.z[w][fl],r=app.view.dims;
  const wide=mx(1,1.02*r[1]/r[0]);
  const view=[X+x+d*b*p,Y+y+d*c*p,z+h-d*sin(e*rad),a+180,e,2*d*Math.tan(.5*fov*rad)/wide,fov];
  let now=app.view.view;
  if(now.some((v,i)=>Math.abs(v-view[i])>1e-6))app.view.set(view)
 }
 function update(){
  x=clamp(x,-29.55,29.55);y=clamp(y,-29.55,29.55);
  a=mod(a,360);e=clamp(e,-78,78);fov=clamp(fov,22,81);
  player.request()
 }
 function adjust(dx,dy,pan){
  if(pan){move(-dx*.029,dy*.029);return}
  a-=dx*.146*fov/55;e-=dy*.123*fov/55;update()
 }
 function zoom(k){fov*=k;update()}
 function move(dx,dy){
  let b=sin(rad*a),c=cos(rad*a);
  x+=c*dx+b*dy;y+=c*dy-b*dx;
  update()
 }
 function nav(event){
  let k=event.key.toLowerCase();
  if(event.altKey||event.ctrlKey||event.metaKey||event.target.matches('input,select,textarea'))return false;
  let d={w:[0,1],s:[0,-1],a:[-1,0],d:[1,0]}[k];
  if(!d)return false;
  move(...d.map(n=>n*(event.shiftKey?1.6:.68)));return true
 }
 for(let b of root.querySelectorAll('[data-step]'))b.onclick=()=>move(...b.dataset.step.split(' ').map(Number));
 map.onclick=ev=>{
  let r=map.getBoundingClientRect(),u=(ev.clientX-r.left)/r.width,v=(ev.clientY-r.top)/r.height;
  let X=(u-.5)*span,Y=(.5-v)*span;
  if(ev.shiftKey)a=Math.atan2(X-x,Y-y)/rad;else{x=X;y=Y}
  update()
 };
 function load(id,n,q,initial=null){
  w=id;fl=n;key='';mapKey='';dirKey='';
  let custom=(initial||'').split(',').map(Number);
  [x,y,a,e,fov]=custom.length===5&&custom.every(Number.isFinite)?custom:sight(w,q);
  player.camera('custom');update();atLevel()
 }
 function draw(q,t,opts){
  atLevel(t,opts);
  let k=[q.c,fl,q.label,Math.round(q.x*240),opts.plan,opts.cores,opts.impact,opts.gas].join('/');
  if(k!==mapKey){
   mapKey=k;dirKey=key='';
   paint(under,q,t);
   hasHeat=false;
   if(q.a&&opts.gas){
    let a=getField(q.a),b=getField(q.b);
    for(let i=0;i<a.length;i++)if(mix(a[i],b[i],q.x)>=170){hasHeat=true;break}
   }
  }
  let status=!q.a?'First fire chart at +15 min':!opts.gas?'Fire chart hidden':!hasHeat?'No hot zone on this chart':opts.example?'Illustrative flames · mapped from hot gas':'Floor colours · simulated gas';
  if(status!==key){key=status;$('fiInteriorStatus').textContent=status}
  const [ww,hh]=app.view.dims,k2=[x,y,a,e,fov,ww,hh].join('/');
  if(dirKey===k2)return;
  dirKey=k2;
  ctx.drawImage(under,0,0);
  ctx.save();ctx.translate(404*(.5+x/span),404*(.5-y/span));ctx.rotate(a*rad);
  let r=115,angle=Math.atan(ww/hh*Math.tan(.5*fov*rad));
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,-Math.PI/2-angle,-Math.PI/2+angle);
  ctx.closePath();ctx.lineWidth=4;ctx.strokeStyle='#112832';ctx.stroke();
  ctx.fillStyle='#f3fff45c';ctx.fill();ctx.lineWidth=2.1;ctx.strokeStyle='white';ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,12,0,2*Math.PI);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#102632';ctx.stroke();ctx.restore();
  $('fiLook').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(a/45)%8]+' '+String(Math.round(a)%360).padStart(3,'0')+'°'
 }
 return {load,adjust,zoom,nav,draw,toggle(show){root.hidden=!show},save(){return [x,y,a,e,fov].map(v=>+v.toFixed(4)).join(',')}}
}
/* Layout walls are fine guides through the volume. They give an outline
   without hiding the whole floor behind layers of translucent white. */
function roomMaterial(ctx,glass=false,category=null){
 const {chart0,chart1,chartK,chartGlow,chartOrigin,ts,roomBend}=ctx.shared;
 const structural=category!==null;
 return new U.T.ShaderMaterial({
  uniforms:{chart0,chart1,chartK,chartGlow,chartOrigin,ts,roomBend,category:{value:structural?new U.T.Color(category):new U.T.Color(0x182e32)},glass:{value:glass?1:0},support:{value:structural?1:0}},
  vertexShader:`
   varying vec3 local;
   varying vec3 world;
   varying vec3 norm;
   uniform sampler2D roomBend;
   uniform vec2 chartOrigin;
   uniform float support;
   varying float validDeck;
   void main(){
    local=position;
    norm=normal;
    vec4 w=modelMatrix*vec4(position,1.);
    vec4 bend=texture2D(roomBend,(.5+128.*(.5+(w.xy-chartOrigin)*vec2(.015710207,-.015710207)))/129.);
    validDeck=bend.b;
    if(support<.5)w.z+=mix(bend.r,bend.g,clamp(position.z/1.35,0.,1.));
    world=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
   }
  `,
  fragmentShader:`
   precision highp float;
   uniform sampler2D chart0,chart1;
   uniform float chartK,chartGlow,ts,glass,support;
   uniform vec2 chartOrigin;
   uniform vec3 category;
   varying vec3 local,world,norm;
   varying float validDeck;
   float sampleField(vec2 uv){return mix(texture2D(chart0,uv).r,texture2D(chart1,uv).r,chartK);}
   void main(){
    if(support<.5&&validDeck<.5)discard;
    float h=clamp(local.z/1.35,0.,1.);
    vec3 p=world-vec3(chartOrigin,0.);
    vec2 uv=.5+p.xy*vec2(.0157102,-.0157102);
    float b=sampleField(uv);
    float light=chartGlow*smoothstep(.31,.90,b)*(.94+.054*sin(ts*6.45+local.z*1.9));
    vec3 tint=vec3(.82,.34,.09)*light;
    if(support>.5){
     float a=abs(norm.y)>.45?.45:.59;
     vec3 col=category*vec3(.75,.81,.88)*a+vec3(.046,.062,.071);
     col+=tint*(.66+.29*norm.x);
     gl_FragColor=vec4(col,1.);
    }else{
     float line=max(1.-smoothstep(.012,.026,abs(h-.10)),.68*smoothstep(.968,.99,h));
     float base=1.-smoothstep(.1,.125,h);
     vec3 col=mix(vec3(.113,.197,.231),vec3(.285,.404,.441),h)+tint;
     col+=vec3(.28,.31,.341)*line;
     float a=(.062+line*.49+base*.51)*(1.-glass*.49);
     gl_FragColor=vec4(col,a);
    }
   }`,
  depthWrite:structural,transparent:!structural,side:U.T.DoubleSide,forceSinglePass:true
 })
}
U.roomMaterial=roomMaterial;U.roomView=roomView;
})(SiteStudy);
