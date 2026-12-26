/* Read-only bridge for local file: playback. Only known project assets are mapped. */
if(location.protocol==='file:'){
 const original=window.fetch.bind(window);
 window.fetch=async function(path,options){
  if(typeof path==='string'){
   const k=path.split('?')[0].replace(/^\.\//,'');
   if(window.studyBytes&&Object.hasOwn(window.studyBytes,k)){
    const b=atob(window.studyBytes[k]),v=new Uint8Array(b.length);
    for(let i=0;i<v.length;++i)v[i]=b.charCodeAt(i);
    return new Response(v,{status:200,headers:{'Content-Type':k.endsWith('.json')?'application/json':k.endsWith('.csv')?'text/csv':k.endsWith('.mp3')?'audio/mpeg':'application/octet-stream'}})
   }
  }
  return original(path,options)
 }
}
