/* Categorical window maps, NCSTAR 1-5A appendices C–J. Keep the two map layers
   separate. A fire category replaces the glass symbol on the combined plate. */
((U)=>{
'use strict';
const {S,clock,hm,smooth,clamp,mix,mx,mn,cos,sin,abs,faceNames,wall}=U,src=WINDOWS911;
const alpha=src.alphabet,ft=[0,0,.31,.82,1.34,0],st=[0,1,.22,0,0,0,0];
const cFire=['#cbd6d7','#475868','#f9d454','#f48742','#ed493a','#7697b2','#818489'];
const cSmoke=['#e4e9eb','#272d38','#92949b','#e4e9eb','#e4e9eb','#7697b2','#806b5c'];
const sources=[null,[],[]],allTimes=[null,[],[]],sections=8;
for(let w of [1,2]){
 const z=S.z[w],{levels,sides}=src.buildings[w];
 for(let f=0;f<4;f++){
  const a=sides[f],n=levels.length*58;
  const cavity=new Uint8Array(n);
  // Estimate deposits separately from the dated column observations.
  // Each chart applies forward from its timestamp. The time integral
  // at a chart boundary makes a reverse seek identical to a forward run.
  const up=levels.map(l=>l<107?levels.indexOf(l+1):-1),up2=levels.map(l=>l<106?levels.indexOf(l+2):-1);
  let frames=[];
  for(let ix=0;ix<a.ms.length;ix++){
   const [t,letters]=a.ms[ix],fire=new Uint8Array(n),smoke=new Uint8Array(n);
   const prev=frames[ix-1],coat=new Float32Array(n),rate=new Float32Array(n);
   if(prev)for(let i=0;i<n;i++)coat[i]=prev.coat[i]+(t-prev.at)*prev.rate[i];
   const roots=Array.from({length:sections},()=>({load:0,x:0,z:0,hidden:0,count:0}));
   const sector=Array.from({length:sections},()=>({wt:0,x:0,z:0,b:0,light:0,heat:0,miss:0})),emissions=[],vents=[];
   if(!allTimes[w].includes(t))allTimes[w].push(t);
   let heating=0;
   for(let i=0;i<n;i++){
    const v=alpha.indexOf(letters[i]),h=fire[i]=v%6,s=smoke[i]=Math.floor(v/6);
    let fl=levels[Math.floor(i/58)],bay=i%58+1;
    let u=(bay-29.5)*1.016,level=z[fl]+(z[fl+1]-z[fl])*.59;
    if(fl>=108){if(s===1||s===2)vents.push([u,level,st[s]]);continue}
    const l=ft[h],grey=st[s];
    if(h===1||h===4)cavity[i]=1;
    // Neither open glass nor an obscured window contributes to the dose.
    const flux=mx(h===4?1:h===3?.39:h===2?.065:0,s===1?.52:s===2?.115:0);
    if(flux>0){
     let j=Math.floor(i/58),c=i%58;
     rate[i]+=flux;
     if(c>0)rate[i-1]+=flux*.17;
     if(c<57)rate[i+1]+=flux*.17;
     // Step by floor number, not by plate index. South plates skip levels.
     if(up[j]>=0)rate[up[j]*58+c]+=flux*.31;
     if(up2[j]>=0)rate[up2[j]*58+c]+=flux*.049
    }
    if(l)heating++;
    const group=Math.floor((bay-1)*sections/58),sec=sector[group];
    if(fl>=(w===1?92:77)&&fl<=(w===1?99:84)){
     const r=roots[group],k=mx(grey,l*.29);
     r.load+=k;r.x+=k*u;r.z+=k*level;r.count++;
     if(s===5)r.hidden++
    }
    if(s===5)sec.miss++;
    if(l>0||grey>0){
     let k=grey+.149*l;
     sec.x+=k*u;sec.z+=k*level;sec.wt+=k;sec.heat+=l;
     sec.b+=s===1?1:0;sec.light+=s===2?1:0;
     emissions.push([i,fl,bay,u,level,l,grey,h])
    }
   }
   for(let j=0;j<sections;j++){
    // A hidden part of the wall can sit behind a dense plume. Only
    // retain preceding evidence, at sector resolution, for the moving air.
    const r=roots[j],p=prev?.roots[j],fallback=((j+.5)/sections-.5)*58.93;
    r.x=r.load>0?r.x/r.load:fallback;
    r.z=r.load>0?r.z/r.load:(w===1?356:302);
    const missing=r.hidden/mx(1,r.count);
    const memory=p?p.memory*Math.exp(-(t-prev.at)/1650):0;
    r.extra=mx(0,memory-r.load)*smooth(.11,.66,missing);
    r.memory=r.load+r.extra;
    r.base=p&&r.memory>0?mix(r.z,p.base,r.extra/r.memory):r.z;
    let q=sector[j];
    if(q.wt>0){q.x/=q.wt;q.z/=q.wt}
    else{q.x=((j+.5)/sections-.5)*58.93;q.z=w===1?356:302}
   }
   frames.push({at:t,ix,fire,smoke,coat,rate,roots,open:cavity.slice(),sector,emissions,vents,heating,page:a.first+2*ix})
  }
  sources[w].push({...a,levels,frames,at:frames[0].at,end:frames.at(-1).at});
 }
 allTimes[w].sort((a,b)=>a-b)
}
function at(w,f,t){
 const a=sources[w][f],ms=a.frames;
 if(t<ms[0].at)return null;
 let l=0,r=ms.length;
 while(l<r-1){let z=(l+r)>>1;if(ms[z].at<=t)l=z;else r=z}
 return ms[l]
}
function states(w,f,t,seconds=9){
 let s=sources[w][f],b=at(w,f,t);
 if(!b)return null;
 if(b.ix===0)return {a:b,b,q:1};
 const q=seconds?smooth(b.at,b.at+seconds,t):1;
 return {a:q>=1?b:s.frames[b.ix-1],b,q}
}
function bayIndex(w,fl,b){
 const i=sources[w][0].levels.indexOf(+fl);
 if(i<0||b<1||b>58)return -1;
 return i*58+b-1
}
function win(w,f,fl,b,t){
 let s=sources[w][f],q=at(w,f,t),i=bayIndex(w,fl,b);
 if(!q||i<0)return null;
 return {fire:q.fire[i],smoke:q.smoke[i],state:q,number:fl+'-'+(s.offset+b),page:q.page}
}
function url(w,f,q,smoke=false){
 let a=sources[w][f];
 return 'https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id='+a.book+'#page='+(q.page+(smoke?1:0))
}
const film=dose=>dose>0?1.-Math.exp(-dose/428):0;
function windowMap(w){
 let data=new Uint8Array(256*112*4),texture=new U.T.DataTexture(data,256,112,U.T.RGBAFormat,U.T.UnsignedByteType);
 texture.magFilter=texture.minFilter=U.T.NearestFilter;texture.needsUpdate=true;
 let stamp=-1,lastWash=false;
 const {levels}=src.buildings[w],limit=levels.indexOf(108)*58;
 function run(t,o){
  let age=t-clock[w].at,fall=t-clock[w].fail;
  const j=age<0?-2:fall>13?-3:Math.floor(age*6);
  const wash=!!o.soot&&o.sootWash!==false;
  if(j===stamp&&wash===lastWash)return;
  stamp=j;lastWash=wash;
  data.fill(0);
  if(age>=0&&fall<=13){
   const tm=clock[w].at+j/6;
   for(let f=0;f<4;f++){
    const x=states(w,f,tm,4);
    if(!x)continue;
    const {a,b,q}=x,early=smooth(.74,5.4,age),dt=mx(0,mn(tm,clock[w].fail)-b.at);
    for(let i=0;i<limit;i++){
     let fl=levels[Math.floor(i/58)],win=i%58+1,cell=4*(f*64+win+1+256*fl);
     const fire=mix(ft[a.fire[i]],ft[b.fire[i]],q);
     const flicker=.89+.205*cos(j*.108+fl*1.644+win*.492)+.097*sin((win+fl)*1.91+j*.44);
     data[cell]=Math.round(255*clamp(fire*early*flicker));
     if(wash){
      let dose=b.coat[i]+dt*b.rate[i];
      if(dose>0)data[cell+1]=Math.round(255*film(dose)*(.88+.12*U.random(cell)))
     }
     data[cell+2]=b.open[i]&&age>.41?235:0;
     data[cell+3]=b.fire[i]===5?0:255;
    }
   }
  }
  texture.needsUpdate=true
 }
 return {texture,run}
}
U.openings={at,states,sources,allTimes,win,bayIndex,sections,url,windowMap,film,ft,st,cFire,cSmoke};
})(SiteStudy);

