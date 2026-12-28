"""Score registered model frames in the 1440 by 1080 source raster.
Supply 4:3 WebGL camera renders without labels: U004-34440.jpg through
U004-34770.jpg at steps of three frames. Two positional arguments are the
folder with these images and a new output directory for the CSV and summary.
No adjustment of threshold, camera, or exposure between source and model."""
from build_wall_dust import material,clips,key9,test9
from pathlib import Path
import csv,sys
def timing(key,i):return (i-clips[key]['zero'])/clips[key]['rate']
import cv2,numpy as np
import json
cv2.setNumThreads(1)
xmin,ymin,xmax,ymax=430,355,1330,1060
ry,rx=np.mgrid[ymin:ymax,xmin:xmax]
valid=((ry<830+rx*.242)&(rx<1315+.114*ry)).astype('uint8')*255
lkargs=dict(winSize=(37,37),maxLevel=3,criteria=(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,26,.01))
motionTol=4.
def iso(im):
 if im.shape[:2]!=(1080,1440):im=cv2.resize(im,(1440,1080),interpolation=cv2.INTER_AREA)
 q=im[ymin:ymax,xmin:xmax]
 z=cv2.cvtColor(q,cv2.COLOR_BGR2GRAY)
 warm=(cv2.subtract(q[:,:,2],q[:,:,0])>=12)&(z>=92)
 m=cv2.morphologyEx(np.uint8(warm)*255,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
 return z,m&valid
def check_pair(a,b):
 prev,model=a[1],a[2];im,est=b[1],b[2]
 pts=cv2.goodFeaturesToTrack(prev[0],280,.011,12,mask=cv2.erode(prev[1],np.ones((5,5),'uint8')),blockSize=7)
 if pts is None:return np.empty((0,)),np.empty((0,))
 end,right,err=cv2.calcOpticalFlowPyrLK(prev[0],im[0],pts,None,**lkargs)
 back,left,_=cv2.calcOpticalFlowPyrLK(im[0],prev[0],end,None,**lkargs)
 delta=np.linalg.norm(end-pts,axis=2)
 cy=np.linalg.norm(back-pts,axis=2)
 keep=(right>0)&(left>0)&(cy<1.)&(delta>=2.)&(err<22.)
 vx,ok,_=cv2.calcOpticalFlowPyrLK(model[0],est[0],pts,None,**lkargs)
 E=np.linalg.norm(vx-end,axis=2)
 E[ok==0]=1000.
 return E[keep],delta[keep]
def gather(frames,evidence9,label='wall-dust'):
 summary=[];previous=None;errors=[];moves=[]
 for sf,r,v in frames:
  origin=iso(r);generated=iso(v)
  z1,ma=origin;z2,mb=generated
  I=cv2.countNonZero(ma&mb);U=cv2.countNonZero(ma|mb)
  iou=I/max(1,U)
  row=(sf,origin,generated)
  error,speed=(check_pair(previous,row)if previous and sf==previous[0]+3 else(np.empty((0,)),np.empty((0,))))
  previous=row
  errors.append(error);moves.append(speed)
  p=cv2.absdiff(z1,z2)
  ncc=np.corrcoef(z1[valid>0],z2[valid>0])[0,1]
  summary.append(dict(frame=sf,t=round(timing(key9,sf),4),area=cv2.countNonZero(ma),intersection=I,union=U,iou=round(iou,6),luma_corr=round(ncc,6),mae8=round(cv2.mean(p,mask=valid)[0],3),moving=len(error),within4=int((error<=motionTol).sum())))
 with (evidence9/f'{label}.csv').open('w',newline='') as c:
  wr=csv.DictWriter(c,fieldnames=summary[0].keys());wr.writeheader();wr.writerows(summary)
 def stats(start,end):
  ss=[s for s in summary if start<=s['t']<=end]
  err=np.concatenate([e for s,e in zip(summary,errors) if start<=s['t']<=end])
  speeds=np.concatenate([e for s,e in zip(summary,moves)if start<=s['t']<=end])
  def add(k):return sum(r[k]for r in ss)
  q=dict(n=len(ss),period=[start,end],shape=round(add('intersection')/max(1,add('union')),5),
   meanIoU=round(np.mean([s['iou']for s in ss]),5),meanCorr=round(np.mean([s['luma_corr']for s in ss]),5),
   motion=round(add('within4')/max(1,add('moving')),5),points=add('moving'),matched=add('within4'),
   medianError=float(np.round(np.median(err),3)),p90Error=float(np.round(np.percentile(err,90),3)),
   medianTravel=float(np.round(np.median(speeds),3)))
  print(q,flush=True);return q
 byStage=[stats(0,12),stats(6,12),stats(7.774,9.55)]
 (evidence9/f'{label}.json').write_text(json.dumps(byStage,indent=1))
 print([(q['frame'],q['iou'],q['luma_corr'])for q in summary if q['frame'] in (34665,34734)])
def images(root):
 v=cv2.VideoCapture(str(material/clips[key9]['url']))
 lo=clips[key9]['lo'];v.set(1,test9[0]-lo)
 for i in range(test9[0],test9[-1]+1):
  assert v.grab()
  if i%3!=0:continue
  ok,r=v.retrieve();assert ok
  p=root/f'U004-{i}.jpg'
  assert p.is_file(),p
  yield i,r,cv2.imread(str(p))
 v.release()
if __name__=='__main__':
 if len(sys.argv)!=3:raise SystemExit('Usage: python tools/check_wall_dust.py RENDER_FOLDER NEW_OUTPUT_FOLDER')
 root,out=map(Path,sys.argv[1:])
 if not root.is_dir():raise SystemExit('Supply a folder with the registered pictures.')
 out.mkdir(parents=True,exist_ok=False)
 gather(images(root),out)
