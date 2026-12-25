# Amber Spot

**India calls a stretch of highway a black spot after five serious crashes. Amber Spot lights it up after two, when they involve people walking, cycling or on a two-wheeler and one was serious.**

Road Safety Hackathon 2027, CoERS, IIT Madras · Theme 02, Protecting Two-Wheeler Riders and Pedestrians

![Amber Spot running on NH-2](site/readme-app.png)

## For the jury

| You want to see | Do this | Takes |
|---|---|---|
| The tool on a real highway | `npm start`, open http://localhost:4173/app.html and press play | 1 minute |
| The place this is about | http://localhost:4173/app.html#road=nh2&date=2016-05-25&km=497.75 | 30 seconds |
| Our numbers, recomputed in front of you | "Check our numbers" in the app, or `npm run bench` | 1 second |
| What luck looks like | "Could this be luck?" in the app, or `npm run shuffle` | 20 seconds |
| How it copes with a messy register | "Use your own register", then the sample file | 30 seconds |
| Every test | `npm test` | 5 seconds |
| What we promised before each unseen test, and what failed | [docs/protocol.md](docs/protocol.md) and its git history | 3 minutes |

## Theme and problem

A stretch of about 500 m of National Highway becomes an official black spot after five crashes with a death or grievous injury, or ten deaths, within three years. The wait is paid for by the people with nothing around them. In 2024 two-wheeler riders were 46.2% and pedestrians 20.6% of the 1,77,175 people killed on Indian roads.

Kilometre 497.75 of NH-2 shows what the wait costs. Riders came down there on 7 March, 8 March and 19 April 2015. The official rule was met on 25 May 2016. In between, three people were killed on that same half kilometre.

The rule also has a blind side. We took every crash on that highway, kept its date, and scattered the places at random. The official rule still named about 95 black spots, more than the 62 on the real road. Where traffic is heavy, five serious crashes in 500 m is close to average, so the rule cannot tell a dangerous place from a busy one.

## Solution overview

Amber Spot reads the crash register an office already keeps and gives each stretch a light.

- **Flashing amber: go and look.** Two crashes on different days involved someone on foot or two wheels, one was serious, and it is more than this road's average.
- **Steady amber: spend money here.** The pattern still holds after allowing for every stretch on the road that could have looked bad by luck.
- **Black: the official rule is met.** Shown for comparison.

For each light it shows the crashes behind it, the repair those crashes call for with the Indian Roads Congress standard, and a sheet the District Road Safety Committee can sign. After the work, it checks whether the repair helped.

**Who uses it:** the NHAI Project Director's office, a state road division or a District Road Safety Committee, about once a month.

## How it works

```
crash register (CSV) ─> engine/import.js ─> clean records, with a reason for every refused row
                                │
                                v
        engine/amber.js   flashing: repeats + serious + above this road's average (Poisson, p < 0.05)
                          steady:   p × number of stretches on the road < 0.05 (Bonferroni)
        engine/blackspot.js  India's official rule, on the same records
                                │
                                v
        engine/analyse.js  lights, days ahead, evidence ─> engine/fixes.js  repair, standard, known effect
                                │                          engine/followup.js  did it work? (empirical Bayes)
                                v
              app.html, index.html, bench/ and test/ all call this same code
```

- Same 500 m and same three years as the official rule, so the comparison is fair.
- When it judges a day, it reads only records dated up to that day.
- Minor crashes count. The official rule ignores them, and they come first.
- "Did it help?" expects a bad stretch to have a quieter year anyway, and only says *working* when the quiet is surprising.
- Plain JavaScript with no dependencies in the engine. It runs in the browser, so no crash record leaves the computer.

## Setup and run

Node 20 or newer. Nothing to install.

```bash
npm start
```
```bash
npm test
```
```bash
npm run bench
```

