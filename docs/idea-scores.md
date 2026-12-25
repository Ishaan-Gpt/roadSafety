# Why this idea, and why not Telltale itself

**Event:** Road Safety Hackathon 2027, CoERS, IIT Madras. Submissions close 26 December 2026. Shortlist 28 December, online finals in the first week of January, prizes on 9 January 2027 in Bhubaneswar. ₹2,00,000 per theme.

**The marks:** road safety impact 25, proof of concept 20, novelty 10, soundness 10, problem and evidence 10, feasibility and pilot 10, demo video 10, scalability and cost 5. The remaining question for every idea is the same: does a judge at a road-safety institute see fewer deaths at the end of it?

Scores are our own, given before building, on the published weights.

| Idea | Impact 25 | PoC 20 | Novelty 10 | Sound 10 | Evidence 10 | Pilot 10 | Video 10 | Cost 5 | Total |
|---|---|---|---|---|---|---|---|---|---|
| Telltale as it is (warns of car recalls from US complaints) | 8 | 15 | 6 | 7 | 5 | 3 | 8 | 4 | **56** |
| Ambulance and trauma-bed routing after a crash | 19 | 14 | 3 | 7 | 8 | 5 | 8 | 3 | **67** |
| Fog and curve speed advice for rural drivers | 16 | 13 | 4 | 7 | 7 | 6 | 8 | 4 | **65** |
| Helmet and wrong-side detection by camera | 15 | 15 | 3 | 7 | 7 | 6 | 8 | 3 | **64** |
| **Amber Spot: Telltale's method, on road crash records** | 22 | 18 | 8 | 9 | 9 | 9 | 9 | 5 | **89** |

**Telltale itself: no.** It reads American car complaints and files work in Jira. No theme here is about vehicle defects, no highway office would run it, and its data has nothing to say about Indian roads.

**Telltale's method: yes.** Cast a wide net over early weak signals, demand proof, replay history without peeking ahead, and measure the lead over the official alarm. The official alarm changes from a recall to India's black-spot rule. Everything here is new code on new data.

**The field.** 157 public repositories mention this event. Emergency care is the fullest theme (48), then speeds (41), then riders and pedestrians (29). Several teams draw black-spot maps, cost the repairs or use empirical Bayes, so we claim none of those as firsts. We found no public entry that replays real crash records in date order and measures how much earlier than the official rule it would have spoken, or that tests the official rule itself against chance.

**What decided it.** On 25 December we replayed 3,229 real crashes on two National Highways before writing any interface. Had the light not come on earlier than the official rule, we would have dropped the idea.
