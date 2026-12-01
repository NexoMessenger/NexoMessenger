#!/usr/bin/env python3
"""Static validation only; this does not launch Minecraft or test MTR rendering."""
import json, struct, sys, zipfile
from pathlib import Path
R=Path(__file__).resolve().parents[1]
P=R/'resourcepack'
def read(path):return json.loads((P/path).read_text(encoding='utf-8'))
pack=read('pack.mcmeta');assert pack['pack']['pack_format']==15
config=read('assets/mtr/mtr_custom_resources.json')['custom_trains']['passexpress']
base=P/'assets/mtr/passexpress'
for field in ['model','model_properties','texture_id']:
 assert config[field].startswith('mtr:passexpress/'),field
assert config['texture_id'].endswith('/passexpress') and not config['texture_id'].endswith('.png')
model=json.loads((base/'passexpress.bbmodel').read_text());props=json.loads((base/'passexpress.json').read_text())
assert props['transport_mode']=='TRAIN' and props['length']==24 and props['width']==2
image=(base/'passexpress.png').read_bytes();assert image[:8]==b'\x89PNG\r\n\x1a\n'
w,h=struct.unpack('>II',image[16:24]);assert (w,h)==(model['resolution']['width'],model['resolution']['height'])==(4096,2048)
items={e['uuid']:e for e in model['elements']};assert len(items)==len(model['elements']) and len(items)>250
all_ids=[];names=set()
for group in model['outliner']:
 assert group['name'] not in names;names.add(group['name'])
 for key in group['children']:assert isinstance(key,str) and key in items;all_ids.append(key)
assert len(all_ids)==len(set(all_ids))==len(items)
assert names=={p['name'] for p in props['parts']}
for e in items.values():
 lo,hi=e['from'],e['to'];assert len(lo)==len(hi)==3
 dx,dy,dz=(hi[i]-lo[i] for i in range(3));assert dx>0 and dy>0 and dz>0
 x,y=e['uv_offset'];assert 0<=x<w and 0<=y<h and x+2*(dx+dz)<=w and y+dz+dy<=h
parts={p['name']:p for p in props['parts']}
assert parts['loco']['whitelisted_cars']=='1' and parts['loco']['blacklisted_cars']=='%1'
assert all(parts[n]['blacklisted_cars']=='1' for n in names if n!='loco')
assert {parts[n]['door_offset'] for n in ('left_back','left_front','right_back','right_front')}=={'LEFT_POSITIVE','LEFT_NEGATIVE','RIGHT_POSITIVE','RIGHT_NEGATIVE'}
assert parts['coach_glass']['stage']=='INTERIOR_TRANSLUCENT'
for part in parts.values():assert part['positions']==[[0,0]]
if len(sys.argv)>1:
 with zipfile.ZipFile(sys.argv[1]) as z:
  assert z.testzip() is None
  assert set(z.namelist())=={str(p.relative_to(P)).replace('\\','/') for p in P.rglob('*') if p.is_file()}
print(f'Static checks passed: {len(items)} cuboids; PNG, parts and MTR paths match. Minecraft not launched.')
