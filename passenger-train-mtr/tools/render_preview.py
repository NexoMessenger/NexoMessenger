#!/usr/bin/env python3
"""Render an honest static geometry preview, not a Minecraft screenshot."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
R=Path(__file__).resolve().parents[1]
m=json.loads((R/'resourcepack/assets/mtr/passexpress/passexpress.bbmodel').read_text())
groups={g['name']:set(g['children']) for g in m['outliner']}
palette=[(193,200,202),(113,126,133),(202,42,44),(150,35,37),(233,236,230),(205,195,167),(231,224,202),(31,65,128),(111,113,108),(125,162,178),(28,35,39),(255,247,203),(62,67,68),(163,145,115),(154,165,166),(174,184,184)]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',21)
faces=[([0,1,2,3],.75),([4,5,6,7],.82),([0,1,5,4],.82),([3,2,6,7],1.06),([0,3,7,4],.88),([1,2,6,5],.92)]
def render(name,groupnames,az_offsets,scale=1.7,interior=False):
 entries=[]
 for group,offset in zip(groupnames,az_offsets):
  for e in m['elements']:
   if e['uuid'] not in groups.get(group,set()):continue
   x0,y0,z0=e['from'];x1,y1,z1=e['to'];z0+=offset;z1+=offset
   pts=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
   idx=(e['uv_offset'][1]//512)*4+(e['uv_offset'][0]//1024);base=palette[idx]
   for ns,shade in faces:
    p=[pts[i] for i in ns]; depth=sum(4.8*x+.3*y-6*z for x,y,z in p)/4
    coords=[(scale*(1.6*z+2*x),scale*(.5*x-3*y+.25*z)) for x,y,z in p]
    entries.append((depth,coords,tuple(min(255,int(v*shade)) for v in base)))
 xs=[a for _,cs,_ in entries for a,b in cs];ys=[b for _,cs,_ in entries for a,b in cs]
 lo,hi,miny,maxy=min(xs),max(xs),min(ys),max(ys)
 im=Image.new('RGB',(round(hi-lo)+80,round(maxy-miny)+115),'#e5e9e8');d=ImageDraw.Draw(im)
 for _,points,color in sorted(entries,key=lambda x:x[0]):
  q=[(round(x-lo+40),round(y-miny+58)) for x,y in points]
  d.polygon(q,fill=color)
 d.text((15,12),'ЧЕРНОВИК ГЕОМЕТРИИ · НЕ СКРИНШОТ ИЗ ИГРЫ',fill='#2e3d43',font=font)
 out=R/(name+'.png');im.save(out,optimize=True);print(out, im.size)
render('model_exterior_draft',['loco','coach','left_back','left_front','right_back','right_front'],[0,382,382,382,382,382],1.5)
render('model_interior_draft',['interior','lights'],[0,0],2.2,True)
