"""Recreate the geometry inputs for both the replay and the inverse steel viewer.
Reads only checked-in site data and the transcribed figure entries below.
Usage from the replay repository: python tools/build_core_members.py
"""
from pathlib import Path
import json, csv, math

root=Path(__file__).resolve().parents[1]
data=root/'data'
foot=0.3048
offset=3*foot   # typical splice above a floor, NCSTAR 1-2A, Ch. 1
book='https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=909045#page='
damage='https://nvlpubs.nist.gov/nistpubs/Legacy/NCSTAR/ncstar1-3cv1.pdf#page='
# Sample: page, panel, section type, end, reported ft (None = full), short note.
lengths={
 'B-1011':(67,'a','box','base',(2,3),'The inventory gives a range of two to three feet. The model uses its midpoint.'),
 'B-6152-1':(67,'b','box','base',3,'The short box section comes from the bottom of the assigned length.'),
 'B-6152-2':(68,'c','box','base',2,'Only the bottom two feet of this member are shown in gold.'),
 'C-65':(68,'d','wide flange','base',24,'The section doubles back in the photograph. Its bend plane in the tower is unknown.'),
 'C-71':(69,'e','wide flange','base',16,'A sharp bend separates the two arms in the photograph.'),
 'C-80':(69,'f','wide flange','base',13,'Bolts broke at the lower connection. The steel tore at the other end. The reconstruction uses the measured length.'),
 'C-155':(70,'g','wide flange','base',33,'A long, bowed piece of column 904. Two further pieces came from other heights on this axis.'),
 'HH':(70,'h','wide flange','base',16,'This length folded near floor 99. The connection plates broke at one end and the steel tore at the other.'),
 'C-88a':(71,'a','box','base',16,'The upper piece bent toward the south-southwest near floor 81. Its weld to C-88b held.'),
 'C-88b':(71,'a','box','top',8,'The weld to the marked C-88a identifies this piece. Some ends were flame cut during recovery.'),
 'C-90':(72,'b','box','both',None,'The complete column length was recovered. Both ends are shown at their nominal splices.'),
 'C-30':(72,'c','wide flange','both',24,'Both connecting ends survived. NIST used the two-storey length and a partial marking to locate the piece.'),
}
def rows(file):
 with (data/file).open(encoding='utf-8-sig',newline='')as f:return list(csv.DictReader(f))
axes={(int(r['tower']),int(r['column_id'])):(float(r['east_from_centre_m']),float(r['north_from_centre_m'])) for r in rows('core-register.csv')}
levels={(w,int(r['floor'])):float(r[f'wtc{w}_m'])for r in rows('structural-levels.csv')if r['floor'].isnumeric()for w in [1,2]}
frame=json.loads((root/'north/data/core-stock.json').read_text(encoding='utf-8-sig'))
stock=frame['columns']
# Restrict the roof study to diagonals inside the core. Keep the local
# offset of each end from the nearest seat. Omit outriggers to the walls.
def seat(v):
 x,y,z=[a/1000 for a in frame['joints'][v]]
 gap,j=min((math.hypot(x-u,y-v),k) for (w,k),(u,v) in axes.items() if w==1)
 u,v=axes[1,j]
 return gap,[j,round(x-u,4),round(y-v,4),z]
hat=[]
for i,j,b,d,_ in frame['hat']:
 da,a=seat(i);db,c=seat(j)
 if a[0]!=c[0] and abs(a[3]-c[3])>.5 and max(da,db)<1.2:
  hat.append([a,c,b,d])
