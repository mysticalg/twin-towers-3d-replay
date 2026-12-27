/* Simplified, period-style vehicles. Metres, local x along the bonnet,
   +z up. A single indexed prototype per vehicle class and detail level. */
((U)=>{
'use strict';
const D=window.VEHICLES;if(!D)return;
const {Batch}=U,{max,min,PI,sin,cos}=Math;
function build(type,near){
 const b=new Batch(),[,L,W,H,group]=D.scale[type];
 const f=L/2,r=-f,w=W/2;
 const body=-1,stripe=-2,window=-3,red=-4,blue=-5,ink=0x24313a,black=0x171c21,steel=0x9ea8ac,chrome=0xc2c8c5,paper=0xe2e5df,yellow=0xdab449,head=0xffefc0,lens=0x981c22,amber=0xde8123,glass=0x263e4c,shade=0x454d4f,seal=0x424649;
 const mark=c=>c<0?[-c,0,0,0]:undefined;
 const part=(x,y,z,a,d,h,c)=>b.box(x,y,z,a,d,h,c<0?0xffffff:c,mark(c));
 const beam=(a,p,r,c,width=r)=>b.rod(a,p,r,c<0?0xffffff:c,mark(c),width);
 const cyl=(a,p,r,c,n=10)=>b.tube(a,p,r,r,c<0?0xffffff:c,mark(c),n);
 const panel=(a,x,y,z,c)=>b.face(a,x,y,z,c<0?0xffffff:c,mark(c));
 const both=fn=>{fn(-1);fn(1)};
 const range=(a,q,z,d,h,c)=>part((a+q)*.5,0,z,q-a,d,h,c);
 function text(a,p,q,v){
  if(!near)return;
  const t=b.tag.length;
  panel(a,p,q,v,paper);
  b.tag.splice(t,16,6,0,0,0,6,1,0,0,6,1,1,0,6,0,1,0)
 }
 function idSides(x,z,width,height,span=w){
  for(let k of [-1,1]){
   const X=x-k*width*.5,Y=k*(span+.017),Z=z-height*.5;
   text([X+k*width,Y,Z],[X,Y,Z],[X,Y,Z+height],[X+k*width,Y,Z+height])
  }
 }
 function wheel(x,rad=.495,disc=false,lift=0){
  both(k=>{
   const y=k*(w-.127),h=rad+lift;
   if(!near){part(x,y,h,rad*1.7,.295,rad*2,black);return}
   cyl([x,y-k*.18,h],[x,y+k*.154,h],rad,black,14);
   cyl([x,y+k*.15,h],[x,y+k*.168,h],rad*.618,disc?ink:steel,14);
   cyl([x,y+k*.164,h],[x,y+k*.183,h],rad*.47,disc?shade:seal,10);
   cyl([x,y+k*.179,h],[x,y+k*.226,h],rad*.26,disc?ink:chrome,10);
   if(rad>.41)for(let j=0;j<6;j++){
    const u=j*PI/3;part(x+rad*cos(u)*.36,y+k*.194,h+rad*sin(u)*.36,rad*.088,.034,rad*.088,chrome)
   }
  })
 }
 function mirrors(x,h,dy,r=.175){
  if(near)both(s=>{
   beam([x-.12,s*(dy-.02),h+.07],[x+.05,s*(dy+.164),h+.12],.032,chrome);
   part(x+.05,s*(dy+.167),h,.073,r*.59,r*1.32,seal);
   part(x+.093,s*(dy+.169),h,.016,r*.5,r,steel)
  })
 }
 function bar(x,h,wide=.78,hot=red){
  part(x,0,h+.025,.276,W*wide,.08,ink);
  both(s=>{
   part(x,s*w*wide*.58,h+.125,.245,w*wide*.8,.154,s>0?hot:red);
   if(near){part(x,s*w*wide*.24,h+.124,.25,.078,.135,paper);part(x,s*w*wide*.625,h+.204,.172,w*wide*.695,.02,chrome)}
  });
  part(x,0,h+.12,.24,W*wide*.156,.12,chrome)
 }
 function lamps(z,truck=false){
  const m=truck?.18:.12;
  if(near)part(r-.008,0,z-.05,.03,.35,.155,0xe3c368);
  both(s=>{
   part(f-.065,s*w*.78,z,.107,W*.168,m+.018,ink);
   part(f-.012,s*w*.757,z,.03,W*.124,m*.805,head);
   part(f-.01,s*w*.908,z,.034,W*.043,m*.8,amber);
   part(r+.012,s*w*.795,z,.081,W*.147,m*1.125,lens);
   if(near){
    part(r-.034,s*w*.851,z+.025,.025,W*.03,m*.676,amber);
    part(r-.037,s*w*.701,z,.027,W*.065,m*.51,paper)
   }
  })
 }
 function cab(a,c,h,paint=paper,width=W,tilt=.15,split=true){
  const H0=h*.564,R=width/2-.046,S=R-.066,U=h-.1;
  range(a,c,(H0+.69)/2,width,H0-.69,paint);
  range(a,c,H0-.067,width+.025,.128,paint);
  range(a+.047,c-tilt*.5,(H0+U)*.5,(S-.015)*2,U-H0,ink);
  range(a+.025,c-tilt,h-.05,width-.065,.137,paint);
  panel([c,-R,H0],[c,R,H0],[c-tilt,S,U],[c-tilt,-S,U],window);
  if(split&&near)beam([c+.015,0,H0],[c-tilt+.015,0,U],.055,seal);
  both(s=>{
   const x=a+(c-a)*.5;
   panel([a+.066,R*s,H0],[c-.018,R*s,H0],[c-tilt-.018,S*s,U],[a+.094,S*s,U],window);
   beam([c,R*s,H0],[c-tilt,s*S,U],.064,paint);
   if(near){
    beam([a+.064,R*s,H0],[a+.083,S*s,U],.114,paint);
    beam([x,R*s,H0],[x,S*s,U],.086,paint);
    beam([c+.025,s*.11,H0+.023],[c-tilt*.23+.031,s*R*.78,H0+.145],.022,black);
    part(x+.186,s*width*.502,H0-.215,.204,.028,.039,seal)
   }
  });
  mirrors(c-.193,H0+.265,R,.24)
 }
 function fire(){
  const tiller=type==='tiller',aerial=tiller||type==='tower'||type==='ladder',truck=type==='rescue',sat=type==='satellite';
  const roof=H-(aerial?.8:.466),front=f-.396,ax=f-1.52,wall=front-3.26;
  const rear=r+(aerial?2.18:1.85),z=aerial?2.46:H-.55;
  part(0,0,.725,L-.28,W-.35,.669,ink);
  part(f-.19,0,.596,.38,W,.226,chrome);
  part(r+.2,0,.544,.387,W,.172,steel);
  range(wall,front,.973,W,1.047,body);
  cab(wall,front,roof,paper);
  range(wall-.011,front+.007,1.048,W+.025,.676,body);
  range(wall,front+.022,1.332,W+.047,.099,stripe);
  range(wall,front+.022,1.39,W+.048,.023,yellow);
  part(front+.058,0,1.04,.143,1.15,.78,ink);
  if(near){
   for(let j=0;j<9;j++)part(front+.142,0,.716+j*.075,.047,1.07,.021,steel);
   both(s=>{
    part(front+.087,s*.611,1.04,.128,.056,.821,chrome);
    part(front+.10,s*.921,.914,.164,.48,.246,ink);
    for(let i=0;i<2;i++)part(front+.185,s*(.808+.225*i),.912,.017,.17,.131,head);
    part(front+.074,s*1.07,1.28,.121,.228,.199,red);
    part(front+.074,s*.841,1.28,.121,.191,.195,amber);
    part(front-.534,s*(w+.024),1.051,.046,.027,.458,chrome);
    part(wall+.247,s*(w+.015),1.073,.046,.027,.526,chrome);
    part(wall+.912,s*(w+.01),.494,1.475,.117,.08,chrome);
    part(wall+.722,s*(w+.01),.625,1.26,.097,.046,chrome)
   });
   for(let j=-2;j<=2;j++)part(front-.113,j*.46,roof,.154,.118,.086,amber)
  }
  bar(front-.482,roof,.84);
  wheel(ax,.52);wheel(rear,.52);
  if(tiller)wheel(wall-.82,.52);
  else if(aerial||sat||truck)wheel(rear+1.16,.52);
  const divider=wall-(truck?.05:1.32);
  range(r+.28,divider,1.593,W-.13,1.906,body);
  range(r+.32,divider-.04,(z+1.39)*.5,W-.044,z-1.39,body);
  if(!aerial)range(r+.4,divider-.058,z,W-.12,.116,steel);
  both(s=>{
   part((r+.32+wall)*.5,s*(w-.021),1.317,wall-r-.32,.057,.139,stripe);
   if(!truck&&!tiller)part(wall-.67,s*(w-.054),1.446,1.31,.089,1.566,shade);
   if(near){
    const n=tiller?8:aerial?5:truck?4:3,l=(divider-r-.51)/n;
    for(let i=0;i<n;i++){
     const x=r+.4+l*(i+.5);
     part(x,s*(w-.003),(z+1.53)*.5,l-.041,.03,z-1.489,steel);
     part(x,s*(w+.013),(z+1.54)*.5,l-.093,.013,z-1.572,body);
     part(x,s*(w+.026),1.68,.209,.021,.049,chrome);
     if(truck)for(let m=0;m<4;m++)part(x,s*(w+.03),1.81+m*.209,l-.115,.022,.012,shade)
    }
    for(let h of [.65,1.06])part(divider+.66,s*(w+.02),h,1.26,.112,.054,chrome);
    if(!truck&&!tiller)for(let i=0;i<4;i++){
     const x=wall-1.106+i*.279;
     cyl([x,s*w,1.665],[x,s*(w+.056),1.665],.093,chrome);
     cyl([x,s*w,1.238],[x,s*(w+.14),1.238],.115,i%2?yellow:ink)
    }
    part(r+.35,s*(w-.082),z+.09,.223,.19,.175,red);
    part(r+.221,s*.99,1.169,.153,.224,.467,chrome);
    for(let i=0;i<3;i++)part(r+.14,s*.99,1.02+i*.148,.043,.186,.103,i===1?amber:red);
    for(const x of [rear,ax]){
     part(x,s*w,1.119,1.064,.13,.095,chrome);
     for(let k of [-1,1])beam([x+k*.525,s*w,1.111],[x+k*.677,s*w,.782],.088,chrome)
    }
   }
  });
  idSides(wall+.737,1.006,1.044,.403);
  if(!aerial){
   range(r+.432,divider-.118,z+.106,W-.59,.14,truck?paper:0x7e7966);
   if(near&&!truck){
    for(let i=-4;i<=4;i++)part((r+divider)/2+.17,i*.177,z+.192,divider-r-.63,.154,.068,i%3?0xb99b69:0x967659);
    both(s=>part((r+divider)/2+.11,s*.958,z+.108,divider-r-.461,.1,.32,body));
    if(sat)cyl([wall-.74,0,2.08],[wall-.74,0,3.13],.212,chrome)
   }
   if(near)text([r+.194,.69,1.673],[r+.194,-.69,1.673],[r+.194,-.69,2.324],[r+.194,.69,2.324]);
   return
  }
  if(tiller){
   const t=r+.3,s=r+1.75;
   range(t,s,2.478,1.9,.625,body);
   range(t+.089,s-.05,2.91,1.77,.698,window);
   range(t-.032,s+.021,3.352,1.978,.177,paper);
   for(const x of [t+.095,s-.052])both(side=>part(x,side*.858,2.934,.08,.078,.874,body));
   part(t-.05,0,3.5,.66,.219,.116,red);
   if(near){
    text([t-.01,.55,2.188],[t-.01,-.55,2.188],[t-.01,-.55,2.717],[t-.01,.55,2.717]);
    for(let x=t+.45;x<s+.02;x+=.21)part(x,0,1.46,.107,W+.036,.063,chrome)
   }
  }
  cyl([-.94,0,2.35],[-.94,0,2.8],.896,seal,14);
  part(-.94,0,2.676,1.94,2.05,.238,steel);
  const begin=b.tag.length,boom=type==='tower',a=r+(tiller?1.8:1.03),c=f-(boom?.97:.26),h=3.155;
  if(boom)part((a+c)*.5,0,h,c-a,.841,.544,paper);
  both(s=>{
   for(const v of [-1,1])part((a+c)*.5,s*.508,h+v*.25,c-a,.08,.086,chrome);
   if(near){
    const d=(c-a)/21;
    for(let i=0;i<21;i++){
     const x=a+i*d;
     beam([x,s*.508,h+(i%2?.25:-.25)],[x+d,s*.508,h+(i%2?-.25:.25)],.048,paper);
     if(!boom&&s>0)part(x,0,h-.217,.059,.99,.041,steel)
    }
   }
  });
  const cage=b.tag.length;
  if(boom){
   part(f-.535,0,h-.131,1.04,1.96,.676,paper);
   part(f-.535,0,h-.123,1.047,1.994,.152,body);
   if(near){
    for(const i of [-1,1])for(const j of [-1,1])part(f-.55+.456*i,j*.936,h+.286,.038,.048,.316,steel);
    both(s=>part(f-.55,s*.936,h+.435,.973,.048,.041,steel))
   }
  }
  for(let j=begin+3;j<b.tag.length;j+=4)b.tag[j]=j>cage?2:1
 }
 function car(){
  const taxi=type==='taxi',cop=group==='Police',pick=type==='pickup'||type==='conpick',utility=pick||['plainSUV','consuv','chief','patrol','suv','milcar','medcar'].includes(type);
  const light=['police','chief','medcar','patrol','firecar'].includes(type),h=H-(light?.213:taxi?.2:.04);
  const nose=f-.028,bonnet=h*.594,front=f-L*.28,back=pick?-.423:utility?r+.119:r+.965;
  const t=utility?.356:.654,m=pick?.091:utility?.122:.547,s=w-.049,q=s-.12;
  range(r+.03,nose,(bonnet+.301)*.5,W,bonnet-.301,body);
  range(r+.049,nose-.021,.345,W+.015,.103,seal);
  range(back+.12,front-t*.83,(h+bonnet)*.5,W-.39,h-bonnet-.076,ink);
  range(back+m,front-t,h-.061,W-.296,.114,body);
  panel([front,-s,bonnet],[front,s,bonnet],[front-t,q,h-.091],[front-t,-q,h-.091],window);
  panel([back,s,bonnet],[back,-s,bonnet],[back+m,-q,h-.092],[back+m,q,h-.092],window);
  both(k=>{
   panel([back,k*s,bonnet],[front,k*s,bonnet],[front-t,k*q,h-.09],[back+m,k*q,h-.09],window);
   beam([back,k*s,bonnet],[back+m,k*q,h-.08],.126,body);
   beam([front,k*s,bonnet],[front-t,k*q,h-.08],.067,body);
   if(near){
    for(const x of (utility&&!pick?[-1.24,-.19]:pick?[]:[-.25]))beam([x,k*s,bonnet],[x-.051,k*q,h-.078],.073,seal);
    for(let i=0;i<(pick?1:2);i++){
     const x=front-t-.787-i*.99;
     part(x,k*(w+.015),bonnet-.134,.198,.037,.034,ink);
     part(x-.138,k*w,(bonnet+.376)/2,.012,.018,bonnet-.376,shade)
    }
    part(-.11,k*w,.485,L-.722,.044,.046,seal)
   }
  });
  if(pick){
   range(r+.22,back-.093,bonnet+.016,W-.276,.044,shade);
   both(k=>part((r+back)/2,k*(w-.089),bonnet+.058,back-r-.1,.147,.125,body))
  }
  for(const i of [-1,1]){
   wheel(i*(f-L*.185),utility?.384:.343,cop);
   part(i*(f-.083),0,.393,.153,W+.026,.128,utility?seal:steel)
  }
  mirrors(front-.176,bonnet+.084,s,.126);
  part(f-.018,0,bonnet*.82,.049,W*.522,.176,seal);
  lamps(bonnet*.825);
  if(light){
   range(r+.155,f-.293,bonnet-.244,W+.037,.13,stripe);
   bar(.03,h,.68,cop?blue:red);idSides(-.35,bonnet-.245,.844,.188,w+.013)
  }
  if(taxi){
   part(-.067,0,h+.077,.533,.657,.193,paper);
   both(k=>part(-.067,k*.335,h+.088,.386,.016,.082,ink))
  }
 }
 function truck(){
  const van=['plainvan','van','service','polvan','medvan','firevan'].includes(type),mil=type==='milmed'||type==='miltruck',med=group==='Medical'||type==='milmed',pol=group==='Police'&&type!=='plainvan'&&type!=='ptow';
  const flat=['bus','msv','firebus'].includes(type),deliver=type==='box',tip=type==='dump',tank=type==='tanker',work=group==='Works';
  const t=type==='tow'||type==='ptow',start=f-.063,end=r+.121,rad=van?.353:mil?.483:.472;
  const cabend=flat?start-2.212:van?start-2.51:mil?start-2.31:tip||tank?start-2.9:start-2.886;
  const h=flat?H-.09:van?H-(med||pol?.27:.09):mil?H-.466:Math.min(H-.271,2.416);
  const ca=flat||tip||mil?.11:van?.623:.86;
  range(end,start,.676,W-.36,.53,ink);
  if(!flat)range(cabend,start,.827,W-.066,.838,body);
  cab(cabend,start-ca,h,body,W-(van||flat?.014:.146),flat?.075:mil?.076:.284,flat||mil);
  const stop=cabend-.035,delta=stop-end,mid=(end+stop)*.5;
  if(flat){
   range(r+.081,stop,1.77,W,2.721,type==='bus'?paper:body);
   if(type!=='bus')bar(f-.748,h,.79);
   range(r+.081,f-.021,1.198,W+.042,.233,stripe);
   range(r+.083,cabend,2.158,W+.033,1.32,window);
   both(k=>{
    for(let j=0;j<9;j++)part(end+j*delta/9,k*w,2.137,.072,.082,1.45,paper);
    if(near)part(mid,k*w,2.271,delta,.056,.052,steel)
   });
   part(f-.111,0,h-.244,.172,W-.227,.37,black);
   if(near)part(f-.017,0,h-.245,.049,1.047,.097,yellow);
   part(-1.7,0,H-.008,2.92,1.844,.233,steel)
  }else if(van||med||mil||pol||deliver||type==='utility'){
   const hh=H-(type==='esuBoat'?.536:.11),base=van?.407:mil?.822:.637;
   range(end,stop,(hh+base)*.5,W,hh-base,body);
   range(end+.032,stop-.029,hh,W-.062,.161,mil?body:paper);
   if(med||pol||work||mil){
    range(end-.013,stop+.009,1.228,W+.047,.181,stripe);
    range(cabend,start-.266,1.085,W-.023,.148,stripe);
    if(!mil)bar(start-ca-.67,h,.69,pol?blue:red);
    if(type==='esuBoat'){
     const deck=hh+.231,m=mid+.125;
     both(k=>{
      cyl([m-1.155,k*.755,deck],[m+1.201,k*.755,deck],.238,0x786e58,9);
      cyl([m+1.201,k*.755,deck],[m+1.984,k*.215,deck+.102],.222,0x786e58,9);
      part(m+k*.967,0,deck+.218,.076,1.91,.036,ink)
     });
     part(m-.169,0,deck-.138,2.752,1.48,.105,seal);
     for(const x of [m+1.919,m-1.388])part(x,0,deck+.032,.318,x<m?1.53:.421,.267,0x766651)
    }
    if(!mil)both(k=>part(mid,k*w,hh-.157,delta-.084,.043,.12,stripe))
   }
   if(type==='firevan'){
    bar(start-ca-.67,h,.71,red);
    part(end-.05,0,1.29,.095,W-.338,1.384,black);
    both(k=>part(end,k*w,1.25,.135,.095,1.491,body));
    part(mid,-w-.029,1.315,1.368,.083,1.382,black)
   }
   if(near){
    if(!deliver)both(k=>{
     part(end-.026,k*w*.466,1.654,.048,w*.59,.42,window);
     part(end-.028,k*w*.767,hh-.194,.052,.264,.168,mil?stripe:red)
    });
    part(end-.028,0,(hh+base)*.5,.045,.026,hh-base,seal);
    for(let k of [-1,1]){
     const s=van?.52:.77,x=mid+.11,y=(w+.041)*k,z=van?1.709:2.018;
     if(med||pol){
      if(type==='medunit')idSides(mid-.12,1.218,1.16,.253,w+.016);
      const c=pol?0x164b83:mil?0xab2722:0x2073a0;
      if(mil)part(x,y,z,.82,.038,.835,paper);
      for(let i=0;i<(pol?1:mil?2:3);i++){
       const a=i*PI/(mil?2:3),dx=cos(a)*s/2,dz=sin(a)*s/2;
       beam([x-dx,y+.038*k,z-dz],[x+dx,y+.038*k,z+dz],s*.217,c)
      }
     }
     if(!med&&!mil&&!deliver&&!pol)part(mid,y,z,delta*.729,.035,.304,stripe);
     if(pol)idSides(mid-.15,1.265,1.36,.31)
    }
   }
  }else if(tip){
   range(end,stop,1.105,W,.211,seal);
   both(s=>{
    part(mid,s*w,1.944,delta,.183,1.569,body);
    part(mid,s*w,2.79,delta+.13,.213,.131,yellow);
    if(near)for(let i=0;i<6;i++)part(end+i*delta/5,s*(w+.121),1.969,.134,.086,1.494,stripe)
   });
   for(const x of [end,stop])part(x,0,1.912,.175,W-.1,1.54,body);
   range(end,stop,1.31,W-.17,.202,shade)
  }else if(tank){
   cyl([end,0,H-.99],[stop,0,H-.99],1.114,paper,16);
   if(near)for(let j=0;j<3;j++){
    const a=end+.31+j*(delta-.64)/2;
    cyl([a,0,H-.99],[a+.113,0,H-.99],1.153,body,16)
   }
  }else{
   range(end,stop,.99,W,.24,body);
   beam([end,0,1.27],[stop,0,H-.32],.383,yellow);
   if(!t){
    range(end+.27,stop-.52,1.561,W-.32,1.271,body);
    part(0,0,H-.563,L-.39,.669,.454,body);
    part(0,0,H-.275,L-.39,.255,.114,seal)
   }
  }
  part(f-.068,0,.492,.175,W,.187,steel);part(r+.082,0,.508,.197,W,.171,seal);
  if(!flat)part(f-.061,0,.914,.117,W*.512,.371,seal);
  lamps(flat?.904:van?.771:.869,true);
  if(near&&!flat)for(let j=0;j<4;j++)part(f,0,.772+j*.085,.018,W*.462,.03,steel);
  wheel(f-(flat?2.29:van?1.017:1.219),rad);wheel(r+(flat?2.599:van?1.089:1.356),rad);
  if((mil||tip||tank||type==='crane')&&L>7.1)wheel(r+2.465,rad)
 }
 function bike(){
  const q=type==='scooter',R=q?.242:.327;
  for(const a of [-1,1]){
   const x=(f-R-.054)*a;
   cyl([x,-.105,R],[x,.105,R],R,black,14);
   cyl([x,-.116,R],[x,.116,R],R*.635,steel,12);
   both(k=>beam([x,k*.126,R],[a*.38,k*.126,.735],.063,chrome));
  }
  part(-.096,0,.476,L*.549,.351,.298,seal);
  part(-.25,0,.722,.647,.48,.216,ink);
  part(.281,0,.756,.406,.426,.269,body);
  part(.57,0,.962,.206,.488,.313,body);
  part(.69,0,.998,.081,.272,.131,head);
  part(-.657,0,.865,.379,.52,.314,body);
  part(-.843,0,.916,.035,.366,.089,lens);
  beam([.294,-w,1.082],[.294,w,1.082],.072,steel);
  panel([.655,-.243,1.053],[.655,.243,1.053],[.485,.206,H],[.485,-.206,H],window);
  if(!q)both(k=>{
   part(-.56,.298*k,.607,.49,.231,.316,body);
   part(-.567,.298*k,.744,.498,.243,.07,stripe)
  })
 }
 function dozer(){
  // Separate crawler tracks, blade, push arms and enclosed operator cab.
  part(-.7,0,1.11,4.42,1.92,1.22,body);
  part(.85,0,1.77,1.974,1.76,1.08,body);
  part(1.873,0,1.829,.094,1.544,.728,seal);
  if(near)for(let i=0;i<6;i++)part(1.923,0,1.558+i*.113,.025,1.413,.031,ink);
  part(-1.24,0,2.39,1.73,1.75,1.568,window);
  part(-1.22,0,3.216,2.15,2.058,.128,body);
  part(-2.597,0,1.592,.853,2.018,1.123,body);
  part(-2.985,0,1.124,.319,.576,.517,seal);
  cyl([.617,.534,2.251],[.617,.534,3.057],.091,ink);
  both(k=>{
   for(const x of [-2.079,-1.27,-.425])part(x,k*.861,2.39,.078,.095,1.603,body);
   part(-.536,k*.896,1.736,4.834,.739,.195,body);
   const y=k*1.038;
   for(const i of [-2.332,1.238]){
    cyl([i,y-.318,.644],[i,y+.318,.644],.616,seal,14);
    cyl([i,y+k*.311,.644],[i,y+k*.334,.644],.463,ink,14);
    cyl([i,y+k*.335,.644],[i,y+k*.362,.644],.277,body,12)
   }
   part(-.547,y,.623,3.573,.627,1.221,seal);
   if(near){
    for(let i=0;i<15;i++)for(const z of [.048,1.221])part(-2.317+i*.247,y,z,.188,.66,.082,ink);
    for(let i=0;i<6;i++)cyl([-1.787+i*.505,y,.475],[-1.787+i*.505,y+k*.341,.475],.251,ink)
   }
   beam([-.283,k*1.412,.591],[2.91,k*1.326,.397],.186,body);
   beam([1.342,k*.867,2.131],[2.887,k*1.115,.796],.129,steel);
   part(2.76,k*1.439,.897,.545,.114,1.553,body)
  });
  part(2.857,0,.953,.249,W-.056,1.377,body);
  part(2.981,0,.246,.389,W,.23,seal);
  part(2.875,0,1.634,.324,W,.156,yellow)
 }
 function loader(){
  part(-.813,0,1.475,5.221,2.521,1.332,body);
  part(-3.522,0,1.769,1.331,2.49,1.523,body);
  part(-4.182,0,1.858,.109,2.146,.883,ink);
  cab(-2,.033,H-.199,body,1.89,.184);
  wheel(-2.149,.836);wheel(1.62,.836);
  both(k=>{
   beam([-.68,k*.741,1.627],[1.789,k*.857,2.19],.246,body,.335);
   beam([1.789,k*.857,2.19],[3.326,k*.863,.672],.284,body);
   beam([.322,k*.48,1.125],[2.705,k*.521,1.624],.117,steel);
   panel([2.95,k*w,.136],[4.219,k*w,.126],[3.982,k*w,.765],[2.951,k*w,1.484],body)
  });
  part(3.593,0,.135,1.232,W,.169,seal);part(2.931,0,.89,.197,W,1.471,body);
  part(-.861,0,H-.128,2.37,2.011,.127,body);
  part(-.716,0,H+.044,.159,.213,.209,amber)
 }
 if(['ladder','tiller','tower','engine','rescue','satellite'].includes(type))fire();
 else if(['plainSUV','unmarked','concar','consuv','conpick','chief','police','patrol','firecar','sedan','suv','taxi','pickup','medcar','milcar','lot'].includes(type))car();
 else if(type==='pbike'||type==='scooter')bike();else if(type==='dozer')dozer();else if(type==='loader')loader();else truck();
 return b.geom()
}
U.rigPrototype=build;
})(SiteStudy);
