/* Before collapse. Native observations are separate from the continuous stream illustration.
   The footage-derived patch value is relative colour. It has no heat or mass calibration. */
((U)=>{
'use strict';
const {C2,S,wall,bayPosition,matchMap,clamp,mn,mx,mix,abs,smooth,exp,sin,cos,pulse,curve,random,rad}=U;
const tracks=MATCHES.paths.filter(x=>/^F0[1-4]$/.test(x.key)||/^D(0[1-9]|1[34])$/.test(x.key));
const lookup=window.CORNER||{},rr=(n,j)=>random(Math.imul(n,157)+j*37);
function observed(field,t){
 const a=lookup[field];if(!a)return null;
 const f=2402+(t-C2)*30000/1001;
 if(f<440||f>2421||f>2164&&f<2291)return null;
 const n=f-(f<2291?440:566),i=Math.floor(n),r=a[i],q=a[mn(i+1,a.length-1)];
 if(!r||r[4]<.88||!q||q[4]<.88)return null;
 return mix(r[1],q[1],n-i)
}
function addMeasured(time,o,grain,hot,light){
 if(time<C2-74||time>C2+1.2)return;
 const t=time-C2;
 for(let item of tracks){
  const seq=item.keys,first=seq[0][0],last=seq.at(-1)[0];
  if(t<first-.013||t>last+.016)continue;
  let [x,y,z,r,flux]=curve(t,seq),p=[x,y,z],alpha=clamp(flux??1);
  if(item.kind==='Flash'){
   if(!o.flash)continue;
   if(item.key!=='F02'){
    if(item.basis==='Image projection')p[1]+=.17;
    if(alpha>.018){light(p,.315,alpha*.56,[.78,.91,1]);hot(p,.15,.135,.21,0,.48,0,[.34+.58*alpha,.37+.61*alpha,.43+.6*alpha])}
   }else{
    p[1]+=.18;
    light(p,.40,alpha*.63,[1.,.67,.23]);
    for(let i=0;i<8;i++){
     let q=[p[0]-.082*i,p[1],p[2]+.014*i];
     hot(q,.09,.11,.092,0,0,0,[.59+.57*alpha,.41+.36*alpha,.22+.17*alpha]);
     light(q,.17,(1-i*.106)*.26*alpha,[1.,.79,.4])
    }
   }
   continue
  }
  if(!o.debris)continue;
  if(item.key==='D13'){
   const [, , , , ,angle,length]=curve(t,seq);
   // Glyph aligned with the long axis of the WNBC footprint in the source view.
   // Marker depth and glyph width are illustrative.
   const u=cos(angle),v=sin(angle),l=length/2;
   for(let i=-4;i<=4;i++){
    let a=i*l*.25;
    let q=[x+.16+a*(-.68*u-.10*v),y+a*(.735*u-.094*v),z-.99*a*v];
    let c=.21+.23*(1-alpha);
    hot(q,mx(.23,length*.156),mx(.22,length*.16),.32,0,0,0,[c,c+.015,c+.033])
   }
   continue
  }
  if(item.key==='D14'){
   p[1]+=.26;
   hot(p,.36,.35,.52,0,0,0,[.83+.35*alpha,.62+.30*alpha,.26+.36*alpha]);
   if(o.flash)light(p,.74,.48*alpha,[1,.64,.32]);
   continue
  }
  const dark=item.basis.endsWith('dark'),u=U.catalog?.byKey[item.key];
  if(u?.face?.includes('E'))p[0]+=.23;if(u?.face?.includes('N'))p[1]+=.23;
  hot(p,r*.83,r*.87,r*1.41,.23,1.1*sin(6*t),.51,dark?[.12,.105,.103]:[.63+.31*alpha,.65+.34*alpha,.68+.32*alpha]);
  if(!dark&&o.flash)light(p,.25,.33*alpha,[.89,.98,1])
 }
}
function leadFires(time,o,hot,light){
 if(!o.fires||time<C2-66||time>C2+1)return;
 let value=observed('north',time),east=observed('corner',time);
 if(value!=null&&time<C2-.4){
  let w=clamp(Math.pow(value/4.25,.57));
  if(w>.015)for(let i=0;i<11;i++){
   let l=i/10,fl=(.49+.25*sin(i*4.3+time*12)+.21*sin(time*6.52+i*1.44));
   let p=wall(2,'N',(229.28-29.5-200+2.52*(l-.4))*1.016,S.z[2][83]+.84+fl*w,.32+fl*.49);
   light(p,(.64+fl*.93)*(.4+.6*w),w*(.4+fl*.32),[1,.23,.022]);
   if(w*fl>.095)light([p[0]+.3*w,p[1]+.21,p[2]+fl*w],.65*w,w*.59,[.98,.36,.055])
  }
 }
 if(east!=null&&time<C2-.4){
  let w=clamp(east/15);
  for(let i=0;i<9;i++){
   let a=i/8,z=S.z[2][81]+.74+a*3.7;
   let p=wall(2,'E',(1.-29.5)*1.016-.4*sin(6*a+time*2.56),z,.3+(1.15*a+.34*sin(time*3.08+3*a))*w);
   light(p,.97+.71*w+.12*sin(i+time*6),(.43+.21*sin(5.5*time+6.*a))*w,[1.,.26,.041])
  }
 }
}
function stream(time,o,hot,light,grain){
 if(time<35511.95||time>C2+16)return;
 leadFires(time,o,hot,light);
 if(!o.reports||(!o.fires&&!o.debris))return;
 for(let [start,end,k] of [[35512,35516,55],[35571,35571.4,55],[35841,35845,55],[35846,C2,56]]){
  const elapsed=time-start,at=wall(2,0,(k-29.5)*1.016,S.z[2][81]-.54,.25);
  if(elapsed<-.03||time>end+15.97)continue;
  let amp=observed('stream',time);
  let scale=amp==null?.45:clamp((amp+.04)/8.64);
  if(o.fires){
   const f=pulse(time,start-.02,start+.1,end,end+.17);
   if(f>0){
    light(at,.76,f*(.26+.41*scale),[1,.52,.22]);
    light([at[0],at[1],at[2]-.24],.34,f*.61,[1,.82,.57])
   }
  }
  if(!o.illustrated||!o.debris)continue;
  const hz=99,n=Math.floor(elapsed*hz);
  for(let i=n;i>=mx(0,n-1570);i--){
   let seed=i+k*247,age=elapsed-(i+rr(seed,7)*.95)/hz;
   if(age<0||time-age>end)continue;
   let initial=1.4+rr(seed,5)*2.8,terminal=21+rr(seed,14)**1.4*52;
   let d=terminal*age+(initial-terminal)*(1-exp(-age*9.8/terminal))*terminal/9.8;
   let z=at[2]-d;
   if(z<1.1)continue;
   let when=time-age,v=observed('stream',when+.92),amount=clamp(.38+.16*cos(.89*when)+.11*sin(when*4.45));
   if(v!=null)amount=clamp(.15+Math.pow(v/10.55,.48)*.84);
   if(when>=35851.6&&when<35857.4)amount+=.42;
   if(when>=35915&&when<35921)amount+=.12;
   if(rr(seed,4)>amount)continue;
   let a=1-exp(-age*.38);
   let x=at[0]+a*(rr(seed,1)-.55)*2.45+.052*age*sin(i*2.4+age*.8)-age*.10;
   let y=at[1]+a*(.41+1.14*rr(seed,2))+age*(.17+.48*rr(seed,3));
   let p=[x,y,z],r=(.023+.064*rr(seed,6)**2)*(.79+mx(.13,.33*amount));
   let warm=1-smooth(1.48,4.8+rr(seed,8)*3.,age);
   let flicker=.41+.54*rr(seed,10)+.15*sin(age*28.+i);
   let len=mn(.41,.036+age*.046+.081*rr(seed,9)),value=(.38+.56*warm)*flicker;
   hot(p,r,r,len,0,.14*sin(i+age),0,[.51+value,.42+value*.56,.34+value*(.38-.19*warm)]);
   if(o.fires&&age<4.1)light(p,.21+rr(seed,11)*.12,(.12+.36*scale)*warm*flicker,[1.,.43,.16]);
   if(age>3.8&&o.flash&&rr(seed,15)>.72)light(p,.18,.29*flicker,[1.,.91,.75])
  }
 }
}
U.addTrackedFragments=addMeasured;U.leadStream=stream;U.cornerSignal=observed;
})(SiteStudy);

