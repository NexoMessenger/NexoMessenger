#!/usr/bin/env python3
"""Visual design for a possible next airport revision. No mod is changed.

Derived from the existing block coordinates. Extra symbols indicate future
low belt blocks or vanilla slabs, not an installed Minecraft blueprint.
"""
from pathlib import Path
from collections import deque
import sys, math
from PIL import Image, ImageDraw, ImageFont
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'station-builder-airport-mod/tools'))
from airport_blueprint import generate

plan, layout=generate()
put=lambda x,y,z,m: plan.__setitem__((x,y,z),m)
# Registration: low edging along every counter belt and matching desks.
for name,(x,y,z) in layout.counters.items():
    for zz in range(z,z+4):
        put(x+1,1,zz,'counter_slab')
    for zz in (z+2,z+3):
        put(x-1,1,zz,'counter_slab')
    # Add a front desk and blue trim beside the first belt tile, not on it.
    put(x-2,2,z+3,'desk');put(x-1,2,z+3,'desk')
    put(x-1,3,z+3,'monitor');put(x-2,1,z+3,'counter_accent')
    # Each desk is reachable from the aisle in front at z-1.
# Security: same positions as the previous hall but real planned belt segments
# replace decorative black concrete. Suitcases can stop at the last segment.
security_positions=[]
for x in (35,49,63):
    for z in range(62,69):
        mat='security_curtain_belt' if z in (64,66) else 'security_live_belt'
        put(x,1,z,mat); security_positions.append((x,1,z))
    # Clear earlier symbolic strips above the belt; the planned belt itself
    # carries volumetric strips, with space for the full-height scanner hood.
    for z in (64,66): plan.pop((x,2,z),None)
    for z in (63,67):
        put(x-2,1,z,'security_slab');put(x-2,2,z,'scanner_display')
    # Complete both sides of the passenger arch; the centre stays open.
    for y in (1,2,3): put(x+7,y,65,'detector')
    for z in (63,64,65,66,67):
        put(x+3,1,z,'security_rail')
    put(x,4,65,'security_lamp')
# Arrival carousels: realistic centre cover and separate manual feed behind a
# wall. Two moving curtained transfer openings feed the existing closed loops.
for z0 in (25,40):
    for x in range(4,14):
        for z in range(z0+1,z0+6): put(x,1,z,'claim_core')
    # Receiving belts enter the loop at (3,1,z0).
    put(1,1,z0,'arrival_feed');put(2,1,z0,'arrival_curtain')
    # Overhead indication panel, suspended from simple framing.
    for x in range(7,11):put(x,5,z0+3,'arrival_board')
    put(7,4,z0+3,'board_lamp');put(10,4,z0+3,'board_lamp')
# Service partition: only the two belt openings have curtains; passengers walk
# around carousels, staff reach the narrow loading strip via a pedestrian door.
for z in range(20,50):
    for y in range(1,5):
        if (21<=z<=23 or 35<=z<=37) and y<=3: continue
        if z in (25,40) and y<=2:continue
        put(2,y,z,'service_wall')
# Confirm no outgoing registration segment has been touched.
for pos,node in layout.segments.items():
    assert plan[pos]=='baggage_'+node.role,(pos,plan.get(pos))
# Confirm both arrival loops remain intact and have continuous feeder + curtain.
for z0 in (25,40):
    assert plan[(1,1,z0)]=='arrival_feed' and plan[(2,1,z0)]=='arrival_curtain'
    pos=(3,1,z0); seen=set(); delta={'arrival_east':(1,0),'arrival_south':(0,1),'arrival_west':(-1,0),'arrival_north':(0,-1)}
    while pos not in seen:
        seen.add(pos); dx,dz=delta[plan[pos]];pos=(pos[0]+dx,pos[1],pos[2]+dz)
    assert pos==(3,1,z0) and len(seen)==34
