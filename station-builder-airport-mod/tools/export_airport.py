#!/usr/bin/env python3
"""Convert our work-in-progress symbolic geometry to explicit game blockstates."""
import json
from pathlib import Path
from airport_blueprint import generate

blocks, layout = generate()
material = {
 'floor':'smooth_quartz','basement_floor':'polished_andesite','basement_wall':'light_gray_concrete',
 'frame':'white_concrete','glass':'light_blue_stained_glass','roof_frame':'white_concrete',
 'roof_glass':'glass','roof':'light_gray_concrete','partition':'light_gray_concrete',
 'desk':'white_concrete','monitor':'black_concrete','sign_panel':'black_concrete',
 'scanner':'light_gray_concrete','security_belt':'black_concrete','detector':'polished_andesite',
 'seat':'blue_concrete','gate_sign':'black_concrete','claim_belt':'black_concrete',
 'light':'sea_lantern','pavement':'smooth_stone','service_stair':'smooth_stone',
 'tile_accent':'light_gray_concrete','queue_post':'iron_bars','planter':'stone_bricks',
 'plant':'azalea_leaves[persistent=true]','road':'gray_concrete','road_mark':'white_concrete',
 'canopy':'light_gray_concrete','letter':'white_concrete','trunk':'oak_log',
 'leaf':'oak_leaves[persistent=true]','lamp_post':'stone_brick_wall',
 'warehouse_shelf':'iron_block','warehouse_crate':'barrel[facing=up,open=false]',
 'desk_trim':'light_gray_concrete','security_glass':'light_blue_stained_glass',
 'security_curtain':'black_stained_glass','apron':'gray_concrete','gate_floor':'smooth_quartz',
 'apron_mark':'white_concrete','cafe_table':'spruce_planks','facade_band':'cyan_concrete',
 'facade_dark':'black_concrete','airport_name':'blue_concrete',
}
palette=[]; indices={}; out=[]
for pos, symbolic in sorted(blocks.items()):
    if symbolic.startswith('arrival_'):
        state='airport_baggage:belt[facing='+symbolic.removeprefix('arrival_')+']'
    elif symbolic.startswith('baggage_'):
        node=layout.segments[pos]
        if node.role=='storage':
            state='minecraft:chest[facing=north,type=single,waterlogged=false]'
        else:
            dx,dy,dz=(node.next[i]-pos[i] for i in range(3))
            facing={(1,0):'east',(-1,0):'west',(0,1):'south',(0,-1):'north'}[(dx,dz)]
            # Only a ramp block is allowed to transfer one level down.
            assert dy in (0,-1) and (dy==-1)==(node.role=='slope'), (pos,node)
            kind={'curtain':'curtain_belt','slope':'slope'}.get(node.role,'belt')
            state=f'airport_baggage:{kind}[facing={facing}]'
    else:
        state='minecraft:'+material[symbolic]
    if state not in indices: indices[state]=len(palette);palette.append(state)
    out.append([*pos,indices[state]])
dest=Path(__file__).resolve().parents[1]/'src/main/resources/assets/station_builder/blueprints/airport.json'
dest.write_text(json.dumps({'palette':palette,'blocks':out},separators=(',',':'))+'\n')
print(len(out),'blocks,',len(palette),'states')