assert len(hat)==99
assert len(axes)==94 and len(stock)==47
samples=[]
for row in rows('identified-steel.csv'):
 if row['category']!='Core':continue
 key=row['sample']
 w,k,f,g=map(int,(row['tower'],row['column'],row['low'],row['high']))
 x,y=axes[w,k]
 pg,sub,form,end,ft,note=lengths[key]
 z0=levels[w,f]+offset
 z1=levels[w,g]+offset
 nft=(sum(ft)/2 if isinstance(ft,tuple)else ft)
 span=(nft*foot if nft else z1-z0)
 lo=z1-span if end=='top' else z0
 hi=z0+span if end=='base' else z1
 assert lo>=z0-.02 and hi<=z1+.02 and hi>lo and abs(hi-lo-span)<.02,(key,lo,hi,z0,z1,span)
 detail={'C-80':88,'C-88a':86,'C-88b':85,'HH':84}.get(key)
 samples.append(dict(sample=key,tower=w,column=k,from_floor=f,to_floor=g,east_m=x,north_m=y,form=form,end=end,
  length_ft='2–3' if isinstance(ft,tuple)else str(ft or 'full'),length_m=round(hi-lo,4),model_low_m=round(lo,4),model_high_m=round(hi,4),
  joint='801B-F80' if key in ('C-88a','C-88b')else '',figure=('3-12' if w==1 else '3-13')+sub,
  reference=book+str(pg),detail=damage+str(detail) if detail else '',notes=note))
assert {q['sample']for q in samples}==set(lengths)
samples.sort(key=lambda q:(q['tower'],q['column'],q['model_low_m']))
a,b=[q for q in samples if q['joint']]
assert a['model_high_m']==b['model_low_m'] and abs(a['length_m']+b['length_m']-24*foot)<1e-5
with (data/'core-reassembly.csv').open('w',encoding='utf8',newline='')as f:
 writer=csv.DictWriter(f,fieldnames=list(samples[0]),lineterminator='\n')
 writer.writeheader()
 writer.writerows(samples)
geometry=dict(offset=round(offset,4),stock=stock,samples=samples,hat=hat)
(data/'CORE_SECTIONS.js').write_text('// Built by tools/build_core_members.py. Splice levels and movement are approximate.\nwindow.CORE_SECTIONS='+json.dumps(geometry,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8',newline='\n')
print(len(axes),'tower axes,',len(samples),'sample assignments,',len({(x["tower"],x["column"])for x in samples}),'distinct column lines.')

# Wall positions and the short exterior tracks are independent of the steel.
# No radial line is extended back through the tower to drive a break.
def get(name):
 s=(data/(name+'.js')).read_text(encoding='utf-8-sig')
 return json.JSONDecoder().raw_decode(s.split('=',1)[1].lstrip())[0]
site=get('SITE')
n=get('NORTH')['jets']
n['westJet']=get('FACADE')['westJet']
jets=[]
with (root/'north/data/jet-interiors.csv').open(encoding='utf-8-sig')as src:
 for r in csv.DictReader(src):
  if r['status']!='principal':continue
  k=r['route']
  jet=n[k]
  keys=[[round((jet['first']+i)/30,6),*p[:4]]for i,p in enumerate(jet['points'])]
  jets.append(dict(w=1,key=k,face=r['face'],floor=int(r['model_floor']),pos=[float(r[v])for v in ('wall_x_m','wall_y_m','z_m')],keys=keys))
s=next(p for p in get('MATCHES')['paths']if p['key']=='S04')
jets.append(dict(w=2,key='S04',face='N',floor=78,pos=[7.6,site['half'],294.26],keys=s['keys']))
assert len(jets)==9
for j in jets:
 w=j['w']
 i=0 if j['face']=='N' else 1
 j['axis']=min((a for a in site['cores'][w]),key=lambda a:(abs(a[1+i]-j['pos'][i]),-a[2] if i==0 else a[1]))[0]
 j['pos']=[round(j['pos'][i]+(site['centre'][w][i] if i<2 else 0),5)for i in range(3)]
assert jets[-1]['axis']==903
(data/'CORE_OUTLETS.js').write_text('// Generated from the independent exterior traces.\nwindow.CORE_OUTLETS='+json.dumps(jets,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8',newline='\n')

# Compact, lossless subset of the original North study. The arm is the fourth
# fitted contour, distinct from each of the three upright reference curves.
rem=json.loads((root/'north/data/remnants.json').read_text(encoding='utf8'))
subset={'frames':[None,None,None,rem['frames'][3]],
        'falling':[{k:v[k]for k in ('id','first','poses')}for v in rem['falling']]}
(data/'NORTH_RELEASES.js').write_text('// See north/data/remnants.json and north/data/falling-sections.csv.\nwindow.NORTH_RELEASES='+json.dumps(subset,separators=(',',':'))+';\n',encoding='utf8',newline='\n')
