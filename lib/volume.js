/* Depth-tested two-scale volumetric renderer for a deterministic time field.
   Density channels represent optical appearance, not chemical composition or mass. */
((U)=>{
'use strict';
const {T,S,N,B,V,Q,H,A1,A2,C1,C2,START,END,clock,P,Z,mn,mx,abs,cos,sin,exp,rad,tau,mod,clamp,mix,smooth,pulse,color,random,gen,getTick,curve,hermite,hm,signed,faceNames,outward,left,plots,wall,bayPosition,floorAt,paramFlight,approach,pose,place,move,bands,front,baseQuality}=U;
const fsq=`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const primitiveVS=`
attribute vec4 part;
attribute vec4 layer;
attribute vec4 tint;
varying vec3 local;
varying vec4 matter;
uniform vec2 grid;
uniform float side;
void main(){
 float k=layer.z;
 vec2 cell=vec2(mod(k,grid.x),floor(k/grid.x));
 vec2 p=part.xy+position.xy*part.zw;
 local=vec3(position.xy,layer.x);
 vec2 p1=clamp(p,vec2(0.),vec2(side));
 local.xy=(p1-part.xy)/part.zw;
 matter=tint;
 gl_Position=vec4((cell+p1/side)*2./grid-1.,0.,1.);
}`;
const primitiveFS=`
varying vec3 local;
varying vec4 matter;
void main(){
 float s=max(0.,1.-dot(local,local));
 gl_FragColor=matter*s*s;
}`;
const lattice=`
precision highp float;
precision highp sampler3D;
uniform vec3 Sun;
float sq(float v){return v*v;}
vec4 atlas(sampler2D img,vec3 coord,vec3 g){
 vec3 s=clamp(coord-.5,0.,g.x-1.001);
 vec2 k=vec2(floor(s.z),floor(s.z)+1.);
 vec2 ll=vec2(mod(k.x,g.y),floor(k.x/g.y));
 vec2 hh=vec2(mod(k.y,g.y),floor(k.y/g.y));
 vec2 uv=(s.xy+.5)/g.x;
 return mix(texture2D(img,(ll+uv)/g.yz),texture2D(img,(hh+uv)/g.yz),fract(s.z));
}
float thick(vec4 m){return dot(m,vec4(1.,1.15,.88,.93));}
`;
const lightFS=lattice+`
uniform vec3 g;
uniform vec3 spacing;
uniform sampler2D scatter;
uniform float byteMode;
float mass(vec3 p){
 if(max(max(p.x,p.y),p.z)>=g.x-.15||min(min(p.x,p.y),p.z)<=.15)return 0.;
 return thick(atlas(scatter,p,g));
}
void main(){
 vec2 k=floor(gl_FragCoord.xy/g.x);
 vec3 p=vec3(mod(gl_FragCoord.xy,g.x),dot(k,vec2(1.,g.y))+.5);
 vec4 m=texture2D(scatter,gl_FragCoord.xy/(g.x*g.yz));
 float q=thick(m);
 if(q<.0004){gl_FragColor=vec4(1.,1.,.5,1.);return;}
 float l=spacing.x;
 vec3 s=Sun*l/spacing;
 float m1=mass(p+s*1.0),m2=mass(p+s*2.3),m3=mass(p+s*4.3);
 float shadow=l*(.56*q+1.1*m1+1.54*m2+2.6*m3+4.3*mass(p+s*7.9)+7.3*mass(p+s*14.)+10.*mass(p+s*23.5));
 float sky=l*(q+2.*mass(p+vec3(0.,0.,1.85))+5.2*mass(p+vec3(0.,0.,5.15)));
 float contrast=clamp(.5+(q-m1)*l*1.32,0.,1.);
 gl_FragColor=vec4(exp(-.79*min(shadow,12.)),exp(-.52*min(12.,sky)),contrast,1.);
}`;
const rayFS=lattice+`
varying vec2 st;
uniform vec3 Air;
uniform float ts,camNear,camFar,stepScale,wallAir;
uniform sampler2D solidDepth,fieldA,fieldB,lightA,lightB;
uniform sampler3D clouds,windKnots,folds3D;
uniform vec4 windLow;
uniform vec3 windScale;
uniform vec3 sizesA,sizesB,lowA,lowB,lA,lB,origin;
uniform mat4 rayMatrix;
uniform vec4 motionTime;
uniform float clockA,clockB,impact,collapse;
uniform vec3 tornEdge;
uniform vec4 outlet[8];
uniform vec3 bankA,bankB;
uniform vec4 rollLamp[28];
uniform vec4 rollScale[28];
uniform vec3 upCrest;
uniform float clearDust;
uniform vec2 screen;
uniform vec3 viewAxis;
float hash(vec2 p){return fract(52.982*fract(.06711056*p.x+.00583715*p.y));}
vec2 entry(vec3 ro,vec3 rd,vec3 lo,vec3 side){
 vec3 a=(lo-ro)*rd,b=(lo+side-ro)*rd;
 vec3 x=min(a,b),y=max(a,b);
 return vec2(max(max(x.x,x.y),x.z),min(min(y.x,y.y),y.z));
}
vec4 sampleNoise(vec3 p){return textureLod(clouds,p/64.,0.);}
// The small field travels in the local frame of each moving head.
// Sun is rotated with that frame. No coordinates depend on the screen.
vec4 foldCell(vec3 p){return textureLod(folds3D,p/96.,0.)*2.-1.;}
vec4 scallop(vec3 q,float phase,vec3 light){
 const mat3 side=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
 vec3 drift=vec3(.37,.23,-.21)*phase;
 vec4 curl=foldCell(q*.39+drift);
 vec3 k=q+vec3(1.87*curl.r,1.11*curl.r,1.49*curl.r);
 vec3 branch=side*(k*2.33)+phase*vec3(.2,.66,.47);
 vec4 a=foldCell(k);
 vec4 b=foldCell(branch+vec3(-1.5,.7,1.3)*a.x);
 vec4 c=foldCell(branch.zxy*2.49+vec3(.67,-.5,.82)*(b.x+.57*a.x+phase));
 float h=a.x+.423*b.x+.182*c.x;
 float first=dot(a.yzw,light),second=dot(b.yzw,side*light);
 float micro=dot(c.yzw,(side*light).zxy);
 float slope=.178*first+.107*second+.052*micro;
 return vec4(.5*h,slope,.42*b.x+.56*c.x,.5*a.x);
}

vec3 eddy(vec3 p,vec3 raystep){
 // Periodic overlapping cells. Look ahead along the sunlight direction to shade each fold.
 // Rotate all three axes. The old transform had q.y = q.x + q.z,
 // stretching this octave into diagonal streaks at the rim.
 const mat3 turn=mat3(.36,.48,-.8,-.8,.6,.0,.48,.64,.6);
 vec3 q=turn*p,d=turn*raystep;
 vec2 c=sampleNoise(p).gr-.5;
 vec2 e=sampleNoise(q*2.27).gr-.5;
 vec2 g=sampleNoise(p.zxy*4.84).gr-.5;
 float mainR=c.x+.58*e.x+.285*g.x;
 float upperR=sampleNoise(p+raystep).g+.58*sampleNoise((q+d)*2.27).g+.285*sampleNoise((p.zxy+raystep.zxy)*4.84).g-.9325;
 return vec3(mainR,mainR-upperR,c.y+.66*e.y+.39*g.y);
}
// Finite differences along incident light on a three-scale cellular field.
vec4 bend(vec3 p,vec3 dx) {
 vec3 pp=p;
 vec3 uv=mat3(.36,.48,-.8,-.8,.6,.0,.48,.64,.6)*pp;
 vec3 dv=mat3(.36,.48,-.8,-.8,.6,.0,.48,.64,.6)*dx;
 vec4 a=sampleNoise(pp);
 vec4 b=sampleNoise(uv*2.46+vec3(11.5,-5.7,7.1));
 vec4 c=sampleNoise(pp.yzx*5.57);
 float shell=(a.g-.46)+.44*(b.g-.46)+.19*(c.g-.46);
 vec3 delta=vec3(a.g-sampleNoise(pp+dx).g,b.g-sampleNoise(uv*2.46+vec3(11.5,-5.7,7.1)+2.46*dv).g,
                 c.g-sampleNoise((pp.yzx+dx.yzx)*5.57).g);
 float trim=dot(delta,vec3(.93,.46,.22));
 return vec4(shell,trim,.47*(a.r-.5)+.26*(b.b-.5)+.19*(c.a-.5),a.g-.47);
}
float min3(vec3 p){return min(p.x,min(p.y,p.z));}
vec4 inGrid(bool nearCell,vec3 p,vec3 dim){
 vec4 res=vec4(0.);
 if(nearCell)res=atlas(fieldA,p,dim);
 else res=atlas(fieldB,p,dim);
 return res;
}
vec3 inLight(bool nearCell,vec3 p,vec3 dim){
 vec3 val=vec3(0.);
 if(nearCell)val=atlas(lightA,p,dim).xyz;
 else val=atlas(lightB,p,dim).xyz;
 return val;
}
// Walk the far, near and far intervals in order with a single shading loop.
// This keeps only one copy of the light and turbulence program in GPU code.
vec4 tracePath(vec3 ro,vec3 dir,vec2 a,vec2 b,float incA,float incB,float seed){
 bool through=a.x<a.y;
 bool closeUp=false;
 int stage=through?0:2,visits=0;
 vec3 pitch=sizesB,dims=lB;
 vec3 inc=dir/pitch,eye=(ro-lowB)/pitch;
 float scale=incB,now=b.x+seed*scale,end=through?min(a.x,b.y):b.y;
 vec4 accum=vec4(0.);
 float sunAngle=clamp(dot(dir,Sun),0.,1.);
 float rim=pow(sunAngle,3.)*.19;
 for(int sampleNo=0;sampleNo<min(933,int(934.+Sun.z));sampleNo++){
  if(accum.a>.989)break;
  if(now>end||visits>=310){
   if(stage==2)break;
   stage++;visits=0;
   closeUp=stage==1;
   pitch=closeUp?sizesA:sizesB;
   dims=closeUp?lA:lB;
   inc=dir/pitch;
   eye=(ro-(closeUp?lowA:lowB))/pitch;
   scale=closeUp?incA:incB;
   now=(closeUp?a.x:max(a.y,b.x))+seed*scale;
   end=closeUp?a.y:b.y;
   continue;
  }
  visits++;
  vec3 p=eye+inc*now;
  vec3 pos=ro+dir*now;
  // Backtrace the ray sample before both the coarse lookup and the
  // transported small-scale field. The same offsets apply from every view.
  if(windLow.w>.00001){
   vec3 cell=(pos-windLow.xyz)*windScale.xyz+.025;
   if(all(greaterThan(cell,vec3(.025)))&&all(lessThan(cell,vec3(.975)))){
    vec3 flow=textureLod(windKnots,cell,0.).rgb*windLow.w;
    // The sunlit folds rise away from the two walls while the
    // outer curtain continues to descend. This roll is local to
    // the first seconds of the South Tower collapse.
    float surge=ts-4649.;
    if(surge>0.&&surge<19.){
     float phase=smoothstep(0.,1.94,surge)*(1.-smoothstep(8.4,19.,surge));
     float ride=phase*(3.82*smoothstep(2.84,8.57,surge)-1.15);
     float se=smoothstep(78.,115.,-pos.y)*(1.-smoothstep(166.,246.,-pos.y));
     float skirt=smoothstep(185.,258.,pos.z)*(1.-smoothstep(312.,384.,pos.z));
     float side=smoothstep(9.,69.,pos.x)*(1.-smoothstep(142.,230.,pos.x));
     float fromWall=max(pos.x-98.6,-pos.y-135.7);
     flow+=vec3(4.2,-4.8,7.6)*ride*se*side*skirt*smoothstep(1.5,21.,fromWall);
    }
    // Fix the envelope and the street. Outside them the correction is
    // bounded by the distance to the closest surface. Never drag the
    // sources, impact fire or first metres of a jet across the facade.
    float gap;
    if(ts>20000.){
     vec3 late=abs(pos-vec3(30.7,165.7,97.7))-vec3(50.,23.1,97.7);
     gap=max(max(late.x,late.y),late.z);
    }else{
     vec3 delta1=abs(pos-vec3(0.,0.,208.5))-vec3(31.83,31.83,208.5);
     // The small returns have their own measured motion. Reduce the
    // second, coarser transport term through their common volume.
    float neBand=smoothstep(.5,1.34,surge)*(1.-smoothstep(6.4,8.2,surge))
      *smoothstep(-116.,-81.,pos.y)*smoothstep(39.,81.,pos.x)
      *smoothstep(221.,254.,pos.z)*(1.-smoothstep(321.,351.,pos.z));
    flow*=1.-.975*neBand;
    vec3 delta2=abs(pos-vec3(66.77,-103.88,207.6))-vec3(31.83,31.83,207.6);
     gap=min(max(max(delta1.x,delta1.y),delta1.z),max(max(delta2.x,delta2.y),delta2.z));
    }
    flow*=min(1.,.59*max(0.,min(gap,pos.z)-1.5)*inversesqrt(.00001+dot(flow,flow)));
    pos-=flow;
    p-=flow/pitch;
   }
  }
  vec4 base=inGrid(closeUp,p,dims);
  float boundary=min3(min(p,dims.x-p));
  float transition=closeUp?1.-smoothstep(.54,min(22.,67./max(max(sizesA.x,sizesA.y),sizesA.z)),boundary):0.;
  vec3 outer=(pos-lowB)/sizesB;
  if(transition>.001)base=mix(base,atlas(fieldB,outer,lB),transition);
  float bulk=thick(base);
  float jump=scale;
  if(!closeUp&&pos.z>325.)jump=mix(scale,min(3.36,scale),1.-smoothstep(200.,480.,length(pos.xy)));
  if(bulk<.0002){
   now+=scale*1.78;continue;
  }
  float halfCell=pitch.x;
  float coarse=closeUp?transition:1.;
  // The wind, illumination and displacement need to match on *both*
  // sides of the volume boundary, including when the camera crosses it.
  float localT=mix(1.18,1.93,coarse);
  // Motion-coherent coordinates for forming lobes, ambient drift and falling wakes.
  float hot=base.b/max(.001,bulk);
  float wind=base.g/max(.001,bulk);
  float a=clamp(hot+wind,0.,1.);
  vec3 shade=inLight(closeUp,p,dims);
  if(transition>.001)shade=mix(shade,atlas(lightB,outer,lB).xyz,transition);
  float drift=ts;
  float afterDay=smoothstep(6502.,6632.,ts);
  float inSeven=smoothstep(31148.,31158.,ts)*(1.-smoothstep(31188.,31237.,ts))*(1.-smoothstep(94.,242.,length(pos.xy-vec2(32.,167.))));
  float local=clamp(collapse,0.,72.);
  float rise=clamp(impact,0.,59.);
  float ribbed=smoothstep(2890.,3290.,impact)*(1.-smoothstep(3480.,3810.,impact))*
   smoothstep(3.45,6.65,collapse)*(1.-smoothstep(34.,56.,collapse));
  float bloat=mix(1.,2.23,1.-smoothstep(50.,280.,pos.z));
  float outerScale=mix(1.63,1.,smoothstep(305.,417.,pos.z));
  bloat*=mix(1.,outerScale,coarse);
  bloat=mix(bloat,1.09+.13*smoothstep(12.,22.,collapse),ribbed);
  // Sample neighbouring velocity fields independently. Mixing their coordinates
  // directly would stretch the detail into streaks when their clocks diverge.
  // Track the moving lobes over the parapet separately from the
  // thermally rising streams. Use common, reversible world-space clocks.
  vec3 loftWind=vec3(-6.2,8.48,2.24);
  vec3 airP=pos/bloat+loftWind*drift;
  vec3 rising=pos+vec3(-.74,.84,-6.76)*drift;
  // Slower upward movement where the east stream curls under the
  // overhang. Use a local clock to preserve the older plume above it.
  float turn=ts-4649.;
  float brake=smoothstep(-56.,-18.,turn)*(1.-smoothstep(6.,38.,turn));
  if(brake>.001){
   float lip=1.-smoothstep(32.,97.,length(pos-vec3(106.,-73.,359.)));
   rising-=vec3(.55,-.81,-1.65)*lip*brake*clamp(turn+4.,-12.,12.);
  }
  vec3 fallP=pos/bloat-vec3(1.48,-2.38,-11.34)*local;
  vec3 expP=pos-vec3(1.57,-1.23,5.11)*min(1.82,rise)-vec3(1.34,-2.16,14.96)*clamp(rise-1.82,0.,11.4)-vec3(2.45,-5.08,5.58)*max(0.,rise-13.22);
  if(afterDay>.0){
   // Integrate the change of speed instead of interpolating positions
   // accumulated since 08:41. The latter swept through thousands of metres
   // of noise when the long afternoon plume replaced the morning field.
   float dt=max(0.,ts-6502.),u=min(dt/130.,1.);
   float phase=130.*(u*u*u*(1.-.5*u))+max(dt-130.,0.);
   vec3 dayAir=vec3(-2.15,1.46,-1.58)*.66;
   airP+=pos*(1./1.58-1./bloat)*afterDay+(dayAir-loftWind)*phase;
   rising+=pos*(1./1.38-1.)*afterDay+(vec3(-.83,.92,-2.47)-vec3(-.74,.84,-6.76))*phase;
   fallP-=vec3(.61,-.48,.32)*dt;
  }
  vec3 stem=pos-vec3(1.56,-2.44,-1.33)*rise;
  float upright=clamp((1.-smoothstep(356.,418.,pos.z))*(1.-smoothstep(88.,198.,length(pos.xy-vec2(30.,-45.)))),0.,1.);
  float advect=clamp(1.66*wind,0.,1.);
  float ignition=smoothstep(0.,1.,hot+.69*(1.-advect)*(1.-smoothstep(26.,55.,rise)));
  vec3 originB=ts<1289.?vec3(0.,0.,355.):vec3(67.,-104.,302.);
  float hit=(1.-smoothstep(27.,52.,rise))*(1.-smoothstep(108.,232.,length((pos-originB-vec3(1.15,-2.54,6.)*min(26.,rise))*vec3(1.,1.,.61))));
  hit=smoothstep(.15,.68,rise)*max(hit,ignition*(1.-smoothstep(27.,52.,rise)));
  float cap=clamp(smoothstep(-12.,24.,pos.z-originB.z-4.*min(21.,rise))+.72*hot,0.,1.);
  float groundFlow=(1.-advect)*smoothstep(-.02,1.,collapse);
  vec4 nA=sampleNoise(airP*.066);
  float curlEdge=wallAir*smoothstep(334.,351.,pos.z)*(1.-smoothstep(392.,427.,pos.z))
   *smoothstep(23.,32.,pos.x)*(1.-smoothstep(55.,81.,pos.x))*(1.-smoothstep(34.,49.,abs(pos.y)));
  // Opposite transverse motion in the centre and at the exposed corner.
  float wrap=smoothstep(10.,19.,pos.y);
  vec3 inner=pos-vec3(1.04,1.945,3.12)*drift+vec3(0.,2.15*sin(.188*(drift-3425.)+.7),1.3*cos(.341*drift));
  vec3 outerRoll=pos-vec3(1.31,-5.94,2.36)*drift;
  // The edge curls against the updraft. Distort a moving volume with
  // a slower transverse wave so neighbouring clumps shear and change shape.
  if(curlEdge>.002){
   float a=.116*inner.z-.943*drift+.062*inner.y;
   float b=.149*inner.y+.824*drift-.06*inner.x;
   inner+=vec3(1.21*cos(b+a),1.82*sin(a),1.59*cos(b));
  }
  vec4 nV=sampleNoise(rising*.095);
  if(curlEdge>.002)nV=mix(nV,mix(sampleNoise(inner*.119),sampleNoise(outerRoll*.154),wrap),curlEdge);
  vec4 nF=sampleNoise(fallP*.082);
  // Let lofted dust continue moving when the fast falling field ends.
  float suspended=smoothstep(45.,88.,collapse)*(1.-afterDay);
  vec3 lofted=pos*vec3(.72,.72,.53)+vec3(-.67,.91,-.88)*(collapse-45.);
  if(suspended>.001)nF=mix(nF,sampleNoise(lofted*.065),suspended);
  vec4 nB=sampleNoise(expP*.122);
  vec4 nS=sampleNoise(stem*.15);
  vec4 macro=mix(mix(mix(nA,nV,upright),nF,groundFlow),mix(nS,nB,cap),hit);
  float since7=ts-31155.,drag7=max(0.,since7-8.46);
  // The moving folds at roof height briefly follow the descending face.
  float lower7=6.54*min(drag7,6.)+39.24*(1.-exp(-max(0.,drag7-6.)*.166));
  vec3 sevenFlow=pos-vec3(1.31,-.986,4.24)*since7+vec3(0.,0.,lower7);
  if(inSeven>.0)macro=mix(macro,sampleNoise(sevenFlow*.052),inSeven);
  vec3 offset=(macro.rba-.5);
  vec3 warp=offset*vec3(8.54,8.14,5.39)*bloat*mix(.72,1.66,advect);
  float lateSouth=smoothstep(2890.,3290.,impact)*(1.-smoothstep(3480.,3810.,impact));
  float root=wallAir*smoothstep(328.,349.,pos.z)*(1.-smoothstep(418.,487.,pos.z))*(1.-smoothstep(49.,108.,length(pos.xy)));
  warp*=1.-.41*root;
  float eastWall=lateSouth*(1.-smoothstep(3.3,6.9,collapse))*(1.-smoothstep(19.,65.,length(pos-vec3(102.,-102.,304.))));
  float bankZone=lateSouth*smoothstep(2.56,5.43,collapse)*(1.-smoothstep(10.,18.,collapse))*(1.-smoothstep(137.,198.,length(pos.xy-vec2(67.,-104.))))*(1.-smoothstep(370.,480.,pos.z));
  float northJet=lateSouth*smoothstep(1.88,2.42,collapse)*(1.-smoothstep(4.4,6.2,collapse))*(1.-smoothstep(12.,23.,length((pos-vec3(74.,-55.,297.))*vec3(1.,.73,1.))));
  eastWall=max(eastWall,northJet*.967);
  float closeJet=eastWall*(1.-smoothstep(298.,310.,pos.z))*(1.-wind*.91);
  warp*=mix(1.,.58,afterDay)*mix(1.,.22,eastWall)*mix(1.,.53,bankZone);

  float corner=lateSouth*(1.-smoothstep(6.7,10.61,collapse))*
   (1.-smoothstep(47.,91.,length((pos-vec3(96.,-54.,300.))*vec3(1.,1.,.76))))*smoothstep(-104.,-77.,pos.y);
  float edgeField=lateSouth*(1.-smoothstep(9.,19.,collapse))*(1.-smoothstep(421.,539.,pos.z));

  vec3 sunStep=Sun*1.12;
  vec3 rollB=vec3(.0);
  if(hit<.999){
   vec3 mixAir=vec3(0.);
   if(groundFlow<.999){
    if(upright<.999)mixAir=eddy(airP*.246+offset*1.02,sunStep*.246/bloat);
    if(upright>.001){
     vec3 loft=eddy(rising*.348+offset*1.16,sunStep*.348);
     float fine=upright*max(.55*edgeField,eastWall);
     if(fine>.003){
      vec3 c=vec3(.782,.786,.37);
      vec3 p2=rising*c+offset*.71;
      vec3 fineNoise=eddy(p2,sunStep*c*.48);
      loft=mix(loft,fineNoise,.76*fine);
     }
     mixAir=mix(mixAir,loft,upright);
    }
   }
   if(groundFlow>.001){
    vec3 trail=eddy(fallP*.428+offset*1.13,sunStep*.428/bloat);
    if(suspended>.001)trail=mix(trail,eddy(lofted*.31+offset*1.2,sunStep*.21),suspended);
    if(edgeField>.001){
     vec3 fallDetail=eddy(fallP*1.07+offset*1.18,sunStep*.54/bloat);
     trail=mix(trail,fallDetail,.42*edgeField+.28*eastWall);
    }
    mixAir=mix(mixAir,trail,groundFlow);
   }
   rollB=mixAir;
  }
  if(hit>.001){
   vec3 burst=vec3(0.);
   if(cap<.999)burst=eddy(stem*.439+offset*1.17,sunStep*.439);
   if(cap>.001)burst=mix(burst,eddy(expP*.431+offset*1.29,sunStep*.431),cap);
   rollB=mix(rollB,burst,hit);
  }
  // The vertical wall plume rises slowly under the cross flow.
  // Crossfade the two fields at the roof, never their world positions.
  float wallBand=lateSouth*(1.-smoothstep(.26,4.45,collapse))
   *smoothstep(289.,324.,pos.z)*(1.-smoothstep(374.,428.,pos.z))
   *smoothstep(9.,58.,pos.x)*(1.-smoothstep(116.,166.,pos.x))
   *(1.-smoothstep(39.,83.,abs(pos.y+89.)));
  if(wallBand>.005){
   float timeWall=impact-3294.;
   vec3 seamWall=pos-vec3(1.73,.28,1.47)*timeWall;
   seamWall-=vec3(.46,-.8,-1.51)*clamp(collapse+4.,-17.,9.);
   seamWall+=vec3(2.16*sin(.11*seamWall.z-.79*timeWall),1.95*cos(.151*seamWall.x+.741*timeWall),2.64*sin(.164*seamWall.y-.62*timeWall));
   vec3 swell=sampleNoise(seamWall*.149).grb-.5;
   vec3 faceRoll=eddy(seamWall*.42+1.61*swell,sunStep*.39);
   rollB=mix(rollB,faceRoll,wallBand*.82);
   warp=mix(warp,swell*vec3(6.47,6.83,5.64),.8*wallBand);
  }
  // The light folds roll upward while the loose, darker curtain descends.
  // Sample these motions separately and blend samples instead of displacing
  // coordinates between two motion fields. This prevents streaks as they meet.
  float earlyLip=lateSouth*(1.-smoothstep(5.3,8.8,collapse))*
   (1.-smoothstep(33.,88.,length((pos-vec3(96.,-87.,301.))*vec3(.84,.69,1.))));
  float reliefFine=0.;
  float fineLuma=0.;vec4 tufts=vec4(0.);
  // Resolved northeast rolls. Move each core and its fine skin together.
  // Crossfade sampled densities, never world coordinates, at the saddles.
  float neTime=smoothstep(.36,1.1,collapse)*(1.-smoothstep(6.43,8.28,collapse));
  float ne=neTime*earlyLip*smoothstep(-147.,-105.,pos.y)*(1.-smoothstep(-39.,-12.,pos.y))
   *smoothstep(32.,66.,pos.x)*(1.-smoothstep(138.,163.,pos.x))
   *smoothstep(222.,251.,pos.z)*(1.-smoothstep(334.,355.,pos.z));
  float background=1.-smoothstep(.71,.963,ne);
  if((earlyLip>.002 || bankZone>.02)&&background>.001){
   float dt=clamp(collapse,-12.,11.);
   vec3 localP=pos-vec3(97.8512,-72.7988,302.4251);
   float eastBias=smoothstep(-77.,-62.,pos.y);
   float high=smoothstep(285.,313.,pos.z);
   float r0=.68*high+.32*(1.-smoothstep(.5,6.,dt));
   float rd=clamp(dt,0.,10.);
   float scale=1.+.1*rd+.35*smoothstep(4.,7.,dt);
   vec3 cv=vec3(1.37,1.46,1.19);
   float fn=smoothstep(-1.1,1.43,dt);
   float eventDt=max(0.,dt-.55);
   float boostDt=min(1.04,eventDt);
   float fresnel=1.-smoothstep(-112.,-72.,pos.y);
   // A short accelerating rise in the side curl, followed by expansion.
   float liftScale=4.8*boostDt*(2.*eventDt-boostDt)-5.52*eventDt;
   float limited=liftScale-3.46*max(0.,eventDt-2.7);
   float early=clamp(dt,-.84,3.54);
   float phase=min(1.15,max(0.,early));
   // The east rim first moves across the face of the tower. As the
   // pressure front overtakes it, the upper curl turns into the vertical.
   localP.xy-=vec2(1.82,-2.41)*early*fresnel;
   localP.z+=fresnel*(2.91*phase-1.43*max(0.,early-1.15));
   localP.z-=fresnel*limited;
   // The exposed cheek moves across the columns before its upper
   // surface rises. Blend the shear out on the sheltered side.
   float crossPush=smoothstep(-96.,-78.,pos.y)*smoothstep(81.,108.,pos.x);
   float gust=clamp(dt-2.2,-1.6,1.4);
   localP-=crossPush*vec3(.68,-1.,.12)*(2.8*gust+.72*clamp(dt-2.2,-2.,5.));
   vec3 loft=(localP-dt*vec3(-1.19,3.4,5.56))/vec3(scale,scale,1.+.073*rd);
   vec3 side=(localP-dt*vec3(3.26,-4.16,7.42))/vec3(scale,scale,1.+.087*rd);
   vec3 down=(localP-vec3(.67,1.27,-3.176)*dt-vec3(.0,.0,-.24)*rd*rd)/(1.+.116*rd);
   vec3 field=sampleNoise(loft*.36).rba-.5;
   vec3 trail=sampleNoise(down*.37).rba-.5;
   vec3 seam=sampleNoise(side*.39).rba-.5;
   vec3 mixCurl=mix(seam,field,eastBias);
   vec3 curl=mix(trail,mixCurl,r0);
   vec4 upR;
   if(eastBias>.997)upR=bend(loft*cv+field*1.36,sunStep*.67);
   else if(eastBias<.003)upR=bend(side*cv+seam*1.36,sunStep*.67);
   else upR=mix(bend(side*cv+seam*1.36,sunStep*.67),bend(loft*cv+field*1.36,sunStep*.67),eastBias);
   vec4 lowR=bend(down*vec3(1.44,1.39,1.21)+trail*1.27,sunStep*.61);
   vec4 enc=mix(lowR,upR,r0);
   float mixFlow=background*clamp(.54*bankZone+.91*earlyLip,0.,.954);
   rollB=mix(rollB,enc.xyz,mixFlow);
   vec3 twist=sampleNoise(down*1.89+curl*1.58).rga-.5;
   vec3 skin=eddy(loft*3.8+twist*.83,sunStep*1.23);
   reliefFine=mixFlow*(skin.y+.18*skin.z);
   fineLuma=mixFlow*(skin.x+.115*skin.z);
   warp+=curl*vec3(1.37,1.25,1.31)*scale*mixFlow+.26*twist*mixFlow;
   rollB.x+=fineLuma*.382;
   rollB.y+=reliefFine*.324;
   tufts=background*vec4(enc.xyz,enc.w+.24*fineLuma);
  }
  if(root>.003){
   // Finer vortices travel at the slower façade speed underneath the
   // fast rising cap. Their positions remain independent of the camera.
    vec3 detail=vec3(0.);
    if(curlEdge>.001){
     vec3 bend=sampleNoise((inner+vec3(.74,2.8,-2.74)*drift)*.122+offset*.24).rba-.5;
     vec3 arms=sampleNoise((outerRoll*.242)+offset*.35).rba-.5;
     vec3 large=eddy(inner*.55+bend*3.68+offset*1.79,sunStep*.353);
     vec3 rimEddy=eddy(outerRoll*.458+arms*1.52+offset*1.04,sunStep*.299);
     detail=mix(large,rimEddy,wrap);
    }
    if(curlEdge<.999){
     vec3 lowP=(pos+vec3(-1.15,.97,-2.89)*drift)*.81+offset*1.31;
     detail=mix(eddy(lowP,sunStep*.47),detail,curlEdge);
    }
    float bias=root*max(curlEdge,1.-smoothstep(373.,417.,pos.z));
    rollB=mix(rollB,detail,.86*bias);
    rollB.y+=bias*.32*detail.y;
  }
  if(inSeven>.0)rollB=mix(rollB,eddy(sevenFlow*.258+offset*.94,sunStep*.153),inSeven);
  float smallAir=ribbed*(1.-smoothstep(317.,439.,pos.z))*
   (1.-smoothstep(212.,301.,length(pos.xy-vec2(88.,-132.))));
  if(smallAir>.002){
   // The bank overtakes the streaking dust from below. Use independent
   // clocks on the two kinds of motion, with a common spatial frequency.
   float riseFront=smoothstep(13.1,19.76,collapse)*(1.-smoothstep(147.,214.,pos.z));
   float localD=clamp(collapse-8.,-5.,39.);
   float capDt=min(0.,localD);
    vec3 behind=pos-vec3(1.61,-1.83,-4.18)*localD-vec3(3.52,-5.17,12.53)*capDt*smoothstep(203.,260.,pos.z);
   vec3 ahead=pos-vec3(6.82,-7.87,4.32)*localD;
   vec3 driftP=sampleNoise(behind*.176).rba-.5;
   vec3 bankP=sampleNoise(ahead*.176).rba-.5;
   vec3 curlLocal=mix(driftP,bankP,riseFront);
   vec3 at1=eddy(behind*.514+driftP*.74,sunStep*.482);
   vec3 at2=eddy(ahead*.527+bankP*.85,sunStep*.472);
   vec3 at3=mix(at1,at2,riseFront);
   vec3 speck=eddy(behind*2.47+curlLocal*1.68,sunStep*.97);
   rollB=mix(rollB,at3+.41*speck,smallAir*.657);
   warp=mix(warp,curlLocal*3.18+2.89*at3+speck*.342,smallAir*.82);
   fineLuma+=smallAir*.55*speck.x;
   reliefFine+=smallAir*.61*speck.y;
  }
  float rolled=0.,capRelief=0.,capRise=0.,capLight=0.,capShell=0.,capShadow=0.;
  if(ne>.003){
   vec3 d=pos-vec3(97.85,-72.80,302.43);
   float lift=clamp(collapse-.6,0.,7.);
   float best=0.,next=0.,third=0.,capSun=0.,arcDark=0.;
   int w0=0,w1=0;
   for(int j=0;j<28;j++){
    vec3 rel=(pos-rollLamp[j].xyz)*vec3(rollLamp[j].ww,rollScale[j].x);
    float l2=dot(rel,rel);
    float v=rollScale[j].y*(1.-smoothstep(.11,2.67,l2));
    if(v>best){third=next;next=best;w1=w0;best=v;w0=j;}
    else if(v>next){third=next;next=v;w1=j;}
    else third=max(third,v);
    float slope=dot(rel,vec3(.72,-.17,.675))*inversesqrt(.24+l2);
    capSun=max(capSun, v*clamp(.40+.88*slope,.0,1.));
    arcDark=max(arcDark,v*clamp(.21-.94*slope,.0,1.));
   }
   // At an equal-weight boundary, let the shared field take over before
   // the third cell can displace a sample. This avoids a pop on a rewind.
   float sum=1.-.999*smoothstep(.006,.48,best)*smoothstep(0.,.18,best-third);
   vec4 add=vec4(0.);
   if(sum>.008){
    float fall=smoothstep(2.,28.,-d.z);
    vec3 drift=vec3(1.82,1.53,3.24);
    vec3 scale=(d-drift*lift)/(1.+.137*lift);
    if(fall<.999)add=(1.-fall)*scallop(scale*1.75,lift,Sun);
    if(fall>.001)add+=fall*scallop((scale+vec3(0.,0.,7.36)*lift)*1.85,lift,Sun);
    add*=sum;
   }
   for(int j=0;j<2;j++){
    int i=j==0?w0:w1;
    float a=j==0?best:next;
    a*=smoothstep(0.,.20,a-third);
    if(a<.003)break;
    vec3 q=pos-rollLamp[i].xyz;
    float size=.44*rollLamp[i].w+.56*rollScale[i].x;
    float spin=rollScale[i].z,cp=rollScale[i].w;
    mat3 turn=mat3(cp,0.,spin,0.,1.,0.,-spin,0.,cp);
    float r=11.37*size/(.505+1.86*size);
    vec4 field=scallop((turn*q)*r+float(i)*vec3(17.3,20.7,6.39),lift,turn*Sun);
    add+=field*a;sum+=a;
   }
   add/=sum;
   rolled=ne*smoothstep(.046,.623,best);
   // Coarse and fine levels of a single rolling isosurface. The upward
   // normals turn through the sun and the opposite curls shade the fold.
   capShell=best+.495*add.x+.162*add.w+.038*add.z;
   capShadow=capSun-.846*arcDark;
   capRelief=add.y;
   capRise=add.w;
   capLight=capSun-.74*arcDark;
   float k=ne*(.93+.069*best);
   warp=mix(warp,warp*.086+vec3(.876*add.x+.153*add.z,.32*add.z+.451*add.w,.859*add.x),k);
   rollB=mix(rollB,add.xyz,k);
   reliefFine=mix(reliefFine,add.y+.14*add.z,k);
   fineLuma=mix(fineLuma,add.x,k);
   tufts=mix(tufts,add,k);
  }

  float returnBand=0.;
  if(collapse>4.91&&collapse<6.73){
   returnBand=smoothstep(4.91,5.09,collapse)*(1.-smoothstep(5.83,6.73,collapse))*
     smoothstep(95.,99.,pos.x)*(1.-smoothstep(111.,119.,pos.x))*
     smoothstep(-90.,-81.,pos.y)*(1.-smoothstep(-77.,-72.,pos.y))*
     smoothstep(252.,257.,pos.z)*(1.-smoothstep(265.,269.,pos.z));
   warp*=1.-.76*returnBand;
  }
  // Slow overturning along the length of the suspended column. Use
  // site coordinates so detail travels through the two density grids.
  bool southLoft=ts<6222.;
  float loftAge=ts-(southLoft?4649.:6412.);
  float stemGate=southLoft?smoothstep(14.,25.,loftAge)*(1.-smoothstep(210.,398.,loftAge)):
     smoothstep(14.,27.,loftAge)*(1.-smoothstep(200.,379.,loftAge));
  float stemAir=0.;
  float capK=0.;
  vec3 caustic=vec3(0.);
  if(stemGate>.0001){
   float aloft=smoothstep(102.,538.,pos.z);
   vec2 lee=vec2(1.42,-.93)+vec2(2.78,-1.98)*aloft;
   vec2 axis=lee*loftAge-vec2(19.,1.);
   if(southLoft)axis=vec2(73.,-68.)+vec2(.76,-.5)*loftAge;
   float breach=length((pos.xy-axis)*vec2(.91,.83));
   float stemRadius=89.+aloft*48.+loftAge*1.47;
   stemAir=stemGate*smoothstep(95.,199.,pos.z)*(1.-smoothstep(stemRadius,stemRadius*1.62,breach));
   float circulation=stemGate*(1.-smoothstep(1.,1.34,breach/(716.+1.12*loftAge)));
   if(circulation>.01){
    // Two spatial scales travel on separate paths. Slow, coherent
    // rotations as the air spreads, with smaller moving folds on top.
    float spin=.71*log(1.+max(0.,loftAge-14.)/17.);
    float advance=1.-exp(-.006*max(0.,loftAge));
    vec3 q=pos;
    q.xy-=(southLoft?vec2(1.67,-1.21):vec2(3.12,-2.2))*loftAge;
    q.z-=197.*advance;
    q*=1./(1.+.41*advance);
    float flick=.038*pos.z+.016*pos.y-1.4*spin;
    q.x+=8.2*sin(flick);
    q.y+=5.8*cos(.026*q.x+.021*pos.z-1.7*spin);
    vec3 big=eddy(.109*q,Sun*.147);
    vec3 med=eddy(.264*q+big.z*.34,Sun*.316);
    vec3 wisps=eddy(.732*q+big.x*.61,Sun*.703);
    caustic=.938*big+.56*med+.28*wisps;
    capK=circulation*(1.-smoothstep(680.,1010.,pos.z));
    if(southLoft)capK*=(1.-smoothstep(303.,448.,pos.z))*(1.-.83*smoothstep(.28,.68,wind));
    rollB=mix(rollB,caustic,.94*capK);
    warp=mix(warp,vec3(big.x,med.x,caustic.z)*(9.+5.*advance)/localT,.93*capK);
   }
  }



  float whorls=rollB.x+.189*rollB.z;
  float micro=rollB.z;
  float amp=smoothstep(0.,.0037,bulk);
  vec3 pp=clamp(p+warp*localT*.82/pitch,vec3(.5),vec3(dims.x-.51));
  vec4 shifted=inGrid(closeUp,pp,dims);
  vec3 farWarp=outer+warp*localT*.82/sizesB;
  if(transition>.001)shifted=mix(shifted,atlas(fieldB,farWarp,lB),transition);
  vec4 m=mix(base,shifted,.948*amp);
  float roll=clamp(.5+whorls*1.73,0.,1.);
  float fb=.5+clamp(.39*whorls+.32*micro+.28*(macro.x-.53),-.495,.495);
  float textureD=clamp(1.07+whorls*3.89+micro*.72+(macro.g-.47)*1.58,.004,3.42);
  textureD=max(textureD,.29*root*wind);
  float rho=thick(m);
  if(capK>.002){
   // Strong optical folds at the crest. The denser interior of the
   // neck remains visible through the depressions between them.
   float low=1.-smoothstep(117.,209.,pos.z);
   float wall=smoothstep(-.13,.23,.11+caustic.x+.089*caustic.z+.24*smoothstep(.01,.13,rho));
   float den=mix(.15+stemAir*.32,2.09,wall);
   textureD=mix(textureD,den,capK*(.82+.165*low));
  }
  if(ne>.003){
   float heavy=smoothstep(.021,.65,rho);
   float front=capRise*.31+rollB.x+.068*rollB.z+.43*heavy;
   float shell=smoothstep(.034,.237,front);
   float fill=mix(.072,2.49,shell)+.18*heavy;
   textureD=mix(textureD,fill,ne*.992);
  }
  // Wind shear around the roofs. Distances below are in site metres.
  // Turn the upper flow into the lee. Round each boundary with the
  // transported field. A mast, tower or street camera sees the same front.
  float st=ts-4649.;
  if(ts>880.&&ts<6380.&&pos.z>321.&&pos.z<646.&&pos.y>-250.&&pos.x<225.){
   float sootMass=clamp((m.g+m.a)/max(rho,.001),0.,1.);
   float lean=smoothstep(890.,1730.,ts)*(1.-smoothstep(350.,1475.,st));
   float upper=smoothstep(347.,421.,pos.z);
   float ripple=2.4*whorls+.91*micro+2.24*(macro.a-.5);
   vec3 s=pos+warp*.59;
   ripple+=smoothstep(380.,430.,s.z)*(7.9*(nA.r-.5)+5.86*(nA.g-.5)+2.8*whorls);
   float roof=max(0.,s.z-422.);
   // A tongue around the northeast corner lies below the windward edge
   // of the lofted smoke. The roof itself can remain visible underneath.
   float turn=s.x-.4*s.y-(18.-7.*upper+1.21*roof);
   float returnFlow=s.x-s.y-(-3.+1.026*roof);
   float north=1.-smoothstep(88.,188.,s.x+s.y);
   float broad=lean*(1.-smoothstep(496.,623.,s.z))*(1.-smoothstep(119.,195.,-s.y));
   float flow=smoothstep(-6.,17.,min(turn,returnFlow)+ripple*2.);
   float clearSky=smoothstep(337.,375.,s.z)*(1.-smoothstep(400.,451.,s.z))*(1.-smoothstep(1660.,2140.,ts));
   float edgeS=smoothstep(-134.,-112.,s.y+1.53*ripple);
   float sideS=clearSky*smoothstep(56.,83.,s.x)*(1.-smoothstep(121.,172.,s.x));
   rho*=mix(1.,edgeS*edgeS,sideS);
   float retain=smoothstep(2720.,3190.,ts)*(1.-smoothstep(3600.,4180.,ts))*(1.-smoothstep(383.,434.,s.z));
   float remove=(1.-retain)*broad*(.58+.42*north)*smoothstep(.22,.61,sootMass);
   rho*=mix(1.,.0006+.9994*flow*flow,remove);
   // Lower edge on the east face, from the WPIX contrast bands. Retain
   // the much narrower moving roll outside the last row of columns.
   if(s.x> -70.&&s.x<128.&&s.z<427.&&s.y>-70.&&s.y<70.){
    float pix=smoothstep(2870.,3260.,ts)*(1.-smoothstep(3620.,4190.,ts));
    float toe=smoothstep(30.,34.,s.y);
    float cushion=344.8+5.6*smoothstep(7.,16.,abs(s.y-1.))
      +15.4*smoothstep(21.,30.,abs(s.y))*(1.-toe)-6.*toe+3.65*(1.-smoothstep(-27.,-19.,s.y));
    // Wind can open the strip along the southeast edge while the
    // opposite corner is still venting. Vary the open height slowly.
    float gust=.5+.5*sin(.151*(ts-3434.)+.31);
    cushion+=gust*(10.*(1.-smoothstep(-26.,-17.,s.y))+8.*smoothstep(17.,24.,s.y)*(1.-toe));
    float skirt=smoothstep(-5.,4.4,s.z-cushion+ripple);
    skirt*=mix(1.,smoothstep(367.+10.*gust,384.+5.*gust,s.z+ripple),1.-smoothstep(-26.,-17.,s.y));
    float side=1.-smoothstep(36.31,38.98,mix(s.y,pos.y,.72)+.54*ripple);
    float mass=mix(1.,skirt,smoothstep(4.,17.5,s.x))*side;
    rho*=mix(1.,mass*mass,pix*smoothstep(.4,.68,sootMass)*(1.-smoothstep(395.,419.,s.z)));
   }
  }
  // Temporary gap between the two lower ascending limbs. Both bend
  // into the upper mass. Keep the open sky under that canopy irregular.
  if(st> -3370.&&st< -2690.&&pos.z>289.&&pos.z<449.){
   float first=smoothstep(-3356.,-3288.,st)*(1.-smoothstep(-2940.,-2690.,st));
   float lean=pos.y+.018*(pos.x-98.)+2.95*micro+6.2*whorls;
   float key=smoothstep(-129.,-118.,lean);
   float over=smoothstep(304.,328.,pos.z)*(1.-smoothstep(351.,422.,pos.z));
   float weight=smoothstep(60.,84.,pos.x)*(1.-smoothstep(133.,176.,pos.x));
   rho*=mix(1.,.0001+.9999*key*key,first*weight*over);
  }
  if(st> -3290.&&st< -2610.&&pos.z>273.&&pos.z<427.){
   float span=smoothstep(-3284.,-3140.,st)*(1.-smoothstep(-2860.,-2610.,st));
   float inlet=1.-smoothstep(6.,21.,abs(pos.y+49.18+2.98*whorls+.96*micro-.037*(pos.z-345.)));
   float west=smoothstep(-17.,6.,pos.x)*(1.-smoothstep(129.,192.,pos.x));
   float peak=1.-smoothstep(361.,405.,pos.z+warp.z);
   float amount=span*inlet*peak*west*smoothstep(.3,.59,(m.g+m.a)/max(.0001,rho));
   rho*=pow(max(.003,1.-amount),3.);
  }
  // Suspended lobes remain over both corners of the broad canopy.
  if(st> -455.&&st<18.&&pos.z>195.&&pos.z<479.&&pos.x> -91.&&pos.x<301.&&pos.y<78.){
   // Two distinct columns below the downwind canopy, converging above
   // roof level. Wind shifts the sides before the fronts begin to merge.
   vec3 p0=pos+warp*.63;
   float veil=smoothstep(.372,.718,(m.g+m.a)/max(.001,thick(m)));
   float high=smoothstep(365.,410.,p0.z);
   float compact=smoothstep(-451.,-84.,st)*(1.-smoothstep(9.7,18.,st));
   float driftX=p0.x-p0.y+4.3*whorls+2.9*micro;
   float driftY=p0.x-.4*p0.y+1.2*whorls;
   float west=111.8-high*13.-.146*(p0.z-332.);
   float back=min(driftX-west,driftY-(61.-11.*high));
   float billow=smoothstep(1.76,4.45,st)*(1.-smoothstep(5.74,9.,st));
   float openLee=billow*smoothstep(280.,319.,p0.z)*smoothstep(67.,103.,p0.x);
   float front=67.*openLee+min(237.+.298*(p0.z-337.)-driftX,155.+.137*(p0.z-351.)-driftY);
   float south=smoothstep(-13.,13.,min(back,front)+5.1*(macro.x-.51));
   float first=1.-smoothstep(61.,83.,driftX);
   // Narrow the dark, slowly rising stream on the sheltered side of
   // the tower. It is separate from the lighter dust rolling out below.
   float outside=smoothstep(131.,160.,-p0.y-.08*(p0.z-337.));
   float cornerEdge=smoothstep(34.,63.,p0.x+2.7*whorls);
   float body=max(first,south*mix(1.,cornerEdge,outside));
   body*=1.-.99*smoothstep(227.,266.,driftX)*(1.-openLee)*smoothstep(312.,365.,p0.z);
   float bank=compact*(1.-high)*veil*smoothstep(239.,287.,p0.z);
   rho*=mix(1.,body*body,bank);
   float canopy=compact*smoothstep(372.,401.,p0.z)*(1.-smoothstep(424.,470.,p0.z));
   float bottom=417.+.084*(-p0.y-205.)-p0.z+6.31*whorls+3.5*micro;
   rho*=1.-.998*canopy*veil*smoothstep(155.,196.,-p0.y)*smoothstep(-16.,16.,bottom);
   if(p0.z<328.&&p0.x>29.&&p0.y< -34.){
    // The lower boundary is tied to the affected floors. It initially
    // rides above the exposed slots before the descending bank reaches them.
    float s=max(0.,st);
    float floorZ=302.98-s*(1.95+1.12*s);
    float wave=1.95*whorls+.52*micro+1.32*(macro.y-.5);
    float lowZ=p0.z-floorZ+.34*(p0.x-92.)+.245*(p0.y+73.)+wave;
    float nearEast=(1.-smoothstep(43.,75.,length(p0.xy-vec2(99.,-74.))))*smoothstep(-108.,-81.,p0.y);
    // The darker hem of the overhang recedes behind the fresh white puffs.
    float clear=smoothstep(1.,1.57,st)*(1.-smoothstep(2.6,4.42,st));
    float inShade=smoothstep(-85.,-71.,p0.y)*(1.-smoothstep(79.,93.,p0.x));
    rho*=1.-.966*veil*inShade*clear*(1.-smoothstep(290.,298.,p0.z+wave));
    float lip=smoothstep(-8.,6.,lowZ);
    float surface=compact*(1.-smoothstep(-1.7,-.41,st))*nearEast;
    rho*=mix(1.,lip*lip,veil*surface);
    // Leading edge of the continuous dust sheet. The point outlets,
    // fine falls and thin streamers underneath keep their own motion.
    float drop=max(st-1.1,0.);
    float sheet=302.6-(4.68+1.14*drop)*drop;
    float limit=smoothstep(2.91,4.12,st)*(1.-smoothstep(7.62,9.78,st));
    float centre=1.-smoothstep(53.,86.,length((p0.xy-vec2(82.,-105.))*vec2(1.,.78)));
    float frontEdge=smoothstep(-24.,2.,p0.z-sheet+4.*wave+2.*whorls);
    rho*=mix(1.,frontEdge,limit*centre*(1.-veil)*.974);
   }
  }
  // Afternoon. Both site columns and the curls from WTC 7 overlap
  // downwind. Their lower edge climbs as it moves east. The observer
  // on West Street can still see a gap on the upwind side.
  float seventh=ts-31155.;
  float evening=smoothstep(-2460.,-271.,seventh)*(1.-smoothstep(242.,1650.,seventh));
  if(evening>.001 && pos.z>70.){
   vec3 p7=pos+warp*.95;
   float roll7=14.8*whorls+4.1*micro+10.*(macro.x-.5);
   float farZ=117.+.85*min(max(0.,p7.x-322.),346.)+17.*sin(.014*p7.x-.035*seventh);
   float lift=smoothstep(337.,483.,p7.x)*(1.-smoothstep(762.,1230.,p7.x));
   float edge7=smoothstep(-53.,48.,p7.z-farZ+2.73*roll7+8.*sin(.048*p7.y-.129*seventh));
   // The exposed edge lifts and extends over the roof as the high
   // layers open. Keep the base in place during the initial descent.
   float swell7=smoothstep(5.8,14.8,seventh)*(1.-smoothstep(15.,39.,seventh));
   float face=p7.x+.45*p7.y-10.*swell7*smoothstep(208.,292.,p7.z);
   float rise7=1.03*(p7.z-227.)+61.+31.*sin(.14*(seventh-7.2))+1.09*roll7;
   float reach=smoothstep(147.,215.,p7.z)*(1.-smoothstep(333.,438.,p7.z-68.*swell7))*(1.-smoothstep(61.,151.,p7.y));
   float upwind=smoothstep(-17.,9.,face-rise7);
   float thin=smoothstep(85.,175.,pos.z)*evening;
   rho*=mix(1.,mix(.002,.0016,swell7)+.998*upwind*upwind,reach*thin);
   rho*=mix(1.,.023+.977*edge7*edge7,lift*thin);
  }

  if(edgeField>.001){
   float boost=clamp(.71+.36*pos.z/320.+.09*whorls,.5,1.16);
   float ridges=clamp(.82+1.88*whorls+.53*micro,.085,1.74);
   textureD*=mix(1.,ridges,edgeField*.63);
   textureD=max(textureD,.325*eastWall+.32*closeJet+.357*bankZone);
   rho*=mix(1.,boost,edgeField);
  }
  // A low recess beneath the dark overhang on the north face. Tapers
  // into the main bank as the gap disappears. Fixed in the model.
  if(corner>.005&&collapse<1.65){
   vec3 local=pos-vec3(66.,-72.,310.6);
   float run=clamp(dot(local,vec3(.682,.455,-.567)),0.,24.);
   vec3 hollow=local-run*vec3(.682,.455,-.567);
   float opacity=smoothstep(.38,2.32,length(hollow/vec3(4.11,3.63,1.52))+.38*micro+.29*whorls);
   rho*=mix(1.,.019+.981*opacity,corner*(1.-smoothstep(.61,1.62,collapse)));
  }
  // At the advancing corner the two rib ends break through the churning
  // outer layer. The recess opens rearward as the sheet turns away.
  if(lateSouth>.5 && collapse>6.16 && collapse<11.82){
   vec3 frameP=pos-tornEdge;
   float gap=smoothstep(7.57,9.03,collapse)*(1.-smoothstep(10.09,11.82,collapse));
   float windward=smoothstep(-5.,3.,frameP.x-.32*frameP.y-.53*frameP.z+.99*micro+.91*whorls);
   float tip=1.-smoothstep(1.,1.93,length((frameP-vec3(.0,3.85,-3.68))/vec3(13.8,8.1,7.1))+.069*micro+.06*whorls);
   float ripple=smoothstep(.0,1.,gap);
   rho*=1.-(.04+.935*ripple)*windward*tip;
  }
  if(clearDust>.0&&pos.y<65.&&pos.z<451.)rho*=mix(1.,.121,clearDust);
  float trailing=smoothstep(13.,20.7,collapse)*smallAir;
  float wisps=smallAir*smoothstep(20.,81.,pos.z);
  if(wisps>.001){
   // A sharper border, more extinction in the body and a broken, moving
   // interface. Fine cells share the wind of the layer that carries them.
   float rib=clamp(.905+rollB.x*.98+.48*micro+fineLuma*.48,.23,1.42);
   float shell=smoothstep(.006,.058,rho*rib);
   float pulp=1.+(1.16-.72*trailing)*shell;
   float newMass=rho*pulp*mix(.31,1.,shell);
   rho=mix(rho,newMass,wisps);
   textureD=max(textureD,.68*shell*wisps);
  }
  float litLip=0.;
  if(lateSouth>.5 && collapse>7.16 && collapse<10.63 && pos.x>98.&&pos.z>142.&&pos.z<313.){
   float gap=0.;
   for(int j=0;j<8;j++){
    vec3 p=pos-outlet[j].xyz;
    float dist=length((p-vec3(2.81,-1.92,-1.83))/vec3(7.89,5.14,5.23));
    if(j==0){
     vec3 axis=vec3(-.37,-.723,.585);
     vec3 q=p-vec3(2.91,-2.14,-1.21);
     q-=axis*clamp(dot(axis,q),-1.61,9.49);
     dist=min(dist,length(q/vec3(6.17,5.74,5.05)));
    }
    float k=1.-smoothstep(.59,1.27,dist+.054*whorls+.046*micro);
    float lift=smoothstep(-2.59,-.31,p.x-.51*p.y-.23*p.z);
    gap=max(gap,k*lift*outlet[j].w);
    float capsule=length((p-vec3(-4.3,1.54,2.23))/vec3(11.5,6.63,10.35));
    litLip=max(litLip,(1.-smoothstep(.39,1.43,capsule+.163*whorls))*outlet[j].w);
   }
   rho*=1.-.9975*clamp(gap,.0,1.);
  }
  rho*=1.-.127*trailing;
  // The torn east section outruns the dust at its leading edge.
  // The exposed length varies by tip and the recessed bands stay veiled.
  if(lateSouth>.5 && collapse>6.79 && collapse<11.6 && pos.x>97. && pos.z>143. && pos.z<312.){
   vec3 off=pos-tornEdge;
   float sweep=dot(off,vec3(.67,-.568,-.477));
   float across=dot(off,vec3(.632,.775,-.017));
   float h=dot(off,vec3(.374,-.31,.874));
   float release=smoothstep(7.23,7.81,collapse)*(1.-smoothstep(9.54,10.37,collapse));
   float s=sweep+.639*across+.17*h;
   float shed=smoothstep(-7.1,-2.47,s)*(1.-smoothstep(43.,62.,sweep));
   float sink=smoothstep(7.7,9.4,collapse);
   float rise=-.127*across+1.08*whorls+.50*micro;
   float head=1.-smoothstep(.56,1.12,length(vec2((across-5.)/21.,(h+5.7-rise)/(10.8+5.1*sink))));
   float fissure=1.-smoothstep(.59,1.13,length(vec2((across-4.)/14.5,(h+8.+4.*sink-rise)/(12.+5.8*sink))));
   float stream=max(head,fissure);
   float air=release*max(stream,1.-smoothstep(.6,1.17,length(vec2((across+12.)/9.,(h+7.-rise)/9.6))))*shed;
   float layers=smoothstep(5.4,16.,-h+rise-4.5*sink);
   float curl=clamp(.49+1.42*rollB.x+.65*whorls+.71*micro,.05,1.);
   rho*=exp2(-(12.4-(4.25+1.76*curl)*layers)*air);
   litLip=max(litLip,.62*stream*release*(1.-smoothstep(24.,51.,abs(sweep))));
  }
  textureD*=1.+smallAir*clamp(.94*rollB.x+.49*micro+.72*fineLuma,-.67,1.03);
  if(rolled>.003){
   float crown=smoothstep(.445,.523,capShell);
   float foam=smoothstep(.023,.177,thick(base));
   rho=mix(rho,.197*rho+foam*crown*(2.03+.28*rho),rolled*(1.-smoothstep(.018,.29,hot)));
   textureD=mix(textureD,1.17,rolled);
  }
  float glowing=ne*smoothstep(.003,.12,max(hot,m.b/max(.001,thick(m))))*smoothstep(2.75,3.57,collapse)*
     (1.-smoothstep(4.36,4.82,collapse));
  rho=mix(rho,thick(m),max(glowing,returnBand*.94));
  textureD=mix(textureD,1.+.41*whorls,max(.97*glowing,returnBand*.94));
  float nearClip=smoothstep(.0011,.013,rho+whorls*.019+micro*.007);
  nearClip=mix(nearClip,max(nearClip,smoothstep(.00015,.0035,rho)*.87),afterDay);
  float running=smoothstep(9.,16.,ts-4649.)*(1.-smoothstep(104.,259.,pos.z));
  // Keep the connected low-density layer between the rolls, including
  // voxels straddling the finer field. No adjustment to impact fire.
  if(running>0.&&sizesB.x*lB.x>2110.){
   float lip=running*(1.-hot)*(1.-.33*advect)*smoothstep(2110.,2750.,sizesB.x*lB.x);
   nearClip=mix(nearClip,max(nearClip,.954*smoothstep(.00012,.00214,rho)),lip);
   textureD=max(textureD,.54*lip);
  }
  float closeFront=earlyLip*(1.-advect)*(1.-.82*ne);
  textureD*=1.+closeFront*clamp(.41+3.01*fineLuma+.71*whorls,-.67,1.59);
  float young=smoothstep(-.42,1.42,collapse)*(1.-smoothstep(3.3,6.21,collapse));
  float bloom=clamp(earlyLip*.89+bankZone*.66,0.,1.);
  float fade=closeUp?1.:smoothstep(.25,5.,boundary);
  float blendScale=clamp(.97+wind*.32+hot*.45,.92,1.42);
  // The lower ground surge disperses as it emerges from the streets
  // on to the Hudson. The shore bends at the North Cove marina. Only
  // damp the dense low dust field, never roll off aircraft or smoke.
  if(loftAge>8.&&loftAge<1500.&&pos.x< -49.&&pos.z<246.){
   float basin=1.-smoothstep(22.,115.,abs(pos.y+.17*(pos.x+380.)-7.));
   float sea=-pos.x-.36*pos.y-409.+68.*basin;
   float falling=smoothstep(8.,16.,loftAge)*(1.-smoothstep(1170.,1500.,loftAge));
   float lowDust=falling*(1.-smoothstep(.27,.87,wind+hot));
   float ship=1.-smoothstep(99.,239.,pos.z);
   float marsh=1.-smoothstep(-201.,28.,sea);
   float outfall=pow(marsh,4.1);
   float deflect=smoothstep(-319.,-190.,sea)*(1.-smoothstep(63.,183.,pos.z));
   float towers=1.-smoothstep(19.,68.,pos.z);
   // The open streets carry a denser layer nearest the waterline.
   outfall=mix(outfall,.12*marsh*marsh,towers*.48);
   outfall*=1.-.995*deflect;
   blendScale*=mix(1.,outfall,lowDust*ship);
  }
  // A gap opens between the upper plume and the nearest rising bank.
  // Its centre moves with the current over the east side of the site.
  if(southLoft&&loftAge>19.&&loftAge<132.&&pos.z>176.){
   float t=max(0.,loftAge-29.);
   float dt=1.-exp(-.036*t);
   float openAir=smoothstep(19.,28.,loftAge)*(1.-smoothstep(87.,132.,loftAge));
   vec3 gap=vec3(94.+3.01*t,-35.-2.95*t,312.-21.*dt);
   vec3 band=(pos-gap)/vec3(27.+2.65*t,42.+1.24*t,29.+37.*dt);
   float thin=1.-smoothstep(.72,1.49,length(band)+.14*caustic.z);
   float draft=smoothstep(32.,64.,loftAge)*(1.-smoothstep(80.,126.,loftAge));
   float dispersion=draft*(1.-smoothstep(315.,396.,pos.z))*smoothstep(190.,256.,pos.z);
   float rise=max(.0,openAir*thin);
   blendScale*=exp(-3.85*rise-.41*dispersion);
  }

  float strength=1.-exp(-rho*textureD*jump*nearClip*fade*blendScale);
  if(strength>.0008){
   vec3 weight=m.rgb/max(.00015,dot(m,vec4(1.)));
   float dark=m.a/max(.00015,dot(m,vec4(1.)));
   vec3 litPoint=clamp(pp+Sun*1.33,vec3(.61),vec3(dims.x-.61));
   float litMass=thick(inGrid(closeUp,litPoint,dims));
   if(transition>.001)litMass=mix(litMass,thick(atlas(fieldB,farWarp+Sun*1.33,lB)),transition);
   float direct=clamp((rho-litMass)*mix(pitch.x,sizesB.x,transition)*1.29,-.43,.56);
   float relief=rollB.y+.059*micro;
   float rimLit=smoothstep(-.094,.172,relief+.27*direct);
   float dirLight=clamp(shade.x+.42*direct,0.,1.);
   float brighten=clamp((dirLight*.678+.217*shade.y+.061*shade.z+.067)*(.833+.258*rimLit),0.,1.02);
   float ridge=.119*(rimLit-.5)+.054*micro+(.54-macro.b)*.079;
   float sky=mix(.79,1.,smoothstep(1.,191.,pos.z));
   ridge+=edgeField*(.146*(rimLit-.52)+.126*rollB.y+.081*micro);
   brighten*=1.+edgeField*.136*(rimLit-.34);
   vec3 dust=(vec3(.235,.207,.195)+vec3(.79,.765,.716)*(brighten+ridge))*sky;
   vec3 smoke=vec3(.086,.095,.112)+vec3(.536,.543,.544)*max(.016,brighten+ridge);
   smoke*= .957+clamp(.183*(macro.w-.52)+.125*micro,-.149,.213);
   vec3 sooty=vec3(.067,.065,.069)+vec3(.47,.447,.428)*max(.028,brighten+ridge);
   float blast=1.-smoothstep(10.,31.,impact);
   float warmDay=.25+blast*.75;
   vec3 warm=vec3(.047,.028,-.009)*warmDay;
   float second=step(1289.,ts)*(1.-step(1341.,ts));
   dust=(dust+warm*(.59+.65*brighten)*(1.-second*.81))*(1.+blast*.04-second*.044);
   if(second>.5){dust+=vec3(-.018,.001,.028)*smoothstep(6.,16.,impact);}
   float activeSouth=lateSouth*(1.-smoothstep(12.,26.,collapse))*(1.-smoothstep(78.,145.,length(pos.xy-vec2(67.,-104.))))*(1.-smoothstep(407.,483.,pos.z));
   float softLight=activeSouth*(1.-smoothstep(83.,117.,pos.x))*(1.-smoothstep(-137.,-101.,pos.y));
   sooty*=vec3(1.,.98,.986)*(1.-.32*activeSouth-.19*softLight);
   smoke*=mix(vec3(1.),vec3(.77,.745,.76),activeSouth)*(1.-.23*softLight);
   float overhang=edgeField*(1.-smoothstep(39.,91.,length(pos.xy)))*(1.-smoothstep(395.,455.,pos.z));
   float rollingLight=root*(.107*(rimLit-.46)+.181*rollB.y+.094*micro);
   smoke=max(vec3(.055,.057,.069),smoke+rollingLight);
   sooty=max(vec3(.037,.038,.043),sooty+.85*rollingLight);
   overhang=max(overhang,root*(.79+.14*wind)*(1.-.74*smoothstep(391.,459.,pos.z)));
   smoke*=mix(vec3(1.),vec3(.477,.539,.668),overhang);
   sooty*=mix(vec3(1.),vec3(.56,.57,.66),overhang);
   float lowerWall=root*(1.-smoothstep(364.,412.,pos.z))*smoothstep(15.,38.,pos.x);
   smoke*=mix(vec3(1.),vec3(.61,.66,.78),lowerWall);
   sooty*=mix(vec3(1.),vec3(.62,.7,.84),lowerWall);
   dust*=1.-.44*softLight;
   dust*=mix(vec3(1.),vec3(1.057,1.041,1.027),edgeField);
   dust+=edgeField*vec3(.036,.033,.023)*rimLit;
   dust=mix(dust,clamp(dust*vec3(.86,.826,.8)+vec3(.108,.084,.067),vec3(.246,.206,.188),vec3(1.,.95,.876)),closeJet);
   smoke+=edgeField*vec3(.021,.007,.004)*rimLit;
   if(bankZone>.001){
    float day=smoothstep(68.,115.,pos.x);
    float field=(.73+.26*day);
    float amp=smoothstep(.18,.98,bankZone);
    float slope=.6-.61*day;
    // Shadow and sky illumination of a thick bank seen in clear daylight.
    // Keep more diffuse light in the illuminated folds as the western edge turns away.
    vec3 fill=vec3(.18,.177,.206)+.178*day+vec3(.066,.041,.013)*day;
    vec3 grade=dust*(.58+.19*day)+fill;
    grade+=vec3(.12,.105,.08)*(rimLit-.5)*(.4+.6*day);
    dust=mix(dust,grade,amp);
    smoke=mix(smoke,smoke*vec3(.75,.86,1.06)+vec3(.106,.124,.18),amp*.84);
    sooty=mix(sooty,sooty*vec3(.72,.87,1.17)+vec3(.071,.105,.16),amp*.85);
   }
   if(corner>.004){
    // Reflected warmth on the east. Sky fill softens the unlit side.
    float west=1.-smoothstep(82.,110.,pos.x);
    float wall=smoothstep(-83.,-68.,pos.y)*(1.-smoothstep(89.,103.,pos.x));
    float day=smoothstep(2.37,4.15,collapse);
    float ridgeGain=(.159+.073*day)*(rimLit-.5)+.085*micro+(.48-macro.r)*.12;
    float k=mix(.64,.69,day)-.077*wall;
    vec3 sepia=dust*vec3(k,k*.955,k*.875)+vec3(.218,.181,.143)+vec3(.108,.084,.061)*wall;
    sepia+=vec3(1.,.91,.78)*ridgeGain+vec3(.056,.052,.049)*day;
    sepia-=vec3(.076,.064,.046)*smoothstep(312.,341.,pos.z);
    dust=mix(dust,clamp(sepia,vec3(.145,.116,.119),vec3(.99,.929,.848)),corner);
    vec3 warmShade=mix(vec3(.989,.864,.799),vec3(.428,.494,.695),wall);
    smoke=mix(smoke,smoke*warmShade+vec3(.024,.016,.012)+.18*ridgeGain,corner);
    sooty=mix(sooty,sooty*warmShade+vec3(.009,.018,.052)+.11*ridgeGain,corner);
   }
   if(bloom>.001){
    float cheek=smoothstep(-122.,-79.,pos.y);
    float lower=1.-smoothstep(275.,311.,pos.z);
    // Darken the base of the folds, whose upper surface is strongly lit.
    float incident=clamp(shade.x+.77*direct,0.,1.);
    float indirect=clamp(shade.y,0.,1.);
    float self=.45+.39*smoothstep(-.185,.158,tufts.y+.073*reliefFine)+.16*smoothstep(-.14,.23,tufts.x);
    float fold=.25*tufts.x+.367*tufts.y+.08*tufts.z;
    float facing=(.13+.66*incident+.115*indirect)*self;
    float shadow=smoothstep(.02,.46,incident+.2*indirect);
    float flake=clamp(1.49*direct+.11*reliefFine+.147*tufts.x,-.27,.32);
    float occlusion=clamp(.078+.68*shadow+.53*indirect,.0,1.);
    float key=clamp(facing+.096*(rimLit-.41)+.38*flake+fold*.55,.012,1.12);
    vec3 warmEdge=vec3(.96,.89,.77);
    vec3 light=vec3(.242,.216,.204)+key*warmEdge*vec3(.87,.88,.934);
    light+=vec3(.11,.097,.085)*occlusion;
    vec3 shadeGrey=vec3(.108,.118,.154)+.418*key*vec3(1.01,.989,.927);
    float day=clamp(.084+.64*smoothstep(84.,117.,pos.x)+.344*lower,0.,1.);
    light+=vec3(.071,.062,.053)*day;
    float close=bloom*clamp(.69+.19*cheek-.28*lower,.3,1.);
    dust=mix(dust,light,close);
    float side=cheek*(1.-lower)*earlyLip;
    float lift=1.-smoothstep(1.98,3.7,collapse);
    dust*=mix(vec3(1.),vec3(.929,.894,.828),side);
    dust+=side*vec3(.019,.005,-.015)*lift;
    smoke=mix(smoke,smoke*vec3(.744,.851,1.1),side);
    smoke=mix(smoke,shadeGrey,.63*bloom);
    sooty=mix(sooty,shadeGrey*.81,.71*bloom);
    float v=young*(1.-.65*cheek);
    vec3 grade=mix(vec3(.633,.566,.492),vec3(.762,.695,.617),lower);
    dust=mix(dust,grade,clamp(bloom*(.46*v+.21*lower),0.,.57));
    float spec=clamp(.19*reliefFine+.075*fineLuma,-.102,.102);
    dust+=vec3(1.,.965,.91)*spec;
    smoke+=vec3(.037,.024,.013)*bloom*young+.29*spec;
    sooty+=vec3(.063,.047,.036)*bloom*young+.29*spec;
    float se=1.-smoothstep(-104.,-81.,pos.y);
    float early=se*earlyLip*(1.-smoothstep(2.7,3.84,collapse));
    smoke*=1.-.24*early;
    sooty*=1.-.21*early;
    float haze=early*.51*smoothstep(1.16,2.38,collapse)*(1.-smoothstep(302.,314.,pos.z));
    vec3 eastFill=vec3(.686,.614,.563);
    dust=mix(dust,eastFill,haze);
    dust+=vec3(.168,.153,.142)*early;
    float backdrop=1.-smoothstep(276.,302.,pos.z);
    float liftSE=smoothstep(.27,.81,weight.x)*early;
    float darkSE=early*(1.-smoothstep(.11,.46,weight.x));
    smoke*=1.-.18*darkSE;
    dust+=liftSE*vec3(.052,.044,.044)*clamp(.57+direct,.18,.93);
   }
   // The higher branches sit in deep shade. A bright rim remains on
   // the eastward face. The dust underneath gets more reflected light.
   float forkZone=lateSouth*smoothstep(2.93,6.41,collapse)*(1.-smoothstep(16.,31.,collapse))*
    (1.-smoothstep(157.,248.,length(pos.xy-vec2(66.,-104.))))*(1.-smoothstep(390.,479.,pos.z));
   if(forkZone>.002){
    float capLight=smoothstep(275.,343.,pos.z);
    float shoulder=smoothstep(262.,298.,pos.z);
    float shadeNorth=smoothstep(-145.,-76.,pos.y);
    float shadeWest=1.-smoothstep(73.,125.,pos.x);
    float angle=smoothstep(.092,.83,shadeNorth*.68+.44*shadeWest);
    float shadeMix=angle*(.54+.46*shoulder);
    float value=clamp(.51*(shade.x+.85*direct)+.14*shade.y+.37*(rimLit-.46)+.153*rollB.x+.067*micro,.0,1.08);
    vec3 toned=vec3(.27,.234,.21)+vec3(.724,.68,.61)*value;
    float dusk=clamp(.33+.57*capLight+.231*shadeMix,0.,1.);
    toned*=1.-dusk*.28;
    dust=mix(dust,toned,forkZone*clamp(.17+.33*shadeMix+.44*capLight,.0,.92));
    dust*=1.-forkZone*capLight*.13;
    smoke=mix(smoke,vec3(.126,.128,.142)+value*vec3(.235,.226,.237),forkZone*capLight*.872);
    sooty=mix(sooty,vec3(.105,.104,.107)+value*vec3(.191,.194,.207),forkZone*capLight*.851);
    float lowerSide=(1.-shadeNorth)*(1.-smoothstep(273.,322.,pos.z));
    dust+=forkZone*lowerSide*vec3(.129,.148,.166);
    float cool=forkZone*smoothstep(.67,.94,weight.y+dark);
    smoke*=mix(vec3(1.),vec3(.72,.812,1.04),cool);
    sooty*=mix(vec3(1.),vec3(.8,.874,1.011),cool);
   }
   // Diffuse light from clear sky and the pale lower wall fills the
   // overhang. The darker recesses get less transmitted sunlight than
   // the projecting rims. Preserve visible texture in both.
   float rolls=lateSouth*smoothstep(2.42,5.37,collapse)*(1.-smoothstep(15.,27.,collapse))*
     (1.-smoothstep(149.,234.,length(pos.xy-vec2(68.,-102.))))*(1.-smoothstep(500.,589.,pos.z));
   if(rolls>.001){
    float polish=clamp(.47+1.36*rollB.y+.29*reliefFine+.36*direct,.0,1.);
    float edge=smoothstep(.08,.95,shade.x+.16*shade.y+.42*direct);
    float depthTone=smoothstep(.014,.23,shade.y+.22*shade.x);
    float foot=1.-smoothstep(225.,277.,pos.z);
    float low=1.-smoothstep(265.,328.,pos.z);
    float upper=smoothstep(281.,346.,pos.z);
    float day=smoothstep(84.,125.,pos.x);
    float front=smoothstep(-176.,-92.,pos.y);
    float room=smoothstep(74.,112.,pos.x)*(1.-smoothstep(-141.,-79.,pos.y));
    float veil=(1.-smoothstep(94.,117.,pos.x))*(1.-smoothstep(-149.,-104.,pos.y));
    float cold=(.46+.54*smoothstep(81.,131.,pos.x))*(1.-smoothstep(-103.,-59.,pos.y));
    float outer=smoothstep(230.,317.,pos.z)*(1.-smoothstep(323.,399.,pos.z));
    float window=smoothstep(.21,.84,weight.x);
    float luma=clamp(.184+.421*edge+.128*depthTone+.121*polish+.218*day+.121*room-.136*upper-.21*veil-.131*foot,.176,1.05);
    float detail=clamp(2.87*rollB.y+.34*micro+.496*rollB.x+.471*reliefFine,-.88,.99);
    vec3 tint=vec3(1.04,.99,.897);
    vec3 bounce=tint*luma+vec3(.0,.011,.046);
    float slope=smoothstep(2.97,6.65,collapse);
    float band=.34+.12*front+.32*room+.16*outer;
    float carry=rolls*(.58+.42*slope);
    dust=mix(dust,bounce,carry*clamp(.19+.41*band+.129*low,.0,.74));
    dust+=carry*(.043+.076*front)*detail*vec3(1.,.93,.88);
    float lift=carry*window*(1.-smoothstep(304.,347.,pos.z));
    dust+=lift*(.043*front+.071*cold+.021*day)*tint;
    dust-=carry*(.022+.154*smoothstep(.5,1.03,luma))*(.38+.62*day)*tint;
    dust+=carry*veil*(.117+.04*polish)*tint;
    dust-=carry*veil*.093*edge*vec3(.67,.611,.53);
    float focus=clamp(.89*edge+.23*depthTone+.187*polish+.089*detail,0.,1.28);
    float sun=clamp(.21+.59*cold+.16*day+.18*room,.0,1.);
    float height=smoothstep(232.,425.,pos.z);
    vec3 diffuse=vec3(.224,.248,.294)+vec3(.25,.255,.275)*sun*(.47+.53*height);
    diffuse+=focus*vec3(.233,.208,.183)*(1.-.43*height);
    diffuse+=.014*detail+vec3(.036,.013,.0)*front+veil*.1;
    float water=clamp(.36+sun*.31+height*.21,.0,.86)*(1.-.59*front);
    smoke=mix(smoke,diffuse,carry*water);
    sooty=mix(sooty,diffuse*.89,carry*water);
   }
   // Warm direct light on the fast east edge. Separate it from the
   // cooler shadow on the lower side of the overhanging smoke.
   float localSouth=lateSouth*smoothstep(.3,4.,collapse)*(1.-smoothstep(26.,42.,collapse))*
    (1.-smoothstep(215.,301.,length(pos.xy-vec2(70.,-112.))))*(1.-smoothstep(370.,482.,pos.z));
   if(localSouth>.001){
    float gold=smoothstep(89.,150.,pos.x)*(1.-smoothstep(-143.,-61.,pos.y));
    float cap=smoothstep(265.,331.,pos.z)*(1.-smoothstep(10.,16.,collapse));
    float over=clamp(.16+.59*cap+.34*(1.-smoothstep(78.,120.,pos.x))-.29*gold,0.,1.);
    float crest=clamp(.67*shade.x+.31*shade.y+.56*direct+.49*(rimLit-.4)+.16*rollB.x+.17*rollB.y,.0,1.);
    float relief2=clamp(1.19*rollB.y+.44*rollB.x+.34*reliefFine+.22*micro,-.67,.67);
    float scatter=clamp(.21+.52*crest+.138*gold-.23*over+.24*relief2,.065,.93);
    vec3 skyTint=mix(vec3(1.02,.956,.867),vec3(1.058,.946,.75),gold);
    vec3 powder=scatter*skyTint+vec3(.015,.014,.041)*(1.-crest);
    dust=mix(dust,powder,localSouth*(.68+.16*over+.06*gold));
    smoke*=1.-localSouth*(.11+.26*over+.11*cap);
    sooty*=1.-localSouth*(.18+.26*over+.1*cap);
   }
   if(smallAir>.001){
    // A grazing light picks out the rounded, sunward ends of the billows.
    vec3 localShade=inLight(closeUp,pp,dims);
    if(transition>.001)localShade=mix(localShade,atlas(lightB,farWarp,lB).xyz,transition);
    float grazing=clamp((thick(m)-litMass)/(thick(m)+litMass+.009),-.94,.94);
    float nearGrad=clamp(grazing*.61+direct*.29+.21*(localShade.z-.5),-.62,.71);
    float lightReach=clamp(.84*localShade.x+.16*shade.x,0.,1.);
    float skyLight=clamp(.83*localShade.y+.17*shade.y,0.,1.);
    float late=smoothstep(14.,24.,collapse);
    float lowAir=1.-smoothstep(65.,184.,pos.z);
    float capFlow=smoothstep(4.27,5.97,collapse)*(1.-smoothstep(10.93,16.67,collapse));
    float elapsed=collapse-8.;
    float travel=max(0.,elapsed);
     float descent=min(3.,travel);
     float drop=6.43*descent*descent;
     // Fine texture follows the accelerated descent for three seconds.
     // Then shed speed into the spreading front, conserving displacement.
     float afterDrop=max(0.,travel-descent);
     drop+=10.22*afterDrop+62.392*(1.-exp(-afterDrop/2.2));
     float rightBank=smoothstep(-114.,-69.,pos.y);
    vec3 pinwheel=vec3(4.8,-7.61,7.22)*elapsed-vec3(0.,0.,drop);
    pinwheel.xy+=rightBank*vec2(-4.38,6.82)*min(0.,elapsed);
    vec3 windSmall=pos-pinwheel;
    vec3 curl2=sampleNoise(windSmall*.21).rba-.5;
    vec4 ridges=bend(windSmall*.589+curl2*.73,sunStep*.639);
    vec4 granule=bend(windSmall*1.48+curl2*.61,sunStep*1.41);
    float veins=clamp(1.21*granule.y+.28*granule.x+.07*granule.z,-.48,.51);
    float ridgeLight=clamp(2.18*ridges.y+.22*ridges.x,-.4,.47);
    float detailLight=clamp(.43*rollB.y+.119*rollB.x+.13*reliefFine+.048*micro,-.17,.2);
    float carving=1.24*ridgeLight+.88*veins+detailLight;
    float sunFace=smoothstep(-.092,1.11,.523*lightReach+.806*nearGrad+.19*skyLight+.911*carving);
    float folds=clamp(.064+.49*sunFace+.09*skyLight+.093*nearGrad+.09*lightReach
                   +.32*ridgeLight+.205*veins+.31*detailLight,.037,.932);
    // Diffuse skylight still reaches the north side of the descending
    // dust. Use local light and density gradients to shade each crown.
    // Keep the soot and pale dust channels separate in mixed cells.
    float daySide=smoothstep(20.,134.,pos.x);
    float ambient=clamp(.132+.093*daySide+.074*skyLight-.092*lowAir,.08,.31);
    float scored=.71*folds+.26*lightReach+.12*skyLight;
    vec3 powder=vec3(.047,.041,.043)+vec3(.986,.928,.854)*clamp(ambient+scored,.104,.966);
    float fresh=smoothstep(3.58,5.84,collapse)*(1.-smoothstep(13.,20.64,collapse));
    float heightFa=smoothstep(106.,206.,pos.z);
    float face=smoothstep(66.,131.,pos.x-.18*(pos.y+108.));
    float under=1.-smoothstep(274.,335.,pos.z-4.35*ridges.x);
    float over=smoothstep(292.,332.,pos.z-5.19*ridges.x)*(1.-smoothstep(10.,15.,collapse));
    if(fresh>0.){
     vec3 delta=pos-bankA;
     float crown=1.-smoothstep(.78,1.87,length(delta/vec3(18.,25.,17.)));
     float lip=1.-smoothstep(4.,21.,abs(pos.z-bankB.z+2.));
     float directSun=clamp(.55*lightReach+.23*skyLight+.24*nearGrad+.25*folds+.086*rimLit,0.,1.);
     float lit=smoothstep(.074,.823,directSun+.168*carving);
     float multiple=.207+.096*face+.102*under+.062*lip+.049*crown+.064*skyLight;
     float white=clamp(multiple+.404*lit+.189*folds+.202*carving-.142*over,.109,.994);
     vec3 reflected=vec3(.011,.018,.051)*(1.-lit);
     vec3 capLight=mix(vec3(.88,.879,.89),vec3(1.087,1.018,.928),.37+.63*lit);
     vec3 surface=reflected+capLight*white;
     // Alternating rolling lips and dark lee slopes on the edge, with
     // the same normal in every view, including the street cameras.
     surface+=vec3(.085,.057,.033)*(lip+.52*crown)*(.31+lit);
     float turning=1.-smoothstep(-105.,-74.,pos.y);
     float glint=smoothstep(111.,152.,pos.x-3.42*ridges.x+2.17*whorls);
     float shadow=smoothstep(5.94,7.94,collapse)*(1.-smoothstep(11.79,16.,collapse));
     float occlude=shadow*turning*smoothstep(202.,272.,pos.z)*(1.-glint);
     surface*=1.-.67*occlude;
     surface=mix(surface,surface*vec3(1.05,.978,.799),.91*shadow*turning);
     surface+=vec3(.163,.154,.138)*edgeField*(lit-.5);
     powder=mix(powder,surface,fresh*heightFa);
    }
    // The advancing ground bank catches direct sun beneath the settling veil.
    if(collapse>14.){
     float river=smoothstep(114.,186.,pos.x);
     float amber=smoothstep(14.,21.9,collapse)*(1.-smoothstep(29.,40.,collapse));
     vec3 rel=pos-upCrest;
     // The advancing ridge catches light across its crest. The portion
     // below the returning bank remains in shadow along the street.
     float bearing=dot(rel.xy,vec2(.69,-.724));
     float ridge=clamp(2.6*rollB.x+.73*macro.x-.41,-.9,1.);
     float slope=rel.z-.07*bearing+.092*rel.y+7.67*ridge;
     float run=smoothstep(-45.,4.,rel.x)*smoothstep(-77.,-24.,rel.y);
     float exposed=smoothstep(-45.,2.,slope+.11*rel.x+4.83*nearGrad+9.*skyLight);
     float shadeWest=smoothstep(35.,115.,pos.x+.57*(pos.y+118.));
     float hood=1.-smoothstep(233.,289.,pos.z);
     float pillar=1.-smoothstep(.43,1.82,length((pos.xy-vec2(101.,-134.))/vec2(23.,19.)));
     float wash=clamp(.129+.24*shadeWest+.037*skyLight+.21*folds+.076*hood+.331*pillar*hood-.052*lowAir,.095,.77);
     vec3 suspended=vec3(.027,.031,.065)+mix(vec3(.61,.608,.663),vec3(.99,.896,.704),shadeWest)*wash;
     float eastLine=clamp(.2+.59*run+.13*shadeWest+.19*nearGrad,0.,1.);
     float arc=clamp(.06+.24*skyLight+.75*lightReach+.076*ridge+.38*nearGrad+.22*ridgeLight,.0,1.);
     float crestSun=exposed*(.24+.76*eastLine);
     float glow=clamp(.043+.077*folds+(.37+.381*arc+.39*folds+.07*ridge)*crestSun,.06,.962);
     vec3 warm=vec3(.013,.017,.05)+vec3(1.,.899,.728)*glow;
     float bankMix=river*(1.-smoothstep(23.,91.,rel.z));
     powder=mix(powder,mix(suspended,warm,bankMix),amber*.981);
    }
    float fill=smoothstep(3.8,5.55,collapse)*smallAir;
    float highVeil=smoothstep(254.,332.,pos.z)*fresh;
    float scatter=clamp(.32*folds+.46*lightReach+.14*skyLight+.2*nearGrad,.02,.98);
    vec3 charred=vec3(.079,.082,.107)+vec3(.347,.336,.347)*scatter;
    vec3 haze=vec3(.204,.193,.186)+vec3(.632,.594,.517)*(.73*folds+.15*daySide+.14*skyLight);
    haze=mix(haze,charred,.31+.62*highVeil);
    dust=mix(dust,powder,fill);
    smoke=mix(smoke,haze,fill);
    sooty=mix(sooty,charred*.84,fill);
    // The dense folds just below the dark cap scatter light from
    // above. The east-facing crests stay brighter than the recesses
    // and the opposite face remains in shadow.
    float crestPhase=smoothstep(3.16,4.38,collapse)*(1.-smoothstep(8.1,11.61,collapse));
    float upperBank=smoothstep(247.,283.,pos.z)*(1.-smoothstep(318.,366.,pos.z));
    float backSky=smoothstep(4.33,6.78,collapse)*(1.-smoothstep(8.74,13.4,collapse));
    float southWall=1.-smoothstep(-152.,-78.,pos.y);
    float highLight=backSky*southWall*upperBank;
    float shape=clamp(.8*crestPhase*upperBank+.33*highLight,0.,1.);
    float relief=clamp(.51+1.88*ridges.y+.56*ridges.x+.62*nearGrad+.19*direct,.05,.96);
    float edge=shape*smoothstep(.24,.81,relief);
    vec3 cream=vec3(.74,.669,.576)+vec3(.34,.339,.327)*relief;
    dust=mix(dust,cream,.39*edge);
    float reflected=(.17+.29*lightReach)*shape*(.58+.42*relief);
    smoke=mix(smoke,cream,reflected*.66);
    sooty=mix(sooty,cream,reflected*.47);
    float edgeLuma=clamp(.205*veins+.248*ridgeLight+.19*detailLight,-.098,.123);
    dust+=edgeLuma*fill*vec3(.917,.872,.786)*(1.-.66*late);
   }
   if(running>.0&&sizesB.x*lB.x>2110.){
    float lip=running*smoothstep(2110.,2690.,sizesB.x*lB.x);
    float ridges=clamp(.117*micro+.117*whorls+.19*direct,-.177,.214);
    vec3 lit=vec3(.308,.297,.286)+vec3(.699,.669,.625)*max(.01,brighten+ridge+ridges);
    dust=mix(dust,lit,.81*lip);
   }
   vec3 col=dust*weight.x+smoke*weight.y+sooty*dark;
   // Light and shade on the two rolls outside the NE corner. The
   // centres follow the footage. No screen-space overlay or alpha boost.
   if(st>.68&&st<8.&&pos.x>22.&&pos.x<143.&&pos.y> -113.&&pos.z>247.&&pos.z<376.){
    float top=0.,shadeFold=0.;
    vec3 dent=vec3(.66*micro,1.97*whorls,1.78*rollB.z+.61*micro);
    for(int i=0;i<6;i++){
     vec3 q=(pos-rollLamp[i].xyz+dent)*vec3(rollLamp[i].ww,rollScale[i].x);
     float span=dot(q,q);
     float amp=(1.-smoothstep(.35,3.44,span))*rollScale[i].y;
     float normal=dot(q,vec3(.629,-.138,.765))*inversesqrt(.32+span);
     float sunward=clamp(.59+.75*normal+.79*rollB.y+.149*micro+.313*direct,0.,1.);
     top=max(top,sunward*amp);
     shadeFold=max(shadeFold,(1.-sunward)*amp);
    }
    float fresnel=clamp(.46+1.29*rollB.y+.36*direct+.27*reliefFine+.33*whorls,.029,1.);
    col*=1.-.45*shadeFold;
    col=mix(col,vec3(.61,.535,.417)+vec3(.496,.465,.458)*fresnel,.343*top);
    // The lower lip rolls out in the gap between the darker lobes.
    float rising=smoothstep(2.6,4.33,st)*(1.-smoothstep(5.35,7.51,st));
    vec3 lipP=(pos-vec3(98.,-71.,280.-(st-4.5)*12.4)+dent)/vec3(12.,14.,18.);
    float lipFace=rising*(1.-smoothstep(.32,2.12,dot(lipP,lipP)))*weight.x;
    float frill=clamp(.46+.76*fresnel+.38*lipP.z,.06,1.);
    col=mix(col,vec3(1.07,.962,.809)*frill,.467*lipFace);
    // More relief in the separation between the two advancing rolls.
    float airFront=smoothstep(2.43,4.05,st)*(1.-smoothstep(5.5,7.36,st))
     *smoothstep(254.,276.,pos.z)*(1.-smoothstep(324.,359.,pos.z))
     *smoothstep(-100.,-80.,pos.y)*(1.-smoothstep(-49.,-25.,pos.y))
     *smoothstep(52.,72.,pos.x)*(1.-smoothstep(108.,126.,pos.x));
    col+=airFront*(.245*(col-.38)+vec3(.083,.066,.041)*(fresnel-.42));
   }
   if(ne>.003){
     float tip=smoothstep(-.079,.092,capRelief+.021*rollB.z+.027*direct);
     float rim2=smoothstep(-.16,.16,capRise+.28*rollB.x);
     float lum=dot(col,vec3(.28,.59,.13));
     // Side lighting of a turning density surface. The tiny directional
     // gradient is lost if we clamp its sum with the large field gradient.
     float foldSun=clamp(.51+3.19*capRelief+.82*rollB.x+.087*rollB.z,.0,1.);
     float sunlit=clamp(.61*shade.x+.113*direct+.19*tip+.087*rim2,0.,1.);
     float curve=clamp(.39+.23*direct+.71*capLight+.34*shade.x-.166*rolled,0.,1.);
     float key=.25*lum+.264*sunlit+.218*tip+.21*foldSun+.308*curve-.22+.089*rim2;
     key=smoothstep(-.084,1.016,key+.19*capLight+.59*capRelief);
     vec3 warmTop=mix(vec3(.216,.19,.197),vec3(1.04,.951,.801),key);
     float airMix=ne*clamp(.64*weight.x+.62*rolled+.081,0.,.994)*(1.-smoothstep(.04,.61,weight.z));
     float grit=clamp(weight.x+.15*rolled,0.,1.);
     float shadeWall=smoothstep(-78.,-57.,pos.y)*(1.-smoothstep(83.,96.,pos.x))
       *(1.-smoothstep(296.,313.,pos.z))*(1.-smoothstep(.01,.85,rolled));
     shadeWall*=1.-.77*smoothstep(284.,306.,pos.z);
     float northLip=smoothstep(50.,75.,pos.x)*(1.-smoothstep(81.,90.,pos.x))
       *smoothstep(-63.,-48.,pos.y)*smoothstep(274.,291.,pos.z);
     float overhang=smoothstep(74.,90.,pos.x)*smoothstep(-78.,-62.,pos.y)
       *(1.-smoothstep(-55.,-44.,pos.y))*smoothstep(248.,260.,pos.z)
       *(1.-smoothstep(281.,294.,pos.z));
     shadeWall*=1.-.96*max(northLip,overhang);
     float northInk=ne*shadeWall*smoothstep(1.85,3.74,collapse)*(1.-smoothstep(5.5,6.9,collapse));
     warmTop=mix(warmTop,vec3(.108,.104,.16)+vec3(.238,.202,.194)*key,shadeWall*.95);
     col=mix(col,col*vec3(.41,.42,.54)+vec3(.024,.023,.073),northInk);
     col=mix(col,warmTop,airMix);
     col+=ne*vec3(1.,.91,.77)*(.047*(tip-.48)+.027*rollB.z+.045*capRelief);
     float fadeLow=(1.-smoothstep(271.,292.,pos.z))*smoothstep(-80.,-63.,pos.y);
     col=mix(col,mix(vec3(.13,.13,.166),vec3(.241,.214,.194),key),.51*fadeLow*ne*(1.-rolled));
     vec3 clay=vec3(.189,.149,.121)+vec3(.69,.635,.535)*(.58*key+.28*lum+.18*tip);
     float hazeLip=smoothstep(-63.,-36.,pos.y)*smoothstep(51.,67.,pos.x)
       *smoothstep(246.,282.,pos.z)*(1.-smoothstep(284.,303.,pos.z));
     col=mix(col,clay+(vec3(.138,.101,.063)*smoothstep(3.56,5.87,collapse)),(.61+.35*weight.x)*hazeLip*ne);
     vec3 chalk=vec3(.219,.166,.144)+vec3(.827,.796,.682)*clamp(.84*key+.09*lum+.127*tip+.014,0.,1.);
     col=mix(col,chalk,.91*overhang*weight.x*ne);
     float eastSky=smoothstep(271.,309.,pos.z)*(1.-smoothstep(325.,351.,pos.z))*
       smoothstep(91.,100.,pos.x)*(1.-smoothstep(-79.,-69.,pos.y));
     vec3 brow=mix(vec3(.162,.132,.131),vec3(1.083,.937,.749),clamp(.67*key+.23*tip+.14*sunlit,0.,1.));
     col=mix(col,brow,.65*eastSky*ne*weight.x);
     col=mix(col,vec3(.088,.084,.095)+col*.29,ne*eastSky*(1.-rolled)*.59*(1.-weight.z)*(1.-.62*weight.x));
     // Small folds on the sunlit surface share a dark curved underside.
     float ledge=clamp(rolled+.35*weight.x,0.,1.)*(1.-weight.z);
     float gradient=clamp(.188+1.24*capShadow+2.56*capRelief+.061*direct+.039*rollB.z,-.21,1.12);
     float bounced=.043+.13*shade.x+.082*foldSun+.14*gradient;
     float skin=smoothstep(.16,.96,.68*gradient+.26*sunlit+.12*rim2);
     vec3 linear=mix(vec3(.171,.148,.163),vec3(.82,.714,.587),skin*.863)+vec3(1.,.87,.68)*bounced*.65;
     col=mix(col,linear,.76*rolled*(1.-weight.z));
     float vein=clamp(.325*capRelief+.079*(foldSun-.5)+.04*rollB.z,-.113,.123);
     col+=ne*ledge*vec3(1.,.87,.64)*vein;
     col+=ne*(1.-grit)*vec3(-.038,-.022,.012);
     // The loose curtain hangs in shadow below the top light.
     float hanging=ne*smoothstep(3.62,5.26,collapse)*(1.-smoothstep(6.33,7.44,collapse))*
       smoothstep(-71.,-44.,pos.y)*(1.-smoothstep(247.,291.,pos.z));
     col=mix(col,col*.33+vec3(.061,.043,.088),.86*hanging*(1.-.51*rolled));
     float mantle=smoothstep(294.,334.,pos.z)*smoothstep(76.,94.,pos.x)*smoothstep(-87.,-65.,pos.y);
     float highShade=smoothstep(285.,326.,pos.z)*smoothstep(119.,143.,pos.x)*(1.-smoothstep(-113.,-91.,pos.y));
     col=mix(col,col*vec3(.43,.37,.44)+vec3(.04,.034,.04),.86*highShade*ne);
     col+=ne*mantle*vec3(.052,.027,.011)*(1.-weight.z);
     // Light grey loose veil dropping between the two banks. The finer
     // displacements remain in the dense regions above and behind it.
     float drift=smoothstep(-69.,-54.,pos.y)*(1.-smoothstep(-40.,-23.,pos.y))*
      smoothstep(56.,72.,pos.x)*(1.-smoothstep(84.,105.,pos.x))*
      smoothstep(255.,285.,pos.z)*(1.-smoothstep(300.,316.,pos.z));
     col=mix(col,col*.57+vec3(.248,.204,.166),drift*ne*.844*(1.-.45*rolled));
     // Reflected daylight on the fresh folds next to the pale perimeter.
     // The low exposed roll comes into that light later than the ridge.
     float later=smoothstep(3.92,5.17,collapse);
     float northeast=smoothstep(77.,98.,pos.x)*(1.-smoothstep(109.,129.,pos.x))*
       smoothstep(-101.,-83.,pos.y)*(1.-smoothstep(-54.,-42.,pos.y));
     float underWall=smoothstep(248.,264.,pos.z)*(1.-smoothstep(284.,301.,pos.z));
     float white=ne*northeast*(.122+.331*underWall+.28*underWall*later);
     float visible=smoothstep(.15,.74,.55*shade.x+.28*tip+.43*key+.067*rollB.x);
     vec3 bounce=vec3(1.,.866,.654)*(.061+.235*visible+.29*key+.091*tip);
     col+=bounce*white*(1.-clamp(col*.74,0.,.976))*(1.-weight.z);
     float rimSide=smoothstep(-81.,-61.,pos.y)*(1.-smoothstep(-42.,-24.,pos.y))*
       (1.-smoothstep(82.,99.,pos.x))*smoothstep(281.,304.,pos.z)*(1.-smoothstep(314.,334.,pos.z));
     col+=ne*rimSide*(1.-weight.z)*vec3(1.,.855,.619)*
       (.016+.074*visible+.081*tip-.062*later);
     // An exposed cap over a denser bank with a cool underside.
     float exposed=smoothstep(-52.,-39.,pos.y)*smoothstep(62.,75.,pos.x)*(1.-smoothstep(86.,102.,pos.x));
     col+=rolled*vec3(1.,.875,.645)*(.119*visible+.099*tip-.071)*exposed;
     col=mix(col,col*vec3(.73,.74,.92)+vec3(.009,.005,.028),
      ne*exposed*(1.-smoothstep(274.,302.,pos.z))*(1.-.89*rolled));
     float coreSide=smoothstep(-80.,-64.,pos.y)*(1.-smoothstep(-57.,-35.,pos.y));
     float sinking=smoothstep(248.,261.,pos.z)*(1.-smoothstep(267.,279.,pos.z));
     float crestDark=smoothstep(280.,290.,pos.z)*(1.-smoothstep(302.,315.,pos.z));
     // The northern curtain remains in the shade of the expanding canopy.
     float sideFall=(1.-smoothstep(79.,94.,pos.x))*coreSide;
     col=mix(col,vec3(.111,.099,.162)+col*vec3(.246,.244,.273),
      .83*ne*sideFall*(1.-smoothstep(278.,295.,pos.z)));
     float cool=ne*coreSide*crestDark*(1.-visible*.57)*smoothstep(3.15,4.52,collapse);
     col=mix(col,vec3(.047,.036,.054)+col*vec3(.48,.47,.56),cool*.77*(1.-weight.z));
     float spill=ne*northeast*sinking*later;
     col+=vec3(.218,.17,.108)*spill*(.63+.89*visible)*(1.-.65*col);
     col-=max(vec3(0.),col-.877)*.37*ne*(1.-weight.z);
    }
    float warmReturn=clamp(.45+direct*.79+.45*capRelief+.3*shade.x+.14*rollB.x,0.,1.);
    vec3 bandColor=vec3(.624,.554,.493)+warmReturn*vec3(.426,.401,.361);
    bandColor+=vec3(.081,.067,.061)*clamp(.62*whorls+.53*micro+capRelief,-.5,.46);
    col=mix(col,bandColor,.94*returnBand*weight.x);
   if(st>=-3342.&&st< -2750.&&pos.z>275.){
    float strength=smoothstep(-3341.,-3289.,st)*(1.-smoothstep(-3241.,-2980.,st));
    float sunlit=smoothstep(278.,319.,pos.z)*smoothstep(52.,99.,pos.x);
    float roll=clamp(.173+.43*rimLit+.26*shade.x+.38*rollB.x,.07,.94);
    col=mix(col,vec3(.62,.582,.499)+vec3(.427,.4,.394)*roll,sunlit*strength*.47);
   }
   if(litLip>.0001){
    float returned=clamp(.61+1.25*rollB.y+.41*reliefFine+.27*rollB.x+.33*direct,.32,.968);
    vec3 bounced=vec3(.074,.064,.061)+vec3(.931,.821,.552)*returned;
    col=mix(col,bounced,.77*min(1.,litLip));
   }
   float lowSun=smoothstep(22100.,31000.,ts);
   col=mix(col,col*vec3(1.106,1.018,.936)+vec3(.073,.063,.060),lowSun);
   if(evening>.003){
    // Let skylight reach the cream coloured, sunward side of the
    // warm dust. Maintain darker folds to the east and under the lip.
    float wrap7=1.-smoothstep(153.,314.,pos.x);
    float day7=clamp(.08+.38*shade.x+.36*shade.y+.164*rimLit+.119*whorls,.01,.99);
    float bright7=smoothstep(87.,153.,pos.z)*(.227+.773*wrap7);
    float backing7=smoothstep(41.,118.,pos.y);
    float cast7=1.-.25*backing7*(.81+.19*day7)*(1.-smoothstep(6.5,11.,seventh));
    vec3 cream7=(vec3(.614,.601,.554)+vec3(.69,.622,.528)*day7)*cast7;
    col*=mix(vec3(1.),vec3(1.076,.979,.894),evening*(1.-wrap7));
    col=mix(col,cream7,clamp(.85*evening*bright7*(1.-.48*dark),.0,.84));
   }
   if(second>.5 && hit>.005 && impact<8.85){
    float scatter=smoothstep(.008,.172,base.b*4.2+m.b*1.83+hot*.61)*(1.-smoothstep(1.12,8.85,impact));
    col+=vec3(.35,.144,.044)*scatter*hit*(1.-weight.z);
   }
   if(weight.z>.0002){
    float q=clamp(-.154+hot*.46+min(.233,m.b*.69)+(fb-.432)*2.47+.161*(1.-shade.y)+ridge*1.22+.43*(macro.g-macro.b),0.,1.);
    q+=second*(.42*(1.-smoothstep(.99,1.78,impact))-.124*smoothstep(1.34,2.78,impact)+.08*smoothstep(4.4,6.94,impact));
    vec3 red=mix(vec3(.196,.048,.023),vec3(1.25,.39,.067),smoothstep(.106,.54,q));
    vec3 ember=mix(red,vec3(1.32,.877,.217),smoothstep(.50,.85,q));
    ember=mix(ember,vec3(1.47,1.16,.71),smoothstep(.78,1.,q));
    float first=1.-step(989.,ts-300.);
    ember*=mix(vec3(1.),vec3(1.,.67,.61),first*blast);
    float l=clamp(weight.z*1.13+.61*whorls+.39*(macro.r-macro.b)+.4*micro,0.,1.);
    float p=clamp(second*smoothstep(1.44,3.87,impact)*(1.-smoothstep(9.4,12.,impact)),0.,1.);
    if(corner>.004){
     float spring=smoothstep(2.75,3.62,collapse);
     vec3 orange=mix(vec3(.812,.122,.022),vec3(1.31,.512,.147),clamp(.37+whorls*.87+micro*.56+.25*spring,0.,1.));
     vec3 amber=mix(vec3(.812,.305,.119),vec3(1.33,.868,.356),clamp(.39+.56*whorls+.4*micro+.18*direct,0.,1.));
     orange=mix(orange,amber,.74*spring);
     ember=mix(ember,orange,corner*.908);
    }
    vec3 hotCell=mix(mix(sooty,smoke,.55),ember,smoothstep(.14,.556,l));
    col+=mix(ember,hotCell,p)*weight.z;
    if(glowing>.001){
     vec3 warmLight=vec3(1.14,.651,.324)+vec3(.26,.19,.081)*whorls;
     col=mix(col,warmLight,glowing*smoothstep(.009,.39,weight.z)*.85);
    }
    col+=second*weight.z*(1.-smoothstep(1.46,2.07,impact))*vec3(.131,.116,.032);
   }
   col+=rim*vec3(.91,.82,.68)*shade.x;
   if(lateSouth>.5&&collapse>4.8&&collapse<15.2&&pos.x>62.&&pos.y< -55.&&pos.z>93.){
    // Light reaches the advancing bank underneath a much darker overhang.
    // Use the moving world-space ridges, never a screen-space opening.
    vec3 top=pos-bankA,low=pos-bankB;
    float phase=smoothstep(4.8,7.38,collapse)*(1.-smoothstep(11.91,15.2,collapse));
    float stage=smoothstep(8.61,10.91,collapse);
    vec3 u=vec3(.61,.79,.0),up=vec3(.412,-.318,.854);
    float x=dot(top,u),h=dot(top,up),bx=dot(low,u),bh=dot(low,up);
    float folded=clamp(1.48*rollB.y+.78*rollB.x+.67*reliefFine+.37*micro+.45*fineLuma,-1.,1.);
    float warp=2.02*micro+3.2*whorls+1.68*rollB.x;
    float tip=1.-smoothstep(.44,1.36,length(vec2((x+1.5+h*.32+warp)/15.6,(h-2.3+warp+folded)/(8.7+stage*6.8))));
    float lip=(1.-smoothstep(-3.,11.,bh-warp-.84*folded+.319*bx-3.+stage*26.))
                *smoothstep(-23.,-2.,bx+warp+.13*h+3.*stage);
    float fin=1.-smoothstep(.63,1.33,length(vec2((bx+1.-bh*.051+warp)/14.5,(bh-3.+warp)/21.8)));
    float sun=max(max(tip*.59,fin*stage*.84),max(lip,litLip*.97));
    float v=dot(col,vec3(.295,.587,.118));
    float key=clamp(.416+.74*(v-.56)+.19*folded,.04,1.);
    vec3 cool=vec3(.067,.073,.127)+vec3(.144,.141,.164)*clamp(.11+key*.84,.083,1.);
    vec3 glow=mix(vec3(.243,.19,.147),vec3(1.023,.956,.729),key);
    float east=phase*smoothstep(63.,114.,pos.x+warp)*(1.-smoothstep(-91.,-55.,pos.y))*
                  smoothstep(96.,201.,pos.z)*(1.-smoothstep(326.,412.,pos.z));
    col=mix(col,mix(cool,glow,sun),.906*east);
   }
   col=mix(col,Air,clamp((1.-exp(-.000152*max(0.,now-230.)))*.90,0.,.248)*(1.-lowerWall*.29));
   // Extinction in the shadow of the south face and the overlying bank.
   // The streamers below roll out of this shadow at different heights.
   if(lateSouth>.5&&collapse>3.78&&collapse<21.4&&pos.z<490.){
    float stage=smoothstep(4.21,6.43,collapse)*(1.-smoothstep(13.21,21.36,collapse));
    float edge=pos.x+3.71*whorls+3.26*micro+.561*(pos.y+118.)+.121*(281.-pos.z);
    float bank=1.-smoothstep(40.,103.,edge);
    float underside=smoothstep(70.,166.,pos.z)*(1.-smoothstep(358.,446.,pos.z));
    float south=smoothstep(.155,.84,dir.y);
    float front=1.-smoothstep(-95.,-64.,pos.y);
    float unlit=stage*bank*(.35+.65*underside)*(.38+.62*max(front,south));
    float v=dot(col,vec3(.286,.594,.12));
    float q=clamp(.185+.41*v+.065*whorls+.016*micro,.106,.61);
    vec3 umbra=q*vec3(.829,.948,1.046);
    col=mix(col,umbra,unlit*(.66+.33*south));
    // Sunlight on the outboard curtain behind the eastern fragment.
    float flank=smoothstep(85.,139.,pos.x)*(1.-smoothstep(-111.,-41.,pos.y))*
     smoothstep(118.,181.,pos.z)*(1.-smoothstep(289.,338.,pos.z));
    col=mix(col,vec3(.26,.239,.195)+vec3(.77,.707,.59)*(v+.12*whorls+.108*micro),flank*south*stage*.88);
   }
   // Low sunlight grazes the east side of the folds. The middle of
   // the larger, lofted head remains in shadow under the older plume.
   if(capK>.002){
    float zMix=smoothstep(144.,518.,pos.z);
    vec2 centre=vec2(1.69+2.21*zMix,-.84-1.87*zMix)*loftAge-vec2(16.,3.);
    float flank=dot(pos.xy-centre,normalize(Sun.xy+vec2(.001,.003)))+(pos.z-294.)*.114;
    float east=smoothstep(-99.-.80*loftAge,53.+.42*loftAge,flank);
    float shadeHead=clamp(.134+.59*dirLight+.27*shade.y+.47*caustic.y+.21*direct+.117*micro,0.,1.);
    float key=clamp(.19+.63*shadeHead+.202*(rimLit-.47)+.13*caustic.y+.241*direct,.03,1.);
    float penumbra=smoothstep(210.,285.,pos.z)*(1.-smoothstep(340.,432.,pos.z));
    float caplight=.19*penumbra+.135*smoothstep(22.,101.,loftAge);
    key=clamp(key+caplight*(1.0-key)+.117*abs(caustic.y)+.13*east+.08,0.,1.);
    float scallop=smoothstep(.249,.945,key);
    vec3 edgeShade=mix(vec3(.105,.116,.148),vec3(1.04,.958,.807),key*.43+.57*scallop);
    vec3 coreShade=vec3(.094,.099,.129)+vec3(.402,.416,.428)*key;
    vec3 surface=mix(coreShade,edgeShade,clamp(east*.795+.128*key+.11*penumbra,.0,1.));
    vec3 streetTint=mix(vec3(.153,.149,.146),vec3(1.073,1.,.849),smoothstep(.215,.925,key));
    surface=mix(streetTint,surface,clamp(stemAir+.49*smoothstep(129.,259.,pos.z),.0,1.));
    if(southLoft){
     float rising=smoothstep(16.,45.,loftAge);
     float brightEdge=smoothstep(47.,134.,pos.x+.56*pos.y);
     float scatter=smoothstep(27.,107.,loftAge);
     float collar=smoothstep(36.,100.,loftAge)*(1.-smoothstep(290.,372.,pos.z));
     float sunlit=smoothstep(176.,243.,pos.z)*(1.-smoothstep(271.,378.,pos.z));
     float cream=clamp(.24+.48*brightEdge+.42*collar+.22*sunlit-dark-.69*wind,.0,1.);
     float k=clamp(.043+.68*key+.17*rimLit+.133*caustic.y+.12*direct,.0,1.);
     vec3 amber=mix(vec3(.196,.185,.213),vec3(1.07,1.0,.919),k);
     vec3 bank=mix(vec3(.159,.164,.211),vec3(.54,.515,.51),k);
     surface=mix(bank,amber,(.51+.49*rising)*cream);
     surface+=scatter*vec3(.087,.078,.072);
     surface=mix(surface,vec3(.165,.174,.212),.122+.122*(1.-rising));
    }else {
     // Light wraps around the collar, leaving a quieter shadow along
     // the stem where the upper volume blocks the direct sunlight.
     float swell=smoothstep(18.,125.,loftAge);
     float h=pos.z-.90*max(0.,loftAge-33.);
     float edge=clamp(.22*caustic.z+1.52*key-.21,0.,1.);
     float crown=smoothstep(195.,316.,h)*(1.-smoothstep(338.,428.,h));
     float stem=smoothstep(136.,213.,h)*(1.-smoothstep(216.,298.,h));
     float head=smoothstep(386.,510.,h);
     vec3 sunFace=mix(vec3(.247,.217,.204),vec3(1.07,1.0,.864),edge);
     float directFace=smoothstep(.35,.93,east+.21*rimLit);
     vec3 shaft=mix(vec3(.144,.151,.207),vec3(.44,.417,.393),key);
     shaft=mix(shaft,sunFace,directFace*(.35+.38*key));
     surface=mix(surface,shaft,.83*stem);
     surface=mix(surface,vec3(.107,.132,.193)+surface*.309,head*(.57-.41*east));
     surface=mix(surface,sunFace,crown*(.13+.55*swell)*(.60+.4*east));
     surface=mix(surface,sunFace,(1.-smoothstep(90.,236.,pos.z))*.23);
    }
    col=mix(col,surface,capK*(.735+.214*stemAir));
   }
   // Small-angle forward scattering differentiates the side facing
   // the sun from its underside on the reverse sight line.
   if(southLoft&&loftAge>=-3800.&&loftAge<1350.){
    float limb=smoothstep(.14,.595,dot(Sun,dir));
    float head=smoothstep(219.,432.,pos.z);
    float lightRay=limb*(.13+.085*head+.31*dirLight+.158*rimLit+.096*direct);
    vec3 tint=mix(vec3(.253,.318,.417),vec3(1.10,1.06,.98),clamp(.17+.75*brighten+.21*rimLit,.0,1.));
    float att=1.-smoothstep(.035,.36,hot);
    // The higher sun-facing edge brightens through the backlit upper smoke.
    float oldSmoke=smoothstep(215.,440.,pos.z)*smoothstep(.05,.57,wind);
    float floorHaze=smoothstep(17.,54.,loftAge)*(1.-smoothstep(325.,530.,loftAge));
    float milk=limb*att*(.141+.53*oldSmoke+.10*floorHaze);
    col=mix(col,tint,clamp(lightRay*att+milk*(1.-lightRay),.0,.89));
    float cool=(1.-smoothstep(15.,240.,pos.z))*limb;
    col=mix(col,col*vec3(.63,.78,.937)+vec3(.002,.008,.03),cool*.78);
    float residual=stemGate*smoothstep(.16,.58,wind)*smoothstep(186.,362.,pos.z);
    col=mix(col,vec3(.213,.231,.296)+.24*col,.34*residual);
   }

   float w=(1.-accum.a)*strength;
   accum+=w*vec4(col,1.);
  }
  now+=jump;
 }
 return accum;
}
void main(){
 vec3 ro=origin;
 vec4 q=rayMatrix*vec4(st*2.-1.,.75,1.);
 vec3 dir=normalize(q.xyz);
 float depth=texture2D(solidDepth,st).r;
 float d=camNear*camFar/(camFar-depth*(camFar-camNear));
 float stop=d/max(.1,dot(dir,viewAxis));
 vec3 inv=1./(dir+vec3(.0000001));
 vec2 a=entry(ro,inv,lowA,sizesA*lA.x),b=entry(ro,inv,lowB,sizesB*lB.x);
 a=vec2(max(0.,a.x),min(a.y,stop));b=vec2(max(0.,b.x),min(b.y,stop));
 if(b.x>=b.y){gl_FragColor=vec4(0.);return;}
 vec4 accum=vec4(0.);
 float seed=hash(floor(gl_FragCoord.xy));
 float incA=sizesA.x*stepScale,incB=min(sizesB.x,sizesB.z)*stepScale;
 if(sizesB.x*lB.x>2130.){
  incB=max(incB,(b.y-b.x)/295.);
  incA=max(incA,(a.y-a.x)/295.);
 }
 vec4 cloud=tracePath(ro,dir,a,b,incA,incB,seed);
 // Integrate extinction from the geometry towards the light. The narrow
 // shadows stay on the ribs as the two small puffs pass in front of them.
 if(collapse>1.43&&collapse<8.67&&cloud.a<.996){
  vec3 p=ro+dir*stop;
  float side=(1.-smoothstep(.48,1.82,abs(p.x-98.596)))*
    smoothstep(-116.,-97.,p.y)*(1.-smoothstep(-74.,-71.,p.y))*
    smoothstep(197.,245.,p.z)*(1.-smoothstep(306.,323.,p.z));
  if(side>.001){
   float scatter=0.;
   for(int j=0;j<10;j++){
    float v=float(j)+1.,s=.41*v*v;
    vec3 u=p+Sun*s;
    vec3 nearP=(u-lowA)/sizesA,farP=(u-lowB)/sizesB;
    vec3 extent=min(nearP,lA.xxx-nearP);
    float close=smoothstep(.5,4.,min(min(extent.x,extent.y),extent.z));
    vec4 m=atlas(fieldB,farP,lB);
    if(close>.002)m=mix(m,atlas(fieldA,nearP,lA),close);
    scatter+=.82*v*thick(m);
   }
   float amount=side*smoothstep(1.43,2.64,collapse)*(1.-smoothstep(7.04,8.67,collapse));
   float shade=(1.-exp(-.41*scatter))*.64*amount;
   cloud+=vec4(.148,.123,.144,1.)*(1.-cloud.a)*shade;
  }
 }
 gl_FragColor=cloud;
}`;
const joinFS=`
varying vec2 st;
uniform sampler2D solid,air,solidDepth;
uniform vec2 texel;
uniform float nearZ,farZ,blackPoint;
uniform vec4 displayGrade;
float z(vec2 p){float q=texture2D(solidDepth,p).r;return nearZ*farZ/(farZ-q*(farZ-nearZ));}
void main(){
 vec4 basePlate=texture2D(solid,st);
 vec3 plate=basePlate.rgb;
 vec4 f=texture2D(air,st);
 if(f.a>.0002){
  float d=z(st);
  vec2 base=(floor(st/texel-.5)+.5)*texel;
  vec2 u=clamp((st-base)/texel,0.,1.);
  vec4 wt=vec4(.0);vec4 sum=vec4(.0);float w=0.;
  for(int i=0;i<4;i++){
   vec2 id=vec2(mod(float(i),2.),floor(float(i)*.5));
   vec2 uv=base+id*texel;
   vec2 mix2=mix(1.-u,u,id);
   float x=abs(z(uv)-d);
   float value=mix2.x*mix2.y/(1.+.42*x);
   sum+=texture2D(air,uv)*value;w+=value;
  }
  if(w>.002)f=sum/w;
 }
 vec3 finalColor=plate*(1.-f.a)+f.rgb;
 // Keep real geometry in front and preserve normal smoke rendering on
 // every pixel except the explicitly marked anonymous model surfaces.
 float shown=(1.-smoothstep(.11,1.,basePlate.a))*step(.01,basePlate.a);
 finalColor=mix(finalColor,plate,.97*shown);
 if(displayGrade.a>0.){
  vec3 display=max(vec3(0.),finalColor);
  vec3 emulsion=pow(display,vec3(displayGrade.a))*displayGrade.rgb;
  finalColor=vec3(blackPoint)+emulsion;
 }
 gl_FragColor=vec4(finalColor,1.);
}`;
function noiseVolume(){
 const n=64,arr=new Uint8Array(n*n*n*4),r=gen(99744);
 for(let i=0;i<arr.length;i+=4){
  arr[i]=Math.floor(256*r());arr[i+2]=Math.floor(256*r());arr[i+3]=Math.floor(256*r())
 }
 for(let i=0;i<676;i++){
  const a=r()*64,b=r()*64,c=r()*64,s=6.73+r()*1.71;
  for(let z=-8;z<=8;z++)for(let y=-8;y<=8;y++){
   const py=y+Math.round(b),pz=z+Math.round(c);
   const d=(b-py)**2+(c-pz)**2;
   if(d>s*s)continue;
   const id=(pz&63)*4096+(py&63)*64;
   for(let x=-8;x<=8;x++){
    let px=x+Math.round(a),f=(s-Math.sqrt(d+(a-px)**2))*31;
    let j=(id+(px&63))*4+1;
    if(arr[j]<f)arr[j]=mn(255,f)
   }
  }
 }
 const tex=new T.Data3DTexture(arr,n,n,n);
 tex.format=T.RGBAFormat;tex.type=T.UnsignedByteType;tex.minFilter=tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;
 tex.needsUpdate=true;return tex
}
function rt(w,h,type=T.UnsignedByteType,depth=false){
 let r=new T.WebGLRenderTarget(w,h,{type,format:T.RGBAFormat,depthBuffer:depth,stencilBuffer:false,magFilter:T.LinearFilter,minFilter:T.LinearFilter,generateMipmaps:false});
 if(depth){r.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);r.depthTexture.minFilter=r.depthTexture.magFilter=T.NearestFilter}
 return r
}
function uniforms(values){let obj={};for(let [k,x] of Object.entries(values))obj[k]={value:x};return obj}
function pass(fragmentShader,u,def={}){
 let s=new T.Scene(),m=new T.ShaderMaterial({uniforms:u,vertexShader:fsq,fragmentShader,depthTest:false,depthWrite:false,defines:def});
 let q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);return s
}
function grid(ctx,n,floating){
 const {renderer:R,shared}=ctx;
 let cols=16,rows=Math.ceil(n/cols),wide=n*cols,tall=n*rows;
 let field=rt(wide,tall,floating?T.HalfFloatType:T.UnsignedByteType),lighting=rt(wide,tall);
 let scene=new T.Scene(),base=new T.PlaneGeometry(2,2);
 const cap=224000,cells={};let buf=new T.InstancedBufferGeometry();
 buf.index=base.index;buf.setAttribute('position',base.attributes.position);
 for(let k of ['part','layer','tint']){
  cells[k]=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);
  cells[k].setUsage(T.DynamicDrawUsage);buf.setAttribute(k,cells[k])
 }
 const mat=new T.ShaderMaterial({
  vertexShader:primitiveVS,fragmentShader:primitiveFS,uniforms:uniforms({grid:new T.Vector2(cols,rows),side:n}),
  blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,transparent:true,depthTest:false,depthWrite:false
 });
 let mesh=new T.Mesh(buf,mat);mesh.frustumCulled=false;scene.add(mesh);
 let dims=new V(n,cols,rows),pitch=new V(),low=new V(),count=0,total=0;
 let light=pass(lightFS,{...shared,...uniforms({g:dims,spacing:pitch,scatter:field.texture,byteMode:floating?0:1})});
 function reset(x,y,z,dx,dy,dz){
  count=0;total=0;
  low.set(x,y,z);pitch.set(dx/n,dy/n,dz/n)
 }
 const a=cells.part.array,b=cells.layer.array,col=cells.tint.array;
 function put(x,y,z,rx,ry,rz,density,g,r,k,jet){
  let u=(x-low.x)/pitch.x,v=(y-low.y)/pitch.y,h=(z-low.z)/pitch.z;
  let i=rx/pitch.x,j=ry/pitch.y,l=rz/pitch.z;
  if(u< -i||u>n+i||v< -j||v>n+j||h< -l||h>n+l)return;
  let fade=mn(1,i/1.13)*mn(1,j/1.13)*mn(1,l/1.13);
  // Preserve a little more of the integrated opacity of narrow outlets in
  // wide views. An unresolved 3D kernel otherwise vanishes as its volume cubed.
  if(jet&&fade<1)fade=mix(fade,Math.pow(fade,.65),.76);
  let f=density*fade;
  if(f<.00015)return;
  i=mx(i,1.13);j=mx(j,1.13);l=mx(l,1.13);
  let first=mx(Math.floor(h-l),0),last=mn(n-1,Math.floor(h+l)),neutral=f*mx(0,1.-g-r-k);
  let dark=f*g,fire=f*r,soot=f*k;
  for(let q=first;q<=last&&count<cap;q++){
   let ds=(q+.5-h)/l;if(abs(ds)>1.)continue;
   let p=count++*4;
   a[p]=u;a[p+1]=v;a[p+2]=i;a[p+3]=j;
   b[p]=ds;b[p+2]=q;
   col[p]=neutral;col[p+1]=dark;col[p+2]=fire;col[p+3]=soot
  }
  ++total
 }
 function upload(){
  buf.instanceCount=count;
  for(let c of Object.values(cells)){
   c.clearUpdateRanges();if(count)c.addUpdateRange(0,count*4);c.needsUpdate=true
  }
  R.setRenderTarget(field);R.setClearColor(0x000000,0);R.render(scene,ctx.camera);
  R.setRenderTarget(lighting);R.render(light,ctx.camera);
  return [total,count]
 }
 function dispose(){
  field.dispose();lighting.dispose();buf.dispose();base.dispose();mat.dispose();
  for(let m of light.children){m.geometry.dispose();m.material.dispose()}
 }
 return {put,reset,upload,field,lighting,pitch,low,dims,n,dispose}
}
function makeVolume(ctx){
 let {renderer:R,shared,camera}=ctx,view=new T.Vector3(),width=0,height=0;
 let noise=noiseVolume(),near,far,solid=rt(1,1,T.UnsignedByteType,true),quality='none',ray=null;
 let floating=R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float');
 const medium=rt(2,2,floating?T.HalfFloatType:T.UnsignedByteType);
 let u={...shared,...uniforms({rollLamp:Array.from({length:28},()=>new T.Vector4()),
   rollScale:Array.from({length:28},()=>new T.Vector4(1,0,0,1)),solidDepth:solid.depthTexture,clouds:noise,folds3D:U.foldVolume(T),rayMatrix:new T.Matrix4(),viewAxis:view,origin:camera.position,camNear:.2,camFar:3000,collapse:-1,impact:-1,tornEdge:new V(),clearDust:0,outlet:Array.from({length:8},()=>new T.Vector4()),bankA:new V(),bankB:new V(),upCrest:new V(),stepScale:.68,wallAir:0})};
 let j=uniforms({displayGrade:new T.Vector4(1,1,1,0),blackPoint:0,solid:solid.texture,solidDepth:solid.depthTexture,air:medium.texture,texel:new T.Vector2(),nearZ:1,farZ:3000});
 let combine=pass(joinFS,j);
 const fitAir=U.windFit(u);
 const f=U.cloudModel(ctx),north=U.northDetail?.connect(ctx,rt);
 let used=0;
 function put(x,y,z,rx,ry,rz,density,smoke=0,flame=0,soot=0,jet=false){
  if(density<=.00001||rx<.08||ry<.08||rz<.08||z+rz<.1)return;
  if(!Number.isFinite(x+y+z+rx+ry+rz+density+smoke+flame+soot))throw new Error('Non-finite density sample');
  near.put(x,y,z,rx,ry,rz,density,smoke,flame,soot,jet);
  let a=near.low,d=near.n,p=near.pitch;
  if(x-rx<a.x+72||y-ry<a.y+72||z-rz<a.z+72||x+rx>a.x+d*p.x-72||y+ry>a.y+d*p.y-72||z+rz>a.z+d*p.z-72)far.put(x,y,z,rx,ry,rz,density,smoke,flame,soot,jet);
  used++
 }
 function resize(w,h){
  let q=ctx.options.quality;
  if(q===quality&&width===w&&height===h)return;
  width=w;height=h;
  const [_,ratio,n,nn]=baseQuality[q];
  solid.setSize(w,h);solid.samples=q==='draft'?0:mn(4,R.capabilities.maxSamples);
  solid.depthTexture.image.width=w;solid.depthTexture.image.height=h;
  medium.setSize(mx(1,Math.ceil(w*ratio)),mx(1,Math.ceil(h*ratio)));
  j.texel.value.set(1/medium.width,1/medium.height);
  if(q!==quality){
   if(near){near.dispose();far.dispose()}
   near=grid(ctx,n,floating);far=grid(ctx,nn,floating);
   for(let [k,g] of [['A',near],['B',far]]){
    for(let [name,ptr] of Object.entries({sizes:g.pitch,low:g.low,l:g.dims,field:g.field.texture,light:g.lighting.texture}))u[name+k]={value:ptr}
   }
   if(ray){for(let ob of ray.children){ob.geometry.dispose();ob.material.dispose()}}
   ray=pass(rayFS,u);quality=q;
   u.stepScale.value=q==='high'?.48:q==='regular'?.64:.83
  }
 }
 function draw(t,opt){
  fitAir(t,opt);
  if(quality!==opt.quality)resize(width,height);
  const impact=t>=A2?t-A2:t-A1,collapse=t>=C1?t-C1:t-C2;
  let mode=0;
  if(t<C2-115)mode=0;else if(t>=C2+200&&t<C1-80)mode=2;else mode=1;
  // The same physical field is sampled in a fine box and the surrounding wide volume.
  if(mode===0){
   let open=smooth(-161,-115,t-C2);
   near.reset(-101-125*open,-225-71*open,199-207*open,306+201*open,306+201*open,363+203*open)
  }
  if(mode===1){
   const range=smooth(-115.,-66.,t-C2)*(1.-smooth(26.6,40.05,t-C2));
   const p=new V(97,-101,303).applyMatrix4(camera.matrixWorldInverse);
   const span=mx(.01,-2*p.z/camera.projectionMatrix.elements[5]);
   let screen=p.clone().applyMatrix4(camera.projectionMatrix);
   let close=range*(1.-smooth(4.69,8.1,t-C2))*(1.-smooth(60.,195.,span))*(1.-smooth(.89,2.2,mx(abs(screen.x),abs(screen.y))));
   if(p.z>=0)close=0;
   // Raise spatial resolution around the openings and first rolls while the
   // field of view is tight. Coarser rays still cover the long overhanging plume.
   let cover=range-close;
   let bank=cover*smooth(3.43,7.72,t-C2);
   let sweep=bank*smooth(7.3,13.8,t-C2),rear=sweep*smooth(17,23.1,t-C2);
   let detail=close*(1.-smooth(41.,105.,span))*(1.-smooth(2.35,4.58,t-C2));
   // The north-wall release lies just outside the old high-detail box.
   // Keep the whole wall-to-front path in it during both close views.
   let nw=new V(85,-65,298).project(camera);
   let flank=close*(1.-smooth(.72,3.02,mx(abs(nw.x),abs(nw.y))));
   // Keep fine samples around the western stream when it crosses the frame.
   const west=new V(-16.,-109.,209.).project(camera);
   const wh=bank*(1-smooth(.77,1.48,mx(abs(west.x),abs(west.y))));
   // Keep the high-resolution field over the advancing northeast fronts
   // while a lens resolves the small returns. All cameras share emitters.
   const tau=t-C2;
   const c=new V(97,-73,298).applyMatrix4(camera.matrixWorldInverse);
   const widthAtCorner=-2*c.z/camera.projectionMatrix.elements[5];
   const ndc=c.clone().applyMatrix4(camera.projectionMatrix);
   const focus=c.z<0?pulse(tau,.18,.8,6.25,8.33)
    *(1-smooth(257,423,widthAtCorner))*(1-smooth(.86,2.35,mx(abs(ndc.x),abs(ndc.y)))):0;
   const field=[-226-wh*116.+cover*157.+close*268.+detail*32.-flank*(detail*15.+2.)+bank*58.+sweep*29.-rear*54.,-296+cover*112.+close*138.+detail*14.-bank*43.+flank*22.-sweep*24.,-8+cover*198.+close*253.+detail*23.-bank*102.-sweep*96.,
              507+wh*68.-cover*266.-close*398.-detail*55.+flank*(detail*15.+2.)+bank*28.+sweep*24.+rear*47.,507-cover*242.-close*393.-detail*28.+bank*23.+flank*4.+sweep*49.,566-cover*260.-close*441.-detail*58.+bank*83.+sweep*16.];
   if(focus>.0001){
    const reach=smooth(.9,4.21,tau),tail=smooth(3.09,4.85,tau);
    const bounds=[69-31*reach,-106-29*reach,272-25*reach-20*tail,53+79*reach,58+81*reach,58+59*reach+24*tail];
    for(let i=0;i<6;i++)field[i]=mix(field[i],bounds[i],focus);
   }
   near.reset(...field);
  }
  if(mode===2){
   // Keep the lower folds, the cap above the antenna base and the
   // underside of the bent plume in one continuous high-detail box.
   const focus=smooth(200.,275.,t-C2)*(1.-smooth(-158.,-80.,t-C1));
   near.reset(-226+85*focus,-296+126*focus,-8+159*focus,507-201*focus,507-182*focus,566-122*focus)
  }
  // Move the fine volume north as the original fronts leave the site.
  // Widen the far grid for the upper plume and centre the short collapse
  // interval on WTC 7 to resolve the wall releases.
  let late=smooth(43,242,t-C1),detail7=pulse(t,U.E7-94,U.E7-24,U.E7+14,U.E7+49);
  if(late>0){
   let x=-226+39*late+99*detail7,y=-296+85*late+251*detail7;
   near.reset(x,y,-8,507-18*late-254*detail7,507+43*late-298*detail7,566-120*late-185*detail7);
  }
  let extend=smooth(73,391,t-C2);
  // Follow the street front out of the initial high-detail box, then
  // hand off to the downwind grid. The outer margins are deliberately
  // beyond the crest in every horizontal direction during the surge.
  let reach=opt.rollingDust!==false&& !opt.isolate?smooth(13,97,t-C2):0;
  if(reach>0){
   const a=t-C2,b=t-C1,j=t-U.E7;
   const up=pulse(a,15,56,119,209),right=pulse(b,10,61,158,311);
   const flow7=pulse(j,13,48,85,191);
   const swapGrid=mx(up,right,flow7);
   if(swapGrid>0){
    const r=up>0?558:right>0?607+183*smooth(47,129,b):411,center=up>0?[92,-133]:right>0?[39+245*smooth(28,151,b),-54-175*smooth(41,162,b)]:[23,175];
    near.reset(mix(near.low.x,center[0]-r,swapGrid),mix(near.low.y,center[1]-r,swapGrid),-8,
     mix(near.n*near.pitch.x,2*r,swapGrid),mix(near.n*near.pitch.y,2*r,swapGrid),mix(near.n*near.pitch.z,right>0?842+225*smooth(34,147,b):538+up*(126+86*smooth(70,177,a)),swapGrid))
   }
  }
  // During a close debris trace, resolve the wake on the existing
  // near grid. Keep the wide field for towers and background smoke.
  if(opt.traceSteel&&opt.clouds&&opt.trails){
   const m=U.steelRoutes,e=m.byID[opt.traceSteel];
   if(e){
    m.prepare();
    const c=t-e.base,p=m.center(e,c),v=camera.position;
    const d=Math.hypot(v.x-p[0],v.y-p[1],v.z-p[2]);
    if(c>=e.rel-1&&c<e.stop+16&&d<180){
     const size=156+smooth(80,180,d)*174;
     near.reset(p[0]-.5*size,p[1]-.5*size,mx(-8,p[2]-.42*size),size,size,size)
    }
   }
  }
  let across=mx(smooth(31,160,t-C2),smooth(25,101,t-C1));
  far.reset(mix(-584+112*extend,-1060,reach),mix(-1446,-1812-1110*across,reach),-55,
    mix(1664+386*extend,2765+1552*across,reach),mix(1932+32*extend,2770+1211*across,reach),1101+151*extend+reach*179);
  used=0;
  const detail=north?.prepare(t,opt);
  f(t,opt,put,detail);
  let s1=near.upload(),s2=far.upload();
  shared.matterGrid.value=near.field.texture;shared.matterScale.value.copy(near.pitch);
  shared.matterLow.value.copy(near.low);shared.matterDims.value.copy(near.dims);
  shared.casting.value=opt.quality==='draft'?0:1;
  R.setRenderTarget(solid);R.setClearColor(0x000000,1);R.render(ctx.scene,camera);
  u.rayMatrix.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
  camera.getWorldDirection(view);
  const plate=detail?north.draw(detail,opt,solid,u.rayMatrix.value,view):solid;
  u.solidDepth.value=j.solidDepth.value=plate.depthTexture;
  j.solid.value=plate.texture;
  j.nearZ.value=u.camNear.value=camera.near;
  j.farZ.value=u.camFar.value=camera.far;
  u.impact.value=impact;u.collapse.value=collapse;
  if(t>=C2+3.48&&t<C2+21){
   const [a,b]=U.southSpan.ridges(collapse);
   u.bankA.value.fromArray(a);u.bankB.value.fromArray(b)
  }
  if(t>=C2+13.7&&t<=C2+56)u.upCrest.value.fromArray(U.southSpan.risePoint(collapse));
  if(t>=C2+6&&t<C2+13){
   const g=U.southSpan.axes(collapse);
   let j=0;
   for(const m of U.southSpan.marks){
    const d=m.id===3||m.id===4,b=m.id===8||m.id===1;
    const w=smooth(m.at-(d?.29:.23),m.at+(d?.33:.07),collapse)*(1-smooth(m.end,m.end+(b?.52:.22),collapse));
    u.outlet.value[j++].set(...U.southSpan.detail(m,g),w*(d?1.19:b?1.172:.99))
   }
   const rib=U.southSpan.crest(collapse);
   if(rib)u.tornEdge.value.fromArray(rib.a)
  }
  U.cornerLights(t-C2,opt,u.rollLamp.value,u.rollScale.value);
  u.clearDust.value=opt.thinBank?smooth(.4,2.9,t-C2)*(1-smooth(38,61,t-C2)):0;
  u.wallAir.value=opt.smoke&&opt.smokeFill!==false?smooth(15.,72.,t-A1)*(1.-smooth(.1,4.7,t-C1)):0;
  U.comparisonTone.set(j,ctx.view,t,opt);
  R.setRenderTarget(medium);R.render(ray,camera);
  R.setRenderTarget(null);R.setClearColor(0x000000,1);R.render(combine,camera);
  return {puffs:used,north:north?.stats,near:s1,far:s2,res:[width,height],floating}
 }
 let queued=false,prepared=null;
 function prepareExterior(){
  if(!ray||queued||ray===prepared||!R.extensions.has('KHR_parallel_shader_compile'))return;
  queued=true;
  const prepare=()=>{
   queued=false;
   if(!ctx.egress||!ray||ray===prepared||R.getContext().isContextLost())return;
   const save=R.getRenderTarget();
   try{
    // Submit the same programs used by draw without drawing any pixels.
    // Leave first use and completion checks to the renderer. A quality
    // change may replace this material while linking is in progress.
    R.setRenderTarget(medium);
    R.compile(ray,ctx.camera);
    R.compile(ctx.scene,ctx.camera);
    prepared=ray;
    R.getContext().flush()
   }finally{R.setRenderTarget(save)}
  };
  if(window.requestIdleCallback)window.requestIdleCallback(prepare,{timeout:600});
  else window.setTimeout(prepare,85)
 }
 return {draw,resize,prepareExterior,get depth(){return solid.depthTexture},get air(){return medium.texture}}
}
U.makeVolume=makeVolume
})(SiteStudy);
