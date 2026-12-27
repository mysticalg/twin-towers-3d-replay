/* Illustrative smoke in plan coordinates. Gas plates describe upper-layer
   temperatures. A window code says something about the opening, not the
   concentration at a desk. Keep those inputs and their time bases separate. */
((U)=>{
'use strict';
const {clock,H,S,smooth,clamp,fireData,openings:O}=U;
const {floor,min,max,exp,round}=Math;
const n=32,count=n*n,per=n/(H*2);
const gases=new WeakMap(),spans=new Map();
const set8=(a,i,u)=>{a[i]=round(min(1,max(0,u))*255)};
function blur(input){
 const temp=new Float32Array(count),out=new Float32Array(count);
 for(let i=0;i<count;i++){
  let k=i%n;
  temp[i]=.375*input[i]+.25*(input[k?i-1:i]+input[k<n-1?i+1:i])+
    .0625*(input[k>1?i-2:i]+input[k<n-2?i+2:i])
 }
 for(let i=0;i<count;i++)out[i]=.375*temp[i]+.25*(temp[i>=n?i-n:i]+temp[i<count-n?i+n:i])+
   .0625*(temp[i>=2*n?i-2*n:i]+temp[i<count-2*n?i+2*n:i]);
 return out
}
function plate(record){
 if(!record)return null;
 if(gases.has(record))return gases.get(record);
 const a=fireData.getField(record),l=INTERIOR.n,k=l/n;
 const smoke=new Float32Array(count),light=new Float32Array(count),hot=new Float32Array(count);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i+j*n;
  for(let y=0;y<k;y++)for(let x=0;x<k;x++){
   const z=a[(j*k+y)*l+i*k+x]/255;
   smoke[u]+=smooth(.245,.81,z)/(k*k);
   light[u]+=smooth(.44,.94,z)/(k*k);
   hot[u]=max(hot[u],smooth(.603,.93,z))
  }
 }
 const field={smoke:blur(blur(smoke)),light:blur(light),hot};
 gases.set(record,field);return field
}
function measure(w,fl,t,o){
 const c=clock[w],hold=min(t,c.fail-.0001);
 const room=o.floorDisplay,blend=room?room.blend:o.floorBlend;
 const q=fireData.fieldAt(room?.c||U.heatCase(w,o),fl,hold,blend,false);
 const offset=O.bayIndex(w,fl,1);
 const faces=[0,1,2,3].map(k=>O.states(w,k,hold,9));
 const onset=faces.map(a=>a?round(24*smooth(a.b.at,a.b.at+6,hold)):0);
 const gain=round(48*smooth(15,15.28,q.minute))/48;
 const windowTag=faces.map((a,i)=>a?a.b.ix+'-'+round(a.q*24)+(a.b.ix?'':':'+onset[i]):'').join('/');
 const stamp=[q.c,q.a?.t,q.b?.t,round(q.x*256),gain,windowTag].join('|');
 return {w,fl,offset,q,faces,stamp,gain,onset}
}
function cells(w,fl){
 // Place one sample per actual bay. Do not mirror the plan for WTC 2.
 const code=w*128+fl;
 if(spans.has(code))return spans.get(code);
 const ring=[];
 for(let side=0;side<4;side++){
  const arr=[];
  for(let j=1;j<=58;j++){
   const [nx,ny]=U.outward[side],[ex,ey]=U.left[side],v=(j-29.5)*1.016;
   const x=floor((H+nx*(H-.74)+ex*v)*per),y=floor((H-ny*(H-.74)-ey*v)*per);
   arr.push(x+y*n)
  }
  ring.push(arr)
 }
 spans.set(code,ring);return ring
}
function raster(obs,out){
 const {w,fl,offset,q,faces,onset,gain}=obs;
 const ring=cells(w,fl),A=plate(q.a),B=plate(q.b),p=round(q.x*256)/256;
 const bank=new Float32Array(count),burn=new Float32Array(count),windows=new Float32Array(count);
 let marks=0,fire=0,source=0;
 for(let side=0;side<4;side++){
  const pair=faces[side];if(!pair||offset<0)continue;
  const v=round(pair.q*24)/24*(pair.b.ix?1:onset[side]/24);
  for(const [r,weight]of [[pair.a,pair.b.ix?1-v:0],[pair.b,v]]){
   if(!weight)continue;
   for(let j=0;j<58;j++){
    const m=offset+j,k=ring[side][j],sm=r.smoke[m],fc=r.fire[m];
    // Obscured and missing windows are not positive smoke sightings.
    const grey=sm===1?1:sm===2?.47:0,hot=fc===4?1:fc===3?.67:fc===2?.23:0;
    if(!grey&&!hot)continue;
    bank[k]+=max(grey,hot*.82)*weight*.5;
    windows[k]+=grey*weight*.5;
    burn[k]+=hot*weight*.5;
    marks+=grey*weight;fire+=hot*weight
   }
  }
 }
 const thin=blur(bank),aft=blur(blur(thin)),far=blur(blur(blur(blur(aft))));
 const red=blur(burn),air=blur(windows);
 const top=min(.44,marks/129+fire/100);
 for(let j=0;j<count;j++){
  const density=A?(1-p)*A.smoke[j]+p*B.smoke[j]:0;
  const flame=A?(1-p)*A.hot[j]+p*B.hot[j]:0;
  const warm=A?(1-p)*A.light[j]+p*B.light[j]:0;
  const local=.63*thin[j]+.76*aft[j]+.72*far[j]+.69*gain*density;
  const attention=max(.9*gain*flame,.9*burn[j]);
  set8(out,j*4,local);
  set8(out,j*4+1,warm*.93*gain+red[j]*1.22);
  set8(out,j*4+2,attention);
  set8(out,j*4+3,windows[j]*.5+air[j]*.94);
  source+=min(1,local+.28*attention)
 }
 const mix=min(.64,top+.52*source/count);
 return {tower:w,floor:fl,clues:round(marks*10)/10,fire:round(fire*10)/10,gas:!!A,mix,visible:source>.035}
}
U.roomField={n,measure,raster,blur}
})(SiteStudy);
