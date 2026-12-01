#!/usr/bin/env python3
"""Create original sign artwork and an illustrative data overlay preview."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
R=Path(__file__).resolve().parents[1]
out=R/'src/main/resources/assets/bus_board/textures/block';out.mkdir(parents=True,exist_ok=True)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def fitted(im,x,y,text,f,max_width,color):
 box=f.getbbox(text);w=max(1,int(f.getlength(text)));h=18
 layer=Image.new('RGBA',(w+3,h),(0,0,0,0))
 ImageDraw.Draw(layer).text((0,-box[1]),text,font=f,fill=color)
 if layer.width>max_width:layer=layer.resize((max_width,h),Image.Resampling.LANCZOS)
 im.alpha_composite(layer,(x,y))

def face():
 im=Image.new('RGBA',(256,256),(21,23,24,255));d=ImageDraw.Draw(im)
 d.rectangle((2,2,253,253),outline=(53,56,56),width=3)
 d.rectangle((7,7,248,248),fill=(8,9,9,255),outline=(3,4,4),width=2)
 d.text((14,15),'РАСПИСАНИЕ',font=ImageFont.truetype(font,17),fill='white')
 d.text((14,35),'АВТОБУСОВ',font=ImageFont.truetype(font,17),fill='white')
 d.rectangle((9,65,246,83),fill=(237,237,231))
 f=ImageFont.truetype(font,9)
 for x,text,width in [(13,'МАРШРУТ',46),(64,'КОНЕЧНАЯ ОСТАНОВКА',121),(191,'ОЖИДАНИЕ',50)]:fitted(im,x,69,text,f,width,(10,10,10,255))
 for y in (128,163,198,233):d.line((11,y,244,y),fill=(37,35,26),width=1)
 return im
im=face();im.save(out/'bus_board_front.png')
side=Image.new('RGBA',(16,16),(31,34,35,255));d=ImageDraw.Draw(side);d.rectangle((0,0,15,15),outline=(62,66,67));side.save(out/'bus_board_side.png')
# Preview is a renderer mockup: overlay represents dynamic server text, not a screenshot.
d=ImageDraw.Draw(im);f=ImageFont.truetype(font,13);clock=ImageFont.truetype(font,20)
d.text((165,26),'12:30',font=clock,fill=(255,180,35))
for i,(a,b,c) in enumerate([('12','ВОКЗАЛ','5 МИН'),('34','ЦЕНТР','10 МИН'),('7','ПАРК','18 МИН'),('19','АЭРОПОРТ','25 МИН')]):
 y=99+i*35
 for x,t,w in ((15,a,42),(65,b,122),(191,c,52)):fitted(im,x,y,t,f,w,(255,180,35,255))
canvas=Image.new('RGB',(800,875),(225,230,229));canvas.paste(im.convert('RGB').resize((768,768),Image.Resampling.NEAREST),(16,62));draw=ImageDraw.Draw(canvas)
draw.text((16,16),'МАКЕТ НА ОСНОВЕ ТЕКСТУРЫ · НЕ СКРИНШОТ ИЗ ИГРЫ',font=ImageFont.truetype(font,18),fill=(35,45,48))
draw.text((16,838),'Пример строк; данные в игре поступают из MTR.',font=ImageFont.truetype(font,16),fill=(35,45,48))
canvas.save(R/'bus_board_texture_preview.png',optimize=True)
