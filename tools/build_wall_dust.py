"""Build an estimated density, incident light, aerosol fraction and depth field.
Every third frame is skipped for interpolation checks. No recorded RGB texture or audio
is passed to the 3D renderer. The 3D flow on the far side is undetermined.
The fitted front follows the calibrated camera. All distances are metres."""
from pathlib import Path
import json,sys,tempfile
import numpy as np,cv2,time,hashlib
from concurrent.futures import ThreadPoolExecutor
cv2.setNumThreads(1)
g=Path(__file__).resolve().parents[1]
material=g
text=(g/'data/WALL_STREET.js').read_text('utf-8-sig')
def block(key):return json.JSONDecoder().raw_decode(text.split(key+'.push(',1)[1].lstrip())[0]
key9='U004'
rig9=block('RIGS')
clips={key9:block('CLIPS')}
assert clips[key9]['id']==rig9['id']==key9 and clips[key9]['zero']==34416
start9,end9=34439,34772
fields9=list(range(start9,end9+1))
train9=[i for i in fields9 if i%3!=0]
test9=[i for i in fields9 if i%3==0]
assert 34665 in test9 and 34734 in test9
w9,h9=720,540
Y,X=np.mgrid[0:h9,0:w9].astype(np.float32)
x,y=X*2+1,Y*2+1
gx=x/1440;gy=y/1080
def clamp(v):return np.clip(v,0.,1.)
def ss(a,b,x):
 q=clamp((x-a)/(b-a));return q*q*(3-2*q)
def blur(m,r):return cv2.GaussianBlur(m,(0,0),r)
def px(v):return np.minimum(255.,np.maximum(0.,v+.5)).astype(np.uint8)
def fieldname(tick):return root9/f'f{tick:04d}.bin'
def savegrid(tick,channels):
 assert channels.shape==(h9,w9,4) and channels.dtype==np.uint8
 path=fieldname(tick);temp=path.with_suffix('.part');temp.write_bytes(channels.tobytes());temp.replace(path)
