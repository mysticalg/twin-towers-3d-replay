/* Height fields for contact shading. Rasterize the geometry once on first
   use. One texture has four chronological states, so scrubbing or changing
   the sun never rebuilds a shadow map. */
((U)=>{
'use strict';
const {T,smooth,C1,C2,E7}=U,{min,max,round,ceil,floor}=Math;
U.siteOcclusion=material=>{
 const width=704,height=952,px=new Uint8Array(width*height*4);
 const atlas=new T.DataTexture(px,width,height,T.RGBAFormat,T.UnsignedByteType);
 atlas.minFilter=atlas.magFilter=T.LinearFilter;
 atlas.generateMipmaps=false;atlas.needsUpdate=true;atlas.name='Site · deposit and roof heights';
 const stage=new T.Vector4(1,0,0,0);
 if(!material.uniforms)return {bake(){},update(){}};
 material.defines.SITE_GROUND=1;
 material.uniforms.siteAtlas={value:atlas};material.uniforms.groundStep={value:stage};
 function bake(mesh,scale){
  const p=mesh.geometry.attributes.position.array,k=mesh.geometry.index.array;
  const [a,b,c,d]=scale.map(x=>x*1.45);
  for(let i=0;i<k.length;i+=3){
   const u=k[i]*3,v=k[i+1]*3,w=k[i+2]*3;
   const x0=p[u]*2+223.5,y0=p[u+1]*2+505.5,z0=p[u+2];
   const sx=2*(p[v]-p[u]),sy=2*(p[v+1]-p[u+1]),sz=p[v+2]-z0;
   const tx=2*(p[w]-p[u]),ty=2*(p[w+1]-p[u+1]),tz=p[w+2]-z0;
   const det=sx*ty-sy*tx;if(det>-.002&&det<.002)continue;
   const l=max(0,ceil(x0+min(0,sx,tx))),r=min(width-1,floor(x0+max(0,sx,tx)));
   const base=max(0,ceil(y0+min(0,sy,ty))),top=min(height-1,floor(y0+max(0,sy,ty)));
   for(let y=base;y<=top;y++){
    let j=4*(y*width+l);
    for(let x=l;x<=r;x++,j+=4){
     const s=((x-x0)*ty-(y-y0)*tx)/det,t=((y-y0)*sx-(x-x0)*sy)/det;
     if(s<-.0001||t<-.0001||s+t>1.0001)continue;
     const z=z0+s*sz+t*tz;
     if(z<=0)continue;
     px[j]=max(px[j],round(z*a));px[j+1]=max(px[j+1],round(z*b));
     px[j+2]=max(px[j+2],round(z*c));px[j+3]=max(px[j+3],round(z*d))
    }
   }
  }
  atlas.needsUpdate=true
 }
 function update(t){
  const b=smooth(8.33,16.77,t-C2),c=smooth(8.86,16.99,t-C1),d=smooth(10.4,17.5,t-E7);
  stage.set(1-b,b-c,c-d,d)
 }
 return {bake,update}
};
})(SiteStudy);