To repeat the British runs, download the two "last 5 years" files from [data.gov.uk Road Safety Data](https://www.data.gov.uk/dataset/cb7ae6f0-4be6-4935-9277-47e5ce24a11f/road-accidents-safety-data) and run:

```bash
node scripts/prepare_uk.mjs collision.csv casualty.csv && node bench/run.mjs uk
```

Add `urban` or `b` to the first command and use `uk-urban` or `uk-b` in the second for the other two sets.

## Data

| Data | What we used | Licence |
|---|---|---|
| [Accident severity data for Indian highways, Zenodo 7773156](https://doi.org/10.5281/zenodo.7773156) (NHAI and IL&FS Engineering records) | 3,253 rows, 3,244 usable, 3,229 inside the two highway sections | CC BY 4.0 |
| Road Safety Data, Department for Transport, Great Britain, 2021 to 2025 | 2,90,255 crashes on rural A, urban A and B roads | Open Government Licence v3.0 |

The raw Indian file is in `data/raw`, the cleaned one in `data/nhai.json`, and `scripts/prepare_nhai.mjs` turns one into the other. Category codes follow the paper published with the data (F1000Research 12:494).

## Results

**NH-2, Barwa-Adda to Panagarh, 123 km, 2015 to 2017, 1,846 crashes**

| | Flashing amber | Steady amber | Official rule |
|---|---|---|---|
| Places | 48 | 17 | 62 |
| Places if the same crashes fell at random | 47 | 0.9 | 95 |
| Serious crashes to walkers, cyclists and riders *after* the light | 242 | 131 | 226 |
| The same, against the road's average rate | 3.2 times | 6 times | 3.8 times |

Amber came first on **33 of the 62 black spots, a median of 251 days ahead**. The crashes still to come at flashing places included 43 deaths.

**Roads the rule had never seen: Great Britain, 2,90,255 crashes.** The bar was written down and committed before each run.

| Roads | Places that met India's rule | Amber first | Median days ahead |
|---|---|---|---|
| Rural A roads | 73 | 31 (42.5%) | 371 |
| Urban A roads | 1,171 | 881 (75.2%) | 467 |
| B roads | 150 | 104 (69.3%) | 527 |

### Where it fails

- **Pune to Solapur (NH-9).** Crashes there hardly come back to the same place. 41 stretches flashed and later saw only 30 of 185 serious crashes; 3 turned steady. A road like that needs work along its whole length. The file also has no 2016.
- **British rural A roads.** Amber was first on 42.5% of black spots. We had asked for half.
- **Steady lights in Britain.** 2.2 to 3.4 times the road's average, and on B roads no worse a place than an official black spot. We had asked for more, and published the miss.
- **A flashing light can be luck.** That is what the 47 in the table says, and why it only asks for a visit.
- **A plain count of walker and rider crashes** picks next year's places about as well as our list and sometimes better. Counting the right people early is what helps. The statistics say which lights to trust.
- **Night, rain and rural roads.** Both Indian highways are rural National Highways. On NH-2 the lights covered 44% of the serious crashes after dark and 38% of those in daylight. In rain it was 12 of 30, too few to lean on, and the weather column is shaky anyway: these files tick "mist or fog" in May (`npm run conditions`).
- The rule was designed on the Indian highways, so those numbers are not an unseen test. The British ones are.
- It only knows crashes that were written down with a place. No road has been repaired because of it yet.

## Demo and pitch

- Film, 2 minutes: [video/out/amber-spot-demo.mp4](video/out/amber-spot-demo.mp4)
- Pitch deck: [deck/amber-spot-deck.pdf](deck/amber-spot-deck.pdf) · [PowerPoint](deck/amber-spot-deck.pptx)
- Idea note: [docs/idea-note.md](docs/idea-note.md)
- Every claim and its source: [docs/facts.md](docs/facts.md)

## Team

| Name | Built |
|---|---|
| TEAM MEMBER 1 | FILL IN BEFORE SUBMITTING |

AI coding tools were used to write and test this project. The warn-early-and-prove-it idea grew out of our earlier project Telltale, which watches vehicle recalls. None of its code or data is used here.

MIT licence for the code. Data keeps its own licence, listed above.
