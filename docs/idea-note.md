# Idea note (the submission form, field by field)

**Theme:** 02, Protecting Two-Wheeler Riders and Pedestrians.

**Problem definition**
Two of every three people killed on Indian roads are on a two-wheeler or on foot. Many of the dangerous places are already known: 16,542 black spots identified on National Highways, 6,649 with a permanent repair (reported from a March 2026 reply in Parliament). What is missing is a check on the word "fixed". Parliament's transport committee is reported to have asked for safety audits 3 and 12 months after every repair. We found no public tool that checks whether the work done has anything to do with how people were hurt. On NH-2, 394 of 584 crashes that killed or badly hurt a walker or rider came within a year of an earlier one at the same place. Luck gives 283, or 347 on a harder test.

**Road users and place**
People walking, cycling and riding two-wheelers on rural National Highways, above all through settlements and after dark. Built on NH-2 from Barwa-Adda to Panagarh (Jharkhand and West Bengal) and tested on NH-9 from Pune to Solapur (Maharashtra).

**Proposed solution**
When someone on foot or on two wheels is killed or badly hurt, Amber Spot starts a one-year clock at that place. Only a crash record from the police list can start it. The contractor writes down what was wrong and, when the work is done, sends a photo. The photo must show a random code given out at the site visit. The tool reads the time inside the photo and checks the time, the place and the work against the crashes there. If a rider was killed at 9 pm and the photo was taken at 2:10 pm, the answer is "not accepted", with the reason. A claim that passes goes to the authority's engineer, who decides. The clock then restarts, and the place has to stay quiet for a year. If somebody is hurt there again, both sides see everything that was said before.

**Novelty**
Many tools find danger, some ask whether crashes fell afterwards, and one entry this year asks for a photo before a complaint is closed. We found none among the entries we could read that tests the claim of repair itself against how people were hurt, and refuses it. The order of the list is tested against luck: scatter the same crashes at random and about one place earns our steady light, where the real road has 17.

**Road safety impact**
Outcome: fewer walkers, cyclists and riders hurt again at a place already called fixed. On NH-2, 94 of the 107 places where the clock had to restart had somebody hurt after dark, so a daylight photo could not have shown they were fixed. A pilot would measure claims refused, days from crash to accepted work, and clocks that ran their full year against what luck predicts.

**Evidence**
3,229 crashes on two National Highways (NHAI and IL&FS records, Zenodo 7773156, CC BY 4.0). Each result is set beside the same crashes scattered at random. Weak spot: on NH-9, 40 of 185 repeats is what luck gives, so we have not shown it works there. In a test on British roads with the pass mark written first, repeats beat luck on urban A roads and not on rural A or B roads. The clock asks for proof after every serious crash either way.

**Feasibility**
Two users: the safety manager of the company that builds or runs the road, and the authority's engineer. Clause 14.4 of the ministry's model building contract (October 2026) charges the contractor ₹25 lakh per death for a second crash within a year and 500 m, if the crash investigation finds a defect in the project. The contractor appoints that investigator, so somebody has to check the claim against the police record. That is this tool. The tool runs in a browser from a CSV file, with no server and no sensors. The case file passes between two computers and refuses changed entries, but there are no logins yet. A skilled edit can still fake a photo and police lists can miss crashes, which is why an engineer decides.

**Current stage:** working proof of concept on past records. The contractor, the engineer and the photos in the demo are made up. No road has used it yet.
