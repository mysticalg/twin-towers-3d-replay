/* Upper bank. Two independent projected margins constrain lateral spread.
   Control geometry in site coordinates, evaluated before the density grids.
   A rendering camera is never used in this calculation. */
((U)=>{
'use strict';
const {mx,mn,clamp,smooth,hermite,mix,pulse}=U;
const E=window.OUTLINE,F=window.FOLDS;
if(!E||!F)return;
const [ox,oy,oz]=E.center,[cx,cy,cz]=F.camera;
function outline(t,emit){
 if(t<1.94||t>19.83)return emit;
 const state=E.views.map(v=>({v,row:hermite(t,v.time),fade:pulse(t,1.94,3.42,v.id==='L430'?10.:15.5,v.id==='L430'?11.1:19.82)}));
 return (x,y,z,rx,ry,rz,amount,grey,flame,soot,tip)=>{
  if(z<163.||z>449.||x<50.||y> -41.||flame>.13)return emit(x,y,z,rx,ry,rz,amount,grey,flame,soot,tip);
  let dx=x-ox,dy=y-oy,dz=z-oz;
  let s=smooth(187.,237.,z)*(1.-smooth(372.,449.,z))*
      smooth(64.,105.,x-y-79.)*(1.-smooth(-95.,-41.,y));
  if(s<=.0001)return emit(x,y,z,rx,ry,rz,amount,grey,flame,soot,tip);
  let over=0.,excess=0.;
  for(let {row,fade,v:{basis:[H,A,V],offset:[du,dv],d,id}} of state){
   if(fade<.0001)continue;
   let l=V[0]*dx+V[1]*dy+V[2]*dz;
   let rot=1./(1.-l/d);
   let u=(H[0]*dx+H[1]*dy+H[2]*dz+du*l)*rot;
   if(u>-.33*rx-19.)continue;
   let v=(A[0]*dx+A[1]*dy+A[2]*dz+dv*l)*rot;
   let y0=E.samples[0];
   let f=clamp((v-y0)/6.,0.,row.length-1.001),k=Math.floor(f);
   let edge=mix(row[k],row[k+1],f-k);
   let r=((.47+.44*H[0]*H[0])*rx+(.52-.44*H[0]*H[0])*ry)*rot;
   let err=edge-(u-.82*r);
   if(err<-.31)continue;
   let gt=fade*smooth(-77.,-58.,v)*(1.-smooth(id==='L430'?21.:45.,id==='L430'?34.:64.,v));
   let along=clamp((H[0]*(x-cx)+H[1]*(y-cy)+H[2]*(z-cz))/F.distance,.3,1.);
   let depth=mx(0.,err-1.09)/(along+.035);
   over=mx(over,depth*gt);
   excess=mx(excess,gt*err/(r+2.2))
  }
  if(over<.002)return emit(x,y,z,rx,ry,rz,amount,grey,flame,soot,tip);
  // Preserve Pollard centroids while taking up the unused depth along
  // the line of sight. Taper the weakest outer filaments first.
  let shrink=s*smooth(.05,1.33,excess);
  let prop=1.+mn(37.,.922*over)*s/F.distance;
  let ratio=prop*(1.-.241*shrink);
  amount*=1.-.961*s*smooth(.69,2.36,excess);
  emit(cx+(x-cx)*prop,cy+(y-cy)*prop,cz+(z-cz)*prop,rx*ratio,ry*ratio,rz*ratio,amount,grey,flame,soot,tip)
 }
}
U.limitWest=outline
})(SiteStudy);

