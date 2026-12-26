# Amber Spot

**"Fixed" needs proof. When someone walking, cycling or on a two-wheeler is badly hurt on a highway, Amber Spot starts a one-year clock at that place. It does not pass a claim of "fixed" until the proof matches how people were hurt there.**

Road Safety Hackathon 2027, CoERS, IIT Madras · Theme 02, Protecting Two-Wheeler Riders and Pedestrians

![The clock refusing a daylight photo at a place where a rider was killed after dark](site/clock/shot.png)

> A rider was killed near kilometre 497.75 of NH-2 at about 9 pm. The contractor sends a repair photo. **Not accepted: this photo was taken at 2:10 pm.**

The road, the crashes, their dates and their hours are real. The contractor, the engineer, the site findings and the two repair photos are made up for the demo, and the tool says so on screen.

**Try it now, nothing to install:** [the clock, with a guided demo](https://ishaan-gpt.github.io/roadSafety/clock.html?demo) · [the story](https://ishaan-gpt.github.io/roadSafety/) · [the map](https://ishaan-gpt.github.io/roadSafety/app.html)

## USPs — why Amber Spot is different

- **“Fixed” needs proof.** Evidence must match the crash time, place and harm type; a daylight photo cannot prove a night-crash hazard was fixed.
- **The crash starts the clock.** Police crash record opens it; contractor cannot open, edit or delete it.
- **Built on repeat-crash evidence.** On NH-2, 394 of 584 serious walker/cyclist/rider crashes came within a year of an earlier crash at same place, vs about 283 if scattered evenly along the road, and about 347 if scattered only where other crashes happened.
- **The engineer decides.** Tool only refuses inadequate proof; it never certifies safety by itself.
- **An old photo is caught.** Its own time has to be later than the site visit, and it must show a four-letter code drawn from a random number when the site visit is written down. The engineer reads it off the board.
- **Two offices, one file.** The case file travels between computers. If an entry differs from the copy the other side already holds, or a photo was swapped, it is turned away.
- **No server, less exposure.** Runs in browser; crash records and photos leave the computer only when you send the case file.

## For the jury

| You want to see | Do this | Takes |
|---|---|---|
| The refusal, step by step | [open the demo](https://ishaan-gpt.github.io/roadSafety/clock.html?demo), or `npm start` and http://localhost:4173/clock.html?demo | 1 minute |
| Every rule it checks a claim against | [engine/proof.js](engine/proof.js), about 100 lines | 2 minutes |
| Two offices sharing one case | on `/clock.html`, **Send case file**, then **Open a case file** in another browser | 1 minute |
| Our numbers, counted again | `node bench/clocks.mjs` | 5 seconds |
| The map of the whole highway | [open the map](https://ishaan-gpt.github.io/roadSafety/app.html), press play | 1 minute |
| What luck looks like | "Could this be luck?" on the map, or `npm run shuffle` | 20 seconds |
| Every test | `npm test` | 5 seconds |
| Where it fails | [below](#where-it-fails) | 1 minute |

## Theme and problem

Two-wheeler riders were 46.2% and pedestrians 20.6% of the 1,77,175 people killed on Indian roads in 2024. Finding the dangerous places is not the main thing missing. By a March 2026 reply in Parliament, 16,542 black spots had been identified on National Highways and 6,649 had a permanent repair ([Business Standard](https://www.business-standard.com/india-news/highway-black-spots-new-penalties-for-contractors-but-repairs-lag-126102300940_1.html)).

After a crash, somebody says the place has been dealt with. We found no public tool that checks whether what was done has anything to do with how people were hurt. On NH-2 the same place keeps coming back: **394 of 584** crashes that killed or badly hurt a walker, cyclist or rider came within a year of an earlier one at the same place. Scatter them evenly along the road and it is about 283. Scatter them only onto places where some other crash happened, a harder test because towns and junctions keep their share, and it is about 347, never above 372 in 200 rounds. That is true of NH-2. It is not true of every road ([below](#where-it-fails)).

**A parliamentary committee has asked for repairs to be checked again.** In March 2025 the standing committee on transport called unrepaired black spots "a significant governance failure" and asked for safety audits 3 and 12 months after every repair, [as reported](https://vajiramandravi.com/current-affairs/fixing-indias-highway-black-spots/). In April 2026 the Supreme Court ordered a published black spot list within 45 days, with lighting to follow ([In Re: Phalodi Accident, 2026 INSC 388](https://www.verdictum.in/supreme-court/in-re-phalodi-accident-v-national-highways-authority-of-india-2026-insc-388-safety-commuter-article-21-morth-1612354)). We worked from reports of both, not the originals.

## Solution overview

A clock that only a crash record can start, and a check that can say no.

**Who uses it.** Two people who do not fully trust each other: the safety manager of the company that builds or runs the road, and the authority's engineer who has to sign.

**Why they would.** The road ministry's model building contract of October 2026 puts a price on a second crash. Under [clause 14.4](docs/contract-clause.md) ([ministry PDF](https://morth.gov.in/backend/documents/uploaded/1792178645_LWQMT8sOuy.pdf), pages 73 and 74), the contractor pays when another accident comes within one year and 500 m of an earlier one, someone is killed or badly hurt (the wording leaves open whether that is needed at the first accident too), and the crash investigation finds a defect in the project: ₹25 lakh for each death and ₹10 lakh for each grievous injury, then ₹50 lakh and ₹25 lakh for a third. The year runs from the crash or from the day the remedy was finished, whichever is later. That is how our clock works.

**The gap we fill.** The same clause has the contractor appoint the auditor who investigates the crash, within 15 days. So the side that may have to pay also pays for the finding on whether it must. The authority's engineer reports when the remedy is finished, and the authority decides whether short or long term work is needed, but the clause names no check of the remedy against how people were hurt. Amber Spot is that check: it starts from the police list, not the contractor's report, and the authority's engineer decides.

**What to keep in mind.** It is a model contract. It binds a contractor only once it is in that project's own agreement, the amounts are in brackets to be set there, and it was not in force on the old roads we replay. It also counts every kind of road user, while our clocks count only people walking, cycling or on two-wheelers.

**What we have not shown.** We have no count of how often a place is wrongly called fixed. Nobody publishes one that we could find. Counting refused claims in a first trial would be the first number.

**What it costs.** The software needs no server and no licence. The cost is people's time. Our own estimate for a road like NH-2, 123 km with about 70 new clocks a year:

| For each clock | How much | Rupees, assumed |
|---|---|---|
| Site visit, proof visit after dark, and the 3 and 12 month looks | 4 visits, two people and a vehicle | 4 × ₹3,000 |
| Engineer reads the claim and decides | 1 hour | ₹1,500 |
| **70 new clocks a year** | 280 visits, 70 hours | **about ₹9.5 lakh a year** |
| **All 195 serious crashes a year, if each needs a new round** | 780 visits, 195 hours | **about ₹26 lakh a year** |

The rates are our assumptions, not quotes. The true cost lies between the two, because a crash at a place whose repair is still open needs no new round. The repair itself is paid for by whoever the contract already says. The model contract charges ₹25 lakh for one death at a second crash.

## How it works

1. **A crash record starts the clock.** It comes from the police list. The contractor cannot open, edit or delete a clock.
2. **The worst places come first.** Places whose crashes are hardest to blame on luck go to the top of the list.
3. **The contractor writes down what was wrong.** "Rider's fault" is allowed. It stays on file, and once the other side has a copy it cannot be dropped unseen. They also record where they stood.
4. **"Fixed" has to be shown.** The tool gives a code to write on a board in the photo. It reads the time and position inside the photo. It checks them against the crashes and the site visit, and it checks whether the work fits. If a photo has no position the tool says "not checked", and the engineer has to vouch for the place.
5. **An engineer decides.** They read the code off the board and look at the work. The tool can refuse a claim. It never accepts one by itself.
6. **A year has to pass.** The clock restarts from the day on the accepted photo. The engineer is asked to look again at 3 and 12 months. If somebody is badly hurt there again, both sides see the whole history.

| A claim comes back when | Because |
|---|---|
| there is no photo, or its time is missing | saying so is not proof |
| the photo is older than the last crash or the site visit | it cannot show the repair |
| the camera was more than 250 m from the site visit, or nowhere near the road | it is another place |
| people were hurt after dark and the photo was taken in daylight, worked out from the sun for that day and road | daylight cannot show what they could not see |
| the work leaves a serious crash unanswered | the danger that hurt that person is still there |
| the record does not say why a crash happened, and no safety audit was done | no repair can be matched to it yet |
| the same photo was sent before, anywhere | one photo cannot prove two repairs |
| the picture is blank | there is nothing for the engineer to look at |

```
police crash list (CSV) ─> engine/import.js ─> engine/clock.js   one-year clocks, strikes, possible double entries
                                                    │   order from engine/amber.js (lights tested against luck)
                                                    v
contractor's claim: photo + place + work ─> engine/proof.js   reads the photo's own time (EXIF), says no and why
                                                    │
                                                    v
                          the engineer accepts or rejects ─> engine/file.js   each entry carries the last one's fingerprint
                                                    │
                                                    v
                                      a year without a serious crash, or the clock starts again
```

**Which clock first** comes from the two lights we had already built and tested. *Flashing*: walker and rider crashes repeat, one was serious, and it is more than this road's average. *Steady*: it still holds after allowing for every stretch on the road that could have looked bad by luck. After a serious crash at a steady place, another followed within the year 68 of 69 times. Where there was no light it was 115 of 186.

Plain JavaScript, no dependencies in the engine. No crash record or photo leaves the computer unless you send the case file.

**Why 250 m and one year?** The model contract uses 500 m and one year. We kept the year and start at half the distance, because one repair rarely covers 500 m each way. The page has a switch to 500 m for the contract's own count. At 500 m, 467 of the 584 crashes on NH-2 are repeats, against 414 scattered evenly and 440 scattered where other crashes happened (highest 456).

## Setup and run

Node 20 or newer. Nothing to install.

```bash
npm start
```
```bash
npm test
```
```bash
node bench/clocks.mjs
```

The story page is at http://localhost:4173, the clock at `/clock.html` and the map at `/app.html`. Open `/clock.html?as=contractor` and `/clock.html?as=engineer` in two tabs of one browser to see both sides at once. On two computers, send the case file across. `node scripts/check-clock.mjs` runs that whole exchange in a real browser, and tries to cheat it.

To repeat the British runs of the lights, download the two "last 5 years" files from [data.gov.uk Road Safety Data](https://www.data.gov.uk/dataset/cb7ae6f0-4be6-4935-9277-47e5ce24a11f/road-accidents-safety-data) and run:

```bash
node scripts/prepare_uk.mjs collision.csv casualty.csv && node bench/run.mjs uk
```

## Data

| Data | What we used | Licence |
|---|---|---|
| [Accident severity data for Indian highways, Zenodo 7773156](https://doi.org/10.5281/zenodo.7773156) (NHAI and IL&FS Engineering records) | 3,253 rows, 3,244 usable, 3,229 inside the two highway sections | CC BY 4.0 |
| Road Safety Data, Department for Transport, Great Britain, 2021 to 2025 | 2,90,255 crashes on rural A, urban A and B roads | Open Government Licence v3.0 |

The raw Indian file is in `data/raw`, the cleaned one in `data/nhai.json`, and `scripts/prepare_nhai.mjs` turns one into the other. Category codes follow the paper published with the data (F1000Research 12:494).

## Results

**Does a one-year clock make sense?** (`bench/clocks.mjs`)

| | NH-2, 123 km, 2015 to 2017 | NH-9, 105 km |
|---|---|---|
| Crashes that killed or badly hurt a walker, cyclist or rider | 584 | 185 |
| Within a year and 250 m of an earlier one | **394** | 40 |
| Scattered evenly along the road (200 rounds) | 283, highest 309 | 28.7, highest 42 |
| Scattered only where other crashes happened, the harder test | 347, highest 372 | 39.5, highest 53 |
| Leaving out possible double entries | 390 of 580 | 40 of 185 |
| Places where the clock had to restart | 107 | 36 |
| Of those, somebody was hurt after dark | 94 | 27 |

So on NH-2, a daylight photo would have been the wrong proof at 94 of the 107 places that mattered most. "After dark" means the sun was more than 6 degrees below the horizon on that day.

**Do the lights point at the right places?** NH-2, against the official rule on the same records:

| | Flashing amber | Steady amber | Official rule |
|---|---|---|---|
| Places | 48 | 17 | 62 |
| Places if the same crashes fell at random | 47 | 0.9 | 95 |
| Serious walker and rider crashes afterwards | 242 | 131 | 226 |
| The same, against the road's average rate | 3.2 times | 6 times | 3.8 times |

Scatter the crashes and the flashing places see 72 serious crashes afterwards, not 242. None of 100 rounds came near.

**Roads the lights had never seen:** 2,90,255 British crashes, with pass marks written down first. Our light came before India's rule at 1,016 of 1,394 places. We never ran the luck test for the lights on British roads, and on NH-2 being first turned out to be no better than luck, so we do not lean on it. Every pass and fail is in [docs/protocol.md](docs/protocol.md).

**The one-year clock on roads it was not built on.** We wrote the pass mark down first: more repeats than in every one of 100 scattered rounds ([amendment 3](docs/protocol.md), `node bench/clocks-uk.mjs`).

| Great Britain, 2021 to 2025 | Serious walker and rider crashes | Again within a year and 250 m | Scattered, average and highest | |
|---|---|---|---|---|
| Urban A roads | 21,961 | 7,212 | 6,610, 6,761 | pass |
| Rural A roads | 10,000 | 590 | 647, 710 | **fail** |
| B roads | 10,057 | 1,232 | 1,192, 1,263 | **fail** |

So crashes coming back to the same place is something we have shown for NH-2 and for British town roads. It is not a law. The clock does not need it to be: it asks for proof after every serious crash, wherever that is. What changes from road to road is how much weight the order of the list can carry.

### How we tried to cheat it

Two strict AI reviews attacked the proof check on 26 December 2026. These tricks got through at first. Each is now refused, and each is a test.

| Trick | Now |
|---|---|
| A photo taken in Delhi | the camera was not near this road |
| Street lights claimed for a rider who skidded | lights answer a night crash only when the record names nothing more exact |
| 6 pm in June called "after dark" | the sun was still up |
| A photo older than the site visit | it cannot show the code given out there |
| One photo for two places | caught even while the first is still waiting |
| A blank white picture | nothing to look at |
| A refused claim renamed "passed" by hand, with every fingerprint worked out again | the other side judges it again and turns the file away |
| A decision forged in the engineer's name | turned away at the engineer's own desk. A third person could still be fooled |

**What still gets past it:** a picture edited with skill, a site visit recorded at the wrong place on the same road (the engineer gets a map link), and work ticked but never done (the engineer is told which ticks no crash called for). That is why the tool never accepts anything itself.

### Where it fails

- **It failed two of three British road types,** and NH-9. See the table above.
- **NH-9 is not proven.** 40 repeats are what luck gives there (39.5 on the harder test). Crashes hardly come back to the same place, and a road like that needs work along its whole length. Its file also has no 2016.
- **A photo can still be faked.** The code stops an old photo, not a skilled edit, and an engineer has to read it. Time and position inside a photo can be rewritten with free tools. A police list can miss a crash. The tool can compare the contractor's list with the police list and show what is missing. It cannot see a crash nobody wrote down.
- **There are no logins.** The case file shows a change only against a copy the other side already holds. A first copy has nothing to be compared with, and nothing proves who typed an entry. A real trial needs accounts on the authority's own system.
- **It checks proof, not workmanship.** Passing means the claim is worth an engineer's visit.
- **Many second crashes on a busy road are luck.** Scatter them and 283 to 347 still come. A clock asks for a check. It does not say whose fault it was.
- **68 of 69 counts the same few places more than once,** and the lights were designed on this road.
- **The records have oddities.** Two pedestrian deaths near km 497.75 (records 636 and 639) have the same hour, a day apart, and may be one crash typed twice. The clock shows such pairs and does not count the second as a strike.
- **A flashing light can be luck,** as the 47 says. At least one steady light also came on in 59 of 100 scattered roads.
- **A plain count of walker and rider crashes** picks next year's places about as well as our list, sometimes better. The statistics say which lights to trust.
- **British runs we failed:** rural A roads (first at 42.5% where we had asked for half) and the steady light on B roads.
- **Nobody has used it on a road yet,** and we have no repair records for these highways.

## Closest to us

[Haz-Track](https://github.com/Am-berneal/haz-track-prototype), another entry this year, also refuses to close a hazard without a photo and counts how often a "fixed" one is reopened. It starts from a citizen's complaint, and checks that there is a photo. We start from a police crash record, and check whether the photo fits how people were hurt. We are not the first to ask for proof of repair. Among the entries we could read, we found no other that matches the proof to the crashes.

## Later, not built

Phones that notice a rough road, a warning before a bad spot, and a crash alert passed on by Bluetooth: [docs/end-to-end.md](docs/end-to-end.md). Only two small scoring formulas for it exist so far ([engine/hotspot.js](engine/hotspot.js)). The app does not use them, and no phone has collected any data. [loop.html](loop.html) is a simulation of that idea with made-up events, and [landing.html](landing.html) introduces it. The Android sketch (`AmberSpot.apk`, [android-app/](android-app/)) reads the phone's motion sensor and counts bumps; its map and its other buttons are placeholders, and Android 14 and later will not install it. None of this is part of what we ask you to judge.

## Demo and pitch

- Demo video, 2 minutes: link added at submission
- Pitch deck: [deck/amber-spot-deck.pdf](deck/amber-spot-deck.pdf) · [PowerPoint](deck/amber-spot-deck.pptx)
- Idea note: [docs/idea-note.md](docs/idea-note.md)
- Every claim and its source: [docs/facts.md](docs/facts.md)
- The contract clause, word for word: [docs/contract-clause.md](docs/contract-clause.md)

## Team

| Name | Built |
|---|---|
| TEAM MEMBER 1 | FILL IN BEFORE SUBMITTING |

AI coding tools were used to write and test this project. The habit of checking every alarm against its evidence grew out of our earlier project Telltale, which watches vehicle recalls. None of its code or data is used here.

MIT licence for the code. Data keeps its own licence, listed above.

