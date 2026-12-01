#!/usr/bin/env python3
"""Offline depth-buffered geometry preview, not a Minecraft screenshot.

Box UVs and lighting are approximations; MTR's actual rendering may differ.
Requires Pillow and NumPy. Cutaway clips the real geometry for visibility.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json
import numpy as np
R=Path(__file__).resolve().parents[1]
m=json.loads((R/'resourcepack/assets/mtr/passexpress/passexpress.bbmodel').read_text())
groups={g['name']:set(g['children']) for g in m['outliner']}
atlas=np.array(Image.open(R/'resourcepack/assets/mtr/passexpress/passexpress.png').convert('RGBA'))
uv_scale=atlas.shape[1]/m['resolution']['width']
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',21)
faces=[([0,1,2,3],.82),([4,5,6,7],.77),([0,1,5,4],.70),([3,2,6,7],1.08),([0,3,7,4],.84),([1,2,6,5],.94)]

def triangle(rgb,zbuf,points,shade,opacity=1.0,write_depth=True):
    height,width=zbuf.shape
    (ax,ay,az,au,av),(bx,by,bz,bu,bv),(cx,cy,cz,cu,cv)=points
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
    # Bilinear interpolation of the actual PNG, approximating texture filtering.
    u=np.clip((a*au+b*bu+c*cu)[mask]*uv_scale,0,atlas.shape[1]-1.001)
    v=np.clip((a*av+b*bv+c*cv)[mask]*uv_scale,0,atlas.shape[0]-1.001)
    ix=np.floor(u).astype(int);iy=np.floor(v).astype(int)
    fu=(u-ix)[:,None];fv=(v-iy)[:,None]
    colour=(atlas[iy,ix,:3]*(1-fu)*(1-fv)+atlas[iy,ix+1,:3]*fu*(1-fv)
            +atlas[iy+1,ix,:3]*(1-fu)*fv+atlas[iy+1,ix+1,:3]*fu*fv)*shade
    colour=np.clip(colour,0,255)
    if opacity>=1: pixels[mask]=np.rint(colour).astype(np.uint8)
    else: pixels[mask]=np.rint(pixels[mask]*(1-opacity)+colour*opacity).astype(np.uint8)
    if write_depth:old[mask]=dep[mask]

def render(name,groupnames,offsets,scale=1.7,interior=False,clip=(-52,52)):
    scale*=2  # render at 2x then downsample for smoother edges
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
            u,v=e['uv_offset'];dx,dy,dz=[round(e['to'][i]-e['from'][i]) for i in range(3)]
            idx=(v//256)*4+(u//512)
            # Box UV rectangles used by Minecraft-style cuboids. Preview orientation
            # is indicative, especially at the artificial cutaway planes.
            rects=[(u+dz,v+dz,u+dz+dx,v+dz+dy),
                   (u+2*dz+dx,v+dz,u+2*dz+2*dx,v+dz+dy),
                   (u+dz+dx,v,u+dz+2*dx,v+dz),
                   (u+dz,v,u+dz+dx,v+dz),
                   (u,v+dz,u+dz,v+dz+dy),
                   (u+dz+dx,v+dz,u+2*dz+dx,v+dz+dy)]
            for (indices,shade),(u0,v0,u1,v1) in zip(faces,rects):
                p=[points[i] for i in indices]
                uv=[(u0,v1),(u1,v1),(u1,v0),(u0,v0)]
                projected=[(scale*(1.6*z+2*x),scale*(1.5*x-3*y+.25*z),4.8*x+1.9*y-6*z,tu,tv)
                           for (x,y,z),(tu,tv) in zip(p,uv)]
                entries.append((projected,shade,idx==9))
    xs=[x for p,_,_ in entries for x,y,z,_,_ in p];ys=[y for p,_,_ in entries for x,y,z,_,_ in p]
    lo,hi,miny,maxy=min(xs),max(xs),min(ys),max(ys)
    width,height=round(hi-lo)+160,round(maxy-miny)+230
    pixels=np.empty((height,width,3),dtype=np.uint8);pixels[:]=[229,233,232]
    depth=np.full((height,width),-np.inf,dtype=np.float64)
    for transparent in (False,True):
        pending=[e for e in entries if e[2]==transparent]
        if transparent:pending.sort(key=lambda t:sum(v[2] for v in t[0])/4)
        for coords,shade,_ in pending:
            p=[(x-lo+80,y-miny+116,z,u,v) for x,y,z,u,v in coords]
            for indices in ((0,1,2),(0,2,3)):
                triangle(pixels,depth,[p[i] for i in indices],shade,.42 if transparent else 1,not transparent)
    im=Image.fromarray(pixels).resize((width//2,height//2),Image.Resampling.LANCZOS);d=ImageDraw.Draw(im)
    d.text((15,12),'ЧЕРНОВИК ГЕОМЕТРИИ · НЕ СКРИНШОТ ИЗ ИГРЫ',fill='#2e3d43',font=font)
    out=R/(name+'.png');im.save(out,optimize=True);print(out, im.size)
render('model_exterior_draft',['loco','coach','coach_glass','left_back','left_front','right_back','right_front'],[0,382,382,382,382,382,382],1.5)
render('model_interior_draft',['coach','interior','lights'],[0,0,0],4.0,True)
render('model_vestibule_draft',['coach','interior','lights','left_back','right_back'],[0,0,0,0,0],5.0,True,(-181,-141))
