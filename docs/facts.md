# Facts sheet: the only claims anyone may make

Every sentence on the site, in the film, the deck, the README and the form comes from this page. If it is not here, it is not said.

## The product in one line
Amber Spot reads the crash records a highway already keeps and lights up a dangerous stretch for walkers, cyclists and two-wheeler riders months before it meets India's official black-spot rule, with the evidence and a work sheet an engineer can act on.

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

## The rule
Same 500 m and same 3 years as the official rule. **Flashing amber:** at least 2 crashes on different days that involved someone on foot, cycling or on a two-wheeler, at least 1 serious, and more than this road's own average (under 5% chance). The bar rises as the road's record grows: 15 of the 48 NH-2 lights came on after two crashes, and by the end of 2017 it took eight. Say "as few as two". It means go and look. **Steady amber:** still holds after multiplying the chance by every stretch on the road. It means spend money here. Only records dated up to that day are ever read. Minor crashes count; the official rule ignores them.

## Results on NH-2, Barwa-Adda to Panagarh, 123 km, 2015 to 2017, 1,846 crashes (`bench/results-india.json`)
| Claim | Number |
|---|---|
| Places that flashed | 48 (24 km of the 123) |
| Crashes after the light, at those places, that killed or badly hurt someone on foot or two wheels | 242, with 43 deaths. That is 41% of all of them on the road |
| Official black spots by the same records | 62, with 226 such crashes afterwards |
| Serious crashes at flashing places afterwards, if the same crashes fell at random | 72 on average, against 242 real; 0 of 100 rounds matched |
| Black spots where amber came first | 33 of 62, a median of 251 days ahead. **Never use as proof:** scattered at random it is about 31, a median of 404 days ahead |
| Scattered roads with at least one steady light | 59 of 100 |
| Steady places | 17. Hit at 6 times the road's average rate, against 3.8 times at official black spots |
| Flashing places hit again (serious) within a year | 37 of the 42 with a full year on record |
| Scatter the same crashes at random (100 rounds): steady lights | 0.9 on average, against 17 real |
| Scatter the same crashes at random: official black spots | about 95, against 62 real. On a road this busy the rule can be met by chance. The real spots are still worse than average (3.8 times), so never say the rule cannot tell |

## The story of kilometre 497.75
Three riders came down there in six weeks: 7 March, 8 March and 19 April 2015. Amber flashed on 19 April 2015. It went steady on 19 July 2015, the day a rider was killed. Two pedestrians were killed there on consecutive nights, 13 and 14 March 2016. The official rule was met on 25 May 2016, 402 days after the light. Three people died in between, and five by the end of 2017. (Records 86, 88, 151, 291, 636, 639, 735, 1783, 1850.)
Kilometre 492.05: flashed 8 March 2015; in 2016 and 2017 pedestrian after pedestrian was hit in the same 500 m; 24 more crashes, 19 serious, 2 deaths.

## Results on roads the rule had never seen: Great Britain 2021 to 2025, 2,90,255 crashes
| Roads | Black spots by India's rule | Amber first | Median lead |
|---|---|---|---|
| Rural A roads | 73 | 31 (42.5%) | 371 days |
| Urban A roads | 1,171 | 881 (75.2%) | 467 days |
| B roads | 150 | 104 (69.3%) | 527 days |
| **All** | **1,394** | **1,016 (73%)** | |

The scatter test has not been run on British roads. Marks were written down and committed before each run (`docs/protocol.md`). Every pass and every fail is on that page.

## Where it fails, said plainly
- **NH-9 Pune to Solapur:** crashes there hardly repeat in the same places. 41 places flashed, then saw 30 of 185 serious crashes. Only 3 turned steady. On such a road, treat the whole corridor, not spots. 2016 is also missing from that file.
- **British rural A roads:** first on 42.5% of black spots, under the half we asked for.
- **British steady lights:** 2.2 to 3.4 times the road's average, and on B roads no better per place than an official black spot.
- **A plain count of walker and rider crashes finds the next crashes about as well as our list, sometimes better.** The gain comes from counting the right people, early and including minor crashes. The statistics are there to say which lights could be luck.
- **A flashing light can be luck.** Scattered at random, about 47 places would flash on NH-2. That is why flashing only asks for a visit.
- **Night, rain, rural:** both Indian highways are rural National Highways. On NH-2, flashing places held 44% of the serious crashes after dark (145 of 328) and 38% of those in daylight (97 of 256); 48% of those on foot (88 of 182). In rain 12 of 30, too few to lean on. "Mist or fog" is ticked in May in these files, so the weather column is shaky (`bench/results-conditions.json`).
- The rule was designed on the Indian files, so the Indian numbers are not an unseen test. The British ones are.
- It needs crashes to be recorded with a place. It cannot see a danger nobody has been hurt by yet.
- Nobody has repaired a road because of Amber Spot yet. It is a working tool tested on past records, not a proven saver of lives.

## Never say
"would have saved", "prevents", "predicts deaths", "first in the world", "AI-powered", "AI detects". Do not name a private person. Do not invent a user, a quote, a pilot or a partner.

## Credits
- NHAI and IL&FS Engineering crash records: Khanum, Garg, Faheem, "Data for Accident Severity Prediction Modelling for Indian Highways", Zenodo 7773156, CC BY 4.0. Category codes from the paper F1000Research 12:494.
- Road Safety Data, Department for Transport, Great Britain, Open Government Licence v3.0.
- Effect sizes: US Federal Highway Administration (Proven Safety Countermeasures; Every Day Counts); World Health Organization road traffic injuries fact sheet.
- The idea of warning before the official alarm, and of checking every alarm against its evidence, grew out of our earlier project Telltale (vehicle recalls). No Telltale code or data is used here.
