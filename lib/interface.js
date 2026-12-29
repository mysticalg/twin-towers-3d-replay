((U)=>{
'use strict';
const {A1,A2,C1,C2,E7,C7,START,END,mn,mx,abs,mix,clamp,smooth,hm,signed,rad,cos,sin,hermite}=U;
const shapes={
 star:'m12 2 3 6.5 7 .9-5.1 5.1L18 22l-6-3.6L6 22l1.1-7.5L2 9.4l7-.9Z',
 crowd:'M10.4 7.4a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0ZM1.5 20v-1.7A4.3 4.3 0 0 1 5.8 14h2.4a4.3 4.3 0 0 1 4.3 4.3V20M20.4 7.4a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0ZM15 14h3.2a4.3 4.3 0 0 1 4.3 4.3V20',
 truss:'m4 22 5-20h6l5 20-14-8 10-5-7-6m9 11L4 22',
 fracture:'M3 3h18v18H3zM13 3l-3 5 3.4 4-3 4.1L13 21',
 shards:'m4 5 3 2-2 3-3-2Zm10-3 6 2-4 5-4-3Zm-8 12 3 4-3 3-4-4Zm7-1 4-1 5 4-3 5-6-2Z',
 atlas:'m2 5 6.5-3 7 3 6.5-3v17l-6.5 3-7-3L2 22ZM8.5 2v17m7-14v17',
 tune:'M2 5h5m4 0h11M2 12h12m4 0h4M2 19h3m4 0h13M11 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm7 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM9 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 search:'M16.5 9.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 undo:'M3 4v5h5M3 9a9 9 0 1 1 .7 7',
 wind:'M2 8h10a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M4 16h9a3 3 0 1 1-3 3',
 cube:'m12 2 9 5v10l-9 5-9-5V7Zm0 20V12l9-5m-9 5L3 7',
 sim:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM15.3 9a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0ZM6 19.5a6 5.3 0 0 1 12 0',
 stairs:'M2 21h5v-6h5V9h5V3h5',
 path:'M8 17.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 6.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM7.4 15.6l9.2-7.2',
 towers:'M3 21V9h8v12m-2-12V3h12v18H3m4-8h.2M7 17h.2M14 7h.2m3.6 0h.2m-3.8 4h.2m3.6 0h.2m-3.8 4h.2m3.6 0h.2',
 focusBox:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 stopFollow:'M5 5h14v14H5z',
 flame:'M12 22a8 8 0 0 1-7-12c1 2 2 3 3 3 0-4 4-6 3-11 5 2 6 6 6 9l2-2c5 7 0 13-7 13Zm0 0c-3-1-3-4 .5-8 1.5 3 4 5-.5 8Z',
 film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4',
 scan:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M8 12h8M12 8v8',
 frame:'M3 21V7h8v14M13 21V4h8v17M1 21h22M6 10h2M6 13h2M6 16h2M16 7h2M16 10h2M16 13h2M16 16h2',
 pin:'M12 22s7.5-8.2 7.5-13a7.5 7.5 0 0 0-15 0c0 4.8 7.5 13 7.5 13z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0z',
 book:'M12 6c-3-2-6-2.7-10-1.5v14C6 17.4 9 18 12 20c3-2 6-2.6 10-1.5v-14C18 3.3 15 4 12 6v14',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0z M9 9a3 3 0 1 1 4.6 2.6c-1.2.7-1.6 1.2-1.6 2.3M12 17h.01',
 expand:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',
 edit:'m4 16 11-11 4 4-11 11-5 1zM15 5l2-2q1-1 2 0l2 2q1 1 0 2l-2 2',
 camera:'M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0z',
 down:'M5.5 9l6.5 6.5L18.5 9',
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 split:'M3 4h18v16H3zM12 4v16M6 11v2M18 11v2',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0zM12 2v5M12 17v5M2 12h5m10 0h5M12 12h.01',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',x:'M6 6l12 12M18 6 6 18',
 back:'M5 5v14M19 5v14L8 12z',fwd:'M19 5v14M5 5v14l11-7z',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0z M12 16v-5h-1M12 7h.01M10 17h4',
 restart:'M5 5v14M20 5 8 12l12 7z',play:'M6.6 3.6v16.8L20 12z',pause:'M6 4h4v16H6zM14 4h4v16H14z',
 reverse:'M11 6v12L2 12zM22 6v12l-9-6z',
 repeat:'M3 11V9a3 3 0 0 1 3-3h14m-4-4 4 4-4 4M21 13v2a3 3 0 0 1-3 3H4m4 4-4-4 4-4',
 magnify:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6M7 10h6M10 7v6',
 link:'M10 7l2-2a5.25 5.25 0 0 1 7.4 7.4l-3 3a5 5 0 0 1-7.3 0m5.8-6.8a5 5 0 0 0-7.3 0l-3 3A5.25 5.25 0 0 0 12 19l2-2',
 next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',external:'M14 4h6v6M20 4 10 14M9 5H4v15h15v-5',
 check:'M4 12l5 5L20 6',dot:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0z',
 timer:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0zM9 2h6M12 9v4l2 2M17.5 7.5l2-2',
 end:'M5 5h14v14H5z',up:'M5 15l7-7 7 7',folder:'M3 5h6l2 3h10v12H3z'
};
const $=id=>document.getElementById(id),all=(q,parent=document)=>[...parent.querySelectorAll(q)];
const esc=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
function icon(k){
 let filled=['play','pause','end'].includes(k);
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(filled?'1.25':'1.72')+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+(shapes[k]||shapes.dot)+'"/></svg>'
}
const ico=k=>'<i>'+icon(k)+'</i>';
const link=(href,name,cls='')=>'<a class="'+cls+'" target="_blank" rel="noopener noreferrer" href="'+esc(href)+'">'+esc(name)+' ↗</a>';
const option=(k,v,sel)=>'<option value="'+esc(k)+'"'+(sel?' selected':'')+'>'+esc(v)+'</option>';
const button=(id,s,title='',cls='')=>'<button id="'+esc(id)+'" class="'+esc(cls)+'" title="'+esc(title)+'">'+s+'</button>';
const named=(s,f='')=>s?esc(s):f;
for(let el of all('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
let timeout=0;
function toast(s,msec=2600){clearTimeout(timeout);let e=$('toast');e.textContent=s;e.hidden=false;timeout=setTimeout(()=>e.hidden=true,msec)}
let popupOwner=null;
function popupClose(){
 $('pop').hidden=true;
 if(popupOwner)popupOwner.setAttribute('aria-expanded','false');
 popupOwner=null;
}
function popup(button,html,after,size=286){
 let b=typeof button==='string'?$(button):button;
 if(popupOwner===b){popupClose();return}
 popupClose();
 popupOwner=b;
 b.setAttribute('aria-expanded','true');
 let el=$('pop');el.style.width=size+'px';el.innerHTML=html;el.hidden=false;
 let a=b.getBoundingClientRect(),c=$('field').getBoundingClientRect();
 let high=a.bottom<c.top+110;
 el.style.top=high?(a.bottom-c.top+6)+'px':'auto';el.style.bottom=high?'auto':'8px';
 el.style.maxHeight=mx(55,c.height-(high?a.bottom-c.top+14:16))+'px';
 let x=b.closest('#viewers')?a.right-c.left-el.offsetWidth:a.left-c.left+(a.width-el.offsetWidth)/2;
 el.style.left=clamp(x,7,mx(7,c.width-el.offsetWidth-7))+'px';
 if(after)after(el)
}
function dialog(title,html,after){
 popupClose();if(U.player)U.player.pause();
 let d=$('modal');$('modalTitle').textContent=title;let body=$('modalBody');body.innerHTML=html;
 if(!d.open)d.showModal();body.scrollTop=0;if(after)after(body)
}
$('closeModal').onclick=()=>$('modal').close();
$('modal').addEventListener('click',e=>{if(e.target!==$('modal'))return;let a=$('modal').getBoundingClientRect();if(e.clientX<a.x||e.clientY<a.y||e.clientX>a.right||e.clientY>a.bottom)$('modal').close()});
document.addEventListener('pointerdown',e=>{if(popupOwner&&!e.target.closest('#pop')&&!popupOwner.contains(e.target))popupClose()},true);
const presets=[
 ['Guided',[['director','Follow event'],['plane','Follow aircraft']]],
 ['South collapse · short loops',U.southStudy.shots.map(([id,label])=>[id,label])],
 ['Both towers',[['skyline','Northeast'],['elevation','North'],['east','East'],['south','South'],['skylineWest','West'],['river','Across the river'],['aerial','Aerial'],['street','From street level'],['plume','Downwind plume'],['roof','Rooftops']]],
 ['Smoke and soot',[['nDust','Smoke and rising dust'],['nSmoke','North · smoke'],['nScars','North · soot'],['sSmoke','South · smoke'],['sScars','South · soot']]],
 ['South Tower',[['sHit','Impact wall'],['sEast','East profile'],['mouth','North windows'],['band','Northeast corner'],['sFall','Upper section'],['trail','Falling debris']]],
 ['North Tower',[['nHit','Impact wall'],['nFall','Upper section'],['nFork','Descending fork'],['spire','Exposed core']]],
 ['Infraspection',[['irLow','WTC 1 · Lower patch'],['irNorth','WTC 1 · East wall'],['irBand','WTC 1 · Faint line'],['irVent','WTC 2 · Ventilation louvers'],['irSouth','WTC 2 · Upper floors'],['irAngle','IR · Street angle'],['irContext','IR · Both towers'],['irRay','Test reflection path'],['irEnd','Test path · North wall']]],
 ['Inside the towers',[['nOpening','North opening'],['sOpening','South opening'],['nInterior','North interior'],['sInterior','South interior'],['nSection','North section'],['sSection','South section']]],
 ['WTC 7 and the site',[['seven','WTC 7 · North'],['sevenRoof','East penthouse'],['sevenFront','North windows'],['sevenEast','East windows'],['sevenWest','West windows'],['sevenHigh','West upper floors'],['sevenSW','Southwest damage'],['sevenStreet','West Street'],['dayPlume','Site smoke'],['lateSky','Skyline after 10:28']]],
 ['Survey',[['plan','Overhead'],['floor','South floor 75']]]
];
const camLabels=Object.fromEntries(presets.flatMap(x=>x[1]));
const chapters=[
 [START,'Midnight','Overnight shift',0,'restart'],
 [A1,'North impact','AA 11 · North Tower',5.5],
 [A2,'South impact','UA 175 · South Tower',5.5],
 [C2,'South collapse','South Tower collapse',7],
 [C1,'North collapse','North Tower collapse',7],
 [51000,'Afternoon','Site smoke and WTC 7 fires',0],
 [C7,'WTC 7 collapse','WTC 7 · Exterior descent',14],
 [END,'End','6 p.m. · End of replay',0,'end']
];
const rates=[.01,.025,.05,.1,.125,.25,.5,.75,1,1.5,2,3,5,10,20,30,60,120,300,600,1200];
function duration(t){let s=Math.floor(abs(t)+1e-5);return (s>=3600?Math.floor(s/3600)+' h ':'')+(s>=60?Math.floor(s/60)%60+' min ':'')+(s%60)+' s'}
function anchor(t){return t>=E7-600?C7:t>=C1-310?C1:t>=C2-543?C2:t>=A2-90?A2:A1}
function segment(t){
 let k=t<A1?0:t<A2?1:t<C2?2:t<C1?3:t<51000?4:t<E7?5:t<END?6:7;
 let phase=['Before the first impact','North Tower · AA 11','Both towers burning','North Tower standing','Dust and smoke across the site','Site smoke · WTC 7','After WTC 7','End of replay'][k];
 let p=chapters[mn(k+1,7)],to=p[0]-t,delta=k===7?'18 hours elapsed':duration(to)+' to '+p[1].toLowerCase();
 if(k===0)phase=t<18000?'Overnight shift':t<21900?'Early arrivals':t<23630?'Daybreak':t<27000?'Morning arrivals':t<31290?'Morning commute':'Before the first impact';
 if(k===4||k===5)delta=duration(C7-t)+' to WTC 7 collapse';
 if(t>=E7-60&&t<E7){phase='WTC 7 · Lead-up';delta=duration(E7-t)+' to east penthouse'}
 if(t>=E7&&t<E7+6.9){phase='WTC 7 · East penthouse';delta=signed(t-E7)+' from first motion'}
 if(t>=E7+6.9&&t<E7+65){phase='WTC 7 · Exterior descent';delta=signed(t-E7-6.9)+' from roofline motion'}
 for(let j=1;j<=4;j++){
  let [at,,name]=chapters[j],dt=t-at;
  if(dt>=-9&&dt<=(j<=2?24:j===3?60:47)){
   phase=name;delta=signed(dt)+(j<=2?' from impact':' from onset');break
  }
 }
 return [phase,delta,k]
}
function cameraKeys(){
 let q=U.choices;
 let arr=[
 [START,...q.skyline],[A1-72,36,-50,245,32,2.5,612,20],
 [A1-24,29,-21,288,8,1.6,565,20],
 [A1-9,0,54,350,-42,1.3,393,19],
 [A1-4,0,89,357,-57,1.1,328,19],
 [A1-2.6,0,92,357,-53,.3,321,19],
 [A1-.2,0,19,355,-42,-2,227,20],
 [A1+1.9,0,3,357,-38,-2.6,217,20],
 [A1+5,0,-6,368,-32,-2.9,247,21],
 [A1+22,10,-47,372,-111,4.5,405,23],
 [A1+58,25,-50,270,-105,2.6,576,24],
 [A1+200,33,-41,261,-69,5,614,20],
 [A1+379,8,10,353,-35,-5,270,20],
 [A1+621,17,-26,333,22,-2,389,19],
 [A2-128,29,-42,250,43,.8,634,22],
 [A2-26,36,-70,244,67,.3,624,21],
 [A2-9,52,-191,305,99,1.3,416,19],
 [A2-3,52,-220,301,108,1.3,352,19],
 [A2-.3,60,-135,302,110,-2,238,19],
 [A2+1.2,67,-107,303,101,-2,227,19],
 [A2+4,76,-90,312,82,-1,288,19],
 [A2+13,75,-96,341,65,1.8,395,19],
 [A2+40,45,-66,289,49,4,616,21],
 [A2+207,66,-78,316,29,-5,393,20],
 [A2+439,58,-71,303,96,-4,445,18],
 [A2+681,37,-64,250,156,-4,594,20],
 [A2+920,70,-100,297,167,-7,271,21],
 [A2+1182,43,-103,341,202,-5,433,16],
 [A2+1494,30,-49,270,258,2,632,20],
 [A2+1706,23,-16,365,297,-1,315,19],
 [A2+1983,37,-62,224,386,7,661,18],
 [A2+2040,67,-102,294,437,-6,249,20],
 [A2+2054,82,-98,287,449,-6,187,19],
 [A2+2101,66,-97,307,433,-4,258,21],
 [A2+2340,45,-56,237,417,1,635,21],
 [A2+2454,28,-62,290,362,6,515,18],
 [A2+2741,57,-87,311,365,-5,311,19],
 [C2-525,65,-96,302,391,-5,208,19],
 [C2-440,70,-74,292,382,-6,133,17],
 [C2-397,72,-76,285,380,-6,145,17],
 [C2-249,41,-55,270,400,1,593,21],
 [C2-121,54,-84,323,406,-1,332,21],
 [C2-99,77,-86,278,393,-5,183,18],
 [C2-75,86,-82,262,391,-4,163,17],
 [C2-24,87,-78,250,394,-4,194,18],
 [C2-6,67,-101,314,398,-4,257,17],
 [C2+2.8,67,-101,314,398,-4,257,17],
 [C2+5.4,76,-100,295,398,-4,286,17],
 [C2+9.8,67,-91,244,393,-3.3,441,19],
 [C2+16.6,48,-73,218,395,2.4,586,21],
 [C2+39,43,-68,225,401,9.4,674,20],
 [C2+96,25,-103,196,430,15,805,22],
 [C2+250,-1,-16,279,471,5,556,18],
 [C2+509,-1,-14,350,543,-5,315,21],
 [C2+847,-12,-8,351,520,-6,262,19],
 [C2+1054,-15,-15,249,618,3,655,20],
 [C2+1211,0,0,357,556,-2,207,19],
 [C1-327,-25,0,236,665,0,639,19],
 [C1-201,-3,10,343,721,-6,274,16],
 [C1-137,0,6,348,736,-7,222,18],
 [C1-91,8,19,345,706,-4,221,18],
 [C1-55,0,0,375,675,-6,372,19],
 [C1-24,0,0,353,704,-4,351,19],
 [C1-7,0,0,364,703,-4,324,19],
 [C1+2.7,0,0,364,703,-4,324,19],
 [C1+6,0,18,319,701,-4,378,19],
 [C1+11,0,42,220,703,-3,470,18],
 [C1+17,0,49,215,705,-.7,511,18],
 [C1+24,-8,16,207,707,-5,349,17],
 [C1+30,-12,10,193,707,-5.5,333,17],
 [C1+39,0,0,134,704,-3,384,17],
 [C1+56,6,1,138,700,4,561,18],
 [C1+83,13,-73,136,728,13.2,721,21],
 [C1+120,37,-86,151,755,17.2,894,24],
 [C1+244,161,-97,167,760,30,950,26],
 [C1+680,269,-196,241,741,24,1108,30],
 [39600,291,-220,192,725,16,1108,32],
 [41100,166,-111,171,710,17,894,28],
 [43200,63,42,153,692,21,611,24],
 [44490,27,162,105,647,28,254,44],
 [44850,20,161,104,652,26,204,52],
 [45600,35,86,152,678,30,495,25],
 [47400,193,-120,185,736,31,1012,29],
 [49100,155,-80,171,756,34,840,27],
 [50520,109,48,150,774,34,474,27],
 [51000,75,165,46,823,0,38,110],
 [52200,75,165,46,823,0,38,110],
 [52860,130,13,182,761,31,720,25],
 [53820,27,186,71,732,12,149,60],
 [54780,28,187,55,723,7,97,60],
 [55400,45,147,116,729,30,365,33],
 [56280,31,185,52,722,5,91,56],
 [57120,29,186,52,718,4,100,60],
 [58200,25,180,79,712,14,159,64],
 [59000,179,-101,170,704,30,886,25],
 [59891,32,187,48,717,3,92,64],
 [60550,29,182,71,727,12,146,64],
 [61289,67,76,126,738,27,548,21],
 [61800,226,-172,184,728,16,977,24],
 [E7-160,80,64,144,699,12,480,20],
 [E7-53,29,161,108,696,4,257,19],
 [E7-17,32,171,127,694,4,204,18],
 [E7-7,33,177,156,697,7,128,17],
 [E7-2.5,35,179,161,698,9,105,16],
 [E7+3,35,179,161,698,9,105,16],
 [E7+6.75,31,175,145,698,9,149,20],
 [E7+8.75,31,174,136,698,11,169,22],
 [E7+10.6,32,171,112,698,16,186,24],
 [E7+12.28,35,161,94,698,21,201,26],
 [E7+15,35,148,81,698,25,236,28],
 [E7+23,25,157,91,700,27,369,27],
 [E7+45,37,98,111,713,27,522,27],
 [E7+195,86,33,151,742,27,737,25],
 [63600,230,-156,211,759,33,1120,31],
 [END,274,-136,197,743,18,1058,33]
 ];
 return arr
}
const director=cameraKeys();
function directed(t,mode){
 let view=U.curve(t,director),j=0;
 while(j<director.length-2&&director[j+1][0]<t)j++;
 let a=director[j],b=director[j+1],e=smooth(a[0],b[0],t),f=.15*clamp((t-a[0])/(b[0]-a[0]))+.85*e;
 view=a.slice(1).map((v,k)=>mix(v,b[k+1],f));
 if(mode==='plane'){
  let w=t<A2-90?1:2,u=t-(w===1?A1:A2);
  if(u< -5.5||u>1.65)return view;
  let plane=U.approach(w,mn(-.04,u)),p=plane.nose.addScaledVector(plane.front,-20);
  let cam=[p.x,p.y,p.z,w===1?-58:103,6.8,93,23];
  let h=smooth(-5.5,-5.22,u)*(1-smooth(-.43,1.58,u));view[3]=cam[3]+U.mod(view[3]-cam[3]+180,360)-180;
  view=cam.map((v,k)=>mix(view[k],v,h))
 }
 return view
}
Object.assign(U,{ui:{$,all,esc,option,button,icon,ico,link,toast,popupClose,popup,dialog,named,presets,camLabels,chapters,rates,duration,anchor,segment,directed}})
})(SiteStudy);
