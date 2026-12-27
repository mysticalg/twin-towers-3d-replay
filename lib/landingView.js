/* Screen-size symbols in the live camera. Points and lines use the same
   tower coordinates, clock and perspective as the full replay. */
((U)=>{
'use strict';
const {min,max,abs,hypot,PI}=Math;
const ink='#10272e',light='#f9f6e7',mint='#89efda',gold='#ffcb7b',blue='#afd8ff';
const dot=(g,x,y,r)=>{g.moveTo(x+r,y);g.arc(x,y,r,0,PI*2)};
function layer(player,canvas){
 const view=player.view,cam=player.app.camera||player.app.ctx.camera,pen=canvas.getContext('2d');
 const M=new U.T.Matrix4(),proj=new U.V();
 const visible=[],markers=[[],[],[]];
 let w=0,h=0,scale=1;
 function project(p){
  proj.set(...p).applyMatrix4(M);
  return [(1+proj.x)*w*.5,(1-proj.y)*h*.5,proj.z]
 }
 function path(pts,color,lw=1.6,dash=[],fill=''){
  pen.beginPath();let started=false;
  for(let p of pts){
   const [x,y,z]=project(p);
   if(z< -1||z>1){started=false;continue}
   if(started)pen.lineTo(x,y);else pen.moveTo(x,y);
   started=true
  }
  if(fill){pen.closePath();pen.fillStyle=fill;pen.fill()}
  pen.setLineDash(dash);pen.lineWidth=lw;pen.strokeStyle=color;pen.stroke();pen.setLineDash([])
 }
 function ring(q,r=9,col=gold){
  const [x,y,z]=project(q);
  if(z< -1||z>1)return;
  pen.beginPath();dot(pen,x,y,r);pen.lineWidth=5;pen.strokeStyle=ink;pen.stroke();
  pen.lineWidth=2;pen.strokeStyle=col;pen.stroke()
 }
 function text(x,y,label,color=light,size=12){
  pen.font='600 '+size+'px "Segoe UI",sans-serif';pen.textAlign='center';
  let wide=pen.measureText(label).width+16;
  x=max(wide*.5+4,min(x,w-wide*.5-4));
  y=max(20,min(y,h-14));pen.fillStyle='rgba(9,31,39,.94)';
  pen.beginPath();pen.roundRect(x-wide*.5,y-14,wide,23,6);pen.fill();
  pen.fillStyle=color;pen.fillText(label,x,y+2)
 }
 function clear(){visible.length=0;canvas.width=canvas.height=1}
 function draw(c,t){
  [w,h]=view.dims;
  if(!w||!h)return;
  scale=min(1.75,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  }
  M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  pen.setTransform(scale,0,0,scale,0,0);pen.clearRect(0,0,w,h);
  visible.length=0;for(let a of markers)a.length=0;
  if(c.siteView){U.groundStudy.draw(c,{project,path,text,pen,w,h});return}
  if(c.recover){U.landingStudy.recovery.draw(c,{project,path,text,pen,w,h});return}
  c.hit=[];c.details=[];
  let selected=c.active,n=0,settled=0;
  const close=view.view[5]<53,full=close&&player.opt.fallFigures;
  const rad=c.mode==='falls'?close?6:4:close?4:!c.w&&!c.floor?1.9:2.8;
  if(!close){
   path(U.landingStudy.site,'#0b272eac',3.65);
   path(U.landingStudy.site,'#ffda98',1.7,[8,5])
  }
  for(const k of [1,2]){
   if(full||c.w&&k!==c.w)continue;
   const [a,b]=U.S.centre[k],d=U.H;
   const footprint=[[a-d,b-d,.08],[a+d,b-d,.08],[a+d,b+d,.08],[a-d,b+d,.08],[a-d,b-d,.08]];
   path(footprint,'#0b272eb0',3.4,[],'#112f3747');path(footprint,'#d2f6f0bc',1.15,[6,5]);
   const label=project([a,b+d+4,.15]);
   if(!close&&label[0]>0&&label[0]<w&&label[1]>25&&label[1]<h-12&&abs(label[2])<1)text(label[0],label[1],k===1?'WTC 1':'WTC 2',mint,11)
  }
  for(let r of c.rows){
   if(!r.fit||t<r.begin)continue;
   n++;const atRest=t>=r.end;
   settled+=Number(atRest);
   if(c.alone&&r!==selected)continue;
   let p=U.landingStudy.at(r,t),[x,y,z]=project(p);
   const C=U.landingStudy.coverage;
   if(full&&r!==selected&&C.on(r,c)&&t>=r.fit.release&&
    hypot(cam.position.x-p[0],cam.position.y-p[1],cam.position.z-p[2])<=view.view[5]*3+70){
    const d=C.plan(r,c.draw);
    if(t>=d.start)for(let g of d.groups){
     if(c.represented&&g.total===0&&t>=d.last)continue;
     const [a,b,q]=g.base?[x,y,z]:project(C.here(g,t));
     if(a>=0&&b>=0&&a<=w&&b<=h&&abs(q)<=1)c.details.push({a,b,r,k:g.k})
    }
   }
   if(x< -7||y< -7||x>w+7||y>h+7||z< -1||z>1)continue;
   const rec={x,y,z,r};visible.push(rec);
   if(r===selected||full)continue;
   markers[atRest?r.w===1?0:1:2].push(rec)
  }
  for(let i=0;i<3;i++){
   if(!markers[i].length)continue;
   pen.beginPath();
   for(let e of markers[i])dot(pen,e.x,e.y,rad+(i===2?.83:0));
   pen.strokeStyle='#091d24d9';pen.lineWidth=rad<3?1.9:2.5;pen.stroke();
   pen.fillStyle=[mint,blue,light][i];pen.fill()
  }
  const r=selected;
  if(r&&!r.fit&&t>=r.begin)path(U.peopleStudy.zone(r.row),gold,2,[4,3],'#ffcc7530');
  if(U.landingStudy.coverage.markers(c,r,t,{project,ring,text,pen,path,w,h}))return {n,settled,visible:visible.length};
  if(r?.fit&&(t>=r.begin||r.agent&&full&&t>=r.begin-3)){
   const p=U.landingStudy.at(r,t),[x,y,z]=project(p);
   if(c.lines&&t>=r.begin){
    const span=r.end-r.begin;
    const seg=(f,end,s)=>Array.from({length:s+1},(_,j)=>f.location(r.begin+(end-r.begin)*j/s));
    let pts=seg(r.fit,min(r.begin+span,t),118);
    path(pts,ink,4);path(pts,gold,2.15,[6,3]);
    if(t>=r.end)ring(r.fit.location(r.begin),5,light);
    if(c.variants){
     for(let alt of U.landingStudy.paths(r).slice(1)){
      let trail=seg(alt,min(alt.finish,t),75);
      path(trail,'#112930cc',3.25);path(trail,'#f7ede3ef',1.6,[3,4]);
      if(t>=alt.finish)ring(alt.location(t),5.5,light)
     }
    }
   }
   if(z>=-1&&z<=1&&x>0&&x<w&&y>0&&y<h){
    if(full){
     const gap=min(113,1.23*h/Math.max(4,view.view[5]));
     text(x,y<gap+26?y+gap:y-gap,r.id,gold,12)
    }else{
    ring(p,11);pen.beginPath();dot(pen,x,y,5.1);
    pen.fillStyle=gold;pen.strokeStyle=ink;pen.lineWidth=1.75;pen.fill();pen.stroke();
    text(x,y<55?y+34:y-27,r.id,gold,13)
    }
   }
  }
  return {n,settled,visible:visible.length}
 }
 function hits(x,y,radius){
  return visible.filter(q=>hypot(x-q.x,y-q.y)<radius)
   .sort((a,b)=>hypot(x-a.x,y-a.y)-hypot(x-b.x,y-b.y)||a.r.id.localeCompare(b.r.id)).map(q=>q.r)
 }
 return {draw,clear,hits,visible}
}
U.landingStudy.layer=layer
})(SiteStudy);