# Walking access to every counter, the scanner input and output, gate corridors,
# arrival carousels, and the loading strip. Treat low belts as obstacles here:
# routes are deliberately found without requiring passengers to walk on belts.
def walk(x,z):return (x,0,z) in plan and (x,1,z) not in plan and (x,2,z) not in plan
start=(55,1); assert walk(*start)
seen={start};q=deque([start])
while q:
    x,z=q.popleft()
    for p in ((x+1,z),(x-1,z),(x,z+1),(x,z-1)):
        if p not in seen and walk(*p):seen.add(p);q.append(p)
targets=[(x,z-5) for z in (30,50) for x in (27,37,47,57,67,77)]
targets += [(x,61) for x in (35,49,63)]
targets += [(x-1,68) for x in (35,49,63)]
targets += [(1,24),(1,39),(16,28),(16,43)]
targets += [(x,110) for x in (34,46,58,70,82)]
for p in targets: assert p in seen,('pedestrian route blocked',p)

# Orthographic voxel previews. Slabs and conveyors are drawn at their real
# intended low heights (not as raised full-height black cubes).
COL={'floor':'#e5e6df','basement_floor':'#8f989a','basement_wall':'#a5aeb2','frame':'#f2f4ee',
'glass':'#6a99a8','roof_frame':'#e9ece9','roof_glass':'#88b5bf','roof':'#c1cdcc','partition':'#bcc7c7',
'desk':'#f2f2ee','monitor':'#263740','sign_panel':'#202f36','scanner':'#cbd4d2','security_belt':'#30393d',
'detector':'#9caaaa','seat':'#315b81','gate_sign':'#283a43','light':'#ffffd8','pavement':'#abbabe','service_stair':'#98a4a4',
'tile_accent':'#b9c3c4','queue_post':'#7b8f94','planter':'#798b8b','plant':'#579064','road':'#545d66','road_mark':'#f5f4ea',
'canopy':'#ced7d6','letter':'#f8f8f0','trunk':'#806449','leaf':'#609467','lamp_post':'#788a90',
'warehouse_shelf':'#9dabad','warehouse_crate':'#855f41','baggage_storage':'#795139','baggage_slope':'#2c3135',
'arrival_north':'#293641','arrival_south':'#293641','arrival_east':'#293641','arrival_west':'#293641',
'baggage_curtain':'#303639','baggage_basement':'#292f36','baggage_collector':'#262d35','baggage_feeder':'#303840',
'desk_trim':'#bdcbd0','security_glass':'#94c8d7','security_curtain':'#394a53','apron':'#707c82','gate_floor':'#d9e1de',
'apron_mark':'#f7f4e9','cafe_table':'#987151','facade_band':'#396c7d','facade_dark':'#293f4a','airport_name':'#294c7a',
'counter_slab':'#aeb9b9','counter_accent':'#426f8c','security_live_belt':'#2b3236','security_curtain_belt':'#34383c',
'security_slab':'#b4bdbd','scanner_display':'#344954','security_rail':'#91a8ad','security_lamp':'#ffffc9',
'claim_core':'#a7b1b1','arrival_feed':'#293641','arrival_curtain':'#293641','arrival_board':'#273d4d',
'board_lamp':'#fcf8ca','service_wall':'#e3e6e2','curtain_z_marker':'#263237','curtain_x_marker':'#263237'}
HEIGHT={m:.25 for m in ['arrival_north','arrival_south','arrival_east','arrival_west','baggage_basement','baggage_collector','baggage_feeder','arrival_feed','arrival_curtain','security_live_belt','security_curtain_belt']}
HEIGHT.update({'counter_slab':.5,'security_slab':.5,'claim_core':.5,'curtain_z_marker':.85,'curtain_x_marker':.85})
WIDTH={'curtain_z_marker':.09,'curtain_x_marker':.045}
DEPTH={'curtain_z_marker':.045,'curtain_x_marker':.09}
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; out=ROOT/'design-previews/airport-detail'
def render(cells,name,title,caption,scale=18,azimuth=35,elevation=33):
 a=math.radians(azimuth);e=math.radians(elevation)
 def proj(x,y,z):return ((math.cos(a)*x+math.sin(a)*z)*scale,((math.sin(a)*x-math.cos(a)*z)*math.sin(e)-math.cos(e)*y)*scale)
 def depth(x,y,z):return math.cos(e)*(math.sin(a)*x-math.cos(a)*z)+math.sin(e)*y
 faces=[]
 for (x,y,z),mat in cells.items():
    h=HEIGHT.get(mat,1);w=WIDTH.get(mat,1);dzsize=DEPTH.get(mat,1)
    for (dx,dy,dz),vs,shade in [((0,1,0),[(x,y+h,z),(x+w,y+h,z),(x+w,y+h,z+dzsize),(x,y+h,z+dzsize)],1.0),((0,0,-1),[(x,y,z),(x+w,y,z),(x+w,y+h,z),(x,y+h,z)],.83),((1,0,0),[(x+w,y,z),(x+w,y,z+dzsize),(x+w,y+h,z+dzsize),(x+w,y+h,z)],.72)]:
        if (x+dx,y+dy,z+dz) in cells and h==1 and w==1 and dzsize==1:continue
        rgb=COL[mat];color=tuple(min(255,int(int(rgb[i:i+2],16)*shade)) for i in (1,3,5))
        faces.append((sum(depth(*v) for v in vs)/4,[proj(*v) for v in vs],color))
 xs=[v[0] for _,pts,_ in faces for v in pts];ys=[v[1] for _,pts,_ in faces for v in pts]
 ox=40-min(xs);oy=100-min(ys)
 im=Image.new('RGB',(int(max(xs)-min(xs)+80),int(max(ys)-min(ys)+160)),'#e7f0f4');d=ImageDraw.Draw(im)
 for _,pts,c in sorted(faces,key=lambda f:f[0]):d.polygon([(round(x+ox),round(y+oy)) for x,y in pts],fill=c)
 d.text((20,14),title,font=ImageFont.truetype(font,24),fill='#1c3448')
 d.text((20,51),caption,font=ImageFont.truetype(font,16),fill='#415361')
 d.text((20,im.height-30),'Предложение: блочная схема, не скриншот Minecraft',font=ImageFont.truetype(font,15),fill='#415361')
 im.save(out/name,optimize=True)
