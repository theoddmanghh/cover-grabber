# Cover Grabber app icon: a game case on a yellow tile. Run: python3 make_icon.py
from PIL import Image, ImageDraw, ImageFilter
S=4096  # supersampled, downscaled to 1024
def rr(d,box,r,fill): d.rounded_rectangle(box,radius=r,fill=fill)
# background: yellow rounded square with soft vertical gradient
bg=Image.new('RGBA',(S,S),(0,0,0,0))
grad=Image.new('RGBA',(S,S)); gd=ImageDraw.Draw(grad)
for y in range(S):
    t=y/S; c=(int(255),int(214-30*t),int(40-30*t)); gd.line([(0,y),(S,y)],fill=c+(255,))
mask=Image.new('L',(S,S),0); ImageDraw.Draw(mask).rounded_rectangle([96,96,S-96,S-96],radius=900,fill=255)
bg.paste(grad,(0,0),mask)
# the game case, drawn upright on its own layer
W,H=1900,2600
case=Image.new('RGBA',(W+200,H+200),(0,0,0,0)); d=ImageDraw.Draw(case)
ox,oy=100,100
rr(d,[ox,oy,ox+W,oy+H],120,(33,30,43,255))                 # case shell
d.rectangle([ox,oy,ox+150,oy+H],fill=(22,20,30,255))         # spine edge
rr(d,[ox,oy,ox+150+120,oy+H],120,(22,20,30,255)); d.rectangle([ox+150,oy,ox+300,oy+H],fill=(33,30,43,255))
ix0,iy0,ix1,iy1=ox+260,oy+110,ox+W-110,oy+H-110             # the cover insert
rr(d,[ix0,iy0,ix1,iy1],70,(255,255,255,255))
d.rounded_rectangle([ix0,iy0,ix1,iy0+430],radius=70,fill=(232,41,60,255)); d.rectangle([ix0,iy0+300,ix1,iy0+430],fill=(232,41,60,255))
rr(d,[ix0+150,iy0+150,ix1-450,iy0+280],65,(255,251,236,255))  # title pill
# controller, fully inside the cover
cx=(ix0+ix1)//2; cy=iy0+1250
body=(40,38,52,255)
d.ellipse([cx-640,cy-150,cx-180,cy+420],fill=body); d.ellipse([cx+180,cy-150,cx+640,cy+420],fill=body)
rr(d,[cx-560,cy-260,cx+560,cy+180],230,body)
# d-pad
d.rounded_rectangle([cx-470,cy-95,cx-250,cy-15],radius=18,fill=(255,201,25,255)); d.rounded_rectangle([cx-400,cy-165,cx-320,cy+55],radius=18,fill=(255,201,25,255))
# face buttons
for (dx,dy,col) in [(360,-150,(234,51,64)),(250,-55,(46,120,230)),(470,-55,(36,170,90)),(360,40,(255,201,25))]:
    d.ellipse([cx+dx-52,cy+dy-52,cx+dx+52,cy+dy+52],fill=col+(255,))
# lines under (subtitle) and bottom band
rr(d,[ix0+150,iy1-560,ix0+800,iy1-480],40,(200,200,212,255))
d.rectangle([ix0,iy1-340,ix1,iy1-210],fill=(255,201,25,255))
case=case.rotate(-7,resample=Image.BICUBIC,expand=True)
# shadow
sh=Image.new('RGBA',case.size,(0,0,0,0)); sh.paste((90,50,0,110),(0,0),case.split()[3])
sh=sh.filter(ImageFilter.GaussianBlur(70))
px=(S-case.size[0])//2; py=(S-case.size[1])//2
bg.alpha_composite(sh,(px+40,py+110)); bg.alpha_composite(case,(px,py))
out=bg.resize((1024,1024),Image.LANCZOS)
import os
root=os.path.dirname(os.path.abspath(__file__))
out.save(os.path.join(root,'icon.png'))
out.save(os.path.join(root,'icon.ico'),sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
for name,px in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    p=os.path.join(root,'android/app/src/main/res/mipmap-'+name)
    for fn in os.listdir(p):
        if fn.endswith('.png'): out.resize((px,px),Image.LANCZOS).save(os.path.join(p,fn))
for px in (16,48,128):
    out.resize((px,px),Image.LANCZOS).save(os.path.join(root,'extension/icons/%d.png'%px))
