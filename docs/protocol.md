# Test protocol, written before the UK run

Committed before `bench/run.mjs uk` was ever executed. The git history is the proof of order.

## The rule, frozen
A 500 m stretch turns amber on the first day when, in the last three years:
1. at least 2 crashes there involved someone walking, cycling or riding a two-wheeler, on at least 2 different days;
2. at least 1 of them killed or badly hurt someone;
3. that count has less than a 5% chance of happening if the stretch were average for its own road (Poisson, using only records dated up to that day).

Window length and stretch length are copied from India's official black-spot rule so the comparison is fair.

## What we had already seen
We tried about 40 variants of this rule on the two Indian highways before settling on this one. The Indian numbers therefore show how the rule behaves where it was designed. They are not an unseen test. The UK records had been downloaded, and only their column names and yearly row counts read.

## The unseen test
- **Data:** Great Britain, Department for Transport, 2021 to 2025, every police-recorded injury crash.
- **Scope:** rural A roads, the nearest thing there to a rural National Highway. One "road" is one road number inside one local authority.
- **Known difference:** UK police do not record crashes where nobody was hurt, and this file has no road lengths. We count the 500 m squares that have had a crash, which makes our rule stricter.

## What counts as a pass
1. On 1 January 2024 and 1 January 2025, with lists of the same length, amber's list catches more of the next year's killed and badly hurt walkers, cyclists and riders than the official rule's list does.
2. After turning amber, a stretch sees at least twice its road's average rate of those crashes.
3. Amber lights first on at least half of the stretches that later meet the official rule.

Whatever comes out is reported, pass or fail, next to three plain baselines: most serious crashes, most crashes of any kind, most walker and rider crashes.

## Result of the first unseen run
Two marks passed and one failed. (1) Pass: 5 against 1 in 2024 and 12 against 8 in 2025. (2) Pass, narrowly: 2.03 times the road average. (3) **Fail:** amber lit first on 31 of 73 black spots, 42.5%, below the half we asked for. A plain count of walker and rider crashes also ordered the list better than our probability did (81 against 72, and 111 against 88, at equal length). Saved unchanged in `bench/results-uk-first-run.json`.

## Amendment 1, written before running it
The rule that lights a stretch stays the same. Only the order of the list changes: most walker and rider crashes first, ties broken by the smaller chance. Because the rural file has now been seen, this order is tested on roads nobody here has looked at: **urban A roads**, same years, same adapter (`bench/run.mjs uk-urban`). It passes if, at the official list's length on both dates, amber catches more than the official list and at least as many as the "most serious crashes" list.

## Result of amendment 1
Pass. On urban A roads (145,958 crashes) and at the official list's length, amber caught 779 against 683 in 2024 and 904 against 774 in 2025, and beat "most serious crashes" (677 and 777). Amber came first on 881 of 1,171 black spots, a median of 467 days ahead. A plain count of walker and rider crashes still did better at equal length (831 and 952). So who you count matters more than how you score it.

## What the shuffle check taught us, and amendment 2
`bench/shuffle.mjs` keeps every crash and date on the Indian highways but scatters the places at random. Our first light came on in about as many places as on the real road (46.1 against 48, saved in `bench/results-shuffle-first-run.json`). Each single look had a 5% chance of being luck, but the rule looks at hundreds of places on hundreds of days. The same check on India's official rule gives about 95 random "black spots" on NH-2, more than the 62 real ones, because five serious crashes in 500 m is close to that road's average.

So the light now has two stages, like a real signal:
- **Flashing** is the original rule, unchanged. It means go and look. We say openly that luck can cause it.
- **Steady** asks for more: the chance, multiplied by the number of stretches on that road, must stay under 5%. It means spend money here.

The steady rule was set by that standard correction (Bonferroni), not tuned for performance. It is tested on roads not used so far: **every B road in Great Britain**, 2021 to 2025 (`bench/run.mjs uk-b`). It passes if:
1. after turning steady, a place sees at least 3 times its road's average rate of killed and badly hurt walkers, cyclists and riders;
2. that rate per place per year is at least 1.5 times the rate at official black spots;
3. flashing comes first on at least half of the places that later meet the official rule.

