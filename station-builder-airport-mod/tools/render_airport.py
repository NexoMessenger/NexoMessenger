#!/usr/bin/env python3
"""Static block-diagram rendering of the current draft, not a Minecraft screenshot."""
from airport_blueprint import generate
from PIL import Image, ImageDraw, ImageFont
import math
from pathlib import Path
plan,layout=generate()
colors={'floor':'#e5e6df','basement_floor':'#8f989a','basement_wall':'#a5aeb2','frame':'#f2f4ee',
'glass':'#6a99a8','roof_frame':'#e9ece9','roof_glass':'#88b5bf','roof':'#c1cdcc','partition':'#bcc7c7',
'desk':'#e9ede8','monitor':'#263740','sign_panel':'#202f36','scanner':'#b8c8cb','security_belt':'#30393d',
'detector':'#9caaaa','seat':'#315b81','gate_sign':'#283a43','claim_belt':'#2d363e','light':'#ffffd8',
'pavement':'#abbabe','service_stair':'#98a4a4','tile_accent':'#b9c3c4','queue_post':'#7b8f94','planter':'#798b8b','plant':'#579064','road':'#545d66','road_mark':'#f5f4ea','canopy':'#ced7d6','letter':'#f8f8f0','trunk':'#806449','leaf':'#609467','lamp_post':'#788a90','warehouse_shelf':'#9dabad','warehouse_crate':'#855f41','baggage_storage':'#795139','baggage_slope':'#2c3135',
'arrival_north':'#2d363e','arrival_south':'#2d363e','arrival_east':'#2d363e','arrival_west':'#2d363e','desk_trim':'#bdcbd0','security_glass':'#94c8d7','security_curtain':'#394a53','apron':'#707c82','gate_floor':'#d9e1de','apron_mark':'#f7f4e9','cafe_table':'#987151','facade_band':'#396c7d','facade_dark':'#293f4a','airport_name':'#294c7a','baggage_curtain':'#303639','baggage_basement':'#292f36','baggage_collector':'#262d35','baggage_feeder':'#303840'}
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def render(blocks,path,title):
 scale=8; az=math.radians(33); elev=math.radians(28)
 def proj(x,y,z):return ((math.cos(az)*x+math.sin(az)*z)*scale,((math.sin(az)*x-math.cos(az)*z)*math.sin(elev)-math.cos(elev)*y)*scale)
 def depth(x,y,z):return math.cos(elev)*(math.sin(az)*x-math.cos(az)*z)+math.sin(elev)*y
 faces=[]
 for (x,y,z),mat in blocks.items():
  for (dx,dy,dz),vs,shade in [((0,1,0),[(x,y+1,z),(x+1,y+1,z),(x+1,y+1,z+1),(x,y+1,z+1)],1.0),((0,0,-1),[(x,y,z),(x+1,y,z),(x+1,y+1,z),(x,y+1,z)],.83),((1,0,0),[(x+1,y,z),(x+1,y,z+1),(x+1,y+1,z+1),(x+1,y+1,z)],.73)]:
   if (x+dx,y+dy,z+dz) in blocks:continue
   h=colors[mat];c=tuple(min(255,int(int(h[i:i+2],16)*shade)) for i in (1,3,5))
   faces.append((sum(depth(*v) for v in vs)/4,[proj(*v) for v in vs],c))
 xs=[v[0] for _,pts,_ in faces for v in pts];ys=[v[1] for _,pts,_ in faces for v in pts];ox=35-min(xs);oy=75-min(ys)
 im=Image.new('RGB',(int(max(xs)-min(xs)+70),int(max(ys)-min(ys)+130)),'#dce8ed');d=ImageDraw.Draw(im)
 for _,pts,c in sorted(faces,key=lambda f:f[0]):d.polygon([(round(x+ox),round(y+oy)) for x,y in pts],fill=c)
 d.text((20,12),title,font=ImageFont.truetype(font,21),fill='#26383a')
 d.text((20,43),'Предварительная блочная схема, не скриншот Minecraft',font=ImageFont.truetype(font,15),fill='#35474a')
 im.save(path,optimize=True)
out=Path('design-previews/airport');out.mkdir(parents=True,exist_ok=True)
render({p:m for p,m in plan.items() if p[1]>=0},out/'block-exterior-draft.png','Аэропорт: рабочий блочный черновик')
render({p:m for p,m in plan.items() if 0<=p[1]<=7 and not(p[2]==0 and p[1]>0) and m!='sign_panel'},out/'block-interior-draft.png','Аэропорт: план зала со снятой крышей')
# Remove the two near walls to expose the warehouse without pretending to be
# an in-game screenshot. Belt shapes are schematic full-block markers.
render({p:m for p,m in plan.items() if p[1]<0 and not (p[1]>-7 and (p[2]==18 or p[0]==105))},out/'block-basement-draft.png','Аэропорт: разрез подземного багажного склада')
