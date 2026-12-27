/* WTC 7 • site metres, local clock seconds. Source coordinates and timings
   are kept in SEVEN, independently of the illustrative geometry. */
((U)=>{
'use strict';
const {T,Batch,clamp,smooth,mix,mn,mx,sin,cos,abs,random,gen,E7,C1}=U;
const {z,maps,names,drop}=SEVEN;
const corners=[[80.6,187.2],[-19.2,188.8],[-5.2,144],[70.2,142.6]];
const sides={N:[0,1],E:[3,0],S:[2,3],W:[1,2]};
const size=f=>{let [i,j]=sides[f];return Math.hypot(corners[i][0]-corners[j][0],corners[i][1]-corners[j][1])};
function point(f,u,h,d=0){
 let [i,j]=sides[f],a=corners[i],b=corners[j],s=d/size(f);
 return [mix(a[0],b[0],u)+s*(b[1]-a[1]),mix(a[1],b[1],u)-s*(b[0]-a[0]),h]
}
const indexOfFace={N:0,E:1,W:2,S:3};
const modules={
 N:[.019,.033,...Array.from({length:63},(_,j)=>.058+(j+.5)*.884/63),.967,.981],
 E:[.032,.063,...Array.from({length:12},(_,j)=>.125+j*.75/11),.937,.968],
 W:[.027,.058,...Array.from({length:11},(_,j)=>.119+j*.65/10),.828,.857,.911,.945],
 S:Array.from({length:51},(_,j)=>.026+.948*j/50)
};
const delta=(a,b)=>(b[1]-a[1])/(b[0]-a[0]);
const slope=drop.map((v,i)=>{
 if(!i)return 0;if(i===drop.length-1)return delta(drop[i-1],v);
 let a=drop[i-1],b=drop[i+1],l=delta(a,v),r=delta(v,b);
 if(l*r<=0)return 0;
 let wl=2*(b[0]-v[0])+v[0]-a[0],wr=b[0]-v[0]+2*(v[0]-a[0]);
 return (wl+wr)/(wl/l+wr/r)
});
const last=drop[drop.length-1];
// Local monotone Hermite interpolation of the vector-plot points.
// The tail is extrapolated under increasing occlusion, never a measured track.
function down(t){
 if(t<=0)return 0;
 if(t>=last[0]){let q=t-last[0];return mn(216,last[1]+slope[slope.length-1]*q+2.7*q*q)}
 let j=0;while(drop[j+1][0]<t)j++;
 let a=drop[j],b=drop[j+1],d=b[0]-a[0],u=(t-a[0])/d;
 return mix(a[1],b[1],u*u*(3-2*u))+d*u*(1-u)*((1-u)*slope[j]-u*slope[j+1])
}
// The penthouse is a separate, jointed roof structure. These are
// illustrative controls for the changing outline, relative to the east rim.
const eastKeys=[
 [0,0,0,0,0],[.48,.11,.16,.03,0],[.89,.48,.87,.25,0],
 [1.17,1.23,1.86,.70,.06],[1.39,2.06,3.27,1.39,.16],
 [1.59,4.51,5.01,2.36,.33],[1.78,6.82,7.03,3.31,.52],
 [1.97,9.7,10.13,4.46,.96],[2.19,13.9,13.96,6.07,2.45],
 [2.38,18.3,18.5,9.21,4.61],[2.64,25.67,25.6,15.2,10.9],[2.8,33,34,30,25]
];
function east(t){return U.hermite(clamp(t,0,2.8),eastKeys)}
function shape(t){
 let dt=t-E7;
 return {dt,d:down(dt-6.9),fold:east(dt),split:smooth(.38,1.75,dt),kink:smooth(6.9,10.55,dt),eastGone:dt>2.3,
  west:14*Math.pow(clamp((dt-7.04)/2.99),2.4),screen:15.3*Math.pow(clamp((dt-6.9)/2.54),2.04)}
}
// Retain both charts labelled 15:55. When both cover a cell, show the
// later figure's classification and preserve the alternatives for inspection.
const chartList={};
for(let f of ['E','N','W']){
 let groups=[];
 for(let m of maps.filter(m=>m.face===f)){
  let p=groups[groups.length-1];
  if(p&&p.at===m.at)p.charts.push(m);else groups.push({at:m.at,charts:[m]})
 }
 chartList[f]=groups
}
function cell(m,l,k){
 if(!m)return '?';let val='?';
 for(let c of m.charts){
  let r=c.rows[l-c.first]?.[k];
  if(r&&r!=='?')val=r
 }
 return val
}
function between(f,t){
 let a=chartList[f],b=a.findIndex(x=>x.at>t);
 if(b===-1)b=a.length;
 let i=mx(0,b-1),j=mn(a.length-1,b),l=a[i],r=a[j];
 let k=i===j?0:smooth(l.at,r.at,t),w=smooth(l.at-360,l.at,t)*(1-smooth(r.at+180,r.at+900,t));
 return {l,r,k,w}
}
const levels={'?':[0,0,0,0],'.':[0,0,0,1],O:[1,0,0,1],S:[1,.23,0,1],F:[1,.67,0,1],X:[1,.98,1,1],L:[0,0,0,0]};
function stateAt(f,l,k,v){
 let a=levels[cell(v.l,l,k)],b=levels[cell(v.r,l,k)],u=v.k,w=v.w;
 return [mix(a[0],b[0],u)*w,mix(a[1],b[1],u)*w,mix(a[2],b[2],u)*w]
}
// Additional timed photographic ranges. A smooth time window represents
// uncertainty and motion between images. No invented timestamp for the
// short jet near 13-54B, whose precise time is unresolved.
const sightings=[
 ['W',22,16,16,43380,43800,44250,44990,.5,238],
 ['W',29,11,16,44260,44850,45110,46060,.81,240],
 ['N',11,35,42,61220,61743,61940,62446,.45,282],
 ['N',11,35,46,62000,62385,62446,62455,.62,284],
 ['N',13,51,55,61170,61620,62120,62449,.28,284]
];
function glimpse(f,l,k,t){
 let heat=0;
 for(let a of sightings)if(a[0]===f&&l===a[1]&&k>=a[2]&&k<=a[3])heat=mx(heat,a[8]*U.pulse(t,a[4],a[5],a[6],a[7]));
 return heat
}
function damage(f,l,u){
 for(let [b,v] of SEVEN.damage[f]?.[l-1]||[])if(u<=b)return v;
 return '?'
}
function faceTag(f,l,i,u,type){
 let k=indexOfFace[f],a=damage(f,l,u);
 return [type,k*100+l,i,({Y:1,O:2,R:3})[a]||0]
}
function building(){
 let b=new Batch(),rnd=gen(72291);
 for(let f of 'NESW'){
  let w=size(f),p=(x,h,d=0)=>point(f,d<-.25?mix(-d*1.36/w,1+d*1.36/w,x):x,h,d),nx=modules[f].length;
  function sheet(a,c,h,j,d,co,t){b.face(p(a,h,d),p(c,h,d),p(c,j,d),p(a,j,d),co,t)}
  // Recessed backing and shallow floor edges behind the cladding.
  for(let l=1;l<=47;l++){
   let bot=z[l],top=z[l+1],dy=top-bot;
   let lo=l<4?bot+.17:bot+.75,hi=l<4?top-.19:bot+2.82;
   let mech=(l===5&&(f==='S'||f==='N'))||(l===6&&f==='S')||((l===22||l===23)&&(f==='S'||f==='W'));
   let tone=f==='S'||f==='N'?0xbb9b90:0xb49382;
   let tracks=modules[f],half=(f==='N'?.884/126:f==='S'?.0091:.0136);
   // Multiple horizontal spans are needed for a real bend across the parapet.
   for(let i=0;i<14;i++){
    let a=i/14,c=(i+1)/14,t=[0,0,0,0];
    sheet(a,c,bot,top,-2.31,0x272527,t);
    b.face(p(a,bot,-2.63),p(c,bot,-2.63),p(c,bot,-.41),p(a,bot,-.41),0x5d554c,t);
    sheet(a,c,bot,bot+.24,-.39,0x726860,t)
   }
   for(let i=0;i<nx;i++){
    let u=tracks[i],a=i?(tracks[i-1]+u)/2:0,c=i===nx-1?1:(tracks[i+1]+u)/2;
    let louver=mech||f==='N'&&l>=46&&u>.306&&u<.706;
    let ww=louver?.5*(c-a):half*(l<4?1.04:.946);
    let s=louver?a:mx(a,u-ww),e=louver?c:mn(c,u+ww);

    let tag=faceTag(f,l,i,u,1),window=faceTag(f,l,i,u,louver?3:2);
    let base=louver&&l>=46?l===46?177.72:bot:louver?bot+.26:lo;
    let head=louver&&l>=46?l===46?top:183.55:louver?top-.21:hi;
    if(base>bot)sheet(a,c,bot,base,0,tone,tag);
    if(head<top)sheet(a,c,head,top,0,tone,tag);
    if(s>a+.00002)sheet(a,s,base,head,0,tone,tag);
    if(c>e+.00002)sheet(e,c,base,head,0,tone,tag);
    let v=.91+rnd()*.14+.036*sin(l);
    let tint=[.382*v,.457*v,.525*v];
    sheet(s,e,base,head,-.066,louver?0x374751:tint,window);
    if(!louver){
     sheet(s-.0001,s+.0007,base,head,.011,0x827e76,tag);
     b.face(p(s,base,-.107),p(e,base,-.107),p(e,base,.024),p(s,base,.024),0xb6ac98,tag);
     if(tag[3]>1&&rnd()<.46){
      b.rod(p(s,bot,-.73),p(e,top,-.48),.083,0x989289,[0,0,0,0]);
      if(rnd()<.45)b.rod(p(s,bot,-.73),p(s+.007,top,-.28),.175,0x71685f,[0,0,0,0])
     }
    }
   }
   if(f==='N'&&l>=46){
    for(let x of [.306,.706])sheet(x-.0028,x+.0028,l===46?177.72:bot,l===47?183.55:top,.042,0xb8a897,[1,l,1,0])
   }
  }
  for(let i=0;i<28;i++){
   let a=i/28,c=(i+1)/28,t=[1,48,0,0];
   sheet(a,c,186,187.30,0,0xbda392,t);
   sheet(a,c,186,187.30,-.36,0x8c8379,t);
   b.face(p(a,187.3),p(c,187.3),p(c,187.3,-.36),p(a,187.3,-.36),0xcdc8ba,t)
  }
 }
 // A lit roof around the penthouse, with an inset well visible as it folds.
 for(let i=0;i<29;i++){
  let u=i/29,v=(i+1)/29;
  let a=point('N',u,186),c=point('N',v,186),d=point('S',1-v,186),e=point('S',1-u,186);
  b.face(a,c,d,e,0x817b71,[4,0,0,0])
 }
 b.box(60.95,170.52,181.05,24.4,20.2,.24,0x232121,[0,0,0,0]);
 for(let i=0;i<9;i++)b.box(49.36+i*2.77,170.6,183.8,.16,20.22,.24,0x443933,[11,0,0,0]);
 function structure(x0,x1,y0,y1,h,tag,n){
  let w=(x1-x0)/n,l=[tag,0,0,0],metal=0x686a6a;
  for(let j=0;j<n;j++){
   let x=x0+j*w;
   b.face([x,y1,186],[x,y1,h],[x+w,y1,h],[x+w,y1,186],metal,l);
   b.face([x,y0,186],[x+w,y0,186],[x+w,y0,h],[x,y0,h],0x777a79,l);
   b.face([x,y0,h],[x+w,y0,h],[x+w,y1,h],[x,y1,h],0x938c81,l);
   b.box(x+w*.5,y1,h-.22,w,.34,.42,0x292a2e,l);
   b.box(x+w*.5,y0,h-.22,w,.28,.42,0x403b35,l);
   for(let y of [y0,y1])b.box(x,y,(h+186)*.5,.133,.16,h-186,0x4f5253,l)
  }
  for(let x of [x0,x1]){
   b.box(x,(y0+y1)*.5,(186+h)*.5,.21,y1-y0,h-186,metal,l);
   b.box(x,(y0+y1)*.5,h-.18,.29,y1-y0,.34,0x302d2b,l)
  }
 }
 structure(48.45,74.20,160.0,180.60,195.26,5,12);
 structure(-2.2,20.5,162.9,175.3,193.35,6,10);
 for(let y of [162.97,175.3]){
  for(let j=0;j<14;j++){
   let x=20.50+j*2,t=[7,0,0,0];
   b.box(x+1,y,189.6,2.004,.26,6.98,0x626567,t);
   b.box(x,y,189.6,.143,.50,7.11,0x4a4849,t);
   b.box(x+1,y,193.12,2.014,.48,.19,0x343030,t)
  }
 }
 for(let j=0;j<5;j++){
  let x=23.23+4.87*j,t=[7,0,0,0];
  b.box(x,170.53,188.46,4.55,7,4.77,0x706961,t);
  b.tube([x,170.8,190.7],[x,170.8,192.55],2.13,1.86,0x8c8781,t,12);
  b.tube([x,170.8,192.55],[x,170.8,192.56],1.6,1.6,0x423b34,t,12)
 }
 for(let i=0;i<5;i++)b.box(2+i*1.38,174,194.11,.087,.087,1.53+rnd()*1.8,0x434244,[6,0,0,0]);
 for(let [d,x,y,r] of [[3.4,47,175, .39],[8.3,46.5,163,.72]]){
  b.box(x,y,192.36,r,.22,r*1.44,0x57504c,[9,d,0,0])
 }
 for(let side of ['S','W']){
  const west=side==='W',x=west?-5.2-21*14/44.8:13,y=west?165:144-1.4*(13+5.2)/75.4;
  const u=west?[-.3125,1]:[1,-1.4/75.4],v=west?[-1,-.3125]:[-1.4/75.4,-1];
  const part=(k,h,d,l,r,t,col)=>b.cuboid([x+k*u[0]+d*v[0],y+k*u[1]+d*v[1],h],
    [u[0]*l,u[1]*l,0],[v[0]*r,v[1]*r,0],[0,0,t],col,[19,0,0,0]);
  part(0,1.68,-1.76,6.4,.12,3.45,0x172430);
  part(0,3.32,.19,6.9,3.6,.31,0x625053);
  part(0,3.51,.26,7.1,3.9,.12,0xa38473);
  part(0,3.14,1.31,5.78,.12,.1,0xffe4b4);
  part(0,.017,-.37,6.1,2.82,.062,0x89857a);
  for(let q of [-1,1]){
   part(2.91*q,1.61,-.46,.22,2.7,3.22,0x624c49);
   part(2.74*q,1.61,.75,.14,.19,3.22,0xa78f75);
   part(2.69*q,1.46,.53,.11,.34,2.9,0x38444e);
   part(2.57*q,1.11,.75,.052,.08,.9,0xe8c88c);
   part(3.59*q,1.7,.33,1.16,.15,3.4,0x514447)
  }
 }
 return b
}

const motion=`
uniform vec4 fold;
uniform float dt,down,kink,splitRoof,westFall,screenFall;
vec3 moved(vec3 p,vec4 m){
 float tag=m.x;
 if(tag==5.){
  float d=clamp((74.2-p.x)/25.75,0.,1.);
  float a=mix(fold.x,fold.y,min(d/.40,1.));
  float b=mix(fold.y,fold.w,max(0.,(d-.40)/.60));
  b+=sin(3.14159*clamp((d-.40)/.60,0.,1.))*(fold.z-.5*(fold.y+fold.w));
  float dist=d<.4?a:b;
  float back=smoothstep(169.5,178.0,p.y);
  float lean=splitRoof*max(0.,p.z-186.)/9.26;
  dist+=mix(-1.02,.13,back)*splitRoof*(1.-smoothstep(.35,.47,d));
  p.x+=lean*(d-.40)*1.72;
  p.y-=lean*mix(.42,1.28,back);
  p.z-=max(0.,dist);
 }else if(tag==6.){
  p.z-=westFall*(1.22-.018*p.x);p.y-=.20*westFall;
 }else if(tag==7.){
  float u=clamp((p.x-20.5)/27.95,0.,1.);
  float w=smoothstep(1.9,2.98,dt)*smoothstep(.89,.95,u)*step(173.,p.y);
  p.z-=mix(westFall,screenFall,u)+w*10.;p.y-=w*2.9+.18*screenFall*u;
 }else if(tag==9.){
  float q=clamp(dt-m.y,0.,6.51);
  p.z-=4.8*q*q;
  p.x+=.84*q;
  p.y+=3.2*q;
 }
 float east=clamp((p.x-49.8)/30.8,0.,1.);
 float height=smoothstep(0.,190.,p.z+2.);
 float hinge=max(0.,1.-abs(p.x-49.8)/10.3);
 float bend=(.3+.7*height)*kink;
 p.y+=bend*(3.07*east-1.08*hinge);
 p.x-=bend*(.52+1.5*east);
 p.z-=bend*(.58*east+.65*hinge);
 p.y+=.0202*down*height;
 p.x-=.0156*down*height;
 // A model for the visible breakup only. The obscured bottom is clipped.
 if(dt>11.94){
  float elapsed=clamp(dt-11.94,0.,2.91);
  float breakup=elapsed*elapsed*height;
  float tilt=clamp((p.x-44.)/30.,-1.,1.);
  float panel=tag>=1.&&tag<=3.&&m.y<48.?floor(m.z/7.):0.;
  float slip=fract(panel*.61803)*.77;
  p.z-=breakup*(.44+1.23*max(0.,tilt)+slip);
  p.xy+=breakup*vec2(.46*tilt-.34*slip,.67*tilt+.28*slip);
 }
 p.z-=down;
 return p;
}
`;
const effects=`
uniform float dt,shatter,smudge,activeFire,showPieces;
uniform sampler2D windowCodes;
float noise7(vec2 u){
 vec2 i=floor(u),v=fract(u);v=v*v*(3.-2.*v);
 return mix(mix(hash(i),hash(i+vec2(1,0)),v.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),v.x),v.y);
}
`;
const appearance=`
 if(W.z<0.)discard;
 if(id!=19.&&L.z<3.18&&((abs(L.x-13.)<2.87&&L.y<146.5)||(abs(L.y-165.)<2.87&&L.x< -7.8)))discard;
 if(id==19.&&amDay<1.)lamps=.26;
 float address7=floor(M.y+.5),sideID=floor(address7*.01+.00001),floorNum=mod(address7,100.);
 float eastWindow=step(49.8,L.x)*step(186.,L.y);
 float idSeed=hash(floor(M.zy+.5));
 if(id==9.&&(dt<M.y||dt>M.y+6.5||showPieces<.5))discard;
 if((id==5.&&dt>2.94)||(id==11.&&dt>1.05)||(id==7.&&dt>10.55)||(id==6.&&dt>10.74))discard;
 if(id==4.&&L.x>48.8&&L.x<73.02&&L.y>160.65&&L.y<180.47&&dt>.41)discard;
 if(id==1.||id==2.||id==3.){
  if(sideID<.5&&id==1.)c=mix(c,vec3(.61,.672,.67),.61);
  if(sideID<.5&&id==2.)c+=vec3(.064,.059,.022);
  float out7=0.;
  // Separate a light ground-dust tint from marks above individual
  // openings. M.z is a window slot, independent of the live fire field.
  c=mix(c,vec3(.53,.52,.48),.16*smudge*(1.-smoothstep(8.,42.,L.z)));
  if(id==1.&&floorNum>=7.&&floorNum<=13.&&sideID<2.5){
   vec4 soil=texture2D(markField,vec2((M.z+.5+68.*sideID)/272.,(224.5+floorNum)/256.));
   float dy=L.z-(24.528+3.8755*(floorNum-7.));
   float fuzz=noise7(vec2((L.x+L.y)*4.3,L.z*2.67));
   float cap=smoothstep(2.67,2.91,dy)*(.99-.31*smoothstep(3.02,3.93,dy));
   float foot=1.-smoothstep(.04,.48+.44*fuzz,dy);
   float axisU=sideID<.5?dot(L.xy-vec2(80.6,187.2),vec2(-.99987,.01603)):
    dot(L.xy-vec2(-19.2,188.8),vec2(.29827,-.95448));
   float sizeU=sideID<.5?99.813:46.9366;
   float offset=abs(axisU-sizeU*(soil.r+soil.a/255.));
   float lateral=1.-smoothstep(.40+.26*fuzz,1.06+.21*fuzz,offset);
   float spread=mix(.14,1.,lateral);
   black+=max(soil.g*cap,soil.b*foot)*(.81+.19*fuzz)*spread;
  }
  if(M.w>.5&&shatter>0.){
   float severity=M.w+noise7(L.xz*.62+L.y*.72)*.9;
   if(shatter>.35+idSeed*.38){
    if((id==2.||id==3.)&&(M.w>1.5||idSeed<.82))out7=1.;
    if(id==1.&&((severity>3.15&&idSeed<.84)||(M.w>1.5&&idSeed<.47)))discard;
    black+=shatter*clamp(severity*.108,0.,.43);
   }
  }
  if(id==1.){
   c*=1.-.115*wire(L.z,1.94,.015)-.087*wire(L.x+L.y,1.41,.011);
   c*=.95+.046*idSeed+.026*hash(floor(36.*L.xz+L.y*23.));
  }
  if(id==2.){
   c+=vec3(.055,.068,.076)*pow(1.-abs(dot(n,v)),2.);
   if(amDay<1.){
     vec2 desk=vec2(floor(M.z*.31)+53.*sideID,floorNum);
     unitWarm=hash(desk-11.);
     lamps=.65*smoothstep(.77-amShift*.4,.79-amShift*.4,hash(desk));
    }
    float rim=.14*wire(L.x+L.y,1.414,.014);
   c*=1.-rim;
   vec4 code=vec4(0.);
   if(floorNum>=6.&&floorNum<=29.&&sideID<2.5)
    code=texture2D(windowCodes,vec2((M.z+.5)/67.,(floorNum-5.5+sideID*24.)/72.));
   out7=max(out7,code.r);
   if(sideID<.5&&dt>0.){
    // Only the two first openings have individual onset labels. The rest
    // indicate regions and time intervals from the visual chronology.
    if(floorNum==40.&&(abs(M.z-10.)<.25||abs(M.z-12.)<.25)&&dt>.59)out7=1.;
    if(floorNum>=40.&&floorNum<=45.&&M.z>=4.&&M.z<=18.&&dt>1.85+idSeed*3.11&&idSeed<.22)out7=1.;
    if(floorNum>=28.&&M.z>52.&&M.z<61.&&dt>7.93+idSeed*.9+abs(42.-floorNum)*.10&&idSeed<.33)out7=1.;
    if(eastWindow>.5&&floorNum>=46.)c+=vec3(.44,.499,.49)*smoothstep(1.42,2.32,dt)*(.42+.57*idSeed);
    float lightZ=166.5-13.5*(dt-2.);
    float taper=smoothstep(1.84,2.21,dt)*(1.-smoothstep(4.62,5.17,dt));
    vec2 diff=vec2((L.x-63.2)/4.88,(L.z-lightZ)/10.3);
    c*=1.+.235*taper*exp(-dot(diff,diff));
   }
   if(out7>.998&&code.g<.015)discard;
   black+=(1.-black)*out7*.82;
   if(code.g>.002&&activeFire>.5){
    float zeta=(L.z+L.x*.07+L.y*.02);
    vec2 a=vec2((L.x+L.y)*1.63+idSeed,zeta*.98-ts*2.65);
    float q=.58*noise7(a)+.32*noise7(a*2.8)+.10*noise7(a*6.4);
    float fireValue=code.g*(.48+q*1.21)*smoothstep(.135,.58,q);
    heat+=fireValue;
   }
  }
  if(id==3.)c*=.835+.265*wire(L.z,.19,.22)-.185*wire(L.x+L.y,1.36,.072);
 }
 if(id==5.||id==6.||id==7.)c*=.93+.089*wire(L.z,.24,.22)-.076*wire(L.x,1.16,.034);
 if(dt>11.)black+=.16*smoothstep(11.,14.,dt);
 if(dt>6.9&&id!=9.)n=normalize(cross(dFdx(W),dFdy(W)));
`;
function makeSeven(ctx){
 const pixels=new Uint8Array(67*72*4),tx=new T.DataTexture(pixels,67,72,T.RGBAFormat,T.UnsignedByteType);
 tx.magFilter=tx.minFilter=T.NearestFilter;tx.needsUpdate=true;
 const mat=U.shader(ctx,'SEVEN',{site:new T.Vector2(30.7,166),dt:0,down:0,kink:0,fold:new T.Vector4(),splitRoof:0,westFall:0,screenFall:0,
   shatter:0,smudge:0,activeFire:0,showPieces:0,windowCodes:tx});
 mat.vertexShader=mat.vertexShader.replace('void main(){',motion+'void main(){').replace('vec3 p=position;vec3 n=normal;','vec3 p=moved(position,mark);vec3 n=normal;');
 mat.fragmentShader=mat.fragmentShader.replace('void main(){',effects+'void main(){').replace('// tower envelope and physical cut planes',appearance);
 const body=building().mesh(mat);body.frustumCulled=false;body.name='7 WTC · exterior and roof structures';
 const p=new Batch(),rng=gen(771428);
 for(let i=0;i<465;i++){
  let u=rng(),v=rng(),x=mix(-10,73,u)+4*(rng()-.5),y=139+53*v;
  let h=1+15*(1-.59*abs(u-.5)-.7*abs(v-.5))*rng();
  let a=(.5-rng())*.89,l=rng()*9+2,k=rng()*6+2;
  let u0=[cos(a)*l,sin(a)*l,rng()*3-1.5],v0=[-sin(a)*k,cos(a)*k,rng()*2-1];
  p.cuboid([x,y,h*.43],u0,v0,[.65,0,h],[0x8f8379,0x908d85,0x76706c,0x716c6a][i%4],[28,0,0,0]);
  if(i%4===0)p.rod([x,y,h*.7],[x+4*cos(a),y+2*sin(a),h+5*rng()],.36,0x554943,[28,0,0,0])
 }
 const pile=p.mesh(U.shader(ctx,'ENVIRONMENT'));pile.name='7 WTC · illustrative footprint after obscuration';
 ctx.scene.add(body,pile);
 let lastKey='';
 function mapAt(t,enabled){
  let key=enabled&&t>=43380&&t<62455?Math.floor(t*2):0;
  if(key===lastKey)return;
  pixels.fill(0);
  if(key){
   for(let f of ['E','N','W']){
    let v=between(f,key*.5);
    for(let l=6;l<=29;l++)for(let k=0;k<names[f].length;k++){
     let i=4*((l-6+24*indexOfFace[f])*67+k),a=l<=15&&v.w?stateAt(f,l,k,v):[0,0,0];
     let q=glimpse(f,l,k,key*.5);if(q>0){a[0]=mx(a[0],mn(1,3*q));a[1]=mx(a[1],q)}
     pixels[i]=Math.round(a[0]*255);pixels[i+1]=Math.round(a[1]*255);pixels[i+2]=Math.round(a[2]*255);pixels[i+3]=255
    }
   }
  }
  tx.needsUpdate=true;lastKey=key
 }
 return (time,o)=>{
  let dt=time-E7,vis=o.seven&&!o.isolate;
  pile.visible=vis&&dt>10.4;
  if(pile.visible)pile.scale.z=smooth(10.4,17.5,dt);
  body.visible=vis&&dt<15.58;
  if(!body.visible)return;
  let a=shape(time),m=mat.uniforms;
  m.dt.value=dt;m.down.value=a.d;m.fold.value.set(...a.fold);m.kink.value=a.kink;m.splitRoof.value=a.split;
  m.westFall.value=a.west;m.screenFall.value=a.screen;
  m.shatter.value=o.sevenDamage?smooth(C1+8,C1+16,time):0;
  m.smudge.value=o.sevenDamage?smooth(C1+12,C1+62,time):0;
  m.activeFire.value=(o.fires&&o.sevenFires)?1:0;m.showPieces.value=o.debris?1:0;
  mapAt(time,o.sevenFires)
 }
}
U.sevenStudy={corners,z,point,size,modules,down,east,shape,between,cell,stateAt,chartList,sightings,glimpse,damage,last};
U.makeSeven=makeSeven
})(SiteStudy);
