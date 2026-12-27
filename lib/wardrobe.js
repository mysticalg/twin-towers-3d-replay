/* Synthetic adult crowd. Palette, proportions and hair are sampled from
   a stable key, independent of route, floor, destination and outcome.
   The names directory and documentary records never use this wardrobe. */
((U)=>{
'use strict';
const ints=s=>s.trim().split(' ').map(c=>parseInt(c,16));
const skin=ints('583429 6a4233 7b4935 895c45 99634a ad7250 b57e59 bc8669 c88e67 d29d78 d6a480 e0b28d e9ba99 efc7ab f3cfb2 f3c5ac');
const hair=ints('171619 211b1a 2d201c 231a16 3d2922 51372b 66452d 714932 7e573d 844c32 984831 a37c51 b49162 d0b381 d6bb88');
const silver=ints('615f5c 6d635b 837872 7c7771 9f968e b3a697 bdb8ae d4d1c8 e4ded0');
const neutral=ints('ebe9dc eae4d5 f6efe0 d6e6f1 f3f0ea a0b8cf bfcfe0 97b4d4 b0c2cf bed1d6 a3bbcb bfc0d8 cbd4e8 c9c5c2 f0e3ce e6c3c2 f3edd8');
const weekend=ints('354b5f 517169 84715b a38b68 5c7698 a0c0c9 b8ccd5 cbc5bb 805355 789081 b8a995 655e7d 8c767d 87769d e6d7b4 e1bc8a c46d4f 47545c 385573 3c727a 863e4a b9bab8 f6eacf');
const suit=ints('202831 303743 313849 394450 514c4c 414548 293043 232c3e 544e47 393c43 243c4d 424750 5c646e 736a63');
const slacks=ints('252938 253446 303940 39424d 4c5660 504e49 3a3a3b 4f4c42 594c49 63594c 756558 8c7e6a b1a386 9d9382 88919a');
const ties=ints('642639 923d39 954739 a4363d 26516f 355275 454678 41697d 496456 58445e 715835 935639 312748');
const suiting=ints('435165 313b4b 495869 896957 57364e 80394a 4d5360 6d695f 3a696d 765967 9e544e 3e3c41 826f7b 304151');
const styles=[
 ['Dress shirt','Long sleeves'],['Shirt and tie','Long sleeves'],['Suit and tie','Tailored jacket'],
 ['Rolled sleeves','Shirt and tie'],['Polo shirt','Short sleeves'],['Knit top','Long sleeves'],
 ['Blazer','Open collar'],['Blouse and skirt','Short sleeves'],['Skirt suit','Tailored jacket'],
 ['Day dress','Three-quarter sleeves'],['Blouse','Short sleeves'],['Sleeveless dress','Day dress'],
 ['Open collar','Short sleeves'],['Crew neck','Short sleeves']
];
const civilA=[0,0,0,1,1,1,1,1,2,2,2,2,3,3,4,4,4,5,6,6,6,10,12,12,13];
const civilB=[0,0,0,1,2,4,5,5,6,6,6,6,7,7,7,8,8,8,9,9,10,10,10,10,10,11,12,13];
const headA=[0,0,0,0,1,1,1,1,1,2,3,3,4,6,8,9,9,9],headB=[0,0,1,1,3,3,3,4,4,4,4,5,5,5,5,6,6,7,7,7,9];
const hNames=['Cropped','Side part','Shaved','Curls','Bob','Shoulder length','Bun','Ponytail','Receding','Close cut'];
const uniform=['','Work shirt','Security','Warden','Turnout gear','Police','Medical',''];
const cache=new Map();
function look(key,role=0){
 const group=key*10+role;
 let p=cache.get(group);if(p)return p;
 const r=U.gen(354047+key*1741),pick=a=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
 // Adult silhouettes vary on continuous ranges. No attempt at population
 // inference or assignment of a demographic to a historical individual.
 const narrow=r()<.47,age=Math.floor(20+56*(r()+r()+r()-.03)/3.02);
 const body=(r()+r()+r())/3,height=.867+.148*(r()+r())*.5+.034*(narrow?0:1)-Math.max(0,age-58)*.0014;
 const skinCode=pick(skin);
 const hairSet=r()<.17?hair:hair.slice(0,10);
 const silvering=r()<U.smooth(40,74,age)*.89;
 let hairCode=pick(silvering?silver:hairSet);
 const hairCut=age>53&&!narrow&&r()<.32?8:pick(narrow?headB:headA);
 const specs=r()<(age>48?.4:.21),facial=!narrow&&r()<.24;
 const service=role>0&&role<7,crew=role===4;
 let kind=pick(narrow?civilB:civilA);
 let cloth=pick([0,1,3].includes(kind)?neutral:[2,6,8].includes(kind)?suit:[9,11].includes(kind)?suiting:weekend);
 let bottom=pick(slacks),accent=pick(ties);
 if([2,8,9,11].includes(kind))bottom=cloth;
 if(service){
  kind=0;
  const palette=[null,[0x6e8794,0x778599,0x8d9eae],[0x3f5f84,0x8da8c7],[0x3f966e,0x3a8067],[0x303336,0x3d3935,0x3e4042],[0x283751,0x2d435b],[0xb6ced3,0xe8e5d9]];
  cloth=pick(palette[role]);bottom=crew?0x32343b:0x273441;
  accent=crew?pick([0xeabd49,0xe4b536,0xf5c83b,0xe5b537,0xecdcc2]):role===6?0xbc5a54:0x92a8b8
 }
 const bulk=crew?.105:0;
 const shoulders=.755+.285*body+(narrow?-.054:.036)+bulk;
 const waist=.712+.58*body+(narrow?-.067:.02)+.28*bulk+.0032*Math.max(0,age-45);
 const hips=.812+.29*body+(narrow?.035:-.047)+.38*bulk;
 const pattern=!service&&r()<.23?1+(r()<.50?1:0):0;
 const profile=kind+hairCut*16+(specs?256:0)+(facial?512:0)+(narrow?1024:0)+pattern*2048+(age>51?8192:0);
 const period=6.5+r()*10.65,offset=r()*302.1,hand=r()<.4?-1:1;
 p={key,role,age,narrow,silvering,hairCut,specs,facial,kind,skinCode,hairCode,cloth,bottom,accent,height,shoulders,waist,hips,period,offset,hand,
  colors:[skinCode,hairCode,bottom,accent],dress:[...U.color(cloth),height],style:[profile,shoulders,waist,hips],
  clothing:service?uniform[role]:styles[kind][0],hair:hNames[hairCut]};
 // Only the broad light/dark contrast is taken from the reference image.
 // This figure is a placement aid. The wardrobe does not encode an identity.
 if(key===19753&&role===0){
  const cloth=0x292632,bottom=0xd2cbc0,height=.933;
  Object.assign(p,{kind:5,narrow:true,cloth,bottom,height,hairCut:5,facial:false,specs:false,
   clothing:styles[5][0],hair:hNames[5],dress:[...U.color(cloth),height],
   colors:[p.skinCode,0x34251f,bottom,p.accent],style:[1024+5*16+5,.929,.94,1.005]})
 }
 cache.set(group,p);return p
}
function wardrobe(a){return look(a.key,a.role)}
U.peopleDesign={look,wardrobe,styles,hNames}
})(SiteStudy);
