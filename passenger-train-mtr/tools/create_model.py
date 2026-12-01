#!/usr/bin/env python3
"""Create original experimental MTR 3.x passenger-train assets. Requires Pillow.

No third-party train assets, logos, photos or MTR binaries are embedded.
This is an approximate cuboid model, not the photorealistic concept image.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import json, math, random, uuid, zipfile

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / 'resourcepack'
ASSETS = PACK / 'assets/mtr/passexpress'
ASSETS.mkdir(parents=True, exist_ok=True)
PALETTE = {
 'silver':(193,200,202,255), 'steel':(113,126,133,255), 'red':(202,42,44,255),
 'red_dark':(150,35,37,255), 'light':(233,236,230,255), 'beige':(205,195,167,255),
 'cream':(231,224,202,255), 'blue':(31,65,128,255), 'floor':(111,113,108,255),
 'glass':(110,151,172,95), 'black':(28,35,39,255), 'lamp':(255,247,203,255),
 'bogie':(62,67,68,255), 'wood':(163,145,115,255), 'roof':(154,165,166,255), 'metal':(174,184,184,255),
}
MATERIALS=list(PALETTE)
TW,TH=4096,2048
random.seed(73)
tex=Image.new('RGBA',(TW,TH));draw=ImageDraw.Draw(tex)
for i,(name,base) in enumerate(PALETTE.items()):
 x0=(i%4)*1024;y0=(i//4)*512
 for y in range(512):
  # Fine, smooth painted/metal material gradients rather than pixel-art patterns.
  f=.93 + .07*math.sin(math.pi*y/511)
  draw.line((x0,y0+y,x0+1023,y0+y),fill=tuple(round(c*f) for c in base[:3])+(base[3],))
tex.save(ASSETS/'passexpress.png', optimize=True)

ids=[]; groups={}
def cube(group, name, frm, to, mat, rotation=None, origin=None):
 assert all(to[i]>frm[i] for i in range(3)), (name,frm,to)
 dx,dy,dz=(to[i]-frm[i] for i in range(3))
 assert 2*(dx+dz)<=1016 and dz+dy<=504, (name,dx,dy,dz)
 uid=str(uuid.uuid5(uuid.NAMESPACE_URL,'arena:passexpress:'+str(len(ids))+':'+name));i=MATERIALS.index(mat)
 element={'name':name,'from':list(frm),'to':list(to),'origin':list(origin or (0,0,0)),
          'uv_offset':[(i%4)*1024+4,(i//4)*512+4],'uuid':uid,'box_uv':True,'visibility':True}
 if rotation: element['rotation']=list(rotation)
 ids.append(element);groups.setdefault(group,[]).append(uid)

def c(name,fr,to,mat='silver',group='coach'):cube(group,name,fr,to,mat)
def l(name,fr,to,mat='silver'):cube('loco',name,fr,to,mat)
def wheels(group):
 fn=c if group=='coach' else l
 for center in (-118,118):
  fn('bogie chassis',(-18,-8,center-25),(18,-3,center+25),'bogie')
  for axle in (center-15,center+15):
   fn('axle',(-23,-10,axle-2),(23,-7,axle+2),'steel')
   for x in (-23,19):
    fn('wheel rim',(x,-14,axle-5),(x+4,-3,axle+5),'black')
    fn('wheel hub',(x-1,-11,axle-2),(x+5,-7,axle+2),'steel')
    fn('spring',(x+1,-5,axle-8),(x+3,0,axle-5),'steel')
   fn('crossbar',(-18,-5,axle-1),(18,-3,axle+1),'steel')

# Coach structure: clear central aisle and separately moving side doors.
c('underframe',(-23,-3,-181),(23,0,181),'bogie');c('floor',(-21,0,-181),(21,2,181),'floor')
c('ceiling',(-21,47,-181),(21,49,181),'cream');c('rounded roof center',(-19,49,-181),(19,52,181),'roof')
for sign in (-1,1):
 x0,x1=(-23,-21) if sign<0 else (21,23)
 c('side lower',(x0,2,-150),(x1,18,150),'silver');c('side upper',(x0,34,-150),(x1,47,150),'silver')
 for y in (5,8,11):c('lower stripe',(x0-1 if sign<0 else x0,y,-150),(x1 if sign<0 else x1+1,y+1,150),'steel')
 c('sill band',(x0,17,-150),(x1,19,150),'steel')
 # eleven separate framed window openings; transparent glazing on a separate render stage.
 for center in range(-140,141,28):
  c('window upright',(x0,18,center-14),(x1,34,center-11),'silver')
  c('window frame bottom',(x0,18,center-11),(x1,20,center+11),'steel')
  c('window frame top',(x0,32,center-11),(x1,34,center+11),'steel')
  c('window glass',(x0,20,center-11),(x1,32,center+11),'glass',group='coach_glass')
 c('last window upright',(x0,18,148),(x1,34,150),'silver')
 # Solid end/vestibule segments and perimeter; doors occupy openings next to the ends.
 for z0,z1 in [(-181,-176),(176,181)]:c('end pillar',(x0,2,z0),(x1,47,z1),'silver')
 for z0,z1 in [(-176,-150),(150,176)]:
  c('door sill',(x0,2,z0),(x1,5,z1),'steel');c('door header',(x0,41,z0),(x1,47,z1),'silver')
  c('step',(x0-3 if sign<0 else x0, -1,z0+3),(x1 if sign<0 else x1+3,1,z1-3),'steel')
 # Sliding red panels, offset toward the center of each carriage when MTR opens that side.
 for z0,z1,end in [(-175,-151,'back'),(151,175,'front')]:
  door_group=('left_' if sign<0 else 'right_')+end
  cube(door_group,'external red door',(x0-1,5,z0),(x1+1,41,z1),'red')
  cube(door_group,'door oval window suggestion',(x0-2 if sign<0 else x1,23,z0+7),(x0-1 if sign<0 else x1+1,34,z1-7),'glass')
  cube(door_group,'door handle',(x0-2 if sign<0 else x1,15,z1-5),(x0-1 if sign<0 else x1+1,23,z1-3),'metal')
# End wall around passage; intentionally leaves a central gangway opening.
for z0,z1 in [(-181,-179),(179,181)]:
 for x0,x1 in [(-21,-7),(7,21)]:c('end wall',(x0,2,z0),(x1,47,z1),'cream')
 c('end wall upper',(-7,39,z0),(7,47,z1),'cream')
 c('gangway trim left',(-9,2,z0-1),(-7,39,z1+1),'black');c('gangway trim right',(7,2,z0-1),(9,39,z1+1),'black')
# Nine sleeping bays: upper/lower bunks, blue upholstery, partitions, table, side berths.
for center in range(-128,129,32):
 for zoff in (-12,6):
  z=center+zoff
  for y in (9,31):
   c('berth frame',(-20,y,z),(-5,y+2,z+11),'cream',group='interior')
   c('blue mattress',(-19,y+2,z+1),(-6,y+4,z+10),'blue',group='interior')
  c('seat back',(-21,13,z+1),(-19,21,z+10),'blue',group='interior')
 for y in (10,32):
  c('side berth frame',(12,y,center-14),(20,y+2,center+14),'cream',group='interior')
  c('side blue mattress',(13,y+2,center-13),(19,y+4,center+13),'blue',group='interior')
 c('partition',(-20,2,center+14),(-5,45,center+16),'cream',group='interior')
 c('small table',(-18,17,center-2),(-7,18,center+2),'light',group='interior')
 c('table leg',(-10,3,center-1),(-9,17,center+1),'metal',group='interior')
 for x in (-5,11):c('vertical rail',(x,4,center+15),(x+1,45,center+16),'metal',group='interior')
 c('upper luggage shelf',(-20,43,center-13),(-4,44,center+13),'metal',group='interior')
 c('ceiling lamp',(-4,46,center-6),(4,47,center+6),'lamp',group='lights')
# Vestibule interior partitions and visible red inter-car doors.
for center in (-151,151):
 c('vestibule wall left',(-21,2,center-1),(-7,45,center+1),'beige',group='interior')
 c('vestibule wall right',(7,2,center-1),(21,45,center+1),'beige',group='interior')
 for x in (-19,18):c('vestibule grab bar',(x,7,center-4),(x+1,35,center-3),'metal',group='interior')
 c('vestibule roof light',(-4,46,center-5),(4,47,center+5),'lamp',group='lights')
wheels('coach')
# Original locomotive mesh, approximately the same MTR car length.
l('locomotive chassis',(-23,-3,-181),(23,1,181),'bogie');l('locomotive lower body',(-22,1,-181),(22,19,181),'steel')
l('locomotive upper body',(-21,19,-176),(21,45,176),'silver');l('locomotive red belt',(-22,20,-176),(22,31,176),'red')
l('locomotive roof',(-20,45,-171),(20,50,171),'roof')
for z in (-170,170):
 l('cab front',(-20,5,z-3),(20,43,z+3),'red_dark')
 l('cab window left',(-18,27,z-4),(-2,39,z+4),'glass')
 l('cab window right',(2,27,z-4),(18,39,z+4),'glass')
 l('front bumper',(-21,2,z-5),(21,6,z+5),'steel')
 l('headlamp',(-3,42,z-5),(3,47,z+5),'lamp')
 l('coupler',(-3,-3,z-11),(3,2,z+11),'bogie')
for x in (-22,20):
 for z in (-105,-45,15,75,135):l('side equipment port',(x,32,z-3),(x+2,37,z+3),'black')
for z in (-90,0,90):l('roof equipment',(-14,50,z-12),(14,54,z+12),'bogie')
# Stepped pantograph raised above the roof (decorative; no electrical simulation).
l('pantograph base',(-12,54,-10),(12,56,10),'steel')
l('pantograph arm left',(-9,56,-2),(-7,64,0),'metal')
l('pantograph arm right',(7,56,-2),(9,64,0),'metal')
l('pantograph top',(-12,64,-3),(12,65,1),'metal')
wheels('loco')

model={'meta':{'format_version':'4.10','model_format':'free','box_uv':True},'name':'Original passenger train prototype','resolution':{'width':TW,'height':TH},'elements':ids,
       'outliner':[{'name':name,'origin':[0,0,0],'uuid':str(uuid.uuid5(uuid.NAMESPACE_URL,'arena:group:'+name)),'children':children} for name,children in groups.items()]}
# MTR's car filter treats empty filters as zero strength. Restrict locomotive to car 1.
parts=[]
for name in groups:
 locomotive=name=='loco'
 stage='INTERIOR' if name=='interior' else 'INTERIOR_TRANSLUCENT' if name=='coach_glass' else 'ALWAYS_ON_LIGHTS' if name=='lights' else 'EXTERIOR'
 offsets={'left_back':'LEFT_POSITIVE','left_front':'LEFT_NEGATIVE','right_back':'RIGHT_POSITIVE','right_front':'RIGHT_NEGATIVE'}
 parts.append({'name':name,'stage':stage,'mirror':False,'skip_rendering_if_too_far':name in ('interior','lights'),
               'door_offset':offsets.get(name,'NONE'),'render_condition':'ALL','positions':[[0,0]],
               'whitelisted_cars':'1' if locomotive else '', 'blacklisted_cars':'%1' if locomotive else '1'})
props={'transport_mode':'TRAIN','length':24,'width':2,'door_max':24,'parts':parts}
config={'custom_trains':{'passexpress':{'name':'Пассажирский поезд — плацкарт (прототип)','color':'#C42C2F',
 'model':'mtr:passexpress/passexpress.bbmodel','model_properties':'mtr:passexpress/passexpress.json','texture_id':'mtr:passexpress/passexpress',
 'door_animation_type':'STANDARD','gangway_connection_id':'','has_gangway_connection':False,'render_door_overlay':False}}}
(ASSETS/'passexpress.bbmodel').write_text(json.dumps(model,ensure_ascii=False,indent=2)+'\n')
(ASSETS/'passexpress.json').write_text(json.dumps(props,ensure_ascii=False,indent=2)+'\n')
(PACK/'assets/mtr/mtr_custom_resources.json').write_text(json.dumps(config,ensure_ascii=False,indent=2)+'\n')
(PACK/'pack.mcmeta').write_text(json.dumps({'pack':{'pack_format':15,'description':'Экспериментальный пассажирский поезд для MTR 3.2.2'}},ensure_ascii=False,indent=2)+'\n')
print(f'Generated {len(ids)} original cuboids, {len(groups)} groups, {TW}x{TH} texture')
