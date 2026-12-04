from PIL import Image, ImageDraw, ImageFilter

S = 1024
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# Yellow rounded tile with a soft vertical gradient
tile = Image.new("RGBA", (S, S))
for y in range(S):
    t = y / S
    r = int(255)
    g = int(214 - 40 * t)
    b = int(40 - 30 * t)
    ImageDraw.Draw(tile).line([(0, y), (S, y)], fill=(r, g, max(b, 0), 255))
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([24, 24, S - 24, S - 24], radius=210, fill=255)
img.paste(tile, (0, 0), mask)
d = ImageDraw.Draw(img)

# Game case (tilted slightly via separate layer)
case = Image.new("RGBA", (S, S), (0, 0, 0, 0))
c = ImageDraw.Draw(case)
x0, y0, x1, y1 = 300, 170, 724, 820
# shadow
sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ImageDraw.Draw(sh).rounded_rectangle([x0 + 22, y0 + 30, x1 + 22, y1 + 30], radius=40, fill=(120, 70, 0, 120))
sh = sh.filter(ImageFilter.GaussianBlur(18))
case.alpha_composite(sh)
c = ImageDraw.Draw(case)
c.rounded_rectangle([x0, y0, x1, y1], radius=40, fill=(34, 30, 44, 255))          # case shell
c.rectangle([x0, y0, x0 + 34, y1 - 10], fill=(22, 20, 30, 255))                     # spine
c.rounded_rectangle([x0 + 58, y0 + 36, x1 - 30, y1 - 36], radius=22, fill=(255, 255, 255, 255))  # cover sheet
c.rectangle([x0 + 58, y0 + 36, x1 - 30, y0 + 120], fill=(230, 40, 60, 255))         # top banner
c.rounded_rectangle([x0 + 58, y0 + 36, x1 - 30, y0 + 70], radius=22, fill=(230, 40, 60, 255))
c.rounded_rectangle([x0 + 100, y0 + 62, x0 + 300, y0 + 96], radius=17, fill=(255, 255, 255, 230))  # title bar

# Gamepad drawn on the cover
cx, cy = (x0 + 58 + x1 - 30) // 2, 540
pad = (40, 40, 52, 255)
c.rounded_rectangle([cx - 150, cy - 70, cx + 150, cy + 50], radius=60, fill=pad)
c.ellipse([cx - 170, cy - 40, cx - 60, cy + 120], fill=pad)
c.ellipse([cx + 60, cy - 40, cx + 170, cy + 120], fill=pad)
# d-pad
c.rectangle([cx - 122, cy - 22, cx - 62, cy + 2], fill=(255, 210, 40, 255))
c.rectangle([cx - 104, cy - 40, cx - 80, cy + 20], fill=(255, 210, 40, 255))
# buttons
for (bx, by, col) in [(cx + 92, cy - 30, (230, 40, 60)), (cx + 122, cy - 4, (40, 170, 90)),
                      (cx + 62, cy - 4, (50, 120, 230)), (cx + 92, cy + 22, (255, 210, 40))]:
    c.ellipse([bx - 15, by - 15, bx + 15, by + 15], fill=col + (255,))
# little stars / sparkle and bottom stripe
c.rectangle([x0 + 58, y1 - 110, x1 - 30, y1 - 70], fill=(255, 205, 30, 255))
c.rounded_rectangle([x0 + 100, y1 - 160, x0 + 250, y1 - 135], radius=12, fill=(200, 200, 210, 255))

case = case.rotate(-8, resample=Image.BICUBIC, center=(S // 2, S // 2))
img.alpha_composite(case)

img.save("icon.png")
img.resize((256, 256), Image.LANCZOS).save("icon256.png")
img.save("icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("ok")
