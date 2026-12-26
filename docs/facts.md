# Facts sheet: the only claims anyone may make

Every sentence on the site, in the film, the deck, the README and the form comes from this page. If it is not here, it is not said.

## The product in one line
**"Fixed" needs proof.** When someone walking, cycling or on a two-wheeler is killed or badly hurt on a highway, Amber Spot starts a one-year clock at that place, and it does not pass a claim of "fixed" until the proof matches how people were hurt there. An engineer decides.

What it says no to: a photo taken before the last crash, a photo taken in daylight when people were hurt after dark, work that does not answer how they were hurt, a camera more than 250 m from the site visit or nowhere near the road, a crash whose record gives no cause and no safety audit, a photo already used, or no photo at all (`engine/proof.js`).

**Theme 02, Protecting Two-Wheeler Riders and Pedestrians.** Road users: people walking, cycling or riding a two-wheeler along rural National Highways, above all where the highway runs through settlements.

## The problem
| Claim | Source |
|---|---|
| India's rule: about 500 m of National Highway becomes a black spot after 5 crashes with death or grievous injury, or 10 deaths, in 3 calendar years | MoRTH protocol of 28 Oct 2015, quoted in Lok Sabha answers |
| 2024: 1,77,175 people killed. Two-wheeler riders 46.2%, pedestrians 20.6% | MoRTH, Road Accidents in India 2024; hackathon brief |
| 64,772 of the deaths were on National Highways (36.6%) | same |
| On 9 September 2021 the ministry told its officers to act on accident spots "without waiting for converting them into black spots" | MoRTH circular RW/NH-29011/01/2021-S&R |
| NHAI Project Directors can approve up to ₹10 lakh at an accident-prone spot recommended by the police chief or the District Road Safety Committee; the Regional Office ₹10 to 25 lakh | NHAI guidelines, 2023, as reported by The Statesman and PSU Connect |
| So the permission and the money exist. What is missing is a list saying which places | our inference |

## The one-year clock (`engine/clock.js`, `bench/clocks.mjs`, `bench/results-clocks.json`)
A clock starts when a crash kills or badly hurts someone on foot, cycling or on a two-wheeler. Another within 250 m restarts it. A year without one lets it run out. Work the engineer accepts restarts it from the day the work was finished. Only crash records open a clock.

| Claim | NH-2 | NH-9 |
|---|---|---|
| Crashes that killed or badly hurt a walker, cyclist or rider | 584 | 185 |
| Came within a year and 250 m of an earlier one, on a later day | **394**, with 60 deaths | 40, with 6 deaths |
| The same if places are scattered at random, 200 rounds | 283 on average, highest 309 | 28.7 on average, highest 42 |
| Leaving out possible double entries | 390 of 580 | 40 of 185 |
| After such a crash at a **steady** place, another within a year | 68 of 69 | 1 of 1 |
| At a flashing place | 81 of 92 | 7 of 29 |
| Where no light was on | 115 of 186 | 29 of 116 |
| Clocks started | 209 | 145 |
| Places where someone was badly hurt after dark, so an afternoon photo is refused | 145 | 67 |
| Still open at the end | 126 | 35 |
| Restarted at least once | 107 | 36 |
| Of those, places where someone was hurt after dark, so a daylight photo is not enough | 94 | 27 |

**Not proven on NH-9:** 40 sits inside what luck gave (up to 42). Say so wherever 394 is said at length.
The 68 of 69 counts the same few places more than once, and the light was designed on this road. It is a reason to visit steady places first, not a forecast.

**On roads it was not built on (`bench/clocks-uk.mjs`, pass mark written first):** British urban A roads pass, 7,212 repeats of 21,961 against 6,610 by luck (highest 6,761). Rural A roads fail, 590 of 10,000 against 647. B roads fail, 1,232 of 10,057 against 1,192 (highest 1,263). Say "on NH-2" with every 394. Never say crashes always come back.

**The harder luck test (`bench/clocks.mjs`):** scattering only onto places where some other crash happened gives 347 on NH-2 (highest 372), so 394 still stands out but by less. On NH-9 it gives 39.5 against the real 40: plain luck. At 500 m on NH-2: 467 of 584, against 440 (highest 456). This test was added after the main one, when a reviewer asked for it, with the same pass mark: above every one of 200 rounds.

