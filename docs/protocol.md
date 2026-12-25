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
