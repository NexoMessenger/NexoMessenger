from pathlib import Path
from PIL import Image,ImageDraw
import json
R=Path(__file__).resolve().parent.parent/'src/main/resources'
T=R/'assets/burger_bank/textures'

def save(img,where):
 p=T/where;p.parent.mkdir(parents=True,exist_ok=True);img.save(p,optimize=True)

def tall(kind):
 im=Image.new('RGBA',(64,128),'#a8afb0');d=ImageDraw.Draw(im)
 d.rectangle((0,0,63,127),outline='#323d42',width=3);d.line((4,4,58,4),fill='#e8e9e4',width=2)
 d.rectangle((6,6,57,79),fill='#414c50',outline='#d2d6d3',width=2)
 d.rectangle((9,9,54,70),fill='#193f50' if kind=='atm' else '#f0efe6')
 if kind=='atm':
  d.rectangle((11,11,52,14),fill='#48c675')
  d.polygon([(32,23),(39,31),(32,40),(25,31)],fill='#5ded8c',outline='#b9ffcc')
  for y in (48,54,60):d.rectangle((15,y,48,y+2),fill='#8dbecc')
 else:
  d.rectangle((15,18,46,23),fill='#eaba58');d.rectangle((15,24,46,27),fill='#704329');d.rectangle((15,28,46,30),fill='#65aa45');d.rectangle((15,31,46,35),fill='#e0a44a')
  d.rectangle((16,42,28,57),fill='#cc3e30');d.rectangle((19,38,21,52),fill='#f2ca50');d.rectangle((23,38,25,52),fill='#f2ca50');d.rectangle((35,42,46,57),fill='#bd4d3e');d.line((40,38,40,45),fill='#f0eee9')
 d.rectangle((8,82,55,98),fill='#434d50',outline='#d2d5d2');d.rectangle((13,85,49,89),fill='#111c20')
 d.rectangle((9,104,54,119),fill='#8f9898',outline='#555e60');d.rectangle((17,109,47,112),fill='#323b3d')
 return im
save(tall('atm'),'block/atm_front.png');save(tall('kiosk'),'block/kiosk_front.png')
side=Image.new('RGBA',(64,128),'#929b9c');d=ImageDraw.Draw(side);d.rectangle((0,0,63,127),outline='#374348',width=3);d.rectangle((8,24,54,109),fill='#1a3036',outline='#313c40',width=3)
for y in range(27,106):
 t=(y-27)/78;d.line((11,y,51,y),fill=(int(24+5*t),int(187-98*t),int(84+125*t)))
save(side,'block/atm_side.png')
side=Image.new('RGBA',(64,128),'#9ba4a5');d=ImageDraw.Draw(side);d.rectangle((0,0,63,127),outline='#444e51',width=3);d.rectangle((8,8,55,119),outline='#c8d0cd');d.rectangle((7,100,56,105),fill='#cb6b1c');save(side,'block/kiosk_side.png')
for name in ('payment','pickup','order_board'):
 im=Image.new('RGBA',(64,64),'#434e51');d=ImageDraw.Draw(im);d.rectangle((0,0,63,63),outline='#1a2429',width=3)
 if name=='payment':
  d.rectangle((9,7,54,36),fill='#16435b',outline='#a1aca9',width=2);d.arc((20,10,45,32),270,90,fill='#b6eaf0',width=2)
  for y in (41,48,55):
   for x in (13,25,37):d.rectangle((x,y,x+7,y+4),fill='#aeb8b5')
 elif name=='pickup':
  d.rectangle((5,7,58,17),fill='#c57229');d.rectangle((8,23,55,48),fill='#182329',outline='#c1c5bb',width=2);d.line((10,50,53,50),fill='#8f9b9a',width=2)
 else:d.rectangle((3,3,60,60),fill='#111c24',outline='#899692',width=2)
 save(im,'block/'+name+'.png')
card=Image.new('RGBA',(16,16));d=ImageDraw.Draw(card);d.rounded_rectangle((1,4,14,12),radius=1,fill='#dd7e24',outline='#794c21');d.rectangle((4,6,6,8),fill='#e6dec1',outline='#857956');d.line((2,5,13,5),fill='#ffca72');save(card,'item/bank_card.png')
burger=Image.new('RGBA',(16,16));d=ImageDraw.Draw(burger);d.rectangle((3,5,12,7),fill='#e5a847');d.rectangle((2,8,13,9),fill='#4d2c1e');d.line((3,10,12,10),fill='#6db54b');d.rectangle((3,11,12,12),fill='#de9e43');d.point((7,5),fill='#f8e0a2');save(burger,'item/burger.png')
fries=Image.new('RGBA',(16,16));d=ImageDraw.Draw(fries)
for x in (4,7,10):d.rectangle((x,2,x+1,10),fill='#f8cb4c')
d.polygon([(3,6),(13,6),(12,14),(4,14)],fill='#c94731',outline='#823728');save(fries,'item/fries.png')
drink=Image.new('RGBA',(16,16));d=ImageDraw.Draw(drink);d.polygon([(4,5),(12,5),(11,14),(5,14)],fill='#ce5545',outline='#793b33');d.rectangle((3,4,12,5),fill='#ededda');d.line((8,1,8,4),fill='#cbd5d4');save(drink,'item/drink.png')
print('Generated original textures')
