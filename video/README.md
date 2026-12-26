# The Amber Spot film

**Status: this folder holds the tools and an earlier version's script. The film for the current entry is not in here.**

1 minute 56 seconds, 1920x1080, 24 frames a second. Everything in it is made by the code in this folder: the world is path traced, the app is the real `app.html` being used, the sound is synthesised, and the voice is a neural voice reading `film.json`.

## How it is put together
| Part | Where | What it does |
|---|---|---|
| Script | `film.json` | every sentence, its order and the pause after it |
| Voice and clock | `audio/voice.py`, `audio/timeline.py` | speaks each line and writes down when every word is said. Everything else hangs on those times |
| World | `world/` | the stone, the road, the fields and the people, built in Blender from Python and traced on the processor. `story.py` holds what happens and when, `plan.py` the hour and the weather, `film.py` films it |
| App | `takes/app.mjs`, `tools/take.mjs` | one uncut take of the real app: real mouse events, its clock stepped a film frame at a time |
| Picture | `engine/`, `shots/` | lays the world, the take, the haze between them, the words and the grain together in a browser canvas |
| Sound | `audio/sound.py`, `audio/mix.py` | feet, tyres, rain, silence and strings, all made from noise and sines, then mixed under the voice |

The opening is a reconstruction from this highway's own crash records, and says so on screen. Every number is from `docs/facts.md`.

## Rebuild it
Needs Node 20 or later with Playwright, FFmpeg, and Python 3.13 (the version Blender's Python package asks for).

```
npm install
python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
npm run voice            # speaks the lines, needs a connection
npm run prepare-world    # lettering on the stone, the lorry's tailboard, the marks in the earth
npm run world            # films the world into build/world, a few seconds a frame, carries on where it stopped
(cd .. && npm start) &   # the app on port 4173
npm run record           # the app take, into rec/ (give a new take a new name with OUT=...)
npm run sound
npm run export           # out/amber-spot-demo.mp4
```

`npm run serve` and open `/preview.html` to scrub through the film. `node tools/sheet.mjs out/sheet.jpg 6 every 3` makes a contact sheet with the seconds on it.
