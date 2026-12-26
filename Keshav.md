# Amber Spot

> When someone walking or riding is badly hurt on a highway, a one-year clock starts at that place.
>
> **Nobody can say "fixed" until the proof matches how people were hurt there.**

**Road Safety Hackathon 2027 · IIT Madras (CoERS)**
**Theme 02 — Protecting Two-Wheeler Riders and Pedestrians**

Complete idea document — problem, evidence, how it works, what was tested, honest weaknesses, loopholes, and the roadmap to 100/100.

The working app demo is built around a real crash: a rider was killed near km 497.75 of NH-2 on 19 July 2015, at about 9 pm. The contractor and the photo in the demo are illustrative; the crash record is real.

## Contents

1. [The idea in one page](#1-the-idea-in-one-page)
2. [What changed — and why](#2-what-changed--and-why)
3. [The problem, with evidence](#3-the-problem-with-evidence)
4. [The example that explains everything](#4-the-example-that-explains-everything)
5. [How it works — the six steps](#5-how-it-works--the-six-steps)
6. [The proof check](#6-the-proof-check)
7. [What happens if nothing is repaired](#7-what-happens-if-nothing-is-repaired)
8. [Who uses it, and why they would open it](#8-who-uses-it-and-why-they-would-open-it)
9. [The reported contract penalties — the money incentive](#9-the-reported-contract-penalties--the-money-incentive)
10. [Anti-gaming design](#10-anti-gaming-design)
11. [What we tested — results on real records](#11-what-we-tested--results-on-real-records)
12. [Honest weaknesses](#12-honest-weaknesses)
13. [How it compares with other teams](#13-how-it-compares-with-other-teams)
14. [Comparison: Amber Spot vs Black-Spot Verification Desk](#14-comparison-amber-spot-vs-black-spot-verification-desk)
15. [How it is built](#15-how-it-is-built)
16. [First trial design](#16-first-trial-design)
17. [Can it win? Score estimate](#17-can-it-win-score-estimate)
18. [Loopholes judges will attack](#18-loopholes-judges-will-attack)
19. [Roadmap to 100/100](#19-roadmap-to-100100)
20. [Demo script outline (2 minutes)](#20-demo-script-outline-2-minutes)
21. [Q&A — ready answers](#21-qa--ready-answers)
22. [Tonight's checklist](#22-tonights-checklist)
23. [Appendix: sources and honesty notes](#appendix-sources-and-honesty-notes)

---

## 1. The idea in one page

Amber Spot is a repair-proof system for dangerous highway places. When a pedestrian, cyclist or two-wheeler rider is killed or badly hurt at a place, a 365-day clock starts there. The place stays "amber" — open, ticking, visible to both sides — until a repair is claimed and the proof of that repair matches the pattern of how people were hurt at that place.

A claim that fails the proof check never reaches the engineer. A claim that passes goes to the authority's engineer, who decides. If someone is badly hurt there again within the year, the case reopens by itself and the clock restarts.

Two sides use it and check each other: the road contractor or toll company that must repair the place, and the authority's engineer who must sign for the repair. The highway authority sees every place still waiting and everything claimed at each one.

> **The one-line pitch: Black spots tell you where people died. Amber Spot makes sure they don't die there again.**

## 2. What changed — and why

The first version of this idea was criticised, and most of that criticism was right. Amber Spot is the rebuilt version:

| Before | Now |
|---|---|
| We showed officials where the dangerous places are. | We check whether a dangerous place was really fixed. |
| One user, who had no reason to hurry. | Two sides who check each other: the contractor who repairs the road and the engineer who signs for it. |
| One function: a list goes in, a map comes out. | A chain: crash → clock → site check → proof → decision → a year in which the repair must hold. |

### Objections to the old idea, answered

| Objection | Answer |
|---|---|
| "Officials already know the bad places." | Agreed, often they do. In March 2026 Parliament was told of 16,542 black spots on National Highways, with permanent repairs finished at 6,649. Finding them is not the main gap. Proving that they are fixed is closer to it. |
| "The government is slow and has no urgency." | So we do not depend on its goodwill. New road contracts reportedly charge the contractor when people are hurt again at the same place within a year. The contractor then has money at risk, and the engineer needs evidence. |
| "People will not have the data." | The public does not need it. The police crash list starts the clock, and highway offices and contractors already deal with crash records. |
| "It is only one function." | It now has six connected steps, two users, and a shared case file that shows if an entry was changed. |
| "Contractors will hide crashes or blame the rider." | They cannot open, change or remove a clock. The app can compare their list with the police list. They may write "rider's fault", but it stays on file and appears again at the next crash. |

## 3. The problem, with evidence

1,77,175 people died on Indian roads in 2024. Two-wheeler riders were 46.2% of them and pedestrians 20.6% — about two in three together (road ministry figures). That is why this project sits in Theme 02: protecting two-wheeler riders and pedestrians is not a niche, it is most of the death toll.

The deeper problem is repetition at the same place. On NH-2 (Barwa-Adda to Panagarh, 2015–2017), crashes that killed or badly hurt a walker, cyclist or rider kept returning to the same places:

| Measure | Real road | If crashes fell at random |
|---|---|---|
| Serious walker/rider crashes within a year and 250 m of an earlier one | 394 of 584 | 283 average over 200 random rounds (highest round: 309) |
| Places where a clock started and someone was badly hurt after dark | 148 of 209 | — |

Dangerous places are known in aggregate — 16,542 black spots on National Highways were reported to Parliament in March 2026, with permanent repairs finished at 6,649 — yet people keep being hurt at the same stretches. The gap is not identification. The gap is verified repair, matched to the crash pattern, inside a deadline someone is accountable for.

Why existing approaches miss it: black-spot lists say where; crash-alert and ambulance apps react after a crash; neither asks the question Amber Spot asks — was this place actually fixed, in the way its crashes demand, and did the fix hold for a year?

## 4. The example that explains everything

A contractor sends an afternoon photo of new street lights. It looks finished. But the rider at that place was killed at 9 pm — and an afternoon photo cannot show whether the lights work.

This is not a rare edge case: on NH-2, someone was badly hurt after dark at 148 of the 209 places where a clock started. A proof system that accepts any photo of any repair, taken any time, will certify fixes that do not address the danger. Amber Spot's proof check is built around the crash pattern: time of day, exact place, and whether the work answers every serious crash recorded there.

**Design principle: proof must match how people were hurt — not just prove that some work happened somewhere.**

## 5. How it works — the six steps

| Step | What happens |
|---|---|
| 1. The clock starts | The police crash list shows someone on foot, on a cycle or on two wheels was killed or badly hurt. A 365-day clock starts at that place. Another such crash restarts it. The contractor cannot open, change or remove a clock. |
| 2. Which place first | Places are put in order by a statistical test that separates a real pattern from bad luck, then by deaths and repeats — so limited repair crews go to the places most likely to hurt someone again, not merely the most recent. |
| 3. Site check | The app says what to look for, based on how people were hurt there (after dark? crossing? turning?). The contractor records what was wrong at the site. |
| 4. Proof | The contractor sends the repair claim and a photo. The app reads the time and position stored inside the photo (EXIF) and checks them against the crashes (Section 6). |
| 5. Decision | A claim that fails the proof check never reaches the engineer — it is returned with the reason. A claim that passes goes to the authority's engineer, who judges what the photo shows and decides. Software never signs off a repair. |
| 6. A year to hold | The clock restarts from the day of the work. If someone is badly hurt there again within the year, the case reopens by itself, with the full history — including any earlier "rider's fault" note — in front of both sides. |

All of this sits on one screen: the places to check, the clock, the contractor's side and the engineer's side. Every entry is linked to the one before it (hash-linked case file), so a changed entry shows.

## 6. The proof check

The app does not look inside the photo; it checks when and where the photo was taken, and whether the claimed work answers the crash pattern. The engineer judges what the photo shows.

| Check | What it stops |
|---|---|
| Taken after the last crash | Old photos recycled as new proof |
| Reported within 250 m of the crashes | Repairing a different, easier place |
| After dark, if people were hurt after dark | Lights that were put up but do not work |
| Work that answers every serious crash | Repainting lines where people were hit while crossing |
| Not already used elsewhere | One photo submitted for many places |

Each of these cheating routes is covered by automatic tests in the code (38 of 38 pass, Section 11).

## 7. What happens if nothing is repaired

The other ending. In the demo, the contractor wrote "rider's fault" on 24 July 2015 and did no repair. The next crash on record, on 13 March 2016, killed someone on foot. Both sides now see the note and the 233 days between the note and the death.

The clock runs on real past records. We do not know what was or was not repaired at this place, so nothing here accuses anyone; the contractor's and engineer's entries in the demo are made up to show how the app behaves. The point is structural: inaction is recorded, dated, and resurfaces automatically — it cannot quietly expire.

## 8. Who uses it, and why they would open it

| Who | Why they would open it |
|---|---|
| Road contractor / toll company | To know which place to repair first, and to have proof ready before the next crash — because repeat crashes reportedly carry contract penalties (Section 9). |
| Authority's engineer | To avoid signing for a repair that does not match the danger, and to have an evidence file behind every signature. |
| Highway authority | To see which places are still waiting, how long each has waited, and what was claimed at each one. |

Note who is not required: the general public. No citizen reporting, no app downloads, no behaviour change from riders. The users are the two parties who already have a contractual relationship over the road.

## 9. The reported contract penalties — the money incentive

Press coverage of the road ministry's October 2026 model contract for building highways (Business Standard, Rising Kashmir) reports penalties when crashes repeat at the same place:

| Crash at the same 500 m within a year | Per death | Per serious injury |
|---|---|---|
| Second | ₹25 lakh | ₹10 lakh |
| Third or later | ₹50 lakh | ₹25 lakh |

> **Honesty note — always say "reported":** these figures come from press coverage. We have not read the contract itself. They apply only if the crash is traced to a fault in the road project. Verifying the exact clause is the single highest-value task before submission (Section 19).

If the reported terms hold, the contractor's incentive flips: every amber clock is money at risk, and Amber Spot is the tool that tells them which place to fix first and proves they fixed it. The 365-day clock deliberately mirrors the reported one-year penalty window; the 250 m proof radius is stricter than the reported 500 m window, so proof is harder to game than the penalty trigger.

## 10. Anti-gaming design

| Gaming route | Design answer |
|---|---|
| Hide a crash so no clock starts | Clocks start from the police list, not the contractor's list; the app can compare the two lists and surface mismatches. |
| Delete or edit a clock/case | Contractor cannot open, change or remove a clock; case file is hash-linked so changed entries show. |
| Blame the rider and walk away | "Rider's fault" can be recorded, but it stays on file and resurfaces at the next crash, with the days between. |
| Submit old / wrong-place / daytime / reused photos | Proof check (Section 6): after last crash, within 250 m, after dark where needed, answers every serious crash, not reused. |
| Repair something cosmetic | Claim must answer every serious crash pattern at the place; engineer still judges the photo content. |

## 11. What we tested — results on real records

| Test on real records | Result |
|---|---|
| Serious walker/rider crashes on NH-2 within a year and 250 m of an earlier one | 394 of 584, against 283 by chance (200 random rounds, max 309) |
| After a serious crash at a place with our strongest warning, another followed within a year | 68 of 69 times. With no warning: 115 of 186 |
| Places with the strongest warning | 17, against 1 by chance |
| Automatic tests in the code | 38 of 38 pass, including each way of cheating the proof check |

Read these numbers honestly: the warning rule was designed using this same road (NH-2), so its results are not a blind test, and a busy place can be counted more than once in the 69. On NH-9 the pattern is not proven: 40 of 185 against 29 by chance, and chance alone reached 42. Both facts are stated openly in the app and this document — a system that hides its weak road will not be trusted on its strong one.

## 12. Honest weaknesses

- **NH-9 not proven.** The repeat pattern did not hold up there (40/185 vs 29 by chance, chance max 42). The rule may be corridor-specific.
- **No real-road use yet.** Nobody has used Amber Spot in a live contract; no repair has been measured end-to-end.
- **Police lists can miss crashes.** A missed crash means a clock that never starts; list comparison mitigates but cannot eliminate this.
- **Photo time/position can be faked** by someone determined (EXIF editing). Current checks raise the cost of cheating; they do not make it impossible.
- **No login or server yet.** Both sides work in one browser. A real trial needs accounts and locked entries.
- **No photo-content check.** The app checks when/where; the engineer judges what the photo shows. A compliant-looking but useless repair can still pass to the engineer.
- **Attribution is unresolved by software.** A repeat crash may be rider fault, not road fault; reported penalties apply only when traced to road-project fault, and Amber Spot does not decide that.
- **Old data.** NH-2 records are 2015–2017. Whether the same pattern holds on today's corridors needs recent data.

## 13. How it compares with other teams

We found about 130 related public projects on GitHub. More than a quarter are crash alerts or ambulance apps — a crowded field Amber Spot deliberately avoids. Four were studied closely, one lesson taken from each:

| Team | What makes it good | What we took |
|---|---|---|
| Raahat | One crash sets off a chain: rider's phone, a stranger, the hospital, then help | One place and one unbroken story, with two sides reacting |
| Parakh | Tests a cheap repair and gives a verdict that can say no | A clear "not accepted", applied to the proof of a repair |
| VRU-Pulse | Shows the same road before and after | The same place in the afternoon and after dark |
| NIVIS | A live app that shows its failures openly | A page anyone can open, with our limits stated |

None of the four asks whether a claimed repair matches how people were hurt. That question is Amber Spot's ground.

## 14. Comparison: Amber Spot vs Black-Spot Verification Desk

The team also built a Black-Spot Rectification Verification Desk (public dashboard, 30/90/180-day ladder, photo evidence with AI present/absent/uncertain check, maker-checker sign-off, overdue escalation). Head-to-head, Amber Spot is the stronger submission:

| Dimension | Amber Spot | Black-Spot Desk |
|---|---|---|
| Evidence | Real NH-2/NH-9 records, tested rule, 38/38 tests | 6 labelled sample spots, no real data |
| Incentive to act | Contractor money at risk (reported penalties) | Government goodwill / public pressure |
| Core check | Proof matches crash pattern (time, place, cause) | Generic measures checklist + AI vision |
| Users | Contractor vs engineer, checking each other | Single operator + checker |
| Theme fit | Theme 02 exact: riders + pedestrians = 66.8% of deaths | Generic Theme 1 |
| Mandate story | Contract mechanism (reported, to verify) | Parliament dashboard recommendation + Court compliance orders |

Recommendation: submit Amber Spot; borrow from the Desk only its mandate lines (public accountability, maker-checker language) and, later, its AI vision check as a photo-content layer.

## 15. How it is built

| Part | What is there |
|---|---|
| Crash list reader | Reads messy CSV files and gives a reason for every row it refuses — no silent drops. |
| Clock and order | Starts, restarts and ranks places without looking at later crashes (no peeking at the future when ranking). |
| Proof check | Reads the photo's own time and position, then runs every check in Section 6. |
| Case file | Links each entry to the one before (hash-linked), so a change shows. |
| Clock page | The main tool, with an eight-step walkthrough for judges. |
| Map | The earlier tool: 123 km of road played day by day, with the luck test and repair sheets. |
| Data | Published crash records from NH-2 (1,846) and NH-9, plus 2,90,255 British crashes used to test the earlier warning rule. |
| Technology | Plain JavaScript in the browser, no server or paid service. No AI makes decisions: every result traces back to a crash record and a rule. |

## 16. First trial design

One highway contract, one year. Start clocks from the police list for that stretch; let the contractor and the authority's engineer use Amber Spot for every serious walker/rider crash place; count three things:

- How long each place waited from clock start to verified repair;
- How many claims were refused by the proof check, and why;
- How many places had another serious crash within the year, compared with the pre-trial pattern.

Success is not "app deployed". Success is shorter waits, refused weak proof, and fewer repeat serious crashes at amber places.

## 17. Can it win? Score estimate

Nobody can promise a win. A strict AI judge gave the old version 64/90 (video not marked). Our own estimate for Amber Spot, done well:

| What judges mark | Out of | Estimate |
|---|---|---|
| Impact and fit with the theme | 25 | 20 |
| Working project | 20 | 17 |
| New idea | 10 | 8 |
| Technical soundness | 10 | 8 |
| Problem and evidence | 10 | 9 |
| Practical to run | 10 | 7 |
| Demo video | 10 | 8 |
| Growth and cost | 5 | 4 |
| **Total** | **100** | **81** |

81/100 is podium range if the demo lands clean. The gap to 100 is not more features — it is verified contract terms, one real engineer voice, anti-fake proof, blind testing and a pilot commitment (Section 19).

## 18. Loopholes judges will attack

- **Contract penalty unverified.** Press-only figures; if the clause differs, the incentive story weakens. Mitigation: quote the clause or keep saying "reported".
- **Same-road testing.** Warning rule designed and tested on NH-2. Mitigation: blind test on untouched corridors, publish either way.
- **NH-9 failure.** Pattern not proven there. Mitigation: state it first; investigate corridor differences.
- **EXIF faking.** Time/GPS editable. Mitigation: in-app camera only, server timestamp, random in-frame code.
- **No photo-content check.** Metadata only. Mitigation: AI vision present/absent/uncertain, human decides.
- **No login/server.** One browser, entries editable in principle. Mitigation: accounts, locked entries, hash chain already present.
- **Police data gaps.** Missed crashes, no clock. Mitigation: list comparison, multiple sources (iRAD/eDAR).
- **Arbitrary thresholds.** Why 250 m / 365 days? Answer: 365 mirrors reported contract window; 250 m is stricter than its 500 m.
- **No real user.** Projected impact only. Mitigation: engineer quote now, pilot letter before finals.
- **Attribution.** Rider fault vs road fault undecided by app. Answer: app records and resurfaces; humans/contract decide fault.
- **Old data (2015–17).** Mitigation: one recent corridor dataset, even small.

## 19. Roadmap to 100/100

### Tonight — before 11:59 pm IST

- Verify the contract clause. Download the ministry's model contract, find the repeat-crash clause, quote exact words with page reference. Converts the biggest loophole into the strongest proof.
- One engineer quote. Ask a highway/toll safety engineer: "Would you want repair claims checked this way before you sign?" One real reply is ground validation.
- Anti-fake answer ready: in-app camera only, no gallery uploads, server timestamp, random code in frame.
- Threshold justification on one slide: 365 days = reported contract window; 250 m stricter than 500 m.
- Demo polish: eight-step walkthrough, one story (km 497.75), afternoon-photo rejection as the climax, rehearsed to time.
- Break-test the app and fix the first confusing thing a teammate finds.

### Before finals — if shortlisted

- Blind test the warning rule on corridors not used in design; publish results including failures.
- Login + server with contractor/engineer accounts and locked entries.
- AI vision layer: present/absent/uncertain check of lights/markings in the photo; uncertain goes to a person; AI never approves.
- Recent data: one 2024–26 corridor, even small.
- Pilot letter: one toll operator/contractor agrees to a one-year trial (Section 16).
- Public clock map + counters: every amber place visible with days waiting; penalties avoided and repeat crashes prevented, updated per verified repair.
- iRAD/eDAR integration + API so states and authorities plug in — platform, not project.

Realistic scoring path: 81 now → 88–90 with tonight's fixes → 93–100 only with pilot commitment and blind-test evidence. Full marks are earned by proof, not promised by pitch.

## 20. Demo script outline (2 minutes)

| Time | Show | Say |
|---|---|---|
| 0:00–0:20 | Clock page, km 497.75 case | "A rider was killed here at 9 pm. A one-year clock started. Nobody can say 'fixed' until the proof matches how he was hurt." |
| 0:20–0:45 | Problem numbers | "1,77,175 deaths in 2024; riders and pedestrians are two in three. On NH-2, 394 of 584 serious crashes repeated at the same places — far above chance." |
| 0:45–1:20 | Afternoon photo submitted → rejected | "The contractor sends an afternoon photo of new lights. Amber Spot refuses it: people here were hurt after dark. Proof must match the crash." |
| 1:20–1:45 | After-dark proof → engineer sign-off; clock restarts | "Correct proof passes to the engineer — software never signs. The repair must now hold for a year. A repeat crash reopens the case by itself." |
| 1:45–2:00 | Waiting places + honest limits | "Reported contract penalties give the contractor money at risk. Our limits are stated openly — NH-9 is not proven. Black spots tell you where people died. Amber Spot makes sure they don't die there again." |

## 21. Q&A — ready answers

**"Officials already know black spots. What's new?"**
Knowing where is solved in aggregate — 16,542 listed, 6,649 permanently repaired per Parliament, March 2026. Amber Spot verifies the fix, against the crash pattern, inside a one-year accountable clock. None of the ~130 related projects we reviewed asks whether claimed repair matches how people were hurt.

**"Who will actually use this?"**
The contractor, whose money is reportedly at risk on repeat crashes, and the engineer who must sign. No public behaviour change required.

**"Are the penalties real?"**
They are reported in press coverage of the October 2026 model contract; we say "reported" because we have not read the contract. They apply only where a crash is traced to road-project fault. (Update this answer the moment the clause is verified.)

**"Your rule was tested on its own road."**
Correct — NH-2 results are not a blind test, and NH-9 did not prove the pattern. We state both openly; blind corridor testing is the first finals task.

**"Photos can be faked."**
EXIF can be edited; current checks raise cheating cost and catch reuse/wrong-place/wrong-time. Roadmap: in-app camera, server time, random in-frame code, AI vision assist, human decision.

**"Why 250 m and 365 days?"**
365 days mirrors the reported contract penalty window. 250 m is stricter than the reported 500 m window, so proof must be closer than the trigger.

**"What if the crash was the rider's fault?"**
Recorded, dated, and resurfaced at any repeat. Amber Spot does not decide fault; it prevents the claim from disappearing.

**"Data is old / police data is incomplete."**
NH-2 data is 2015–17 and police lists miss crashes — stated weaknesses. Trial design starts clocks from the live police list and compares contractor vs police lists; recent-corridor data is on the roadmap.

**"How does it scale?"**
Per-contract deployment, same clock/proof rules; iRAD/eDAR integration and API for authorities; public clock map for accountability.

**"Commitment beyond the hackathon?"**
One-contract one-year trial measuring wait time, refused claims and repeat serious crashes — with pilot outreach already the top post-submission task.

## 22. Tonight's checklist

- [ ] Verify model-contract repeat-crash clause; quote exact words or keep "reported" everywhere.
- [ ] Get one highway/toll safety engineer reply to: "Would you want repair claims checked this way before you sign?"
- [ ] Break-test the app; fix first confusion.
- [ ] Rehearse 2-minute demo to time; keep working prototype open as backup.
- [ ] Confirm submission set: idea doc, deck, demo video, repo/app link; confirm who submits before 11:59 pm IST.

## Appendix: sources and honesty notes

- Road deaths and shares: road ministry figures for 2024 (1,77,175 deaths; two-wheeler 46.2%; pedestrians 20.6%).
- Black spots: Parliament, March 2026 (16,542 on National Highways; permanent repairs 6,649).
- Contract penalties: press coverage of the ministry's October 2026 model highway contract (Business Standard, Rising Kashmir) — **reported**, contract not read.
- Crash analysis: published NH-2 records (1,846; Barwa-Adda–Panagarh, 2015–2017) and NH-9 records; 2,90,255 British crashes used for the earlier warning rule.
- Demo crash (NH-2 km 497.75, 19 July 2015, ~9 pm) is real; contractor/photo entries are illustrative.
- Score estimate is the team's own; a strict AI judge scored the earlier version 64/90 excluding video.

---

*"Black spots tell you where people died. Amber Spot makes sure they don't die there again."*