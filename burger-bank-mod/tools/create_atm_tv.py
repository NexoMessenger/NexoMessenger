"""Create the original pixel-art ATM and wall TV assets. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw
import json
A=Path(__file__).resolve().parents[1]/'src/main/resources/assets/burger_bank'
T=A/'textures/block'
def save(im,name):im.save(T/name,optimize=True)
def faces(texture):return {face:{'texture':'#'+texture} for face in ('north','south','west','east','up','down')}
# Widescreen display: static background only. All text/numbers are drawn from server data.
screen=Image.new('RGBA',(128,64),'#111a23'); d=ImageDraw.Draw(screen)
d.rectangle((0,0,127,3),fill='#e8982c');d.rectangle((2,5,62,16),fill='#b85b19');d.rectangle((65,5,125,16),fill='#247b3b');d.rectangle((63,5,64,63),fill='#344353')
save(screen,'order_tv_screen.png')
frame=Image.new('RGBA',(16,16),'#2d3438');d=ImageDraw.Draw(frame);d.line((0,0,15,0),fill='#697077');d.line((0,15,15,15),fill='#171c20');save(frame,'order_tv_frame.png')
# Steel body textures, original crisp pixels.
front=Image.new('RGBA',(64,128),'#c7cbca');d=ImageDraw.Draw(front)
d.rectangle((0,0,63,127),outline='#62696a',width=2);d.line((4,4,58,4),fill='#f4f4ed',width=2)
d.rectangle((5,7,57,80),fill='#343e42',outline='#e9ece5',width=2)
d.rectangle((9,11,53,76),fill='#215d68');d.rectangle((12,14,50,72),fill='#42b1ba')
d.polygon([(31,22),(39,30),(31,39),(23,30)],fill='#69e88c',outline='#dbffe2')
d.rectangle((15,46,46,49),fill='#bce9df');d.rectangle((15,54,42,57),fill='#bce9df')
d.rectangle((5,82,57,99),fill='#76807f',outline='#f1f1e9',width=2);d.rectangle((12,86,48,90),fill='#17242b')
d.rectangle((6,103,56,122),fill='#b1b9b7',outline='#858f8d');d.rectangle((19,108,46,111),fill='#394446');save(front,'atm_front.png')
side=Image.new('RGBA',(64,128),'#8e9999');d=ImageDraw.Draw(side);d.rectangle((0,0,63,127),outline='#4b5558',width=2);d.rectangle((4,4,59,123),outline='#c6ceca',width=2);d.line((6,5,6,121),fill='#ecf1eb');save(side,'atm_side.png')
# 16px screen and slot details are used as actual cuboid faces, not GUI buttons.
im=Image.new('RGBA',(32,32),'#183e49');d=ImageDraw.Draw(im);d.rectangle((2,2,29,29),fill='#2a8993');d.rectangle((4,4,27,27),fill='#58c5c8');d.polygon([(15,7),(21,13),(15,19),(9,13)],fill='#59d66f',outline='#deffe4');d.rectangle((8,23,23,24),fill='#d8f3eb');save(im,'atm_screen_3d.png')
im=Image.new('RGBA',(16,16),'#252e31');d=ImageDraw.Draw(im);d.rectangle((0,0,15,15),outline='#556365');save(im,'atm_dark.png')
im=Image.new('RGBA',(16,16),'#9ca7a5');d=ImageDraw.Draw(im);d.rectangle((2,6,13,9),fill='#18252b');d.line((3,5,12,5),fill='#e2e9e1');save(im,'atm_slot.png')
im=Image.new('RGBA',(16,32),'#17282b');d=ImageDraw.Draw(im);d.rectangle((1,1,14,30),fill='#354c4e')
for y in range(3,29):
 t=(y-3)/25;d.line((3,y,12,y),fill=(int(38+2*t),int(222-72*t),int(100+130*t)))
save(im,'atm_glow.png')
# 1.5-block-wide, shallow wall-hung model; central block is the anchor.
model={'ambientocclusion':False,'textures':{'screen':'burger_bank:block/order_tv_screen','frame':'burger_bank:block/order_tv_frame','particle':'burger_bank:block/order_tv_frame'},'elements':[
 {'from':[-4,3,12],'to':[20,13,16],'faces':faces('frame')},
 {'from':[-3.5,3.5,11.9],'to':[19.5,12.5,12],'faces':{'north':{'texture':'#screen','uv':[0,0,16,16]},'south':{'texture':'#frame'},'west':{'texture':'#frame'},'east':{'texture':'#frame'},'up':{'texture':'#frame'},'down':{'texture':'#frame'}}}
]}
(A/'models/block/order_board.json').write_text(json.dumps(model,indent=2)+'\n')
for half in ('lower','upper'):
 p=A/f'models/block/atm_{half}.json';data=json.loads(p.read_text());body=data['elements'][0];body['from']=[1,0,3];body['to']=[14,16,15]
 data['textures'].update({'dark':'burger_bank:block/atm_dark','screen':'burger_bank:block/atm_screen_3d','slot':'burger_bank:block/atm_slot','glow':'burger_bank:block/atm_glow'})
 data['ambientocclusion']=False
 data['elements'].append({'from':[14,1,6],'to':[16,15,14],'faces':faces('glow')})
 if half=='upper':
  data['elements'] += [
   {'from':[2,3,2],'to':[13,15,3],'faces':faces('dark')},
   {'from':[3,4,1.9],'to':[12,14,2],'faces':{**faces('dark'),'north':{'texture':'#screen','uv':[0,0,16,16]}}},
  ]
 else:
  data['elements'] += [
   {'from':[2,8,1],'to':[13,12,3],'faces':{**faces('dark'),'north':{'texture':'#slot'}}},
   {'from':[1,7,1],'to':[14,8,4],'faces':faces('side')},
  ]
 p.write_text(json.dumps(data,indent=2)+'\n')
print('Created original ATM and wall display assets')
