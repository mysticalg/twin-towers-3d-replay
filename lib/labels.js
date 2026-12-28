/* Observation controls live above the canvas. The dots keep their measured projections.
   Only the attached caption moves when two names collide. */
((U)=>{
'use strict';
const {mn,mx,abs,clamp,hm}=U;
const {$}=U.ui;
const hits=(a,b,p=0)=>a[0]<b[2]+p&&a[2]+p>b[0]&&a[1]<b[3]+p&&a[3]+p>b[1];
function labels(player){
 const root=document.createElement('div'),cache=new Map(),points=[];
 root.id='observationLabels';root.setAttribute('role','group');root.setAttribute('aria-label','Visible observations');
 $('marks').after(root);
 let hot=null,frozen=null,extra=[];
 function freeze(){
  if(!player.state.playing)return;
  let at=player.state.t;player.pause();player.jump(at)
 }
 function pick(key,keyboard=false){
  let hit=cache.get(key);if(!hit)return;
  freeze();
  let group=[...cache].filter(([id,q])=>id!==key&&q.live)
   .sort((a,b)=>Math.hypot(hit.x-a[1].x,hit.y-a[1].y)-Math.hypot(hit.x-b[1].x,hit.y-b[1].y))
   .map(p=>p[0]);
  group.push(...extra);
  player.workspace('evidence',{key,fromMark:true,group});
  if(keyboard)requestAnimationFrame(()=>$('goHere')?.focus({preventScroll:true}))
 }
 function highlight(key,on){
  if(on)hot=key;else if(hot===key)hot=null;
  for(let [id,c] of cache)c.pair.classList.toggle('hot',id===hot);
 }
 function nearest(c,e){
  const box=root.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
  let best=c,d=Infinity;
  for(let [,q] of cache)if(q.live){
   let r=Math.hypot(q.x-x,q.y-y);
   if(r<d){best=q;d=r}
  }
  return best
 }
 function create(e){
  let pair=document.createElement('div'),ring=document.createElement('button'),name=document.createElement('button');
  let c={pair,ring,name,id:e.key};
  pair.className='obsPair';ring.className='obsRing';name.className='obsName';
  ring.dataset.ring=e.key;name.dataset.observation=e.key;
  pair.append(ring,name);root.append(pair);
  let title=e.key+' · '+e.title+' · '+(e.at!=null?hm(e.at,true)+' EDT':e.basis);
  for(let b of [name,ring]){
   b.type='button';b.title=title;b.setAttribute('aria-label','Inspect '+title);b.setAttribute('aria-controls','page');
   b.onpointerenter=()=>highlight(e.key,true);
   b.onpointerleave=()=>highlight(e.key,false);
   b.onfocus=()=>{freeze();highlight(e.key,true)};
   b.onblur=()=>highlight(e.key,false);
   b.onpointerdown=ev=>{
    if(ev.button!==0)return;
    freeze();frozen={id:b===ring?nearest(c,ev).id:e.key,src:b};
    ev.stopPropagation();try{b.setPointerCapture(ev.pointerId)}catch(_){}
   };
   b.onpointercancel=()=>{frozen=null};
   b.onclick=ev=>{
    ev.stopPropagation();
    let id=frozen?.src===b&&ev.detail?frozen.id:e.key;frozen=null;
    pick(id,ev.detail===0)
   };
   b.addEventListener('wheel',ev=>{
    ev.preventDefault();$('space').dispatchEvent(new WheelEvent('wheel',{deltaY:ev.deltaY,deltaMode:ev.deltaMode,cancelable:true}))
   },{passive:false})
  }
  ring.tabIndex=-1;
  cache.set(e.key,c);return c
 }
 function put(e,x,y,r,color,tag,selected){
  points.push({e,x,y,r,color,tag,selected})
 }
 function obstacles(){
  let box=root.getBoundingClientRect(),out=[];
  for(let id of ['clockBlock','compass','viewers','walkToggle','viewBtns','brand3','imageMix','orbitHint','locationTag','spanTools']){
   let el=$(id);if(el?.hidden||!el)continue;
   let q=el.getBoundingClientRect();
   if(q.width&&q.height)out.push([q.left-box.left,q.top-box.top,q.right-box.left,q.bottom-box.top])
  }
  return out
 }
 function layout(g,w,h){
  for(let c of cache.values())c.live=false;
  extra=[];
  if(points.length&&w>0&&h>0){
   points.sort((a,b)=>Number(b.selected)-Number(a.selected)||Number(!!a.e.track)-Number(!!b.e.track)||(b.e.at??0)-(a.e.at??0)||a.e.key.localeCompare(b.e.key));
   let cap=points.some(p=>p.e.mark&&p.e.wallStudy)?10:w<350||h<255?5:w<545||h<360?7:10;
   if(points.length>cap)extra=points.splice(cap).map(v=>v.e.key);
   const walls=obstacles(),taken=[],dots=points.map(({x,y,r})=>[x-r-4,y-r-4,x+r+4,y+r+4]);
   g.save();g.font='600 12px "Segoe UI",sans-serif';
   let small=w<425||h<260;
   for(let {e,x,y,r,color,tag,selected} of points){
    let c=cache.get(e.key)||create(e);
    c.live=true;c.x=x;c.y=y;
    let {pair,name,ring}=c;
    let txt=e.wallStudy&&e.mark&&!selected?String(e.mark):small?e.key:tag;
    if(name.textContent!==txt)name.textContent=txt;
    if(pair.style.getPropertyValue('--ink')!==color)pair.style.setProperty('--ink',color);
    pair.classList.toggle('chosen',!!selected);
    let width=Math.ceil(g.measureText(txt).width)+18,height=small?23:25;
    let best=null,cost=Infinity;
    const tryAt=(l,t,preference)=>{
     l=clamp(Math.round(l),3,mx(3,w-width-3));t=clamp(Math.round(t),3,mx(3,h-height-3));
     let a=[l,t,l+width,t+height];
     let overlap=taken.some(z=>hits(a,z,4)),cover=walls.some(z=>hits(a,z,4));
     let d=Math.hypot(clamp(x,l,l+width)-x,clamp(y,t,t+height)-y);
     let score=d+preference+(overlap?3000:0)+(cover?2200:0)+(dots.some(z=>hits(a,z,1))?800:0);
     if(score<cost){cost=score;best=a}
    };
    for(let j=0;j<6;j++){
     let dy=j*(height+5),pad=r+10;
     for(let s of [1,-1]){
      let side=s===1?x+pad:x-pad-width;
      tryAt(side,y-height-4-dy,4+j+(s<0?3:0));
      tryAt(side,y+4+dy,6+j+(s<0?3:0));
      if(!j)tryAt(side+5*s,y-height*.5,5+(s<0?4:0));
     }
     tryAt(x-width*.5,y-pad-height-dy,11+j);tryAt(x-width*.5,y+pad+dy,12+j);
     if(cost<90)break
    }
    if(cost>=750){
     for(let yy=4;yy+height<h;yy+=height+4)for(let xx=5;xx+width<w;xx+=width+5)tryAt(xx,yy,16)
    }
    let [a,b,u,v]=best;taken.push(best);
    let px=clamp(x,a+3,u-3),py=clamp(y,b+3,v-3),dx=px-x,dy=py-y,dist=Math.hypot(dx,dy);
    if(dist>r+3){
     g.beginPath();g.moveTo(x+dx*r/dist,y+dy*r/dist);g.lineTo(px,py);
     g.lineWidth=3;g.strokeStyle='#122a36b8';g.stroke();g.lineWidth=1.25;g.strokeStyle=color;g.stroke()
    }
    name.style.transform='translate('+a+'px,'+b+'px)';
    name.style.width=width+'px';name.style.height=height+'px';
    ring.style.transform='translate('+(x-14).toFixed(2)+'px,'+(y-14).toFixed(2)+'px)';
    ring.style.setProperty('--diam',2*r+'px')
   }
   g.restore();
  }
  for(let [id,c] of cache){
   if(c.live)continue;
   c.pair.remove();cache.delete(id);if(hot===id)hot=null
  }
  points.length=0
 }
 return {put,layout,pick}
}
U.labels=labels
})(SiteStudy);
