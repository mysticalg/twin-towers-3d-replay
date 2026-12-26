/* One current pair per storey, shared by the chart, fire volume, room
   walls and the eye. Coordinates are in metres in each tower's local axes. */
((U)=>{
'use strict';
const {T,S,H,clock,clamp}=U,F=U.bending,n=F.n,N=n*n;
const half=T.DataUtils.toHalfFloat;
const pointScale=128/129;
function pair(c,f,t,interpolate){
 let min=(t-clock[F.tower(c)].at)/60;
 let a=F.stage(c,f,min,interpolate,true),b=F.stage(c,f+1,min,interpolate,true);
 return {a,b,min,any:!!(a.first||b.first)&&min>=0}
}
const stageKey=q=>q.first?[q.c,q.f,+!!(q.min>=0),q.a?.t,q.b?.t,q.k,q.delay].join('/'):'';
const gridXY=(v,j)=>[(j%n/(n-1)-.5)*v,(.5-Math.floor(j/n)/(n-1))*v];
function grid(width=2*H){
 let plane=new T.PlaneGeometry(width,width,n-1,n-1);
 plane.boundingSphere=new T.Sphere(new T.Vector3(),Math.SQRT2*width*.5+.2);
 plane.userData.all=plane.index;
 return plane
}
function updateIndex(g,show){
 let a=g.userData;
 let k=show||null;
 if(a.topology===k)return;
 a.topology=k;
 if(!show){g.setIndex(a.all);return}
 let test=F.data(show),base=a.all.array,active=a.live;
 if(!active){active=a.live=a.all.clone()}
 let num=0;
 for(let j=0;j<base.length;j+=3){
  let x=base[j],y=base[j+1],z=base[j+2];
  if(Number.isFinite(test[x])&&Number.isFinite(test[y])&&Number.isFinite(test[z])){
   active.array[num++]=x;active.array[num++]=y;active.array[num++]=z
  }
 }
 active.array.fill(0,num);
 active.needsUpdate=true;g.setIndex(active)
}
function displace(plane,q,key,width=2*H,current=null){
 let g=plane.geometry,pos=g.attributes.position;
 if(g.userData.stage===key)return;
 g.userData.stage=key;
 const unscaled=width===2*H;
 const first=q&&q.min>=0?q.first:null;
 updateIndex(g,first);
 if(current&&first){
  for(let i=0;i<N;i++)pos.array[i*3+2]=current[i]
 }else if(!first||!q.a&&!q.b){
  for(let i=0;i<N;i++)pos.array[i*3+2]=0
 }else if(unscaled){
  for(let i=0;i<N;i++)pos.array[i*3+2]=F.raw(q,i)||0
 }else{
  for(let i=0;i<N;i++)pos.array[i*3+2]=F.read(q,pos.array[i*3],pos.array[i*3+1],0)
 }
 pos.needsUpdate=true
}
const flat=new Uint16Array([0,0,half(1),half(1)]);
function makeGrid(data,m){
 let d=new T.DataTexture(data,m,m,T.RGBAFormat,T.HalfFloatType);
 d.minFilter=d.magFilter=T.LinearFilter;d.generateMipmaps=false;d.needsUpdate=true;return d
}
function roomFloors(ctx){
 let blank=makeGrid(flat,1),loaded=null;
 const store=new Map();
 ctx.shared.roomBend={value:blank};
 function get(i){
  let el=store.get(i);if(el)return el;
  const arr=new Uint16Array(N*4),tex=makeGrid(arr,n);
  el={arr,tex,tag:'',tag0:'',tag1:'',rendered:false};store.set(i,el);return el
 }
 function write(q,a,ch,current){
  let field=q.min>=0&&q.first?F.data(q.first):null,c=half(1);
  for(let j=0;j<N;j++){
   const good=!field||Number.isFinite(field[j]);
   a[j*4+ch]=half(good?(current?current[j]:F.raw(q,j)||0):0);a[j*4+ch+2]=good?c:0
  }
 }
 function start(){
  ctx.shared.roomBend.value=blank;
  if(loaded)loaded.hide()
 }
 function bend(i,q,t,o,reveal){
  let selected=o.floorDisplay,viewer=selected&&selected.fl===i.fl,mode=selected?.mode;
  let valid=(selected?selected.motion:o.deckMotion)&&t>=clock[i.w].at&&(!selected||t<clock[i.w].fail);
  let layers=valid?pair(q.c,i.fl,Math.min(t,clock[i.w].fail),selected?selected.blend:o.deckBlend):null;
  let enabled=layers?.any&&!!valid;
  let prev=store.get(i);
  i.warp=blank;i.swing=null;
  // The inspection cut uses one shared plate. Reset it even when this
  // storey has never drawn a bent surface of its own.
  if(!enabled&&viewer&&mode==='cut'&&selected.plane)displace(selected.plane,null,'off');
  if(!enabled&&!prev?.rendered)return;
  if(!enabled){
   if(i.deck.geometry.userData.all)displace(i.deck,null,'off');
   if(i.upper.geometry.userData.all)displace(i.upper,null,'off');
   prev.rendered=false;return
  }
  let e=get(i),{a,b}=layers,key0=stageKey(a),key1=stageKey(b);
  let floor,upper;
  if(!selected&&ctx.liveDecks){
   let lo=ctx.liveDecks[i.w].find(k=>k.f===i.fl),hi=ctx.liveDecks[i.w].find(k=>k.f===i.fl+1);
   if(lo){floor=lo.colliding?lo.sag:lo.values;key0=lo.press||lo.key}
   if(hi){upper=hi.under||(hi.colliding?hi.sag:hi.values);key1=hi.under?hi.underKey:hi.press||hi.key}
  }
  if(!e.rendered||key0!==e.tag0||key1!==e.tag1){
   if(!e.rendered||key0!==e.tag0)write(a,e.arr,0,floor);
   if(!e.rendered||key1!==e.tag1)write(b,e.arr,1,upper);
   e.tex.needsUpdate=true
  }
  if(!i.deck.geometry.userData.all)i.deck.geometry=grid();
  if(!i.upper.geometry.userData.all)i.upper.geometry=grid();
  displace(i.deck,a,key0,2*H,floor);displace(i.upper,b,key1,2*H,upper);
  e.tag0=key0;e.tag1=key1;e.rendered=true;
  i.warp=e.tex;i.swing=layers;
  if(viewer&&mode==='cut')displace(selected.plane,a,key0,61.95);
  if(viewer&&(mode==='inside'||mode==='cut')){
   ctx.shared.roomBend.value=e.tex;
   if(!loaded)loaded=U.makeFloorFailure(ctx.scene);
   loaded.room(ctx,q,t,layers,mode==='inside',selected)
  }
 }
 return {start,bend,blank}
}
U.roomFloors=roomFloors;
U.bending.pair=pair;U.bending.grid=grid;U.bending.displace=displace;U.bending.stageKey=stageKey;
})(SiteStudy);
