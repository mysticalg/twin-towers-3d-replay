/* Frame-indexed measurements. Look up chunks by an integer record number.
   Each payload is column-major and compressed with raw DEFLATE. */
((U)=>{
'use strict';
const core=new Map(),detail=new Map(),thumbs=new Map(),pending=new Map();
const local=location.protocol==='file:';
let names={},manifest;
function readScript(src){
 if(pending.has(src))return pending.get(src);
 const p=new Promise((ok,no)=>{
  function read(attempt){
   const el=document.createElement('script');
   el.onload=()=>{el.remove();pending.delete(src);ok()};
   el.onerror=()=>{
    el.remove();
    if(!local&&attempt<2){setTimeout(()=>read(attempt+1),attempt?1250:340);return}
    pending.delete(src);no(new Error('Unable to load '+src))
   };
   el.src=attempt?src+'?retry='+attempt:src;document.head.appendChild(el)
  }
  read(0)
 });
 pending.set(src,p);return p
}
function unzip(base64,n){
 const chars=atob(base64),bytes=new Uint8Array(chars.length),buf=new Uint8Array(n);
 for(let j=0;j<bytes.length;++j)bytes[j]=chars.charCodeAt(j);
 const raw=U.inflate(bytes,buf);
 if(raw.byteLength!==n)throw Error('Incomplete measurement block');
 return raw.buffer
}
function retain(map,key,value,cap){
 if(map.size>=cap)map.delete(map.keys().next().value);
 map.set(key,value)
}
window.motionTitles=dict=>{names=dict};
window.motionIndex=object=>{
 const {count:n,sources,core:z}=object;
 const buf=unzip(z,22*n);delete object.core;
 const f=new Uint32Array(buf,0,n);
 const [source,row,flags,x,y,before,after,priority,clip]=Array.from({length:9},(_,i)=>new Uint16Array(buf,n*(4+i*2),n));
 const records=sources.map(([id,title,w,h,rate,length,offset,total,key,delta,links,tracks],slot)=>({id,title:names[id]||title,w,h,rate,length,offset,total,key,delta,links,tracks,slot}));
 for(const r of records)core.set(r.id,r);
 manifest={...object,records,byId:core,f,source,row,flags,x,y,before,after,priority,clip}
};
window.motionDetail=([id,n,pts,z])=>{
 const buf=unzip(z,(44*n+pts*3)*2),all=new Int16Array(buf);
 const start=new Uint32Array(n+1);
 for(let j=0;j<n;++j)start[j+1]=start[j]+all[j];
 if(start[n]!==pts)throw Error('Incomplete point samples');
 retain(detail,id,{n,pts,start,all},6)
};
window.stripBundle=(id,images)=>retain(thumbs,id,{images,type:'jpeg'},5);
window.screenBundle=([id,images])=>retain(thumbs,id,{images,type:'webp'},5);
async function init(){
 if(manifest)return manifest;
 if(local)await readScript('review-local/titles.js').catch(()=>{});
 await readScript('data/review/index.js');
 return manifest
}
async function block(globalIndex,refFrame){
 if(!Number.isInteger(globalIndex)||globalIndex<0||globalIndex>=441120)throw Error('Invalid record');
 const part=Math.floor(globalIndex/3072),j=globalIndex%3072;
 if(!detail.has(part))await readScript('data/review/d'+part+'.js');
 const {n,pts,start,all}=detail.get(part);
 if(j>=n)throw Error('Record missing');
 const val=k=>all[k*n+j];
 const samples=Array.from({length:7},(_,i)=>{
  const base=9+5*i;
  return {f:refFrame+val(base),x:val(base+1)/10,y:val(base+2)/10,u:val(base+3)/10,v:val(base+4)/10}
 });
 const path=[];
 for(let i=start[j];i<start[j+1];i++){
  const k=44*n+i;path.push({f:refFrame+all[k],u:all[k+pts]/10,v:all[k+pts*2]/10})
 }
 return {samples,path,size:val(1)/10,polarity:val(2),delta:val(3)/10,side:val(4)/10,a:val(5)/10,b:val(6)/10,peers:val(7),repeats:val(8)}
}
async function photo(k,j,full){
 if(!/^[RLUVX]\d{3,4}[a-z]?$/.test(k)||!Number.isInteger(j)||j<0||j>65535)return null;
 const id=k+'-'+Math.floor(j/80);
 if(!local&&!full)return null;
 if(!thumbs.has(id)){
  if(local)await readScript('review-local/'+id+'.js').catch(()=>{});
  if(!thumbs.has(id)&&full)await readScript('data/review/'+id+'.js')
 }
 const x=thumbs.get(id);if(!x)return null;
 const payload=x.images[x.type==='jpeg'?j%80:j];if(!payload)return null;
 const image=new Image();image.src='data:image/'+x.type+';base64,'+payload;
 await image.decode();return image
}
U.review={local,init,photo,block}
})(SiteStudy);
