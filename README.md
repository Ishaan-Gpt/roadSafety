# Amber Spot

**When someone walking, cycling or on a two-wheeler is killed or badly hurt on a highway, Amber Spot starts a one-year clock at that place. The company that looks after the road sends a photo to prove its repair, and the tool says no if that photo does not fit how people were hurt.**

Road Safety Hackathon 2027, CoERS, IIT Madras · Theme 02, Protecting Two-Wheeler Riders and Pedestrians

![The clock refusing a daylight photo at a place where a rider was killed after dark](site/clock/shot.png)

> A rider was killed near kilometre 497.75 of the highway NH-2 at about 9 pm. The company sends a repair photo. **Not accepted: this photo was taken at 2:10 pm.**

The road and the crashes, with their dates and hours, are real. The company, the engineer, what they found and the two repair photos are made up for the demo.

## Try it now

- [**The proof camera**](https://ishaan-gpt.github.io/roadSafety/camera.html): takes the repair photo itself, notes the time, the place and the light, and seals it. Change one dot and the check shows it. [Try it with a demo picture](https://ishaan-gpt.github.io/roadSafety/camera.html?demo). There is [an Android app](https://ishaan-gpt.github.io/roadSafety/AmberSpot.apk) too, which signs with a key kept inside the phone ([android-app](android-app/README.md)). The app is new and has not been tried on a real phone yet.
- [**The dashboard**](https://ishaan-gpt.github.io/roadSafety/dashboard.html): every crash, every case and the eight agents at work. Press Start.
- [**The agent pipeline**](https://ishaan-gpt.github.io/roadSafety/dashboard.html#agents): boxes and wires, with each case moving from one agent to the next. Click a box to see what came in and what went out, or add a made-up crash and watch it go through.

- [The clock, with a guided demo](https://ishaan-gpt.github.io/roadSafety/clock.html?demo)
- [The phone version](https://ishaan-gpt.github.io/roadSafety/phone.html), which you can put on the home screen of an Android phone or iPhone from the browser
- [The story](https://ishaan-gpt.github.io/roadSafety/)
- [The map](https://ishaan-gpt.github.io/roadSafety/app.html) of every crash, with a button to see what luck would look like

The phone version opens and checks photos with no signal. We tested that today in a phone-size browser with the network cut off, but not yet at a real roadside.

## The problem

Of the 1,77,175 people killed on Indian roads in 2024, 46.2% were on two-wheelers and 20.6% were walking. Many of the dangerous places are already known. The government calls a place a black spot after five serious crashes or ten deaths in three years, and by a March 2026 reply in Parliament it had found 16,542 on National Highways, while 6,649 had a permanent repair ([Business Standard](https://www.business-standard.com/india-news/highway-black-spots-new-penalties-for-contractors-but-repairs-lag-126102300940_1.html)).

**"Fixed" does not always last.** In Punjab, 326 of 480 black spots were marked as removed by April 2024, but when they were checked, **354 had come back**, which [The Tribune](https://www.tribuneindia.com/news/heart-of-punjab/rising-fatalities-undermine-govts-road-safety-claims/) took as a sign of short-lived repairs. This is a newspaper's reading of highway authority data. The two numbers do not fit neatly, since 354 is more than 326, and the article does not explain why. It also says the same data shows 42.88% fewer deaths at repaired spots.

We found no public tool that checks whether the work fits how people were hurt. On the highway NH-2 people keep getting hurt at the same places: **394 of the 584** crashes that killed or badly hurt a walker, cyclist or rider came within a year of an earlier one at the same place.

In March 2025 a committee of Parliament asked for a safety check 3 and 12 months after every repair ([as reported](https://vajiramandravi.com/current-affairs/fixing-indias-highway-black-spots/)), and in April 2026 the Supreme Court ordered a public list of black spots within 45 days ([2026 INSC 388](https://www.verdictum.in/supreme-court/in-re-phalodi-accident-v-national-highways-authority-of-india-2026-insc-388-safety-commuter-article-21-morth-1612354)). We read reports of both, not the originals.

## How it works

1. **A crash starts the clock.** It comes from the police list, so the company that builds or runs the road (the contractor) cannot start, change or delete one.
2. **The worst places come first.** A place goes to the top when its crashes are hardest to explain by bad luck.
3. **The contractor writes down what was wrong there.** They may write "rider's fault", but it stays on file. The tool then gives them a four-letter code.
4. **They repair it and send a photo as proof.** The code has to be on a board in the picture, and the tool checks the time and place saved inside the photo.
5. **An engineer decides.** If the tool finds nothing wrong, the government engineer reads the code, looks at the work and says yes or no. The tool can only say no.
6. **The place has to stay quiet for a year.** The engineer is asked to look again after 3 and 12 months, and if someone is badly hurt there again the case opens again with its whole history.

| The tool says no when | Because |
|---|---|
| there is no photo, or no time inside it | words are not proof |
| the photo is older than the last crash or the site visit | it cannot show the repair |
| it was taken more than 250 m from the site visit, or nowhere near the road | that is another place |
| people were hurt after dark and the photo was taken in daylight | daylight cannot show what they could not see |
| the work does not answer one of the serious crashes | the danger that hurt that person is still there |
| the police record gives no cause and nobody did a safety check | no repair can be matched to it yet |
| the same photo was sent before | one photo cannot prove two repairs |
| the picture is blank | the engineer has nothing to look at |

If the photo has no place saved inside it, the engineer has to vouch for the place.

### What runs, and where

Eight agents pass each case along, from the police record to the engineer. You can watch them on the [dashboard](https://ishaan-gpt.github.io/roadSafety/dashboard.html), or [follow one photo](https://ishaan-gpt.github.io/roadSafety/pipeline.html) through every check.

- **Seven agents that follow rules.** They start the clocks, rank the places, write the work order, check each proof, ask for later looks and guard the case file. A refusal always comes with its reason. Every photo rule is in [engine/proof.js](engine/proof.js).
- **One AI agent.** Two small neural networks find the code on the board and read it, and the tool looks at how bright the sky is. They run on the phone itself, with no signal. They can only warn the engineer, because they can misread. We did not train them; they are open models by the PaddleOCR team. On 80 boards drawn by computer, it read all 40 clear ones and 35 of 40 made small, dim and blurred, and it never called a wrong code right (`node scripts/check-reader.mjs`). We have not tried it on handwriting at a real road.
- **Server.** The contractor and the engineer sign in with their own keys and share one case file. The server checks every proof again, and each side sees the other's changes at once. AI assistants can connect to look things up, but have no way to accept a repair.

The public website has no server behind it, so there everything stays on your device. You can run the server yourself with `npm start`. [How it is built](docs/architecture.md).

We use 250 m where the contract below uses 500 m, because one repair rarely covers 500 m each way, but the page can switch to 500 m.

## Who uses it, and why

It is made for two people who do not fully trust each other: the contractor's safety manager, who wants proof on file, and the government engineer, who has to sign.

In October 2026 the road ministry put a price on a second crash in its model contract, the sample that new road contracts are written from. Under [clause 14.4](docs/contract-clause.md) ([ministry PDF](https://morth.gov.in/backend/documents/uploaded/1792178645_LWQMT8sOuy.pdf), pages 73 and 74), the contractor is charged when another crash comes within one year and 500 m of an earlier one and the crash study finds a fault in the road project. The price is ₹25 lakh for each death and ₹10 lakh for each person badly hurt, then ₹50 lakh and ₹25 lakh for a third crash. The year is counted from the crash or from the day the repair was finished, whichever is later, and our clock works the same way.

**The gap we fill.** The contractor also hires the expert who studies the crash, so the side that may have to pay picks the person who says whether it must. The clause names no check of the repair against how people were hurt, and Amber Spot is that check.

**Please keep in mind** that this is a model contract. It binds a contractor only once it is signed for that road, with the amounts set there, and it was not in force on the old roads we replay. It also counts everyone on the road, while our clocks do not count people in cars or trucks.

### How it compares

| | Government black spot list | Complaint app, such as [Haz-Track](https://github.com/Am-berneal/haz-track-prototype) | Amber Spot |
|---|---|---|---|
| What starts it | 5 serious crashes, or 10 deaths, in 3 years | a person's report, even before a crash | one serious crash on the police list |
| What proof it wants | we found no public check against the crashes | a photo before it can close | a photo that fits how people were hurt |
| If someone is hurt again | the crash joins the 3-year count | Haz-Track counts how often a "fixed" danger is reopened | the case opens again with its history |

Haz-Track is another entry this year, and it can catch a danger before anyone is hurt, which we cannot. Among the entries we could read, we found no other that checks the photo against how people were hurt.

## What we tested

To see how many repeats plain luck would give, we moved the real crashes to random places along the road 200 times and counted again. In the harder test we moved them only to places where some other crash had happened, because towns and junctions are always busier.

| | NH-2, 123 km, 2015 to 2017 | NH-9, 105 km |
|---|---|---|
| Crashes that killed or badly hurt a walker, cyclist or rider | 584 | 185 |
| Came within a year and 250 m of an earlier one | **394** | 40 |
| Plain luck, on average (highest) | 283 (309) | 28.7 (42) |
| Plain luck, the harder test (highest) | 347 (372) | 39.5 (53) |
| Places where the clock had to start again | 107 | 36 |
| Of those, somebody was hurt after dark | 94 | 27 |

So on NH-2 crashes come back to the same places more than luck can explain, and at 94 of 107 places a daylight photo would have been the wrong proof. On NH-9 the count is no better than luck.

**Then we tried British roads,** which the clock was not built on, with the pass mark written down first: more repeats than in every one of 100 rounds of luck. Main roads in towns passed, with 7,212 repeats where luck gives 6,610. Main country roads **failed** (590 against 647), and so did smaller B roads (1,232, where luck averages 1,192 but went as high as 1,263).

> **What is there to win?** On this 123 km of NH-2, 394 serious crashes came back to the same place in three years, with 60 deaths. If crashes fell by plain luck it would be 283, or 347 on the harder test, so 47 to 111 are more than luck explains, which in proportion is about 7 to 17 deaths. Better repairs could go after these. It is not a promise that our tool stops them.

**The order of the list** comes from two lights. *Flashing amber* means go and look, and *steady amber* means luck is a poor explanation. NH-2 has 17 steady places, where luck gives about one.

Every number and its source is in [docs/facts.md](docs/facts.md), and every British result is in [docs/protocol.md](docs/protocol.md).

## How people tried to cheat it

Two strict AI reviews attacked the proof check on 26 December 2026. Old photos, blank pictures and one photo for two places worked at first, and so did these. Now each is refused and has its own test.

| Trick | What happens now |
|---|---|
| A photo taken in Delhi | the camera was not near this road |
| Street lights claimed for a rider who skidded | lights answer a night crash only when the record names nothing more exact |
| 6 pm in June called "after dark" | the sun was still up |
| A refused claim changed to "passed" by hand | the other side checks it again and turns the file away |
| A decision faked in the engineer's name | the engineer's own computer turns it away, but a third person could still be fooled |

A skilled photo edit, a site visit written down at the wrong place on the same road, and work ticked but never done **still get past the tool**, so an engineer has the last word.

## Where it fails

- **It is not proven on every road.** NH-9 is no better than luck, and its file has no 2016. Two of the three British road types failed.
- **A photo can still be faked.** Free tools can change the time and place saved inside an ordinary photo. The proof camera seals its photos, so a later change shows, but somebody can still point it at a printed picture, or send an ordinary photo instead.
- **Sign-in is only a shared key for each side.** It does not prove which person typed something. On the public website there is no sign-in at all.
- **It checks the proof, not the quality of the work.**
- **It cannot see a crash the police list missed.**
- **Many second crashes on a busy road are luck,** so a clock asks for a check and does not say whose fault it was.
- **The lights can be luck too.** NH-2 has 48 flashing places and luck gives about 47. A simple count finds next year's places about as well, sometimes better. The lights also failed some British tests.
- **The records have odd entries.** Two deaths near km 497.75 may be one crash typed twice, so the clock shows the pair and counts it once.
- **Nobody has used it on a real road yet.** We also have no repair records for these highways. The Punjab figures above are the nearest count we found of places wrongly called fixed, and they are not a national one.

## What it costs

The software needs no paid licence, and the server is one small program, so the cost is mostly people's time. A road like NH-2, 123 km long, starts about 70 new clocks a year. Each needs 4 visits at ₹3,000 and an engineer's hour at ₹1,500, so **about ₹9.5 lakh a year**. If each of the 195 serious crashes a year needed its own round, it would be **about ₹26 lakh**. These rates are our guesses, not quotes, and repairs are extra.

## A first trial

This is our own proposal, and nobody has agreed to it yet.

1. Take one highway contract for 12 months, with its police crash list.
2. Send every repair called "fixed" on that road through the tool.
3. Count the repairs refused, the days from a crash to an accepted repair, and the places that stayed quiet for a year, compared with what luck would give.
4. **Stop** if the engineer overrules the tool in more than 1 of 5 cases, or if fewer than 1 in 10 claims are ever refused.
5. Publish the result, good or bad.

## Later, not built

We would like phones to notice a rough road, warn a driver before a bad spot and pass on a crash alert by Bluetooth ([the plan](docs/end-to-end.md)). Only two small formulas exist, the app does not use them, and no phone has collected any data. [loop.html](loop.html) is a pretend version with made-up events. An early Android sketch ([android-app/](android-app/)) only counts bumps, and Android 14 and later will not install it.

## How to run it

You need Node 20 or newer and nothing else.

```bash
npm start                  # the site and the server at http://localhost:4173/clock.html, with your two keys
npm test                   # every test, about 5 seconds
node bench/clocks.mjs      # counts our numbers again
```

With the server running and Playwright installed, `node scripts/check-phone.mjs` opens the phone version and cuts the network off.

For the British runs, download the two "last 5 years" files from [data.gov.uk](https://www.data.gov.uk/dataset/cb7ae6f0-4be6-4935-9277-47e5ce24a11f/road-accidents-safety-data), then run:

```bash
node scripts/prepare_uk.mjs collision.csv casualty.csv && node bench/run.mjs uk && node bench/clocks-uk.mjs
```

## Demo and pitch

- Demo film, 1 minute 55 seconds: [watch it here](https://ishaan-gpt.github.io/roadSafety/video/final/amber-spot-demo-v2-720p.mp4). An [earlier cut](https://ishaan-gpt.github.io/roadSafety/video/final/amber-spot-demo-720p.mp4) shows more of the clock page. How they were made: `video/final/`
- Pitch deck: [deck/amber-spot-deck.pdf](deck/amber-spot-deck.pdf) · [PowerPoint](deck/amber-spot-deck.pptx)
- Idea note: [docs/idea-note.md](docs/idea-note.md)

## How it was made

AI coding tools were used to write and test this project. The idea of checking every alarm came from our earlier project Telltale, about vehicle recalls, but none of its code or data is used here.

## Sources and licences

| Data | What we used | Licence |
|---|---|---|
| [Crash records for two Indian highways, Zenodo 7773156](https://doi.org/10.5281/zenodo.7773156) (NHAI and IL&FS Engineering) | 3,253 rows, 3,244 usable, 3,229 inside the two highway sections | CC BY 4.0 |
| Road Safety Data, Department for Transport, Great Britain, 2021 to 2025 | 2,90,255 crashes on rural A, urban A and B roads | Open Government Licence v3.0 |

The Indian category codes follow the paper published with the data (F1000Research 12:494).

The code has the MIT licence.