# Crop off roof and upper signs, leaving relevant existing objects and proposals.
render({(x,y,z):m for (x,y,z),m in plan.items() if 33<=x<=62 and 18<=z<=52 and 0<=y<=5},'checkin.png','Регистрация: фрагмент двух рядов','Низкая лента у каждой стойки; общие линии не подняты',scale=22)
security={(x,y,z):m for (x,y,z),m in plan.items() if 30<=x<=75 and 58<=z<=70 and 0<=y<=5 and not (z==60 and y>0)}
for x in (35,49,63):
    for z in (64,66):
        for i in range(8):security[(x+.08+i*.105,1.25,z+.82)]='curtain_z_marker'
render(security,'security.png','Предполётный досмотр','Три линии; стенка снята для вида, шторки показаны условно',scale=23)
claim={(x,y,z):m for (x,y,z),m in plan.items() if 0<=x<=19 and 18<=z<=50 and 0<=y<=5 and not (y>0 and (x in (0,19) or (x==2 and m=='service_wall')))}
for z in (25,40):
    for i in range(8):claim[(2.82,1.25,z+.08+i*.105)]='curtain_x_marker'
render(claim,'claim.png','Выдача багажа','Два кольца; часть стен снята, шторки показаны условно',scale=23)
print('Detailed draft verified:',len(targets),'accessible positions, 12 baggage routes, 2 closed loops, 3 planned security lanes.')
