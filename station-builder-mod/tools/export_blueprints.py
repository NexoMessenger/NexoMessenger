#!/usr/bin/env python3
"""Export our approved original block prototypes into compact mod resources.
Symbolic prototype colours become explicit Minecraft blockstates; no reference photos are included.
"""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
SRC=ROOT/'building-builder-design'; DEST=ROOT/'station-builder-mod/src/main/resources/assets/station_builder/blueprints'
leaf='oak_leaves[distance=1,persistent=true,waterlogged=false]'
S={
'floor':'smooth_stone','wall':'smooth_sandstone','base':'gray_concrete','glass':'gray_stained_glass','roof':'gray_concrete','trim':'smooth_quartz','light':'sea_lantern','edge':'smooth_sandstone','canopy':'light_gray_concrete','post':'brown_concrete','wood':'spruce_planks','leaf':leaf,'tile_dark':'brown_terracotta','tile_light':'smooth_sandstone','asphalt':'gray_concrete','mark':'white_concrete','soil':'dirt','trunk':'oak_log','leaf_light':leaf,'shelter_glass':'light_gray_stained_glass'}
M={'tile':'smooth_quartz','floor':'smooth_stone','white':'white_concrete','red':'red_concrete','dark':'gray_concrete','blue_glass':'light_blue_stained_glass','wood':'oak_planks','shelf':'bookshelf','light':'sea_lantern','leaf':leaf,'leaf_light':leaf,'planter':'gray_concrete','railing':'light_gray_stained_glass','stair':'smooth_quartz','roof':'light_gray_concrete','parking':'gray_concrete','asphalt':'gray_concrete','mark':'white_concrete','trunk':'oak_log','post':'gray_concrete','seat':'orange_terracotta','accent':'cyan_concrete','kitchen':'polished_andesite','ad_frame':'red_concrete','ad_background':'gray_concrete','ad_letter':'smooth_sandstone','shop_coral':'pink_concrete','shop_blue':'light_blue_concrete','shop_mint':'light_blue_terracotta','shop_ochre':'yellow_terracotta','shop_lilac':'magenta_terracotta','shop_green':'lime_terracotta'}
F={'floor':'smooth_stone','tile':'polished_andesite','road':'gray_concrete','mark':'white_concrete','brick':'bricks','brick_dark':'brown_terracotta','base':'gray_concrete','window':'light_blue_stained_glass','frame':'white_concrete','roof':'light_gray_concrete','light':'sea_lantern','lane':'yellow_concrete','crate':'spruce_planks','wood':'oak_planks','lathe_south':'samosbor_locksmith:lathe[facing=south]','terminal_south':'samosbor_locksmith:terminal[facing=south]','intake_south':'samosbor_locksmith:intake[facing=south]','conveyor_south':'samosbor_locksmith:conveyor[facing=south]','storage_chest':'chest[facing=north,type=single,waterlogged=false]' ,'post':'gray_concrete','planter':'stone_bricks','trunk':'oak_log','leaf':leaf,'yard':'polished_andesite','pipe':'iron_block'}
for name,src,mapping in [('green','tower-plan/green_tower_blueprint_v12.json',None),('terminal','terminal-plan/proposed-blocks.json',S),('mall','mall-plan/mall-blueprint.json',M),('factory','factory-plan/factory-blueprint.json',F)]:
 blocks=json.loads((SRC/src).read_text())['blocks']; assert len(blocks)==len({tuple(b[:3]) for b in blocks})
 if name=='factory':
  # Move the office terminal to the connected line in the central workshop.
  # A straight, southbound belt reaches a chest inside the rear warehouse.
  lookup={(x,y,z):m for x,y,z,m in blocks}
  assert lookup.pop((9,1,3))=='terminal_south'
  additions={(48,1,4):'terminal_south',(49,1,4):'intake_south',(49,1,50):'storage_chest'}
  additions.update({(49,1,z):'conveyor_south' for z in range(5,50)})
  assert not (lookup.keys() & additions.keys()), 'New conveyor must not overwrite approved blocks'
  lookup.update(additions)
  # Confirm routes to all 24 lathes, warehouse and the new terminal.
  from collections import deque
  def walk(x,z):return (x,0,z) in lookup and (x,1,z) not in lookup and (x,2,z) not in lookup
  seen={(36,-3)}; queue=deque(seen)
  while queue:
   x,z=queue.popleft()
   for n in ((x+1,z),(x-1,z),(x,z+1),(x,z-1)):
    if n not in seen and walk(*n):seen.add(n);queue.append(n)
  assert all((x,z+1) in seen for z in (16,24,32) for x in (19,25,31,37,46,52,58,64))
  assert all(p in seen for p in ((48,5),(50,50),(20,42),(8,25),(46,53)))
  blocks=[[x,y,z,m] for (x,y,z),m in sorted(lookup.items())]
 palette=[]; index={};data=[]
 for x,y,z,m in blocks:
  state=mapping[m] if mapping is not None else m
  if state.startswith('azalea_leaves'):state='azalea_leaves[persistent=true]'
  if ':' not in state.split('[')[0]:state='minecraft:'+state
  if state not in index:index[state]=len(palette);palette.append(state)
  data.append([x,y,z,index[state]])
 output={'palette':palette,'blocks':data}
 (DEST/f'{name}.json').write_text(json.dumps(output,separators=(',',':'))+'\n')
 print(name,len(data),'blocks,',len(palette),'states')
