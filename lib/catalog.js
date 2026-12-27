/* Each catalogue row has one evidence class. Individual North brightness
   observations remain separate, even if simultaneous in different transfers. */
((U)=>{
'use strict';
const {A1,A2,C2,C1,S,N,mn,mx,hm,wall,faceNames,outward,njet,panelData,forks}=U;
const rows=[],byKey=Object.create(null),from=s=>s==null?null:C1+s/30;
const faceNamesFull={N:'North',E:'East',S:'South',W:'West',NE:'Northeast',SE:'Southeast',NW:'Northwest',SW:'Southwest'};
function put(source,e,series='Main'){
 let r={series,source,wtc:1,face:'',levels:'',windows:'',detail:'',limits:'',basis:source,shots:[],...e};
 r.clock=r.at==null?'Unknown':hm(r.at,true);
 if(byKey[r.key])throw Error('Duplicate observation '+r.key);
 r.lookup=[r.title,r.key,r.face,faceNamesFull[r.face],r.levels,r.windows,r.source,r.detail,r.clock,r.kind,r.basis,r.reference,...(r.shots||[]).flatMap(q=>[q.id,q.f])].join(' ').toLowerCase();
 byKey[r.key]=r;rows.push(r);return r
}
for(let r of OBS)put('Local video',r);
U.measures?.build(put);
U.southStudy.build(put);
for(let r of REPORTS)put('Publication',r);
const jetNames={eastLobe:'Eastern lobe of the front pair',westLobe:'Western lobe of the front pair',short:'Short hook at the corner',high:'Higher jet on the west wall',low:'Lower jet on the west wall',north:'Lower front patch',northJet:'Compact north-wall puff',westJet:'West-wall puff','Upper crest':'Upper crest at the northeast corner'};
for(let [i,r] of njet.entries()){
 let q=N.survey.find(x=>x.id===r.key),title=q?.name||jetNames[r.key]||r.key;
 let p=r.pts[0],f=q?.face||(Math.abs(p[0])>Math.abs(p[1])?p[0]<0?'W':'E':p[1]<0?'S':'N');
 let entry=put('North jet',{key:'NJ'+i,nj:i,at:from(r.first),until:from(r.last),face:f,levels:'≈'+U.floorAt(1,p[2]),title,kind:'Jet',basis:q?'Candidate':'North fit',detail:q?.note||'Follow the compact tip against the façade. The changing outline is represented by '+r.pts.length+' samples on the previous study’s 30 Hz grid.',limits:'A visible puff does not identify its contents, pressure or cause. The origin and depth include estimates.'+(q?' Some positions are inferred between visible features.':''),method:q?.reference||'Original per-tick coordinates from the North Tower study. The wake and its continuation are illustrative.',origin:q?'jet-candidates.csv':r.key==='Upper crest'?'scene.json':'jets.csv'});
}
for(let [i,r] of forks.entries()){
 if(i>3)continue;
 put('North fork',{key:'NF'+i,nf:i,at:from(r.first),until:from(r.last),title:r.key,kind:'Fork',basis:i<2?'North fit':'Contour estimate',detail:i===0?'A descending bright tip separates from the cloud front. A trailing feature remains visible above and behind it. The Layers menu includes a separate test shape at the tip.':i===1?'A second, curved edge separates from the longer descending tip. Fine irregular steps run down the inside of the arc.':'A less distinct margin of the same evolving cloud. Its depth is approximate.',limits:'A fitted outline does not distinguish a moving fragment from a changing edge or a combination. No recovery is linked.',origin:'fronts.json'})
}
const names=['Open frame','Turning piece','Low rails','Split panel','Thin strip','Turning edge','Crossbars','Curved panel','Broad grid','Wide dark edge','Diagonal tip','Lower tip','Second edge','Turning rim'];
for(let [i,[a,b]] of panelData.spans.entries()){
 let code=String.fromCharCode(65+i);
 put('North panel',{key:'NP'+code,np:i,at:from(a),until:from(b),title:code+' · '+names[i],kind:'Debris',basis:'North fit',detail:'A fitted shape and orientation from the earlier multi-view study. Follow the centre and its wake or select the detailed North viewer to inspect the assembly.',limits:'The code belongs to a visual track. Member identity, hidden depth, onset and final resting place are unresolved. Continuation beyond the fitted interval is an estimate.',origin:i<13?'debris.json':'../objects.js'})
}
for(let [i,r] of N.banks.entries()){
 put('North front',{key:'NB'+i,nb:i,at:from(r.first),until:from(r.first+r.samples.length-1),title:r.name,kind:'Cloud',basis:'North fit',detail:'An advancing margin of the lower dust bank. The trace follows the uppermost visible edge over the nearer rooftops.',limits:'Apparent edge positions depend on viewing angle. They cannot identify moving material.',origin:'fronts.json'})
}
put('North motion',{key:'NM1',title:'Antenna line and roof motion',at:C1,until:from(147),kind:'Motion',basis:'North fit',detail:'The axis of the antenna follows the earlier per-frame fit. A reference point near the top and its local direction orient the roof section.',limits:'Position and tilt beyond the last fitted antenna sample are estimates.',origin:'scene.json'});
put('North motion',{key:'NM2',title:'Exposed uprights and final descent',at:from(382),until:from(978),kind:'Motion',basis:'North fit',detail:'Several upright edges appear between the falling banks. The original five traced posts and the connected outer frame are carried forward from the previous study.',limits:'Structural numbers describe a possible placement. The hidden connections, onset and continuation through dust remain estimates.',origin:'spire.json'});
for(let [i,r] of FACADE.outlets.entries()){
 put('North outlet',{key:'NO'+i,no:i,at:from(r.tick),title:jetNames[r.key]||r.key,kind:'Outlet',basis:'Model location',face:r.face,xyz:[r.x_m,r.y_m,r.z_m],levels:'≈'+U.floorAt(1,r.z_m),detail:r.detail+' Location '+r.id+' in the North plot.'+(r.associated_views?' Associated view numbers · '+r.associated_views+'.':''),limits:'Positions are reused across bands. Adjacent outlets can describe one continuous release. These marks do not establish a physical opening or an independent jet.',origin:'windows.json'},'Outlets')
}
for(let r of N.survey){
 if(r.kind==='frame')continue;
 let p=r.face==='N'?[r.u,31.75,r.z]:r.face==='S'?[r.u,-31.75,r.z]:r.face==='W'?[-31.75,r.u,r.z]:[31.75,r.u,r.z];
 put('North review',{key:'NX'+r.id,at:from(r.tick),title:r.name,kind:'Jet',basis:r.kind==='nist'?'Publication':r.kind==='context'?'Context':'Survey region',xyz:p,face:r.face,levels:'≈'+U.floorAt(1,r.z),detail:r.note||r.reference,limits:'Search region. The plotted centre is approximate.'+(r.timing?' '+r.timing:''),reference:r.reference,url:r.source,origin:'jet-observations.json'},'Outlets')
}
const review=FACADE.review,faint=new Set(FACADE.faint);
for(let [i,r] of review.rows.entries()){
 let placed=r.row!=null,at=from(r.at),v=placed?FACADE.light[r.row]:null;
 let title=review.names[r.id]||'Recording '+r.id;
 put('North light',{key:placed?'NL'+r.row:'NXlight'+i,at,title:title+' · f '+r.g,kind:'Flash',idx:i,raw:r,basis:placed?faint.has(r.row)?'Fainter peak':'Plotted peak':'Source only',xyz:placed?r.xyz:null,detail:r.kind+' · '+r.ref+'.'+(placed?' Peak level '+v[2]+' in the original table.':' This record is retained in image space only.'),limits:'The five images are aligned source crops. Brightness can change with motion, reflections, fire, editing and compression. Different cameras can record the same feature.'+(placed?' Most depths rely on a model surface or an assumed distance.':''),origin:'glints.csv'},'Lights')
}
rows.sort((a,b)=>(a.at??1e7)-(b.at??1e7)||a.key.localeCompare(b.key));
function atTime(e,t){
 if(e.wallStudy)return e.loc(t-C2);
 if(e.track)return U.measures.at(e,t);
 if(e.key==='NM1')return U.getTick(N.mast,(t-C1)*30).slice(0,3);
 if(e.key==='NM2')return Spire.tip(U.beams,501,(t-C1)*30);
 if(e.source==='Publication'&&!e.xyz&&e.face?.length===2){
  let fl=parseInt(e.levels)||U.clock[e.wtc].entry;return [S.centre[e.wtc][0]+(e.face.includes('E')?1:-1)*U.H,S.centre[e.wtc][1]+(e.face.includes('N')?1:-1)*U.H,S.z[e.wtc][fl]+1.5]
 }
 return U.resolvePoint(e,t)
}
function peakTime(e){
 if(e.shots?.length){
  let q=e.shots[0],c=U.recordings[q.id];
  if(c?.base)return U.sourceTime(c,q.f)
 }
 if(e.until&&e.at&&e.until>e.at)return e.at+mn(6,(e.until-e.at)*.47);
 if(e.at==null)return null;
 return e.at+(['Puff','Jet','Smoke'].includes(e.kind)&&e.source==='Publication'?.83:0)
}
Object.assign(U,{catalog:{rows,byKey,atTime,peakTime,faceNamesFull}})
})(SiteStudy);
