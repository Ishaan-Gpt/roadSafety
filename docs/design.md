# Design of the story page

`index.html` is the story. `app.html` is the working tool. This page says how the story was designed and why.

## The idea

The logo, the film and the page all needed one picture that is true, local and easy to remember. Five were drawn up.

| Idea | Why it was left or kept |
|---|---|
| 1. A traffic light | Every road-safety project has one, and highways like this one have none |
| 2. A map with dots | It is what the tool already is, and nobody has ever cared about a dot |
| 3. A warning light on a dashboard | It speaks to a driver in a car, and our people are outside the car |
| 4. Headlights catching reflective signs | Beautiful at night, but it shows a sign that is already there |
| **5. The kilometre stone as the witness** | **Kept.** It has stood at the place all along, it already carries the number the register uses, and a yellow cap can light up |

So the whole page stays beside one stone, kilometre 497.75 of National Highway 2, and then rises until all 123 km are in view.

## The reference

The layout, rhythm and pacing follow **[Whiteout, An Ascent](https://whiteout.overvac.com/) by OVERVAC** (Awwwards Honorable Mention, 20 September 2026). It is a climb told on one full-screen canvas, with six chapters and hardly any words, and it treats a hard subject quietly. All credit for that form is theirs.

It was studied live on 25 December 2026 in an automated browser, at 1440x900 and 390x844: twelve scroll positions at each size, the opening, the computed type sizes and positions, and how far the picture trails the scroll. We did not copy its source, shaders, words, typefaces, pictures or name. The comparison sheets are working files and stay out of this repository, because their frames belong to them.

### What was matched, and what it became

| Whiteout | Amber Spot |
|---|---|
| One fixed canvas under a tall native scroll, one continuous camera path | The same. One Bengal roadside, one path, from knee height to a kilometre up |
| Six chapters of 1.75 screens each (about 1.4 on a phone) | Six chapters. Four of 1.75, the wait 2.1, the road 3.4 (1.4, 1.8 and 3 on a phone) |
| Dark opening: wide wordmark, a hairline that fills, one tiny line | The name being painted, a dashed road line that fills as the world is really built, one small line |
| Altitude as a large live number, top left, with the unit and the gain below | The date, with the year and the crashes on record at this stone below |
| Oxygen joins in the fourth chapter | Days since our rule lit the stone join in the fourth chapter and stop at 402 |
| Chapter number, short rule, chapter name, top right | The same |
| A route line on the right with camps, spaced by altitude, and a moving mark | The road as a line with six kilometre stones, spaced by date. The empty stretch between July and March is the real gap |
| Title 113.8 px at 1440, one line below it, two lines of body, always in the same place lower left | The same sizes and place |
| Letters come out of a blur one after another, tied to the scroll, and leave the same way, with the picture alone in between | The same |
| Snow close to the lens | Dust in March, rain in June, kash fluff in October, mist in January |
| The death zone goes dark, the summit opens into light | The two nights in March are the darkest, then the whole road opens in a long dusk |
| One quiet action at the end | Open the tool, with the film beside it |

### What is deliberately different

- **Open the tool is on every screen**, in the lower right corner. A visitor who already knows why they came should not have to scroll.
- **No small number above the titles, and no spaced capitals.** The line under each title is an ordinary sentence.
- **The last chapter is longer.** Three years pass over 123 km there, and each light needs its own moment.
- **The numbers are not decoration.** The date, the counts, the rail and every lamp are read from `site/story/road.json`, which `scripts/story-data.mjs` writes from the same frozen engine as the tool. Run it with `--check` to compare.
- **After the sixth chapter the page goes on**, because a judge needs the proof. It is described below.
- **Reduced motion, no WebGL or no JavaScript** give the same words over still pictures.
- **Shade behind the words.** Their lettering fades into pale snow in places. Ours has to stay readable, so the picture holds back its brightest paint just behind the words. Small text measured at least 4.5 to 1 against what is really behind it, at 35 positions of the six chapters on both sizes.

## The second half

A limewashed wall with a yellow head slides up over the evening, so the proof is written on something like the kilometre stone itself. The frame, the sizes and the places stay the same; only the ink changes from lime to black.

| Part | What it says | How |
|---|---|---|
| Luck? | About 47 places flash even when the crashes are scattered at random, so flashing only asks for a visit. Steady comes on about once | The same three counts on the real road and on a scattered one. The scattered lights are the first three of the hundred rounds in `bench/shuffle.mjs`, at the kilometres where they fell, and the button goes through them |
| The proof, The limits | The results, and the places where it does not work | Two parts set exactly alike, one after the other: one figure, one sentence, one paragraph and three painted lines each |
| Tomorrow | From the register to the check afterwards, in five steps | The wall stands still while the steps pass. The pictures are the real tool, taken by `scripts/capture-app.mjs` |
| The film | The film | The file in `video/out`. If it is not there, the section and the link to it take themselves away |
| Go and look | Somebody has stopped beside the stone | The live world again, at dusk, with one figure nobody should take for a real person |

The wall, its yellow head, its red foot and the shadow of the neem branch are painted by `scripts/paint-wall.mjs`.

## The world

Everything in the picture is built and painted in code: the stone, the palash tree, the paddy, the palms, the kilns, the sky. There are no downloaded models or photographs. The page draws with three.js, kept in `site/vendor/three` with its licence, and nothing is fetched from another site.

- **Light.** The road runs west here, so the sun comes up behind the reader and lights the face of the stone, and goes down over the road at the end.
- **Leaves.** Crowns are made of small cards cut to leaf shapes, so a tree has a ragged edge and thins out as the year turns.
- **Colour.** Lime wash, tar, brick earth and wet green. Amber is only ever the light, never a decoration.
- **Lettering.** Titles are in Yatra One, whose shapes come from hand-painted signs. Everything else is Anek Latin.
- **Weather.** The year at the stone runs through the seasons as they fall there: palash in March, storms in June, kash in October, mist in January. On the night of 19 July no rain falls, because the record for that crash says the weather was clear.
- **The people.** A woman on foot, a cyclist and a lorry go past, and at the very end somebody stops. No crash, injury or body is shown anywhere. The three deaths are a stroke on the stone and a change in the date.
- **The long view.** Each lamp stands at its true kilometre and lights on its true day. The bends of the road, the river and the fields are drawn by hand, and are not a map.
- **The light is a replay.** Nobody ran Amber Spot in 2015. The lamp shows the day the rule would have lit this place, using only the records dated up to that day.

## Making and checking it

| Command | What it does |
|---|---|
| `node scripts/story-data.mjs` | writes `site/story/road.json` from the engine; `--check` only compares |
| `node scripts/paint-wall.mjs` | paints the wall |
| `node scripts/capture-app.mjs` | takes the pictures of the tool |
| `node scripts/capture-story.mjs` | takes the still pictures and `site/og.jpg` from the live page |
| `node scripts/check-story.mjs` | opens the page on a desktop, a phone, with reduced motion and without JavaScript, and compares every figure with `docs/facts.md` |

One frame costs 18 to 39 draw calls. That is up to 271,000 triangles on a desktop and 134,000 on a phone. The picture lowers its own resolution when frames come late, and stops drawing when it is off the screen or the tab is hidden. It was built and checked on a machine without a graphics card, so the frame rate on real laptops and phones has not been measured.
