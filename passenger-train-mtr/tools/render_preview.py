#!/usr/bin/env python3
"""Offline depth-buffered geometry preview, not a Minecraft screenshot.

Colours and lighting are approximations; MTR's actual rendering may differ.
Requires Pillow and NumPy. Cutaway clips the real geometry for visibility.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json
import numpy as np
R=Path(__file__).resolve().parents[1]
m=json.loads((R/'resourcepack/assets/mtr/passexpress/passexpress.bbmodel').read_text())
groups={g['name']:set(g['children']) for g in m['outliner']}
palette=[(193,200,202),(113,126,133),(202,42,44),(150,35,37),(233,236,230),(205,195,167),(231,224,202),(117,30,43),(72,104,120),(110,151,172),(28,35,39),(255,247,203),(62,67,68),(163,145,115),(154,165,166),(174,184,184)]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',21)
faces=[([0,1,2,3],.82),([4,5,6,7],.77),([0,1,5,4],.70),([3,2,6,7],1.08),([0,3,7,4],.84),([1,2,6,5],.94)]

def triangle(rgb,zbuf,points,colour,opacity=1.0,write_depth=True):
    height,width=zbuf.shape
    (ax,ay,az),(bx,by,bz),(cx,cy,cz)=points
    x0=max(0,int(np.floor(min(ax,bx,cx))));x1=min(width,int(np.ceil(max(ax,bx,cx)))+1)
    y0=max(0,int(np.floor(min(ay,by,cy))));y1=min(height,int(np.ceil(max(ay,by,cy)))+1)
    if x0>=x1 or y0>=y1:return
    denom=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if abs(denom)<1e-8:return
    ys,xs=np.ogrid[y0:y1,x0:x1]; xs=xs+.5;ys=ys+.5
    a=((by-cy)*(xs-cx)+(cx-bx)*(ys-cy))/denom
    b=((cy-ay)*(xs-cx)+(ax-cx)*(ys-cy))/denom
    c=1-a-b
    dep=a*az+b*bz+c*cz
    old=zbuf[y0:y1,x0:x1]
    mask=(a>=-1e-7)&(b>=-1e-7)&(c>=-1e-7)&(dep>old+1e-5)
    if not mask.any():return
    pixels=rgb[y0:y1,x0:x1]
    if opacity>=1: pixels[mask]=colour
    else: pixels[mask]=np.rint(pixels[mask]*(1-opacity)+np.array(colour)*opacity).astype(np.uint8)
    if write_depth:old[mask]=dep[mask]

def render(name,groupnames,offsets,scale=1.7,interior=False,clip=(-52,52)):
    entries=[]
    for group,offset in zip(groupnames,offsets):
        for e in m['elements']:
            if e['uuid'] not in groups.get(group,set()):continue
            if interior and group=='coach':
                allowed={'floor'}
                if clip[0] < -100:
                    allowed |= {'entrance step','end wall','end wall upper','gangway trim left','gangway trim right','end pillar','door sill'}
                if e['name'] not in allowed:continue
            x0,y0,z0=e['from'];x1,y1,z1=e['to'];z0+=offset;z1+=offset
            if interior:
                if z1 < clip[0] or z0 > clip[1]:continue
                z0=max(z0,clip[0]);z1=min(z1,clip[1])
                if z0>=z1:continue
            points=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
            idx=(e['uv_offset'][1]//512)*4+(e['uv_offset'][0]//1024)
            for indices,shade in faces:
                p=[points[i] for i in indices]
                projected=[(scale*(1.6*z+2*x),scale*(1.5*x-3*y+.25*z),4.8*x+1.9*y-6*z) for x,y,z in p]
                color=tuple(min(255,int(v*shade)) for v in palette[idx])
                entries.append((projected,color,idx==9))
    xs=[x for p,_,_ in entries for x,y,z in p];ys=[y for p,_,_ in entries for x,y,z in p]
    lo,hi,miny,maxy=min(xs),max(xs),min(ys),max(ys)
    width,height=round(hi-lo)+80,round(maxy-miny)+115
    pixels=np.empty((height,width,3),dtype=np.uint8);pixels[:]=[229,233,232]
    depth=np.full((height,width),-np.inf,dtype=np.float64)
    for transparent in (False,True):
        pending=[e for e in entries if e[2]==transparent]
        if transparent:pending.sort(key=lambda t:sum(v[2] for v in t[0])/4)
        for coords,color,_ in pending:
            p=[(x-lo+40,y-miny+58,z) for x,y,z in coords]
            for indices in ((0,1,2),(0,2,3)):
                triangle(pixels,depth,[p[i] for i in indices],color,.42 if transparent else 1,not transparent)
    im=Image.fromarray(pixels);d=ImageDraw.Draw(im)
    d.text((15,12),'ЧЕРНОВИК ГЕОМЕТРИИ · НЕ СКРИНШОТ ИЗ ИГРЫ',fill='#2e3d43',font=font)
    out=R/(name+'.png');im.save(out,optimize=True);print(out, im.size)
render('model_exterior_draft',['loco','coach','coach_glass','left_back','left_front','right_back','right_front'],[0,382,382,382,382,382,382],1.5)
render('model_interior_draft',['coach','interior','lights'],[0,0,0],4.0,True)
render('model_vestibule_draft',['coach','interior','lights','left_back','right_back'],[0,0,0,0,0],5.0,True,(-181,-141))
