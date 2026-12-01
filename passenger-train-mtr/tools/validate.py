#!/usr/bin/env python3
"""Static validation only; this does not launch Minecraft or test MTR rendering."""
import json, struct, sys, zipfile, math
from PIL import Image, ImageStat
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
png_w,png_h=struct.unpack('>II',image[16:24]);assert (png_w,png_h)==(4096,2048)
w,h=model['resolution']['width'],model['resolution']['height']
assert (w,h)==(2048,1024) and (png_w,png_h)==(2*w,2*h)
# Verify the sampled part of each major material is not a single flat colour.
atlas=Image.open(base/'passexpress.png').convert('RGBA')
for i in (0,2,7,8,9):
 x=(i%4)*1024+8;y=(i//4)*512+8
 crop=atlas.crop((x,y,x+128,y+128))
 assert max(ImageStat.Stat(crop.convert('RGB')).stddev)>.4,i
 assert crop.getextrema()[3]==((95,95) if i==9 else (255,255)),i
texture_meta=json.loads((base/'passexpress.png.mcmeta').read_text());assert texture_meta['texture']['blur'] is True
items={e['uuid']:e for e in model['elements']};assert len(items)==len(model['elements']) and len(items)>700
by_name={}
for element in items.values():by_name[element['name']]=by_name.get(element['name'],0)+1
for name in ('front windscreen','wheel rim ring','pillow','upper luggage shelf','entrance step','window glass center',
             'inner vestibule door','vestibule grab bar','mesh pocket upright','underfloor equipment box'):
 assert by_name.get(name,0)>0, name
assert by_name['berth frame']==36 and by_name['side berth frame']==18
assert by_name['burgundy mattress']==36 and by_name['side burgundy mattress']==18
assert by_name['window glass']==18
assert by_name['pantograph base']==2
# Windshields must be outside the opaque body, not buried in the locomotive.
assert all(e['to'][2]<=-181 or e['from'][2]>=181 for e in items.values() if e['name']=='front windscreen')
all_ids=[];names=set()
for group in model['outliner']:
 assert group['name'] not in names;names.add(group['name'])
 for key in group['children']:assert isinstance(key,str) and key in items;all_ids.append(key)
assert len(all_ids)==len(set(all_ids))==len(items)
assert names=={p['name'] for p in props['parts']}
for group in model['outliner']:
 if group['name'] in ('loco','coach'):
  bogies=[items[key] for key in group['children'] if items[key]['name']=='bogie chassis']
  assert len(bogies)==(3 if group['name']=='loco' else 2)
# The aisle is free of solid furnishings through the main nine-bay section.
interior=next(g for g in model['outliner'] if g['name']=='interior')
for key in interior['children']:
 e=items[key];x0,y0,z0=e['from'];x1,y1,z1=e['to']
 assert not (x0<10 and x1>-4 and y0<30 and y1>3 and z0<140 and z1>-140),e['name']
for e in items.values():
 lo,hi=e['from'],e['to'];assert len(lo)==len(hi)==3
 dx,dy,dz=(hi[i]-lo[i] for i in range(3));assert dx>0 and dy>0 and dz>0
 x,y=e['uv_offset'];assert 0<=x<w and 0<=y<h
 assert min(dx,dy,dz)>=0.5  # MTR rounds box dimensions to whole units.
 # Conservative ceil checks cover even the half-unit split geometry.
 assert x+2*(math.ceil(dx)+math.ceil(dz))<=(x//512+1)*512
 assert y+math.ceil(dz)+math.ceil(dy)<=(y//256+1)*256
parts={p['name']:p for p in props['parts']}
assert parts['loco']['whitelisted_cars']=='1' and parts['loco']['blacklisted_cars']=='%1'
assert all(parts[n]['blacklisted_cars']=='1' for n in names if n!='loco')
assert {parts[n]['door_offset'] for n in ('left_back','left_front','right_back','right_front')}=={'LEFT_POSITIVE','LEFT_NEGATIVE','RIGHT_POSITIVE','RIGHT_NEGATIVE'}
assert parts['coach_glass']['stage']=='INTERIOR_TRANSLUCENT'
for part in parts.values():assert part['positions']==[[0,0]]
# Exercise the same filter-strength rules used by the inspected MTR 3.x loader.
def strength(filters, car, total):
 result=0
 for value in filters.split(','):
  if not value:continue
  if value.startswith('%'):
   multiple=int(value[1:])
   if (car+1)%multiple==0:result=2
  elif int(value) in (car+1,car-total):return 3
 return result
def visible(part,car,total):
 return strength(part['blacklisted_cars'],car,total)<=strength(part['whitelisted_cars'],car,total)
for total in (2,3,8):
 for car in range(total):
  assert visible(parts['loco'],car,total)==(car==0)
  assert visible(parts['coach'],car,total)==(car!=0)
  for name in ('left_back','left_front','right_back','right_front'):
   assert visible(parts[name],car,total)==(car!=0)
if len(sys.argv)>1:
 with zipfile.ZipFile(sys.argv[1]) as z:
  assert z.testzip() is None
  files={p.relative_to(P).as_posix():p for p in P.rglob('*') if p.is_file()}
  assert set(z.namelist())==set(files)
  for name,path in files.items():assert z.read(name)==path.read_bytes(),name
print(f'Static checks passed: {len(items)} cuboids; PNG, parts and MTR paths match. Minecraft not launched.')
