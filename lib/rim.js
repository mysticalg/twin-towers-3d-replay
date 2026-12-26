/* A soft 3D constraint from the SE silhouette. The two image axes are held
   at frame 950, independent of the observer. All views sample the same field. */
((U)=>{
'use strict';
const {mn,mx,abs,smooth,hermite,clamp,mix,C2}=U;
const R=window.RIM_LIMIT;
if(!R)return;
const [hor,vert,cam]=R.basis,[cx,cy,cz]=R.centre,[ux,uy]=R.slope,lev=R.heights;
const distance=R.distance;
function boundary(time,send){
 let t=time-C2;
 if(t< -28.||t>8.1)return send;
 let profile=hermite(t,R.rows),span=smooth(-28.,-6.,t)*(1.-smooth(6.28,8.08,t));
 const width=.42+.39*smooth(2.12,3.67,t)+1.52*smooth(4.3,5.68,t);
 return function add(x,y,z,rx,ry,rz,amount,smoke,flame,soot,puff){
  if(x>29.&&y< -9.&&y> -153.&&z>241.&&z<376.){
   let a=x-cx,b=y-cy,c=z-cz;
   let d=a*cam[0]+b*cam[1]+c*cam[2],r=1./(1.-d/distance);
   let u=r*(a*hor[0]+b*hor[1]+c*hor[2]+d*ux);
   if(u> -32.){
    let v=r*(a*vert[0]+b*vert[1]+c*vert[2]+d*uy);
    let weight=span*smooth(-54.,-20.,v)*(1.-smooth(32.,59.,v))*(1.-smooth(62.,106.,abs(d)));
    if(weight>.0001){
     let j=1;while(j<lev.length-1&&v>lev[j])++j;
     let q=clamp((v-lev[j-1])/(lev[j]-lev[j-1]));
     let edge=mix(profile[j-1],profile[j],q);
     // Keep the edge rounded. Large supports recede inside the outermost
     // outline. Partially outside contributions lose path length gradually.
     let radius=(.554*rx+.439*ry+.007*rz)*r;
     let excess=u+.83*radius-edge;
     if(excess>-.3*radius){
      let outside=(u-edge)/mx(.23,radius);
      amount*=1.-weight*smooth(-.41,1.39,(u-edge)/(radius+width));
      if(amount<.000026)return;
      let nudge=weight*mn(.79*radius,mx(0.,excess-.23*width)*.76);
      x-=hor[0]*nudge/r;y-=hor[1]*nudge/r;z-=hor[2]*nudge/r;
      let shrink=1.-weight*.32*smooth(-.4,1.,outside);
      rx*=shrink;ry*=shrink;
     }
    }
   }
  }
  send(x,y,z,rx,ry,rz,amount,smoke,flame,soot,puff)
 }
}
U.limitEast=boundary;
})(SiteStudy);
