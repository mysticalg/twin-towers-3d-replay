/* Kinematic contact for the first seconds after onset.
   Neither the interior nor the sequence of lost supports is visible in
   the films. This depiction keeps two animated surfaces from intersecting.
   It does not solve for structural forces, material strength or failure.
   It never alters the exterior wall heights, camera poses or roof tracks. */
((U)=>{
'use strict';
const {S,H,V,clock,mn,mx,clamp,smooth}=U,F=U.bending,n=F.n,ds=2*H/(n-1);
function height(a,x,y){
 const u=clamp(64+x/ds,1,126.9999),v=clamp(64-y/ds,1,126.9999);
 let i=u|0,j=v|0,k=j*n+i,s=u-i,t=v-j;
 return (1-t)*(a[k]+(a[k+1]-a[k])*s)+t*(a[k+n]+(a[k+n+1]-a[k+n])*s)
}
function closure(w,rows){
 let hi=rows.find(i=>i.k),lo=rows.filter(i=>!i.k).reverse();
 const [X,Y]=S.centre[w],N=n*n;
 const surface=new Float32Array(N),zCap=new Float32Array(N),occupied=new Float32Array(N);
 const basis=new U.T.Matrix4(),pt=new V();
 const neutral=new U.T.Vector4(0,0,1000,0);
 for(let i of lo){
  i.blockDepth=new Float32Array(N);
  i.sag=new Float32Array(N)
 }
 const span=w===1?4.45:5.9;
 let runKey='';
 function update(t,o){
  let cf=t-clock[w].fail;
  if(cf<=0||!o.deckMotion||!o.deckContact||o.floorDisplay||cf>=span){
   hi.under=null;
   for(let i of lo){i.colliding=false;i.press=''}
   runKey='';
   neutral.set(0,0,1000,0);
   return neutral
  }
  const key=[cf,hi.key,...lo.map(i=>i.key)].join(';');
  if(runKey===key)return neutral;
  runKey=key;
  // Intersect a vertical through each site grid point with the pitched
  // underside. Back-project into the undeformed plan to sample the
  // existing curvature. This keeps the contact wave asymmetric in plan.
  let p=U.pose(w,cf),rot=basis.makeRotationFromQuaternion(p.q).elements;
  pt.set(X,Y,hi.z).applyQuaternion(p.q).add(p.d);
  let x0=pt.x-X,y0=pt.y-Y;
  const nx=-rot[8]/rot[10],ny=-rot[9]/rot[10],h0=pt.z-nx*x0-ny*y0;
  neutral.set(nx,ny,h0-1,1);
  const incoming=smooth(0,.17,cf);
  let j=0;
  for(let r=0;r<n;r++){
   let y=H-r*ds,dy=y-y0;
   for(let c=0;c<n;c++,j++){
    let x=c*ds-H,dx=x-x0;
    let z=nx*x+ny*y+h0,dz=z-pt.z;
    let u=rot[0]*dx+rot[1]*dy+rot[2]*dz;
    let v=rot[4]*dx+rot[5]*dy+rot[6]*dz;
    let dz0=height(hi.values,u,v);
    let rise=z+dz0/rot[10];
    // Continue the contact envelope a short way across the edge swept
    // by the tilt. Ahead of it the plate stays at its onset elevation.
    let clearance=mx(0,mx(Math.abs(u),Math.abs(v))-H);
    let top=rise+mn(3.4,clearance*.24);
    zCap[j]=top-hi.z;
    surface[j]=top;
    occupied[j]=1.036
   }
  }
  hi.under=zCap;hi.underKey=key;
  for(let i of lo){
   const values=i.values,sag=i.sag,depth=i.blockDepth;
   i.colliding=true;i.press=key;
   for(let j=0;j<N;j++){
    let h0=i.z+values[j],room=surface[j]-h0,above=occupied[j];
    // As the visible gap closes, shorten the truss web before allowing
    // the next plate to be overtaken. Maintain finite deck thickness.
    const minSpace=above+.024;
    const d=room-minSpace;
    const ramp=.415;
    const shift=(d<=-ramp?d:d>=ramp?0:-(d-ramp)*(d-ramp)/(4*ramp))*incoming;
    let press=clamp(-shift/2.98);
    let depth0=1.-.738*smooth(.0,1.,press);
    sag[j]=values[j]+shift;depth[j]=depth0;
    surface[j]=i.z+sag[j];occupied[j]=.14+.896*depth0
   }
  }
  return neutral
 }
 return update
}
U.deckClosure=closure
})(SiteStudy);
