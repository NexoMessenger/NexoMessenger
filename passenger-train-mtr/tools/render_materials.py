#!/usr/bin/env python3
"""Show enlarged crops of the actual texture atlas, not an in-game screenshot."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
R=Path(__file__).resolve().parents[1]
atlas=Image.open(R/'resourcepack/assets/mtr/passexpress/passexpress.png').convert('RGBA')
canvas=Image.new('RGB',(1200,765),(234,238,237))
draw=ImageDraw.Draw(canvas)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
draw.text((24,15),'ОБРАЗЦЫ ИЗ ТЕКСТУРЫ РЕСУРСПАКА · НЕ СКРИНШОТ ИЗ ИГРЫ',fill=(38,50,55),font=font)
samples=[(0,'Светлый металл кузова'),(2,'Красная окраска'),(7,'Бордовая обивка'),
         (8,'Покрытие пола'),(6,'Светлая отделка салона'),(9,'Стекло (с прозрачностью)')]
for j,(index,label) in enumerate(samples):
 x=24+(j%3)*395;y=78+(j//3)*330
 # 128 physical pixels near the actual UV offset, shown 2.6 times larger.
 ax=(index%4)*1024+8;ay=(index//4)*512+8
 crop=atlas.crop((ax,ay,ax+128,ay+96)).resize((365,260),Image.Resampling.BICUBIC)
 background=Image.new('RGBA',crop.size,(218,226,226,255))
 background.alpha_composite(crop)
 canvas.paste(background.convert('RGB'),(x,y))
 draw.rectangle((x,y,x+364,y+259),outline=(154,163,163),width=1)
 draw.text((x,y+270),label,fill=(42,53,57),font=small)
draw.text((24,734),'Увеличенные фрагменты атласа; освещение и сглаживание в Minecraft могут отличаться.',fill=(62,72,74),font=small)
canvas.save(R/'texture_materials_preview.png',optimize=True)
