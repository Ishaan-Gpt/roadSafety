# The two made-up "proof" photos for the demo, painted over our own picture of the place, with camera data inside like a phone's.
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
W, H = 1200, 900
src = Image.open('site/story/stills/1.webp').convert('RGB')
base = src.crop((820, 130, 1600, 715)).resize((W, H), Image.LANCZOS)
POSTS = [(1010, 640, 1.0), (770, 470, .52)]  # foot x, foot y, scale
BOARD = [(772, 604), (948, 590), (954, 716), (778, 730)]  # clock/main.js writes the one-time code here
def board(im, lit):
    d = ImageDraw.Draw(im, 'RGBA')
    d.line([(862, 700), (866, 812)], fill=(92, 70, 48, 255), width=12)
    d.polygon([(x + 6, y + 7) for x, y in BOARD], fill=(20, 20, 18, 90))
    d.polygon(BOARD, fill=(214, 204, 176, 255) if lit else (244, 245, 238, 255), outline=(60, 58, 52, 255))
    return im
def posts(im, lit):
    d = ImageDraw.Draw(im, 'RGBA')
    for x, y, s in POSTS:
        top, w = y - 590 * s, max(2, 13 * s)
        d.polygon([(x - w / 2, y), (x + w / 2, y), (x + w / 3, top), (x - w / 3, top)], fill=(58, 64, 66, 255))
        d.line([(x, top), (x + 105 * s, top - 26 * s)], fill=(58, 64, 66, 255), width=max(2, int(8 * s)))
        d.rounded_rectangle([x + 88 * s, top - 40 * s, x + 168 * s, top - 18 * s], radius=5 * s, fill=(255, 238, 190, 255) if lit else (70, 76, 78, 255))
        d.rectangle([x - 12 * s, y - 150 * s, x + 12 * s, y - 118 * s], fill=(233, 237, 228, 255))
    return im
day = posts(base.copy(), False)
night = ImageEnhance.Color(base).enhance(.5)
night = ImageChops.multiply(night, Image.new('RGB', (W, H), (38, 52, 84)))
glow = Image.new('RGB', (W, H), 0); g = ImageDraw.Draw(glow)
for x, y, s in POSTS:
    hx, hy = x + 128 * s, y - 616 * s
    g.polygon([(hx - 20 * s, hy), (hx + 20 * s, hy), (hx + 330 * s, y + 60 * s), (hx - 420 * s, y + 60 * s)], fill=(120, 92, 48))
    g.ellipse([hx - 430 * s, y - 40 * s, hx + 340 * s, y + 120 * s], fill=(210, 160, 88))
glow = glow.filter(ImageFilter.GaussianBlur(34))
warm = ImageChops.multiply(base, glow.point(lambda v: min(255, int(v * 1.25))))
night = ImageChops.add(night, warm)
halo = Image.new('RGB', (W, H), 0); g = ImageDraw.Draw(halo)
for x, y, s in POSTS: g.ellipse([x + 128 * s - 75 * s, y - 616 * s - 60 * s, x + 128 * s + 75 * s, y - 616 * s + 75 * s], fill=(235, 190, 110))
night = posts(ImageChops.add(night, halo.filter(ImageFilter.GaussianBlur(26))), True)
def save(im, path, when, lat, lon):
    e = Image.Exif(); e[0x010F] = 'Demo'; e[0x0110] = 'Made-up photo, Amber Spot demo'
    sub = e.get_ifd(0x8769); sub[0x9003] = when
    dms = lambda v: (float(int(v)), float(int(v % 1 * 60)), round(v * 60 % 1 * 60, 2))
    gps = e.get_ifd(0x8825); gps[1], gps[2], gps[3], gps[4] = 'N', dms(lat), 'E', dms(lon)
    im.save(path, quality=86, exif=e)
# Positions are made up and only have to agree with each other: we have no surveyed coordinates for this kilometre.
board(day, False); board(night, True)
save(day, 'site/clock/demo-day.jpg', '2015:08:14 14:10:00', 23.60010, 87.20010)
save(night, 'site/clock/demo-night.jpg', '2015:08:14 19:45:00', 23.60018, 87.20022)
