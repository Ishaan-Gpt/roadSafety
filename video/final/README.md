# The films for the entry

| Film | File | What it is |
|---|---|---|
| 1 | `amber-spot-demo-720p.mp4` | 1:51. Real recordings of the clock, the dashboard and the pipeline, with the site's own drawings for the hook and the close |
| 2 | `amber-spot-cinematic-720p.mp4` | 1:52. A 3D story in the site's own live world. The working part shows only the dashboard (real recordings) and the agent pipeline (animated in 3D) |
| 3 | `amber-spot-demo-v2-720p.mp4` | 1:55. Film 2 with the proof camera (a real recording of `camera.html?demo`) in place of the phone line. Made in `v3/`: only the camera shot is rendered, and it is spliced into film 2 |

Every number comes from `docs/facts.md`. Crashes are real records from 2015 to 2018; the people, repairs and photos are made up, and both films say so on screen all the way through.

## Make them again
Run `node scripts/serve.mjs 4173` in the repo and keep it going. Needs Node with Playwright, FFmpeg, and Python with edge-tts, numpy, scipy and soundfile.

```
cd video/final
for t in clock dash send phone phonedash; do node takes/record.cjs $t; done   # send was filmed with VH=1080
VH=1500 node takes/record.cjs case
mkdir -p build && cp ../../site/story/stills/*.webp build/
python3 voice.py && python3 timeline.py && python3 score.py && python3 mix.py
node render.cjs film 24 1280 out.mp4

cd v2      # film 2: put three.js r188 and BufferGeometryUtils.js in v2/three, with all.js exporting both
python3 voice.py && python3 timeline.py && python3 score.py && python3 mix.py
node render.cjs film 24 1280 out.mp4 6
```
`film.js` holds the shots, each tied to a spoken word. `v2/cine.js` is the road, camera and lens; `v2/office.js` is the desk room with the screens and the pipeline.
