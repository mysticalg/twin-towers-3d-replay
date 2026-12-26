/* Spatial distribution of printed end-state markers, independent of time
   interpolation. Individual symbols are not a count of distinct members. */
((U)=>{
'use strict';
const {S,clamp,mn,mx,abs}=U,F=U.bending;
const $=id=>document.getElementById(id),pal=['#a2e994','#ff665c','#54ccff','#f7a2e4'];
const keys=['Web diagonals','Seats and gusset plates','Primary to bridging truss','Long-span to transfer truss'];
const ref=(p,txt)=>'<a href="https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101043#page='+p+'" target="_blank" rel="noopener">'+txt+' ↗</a>';
function study(player,st,select,fit,get){
 const view=player.app.view,s=player.state,world=$('space');
 let mode='',mask=[true,true,true,true],active=null,marks=[],press=null,held=null,frozen=0;
 let root=document.createElement('div');root.id='sfExtra';$('sfSource').after(root);
 root.innerHTML=`<div class="sfLine"><b>Member failures</b><span>Final model charts</span></div>
 <div class="sfGroup"><button id="mfA">North 96 · +100</button><button id="mfC">South 82 · +60*</button></div>
 <div id="mfPanel" hidden><div id="mfTitle"></div><div id="mfList"></div>
 <div id="mfPick"></div><div id="mfNote"></div><div class="sfGroup"><button id="mfExit">Back to timed floors</button></div></div>`;
 let stamp=document.createElement('div');stamp.id='mfLegend';stamp.hidden=true;
 $('sfOverlay').append(stamp);
 const ask=()=>player.request();
 function tell(){
  $('mfPick').hidden=active==null;
  if(active!=null){
   let [k,x,y]=MEMBERMAP[mode].pts[active];
   $('mfPick').innerHTML='<b>'+keys[k]+'</b><br>Near '+abs(x).toFixed(1)+' m '+(x<0?'W':'E')+' · '+abs(y).toFixed(1)+' m '+(y<0?'S':'N')+
    '<button id="mfLook">Cut through this area</button>';
   $('mfLook').onclick=()=>select(mode,[x,y],false)
  }
 }
 function tag(){
  let viz=!!mode;
  $('mfPanel').hidden=!viz;stamp.hidden=!viz;
  for(let n of ['A','C']){
   let b=$('mf'+n);b.classList.toggle('active',!!mode&&mode[0]===n);
   b.setAttribute('aria-pressed',String(!!mode&&mode[0]===n))
  }
  $('sfOverlay').classList.toggle('memberBoard',viz);
  if(!viz){ask();return}
  const q=MEMBERMAP[mode],ct=q.counts;
  const all=ct.reduce((a,b)=>a+b,0);
  $('mfTitle').innerHTML='<b>'+all+' model break elements</b> · '+ref(q.page,'Fig. '+q.fig);
  $('mfList').innerHTML=keys.map((k,i)=>'<button data-mf="'+i+'" aria-pressed="'+mask[i]+'" '+(ct[i]?'':'disabled')+'><i style="background:'+pal[i]+'"></i><span>'+k+'</span><b>'+ct[i]+'</b></button>').join('');
  $('mfNote').innerHTML=(mode==='A96'?'No truss seats failed in this calculation. Many lower chords remained connected. ':'The +60 min result is later than the South Tower collapse onset. The seat and plate group includes several types of failure. ')+
   'The numbers are totals from '+ref(q.page+1,mode==='A96'?'Table 5–13':'Table 5–16')+'. Some symbols overlap. '+q.pts.length+' groups could be placed approximately. Separate failure times are unavailable. <a href="data/member-symbols.csv" target="_blank">Locations</a>';
  for(let b of $('mfList').querySelectorAll('button'))b.onclick=()=>{
   let k=+b.dataset.mf;mask[k]=!mask[k];
   if(!ct.some((n,i)=>n&&mask[i]))mask.fill(true);
   if(active!=null&&!mask[q.pts[active][0]])active=null;
   tag()
  };
  stamp.innerHTML='<span>End state · +'+q.end+' min'+(mode==='C82'?' · Beyond collapse onset':'')+'</span><div>'+
  ['Diagonals','Seats / plates','Bridging','Transfer'].map((v,i)=>ct[i]&&mask[i]?'<span><i style="background:'+pal[i]+'"></i>'+v+'</span>':'').join('')+'</div>';
  tell();ask()
 }
 function off(){
  if(!mode)return false;
  mode='';Object.assign(st,held);held=null;marks=[];active=null;
  tag();return true
 }
 function on(key){
  if(!Object.hasOwn(MEMBERMAP,key))return;
  off();player.pause();
  held=Object.fromEntries(['deck','frame','columns','showStatus','showHeat','final','zoom','tint','initial'].map(k=>[k,st[k]]));
  Object.assign(st,{deck:false,frame:true,columns:false,showStatus:false,showHeat:false,final:true,zoom:1,tint:false,initial:0});
  mode=key;active=null;mask.fill(true);
  select(key,null,true);frozen=s.t;
  tag();$('sfBody').scrollTop=0
 }
 function auto(t){
  if(!mode)return false;
  if(s.playing||abs(t-frozen)>.0001||mode!==st.c+st.f||st.mode==='wall')return off();
  return false
 }
 function go(e){
  if(!press||!mode||Math.hypot(e.clientX-press[0],e.clientY-press[1])>4)return;
  let r=world.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  let dist=12,idx=null;
  for(let [a,b,k] of marks){
   let l=Math.hypot(a-x,b-y);
   if(l<dist){dist=l;idx=k}
  }
  if(idx!=null){active=idx;tell();$('mfPick').scrollIntoView({block:'nearest'});ask()}
 }
 function down(e){press=[e.clientX,e.clientY]}
 function draw(g,width,height){
  marks=[];if(!mode)return;
  let {c,w,f,q,axis,mode:section}=st;
  let [X,Y]=S.centre[w],z=S.z[w][f],pt=MEMBERMAP[mode].pts;
  let rad=clamp(height/view.view[5]*.275,1.96,8);
  let layers=[];
  for(let j=0;j<pt.length;j++){
   let [k,x,y]=pt[j];if(!mask[k])continue;
   if(section==='section'&&abs((axis?x:y)-st.cross)>st.depth)continue;
   let h=F.read(q,x,y,0)*st.zoom-[.55,.27,.19,.35][k];
   let pos=view.project([X+x,Y+y,z+h]);
   if(abs(pos[2])>1||pos[0]<1||pos[1]<0||pos[0]>width||pos[1]>height)continue;
   layers.push([pos[0],pos[1],j,k,pos[2]])
  }
  layers.sort((a,b)=>a[2]===active?1:b[2]===active?-1:b[4]-a[4]);
  for(let [u,v,j,k] of layers){
   let on=j===active,a=on?rad+3.6:rad;
   g.beginPath();g.arc(u,v,a,0,Math.PI*2);g.fillStyle=pal[k];g.fill();g.strokeStyle=on?'white':'#12232a';g.lineWidth=on?2:1.0;g.stroke();
   marks.push([u,v,j]);
   if(on){
    let left=u>width*.59?-1:1;
    g.font='600 12px system-ui';g.lineWidth=3;g.strokeStyle='#0d222d';g.fillStyle='#f2f9fe';
    g.textAlign=left>0?'left':'right';g.textBaseline='middle';
    g.strokeText(keys[k],u+left*(a+5),v);g.fillText(keys[k],u+left*(a+5),v)
   }
  }
 }
 function save(){
  return mode?{members:mode,breaks:mask.map(a=>+a).join(''),pin:active==null?'':active}:{}
 }
 function restore(){
  let k=get('members');if(!Object.hasOwn(MEMBERMAP,k))return false;
  on(k);
  let bits=get('breaks');if(/^[01]{4}$/.test(bits)&&MEMBERMAP[k].counts.some((n,i)=>n&&bits[i]==='1'))mask=bits.split('').map(x=>x==='1');
  if(get('pin')!=null&&get('pin')!==''&&Number.isInteger(+get('pin'))&&mask[MEMBERMAP[k].pts[+get('pin')]?.[0]])active=+get('pin');
  tag();return true
 }
 world.addEventListener('pointerdown',down);world.addEventListener('pointerup',go);
 $('mfA').onclick=()=>on('A96');$('mfC').onclick=()=>on('C82');
 $('mfExit').onclick=()=>{off();select('',null,false)};
 function close(){world.removeEventListener('pointerdown',down);world.removeEventListener('pointerup',go);root.remove();stamp.remove()}
 return {on,off,auto,restore,save,draw,close,get showing(){return !!mode},get location(){return active==null?null:MEMBERMAP[mode].pts[active].slice(1)},get key(){return [mode,...mask,active].join('')}}
}
U.memberStudy=study
})(SiteStudy);
