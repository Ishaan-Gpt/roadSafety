"""python world/still.py ROW out.jpg [width] [spp]   one moment of the place"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
t0 = time.time()
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
import plan, place, render
from develop import develop
from PIL import Image
TMP = os.environ.get('TMPDIR', '/tmp') + '/still.exr'
row, out, w, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1280, int(sys.argv[4]) if len(sys.argv) > 4 else 16
p = place.Place(1.0)
print('built', round(time.time() - t0, 1), 's')
k = getattr(plan, row)
eye, to = [float(v) for v in os.environ.get('EYE', '-.62,-2.75,.60').split(',')], [float(v) for v in os.environ.get('TO', '.46,0,.60').split(',')]
p.look(eye, to, float(os.environ.get('MM', 32)), float(os.environ.get('F', 2.8)), focus=float(os.environ.get('FOC', 2.72)))
p.set(k)
render.quality(w, spp, 0, False)
for i in range(int(os.environ.get('REP', 1))):
    p.cam.location.x += .001 * i
    print('rendered', round(render.shoot(TMP), 1), 's')
a = render.read(TMP)
print('mean', a.mean((0, 1)), 'max', a.max())
Image.fromarray((develop(a, k['ev'], sat=k['sat'], tint=k['tint']) * 255 + .5).astype('uint8')).save(out, quality=93)
