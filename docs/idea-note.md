# Idea note (the submission form, field by field)

**Theme:** 02, Protecting Two-Wheeler Riders and Pedestrians.

**Problem definition**
A stretch of National Highway is officially a black spot only after five crashes with a death or grievous injury, or ten deaths, in three years on about 500 m. Two-wheeler riders and pedestrians, two of every three people killed on Indian roads, pay for that wait, and the smaller crashes that come first are never counted. On a busy highway the rule can also be met by chance: when we scattered one highway's crashes at random it still named about 95 black spots, more than the 62 real ones.

**Road users and place**
People walking, cycling and riding two-wheelers on rural National Highways, above all where the highway runs through settlements and at night. Built and tested on NH-2 from Barwa-Adda to Panagarh (Jharkhand and West Bengal) and NH-9 from Pune to Solapur (Maharashtra).

**Proposed solution**
Amber Spot reads the crash register a highway office or police district already keeps. When crashes in the same 500 m, as few as two, have involved someone on foot or two wheels, one was serious, and it is more than the road's average, the stretch flashes amber: go and look. When the pattern holds even after allowing for every stretch on the road, it turns steady: spend money here. Each light comes with its evidence, the repair its own crashes call for with the Indian Roads Congress standard, and a sheet the District Road Safety Committee can sign. After the work, it checks whether the repair helped without being fooled by a quiet year. It runs in a browser from a CSV file, and no record leaves the computer.

**Novelty**
Others map black spots after they form. We replayed real crash records in date order and measured how much sooner the warning would have come, then tested the official rule, and our own head start, against chance, and published what did not survive. The light has two stages, one for a visit and one for a budget, so an early warning does not have to pretend to be a certain one.

**Road safety impact**
Outcome: fewer walkers, cyclists and riders killed or badly hurt on treated stretches. On NH-2, after the light came on, 48 half-kilometre places saw 242 more serious crashes of this kind and 43 deaths, 41% of the road's total. Scatter the same crashes at random and it is 72, so luck does not explain it. Measured in a pilot by days from first warning to finished work, and by serious crashes per treated stretch against what its own history predicts.

**Evidence**
3,229 crashes on two National Highways (NHAI and IL&FS records, Zenodo 7773156, CC BY 4.0) and 2,90,255 British crashes the rule had never seen (Department for Transport). In Britain amber came first on 1,016 of 1,394 places that later met India's rule, by a median of 12 to 17 months. Pass marks were written down before each run, and the ones we failed are published with the ones we passed. Weak spot: on Pune to Solapur crashes hardly repeat in the same place, so lights there mean less.

**Feasibility**
Who runs it: the NHAI Project Director's office or the District Road Safety Committee, once a month, with the register they already keep. The ministry asked officers in 2021 to act on accident spots without waiting for black-spot status, and NHAI lets Project Directors approve up to ₹10 lakh at such a spot. The software costs nothing to run: one web page, no server, no sensors, no licence. The cost is an engineer's visit and the repair itself.

**Current stage:** working proof of concept, tested on past records. No road has been repaired because of it yet.
