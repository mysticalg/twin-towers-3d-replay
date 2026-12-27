/* North face near the bottom of the aircraft opening.
   Only the broad outline is matched to the facade map. Short, folded
   strips and shadows approximate the forms seen in the close shots. */
((U)=>{
'use strict';
const {T,S,clock}=U;
const ledge=S.z[1][94],start=clock[1].at+227,stop=clock[1].fail;
const focus=[5.47,31.36,351.37,6,-8,5.73,15];
const target=[5.91,31.17,ledge+1.31];
function edge(mat){
 const a=new U.Batch(),rand=U.gen(107471);
 const mark=[20,0,1,94];
 const XYZ=([x,y,z])=>[x,y,ledge+z];
 function rod(x,y,w,d,c){a.rod(XYZ(x),XYZ(y),w,c,mark,d)}
 // Diagonal group immediately to the right of the lower notch as seen
 // from the north. Three bent returns, a deep shadow and torn outer skins.
 for(let i=0;i<3;i++){
  const x=4.45-.57*i,y=31.53-.27*i,z=.47+.14*i;
  const u=[x,y,z],v=[x-.53,y+.17,2.7-i*.19],w=[x-3.61-i*.38,y+.12,5.93-i*.21];
  rod(u,v,.43,.4,0x473b34);
  rod(v,w,.43,.39,0x433a37);
  for(let d of [-.191,.191]){
   const a=[v[0]+d,v[1]+.2,v[2]+d];
   const b=[w[0]+d,w[1]+.2,w[2]+d];
   rod(a,b,.03,.06,d<0?0x5a504a:0xa49987);
   rod([x+d,y+.23,z],a,.06,.04,0x887762)
  }
  rod([x-.51,y+.22,2.31],[x-.62,y+.26,2.92],.09,.19,0x292325)
 }
 rod([2.8,31.49,4.19],[.9,31.13,2.14],.25,.5,0x342826);
 rod([4.26,32,3.61],[2.65,31.57,2.45],.17,.11,0x5b534b);
 for(let i=0;i<18;i++){
  const x=9.144-1.016*i;
  const z=x>7.68?1.88:x>6.53?.59:x>4.37?.39:x>1.91?1.05:x> -1.72?3.27:x> -4.63?1.21:4.92;
  const y=31.74+.19*rand();
  const h=z-.18+.47*rand(),dx=.14*(rand()-.5);
  rod([x,y,z-.72],[x+dx,y-.18,h],.34,.29,0x37302e);
  const lip=rand()*.19;
  rod([x-.17,y+.15,z-.7],[x-.17+dx,y+.14,h+lip],.034,.047,0x938474);
  rod([x+.14,y+.15,z-.7],[x+.14+dx,y+.12,h],.025,.039,0x7a7165);
  for(let j=0;j<4;j++){
   const x1=x+dx+(rand()-.5)*.23;
   rod([x1,y,h-.25],[x1+.53*(rand()-.5),y+.41*rand(),h+.39*rand()],.035+.043*rand(),.035+.05*rand(),[0x625958,0x393031,0x534643,0x595251][j])
  }
 }
 // Short hanging lengths continue the existing torn edge. Keep the
 // return into the building shallow where depth is unknown.
 for(let [x,h]of [[3.99,5.18],[2.97,5.16],[1.95,5.14],[.93,5.22],[-.09,5.15],[-1.1,5.24]]){
  const y=31.61,v=x+(rand()-.5)*.48;
  rod([x,y,h+1.26],[v,y-.3*rand(),h-.81*rand()],.33,.32,0x423a37);
  rod([x+.167,y+.15,h+.83],[v+.127,y+.14,h-.44],.052,.037,0x807263)
 }
 for(let i=0;i<17;i++){
  let x=1.49+rand()*3.21,z=3.9+rand()*1.17;
  rod([x,31.44,z],[x+.52*(rand()-.5),31.16+rand()*.7,z-rand()*1.14],.032,.029,0x50453e)
 }
 const mesh=a.mesh(mat);mesh.name='WTC 1 · torn returns at the north opening · inferred';
 return mesh
}
function label(player){
 const {$,link,dialog}=U.ui,{app,view,state:s}=player;
 const button=document.createElement('button');button.id='signalLink';button.hidden=true;
 button.type='button';button.title='Waving figure near the north opening. View the observation and its limits.';
 $('world').append(button);
 button.onclick=()=>dialog('North Tower · impact opening',
   '<p class="signalKind">North face · near floor 94</p>'+
   '<p>A figure near the lower edge of the opening appears to raise and move an arm. The tilted metal helps locate the figure in different views.</p>'+
   '<p><strong>Identity unconfirmed.</strong> Edna Cintrón is one proposed name. The images cannot establish who this person was.</p>'+
   '<p>The figure here is anonymous. The approach, exact position, clothing, repeated gestures and time on screen are estimates. The model cannot tell us what happened to this person.</p>'+
   '<p>Compare '+link('https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101358#page=160','the photo and damaged columns')+' with '+link('docs/evacuation.html#opening','the reconstruction notes')+'.</p>'+
   '<div class="egActions"><button id="signalWatch">Watch gesture</button><button id="signalWide">See surrounding wall</button><button id="signalRoom">Floor 94 in Population</button></div>',()=>{
    $('signalWatch').onclick=()=>{$('modal').close();player.egress.atOpening();player.changeSpeed(1);player.play()};
    $('signalWide').onclick=()=>{$('modal').close();player.camera('custom',[1,31.42,355.04,8,-12,24.67,16]);player.request()};
    $('signalRoom').onclick=()=>{$('modal').close();player.egress.openingFloor()}
   });
 return function(t){
  let m=app.ctx.sills?.info.opening;
  const eye=app.camera.position;
  button.hidden=true;
  if(!m||s.mode!=='replay'||s.scene!=='replay'||player.egress?.enabled||player.compare?.current||player.walk?.active||
   s.camera!=='custom'||eye.y<32||t<start||t>=stop||Math.abs(eye.x-target[0])>1.22*(eye.y-target[1]))return;
  const [x,y,d]=view.project(m),[w,h]=view.dims;
  if(d< -1||d>1||y<h*.21||y>h*.86||x<w*.1||x>w*.86||view.view[5]>30)return;
  const narrow=w<670;
  const txt=narrow?'Signal · est. ›':'Waving figure · estimated ›';
  if(button.textContent!==txt)button.textContent=txt;
  const width=narrow?114:199;
  let left=x+Math.min(125,Math.max(18,1.19*h/view.view[5]));
  if(left+width>w-20)left=x-width-Math.min(130,Math.max(21,.71*h/view.view[5]));
  const over=left<12;
  if(over)left=Math.max(8,Math.min(w-width-8,x-width*.5));
  const top=over?Math.min(h-99,y+1.3*h/view.view[5]):Math.max(87,Math.min(h-65,y-18));
  button.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
  button.hidden=false
 }
}
U.openingStudy={focus,target,start,stop,edge,label}
})(SiteStudy);
