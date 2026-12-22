# laneview.py out.jpg [scale] : the whole net small: alive (by class), taken out (red), entries and exits
import sys,pickle
sys.argv=[sys.argv[0]]+sys.argv[1:]
out=sys.argv[1];sc=float(sys.argv[2]) if len(sys.argv)>2 else .4
import lanea as A,numpy as np,cv2
d=pickle.load(open('D:/Projects/_shibuya/tmp/lanes_b.pkl','rb'));live={l['i'] for l in d['LV']}
im=A.picture()
for l in A.L:
    if l['i'] in live or l['c'] in A.inner:continue
    cv2.polylines(im,[A.TT(l['g'])],False,(60,60,235),7,cv2.LINE_AA)
for l in d['LV']:
    c=A.TT(A.cut(l['g'],l['b'],l['e']));cv2.polylines(im,[c],False,{4:(80,220,255),3:(80,220,255),2:(255,200,90),1:(150,230,150)}[l['rank']],7,cv2.LINE_AA)
    if l['edge1']:cv2.circle(im,tuple(int(v) for v in c[-1]),26,(255,80,255),8)
    if l['edge0']:cv2.circle(im,tuple(int(v) for v in c[0]),26,(80,255,80),8)
for x in d['LK']:cv2.polylines(im,[A.TT(x['q'])],False,(255,255,255),4,cv2.LINE_AA)
for q in A.Z['closures']:
    p=tuple(int(v) for v in A.TT((q[0],q[1])));cv2.drawMarker(im,p,(0,140,255) if q[4]=='end' else (200,200,200),cv2.MARKER_TILTED_CROSS,36,8)
im=cv2.resize(im,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA);cv2.imwrite(out,im,[1,88]);print(im.shape)
