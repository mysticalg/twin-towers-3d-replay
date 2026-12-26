/* Sparse site-space daylight estimates. Each active grid has two adjacent
   instants. R,B describe changes in luminance and G,A the warm/cool shift.
   The lookup places no geometry, adds no opacity and needs no video files. */
((U)=>{
'use strict';
const {T,clamp}=U;
function makeDaylight(uniforms){
 let source=window.DAYLIGHT;
 // The hosted viewer may arrive on a completely different part of the day.
 // Use neutral texture bindings until the South lighting table is available.
 let loading=false,retry=0,attempts=0;
 function fetchDaylight(t){
  if(loading||performance.now()<retry||typeof document==='undefined'||attempts>=3)return;
  const s=U.player?.state;
  if(!s||document.documentElement.dataset.ready!=='yes')return;
  const lead=s.playing?Math.max(24,s.speed*22):24;
  if(t< -3.51-(s.reverse?24:lead)||t>16.96+(s.reverse?lead:24))return;
  const script=document.createElement('script');
  script.src='data/DAYLIGHT.js';script.async=true;
  ++attempts;loading=true;
  script.onload=()=>{loading=false;script.remove();U.player.request()};
  script.onerror=()=>{
   loading=false;script.remove();retry=performance.now()+6500;
   if(attempts<3)setTimeout(()=>U.player.request(),7000);
   else U.ui?.toast('Cloud light table unavailable · using base lighting')
  };
  document.head.appendChild(script)
 }
 const unit=(u,name,value)=>u[name]={value};
 let toggle=unit(uniforms,'fieldBlend',0);
 const bytes=new Uint8Array(240000);
 const unpacked=new Uint8Array(300000);
 let marks=(source?.palette||[]).map(([a,b])=>(128+a)|((128+b)<<8));
 function inflate(frame,target,offset){
  const [n,b64]=frame;
  if(!n)return;
  let value=atob(b64),len=value.length;
  if(len>bytes.length||n>unpacked.length)throw Error('Invalid light table');
  for(let i=0;i<len;i++)bytes[i]=value.charCodeAt(i);
  const raw=U.inflate(bytes.subarray(0,len),unpacked.subarray(0,n));
  if(raw.length!==n)throw Error('Truncated light table');
  for(let j=0,p=offset;j<n;){
   const m=raw[j++];
   if(m<245){
    let val=marks[m];target[p]=val&255;target[p+1]=val>>>8;p+=4
   }else if(m<255)p+=4*(m-244);
   else{
    let v=0,shift=0,h=0;
    do{h=raw[j++];v|=(h&127)<<shift;shift+=7}while(h>=128);
    p+=4*v
   }
  }
 }
 const neutral=new T.Data3DTexture(new Uint8Array([128,128,128,128]),1,1,1);
 neutral.needsUpdate=true;
 function stage(key,index){
  const shift=uniforms['position'+key]||unit(uniforms,'position'+key,new T.Vector4(0,0,0,-1));
  const map=uniforms['light'+key]||unit(uniforms,'light'+key,neutral);
  const size=uniforms['size'+key]||unit(uniforms,'size'+key,new T.Vector3());
  const table=source?.grids[index];
  if(!table)return ()=>{};
  const {base,h,dim,start,dt,data}=table;
  let [nx,ny,nz]=dim;
  const count=nx*ny*nz;
  size.value.set(1/(h*nx),1/(h*ny),1/(h*nz));
  shift.value.set(base[0]-.5*h,base[1]-.5*h,base[2]-.5*h,-1);
  let last=-8,tex=null,rgba=null;
  return function sample(t){
   let s=(t-start)/dt;
   if(s<0||s>=data.length-1||!Number.isFinite(s)){
    shift.value.w=-1;
    if(tex&&(s< -300||s>data.length+300)){
     tex.dispose();map.value=neutral;tex=null;rgba=null;last=-8
    }
    return
   }
   let i=Math.floor(s);
   if(!tex){
    rgba=new Uint8Array(count*4);
    tex=new T.Data3DTexture(rgba,nx,ny,nz);
    tex.type=T.UnsignedByteType;tex.format=T.RGBAFormat;
    tex.minFilter=tex.magFilter=T.LinearFilter;
    tex.wrapS=tex.wrapT=tex.wrapR=T.ClampToEdgeWrapping;
    tex.generateMipmaps=false;
    map.value=tex
   }
   if(i!==last){
    // Compact parallel pages let a seek or reverse require only one upload.
    rgba.fill(128);
    inflate(data[i],rgba,0);inflate(data[i+1],rgba,2);
    tex.needsUpdate=true;last=i
   }
   shift.value.w=clamp(s-i)
  }
 }
 const levels=['Broad','Bank','Detail'];
 let fields=levels.map(stage);
 return (t,opt)=>{
  const active=U.inflate&&opt.daylight!==false&&opt.puffs&&opt.smoke&&opt.clouds;
  if(!source&&active){
   if(window.DAYLIGHT){
    source=window.DAYLIGHT;
    marks=source.palette.map(([a,b])=>(128+a)|((128+b)<<8));
    fields=levels.map(stage)
   }else fetchDaylight(t)
  }
  let on=source&&active;
  if(!on||t<=-3.51||t>16.96){
   if(t<-22||t>40)for(let f of fields)f(t);
   toggle.value=0;return
  }
  toggle.value=1.;
  for(let f of fields)f(t)
 }
}
const daylightShader=`
uniform highp sampler3D lightBroad,lightBank,lightDetail;
uniform vec4 positionBroad,positionBank,positionDetail;
uniform vec3 sizeBroad,sizeBank,sizeDetail;
uniform float fieldBlend;
vec2 inField(highp sampler3D grid,vec4 p,vec3 scale,vec3 world){
 if(p.w<0.)return vec2(0.);
 vec3 coord=(world-p.xyz)*scale;
 if(any(lessThan(coord,vec3(0.)))||any(greaterThan(coord,vec3(1.))))return vec2(0.);
 vec4 b=textureLod(grid,coord,0.)-128./255.;
 return mix(b.rg,b.ba,p.w);
}
vec4 applyDaylight(vec4 sum,vec3 meanPos,float hot){
 if(fieldBlend<.001||sum.a<.32)return sum;
 vec2 adj=inField(lightBroad,positionBroad,sizeBroad,meanPos);
 adj+=inField(lightBank,positionBank,sizeBank,meanPos);
 adj+=inField(lightDetail,positionDetail,sizeDetail,meanPos);
 vec3 value=sum.rgb/sum.a;
 float y=dot(value,vec3(.254,.663,.083));
 // A correction cannot paint onto clear sky, exposed cladding or flames.
 // Taper both extremes to retain local structure at the shadow and highlight.
 float k=smoothstep(.39,.96,sum.a)*(1.-smoothstep(.025,.19,hot));
 k*=smoothstep(160.,237.,meanPos.z);
 float gain=mix(.76,1.,smoothstep(.063,.275,y));
 if(adj.x<0.)gain*=clamp((y-.052)/max(.001,-adj.x),.0,1.);
 if(adj.x>0.)gain*=clamp((1.047-y)/max(.001,adj.x),.0,1.);
 vec3 change=vec3(clamp(adj.x,-.414,.369))*gain;
 change+=vec3(.46,-.064,-.54)*clamp(adj.y,-.112,.126)*.37;
 vec3 adjusted=value+fieldBlend*k*change;
 float lum=dot(adjusted,vec3(.254,.663,.083));
 float tone=mix(-.048,.067,smoothstep(.24,.71,lum));
 float soften=k*smoothstep(.017,.09,abs(adj.x)+abs(adj.y));
 vec3 neutral=vec3(lum)+tone*vec3(.47,-.114,-.53);
 sum.rgb=sum.a*max(vec3(.024),mix(adjusted,neutral,.42*soften));
 return sum;
}`;
U.makeDaylight=makeDaylight;U.daylightShader=daylightShader
})(SiteStudy);