def ungrid(tick):return np.fromfile(fieldname(tick),np.uint8).reshape(h9,w9,4)
def move(m,flow,u):
 return cv2.remap(m,X-u*flow[:,:,0],Y-u*flow[:,:,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def edge_fill(b):
 # The original transfer has a black border and a diagonal window edge.
 # Extend a small low-pass estimate off the recorded support.
 m=cv2.cvtColor(b,6)
 i=np.arange(46,424,4,dtype=np.int32)
 top=(h9-1-np.argmax(m[::-1,i]>12,axis=0))
 off=float(np.median(top-.243*i))-3.7
 limit=np.minimum(h9-1,off+.243*X)
 u=np.clip(X,np.float32(11),np.minimum(w9-16,651.+Y*.128)).astype('f')
 q=cv2.remap(b,u,np.maximum(6.,np.minimum(limit,Y)),cv2.INTER_LINEAR)
 k=ss(0.,6.,Y-limit)[:,:,None]
 if k.max()>0:
  drop=np.maximum(0.,Y-limit)
  r=cv2.remap(b,np.clip(u+drop*.44+ss(1.,9.,drop)*2.8*np.cos(.18*Y+.09*X),11,700),np.maximum(6.,np.minimum(limit,limit-drop*.55)),cv2.INTER_LINEAR)
  q=px((1-k)*q+k*blur(r,5))
 return q
# World coordinates of the two moving ridges as used by the full site model.
src9=(g/'lib/southFlow.js').read_text(encoding='utf8')
anchors9=[np.array(json.loads(src9.split('const '+n+'=')[1].split(';')[0]),dtype='f') for n in ('upper','lower')]
def view(sf):
 i=sf-rig9['interval'][0]
 a,e,r,sx,sy,u,v,d=rig9['poses'][i]
 a,e,r=np.deg2rad([a,e,r]);sa,se,sr=np.sin([a,e,r]);ca,ce,cr=np.cos([a,e,r])
 right=np.array([-ca,sa,0]);z=np.array([sa*ce,ca*ce,se]);up=np.cross(z,right)
 eye=np.array(rig9['origins'][i])+z*d
 return eye,z,(cr*right+sr*up),-(cr*up-sr*right),sx*d,sy*d,u,v
def project9(sf,pt):
 eye,z,R,V,sx,sy,u,v=view(sf)
 p=pt-eye;depth=-(p@z)
 return u+sx*(p@R)/depth,v+sy*(p@V)/depth,depth
def anchor9(t,j):
 Z=anchors9[j]
 return np.array([np.interp(t,Z[:,0],z)for z in Z.T[1:4]])
def sample9(i,b):
 assert i in train9
 t=(i-34416)*1001/30000
 m=edge_fill(cv2.resize(b,(w9,h9),interpolation=cv2.INTER_AREA))
 lum=cv2.cvtColor(m,6)
 # Reject isolated light and dark specks such as cladding and film noise.
 med=cv2.medianBlur(lum,5)
 l=med.astype('f')+np.clip(lum.astype('f')-med,-17,17)*.78
 l+=.143*(blur(l,1.2)-blur(l,3.2))
 # Do not synthesise the fork or edge steel from these measurements.
 # Resolve the nearby air on coarser cells. Solid steel is depth tested.
 tips=ss(7.26,7.84,t)*(1.-ss(9.53,9.92,t))
 if tips>0:
  dx=(x-930.-105.*(t-8.31))
  dy=(y-820.-103.*(t-8.31)-46.*(t-8.31)**2)
  # Exclude the narrow three-member ends individually. Adjacent rolling
  # folds and the space between the tips remain separate measurements.
  center=dx+.259*dy
  band=np.minimum(np.abs(center),np.abs(center-71.))
  gap=(1.-ss(17.,32.,band))*(1.-ss(34.,67.,np.abs(dy-27.)))
  air=blur(cv2.dilate(l,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))),4.25)
  l+=gap*tips*(air-l)
 # Sky transmission from blue excess, using smoothly changing camera exposure.
 blue,green,red=cv2.split(blur(m.astype('f'),1.76))
 blueGain=np.median(blue[250:310,660:673]-red[250:310,660:673])
 blueGain=float(np.clip(blueGain,72,105))
 excess=(blue-red-7.)/(blueGain-7)
 transmit=ss(.03,.99,excess)*ss(21.,64.,l)
 density=1.-transmit
 # Diffuse illumination at the dense shell. Quantise and use a regularised
 # direct/ambient decomposition rather than texturing it with archival RGB.
 grey=clamp((l-14.)/225.)
 relative=clamp((red-blue+10.)/(np.maximum(39.,blur(l,2.4))*.30+12.))
 warm=clamp((relative-.14)*1.33)
 # Estimate depth from the independent model loci, the southwest curtain,
 # the descending rim, and a few metres of relief on rolling shoulders.
 tx,ty,tz=project9(i,anchor9(t,0));ux,uy,uz=project9(i,anchor9(t,1))
 early=1.-ss(3.6,6.85,t);bend=ss(5.54,10.5,t)
 vertical=ss(ty-160.,uy+14.,y)
 d=tz*(1-vertical)+uz*vertical
 radial=np.hypot((x-tx)*.071,(y-ty)*.041)
 depth=d-4.9+np.clip(radial-12.,-9.,63.)*.38+early*6.
 depth+=17.*(1.-ss(.22,.7,gy))+9.*(1.-warm)
 depth+=11.*np.sin(gx*6.6+gy*2.34-.13*t)
 relief=blur(grey,2.8)-blur(grey,11.5)
 depth+=-5.9*relief-1.44*(grey-blur(grey,2.2))
 # Separate the dark suspended smoke behind the advancing white dust.
 depth+=25.*(1-warm)*ss(6.6,8.76,t)
 # (1) Optical coverage, (2) illumination, (3) aerosol group, (4) front range.
 bands=cv2.merge([px(density*63.)*4,px(np.sqrt(grey)*85.)*3,px(warm*15.)*17,px(depth-234.)])
 return i,bands
