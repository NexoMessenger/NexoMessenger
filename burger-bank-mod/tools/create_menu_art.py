"""Generate original crisp pixel art for the restaurant GUI and kiosk (Pillow required)."""
from pathlib import Path
from PIL import Image, ImageDraw
import json
root=Path(__file__).resolve().parents[1]/'src/main/resources/assets/burger_bank'
tex=root/'textures'
(tex/'gui').mkdir(parents=True,exist_ok=True)

def art(kind):
 im=Image.new('RGBA',(48,48)); d=ImageDraw.Draw(im)
 if kind=='burger':
  d.polygon([(5,23),(7,16),(12,12),(17,10),(31,10),(36,12),(41,16),(43,23)], fill='#5b2d19')
  d.polygon([(7,21),(9,16),(13,13),(18,12),(30,12),(35,13),(39,16),(41,21)],fill='#e89d38')
  d.rectangle((10,19,38,21),fill='#f5bb55')
  for x,y in [(15,15),(23,13),(31,15),(35,18),(19,18),(27,17)]:d.line((x,y,x+2,y),fill='#ffe3a0')
  d.rectangle((5,23,43,26),fill='#36541c'); d.polygon([(6,24),(12,24),(15,27),(20,24),(26,27),(31,24),(38,27),(42,24),(42,28),(6,28)],fill='#78b83a')
  d.rectangle((7,28,41,32),fill='#7a351f');d.rectangle((9,29,39,31),fill='#9e4a27')
  d.polygon([(9,32),(38,32),(31,36),(24,33),(19,36),(13,34)],fill='#f1c83e')
  d.rectangle((7,35,41,39),fill='#713a21');d.polygon([(7,36),(41,36),(39,41),(35,43),(13,43),(9,41)],fill='#d37d28');d.rectangle((12,39,36,40),fill='#f1a744')
 elif kind=='fries':
  for x,y in [(8,11),(14,8),(20,10),(26,6),(32,9),(38,13)]:
   d.rectangle((x-1,y-1,x+5,31),fill='#8a471e');d.rectangle((x,y,x+3,29),fill='#ffc84b');d.line((x+1,y+1,x+1,27),fill='#ffe277')
  d.polygon([(6,22),(42,22),(39,42),(34,44),(14,44),(9,42)],fill='#852d1d')
  d.polygon([(8,23),(40,23),(37,40),(34,42),(14,42),(11,40)],fill='#db4c27')
  d.polygon([(10,24),(38,24),(36,38),(12,38)],fill='#f16c28');d.rectangle((20,31,28,34),fill='#f6a13e')
 else:
  d.line((27,10,31,4,37,4),fill='#754528',width=3);d.line((28,10,32,5,37,5),fill='#f1e0c9',width=1)
  d.polygon([(10,15),(38,15),(35,42),(32,44),(16,44),(13,42)],fill='#613624')
  d.polygon([(12,17),(36,17),(33,40),(31,42),(17,42),(15,40)],fill='#b6532f')
  d.rectangle((15,24,33,35),fill='#d8773f')
  for x,y in [(19,26),(27,29),(21,34),(31,32),(17,37),(29,38)]:d.point((x,y),fill='#f9b369')
  d.rectangle((9,13,39,18),fill='#7c5140');d.rectangle((10,13,38,16),fill='#f0e9d6');d.line((12,14,36,14),fill='#ffffff')
 return im
for k in ('burger','fries','drink'):art(k).save(tex/'gui'/f'{k}.png')
# A two-block tall screen texture, without logos or decorative false buttons.
im=Image.new('RGBA',(64,128),'#eee9da');d=ImageDraw.Draw(im)
d.rectangle((0,0,63,127),outline='#827c70',width=2);d.line((3,2,59,2),fill='#fffdf2',width=2)
d.rectangle((5,6,58,94),fill='#282323',outline='#a9a397',width=2)
d.rectangle((9,10,54,90),fill='#df6c27');d.rectangle((11,14,52,78),fill='#fff0d7')
# Original detailed pixel-art food, reduced with nearest-neighbour.
for name,xy in [('fries',(11,27)),('burger',(23,30)),('drink',(36,25))]:
 icon=art(name).resize((19,19),Image.Resampling.NEAREST);im.alpha_composite(icon,xy)
d.rectangle((15,58,48,61),fill='#f6bd73');d.rectangle((19,66,44,69),fill='#e48239')
d.rectangle((11,82,52,86),fill='#f6ac4a')
d.rectangle((7,100,57,121),fill='#dfdbcf',outline='#b5aea0',width=1)
d.rectangle((12,106,26,109),fill='#56534e')
im.save(tex/'block/kiosk_front.png')
side=Image.new('RGBA',(64,128),'#dfdbcf');d=ImageDraw.Draw(side);d.rectangle((0,0,63,127),outline='#8b867b',width=2);d.line((5,2,5,125),fill='#f9f7ed',width=2);d.rectangle((10,7,53,120),outline='#cbc6b9',width=1);side.save(tex/'block/kiosk_side.png')
reader=Image.new('RGBA',(16,16),'#20262b');d=ImageDraw.Draw(reader);d.rectangle((1,1,14,14),outline='#4c575b');d.rectangle((3,3,12,8),fill='#144760');d.rectangle((4,4,11,5),fill='#61dbea');d.rectangle((5,10,10,11),fill='#c1e6e2');reader.save(tex/'block/kiosk_reader.png')
# Replace cube-shaped kiosk with a slimmer casing and projecting functional reader.
for half in ('lower','upper'):
 p=root/f'models/block/kiosk_{half}.json'; data=json.loads(p.read_text());body=data['elements'][0];body['from']=[1,0,3];body['to']=[15,16,13]
 if half=='lower':
  data['textures']['reader']='burger_bank:block/kiosk_reader'
  data['elements'].append({'from':[9,2,1],'to':[14,6,3], 'faces':{face:{'texture':'#reader'} for face in ('north','south','east','west','up','down')}})
 p.write_text(json.dumps(data,indent=2)+'\n')
print('Created original pixel art and kiosk model')
