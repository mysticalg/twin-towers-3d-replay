/* A reversible display approximation for the registered camera. One tonal
   curve for the whole 3D image, never for the original recording. No
   geometry, timing, opacity, depth, or measured vectors are changed. */
((U)=>{
'use strict';
const {smooth,C2}=U;
const curves={
 R6387:()=>[.907,.966,1.048,1.164,.009],
 R5214:()=>[.892,.877,.914,.934,.051],
 L430:()=>[.942,1.032,.908,1.055,.022],
 U004:()=>[.849,.791,.683,1.64,.060],
 U001:d=>{
  const far=smooth(2.53,5.17,d),pan=smooth(6.24,8.81,d)*(1.-smooth(11.21,14.5,d));
  return [1.+.064*far+.192*pan,1.+.106*far+.209*pan,1.011+.157*far+.248*pan,1.-.104*far-.163*pan,.004+.017*pan]
 },
 U003:d=>{
  const turn=smooth(-1.33,1.63,d)*(1.-smooth(4.8,7.03,d)),far=smooth(5.1,7.35,d)*(1.-smooth(9.66,13.5,d));
  return [1.09+.19*turn-.114*far,1.046+.127*turn-.081*far,1.026+.048*turn-.075*far,1.274-.199*turn+.137*far,.005+.025*far]
 }
};
function set(j,view,t,o){
 const key=view.fitted?.id;
 const look=o.recordingTone&&key&&Object.hasOwn(curves,key)&&U.player?.state?.camera==='match'&&U.player.compare?.current?.id===key;
 if(!look){j.displayGrade.value.set(1,1,1,0);return}
 const [r,g,b,p,k]=curves[key](t-C2);
 j.displayGrade.value.set(r,g,b,p);j.blackPoint.value=k
}
U.comparisonTone={set,can:id=>Object.hasOwn(curves,id)}
})(SiteStudy);