## Result of amendment 2
One mark passed and two failed. (1) **Fail:** steady places ran at 2.28 times their road's average, below the 3 we asked for. (2) **Fail:** 0.495 serious crashes per steady place a year against 0.538 at official black spots. (3) Pass: flashing came first on 104 of 150 black spots, 69.3%, a median of 527 days ahead.

The likely reason: here a "road" is one road number inside one British council, often a few kilometres long, so its own average is a weak yardstick. On the 123 km Indian highway the steady light ran at 6 times the road's average. We have not tested that explanation, so we do not claim it. The rule was frozen here. Nothing was changed after this run except that the list keeps amendment 1's order, by number of walker and rider crashes.

## Added on 25 December 2026: the head start against luck
A strict reading of our own entry asked how often amber would come first if places meant nothing. We had not measured it. `bench/shuffle.mjs` now does.

| | Real road | Scattered, 100 rounds |
|---|---|---|
| NH-2, black spots where amber came first | 33 of 62 | about 31 |
| NH-2, median days ahead | 251 | 404 |
| NH-9, black spots where amber came first | 16 of 34 | about 8 |
| NH-9, median days ahead | 196 | 605 |

On NH-2 the head start is no evidence that the light works, so we stopped using it as a headline. What luck does not explain is what came next: 242 serious crashes at the flashing places against 72 when scattered. The rule itself has not changed.

## Added on 26 December 2026: the one-year clock
The product now rests on a different question: after a walker or rider is killed or badly hurt, how often does it happen again within a year and 250 m? This was counted after the records had been seen, so it is a description of these two roads and not an unseen test. `bench/clocks.mjs` scatters the same crashes at random 200 times for comparison.

| | NH-2 | NH-9 |
|---|---|---|
| Serious walker and rider crashes | 584 | 185 |
| Came within a year of an earlier one | 394 | 40 |
| Scattered at random, mean and highest | 283, 309 | 28.7, 42 |

**NH-2:** more than any scattered round. **NH-9: not shown.** 40 is inside the range luck gave. The rule for the lights is unchanged; they now decide which clock comes first.

## Amendment 3: the one-year clock on British roads, written before running it
A teammate's review said, rightly, that the clock had only been counted on the roads we built it on. The British files have been used before for the lights. The question of the clock, whether someone is badly hurt again within a year and 250 m, has never been asked of them, and no scattered round has ever been run there.

- **Data:** the same three files, 2021 to 2025: rural A roads, urban A roads, B roads. One "road" is one road number inside one council area.
- **Clock:** unchanged. 250 m, 365 days, crashes that killed or badly hurt a walker, cyclist or rider.
- **Scattering:** the British file gives no road lengths. Each such crash is moved to a random 250 m square of its own road that has had at least one police-recorded crash of any kind, and keeps its date. Leaving out squares that never had a crash makes luck stronger, so the test is harder to pass. 100 rounds.
- **Pass, for each kind of road:** the real count is higher than in every one of the 100 rounds.

Reported whatever comes out: `node bench/clocks-uk.mjs`.

## Result of amendment 3
One pass, two fails. **Urban A roads: pass,** 7,212 repeats against 6,761 in the highest round. **Rural A roads: fail,** 590 against an average of 647. **B roads: fail,** 1,232 against a highest of 1,263. Run once, saved unchanged in `bench/results-clocks-uk.json`.

What we take from it: repeats at the same place are a finding about NH-2 and British town roads, not a general rule. One possible reason, which we have not tested, is that the squares used for scattering are already the ones where crashes happen, and on quiet rural roads there are few of them. We changed nothing after the run.

## A harder luck test, added 26 December 2026
A reviewer pointed out that scattering crashes evenly ignores towns and junctions. So we scattered the serious walker and rider crashes only onto places where some other crash happened. Pass mark, the same as before: more repeats than in every one of 200 rounds. **NH-2 passes,** 394 against an average of 347 and a highest of 372. **NH-9 fails,** 40 against 39.5. The number of repeats that luck cannot explain on NH-2 is therefore nearer 50 than 110.
