/* 100 Duane Street. Each entry points at an account, independently of the
   evacuation simulation. A film timestamp is an offset in one published cut. */
((U)=>{
'use strict';
const D=window.RESPONDERS;if(!D?.duane)return;
const {$,all,esc,link,dialog,option}=U.ui;
const times=['first','impact','south','north'],titles=['North impact','South impact','South collapse','North collapse'];
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
const film=(t,name=clock(t))=>link(D.film+'&t='+t+'s',name,'nauPlay');
const localize=l=>l&&l.w?l.w===1?'North Tower':l.w===2?'South Tower':'WTC 7':'Street';
const fmt=(v,z=1)=>Math.round(v*z)/z;
const sites=[...D.duane,...D.related],coords=p=>p.w?[...U.escapeRoutes.centre[p.w].slice(0,2),p.f]:D.locations[p.area].slice(1,4);
function init(player){
 const F=player.fdny;if(!F)return;
 const get=k=>F.index.get(k);
 const op=document.createElement('button');op.id='showNaudet';op.textContent='Naudet';op.title='Follow the Duane Street crews in reports and film';$('showFDNY').after(op);
 const names=k=>get(k).name;
 const pos=()=>player.egress.state.anchor||player.street.anchor;
 const spot=(p,k,label='Show in 3D')=>F.tag(get(k),p,'nauShow')+label+' ↗</button>';
 function overview(r,idx){
  const a=r.points,xy=a.map(coords),p=xy[idx];
  // Keep the site for orientation, zoom to the region containing the reports.
  const xx=xy.map(q=>q[0]),yy=xy.map(q=>q[1]);
  const l=Math.min(-215,...xx),b=Math.min(-162,...yy),h=Math.max(225,...yy),right=Math.max(244,...xx);
  const cx=(right+l)*.5,cy=(h+b)*.5,s=Math.min(332/(right-l+158),236/(h-b+140));
  const x=v=>fmt(190+(v-cx)*s,10),y=v=>fmt(141-(v-cy)*s,10);
  const path=(flat)=>flat.reduce((t,v,j)=>t+(j%2===0?(j?' L':'M')+x(v):' '+y(v)),'');
  const polygon=pts=>'<path d="'+path(pts)+'Z"/>';
  let roads='',shapes='',towers='',shore='';
  for(const [name,w,c] of [...U.S.roads,...D.extraRoads]){
   if(!c.some((v,j)=>!(j%2)&&x(v)>=-64&&x(v)<=444&&y(c[j+1])>=-56&&y(c[j+1])<=336))continue;
   roads+='<path stroke-width="'+Math.max(1,fmt(w*s,10))+'" d="'+path(c)+'"/>'
  }
  for(const [,h,polys]of U.S.low)for(const c of polys)shapes+=polygon(c);
  shapes+=polygon([-19,189,-5,144,70,143,81,187]);
  for(const [xx,yy] of [[0,0],[66.77,-103.88]])towers+=polygon([xx-32,yy-32,xx+32,yy-32,xx+32,yy+32,xx-32,yy+32]);
  if(window.DISTRICT)for(const c of DISTRICT.shore){
   if(c.length<20)continue;
   const bounds=c.filter((v,j)=>j%2===0);
   if(Math.max(...bounds)<l-900||Math.min(...bounds)>right+900)continue;
   shore+=polygon(c)
  }
  const used=[],counts=[];
  for(let i=0;i<xy.length;i++){
   const [u,v]=xy[i],px=x(u),py=y(v);
   let j=used.findIndex(([a,b])=>Math.hypot(a-px,b-py)<16);
   if(j<0){j=used.length;used.push([px,py]);counts.push([])}
   counts[j].push(i)
  }
  const points=used.map(([a,b],i)=>{
   const list=counts[i],here=list.includes(idx),n=here?idx:list[0],u=here?x(p[0]):a,v=here?y(p[1]):b;
   const click=here&&list.length>1?list[(list.indexOf(idx)+1)%list.length]:n;
   return '<button data-place="'+click+'" title="'+esc(F.place(r.points[click]))+'" aria-label="Report '+(click+1)+' · '+esc(F.place(r.points[click]))+'" style="left:'+(u/3.8)+'%;top:'+(v/2.82)+'%" class="nauPin'+(here?' chosen':'')+'">'+(n+1)+'</button>'
  }).join('');
  const unit=s>.35?100:250;
  return '<div class="nauMap" aria-label="Reported areas on the site grid">'+
   '<svg viewBox="0 0 380 282" aria-hidden="true"><rect width="380" height="282" fill="#15363f"/><g fill="#28464a">'+shore+'</g><g stroke="#486165" fill="none" stroke-linecap="round">'+roads+'</g><g fill="#637a7b">'+shapes+'</g><g fill="#97b1ae">'+towers+'</g>'+
   '<g stroke="#c3ddd9" fill="none"><path d="M14 254v4h'+(unit*s)+'v-4"/><path d="M350 44l9-18 -1 12 -8 6" fill="#c3ddd9"/></g><g font-size="10.5" fill="#d6edeb"><text x="14" y="274">'+unit+' m</text><text x="359" y="22">N</text></g></svg>'+points+'</div>'
 }
 function open(k='138',idx=null,mode='reports',filter='day'){
  if(!sites.includes(k))k='138';
  let r=get(k),p0=pos(),j=Number.isInteger(idx)&&r.points[idx]?idx:p0?.id===k?p0.i:0;
  let valid=['reports','film','compare'];if(!valid.includes(mode))mode='reports';
  dialog('100 Duane Street · Naudet footage','<div class="evDialog fdBase nau">'+
   '<div class="nauTabs">'+[['reports','Locations'],['compare','Compare crews'],['film','Film index']].map(([id,label])=>'<button aria-pressed="'+(mode===id)+'" data-nmode="'+id+'">'+label+'</button>').join('')+'<button data-register="mapped">All FDNY ↗</button></div>'+
   '<div id="nauBody"></div><div class="fdRefs">'+link('docs/responders.html#duane','Sources & timing')+link(D.references.lens[1],'Museum account')+link(D.film,'Full video · '+clock(D.clipLength))+link('data/naudet-cues.csv','Cue list')+'</div></div>',el=>{
    F.bind(el);
    const body=$('nauBody');
    function bind(){
     F.bind(body);
     for(const b of all('[data-place]',body))b.onclick=()=>{j=+b.dataset.place;draw(false)};
     for(const b of all('[data-open-crew]',body))b.onclick=()=>open(b.dataset.openCrew,b.dataset.step?+b.dataset.step:null);
     for(const b of all('[data-nmode]',el))b.onclick=()=>open(k,j,b.dataset.nmode);
     if($('nauSelect'))$('nauSelect').onchange=e=>{k=e.target.value;r=get(k);j=0;draw()};
     if($('nauScope'))$('nauScope').onchange=e=>{filter=e.target.value;draw()};
     if($('nauLink'))$('nauLink').onclick=()=>{
      const a=new URL(location.href);a.hash='naudet='+k+'&step='+(j+1)+'&tab='+mode;
      const input=document.createElement('input');input.readOnly=true;input.value=a.href;input.setAttribute('aria-label','Study link');input.className='fdPermalink';
      $('nauLink').after(input);$('nauLink').disabled=true;input.focus();input.select();
      navigator.clipboard?.writeText(a.href).then(()=>{if($('nauLink'))$('nauLink').textContent='Copied'}).catch(()=>{})
     }
    }
    function draw(reset=true){
     const p=r.points[j],a=r.points,prev=$('nauStops')?.scrollTop||0;
     if(mode==='reports'){
      const opts=ll=>ll.map(v=>option(v,names(v)+' · '+get(v).unit,k===v)).join('');
      const clips=D.clips.filter(c=>c[3]===k&&c[6]===j&&!p.refs.includes('y'+c[0]));
      const ctrl=(h,title)=>'<button '+(a[h]?'data-place="'+h+'"':'disabled')+'>'+title+'</button>';
      body.innerHTML='<div class="nauMember">'+F.photo(r)+'<div><select id="nauSelect" aria-label="Select firefighter"><optgroup label="100 Duane Street">'+opts(D.duane)+'</optgroup><optgroup label="Other companies">'+opts(D.related)+'</optgroup></select>'+
       '<small>'+esc(F.dept(r))+' · '+a.length+' reports'+(r.credit?' · FDNY portrait, 2023':'')+'</small></div><button data-dossier="'+k+'">Record ↗</button></div>'+
       '<div class="nauGrid"><div class="nauGeo">'+overview(r,j)+
       '<small>Numbered report areas. Nearby reports share a pin. Times marked as estimates set the replay clock for viewing.</small></div>'+
       '<div id="nauStops" role="group" aria-label="Reported locations">'+a.map((p,i)=>'<button aria-pressed="'+(i===j)+'" data-place="'+i+'"><b>'+(i+1)+'</b><span><small>'+esc(F.at(p))+'</small>'+esc(F.place(p))+'</span></button>').join('')+'</div></div>'+
       '<div class="nauPosition"><div class="nauStep">'+ctrl(j-1,'‹ Prev')+'<b>'+(j+1)+' / '+a.length+'</b>'+ctrl(j+1,'Next ›')+spot(p,k)+'</div>'+
       '<small>'+esc(F.at(p))+(p.uncertain?' · time estimated':p.kind==='T'?' · approximate time':' · event reference')+'</small><strong>'+esc(F.place(p))+'</strong>'+
       '<p>'+esc(p.note)+'</p><div class="fdRefs">'+F.refs(r,p)+clips.map(c=>film(c[0],'Compare '+clock(c[0]))).join('')+'</div></div>'+
       (player.traffic?.related(k,p)||'')+
    '<div class="nauShort"><button id="nauLink">Link to this report</button><small>Reports are separate observations. The intervening route is unknown.</small></div>';
      const list=$('nauStops'),item=list.querySelector('[aria-pressed=true]');
      if(!reset)list.scrollTop=prev;
      const a1=item.getBoundingClientRect(),b=list.getBoundingClientRect();
      if(a1.top<b.top+2||a1.bottom>b.bottom-2)list.scrollTop+=a1.top-b.top-(b.height-a1.height)/2
     }else if(mode==='compare'){
      body.innerHTML='<p>Jules accompanied Battalion 1. Gédéon stayed with Tony Benetatos at first. Engine 7 and Ladder 1 split into smaller groups. Select an event to compare the locations people reported.</p>'+
       '<select aria-label="Event" id="nauScope">'+times.map((t,i)=>option(t,titles[i],filter===t)).join('')+'</select><div class="nauCompare">'+sites.map(n=>{
        const q=get(n),t=times.includes(filter)?filter:'first',p=q.points.find(v=>v.basis===t);
        return '<div><button data-open-crew="'+n+'" data-step="'+(p?.index??'')+'">'+F.photo(q)+'<span>'+esc(q.name)+'<small>'+esc(q.unit)+'</small></span></button>'+(p?spot(p,n,esc(F.place(p))):'<small>No event-specific report</small>')+'</div>'
       }).join('')+'</div><p class="fdFine">Ladder 8 and Ladder 12 are listed for comparison. The two Ladder 12 hotel accounts are separate from the crews based at Duane Street.</p>'
     }else{
      const c=D.clips.filter(row=>filter==='other'?row[0]>=D.nextDay:filter==='fire'?row[0]>=8820&&row[0]<D.nextDay:filter==='site'?row[0]<8820:row[0]<D.nextDay);
      body.innerHTML='<p>Open a time in the <b>'+clock(D.clipLength)+'</b> Notelu edition. Player times count from the start of the upload. Cuts, inserted shots and changes of tape prevent a single conversion to EDT.</p>'+
       '<select id="nauScope" aria-label="Film segment">'+[['day','September 11 · all cues'],['site','Gas call, towers and streets'],['fire','Firehouse conversations'],['other','September 12 · excluded from replay']].map(([m,l])=>option(m,l,m===filter)).join('')+'</select>'+
       '<div class="nauClips">'+c.map(([s,name,note,n,code,kind,i])=>'<div>'+film(s)+'<div><small>'+esc(kind)+'</small><b>'+esc(name)+'</b><p>'+esc(note)+'</p>'+(n?'<button data-open-crew="'+n+'" data-step="'+i+'">Compare · '+esc(names(n))+' ↗</button>':'')+'</div></div>').join('')+'</div>'+
       '<small>Chapter names are paraphrased. Speech and radio cues use automatic captions as search aids. Camera position, speaker identity and transmission time require independent evidence. Links open the original upload, which contains distressing scenes.</small>'
     }
     bind()
    }
    draw()
   })
 }
 function restore(v){open(v.get('naudet'),v.has('step')?Number(v.get('step'))-1:null,v.get('tab')||'reports',v.get('event')||'day')}
 op.onclick=()=>open();return {open,restore}
}
U.duaneStudy=init
})(SiteStudy);
