/* Replay a source sample at native frame numbers. Do not position a 3D object
   on a ray when the distance and the nature of the feature are unknown. */
((U)=>{
'use strict';
const {$,toast}=U.ui;
function sampleTools(player){
 let serial=0,state=null;
 const a=document.createElement('a');a.id='candidateLink';a.hidden=true;
 a.title='Reopen the source comparison and native coordinates';
 $('sourceHead').insertBefore(a,$('clipDetail'));
 const reset=()=>{serial++;a.hidden=true;state=null};
 async function restore(key){
  reset();
  let token=serial,c=player.compare.current;if(!c)return;
  if(!/^[RLUVX]\d{3,4}[a-z]?\.\d{1,5}$/.test(key))return;
  const parts=key.split('.');
  try{
   let data=await U.review.init(),s=data.byId.get(parts[0]),n=+parts[1];
   if(serial!==token||!s||n>=s.total||s.key!==c.clip)return;
   const i=s.offset+n,k=data.clip[i],j=CLIPS[k-1];
   if(!k||j.id!==c.id||s.delta===null)return;
   let obs=await U.review.block(i,data.f[i]);
   if(serial!==token)return;
   const falling=(data.flags[i]&1)!==0;
   const points=falling?obs.path:obs.samples;
   const samples=new Map(points.filter(p=>p.f+s.delta>=c.lo&&p.f+s.delta<=c.hi).map(p=>[p.f+s.delta,p]));
   const when=data.f[i]+s.delta;
   a.href='atlas.html#row='+key;
   a.textContent=key+' ↗';a.hidden=false;
   state={key,samples,falling,when,c};
   if(!$('overlay').classList.contains('active'))$('overlay').click();
   if(!player.state.loop){
    const lo=Math.max(c.lo,points[0].f+s.delta),hi=Math.min(c.hi,points.at(-1).f+s.delta);
    if(hi>lo)player.setLoop(U.sourceTime(c,lo),U.sourceTime(c,hi+.45))
   }
   player.request()
  }catch(e){if(token===serial)toast('Source loaded. The position data could not be opened.')}
 }
 function draw(c,n,g,w,h,on){
  if(!state||!on||c!==state.c)return;
  let {samples,falling,when}=state;
  const p=samples.get(n);
  if(!p)return;
  const x=t=>t.u*w/c.width,y=t=>t.v*h/c.height;
  g.save();
  if(falling){
   g.beginPath();g.moveTo(x(p),y(p));
   for(let i=n-1;i>=n-24;i--){
    const t=samples.get(i);if(!t)break;
    g.lineTo(x(t),y(t))
   }
   g.strokeStyle='#112535';g.lineWidth=3;g.stroke();g.strokeStyle='#97fcdf';g.lineWidth=1.6;g.stroke()
  }
  g.beginPath();g.arc(x(p),y(p),n===when?12:9,0,2*Math.PI);
  g.strokeStyle='#112535';g.lineWidth=3.7;g.stroke();
  if(!falling&&n!==when)g.setLineDash([3,2]);
  g.strokeStyle=falling?'#99f5e3':'#ffe08b';g.lineWidth=2;g.stroke();g.restore()
 }
 return {reset,restore,draw,get key(){return state?.key}}
}
U.sampleTools=sampleTools
})(SiteStudy);