**The size of the prize:** 394 repeats less the 347 or 283 that luck gives leaves 47 to 111 more than luck explains, on 123 km in three years. The 394 had 60 deaths, so in proportion that is about 7 to 17 deaths (60/394 × 47 and × 111). This is what better repairs at these places could go after. It is not a promise that our tool stops them, and the share of deaths is an estimate, not a count.

**After dark** means the sun more than 6 degrees below the horizon that day on that road, at the middle of the recorded hour (`engine/sun.js`).

## What makes the proof hard to cheat
| Claim | Where |
|---|---|
| The photo must show a four-letter code made from the site finding, with a random number in it, so it could not be known before the finding. The engineer reads it; the tool only checks that the picture is not blank | `codeFor` in `engine/proof.js` |
| The case file passes between two computers. An entry that differs from the copy already held, a swapped photo or an older file is refused. A first copy has nothing to be compared with | `receive` in `engine/file.js`, `scripts/check-clock.mjs` |
| After a repair is accepted the engineer is asked to look again at 3 and 12 months. "Worn out or gone" puts the clock back to the last crash | `engine/clock.js` |
| Still possible: a skilled edit of a photo, and typing an entry as somebody else. There are no logins | say so |

## Who has asked for this
| Claim | Source |
|---|---|
| March 2025: the parliamentary standing committee called unrepaired black spots "a significant governance failure" and asked for safety audits 3 and 12 months after repair | reported: [Vajiram & Ravi](https://vajiramandravi.com/current-affairs/fixing-indias-highway-black-spots/). Report itself not read |
| April 2026: the Supreme Court ordered a published list of black spots within 45 days, with lighting to follow | reported: [Verdictum](https://www.verdictum.in/supreme-court/in-re-phalodi-accident-v-national-highways-authority-of-india-2026-insc-388-safety-commuter-article-21-morth-1612354), 2026 INSC 388. Order itself not read |
| The contract's year runs again from the day the remedy is finished | clause 14.4(iv)(a), "whichever is later". Our clock uses the day on the accepted photo |
Not confirmed, so never used: "transverse bar markings within 45 days"; the March 2026 request to check that repaired spots are accident-free.

## The phone version, the cost and the trial
| Claim | Where |
|---|---|
| The tool can be put on the home screen of an Android phone or iPhone from the browser, and it opens and checks photos with no signal. Tested in a phone-size browser with the network cut off, not yet at a real roadside | `phone.html`, `scripts/check-phone.mjs` |
| Cost for 123 km: about 70 new clocks a year, each 4 visits at ₹3,000 (two people and a vehicle) and one engineer hour at ₹1,500, so about ₹9.5 lakh a year. If each of the 195 serious crashes a year needs its own round, about ₹26 lakh. Repairs are extra | our estimate; the rates are assumptions, not quotes |
| Trial: one highway contract, 12 months. Stop if the engineer overrules the tool in more than 1 of 5 cases, or if fewer than 1 in 10 claims are ever refused | our own proposal, agreed with nobody yet |

## Closest entry
Haz-Track refuses to close a citizen's hazard report without a photo and counts reopenings. Never say nobody else checks repairs. Say: among the entries we could read, none matches the proof to how people were hurt.

## Why somebody would use it: the contract terms
**Quoted word for word, with clause and page numbers, in [contract-clause.md](contract-clause.md).** Say "model contract": it binds only once a project signs it, and the amounts are in brackets to be set there. Never say anybody on NH-2 or NH-9 owed this: those roads were built before it.

| Claim | Source |
|---|---|
| The road ministry's model contract for building highways, revised in October 2026: when a second accident comes within a year and 500 m of a first and is traced to a defect in the project, the contractor is liable for ₹25 lakh per death and ₹10 lakh per grievous injury; for a third, ₹50 lakh and ₹25 lakh | [Model EPC agreement](https://morth.gov.in/backend/documents/uploaded/1792178645_LWQMT8sOuy.pdf), clause 14.4(iv), pages 73 and 74; also [Business Standard](https://www.business-standard.com/industry/news/contractors-face-penalties-for-accident-prone-spots-on-national-highways-126101901311_1.html), [Rising Kashmir](https://risingkashmir.com/top-stories/repeat-accidents-at-same-spot-contractors-liable-to-pay-rs-50-lakh-per-death-12747613) |
| The contractor appoints the safety auditor who investigates each crash, and has 15 days to give the Authority the analysis | the same agreement, clause 14.4(iii) |
| The clause counts every road user. Our clocks count only people walking, cycling or on two-wheelers | the same clause; `engine/clock.js` |
| Punjab: 326 of 480 black spots "had been eliminated by April 2024. But in evaluation, 354 such black spots had recurred, indicating temporary measures instead of engineering redesign or other permanent measures" | [The Tribune, 13 October 2025](https://www.tribuneindia.com/news/heart-of-punjab/rising-fatalities-undermine-govts-road-safety-claims/), citing NHAI data |
| Always said with it: it is a newspaper's reading of NHAI data, 354 is more than 326 and the article does not explain why, and the same data shows 42.88% fewer deaths at repaired spots. The article calls that fall a discrepancy, because the police's own yearly report does not show it. It is the nearest count we found of places wrongly called fixed, and it is not a national one | same |
| 16,542 black spots identified on National Highways, 6,649 with permanent repairs | [Business Standard](https://www.business-standard.com/india-news/highway-black-spots-new-penalties-for-contractors-but-repairs-lag-126102300940_1.html), citing a March 2026 reply in Parliament |

## What is made up in the demo
The contractor's demo list leaves out 6 of 314 crashes, and the comparison with the police list finds all 6. The contractor, the authority's engineer, the site findings, the contractor's crash list and both repair photos. The photos are drawings that carry real camera time stamps (2:10 pm, and after dark). **The road, the crashes, their dates and hours are real.** We have no repair records for these roads, so never suggest that nobody acted.

## The rule for the lights
Same 500 m and same 3 years as the official rule. **Flashing amber:** at least 2 crashes on different days that involved someone on foot, cycling or on a two-wheeler, at least 1 serious, and more than this road's own average (under 5% chance). The bar rises as the road's record grows: 15 of the 48 NH-2 lights came on after two crashes, and by the end of 2017 it took eight. Say "as few as two". It means go and look. **Steady amber:** still holds after multiplying the chance by every stretch on the road. It means spend money here. Only records dated up to that day are ever read. Minor crashes count; the official rule ignores them.

## Results on NH-2, Barwa-Adda to Panagarh, 123 km, 2015 to 2017, 1,846 crashes (`bench/results-india.json`)
| Claim | Number |
|---|---|
| Places that flashed | 48 (24 km of the 123) |
| Crashes after the light, at those places, that killed or badly hurt someone on foot or two wheels | 242, with 43 deaths. That is 41% of all of them on the road |
| Serious walker and rider crashes at steady places afterwards | 131. Flashing places are hit at 3.2 times the road's average rate |
| Official black spots by the same records | 62, with 226 such crashes afterwards |
| Serious crashes at flashing places afterwards, if the same crashes fell at random | 72 on average, against 242 real; 0 of 100 rounds matched |
| Black spots where amber came first | 33 of 62, a median of 251 days ahead. **Never use as proof:** scattered at random it is about 31, a median of 404 days ahead |
| Scattered roads with at least one steady light | 59 of 100 |
| Steady places | 17. Hit at 6 times the road's average rate, against 3.8 times at official black spots |
| Flashing places hit again (serious) within a year | 37 of the 42 with a full year on record |
| Scatter the same crashes at random (100 rounds): steady lights | 0.9 on average, against 17 real |
| Scatter the same crashes at random: official black spots | about 95, against 62 real. On a road this busy the rule can be met by chance. The real spots are still worse than average (3.8 times), so never say the rule cannot tell |

## The story of kilometre 497.75
Three riders came down there in six weeks: 7 March, 8 March and 19 April 2015. Amber flashed on 19 April 2015. The April rider was badly hurt, so that is the day the clock starts. It went steady on 19 July 2015, the day a rider was killed there at about 9 pm, 91 days later. The records then hold a pedestrian's death on 13 March 2016 and another on 14 March (records 636 and 639). The official rule was met on 25 May 2016. From April 2015 to the end of 2017 the place never went a year without another walker or rider being killed or badly hurt.
**Do not say "two nights in a row" or count both March deaths:** records 636 and 639 have the same hour, a day apart, 200 m from each other, and records 637 and 640 repeat the same way that night. They may be one crash typed twice. The clock flags them and counts one strike.
402 days between light and official rule is true, but it is one place and must not lead. (Records 86, 88, 151, 291, 636, 639, 735, 1783, 1850.)
Kilometre 492.05: flashed 8 March 2015; in 2016 and 2017 pedestrian after pedestrian was hit in the same 500 m; 24 more crashes, 19 serious, 2 deaths.

## Results on roads the rule had never seen: Great Britain 2021 to 2025, 2,90,255 crashes
| Roads | Black spots by India's rule | Amber first | Median lead |
|---|---|---|---|
| Rural A roads | 73 | 31 (42.5%) | 371 days |
| Urban A roads | 1,171 | 881 (75.2%) | 467 days |
| B roads | 150 | 104 (69.3%) | 527 days |
| **All** | **1,394** | **1,016 (73%)** | |

For the lights, the scatter test has not been run on British roads. For the clock it has, above. Marks were written down and committed before each run (`docs/protocol.md`). Every pass and every fail is on that page.

## Where it fails, said plainly
- **A police list can miss a crash, and a photo's time can be forged.** The clock compares a contractor's list with the police list and shows what is missing, and it keeps a file that cannot be quietly changed. It cannot see a crash nobody wrote down.
- **The case file is a hash chain with no logins.** A change, a removal or a cut is detected, and it can be passed between computers. It cannot prove who typed an entry.
- **It checks proof, not workmanship.** Passing means the claim is worth an engineer's visit. The engineer decides.
- **On a busy road many second crashes come by luck.** Scattered, 283 of 584 still would. A clock asks for a check. It does not say whose fault it was.
- **NH-9 Pune to Solapur:** crashes there hardly repeat in the same places. 41 places flashed, then saw 30 of 185 serious crashes. Only 3 turned steady. On such a road, treat the whole corridor, not spots. 2016 is also missing from that file.
- **British rural A roads:** first on 42.5% of black spots, under the half we asked for.
- **British steady lights:** 2.2 to 3.4 times the road's average, and on B roads no better per place than an official black spot.
- **A plain count of walker and rider crashes finds the next crashes about as well as our list, sometimes better.** The gain comes from counting the right people, early and including minor crashes. The statistics are there to say which lights could be luck.
- **A flashing light can be luck.** Scattered at random, about 47 places would flash on NH-2. That is why flashing only asks for a visit.
- **Night, rain, rural:** both Indian highways are rural National Highways. On NH-2, flashing places held 44% of the serious crashes after dark (145 of 328) and 38% of those in daylight (97 of 256); 48% of those on foot (88 of 182). In rain 12 of 30, too few to lean on. "Mist or fog" is ticked in May in these files, so the weather column is shaky (`bench/results-conditions.json`).
- The rule was designed on the Indian files, so the Indian numbers are not an unseen test. The British ones are.
- It needs crashes to be recorded with a place. It cannot see a danger nobody has been hurt by yet.
- Nobody has repaired a road because of Amber Spot yet. It is a working tool tested on past records, not a proven saver of lives.

## The photo reader and the server
- On 80 boards drawn by computer, it read all 40 clear ones and 35 of 40 made small, dim and blurred, and it never called a wrong code right (`node scripts/check-reader.mjs`). We have not tried it on handwriting at a real road.
- The server's rules are tested in `test/server.test.mjs`. It has run on our own computer, with two browsers signed in as the two sides. It is not online yet.

## The proof camera
- The app takes the repair photo itself and seals it with the time, the place, the light and the code. After that, changing one dot shows as "This photo was changed" (`node --test test/seal.test.mjs`, `node scripts/check-camera.mjs`).
- The clock page reads the seal of a photo sent to it and does not take one that was changed after sealing.
- In the Android app the signing key is made in the phone's own key store. The pages inside the app were tested in a browser with a stand-in for the phone (`node scripts/check-app.mjs`), not at a real roadside.
- It makes a fake much harder, not impossible: somebody can still point it at a printed picture.

## Never say
"would have saved", "prevents", "predicts deaths", "first in the world", "AI-powered", "AI detects", "two nights in a row", "contractors must pay" without "model contract". Do not name a private person. Do not invent a user, a quote, a pilot or a partner.

## Credits
- NHAI and IL&FS Engineering crash records: Khanum, Garg, Faheem, "Data for Accident Severity Prediction Modelling for Indian Highways", Zenodo 7773156, CC BY 4.0. Category codes from the paper F1000Research 12:494.
- Road Safety Data, Department for Transport, Great Britain, Open Government Licence v3.0.
- Effect sizes: US Federal Highway Administration (Proven Safety Countermeasures; Every Day Counts); World Health Organization road traffic injuries fact sheet.
- The idea of warning before the official alarm, and of checking every alarm against its evidence, grew out of our earlier project Telltale (vehicle recalls). No Telltale code or data is used here.