def solve9():
 v=cv2.VideoCapture(str(material/clips[key9]['url']))
 lo=clips[key9]['lo'];assert v.set(1,start9-lo)
 beg=time.monotonic()
 with ThreadPoolExecutor(3) as pool:
  waiting=[]
  for i in fields9:
   assert v.grab() and round(v.get(1))==i-lo+1
   if i%3==0:continue
   ok,b=v.retrieve();assert ok and b.shape==(1080,1440,3)
   waiting.append(pool.submit(sample9,i,b))
   if len(waiting)>=7:
    sf,f=waiting.pop(0).result();savegrid(2*(sf-34416),f)
  for r in waiting:
   sf,f=r.result();savegrid(2*(sf-34416),f)
 v.release()
 print('Solved',len(train9),'exposures in',round(time.monotonic()-beg,2),'s',flush=True)
def interpolate9():
 # Bidirectional field velocity between successive fitted exposures.
 # Excluded times are derived here using only measured optical coefficients.
 dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
 dis.setFinestScale(0);dis.setVariationalRefinementIterations(4)
 count=0
 for i,j in zip(train9,train9[1:]):
  a,b=2*(i-34416),2*(j-34416)
  A=ungrid(a);B=ungrid(b)
  x0=np.ascontiguousarray(A[:,:,1]);x1=np.ascontiguousarray(B[:,:,1])
  ab=dis.calc(x0,x1,None);ba=dis.calc(x1,x0,None)
  for s in range(a+1,b):
   h=(s-a)/(b-a)
   l=move(A,ab,h);r=move(B,ba,1.-h)
   # Preserve smooth depth motion at silhouette changes.
   f=cv2.addWeighted(l,1.-h,r,h,0)
   savegrid(s,f);count+=1
  if count and count%90<2:print('Velocity solve',i,count,flush=True)
 assert count+len(train9)==2*(end9-start9)+1
 out=dict(range=[start9,end9],fitted=train9,withheld=test9,size=[w9,h9],interpolated=count,
  channels=['cover of cloud','sqrt illumination','aerosol class','front depth above 234m'])
 (root9/'field.json').write_text(json.dumps(out))
 print('Ready',count+len(train9),'fields')

def tile9(tick,u):
 a=ungrid(max(46,min(712,tick)))
 c=cv2.resize(a,(u//3,u//4),interpolation=cv2.INTER_AREA)
 light=cv2.resize(a[:,:,1],(u,3*u//4),interpolation=cv2.INTER_AREA)
 return np.vstack([light,np.hstack([c[:,:,0],c[:,:,2],c[:,:,3]])])
def group9(first,u=720,q=91):
 atlas=np.vstack([np.hstack([tile9(first+3*y+x,u) for x in range(3)]) for y in range(3)])
 ok,webp=cv2.imencode('.webp',atlas,[cv2.IMWRITE_WEBP_QUALITY,q])
 assert ok
 return atlas,webp.tobytes()
def run9(u,q):
 out=target;out.mkdir(parents=True,exist_ok=True)
 def pack(k):
  first=46+k*8;raw,frame=group9(first,u,q)
  recon=cv2.imdecode(np.frombuffer(frame,dtype='uint8'),0)
  assert recon.shape==raw.shape
  file=out/('r%02d.webp'%k)
  file.write_bytes(frame)
  return [k,first,round(float(cv2.absdiff(recon,raw).mean()),3),len(frame),hashlib.sha256(frame).hexdigest()]
 with ThreadPoolExecutor(2) as pool:checks=list(pool.map(pack,range(84)))
 print(out,sum(v[-2]for v in checks),np.mean([v[2]for v in checks]))
 (out/'pack.json').write_text(json.dumps(checks,indent=1))
if __name__=='__main__':
 if len(sys.argv)!=2:raise SystemExit('Usage: python tools/build_wall_dust.py PATH_TO_NEW_DIRECTORY')
 target=Path(sys.argv[1])
 if target.exists():raise SystemExit('Choose a new directory to keep the current fields intact.')
 with tempfile.TemporaryDirectory() as d:
  root9=Path(d)
  solve9()
  interpolate9()
  run9(720,91)
  (target/'field.json').write_bytes((root9/'field.json').read_bytes())
 print('Cache key',hashlib.sha256((target/'pack.json').read_bytes()).hexdigest()[:10])
