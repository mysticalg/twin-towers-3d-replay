/* Recovery accounts describe areas at different dates, often months or
   years later. No individual routes, names or moving markers in this layer. */
((U)=>{
'use strict';
const {landingStudy:L,ui:{$},S,H}=U;
const rect=(x,y,w,h,z=.2)=>[[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],[x-w/2,y-h/2,z]];
function shape(a){
 const p=a[2][0],v=[];
 for(let i=0;i<p.length;i+=2)v.push([p[i],p[i+1],a[1]+.28]);
 return [...v,v[0]]
}
const city='https://www.nyc.gov/assets/home/downloads/pdf/press-releases/ddc_report.pdf';
const west='https://www.cbsnews.com/news/remains-found-around-ground-zero/';
const sites=[
 {key:'bank',area:'Outside the block',name:'130 Liberty St',short:'130 Liberty',date:'2005–06',place:'Former Bankers Trust / Deutsche Bank roof',outline:shape(S.low.find(a=>a[0]===130)),a:[102,-208,171],side:1,
 note:'The LMDC reports that most finds were in the roof’s stone ballast. A forensic study matched 325 successfully tested fragments to at least 54 people aboard Flight 11. How they reached the roof is unknown.',
 links:[['LMDC findings','https://www.renewnyc.com/plandesdev/130liberty/faq_130liberty_findings.asp'],['Forensic study · p. 4','https://media.voicesofseptember11.org/pdf/20250205_wtc_article_bodycompletenesslocations_001.pdf#page=4']]},
 {key:'west',area:'Outside the block',name:'90 West St',short:'90 West St',date:'2001–02',place:'West Street, south of Liberty',outline:shape(S.city.find(a=>a[0]===50)),a:[24,-252,98.3],side:-1,
 note:'City officials described a recovery in an elevator here shortly after the attacks. Later reporting covers this building and 130 Cedar Street together. The outline shows the building as a whole.',
 links:[['CBS News · 8 June 2002',west]]},
 {key:'cedar',area:'Outside the block',name:'130 Cedar St',short:'130 Cedar',date:'June 2002',place:'Upper floors searched',type:'group',outline:rect(61,-256,21,34,54),a:[61,-269,54],side:1,
 note:'Crews searched upper floors where windows were broken. The published account groups findings from 90 West and 130 Cedar. It does not specify a particular find on this roof. Approximate building area.',
 links:[['CBS News · joint report',west]]},
 {key:'north',area:'Tower footprint',name:'North Tower',short:'WTC 1',date:'September 2001',place:'Inside the North Tower shell',outline:rect(...S.centre[1],2*H,2*H),a:[0,0,.2],side:1,
 note:'A firefighter’s account describes a recovery in the shell of the North Tower a week after the attack. The outline marks the original tower footprint. The account gives no precise coordinates.',
 links:[['NPR · oral history','https://www.tpr.org/2011-09-07/nyc-firefighters-share-memories-from-ground-zero']]},
 {key:'south',area:'Tower footprint',name:'South Tower',short:'WTC 2',date:'Spring 2002',place:'Area near the Last Column',outline:rect(...S.centre[2],2*H,2*H),a:[67,-104,.2],side:1,
 note:'The 9/11 Memorial describes how members of Squad 41 marked a surviving South Tower core column near the recovery area. The highlighted footprint gives the building location only.',
 links:[['9/11 Memorial · account','https://www.911memorial.org/connect/blog/story-behind-last-columns-first-markings'],['Column history','https://www.911memorial.org/connect/blog/stories-they-tell-conserving-last-column']]},
 {key:'haul',area:'Western site edge',name:'West haul road',short:'Haul road',date:'October 2006',place:'Debris from a buried utility vault',outline:[[-104,114,.3],[-86,114,.3],[-17,-144,.3],[-35,-144,.3],[-104,114,.3]],a:[-68,11,.3],side:-1,
 note:'Crews found remains in debris taken from a Con Edison structure under the haul road. The shading follows the roughly 60-foot-wide work corridor. The exact vault position is unresolved here.',
 links:[['City report · pp. 2, 4',city+'#page=2']]},
 {key:'park',area:'Search beyond the site',name:'Park Place',short:'Park Pl',date:'April–May 2013',place:'Between 51 Park Pl and 50 Murray St',type:'search',outline:rect(139,277,34,25,19),a:[139,277,19],side:-1,
 note:'After a piece of aircraft wreckage was discovered between the buildings, the medical examiner’s team searched the ground. The team reported no human remains at this location. The rectangle indicates the vicinity.',
 links:[['AP · search result','https://www.bostonglobe.com/news/nation/2013/05/01/human-remains-located-site-where-piece-plane-was-found/7IX1DKCK2DaCrI35eC9DsL/story.html']]}
];
const colors={find:'#92f3dc',group:'#ffd596',search:'#c2d8f5'};
const kind=a=>a.type==='search'?'Search · none found':a.type==='group'?'Joint report':'Reported recovery';
function init(player,c,pane,legend,back,expand){
 const box=$('lrBody');
 box.innerHTML='<div id="lrSwitch"></div><section id="lrArticle" aria-live="polite"></section><div class="lpRow"><button id="lrFit">Fit areas</button><button id="lrClose">Simulated routes</button></div>';
 let group='';
 $('lrSwitch').innerHTML=sites.map(a=>{
  let header=group!==a.area?'<div>'+a.area+'</div>':'';group=a.area;
  return header+'<button data-area="'+a.key+'">'+a.name+'</button>'
 }).join('');
 function fit(){
  const [w,h]=player.view.dims,span=Math.max(700,464*h/w);
  const dx=w>850?Math.min(162,w*.13)*span/h:0;
  player.camera('custom',[46+dx,3,0,180,89,span,15])
 }
 function show(key,initial=false){
  const a=sites.find(v=>v.key===key)||sites[0];c.area=a.key;
  for(let b of box.querySelectorAll('[data-area]'))b.setAttribute('aria-pressed',String(b.dataset.area===c.area));
  $('lrArticle').innerHTML='<small style="color:'+colors[a.type||'find']+'">'+kind(a)+' · '+a.date+'</small><h3>'+a.place+'</h3><p>'+a.note+'</p><div>'+a.links.map(([n,url])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+n+' ↗</a>').join('')+'</div>';
  legend.innerHTML='<span><i></i>Find</span><span>Joint report</span><span>Search only</span><b>Later accounts · approximate areas</b>';
  if(initial)fit();
  player.request()
 }
 function tap(x,y){
  for(let [u,v,w,k] of c.recoveryHits||[])if(Math.abs(x-u)<w&&Math.abs(y-v)<17){show(k);expand();return}
 }
 $('lrFit').onclick=fit;$('lrClose').onclick=back;
 $('lrSwitch').onclick=e=>{let k=e.target.dataset.area;if(k)show(k)};
 return {show,tap}
}
function draw(c,{project,path,text,pen,w,h}){
 c.recoveryHits=[];
 path(L.site,'#10232cce',4);path(L.site,'#f4e8be',1.8,[9,6],'#29414a26');
 const rows=[];
 for(let a of sites){
  const on=a.key===c.area,ink=colors[a.type||'find'],pt=project(a.a);
  path(a.outline,'#0b272e',on?5:3,[],ink+(on?'74':'38'));
  path(a.outline,ink,on?3.2:1.6,a.type?[4,3]:[]);
  if(pt[2]<-1||pt[2]>1||pt[0]<-55||pt[0]>w+55||pt[1]<0||pt[1]>h)continue;
  rows.push({a,on,ink,x:pt[0],y:pt[1]})
 }
 const compact=w<650;
 for(let s of [-1,1]){
  const stack=rows.filter(q=>q.a.side===s).sort((a,b)=>a.y-b.y);
  let prior=19;
  for(let r of stack){r.ty=Math.max(prior,Math.min(h-53,r.y));prior=r.ty+30}
  prior=h-56;
  for(let r of stack.reverse()){
   const {a,ink,x,y,on}=r;
   const tx=Math.min(w-60,Math.max(60,x+s*(compact?72:118))),ty=Math.min(r.ty,prior);prior=ty-30;
   if(ty<14)continue;
   pen.beginPath();pen.moveTo(x,y);pen.lineTo(tx,ty-2);
   pen.lineWidth=3.5;pen.strokeStyle='#10242e';pen.stroke();pen.lineWidth=on?2:1;pen.strokeStyle=ink;pen.stroke();
   text(tx,ty,a.short,ink,on?14:12);
   c.recoveryHits.push([tx,ty,pen.measureText(a.short).width*.5+12,a.key],[x,y,14,a.key])
  }
 }
}
L.recovery={sites,draw,init}
})(SiteStudy);
