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
                if z==0 and 51<=x<=59 and y<=4: continue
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
                if (x==19 and z==50 or x==91 and z==30) and y<=2: continue
                put(x,y,z,'partition')
    # Registration desks, low feeder belts and blank screens.
    for name,p in belts.counters.items():
        x,y,z=p
        put(x-1,1,z,'desk');put(x-1,2,z,'desk');put(x-1,3,z,'monitor')
    # Install symbolic conveyor segments; no actual items/transport here.
    # Remove the floor only under the downward route so it can pass below it.
    for (x,y,z),node in belts.segments.items():
        if y<=0: plan.pop((x,0,z),None)
        if y==-5: put(x,-6,z,'basement_floor')
        put(x,y,z,'baggage_'+node.role)
    # Hanging signs above the two islands; intentionally blank.
    for z in (25,45):
        for x in range(23,83): put(x,7,z,'sign_panel')
    # Security area: three separate inspection belts and passenger arches.
    for x in (35,49,63):
        for z in range(62,68): put(x,1,z,'security_belt')
        for y in (1,2,3):
            put(x-1,y,65,'scanner');put(x+1,y,65,'scanner')
        put(x,3,65,'scanner')
        for y in (1,2,3):put(x+5,y,65,'detector')
        put(x+6,3,65,'detector');put(x+7,3,65,'detector')
    # Waiting area and five gate openings along the far glass wall.
    for z in (73,79):
        for x0 in (26,40,54,68,82):
            for x in range(x0,x0+5): put(x,1,z,'seat')
    for c in (34,46,58,70,82):
        for x in range(c-2,c+3): put(x,5,87,'gate_sign')
    # Separate arrivals hall: two closed-looking decorative carousels.
    for z0 in (25,40):
        for x in range(3,15):
            for z in range(z0,z0+7):
                if x in (3,14) or z in (z0,z0+6):put(x,1,z,'claim_belt')
    # Lights and modest landside street furniture, clear of entrances.
    for x in (12,32,52,72,92):
        for z in (12,38,60,84): put(x,10,z,'light')
    fill(0,110,0,0,-10,-1,'pavement')
    for x in (8,24,76,92):
        for dx in range(4):put(x+dx,1,-4,'seat')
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
    for target in [(55,0),(30,62),(34,88),(46,88),(58,88),(70,88),(82,88),(10,14)]:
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
         'dimensions':'x=0..110, z=-10..88, y=-7..18',
         'blocks':[[*k,v] for k,v in sorted(p.items())],
         'conveyor_connections':[]}
    # Keep the route graph explicit; this is not a placeable block palette.
    out['conveyor_connections']=[{'at':list(k),'next':list(v.next) if v.next else None,'role':v.role,'row':v.row} for k,v in sorted(layout.segments.items())]
    if len(sys.argv)!=2: raise SystemExit('Usage: airport_blueprint.py output.json')
    Path(sys.argv[1]).write_text(json.dumps(out,separators=(',',':'))+'\n')
    print(f'{len(p)} symbolic blocks; {len(layout.counters)} counter routes; {len(layout.segments)} conveyor segments')
