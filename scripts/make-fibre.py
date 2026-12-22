# One repeatable tile of paper surface: fibres, grain and worn specks.
# See-through; it goes over the printed lines so the ink looks slightly uneven.
import numpy as np, cv2
from PIL import Image
N=384; r=np.random.default_rng(7)
def smooth(s):
    a=r.standard_normal((N,N)).astype(np.float32); k=int(s*6)|1
    a=cv2.GaussianBlur(np.tile(a,(3,3)),(k,k),s)[N:2*N,N:2*N]; return (a-a.mean())/a.std()
def fibres(n,lo,hi,w):
    m=np.zeros((N*3,N*3),np.uint8)
    for _ in range(n):
        x,y=r.random(2)*N; t=r.random()*6.28; L=r.uniform(lo,hi); b=r.uniform(-.9,.9)
        p=[];
        for i in range(12): p.append((x,y)); x+=np.cos(t)*L/12; y+=np.sin(t)*L/12; t+=b/12
        p=np.array(p)
        for ox in range(3):
            for oy in range(3): cv2.polylines(m,[np.int32((p+[ox*N,oy*N])*16)],False,255,w,cv2.LINE_AA,4)
    return m[N:2*N,N:2*N].astype(np.float32)/255
grain=smooth(.8)
light=np.clip((grain-1.35)*.4,0,.5)+fibres(260,6,22,1)*.42
dark=fibres(70,4,13,1)*.1
# only two colours and a few strengths of each, so the file stays small
q=lambda v:np.round(v/.09)*.09
light=q(light); dark=np.round(dark/.03)*.03; dark[light>0]=0
a=light+dark; f=(light>0)[...,None]
rgb=np.where(f,[252,250,245],[112,96,66]); rgb[a==0]=[252,250,245]
im=np.dstack([rgb,a*255]).round().astype(np.uint8)
Image.fromarray(im,'RGBA').save('public/paper/fibre.webp',lossless=True,method=6,quality=100)
