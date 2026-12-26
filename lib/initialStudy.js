/* Damage sets used by the original full-floor calculation, NCSTAR 1-6C.
   Initial case codes are distinct from the later impact tables in INSIDE. */
((U)=>{
'use strict';
const {H,T,clamp}=U,F=U.bending;
const $=id=>document.getElementById(id),which=c=>c==='B'?'A':c;
const impact=c=>INITIAL.scenarios[which(c)];
const names=['Intact','Alignment affected','Plastic strain','Rotated','Severed','Plastic strain at connection'];
const reports=(p,t)=>'<a href="https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101043#page='+p+'" target="_blank" rel="noopener">'+t+' ↗</a>';
const cores=(c,fl)=>impact(c).core?.[fl]||{};
const edge=(w,fl)=>INITIAL.perimeter[w].filter(([j])=>j===fl);
const dcache={};
const n=256;
const color=['','#58dfe6','#ff6558','#ffc45e'];
function pixels(c,fl){
 let key=which(c)+fl;
 if(!dcache[key]){
  const a=impact(c),bits=new Uint8Array(n*n);
  let at=x=>clamp(Math.round((x/(2*H)+.5)*n),0,n);
  for(let [v,flag] of [[a.insulation,1],[a.structure,2]])for(let [x0,y0,x1,y1] of v[fl]||[]){
   let a=at(x0),b=at(x1);
   for(let i=at(-y1);i<at(-y0);i++)for(let j=a;j<b;j++)bits[i*n+j]|=flag
  }
  let tex=new T.DataTexture(bits,n,n,T.RedFormat,T.UnsignedByteType);
  tex.needsUpdate=true;tex.magFilter=tex.minFilter=T.NearestFilter;
  dcache[key]={bits,tex}
 }
 return dcache[key]
}
function where(c,fl,x,y){
 let a=impact(c);
 const inZone=k=>(a[k][fl]||[]).some(([x0,y0,x1,y1])=>x>=x0&&x<=x1&&y>=y0&&y<=y1);
 return +inZone('insulation')+2*inZone('structure')
}
const keyNames=['Off','Fireproofing','Structure','Both'],tag=['Outside shading','Fireproofing','Structure','Overlap'];
function create(st,get,controls,inspect){
 let panel=document.createElement('div');panel.id='ijPanel';
 $('sfSource').after(panel);
 panel.innerHTML='<div class="sfLine"><b>Initial floor damage</b><span id="ijCase"></span></div><div class="sfGroup">'+keyNames.map((v,i)=>'<button data-imap="'+i+'">'+v+'</button>').join('')+'</div>'+
 '<div id="ijLead"></div><details id="ijTable"><summary id="ijSum">Initial column marks</summary><div id="ijBlocks"></div><div id="ijSources"></div></details>';
 let notice=document.createElement('div');notice.id='ijNotice';$('sfReadout').after(notice);
 let disp=get('initial');st.initial=['1','2','3'].includes(String(disp))?+disp:0;
 if(st.initial)st.showHeat=false;
 let last='';
 function press(){
  for(let b of panel.querySelectorAll('[data-imap]')){
   let on=+b.dataset.imap===st.initial;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))
  }
 }
 for(let b of panel.querySelectorAll('[data-imap]'))b.onclick=()=>{
  st.initial=+b.dataset.imap;
  if(st.initial)st.showHeat=false;
  controls()
 };
 function map(ctx){
  if(!st.initial||st.q.min<0)return;
  let {c,f,initial}=st,m=impact(c);
  let lists=[m.insulation[f]||[],m.structure[f]||[]];
  let ink=(box,k)=>{
   let [a,b,c,d]=box;
   let x=200+190*a/H,y=200-190*d/H,w=190*(c-a)/H,h=190*(d-b)/H;
   ctx.globalAlpha=.855;ctx.fillStyle=color[k];ctx.fillRect(x,y,w,h);
   ctx.globalAlpha=1;ctx.lineWidth=1.5;ctx.strokeStyle='#122530';ctx.strokeRect(x,y,w,h)
  };
  for(let k of [0,1])if(initial&(k+1))for(let p of lists[k])ink(p,k+1);
  if(initial===3)for(let [x0,y0,x1,y1] of lists[0])for(let [u0,v0,u1,v1] of lists[1]){
   let a=Math.max(x0,u0),b=Math.max(y0,v0),c=Math.min(x1,u1),d=Math.min(y1,v1);
   if(a<c&&b<d)ink([a,b,c,d],3)
  }
 }
 function update(point,hidden){
  let {w,c,f,q,initial}=st;
  panel.hidden=hidden;
  let past=q.min>=0,v=where(c,f,...point)&initial,a=impact(c),fl=f-1,id=which(c)+'i';
  let k=[w,c,f,+past,+hidden,initial,v].join('/');
  if(k===last)return;last=k;
  press();
  notice.hidden=!initial||hidden||!past;
  $('sfOverlay').classList.toggle('showInput',!notice.hidden);
  if(hidden)return;
  $('ijCase').textContent=(c==='B'?'Bi uses Ai':id)+' · floor '+f;
  let symbols=[1,2,3].filter(x=>(x&initial)===x).map(x=>'<span><i style="background:'+color[x]+'"></i>'+tag[x]+'</span>').join('');
  notice.innerHTML=symbols;
  let both=(initial&1&&a.insulation[f]?.length)||(initial&2&&a.structure[f]?.length);
  $('ijLead').hidden=!initial;
  if(initial)$('ijLead').innerHTML=(!past?'The overlay appears at impact.':!Object.hasOwn(a.structure,f)?'No initial plan for this level.':!both?'No shading on the selected diagram.':'Plan marker · <b>'+tag[v]+'</b>. Hatched areas across gaps are projections at reference level.')+
    ' '+(initial&1?reports(a.insulationPage,'Fireproofing')+' ':'')+(initial&2?reports(a.structurePage,'Structure'):'');
  const marks=Object.entries(cores(c,fl)).map(([id,v])=>[+id,names[v]]);
  const face=edge(w,fl).filter(([,n,s])=>!s).map(([,n,s,m])=>[n,m?'Severed':'Damaged']);
  const beams=edge(w,f).filter(([,n,s])=>s).map(([,n,s,m])=>[n,m?'Severed':'Damaged']);
  const grid=(title,list,empty='No marked positions.')=>'<b>'+title+'</b><div class="ijRows">'+(list.length?list.map(([n,t])=>'<button data-ini="'+n+'">'+n+' · '+t+'</button>').join(''):empty)+'</div>';
  $('ijSum').textContent='Below '+f+' · initial column and spandrel marks';
  $('ijBlocks').innerHTML=past?
   grid('Core · storey '+fl,marks,c==='D'?'No Di core diagram was supplied. The viewer leaves this layer unmarked.':'No marked positions.')+
   grid('Exterior · storey '+fl,face)+grid('Spandrels · level '+f,beams):
   'These marks apply after impact.';
  $('ijSources').innerHTML='Only severed positions are shown as cuts. The impact maps in Core use the later estimates. '+
  reports(w===1?146:152,'Exterior grid')+' · '+reports(w===1?147:152,w===1?'Ai core':'Ci core')+
  ' · <a href="https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101366#page=77" target="_blank" rel="noopener">Initial cases ↗</a>';
  for(let b of $('ijBlocks').querySelectorAll('[data-ini]'))b.onclick=()=>inspect(+b.dataset.ini)
 }
 function close(){notice.remove();panel.remove()}
 return {update,close,map}
}
U.initialDamage={cores,edge,pixels,where,create}
})(SiteStudy);
