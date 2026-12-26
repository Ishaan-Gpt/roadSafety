"""Paints the deck's backgrounds from the homepage's own stills and limewashed wall.
Usage: python3 deck/backdrops.py   (needs Pillow)"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent
STORY = HERE.parent / 'site' / 'story'
W, H = 1920, 1080
INK = (22, 18, 16)


def shade(img, amount):
    """Darken img with amount(x, y) in 0..1, worked out on a small grid and scaled up."""
    mask = Image.new('L', (192, 108))
    mask.putdata([round(255 * max(0, min(1, amount(x / 191, y / 107)))) for y in range(108) for x in range(192)])
    return Image.composite(Image.new('RGB', img.size, INK), img, mask.resize(img.size, Image.BICUBIC))


def still(n):
    return Image.open(STORY / 'stills' / f'{n}.webp').convert('RGB').resize((W, H), Image.LANCZOS)


ease = lambda t: (lambda c: c * c * (3 - 2 * c))(max(0, min(1, t)))

# the wall: limewash under a yellow head with a torn edge, like the stone itself
wall = Image.open(STORY / 'wall' / 'wash.webp').convert('RGB').resize((W, W), Image.LANCZOS).crop((0, 300, W, 300 + H))
wall = Image.blend(wall, Image.new('RGB', (W, H), (247, 246, 240)), 0.45)
cap = Image.open(STORY / 'wall' / 'cap.webp').convert('RGBA')
cap = cap.resize((W, 290), Image.LANCZOS)
wall.paste(cap, (0, -34), cap)
wall.save(HERE / 'bg' / 'wall.jpg', quality=88)

shade(still(1), lambda x, y: max(0.80 * (1 - ease((x - 0.30) / 0.38)), 0.86 * ease((y - 0.52) / 0.20))).save(HERE / 'bg' / 'dawn.jpg', quality=88)
shade(still(4), lambda x, y: 0.80 - 0.62 * ease((x - 0.60) / 0.12) * ease((y - 0.50) / 0.12)).save(HERE / 'bg' / 'night.jpg', quality=88)
shade(still(4), lambda x, y: 0.82).save(HERE / 'bg' / 'cover.jpg', quality=88)
shade(still(7), lambda x, y: max(0.84 * (1 - ease((x - 0.36) / 0.16)), 0.72 * (1 - ease((y - 0.10) / 0.16)))).save(HERE / 'bg' / 'dusk.jpg', quality=88)
shade(still(7), lambda x, y: 0.90).save(HERE / 'bg' / 'close.jpg', quality=88)
print('painted', [p.name for p in sorted((HERE / 'bg').iterdir())])
