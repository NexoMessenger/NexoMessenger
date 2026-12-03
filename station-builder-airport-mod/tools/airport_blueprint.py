#!/usr/bin/env python3
"""Draft airport structure generator; not registered with the Minecraft mod.

Symbolic output is deliberately not a Forge blueprint: conveyor_* are design
placeholders until real blocks, state rotation and safe placement exist.
Run `python3 station-builder-mod/tools/airport_blueprint.py out.json`.
"""
from collections import deque
from pathlib import Path
import json
import math
import sys
from airport_routing import design, validate


def generate():
    plan = {}; belts=design(); validate(belts)
    def put(x,y,z,mat): plan[(x,y,z)] = mat
    def fill(x1,x2,y1,y2,z1,z2,mat):
        for x in range(x1,x2+1):
            for y in range(y1,y2+1):
                for z in range(z1,z2+1): put(x,y,z,mat)
    # Wide concourse with an underground warehouse; y=0 is the main floor.
    fill(0,110,0,0,0,88,'floor')
    for x in range(1,110):
        for z in range(1,88):
            if x%12==0 or z%12==0: put(x,0,z,'tile_accent')
    fill(5,105,-7,-7,18,58,'basement_floor')
    for y in range(-6,0):
        for x in range(5,106):
            for z in (18,58): put(x,y,z,'basement_wall')
        for z in range(18,59):
            for x in (5,105): put(x,y,z,'basement_wall')
    # Service staircase: descends from the passenger level to the basement.
    # The future constructor must require excavation of the whole basement;
    # the existing placement code does not remove terrain or clear cavities.
    for z in range(57,69):
        stair_y=-min(6,(68-z)//2)
        for x in range(99,102):
            for y in range(stair_y, 3): plan.pop((x,y,z),None)
            put(x,stair_y,z,'service_stair')
    # Window-wall terminal, deep frontage and gently arched roof.
    for y in range(1,13):
        for x in range(111):
            for z in (0,88):
                if z==0 and (51<=x<=59 or 12<=x<=15 or 95<=x<=98) and y<=4: continue
                if z==88 and any(abs(x-c)<=1 for c in (34,46,58,70,82)) and y<=4: continue
                put(x,y,z,'frame' if x%20 in (0,1) or y in (1,12) else 'glass')
        for z in range(1,88):
            for x in (0,110): put(x,y,z,'frame' if z%18 in (0,1) or y in (1,12) else 'glass')
    for x in range(111):
        for z in range(89):
            # Barrel roof rises towards its midline, stepped in cubic blocks.
            rise=round(6*math.sqrt(max(0,1-((z-44)/44)**2)))
            put(x,12+rise,z,'roof_frame' if x%20 in (0,1) else ('roof_glass' if 26<=z<=62 else 'roof'))
    # Two narrow partitions: openings for passengers and the baggage curtains.
    for x in (19,91):
        for z in range(8,61):
            for y in range(1,6):
                if 14<=z<=17 or 54<=z<=56: continue
                # Walkways around the ends of each check-in island. Keep
                # the wall cell containing each curtain as an actual opening.
                if (27<=z<=33 or 47<=z<=53) and y<=3 and not ((x==19 and z==50) or (x==91 and z==30)): continue
                if (x==19 and z==50 or x==91 and z==30) and y<=2: continue
                put(x,y,z,'partition')
    # Registration desks, low feeder belts and blank screens.
    for name,p in belts.counters.items():
        x,y,z=p
        put(x-1,1,z,'desk');put(x-1,2,z,'desk');put(x-1,3,z,'monitor')
        # A substantial white customer counter beside each low feeder belt.
        for zz in range(z-1,z+2):
            put(x-2,1,zz,'desk')
        put(x-2,2,z,'desk')
        put(x-1,1,z+1,'desk_trim')
    # Install symbolic conveyor segments; no actual items/transport here.
    # Remove the floor only under the downward route so it can pass below it.
    for (x,y,z),node in belts.segments.items():
        if y<=0: plan.pop((x,0,z),None)
        if y==-5: put(x,-6,z,'basement_floor')
        put(x,y,z,'baggage_'+node.role)
    # Underground warehouse shelving, pallets and lighting.  None intersects
    # the conveyors at z=30/50, the chest exits, or the service staircase.
    for x in (25,45,65,85):
        for z in (21,54):
            for dx in range(5):
                put(x+dx,-6,z,'warehouse_shelf')
                put(x+dx,-3,z,'warehouse_shelf')
                if dx%2==0:put(x+dx,-5,z,'warehouse_crate')
    for x in (12,30,50,70,90,103):
        for z in (22,38,55):put(x,-1,z,'light')
    # Hanging signs above the two islands; intentionally blank.
    for z in (25,45):
        for x in range(23,83): put(x,7,z,'sign_panel')
    # Security partition with six open passages, one scanner and one
    # passenger arch per lane. It is architecture, not working inspection.
    for x in range(20,91):
        for y in range(1,6):
            is_passage=any(a<=x<=b for a,b in ((34,36),(40,42),(48,50),(54,56),(62,64),(68,70)))
            if is_passage and y<=3: continue
            put(x,y,60,'security_glass' if y in (2,3,4) else 'frame')
    for x in (35,49,63):
        for z in range(62,68): put(x,1,z,'security_belt')
        for z in (64,65,66):
            for y in (1,2,3):
                put(x-1,y,z,'scanner');put(x+1,y,z,'scanner')
            put(x,3,z,'scanner')
        # Hanging strips are decorative. They are above, not across, the belt.
        put(x,2,64,'security_curtain');put(x,2,66,'security_curtain')
        for y in (1,2,3):put(x+5,y,65,'detector')
        put(x+6,3,65,'detector');put(x+7,3,65,'detector')
        for z in (61,62,63,64,66,67,68):
            put(x+9,1,z,'queue_post')
    # Waiting area and five gate openings along the far glass wall.
    for z in (73,79):
        for x0 in (26,40,54,68,82):
            for x in range(x0,x0+5): put(x,1,z,'seat')
    for c in (34,46,58,70,82):
        for x in range(c-2,c+3): put(x,5,87,'gate_sign')
    # Two independently directed closed-loop baggage-claim carousels.  They
    # are separate from outgoing check-in; bags are loaded by hand for now.
    for z0 in (25,40):
        for x in range(3,14): put(x,1,z0,'arrival_east')
        for z in range(z0,z0+6): put(14,1,z,'arrival_south')
        for x in range(4,15): put(x,1,z0+6,'arrival_west')
        for z in range(z0+1,z0+7): put(3,1,z,'arrival_north')
    # Covered gate corridors extend from the five real wall openings, out to
    # a paved apron. These are walkable exits, not aircraft or teleporters.
    fill(0,110,0,0,89,115,'apron')
    for c in (34,46,58,70,82):
        for z in range(89,107):
            for x in range(c-2,c+3): put(x,0,z,'gate_floor')
            for x in (c-2,c+2):
                for y in range(1,6): put(x,y,z,'frame' if z%5==0 or y==5 else 'security_glass')
            for x in range(c-2,c+3):put(x,6,z,'canopy')
        for x in range(c-2,c+3):
            for y in range(1,6):
                if c-1<=x<=c+1 and y<=3:continue
                put(x,y,107,'frame')
            put(x,6,107,'canopy')
        for x in range(c-2,c+3):put(x,8,99,'gate_sign')
    for c in (34,46,58,70,82):
        for z in (110,112,114):
            for x in range(c-1,c+2):put(x,0,z,'apron_mark')
    for x in (11,23,93,105):
        for y in range(1,6):put(x,y,110,'lamp_post')
        put(x,6,110,'light')
    # Arrival hall benches and information stands, kept off the carousels.
    for z in (20,49):
        for x in range(5,11):put(x,1,z,'seat')
    for z in (23,38,52):
        put(16,1,z,'desk');put(16,2,z,'monitor')
    # Small food counter and seating, in the landside side hall. All signs,
    # food and tills are architectural, not trading interfaces.
    for z in range(8,24):
        for y in range(1,5):
            if 14<=z<=17 and y<=3:continue
            put(94,y,z,'frame' if z in (8,23) else 'security_glass')
    for x in range(95,108):
        put(x,1,20,'desk_trim');put(x,2,20,'desk')
    for x in (97,101,105):
        put(x,1,12,'cafe_table')
        put(x,1,10,'seat');put(x,1,14,'seat')
    for x in range(96,107):put(x,5,20,'sign_panel')
    # Two simple washroom cubicles with a common entrance from the side hall.
    for z in range(35,50):
        for y in range(1,5):
            if 39<=z<=41 and y<=3:continue
            put(94,y,z,'frame')
            put(108,y,z,'frame')
    for x in range(94,109):
        for y in range(1,5):
            put(x,y,35,'frame');put(x,y,49,'frame')
    for z in range(43,49):
        for y in range(1,4):put(101,y,z,'partition')
    for x in (97,104):
        put(x,1,47,'desk');put(x,2,47,'light')
    # Ceiling and small wall lamps.
    for x in (12,32,52,72,92):
        for z in (12,38,60,84): put(x,10,z,'light')
    for x in (5,18,92,105):
        for z in (8,36,63,83): put(x,5,z,'light')
    # Waiting area furnishings and check-in queue markers: wide circulation
    # between groups; none is placed on a belt or directly in a doorway.
    for z in (8,13):
        for x0 in (26,38,68,80):
            for x in range(x0,x0+5):put(x,1,z,'seat')
    for z in (21,41):
        for x in (24,34,44,54,64,74,84):
            put(x,1,z,'queue_post');put(x,2,z,'queue_post')
    for x,z in ((23,18),(87,18),(23,57),(87,57),(9,9),(101,9)):
        put(x,1,z,'planter');put(x,2,z,'plant')
    # Low front plaza, access road and marked pedestrian crossing.
    fill(0,110,0,0,-26,-1,'pavement')
    fill(0,110,0,0,-26,-18,'road')
    for x in range(5,106,12):
        for xx in range(x,x+5):put(xx,0,-23,'road_mark')
    for z in (-25,-23,-21,-19,-17):
        for x in range(52,59):put(x,0,z,'road_mark')
    # Side entrance canopies, facade bands and a projecting main canopy.
    for x in range(1,110):
        for y in (6,11):put(x,y,0,'facade_band')
    for xa,xb in ((9,18),(92,101)):
        for x in range(xa,xb+1):
            for z in range(-4,0):put(x,5,z,'canopy')
        for x in (xa,xb):
            for y in range(1,5):put(x,y,-4,'frame')
            put(x,5,-4,'light')
    # Sweeping dark arches over the large front glass bays, echoing the
    # reference terminal's curved facade. The middle name panel remains clear.
    for centre in (10,30,50,70,90):
        for x in range(centre-10,centre+11):
            if not 0<=x<=110 or 36<=x<=74:continue
            y=6+round(4*math.sqrt(max(0,1-((x-centre)/10)**2)))
            put(x,y,-1,'facade_dark');put(x,y+1,-1,'facade_dark')
    # A shallow roof at the main entrance and dark name panel.
    fill(47,63,6,6,-6,-1,'canopy')
    for x in (47,63):
        for y in range(1,6):put(x,y,-6,'frame')
        put(x,6,-6,'light')
    fill(36,74,7,12,-1,-1,'sign_panel')
    letters={
      'А':('010','101','111','101','101'), 'Э':('110','001','011','001','110'),
      'Р':('110','101','110','100','100'), 'О':('111','101','101','101','111'),
      'П':('111','101','101','101','101'), 'Т':('111','010','010','010','010')}
    for i,ch in enumerate('АЭРОПОРТ'):
        for row,line in enumerate(letters[ch]):
            for col,digit in enumerate(line):
                if digit=='1':put(39+i*4+col,11-row,-2,'letter')
    # Free-standing place name on the roofline, made of ordinary blocks;
    # this is not the airport's trademark graphic or copied texture.
    roofletters={'Д':('011','101','101','111','101'), 'О':('111','101','101','101','111'),
                 'М':('101','111','111','101','101'), 'Е':('111','100','110','100','111'),
                 'В':('110','101','110','101','110')}
    for i,ch in enumerate('ДОМОДЕДОВО'):
        for row,line in enumerate(roofletters[ch]):
            for col,digit in enumerate(line):
                if digit=='1':put(35+i*4+col,17-row,0,'airport_name')
    # Trees, benches, lamps and a simple taxi / bus lay-by along the frontage.
    for x,z in ((8,-12),(30,-12),(80,-12),(102,-12)):
        put(x,1,z,'planter')
        for y in range(2,5):put(x,y,z,'trunk')
        for dx in (-1,0,1):
            for dz in (-1,0,1):
                for y in (5,6):put(x+dx,y,z+dz,'leaf')
        put(x,7,z,'leaf')
    for x in (14,32,74,92):
        for dx in range(4):put(x+dx,1,-5,'seat')
    for x in (4,24,44,66,86,106):
        for y in range(1,5):put(x,y,-16,'lamp_post')
        put(x,5,-16,'light')
    for x in range(4,15):
        for z in range(-16,-12):put(x,4,z,'canopy')
    for x in (4,14):
        for y in range(1,4):put(x,y,-16,'lamp_post')
    # Every carousel has a closed directed ring and no dead end.
    for z0 in (25,40):
        pos=(3,1,z0); start=pos; seen=set()
        delta={'arrival_east':(1,0),'arrival_west':(-1,0),'arrival_north':(0,-1),'arrival_south':(0,1)}
        while pos not in seen:
            seen.add(pos);dx,dz=delta[plan[pos]];pos=(pos[0]+dx,pos[1],pos[2]+dz)
        assert pos==start and len(seen)==34, ('carousel topology',z0,len(seen))
    # Validate each planned belt is present at the intended location.
    for p,node in belts.segments.items():
        assert plan[p]=='baggage_'+node.role, (p,plan.get(p),node)
    # Pedestrian passage from front entrance to security and all five gates.
    def walk(x,z):
        return (x,0,z) in plan and (x,1,z) not in plan and (x,2,z) not in plan
    start=(55,1); assert walk(*start)
    seen={start};todo=deque([start])
    while todo:
        x,z=todo.popleft()
        for p in ((x+1,z),(x-1,z),(x,z+1),(x,z-1)):
            if p not in seen and walk(*p):seen.add(p);todo.append(p)
    destinations=[(55,0),(30,62),(34,88),(46,88),(58,88),(70,88),(82,88),(10,14),(2,28),(16,28)]
    destinations += [(x,z-5) for z in (30,50) for x in (27,37,47,57,67,77)]
    destinations += [(x+6,65) for x in (35,49,63)]
    destinations += [(x,110) for x in (34,46,58,70,82)]
    destinations += [(95,15),(95,40)]
    for target in destinations:
        assert target in seen, ('blocked pedestrian route',target)
    # Headroom and traversable staircase steps, including the final warehouse floor.
    for z in range(57,69):
        y=-min(6,(68-z)//2)
        assert plan[(100,y,z)]=='service_stair'
        assert (100,y+1,z) not in plan and (100,y+2,z) not in plan, ('blocked stair',z)
    assert plan[(100,-7,56)]=='basement_floor' and (100,-6,56) not in plan
    return plan, belts

if __name__=='__main__':
    p,layout=generate()
    out={'status':'draft symbolic only; not an installable mod or Minecraft schematic',
         'description':'Low belts, two registration rows, approximate terminal and basement.',
         'dimensions':'x=0..110, z=-26..115, y=-7..18',
         'blocks':[[*k,v] for k,v in sorted(p.items())],
         'conveyor_connections':[]}
    # Keep the route graph explicit; this is not a placeable block palette.
    out['conveyor_connections']=[{'at':list(k),'next':list(v.next) if v.next else None,'role':v.role,'row':v.row} for k,v in sorted(layout.segments.items())]
    if len(sys.argv)!=2: raise SystemExit('Usage: airport_blueprint.py output.json')
    Path(sys.argv[1]).write_text(json.dumps(out,separators=(',',':'))+'\n')
    print(f'{len(p)} symbolic blocks; {len(layout.counters)} counter routes; {len(layout.segments)} conveyor segments')
