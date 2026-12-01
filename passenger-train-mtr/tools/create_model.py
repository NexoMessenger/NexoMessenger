#!/usr/bin/env python3
"""Create original experimental MTR 3.x passenger-train assets. Requires Pillow.

No third-party train assets, logos, photos or MTR binaries are embedded.
This is an approximate cuboid model, not the photorealistic concept image.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import json, math, random, uuid, zipfile

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / 'resourcepack'
ASSETS = PACK / 'assets/mtr/passexpress'
ASSETS.mkdir(parents=True, exist_ok=True)
PALETTE = {
 'silver':(193,200,202,255), 'steel':(113,126,133,255), 'red':(202,42,44,255),
 'red_dark':(150,35,37,255), 'light':(233,236,230,255), 'beige':(205,195,167,255),
 'cream':(231,224,202,255), 'burgundy':(117,30,43,255), 'floor':(72,104,120,255),
 'glass':(110,151,172,95), 'black':(28,35,39,255), 'lamp':(255,247,203,255),
 'bogie':(62,67,68,255), 'wood':(163,145,115,255), 'roof':(154,165,166,255), 'metal':(174,184,184,255),
}
MATERIALS=list(PALETTE)
# MTR 3.x builds box UVs from model dimensions; use a 2x physical texture.
# In this layout one virtual UV unit corresponds to two PNG pixels. UVs are
# normalized by the virtual size in the inspected 3.x loader. Hotfix-2 is
# still untested. The PNG stays 4096x2048 (about 32 MiB uncompressed RGBA).
TW,TH=2048,1024
TEXTURE_SCALE=2
TILE_W,TILE_H=512,256

def material_patch(name,base):
 # Deterministic, softly varying handcrafted material, no photos or large pixels.
 # Each 512px-high patch repeats so even long body panels stay in the same material.
 size=256
 rng=random.Random(820 + MATERIALS.index(name)*31)
 low=Image.new('L',(32,32));low.putdata([rng.randrange(78,179) for _ in range(32*32)])
 # Tile before filtering so the repeated patch wraps without hard seams.
 tiled=Image.new('L',(96,96))
 for yy in range(3):
  for xx in range(3):tiled.paste(low,(xx*32,yy*32))
 low=tiled.resize((size*3,size*3),Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(2)).crop((size,size,size*2,size*2))
 grain=low.load(); patch=Image.new('RGBA',(size,size)); pix=patch.load()
 strength={'silver':.075,'steel':.085,'red':.065,'red_dark':.05,'light':.04,
           'beige':.05,'cream':.045,'burgundy':.16,'floor':.12,'glass':.08,
           'black':.035,'lamp':.03,'bogie':.04,'wood':.06,'roof':.045,'metal':.05}[name]
 for y in range(size):
  for x in range(size):
   soft=(grain[x,y]-128)/128
   if name in ('silver','steel','roof','metal'):
    effect=math.sin(y*.19)*.06 + soft*.45
   elif name=='burgundy':
    effect=soft*.7 + math.sin(x*.085+y*.03)*.08
   elif name=='floor':
    effect=soft*.65 + math.sin(x*.025+y*.04)*.12
   elif name=='glass':
    effect=math.sin((x+y)*.025)*.18 + soft*.25
   else:effect=soft*.55 + math.sin(y*.03)*.10
   f=1+strength*effect
   pix[x,y]=tuple(max(0,min(255,round(v*f))) for v in base[:3])+(base[3],)
 return patch

tex=Image.new('RGBA',(TW*TEXTURE_SCALE,TH*TEXTURE_SCALE))
for i,(name,base) in enumerate(PALETTE.items()):
 x0=(i%4)*TILE_W*TEXTURE_SCALE; y0=(i//4)*TILE_H*TEXTURE_SCALE
 patch=material_patch(name,base)
 for y in range(0,TILE_H*TEXTURE_SCALE,patch.height):
  for x in range(0,TILE_W*TEXTURE_SCALE,patch.width):tex.paste(patch,(x0+x,y0+y))
tex.save(ASSETS/'passexpress.png', optimize=True)
# Request bilinear filtering where the engine honours vanilla texture metadata.
(ASSETS/'passexpress.png.mcmeta').write_text(json.dumps({'texture':{'blur':True,'clamp':True}},indent=2)+'\n')

ids=[]; groups={}
def cube(group, name, frm, to, mat, rotation=None, origin=None):
 assert all(to[i]>frm[i] for i in range(3)), (name,frm,to)
 # Split long cuboids to keep their automatic box UVs inside one material tile.
 # Shared touching faces do not change the intended outer shape.
 if to[2]-frm[2]>190:
  midpoint=(frm[2]+to[2])/2
  cube(group,name,frm,(to[0],to[1],midpoint),mat,rotation,origin)
  cube(group,name,(frm[0],frm[1],midpoint),to,mat,rotation,origin)
  return
 dx,dy,dz=(to[i]-frm[i] for i in range(3))
 assert min(dx,dy,dz)>=0.5, (name,frm,to)
 assert 2*(math.ceil(dx)+math.ceil(dz))<=TILE_W-8 and math.ceil(dz)+math.ceil(dy)<=TILE_H-8, (name,dx,dy,dz)
 uid=str(uuid.uuid5(uuid.NAMESPACE_URL,'arena:passexpress:'+str(len(ids))+':'+name));i=MATERIALS.index(mat)
 element={'name':name,'from':list(frm),'to':list(to),'origin':list(origin or (0,0,0)),
          'uv_offset':[(i%4)*TILE_W+4,(i//4)*TILE_H+4],'uuid':uid,'box_uv':True,'visibility':True}
 if rotation: element['rotation']=list(rotation)
 ids.append(element);groups.setdefault(group,[]).append(uid)

def c(name,fr,to,mat='silver',group='coach'):cube(group,name,fr,to,mat)
def l(name,fr,to,mat='silver'):cube('loco',name,fr,to,mat)
def wheels(group):
 fn=c if group=='coach' else l
 for center in ((-118,118) if group=='coach' else (-116,0,116)):
  fn('bogie chassis',(-18,-8,center-25),(18,-3,center+25),'bogie')
  for side in (-1,1):
   x0,x1=(-23,-19) if side<0 else (19,23)
   fn('bogie side frame',(x0,-7,center-25),(x1,-3,center+25),'bogie')
   fn('shock absorber',(x0+1,-10,center-3),(x1-1,0,center+3),'steel')
   for spring_z in (center-20,center+18):
    fn('spring body',(x0+1,-7,spring_z),(x1-1,0,spring_z+3),'bogie')
    for h in (-7,-5,-3,-1): fn('spring ring',(x0,h,spring_z-1),(x1,h+1,spring_z+4),'metal')
  for axle in (center-15,center+15):
   fn('axle',(-23,-10,axle-2),(23,-7,axle+2),'steel')
   for side in (-1,1):
    x0,x1=(-24,-20) if side<0 else (20,24)
    # Three overlapping stepped slabs approximate a round wheel silhouette.
    fn('wheel center',(x0,-13,axle-6),(x1,-4,axle+6),'black')
    fn('wheel shoulder',(x0,-14,axle-5),(x1,-3,axle+5),'black')
    fn('wheel crown',(x0,-15,axle-3),(x1,-2,axle+3),'black')
    surface=x0-1 if side<0 else x1
    fn('wheel rim ring',(surface,-12,axle-4),(surface+1,-5,axle+4),'steel')
    fn('wheel rim core',(surface-1 if side<0 else surface+1,-11,axle-3),(surface if side<0 else surface+2,-6,axle+3),'bogie')
    fn('wheel hub',(surface-2 if side<0 else surface+2,-10,axle-1),(surface-1 if side<0 else surface+3,-7,axle+1),'metal')
   fn('crossbar',(-18,-5,axle-1),(18,-3,axle+1),'steel')

# Coach structure: clear central aisle and separately moving side doors.
c('underframe',(-23,-3,-181),(23,0,181),'bogie');c('floor',(-21,0,-181),(21,2,181),'floor')
c('ceiling',(-21,47,-181),(21,49,181),'cream');c('roof deck',(-19,49,-181),(19,51,181),'roof');c('roof center',(-15,51,-181),(15,53,181),'roof')
for x0,x1,y0,y1 in [(-21,-19,47,49),(-19,-17,49,50),(-17,-15,50,51),(15,17,50,51),(17,19,49,50),(19,21,47,49)]:
 c('roof stepped rim',(x0,y0,-181),(x1,y1,181),'roof')
for sign in (-1,1):
 x0,x1=(-23,-21) if sign<0 else (21,23)
 c('side lower',(x0,2,-150),(x1,18,150),'silver');c('side upper',(x0,34,-150),(x1,47,150),'silver')
 for y in (5,8,11):c('lower rib',(x0-1 if sign<0 else x0,y,-150),(x1 if sign<0 else x1+1,y+1,150),'steel')
 edge0,edge1=(x0-1,x0) if sign<0 else (x1,x1+1)
 c('red waist stripe',(edge0,13,-150),(edge1,15,150),'red')
 c('sill band',(x0,17,-150),(x1,19,150),'steel')
 c('roofline trim',(edge0,45,-150),(edge1,46,150),'light')
 # Nine windows aligned to the nine sleeper bays, plus solid end panels.
 c('window end panel',(x0,18,-150),(x1,34,-142),'silver')
 c('window end panel',(x0,18,142),(x1,34,150),'silver')
 for center in range(-128,129,32):
  c('window upright',(x0,18,center-16),(x1,34,center-11),'silver')
  c('window frame bottom',(x0,18,center-11),(x1,20,center+11),'steel')
  c('window frame top',(x0,32,center-11),(x1,34,center+11),'steel')
  c('window border left',(edge0,19,center-11),(edge1,33,center-10),'black')
  c('window border right',(edge0,19,center+10),(edge1,33,center+11),'black')
  c('window border lower',(edge0,19,center-10),(edge1,20,center+10),'black')
  c('window border upper',(edge0,32,center-10),(edge1,33,center+10),'black')
  c('window glass',(x0,20,center-10),(x1,32,center+10),'glass',group='coach_glass')
 c('last window upright',(x0,18,139),(x1,34,142),'silver')
 # Solid end/vestibule segments and perimeter; doors occupy openings next to the ends.
 for z0,z1 in [(-181,-176),(176,181)]:c('end pillar',(x0,2,z0),(x1,47,z1),'silver')
 for z0,z1 in [(-176,-150),(150,176)]:
  c('door sill',(x0,2,z0),(x1,5,z1),'steel');c('door header',(x0,41,z0),(x1,47,z1),'silver')
  c('door frame near',(edge0,5,z0),(edge1,41,z0+2),'black')
  c('door frame far',(edge0,5,z1-2),(edge1,41,z1),'black')
  for n in range(3):
   step0,step1=(x0-3-2*n,x0-1-2*n) if sign<0 else (x1+1+2*n,x1+3+2*n)
   c('entrance step',(step0,-1-2*n,z0+4),(step1,1-2*n,z1-4),'metal')
 # Sliding red panels, offset toward the center of each carriage when MTR opens that side.
 for z0,z1,end in [(-175,-151,'back'),(151,175,'front')]:
  door_group=('left_' if sign<0 else 'right_')+end
  cube(door_group,'external red door',(x0-1,5,z0),(x1+1,41,z1),'red')
  wx0,wx1=(x0-3,x0-2) if sign<0 else (x1+2,x1+3)
  fx0,fx1=(x0-2,x0-1) if sign<0 else (x1+1,x1+2)
  cube(door_group,'rounded window frame',(fx0,22,z0+6),(fx1,35,z1-6),'black')
  cube(door_group,'window glass center',(wx0,24,z0+7),(wx1,33,z1-7),'steel')
  cube(door_group,'window glass ends',(wx0,23,z0+9),(wx1,34,z1-9),'steel')
  cube(door_group,'recessed handle',(fx0,15,z1-5),(fx1,23,z1-3),'black')
  cube(door_group,'handle highlight',(wx0,17,z1-4),(wx1,21,z1-3),'metal')
# End wall around passage; intentionally leaves a central gangway opening.
for z0,z1 in [(-181,-179),(179,181)]:
 for x0,x1 in [(-21,-7),(7,21)]:c('end wall',(x0,2,z0),(x1,47,z1),'cream')
 c('end wall upper',(-7,39,z0),(7,47,z1),'cream')
 c('gangway trim left',(-9,2,z0-1),(-7,39,z1+1),'black');c('gangway trim right',(7,2,z0-1),(9,39,z1+1),'black')
# Equipment suspended below the passenger coach: boxes, reservoirs and pipework.
for z0,z1 in [(-88,-56),(-45,-18),(24,57),(69,96)]:
 c('underfloor equipment box',(-16,-9,z0),(16,-3,z1),'bogie')
 for side in (-1,1):
  x0,x1=(-17,-16) if side<0 else (16,17)
  c('equipment cover',(x0,-8,z0+2),(x1,-4,z1-2),'steel')
  for z in range(z0+5,z1-3,7):c('equipment clasp',(x0,-7,z),(x1,-5,z+1),'metal')
for x in (-12,10):
 c('underfloor air reservoir',(x,-11,-15),(x+3,-6,19),'steel')
 c('underframe conduit',(x,-6,-174),(x+1,-5,174),'metal')
# Nine sleeping bays: upper/lower bunks, burgundy upholstery, partitions, table, side berths.
for center in range(-128,129,32):
 for zoff in (-12,6):
  z=center+zoff
  for y in (9,31):
   c('berth frame',(-20,y,z),(-5,y+2,z+11),'cream',group='interior')
   c('burgundy mattress',(-19,y+2,z+1),(-6,y+4,z+10),'burgundy',group='interior')
   c('mattress edge',(-6,y+2,z+1),(-5,y+3,z+10),'metal',group='interior')
   c('pillow',(-19,y+4,z+3),(-16,y+5,z+8),'light',group='interior')
  c('seat back',(-21,13,z+1),(-19,21,z+10),'burgundy',group='interior')
  c('backrest rim',(-21,20,z+1),(-18,21,z+10),'metal',group='interior')
  # The upholstered backs run across the inner partition, as on the reference.
  back_z = z-1 if zoff<0 else z+11
  c('partition upholstered back',(-19,13,back_z),(-6,20,back_z+1),'burgundy',group='interior')
  for rail_x in (-18,-8):
   c('upper berth guard',(rail_x,35,z+2),(rail_x+1,39,z+3),'metal',group='interior')
  c('upper guard top',(-18,39,z+2),(-7,40,z+3),'metal',group='interior')
 for y in (10,32):
  c('side berth frame',(12,y,center-14),(20,y+2,center+14),'cream',group='interior')
  c('side burgundy mattress',(13,y+2,center-13),(19,y+4,center+13),'burgundy',group='interior')
  c('side berth pillow',(14,y+4,center-12),(18,y+5,center-9),'light',group='interior')
 c('partition',(-20,2,center+14),(-5,45,center+16),'cream',group='interior')
 c('partition edge',(-6,2,center+14),(-5,45,center+16),'metal',group='interior')
 c('small table',(-18,17,center-3),(-7,18,center+3),'light',group='interior')
 c('table edge',(-7,16,center-3),(-6,18,center+3),'metal',group='interior')
 c('table leg',(-10,3,center-1),(-9,17,center+1),'metal',group='interior')
 c('side table',(11,17,center-3),(19,18,center+3),'light',group='interior')
 c('table bracket',(18,12,center-1),(19,17,center+1),'metal',group='interior')
 # Wire-style mesh pocket above the upholstered back, not a photographic texture.
 for xx in (-18,-12,-6):c('mesh pocket upright',(xx,23,center+13),(xx+1,28,center+14),'metal',group='interior')
 for yy in (23,25,27):c('mesh pocket horizontal',(-18,yy,center+13),(-5,yy+1,center+14),'metal',group='interior')
 for x0 in (-18,-13,-8):c('radiator fins',(x0,3,center-5),(x0+1,8,center-4),'metal',group='interior')
 c('radiator',(-20,3,center-5),(-18,8,center+5),'steel',group='interior')
 for x in (-5,11):c('vertical rail',(x,4,center+15),(x+1,45,center+16),'metal',group='interior')
 for y in (15,19,23,27):c('ladder rung',(-6,y,center+10),(-5,y+1,center+15),'metal',group='interior')
 c('upper luggage shelf',(-20,43,center-13),(-4,44,center+13),'metal',group='interior')
 for z in (center-12,center-6,center,center+6,center+12):
  c('luggage rack bar',(-20,44,z),(-4,45,z+1),'metal',group='interior')
 c('window shade',(-21,33,center-10),(-20,36,center+10),'beige',group='interior')
 c('ceiling lamp',(-4,46,center-6),(4,47,center+6),'lamp',group='lights')
# Vestibule interior partitions and visible red inter-car doors.
for center in (-151,151):
 c('vestibule wall left',(-21,2,center-1),(-7,45,center+1),'beige',group='interior')
 c('vestibule wall right',(7,2,center-1),(21,45,center+1),'beige',group='interior')
 for x in (-19,18):
  for z in (center-9,center+8):
   c('vestibule grab bar',(x,7,z),(x+1,35,z+1),'metal',group='interior')
   c('grab bar mounting',(x-1,7,z-1),(x+2,8,z+2),'steel',group='interior')
   c('grab bar mounting',(x-1,34,z-1),(x+2,35,z+2),'steel',group='interior')
 # Static visual inner door parked beside the passage: not an interactive door.
 door_z = center+2 if center<0 else center-3
 c('inner vestibule door',(7,2,door_z),(16,38,door_z+1),'beige',group='interior')
 c('inner door inset',(8,22,door_z-1),(15,33,door_z),'steel',group='interior')
 c('inner door handle',(8,14,door_z-1),(9,18,door_z),'metal',group='interior')
 c('vestibule threshold',(-7,2,center-1),(7,3,center+1),'metal',group='interior')
 c('vestibule floor mat',(-9,2,center-8),(9,3,center-3),'steel',group='interior')
 c('vestibule roof light',(-4,46,center-5),(4,47,center+5),'lamp',group='lights')
wheels('coach')
# Original locomotive mesh, approximately the same MTR car length.
l('locomotive chassis',(-23,-3,-181),(23,1,181),'bogie');l('locomotive lower body',(-22,1,-181),(22,19,181),'steel')
l('locomotive upper body',(-21,19,-165),(21,45,165),'silver')
for x0,x1 in [(-22,-21),(21,22)]:
 # Red ends with a stepped diagonal edge and a pale central body, following the reference.
 for sign in (-1,1):
  for n in range(7):
   near=134-n*4; far=165
   za,zb=(-far,-near) if sign<0 else (near,far)
   l('red cab-side sweep',(x0,19+n*3,za),(x1,22+n*3,zb),'red')
 l('locomotive lower silver trim',(x0,18,-164),(x1,20,164),'light')
 for y in (6,9,12):l('locomotive side sill',(x0,y,-165),(x1,y+1,165),'steel')
l('locomotive roof',(-19,45,-176),(19,49,176),'roof')
l('locomotive roof crest',(-14,49,-175),(14,51,175),'roof')
# Cab faces are outside the body rather than buried inside an opaque cuboid.
for z0,z1 in [(-181,-165),(165,181)]:
 l('cab base',(-21,19,z0),(21,42,z1),'red')
 l('cab roof',(-19,42,z0),(19,47,z1),'roof')
 for x0,x1 in [(-22,-21),(21,22)]:
  l('side cab window frame',(x0,27,z0+3),(x1,38,z1-3),'black')
  l('side cab window',((x0-1) if x0<0 else x0+1,29,z0+4),((x1-1) if x0<0 else x1+1,36,z1-4),'glass')
 exterior0,exterior1=(z0-1,z0) if z0<0 else (z1,z1+1)
 glass0,glass1=(exterior0-1,exterior0) if z0<0 else (exterior1,exterior1+1)
 l('front cab gray apron',(-21,1,exterior0),(21,18,exterior1),'steel')
 l('front cab red face',(-21,18,exterior0),(21,42,exterior1),'red')
 l('front apron stripe',(-21,17,glass0),(21,19,glass1),'light')
 l('front windscreen frame',(-18,26,glass0),(18,39,glass1),'black')
 for x0,x1 in [(-17,-1),(1,17)]:
  l('front windscreen',(x0,27,glass0-1 if z0<0 else glass1),(x1,38,glass0 if z0<0 else glass1+1),'glass')
  l('wiper',(x0+2,28,glass0-2 if z0<0 else glass1+1),(x1-2,29,glass0-1 if z0<0 else glass1+2),'steel')
 l('front bumper',(-21,2,glass0-1),(21,6,glass1+1),'steel')
 for x in (-17,15):
  l('headlight housing',(x-1,9,glass0-1),(x+3,16,glass1+1),'bogie')
  l('lower headlight',(x,11,glass0-2),(x+2,14,glass1+2),'lamp')
 l('front number plate',(-7,8,glass0-2),(7,11,glass1+2),'black')
 l('front pilot',(-19,-5,glass0-3),(19,-3,glass1+3),'red_dark')
 l('top headlamp',(-3,42,glass0-2),(3,47,glass1+2),'lamp')
 l('coupler',(-3,-3,glass0-8 if z0<0 else glass0),(3,2,glass1 if z0<0 else glass1+8),'bogie')
for x in (-23,22):
 for z in (-104,-52,0,52,104):
  l('side equipment port',(x,33,z-3),(x+1,38,z+3),'bogie')
  l('port highlight',(x-1 if x<0 else x+1,34,z-2),(x if x<0 else x+2,37,z+2),'steel')
 for z in (-145,145):
  l('cab side door',(x,20,z-6),(x+1,36,z+6),'red_dark')
  l('cab door window',(x-1 if x<0 else x+1,28,z-4),(x if x<0 else x+2,34,z+4),'black')
  l('cab handrail',(x-1 if x<0 else x+1,20,z+7),(x if x<0 else x+2,34,z+8),'metal')
for z in (-65,25):
 l('locomotive underfloor unit',(-15,-9,z-15),(15,-3,z+15),'bogie')
 for x in (-16,15):l('locomotive unit cover',(x,-8,z-13),(x+1,-4,z+13),'steel')
for z in (-90,0,90):
 l('roof equipment',(-14,50,z-12),(14,54,z+12),'bogie')
 for x in (-11,9):
  l('roof isolator',(x,54,z-4),(x+2,58,z+4),'cream')
  for y in (54,56):l('isolator ring',(x-1,y,z-5),(x+3,y+1,z+5),'metal')
 for n in range(4): l('equipment grille',(-13+n*7,54,z-10),(-11+n*7,55,z+10),'steel')
# Two stationary, simplified half-pantographs, based on the EP1M roof layout.
for z in (-100,100):
 l('pantograph base',(-12,54,z-9),(12,56,z+9),'steel')
 for n in range(9):
  l('pantograph lower arm',(-3,56+n,z-7+n*2),(0,58+n,z-5+n*2),'red_dark')
  l('pantograph upper arm',(-3,65+n,z+9-n*2),(0,67+n,z+11-n*2),'red_dark')
 l('pantograph contact bar',(-12,74,z-8),(12,75,z-6),'metal')
for x in (-7,7):l('roof busbar',(x,57,-112),(x+1,58,112),'metal')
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
print(f'Generated {len(ids)} original cuboids, {len(groups)} groups, {TW*TEXTURE_SCALE}x{TH*TEXTURE_SCALE} texture')
