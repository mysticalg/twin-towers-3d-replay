/* Contextual plan in the same rotated axes as the 3D scene. Map positions
   are ground references. A find spot may have moved since impact. */
((U)=>{
'use strict';
const {S,H,rad,mn,mx,clamp}=U;
const complex=S.low;
const streets=['WEST ST','MURRAY ST','CHURCH ST','RECTOR ST','CEDAR ST','LIBERTY ST','VESEY ST','BROADWAY','BARCLAY ST','W  BROADWAY','PARK PL','ALBANY ST','WASHINGTON ST','PARK ROW','FULTON ST','GREENWICH ST','THAMES ST','TRINITY PL','WALL ST','PEARL ST','NASSAU ST','BROAD ST','WATER ST','VESTRY ST','READER ST','DUANE ST','CHAMBERS ST','BATTERY PL','STATE ST','HUDSON ST','WORTH ST','LISPENARD ST'];
const names={'W  BROADWAY':'West Broadway','TRINITY PL':'Trinity Pl'};
function mapBackdrop(g,player){
 let {view,opt:o}=player,w=view.dims[0],h=view.dims[1],base=view.project([0,0,0]),xx=view.project([1,0,0]),yy=view.project([0,1,0]);
 let x0=base[0],y0=base[1],a=xx[0]-x0,b=xx[1]-y0,c=yy[0]-x0,d=yy[1]-y0,k=Math.hypot(a,b);
 const screen=(x,y)=>[x0+x*a+y*c,y0+x*b+y*d];
 function poly(r,fill,stroke,lineWidth=0){
  if(r.length<6)return;
  g.beginPath();g.moveTo(r[0],r[1]);
  for(let j=2;j<r.length;j+=2)g.lineTo(r[j],r[j+1]);
  g.closePath();g.fillStyle=fill;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=lineWidth/k;g.stroke()}
 }
 function drawLine(v,col,lineWidth){
  g.beginPath();g.moveTo(v[0],v[1]);
  for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);
  g.lineWidth=lineWidth;g.strokeStyle=col;g.stroke()
 }
 g.save();g.fillStyle='#c1dce1';g.fillRect(0,0,w,h);
 g.transform(a,b,c,d,x0,y0);
 for(let r of DISTRICT.shore)poly(r,'#f4f3ec','#95b2b5',1.1);
 g.lineCap='round';g.lineJoin='round';
 for(let [n,width,v] of S.roads)drawLine(v,'#d7dcd6',width+3.2);
 for(let [n,width,v] of S.roads)drawLine(v,'#ffffff',width+1.65);
 if(o.city){
  for(let [q,r] of MAPPLAN){
   let [x,y]=screen(r[0],r[1]);if(x< -220*k||x>w+220*k||y< -220*k||y>h+220*k)continue;
   poly(r,q>140?'#c6cecb':q>71?'#d2d9d6':'#e0e3dc','#bac5c0',.58)
  }
 }
 if(o.city&&U.winterGarden){
  poly(U.winterGarden.tower,'#b3c1b9','#768e82',.94);
  poly(U.winterGarden.footprint,'#9ebfba','#577f79',1.05);
  for(const [a,b,r]of U.winterGarden.ribs){
   const y=U.winterGarden.cy;
   poly([a,y-r,b,y-r,b,y+r,a,y+r],'#bbd6cf','#71a09a',.84)
  }
 }
 poly([-61,110,205,110,205,-155,-13,-155,-65,41],'#d8e7df','#809d95',1.1);
 for(let [id,height,rings] of complex)for(let r of rings)poly(r,id===130?'#b2bfbd':'#adbfba','#798e8b',.95);
 let seven=S.roofs.find(r=>r[0]===-7);
 if(seven){
  let p=seven[1],u=[],v=[];
  for(let j=0;j<p.length;j+=3){u.push(p[j]/10);v.push(p[j+1]/10)}
  poly([mn(...u),mn(...v),mx(...u),mn(...v),mx(...u),mx(...v),mn(...u),mx(...v)],'#b1c1bd','#6e8785',.75)
 }
 for(let [x,y] of S.centre.slice(1)){
  poly([x-H,y-H+1,x-H+1,y-H,x+H-1,y-H,x+H,y-H+1,x+H,y+H-1,x+H-1,y+H,x-H+1,y+H,x-H,y+H-1],'#5b807b','#2d5150',1.35)
 }
 g.restore();g.save();
 let seen=[];
 for(let r of RECOVERED.sites)if(r.east_m!=null){let [x,y]=screen(r.east_m,r.north_m);seen.push([x,y,26,17])}
 let labels=[['WTC 3',-3,-71],['WTC 4',153,-76],['WTC 5',134,84],['WTC 6',-37,74],['WTC 7',18,162],['130 Liberty',102,-219],['3 WFC',-205,79],['Winter Garden',-212,-26],['90 West',28,-246]];
 g.textAlign='center';g.textBaseline='middle';
 for(let [name,u,v] of labels){
  let [x,y]=screen(u,v);
  if(k<.71||seen.some(([x1,y1,r,h])=>Math.abs(x1-x)<r+14&&Math.abs(y1-y)<h+4))continue;
  g.font='630 10.5px "Segoe UI",sans-serif';g.fillStyle='#274947';g.fillText(name,x,y);seen.push([x,y,21,8])
 }
 for(let n of streets){
  let label=names[n]||n.toLowerCase().replace(/\b\w/g,s=>s.toUpperCase());
  g.font='580 '+(k>1.31?'12.5':'11.5')+'px "Segoe UI",sans-serif';
  let size=g.measureText(label).width;
  let eligible=[];
  for(let [name,width,r] of S.roads){
   if(name!==n)continue;
   let [lx,ly]=screen(r[0],r[1]),[hx,hy]=screen(r.at(-2),r.at(-1));
   let len=Math.hypot(lx-hx,ly-hy);
   let ang=Math.atan2(hy-ly,hx-lx);if(ang>Math.PI/2)ang-=Math.PI;if(ang< -Math.PI/2)ang+=Math.PI;
   if(len<size*.53)continue;
   let bw=Math.abs(Math.cos(ang))*size/2+9,bh=Math.abs(Math.sin(ang))*size/2+9;
   for(let p of [.5,.34,.69,.18,.82]){
    let x=U.mix(lx,hx,p),y=U.mix(ly,hy,p);
    if(x<bw+6||y<bh+12||x>w-bw-10||y>h-bh-16)continue;
    if(seen.some(([gx,gy,gw,gh])=>Math.abs(gx-x)<gw+bw+4&&Math.abs(gy-y)<gh+bh+3))continue;
    let score=mn(132,len)*.67-Math.hypot(x-w*.5,y-h*.5)*.21-Math.abs(p-.5)*43;
    eligible.push({score,x,y,ang,bw,bh})
   }
  }
  if(!eligible.length)continue;
  let {x,y,ang,bw,bh}=eligible.sort((a,b)=>b.score-a.score)[0];
  g.save();g.translate(x,y);g.rotate(ang);
  g.strokeStyle='#fbfcf8';g.lineWidth=3.3;g.lineJoin='round';g.strokeText(label,0,0);
  g.fillStyle='#485e62';g.fillText(label,0,0);g.restore();
  seen.push([x,y,bw,bh])
 }
 const dist=[5,10,25,50,100,200,500,1000].filter(d=>d*k<mn(128,w*.31)).at(-1)||2;
 g.translate(18,26);g.fillStyle='#f7f9f5ee';g.fillRect(-8,-17,dist*k+16,36);
 g.fillStyle='#213c44';g.textAlign='left';g.font='600 12px "Segoe UI",sans-serif';g.fillText(dist+' m',0,-6);
 g.beginPath();g.moveTo(0,4);g.lineTo(0,9);g.lineTo(dist*k,9);g.lineTo(dist*k,4);g.strokeStyle='#223d40';g.lineWidth=1.9;g.stroke();g.restore()
}
U.mapBackdrop=mapBackdrop;
})(SiteStudy);
