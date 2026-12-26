**Amber Spot turns everyday journeys into road evidence—and checks whether repairs actually work.**

The strongest product is an accountability loop connecting **road users, government, and contractors**, with independent verification after repairs. Automatic detection feeds that loop; emergency response is a separate, later capability.

This is a proposed plan, not a claim of a working deployment. Tool access failed, so I couldn’t save it as a Page or verify current platform documentation.

1. **Product and USP**

   **Tagline:** “Every journey detects. Every repair proves.”

   Amber Spot combines reports from people with observations collected during opted-in journeys to identify recurring road problems. Authorities validate and assign cases, contractors submit repair evidence, and subsequent journeys help verify the result.

   The central loop is:

   **Observe → corroborate → validate → assign → repair → independently verify → close or reopen.**

   Its distinguishing proposition is **evidence that continues after a complaint is marked resolved**.

   Position it as designed for all vehicle types, with detection calibrated and validated separately for each. A motorcycle, bus, and car will respond differently to the same surface.

   Avoid “billions of complaints and none work.” A stronger, defensible problem statement is: **“Submitting a complaint is only the beginning. People need visibility into ownership, progress, and whether the repair worked.”**

2. **What each participant does**

   | Participant | Responsibilities | Evidence they see or provide |
   |---|---|---|
   | Road user | Opt into journey sensing; manually report; confirm conditions after repair | Location, observation time, category, short description, optional photo |
   | Government reviewer | Validate, merge duplicates, assign ownership, set deadlines, accept or reopen work | Corroborating observations, location confidence, case history |
   | Contractor | Accept work, update progress, submit completion evidence | Before/after photos, work performed, timestamps, repair location |
   | Independent verification layer | Compare later observations with the baseline; collect independent reviews | Post-repair measurements, repeat reports, reviewer decisions |

   Independent verification is a function of the system, supported by road users or inspectors; it does not require a fourth organization.

   Keep **“contractor says complete”** separate from **“repair verified.”** Every state change should record who acted, when, and why.

3. **Architecture**

   ```mermaid
   flowchart LR
       A[Opt-in mobile journey sensing] --> C[Ingestion API]
       B[Manual report and optional photo] --> C
       C --> D[Quality checks and road matching]
       D --> E[Multi-user aggregation and hotspots]
       E --> F[Government review and assignment]
       F --> G[Contractor work and proof]
       G --> H[Independent post-repair verification]
       A --> H
       H --> I[Verified closure]
       H --> F
       E --> J[Road-user map and warnings]
   ```

   Use a single backend for the prototype:

   - **Mobile collector:** location, accelerometer, gyroscope, vehicle type, mounting state, and journey consent.
   - **Backend:** ingestion, deduplication, aggregation, case workflow, and authorization.
   - **Storage:** PostgreSQL/PostGIS for road geometry and observations; object storage for photos.
   - **Dashboard:** map, case queue, assignment, contractor evidence, and verification history.
   - **Background worker:** recompute hotspots and evaluate post-repair observations.

   The accelerometer supplies acceleration measurements; the gyroscope helps interpret orientation and movement. **A gyroscope spike alone does not establish a pothole.**

   Process short sensor windows on the phone where practical. Upload event summaries and sampled coverage records instead of retaining complete raw journeys by default.

   Initially, route cases inside a demonstration dashboard. Government delivery requires an actual participating authority or authorized integration.

4. **Data model**

   | Entity | Essential fields |
   |---|---|
   | `Actor` | ID, role, organization, permissions |
   | `TripSession` | Pseudonymous contributor ID, vehicle class, mounting state, consent version, start/end |
   | `RoadSegment` | Geometry, direction, length, administrative owner if known |
   | `Passage` | Segment, trip, time bucket, speed band, sensor quality, eligible coverage |
   | `Observation` | Passage, coordinates, GPS accuracy, event type, features, severity, quality, detector version |
   | `Report` | Location, category, description, optional photo, source, linked case |
   | `Hotspot` | Segment/cluster, time window, supporting contributors, eligible passages, recurrence, severity |
   | `Case` | Hotspot/report links, authority, contractor, status, priority, deadline |
   | `RepairEvidence` | Case, submitter, work description, photos, capture/upload times, claimed location |
   | `Verification` | Case, baseline, follow-up sample, comparability, improvement result, reviewer |
   | `AuditEvent` | Entity, action, actor, timestamp, previous/new state, reason |

   `Passage` is essential: **ten bump detections out of twelve observed journeys mean something different from ten out of ten thousand.** Missing observations must not count as smooth-road evidence.

   Suggested states:

   `Reported → Under review → Validated → Assigned → In progress → Awaiting verification → Verified closed`

   Add explicit `Duplicate`, `Rejected—with reason`, and `Reopened` outcomes.

5. **Detection and hotspot scoring**

   Start with **recurring rough-road candidates**, rather than claiming to classify every pothole automatically.

   For each eligible sensor window:

   - Estimate gravity and orientation; derive vertical acceleration where quality permits.
   - Extract acceleration peaks, jerk, and vibration energy.
   - Compare with a rolling baseline for that journey and vehicle class.
   - Reduce confidence for poor location accuracy, loose-phone movement, or insufficient sensor coverage.
   - Associate the event with a road segment and direction, preserving location uncertainty.

   Aggregate nearby observations without merging parallel roads or opposite carriageways blindly. A location with uncertain GPS may need segment-level reporting rather than an exact point.

   For a transparent prototype score, define:

   - `n`: eligible contributor-day passages through the segment.
   - `k`: those passages containing a corroborating bump candidate.
   - `R = k / n`: recurrence.
   - `Q`: mean observation quality, between 0 and 1.
   - `S`: robust normalized severity, between 0 and 1.
   - `E`: normalized observed exposure, between 0 and 1.

   Cap each contributor’s daily influence to limit repeated trips dominating the score.

   ```text
   Evidence strength C = Q × min(k / 5, 1) × R

   Repair priority P = 100 × C × (0.7 × S + 0.3 × E)
   ```

   These are **explainable prototype heuristics, not calibrated probabilities or established safety scores**. Keep the underlying counts visible.

   A possible demonstration gate is three distinct supporting contributors, at least five eligible passages, and acceptable location quality. Tune thresholds through field validation.

   Keep the map layers separate:

   | Layer | What it can reasonably represent |
   |---|---|
   | Roughness | Repeated, quality-filtered surface disturbances |
   | Smoothness | Sufficient eligible passages showing low disturbance |
   | Slow travel | Observed speeds relative to a suitable baseline |
   | Crash reports | Suspected or confirmed incidents, explicitly distinguished |
   | Coverage | Where and when participating users supplied observations |

   User density is not total traffic volume. Bumps are not crash evidence. No data is not proof of a safe road.

6. **Repair verification**

   Establish a baseline before repair, then collect new independent passages after the contractor submits proof.

   Compare like with like: vehicle class, speed band, sensing quality, and road direction. For the prototype, use a simple comparable subset rather than a complex statistical model.

   ```text
   Improvement =
       (baseline roughness − follow-up roughness)
       / max(baseline roughness, small positive floor)
   ```

   Show the sample size alongside improvement. A proposed verification rule could require a meaningful reduction, sufficient independent follow-up observations, and reviewer approval. The threshold is a pilot setting, not a guarantee.

   If evidence is insufficient, keep the case **“Awaiting verification.”** If the defect persists, flag it for review or reopening. Photo metadata alone should not establish authenticity.

7. **Prototype tonight: one complete repair story**

   **Build the accountability loop first.** Use synthetic sensor data, clearly labeled, to demonstrate aggregation.

   | Time | Work | Completion check |
   |---|---|---|
   | Hour 1 | Schema, seeded road segments, synthetic journeys | Records link consistently |
   | Hour 2 | Map, hotspot aggregation, coverage display | Multiple contributors produce one hotspot |
   | Hour 3 | Manual report and government review/assignment | Report becomes an assigned case |
   | Hour 4 | Contractor evidence and audit history | Completion moves to awaiting verification |
   | Hour 5 | Follow-up observations and verification | One repair closes; another remains unresolved |
   | Hour 6 | Integration checks, interface polish, demo recording, deck | Entire story runs reliably |

   **Tonight’s scope:** one neighborhood, one defect category, three role views, one successful repair, and one failed or insufficiently evidenced repair.

   **Defer:** production background sensing, real government integrations, automatic ambulance dispatch, Bluetooth relaying, and validated crash prediction. If a native collector already exists, add an optional foreground capture; otherwise it should not block the demo.

   Check meaningful failure cases: duplicate reports merge, repeated uploads do not inflate support, unauthorized roles cannot change cases, and contractor completion cannot bypass verification.

   Suggested 90-second demo:

   **Several journeys detect a rough segment → a user adds a photo → the authority assigns work → the contractor submits proof → later journeys show improvement → the case closes with evidence.**

8. **Crash assistance and Bluetooth roadmap**

   Treat this as a separate research and validation track.

   A future crash workflow could combine several signals to flag a **suspected incident**, then offer a cancellation countdown and an opt-in escalation path. A dropped phone or hard brake must not automatically become an emergency dispatch.

   Bluetooth relaying would require compatible nearby participating devices, applicable permissions, and eventual connectivity. It cannot assume arbitrary nearby phones will receive or forward an alert, or that a relay will reach an ambulance.

   A future relay packet would need a unique incident ID, timestamp, location uncertainty, expiry, hop limit, duplicate suppression, and authentication. Emergency integrations require operational partners and acknowledgement handling.

   For tonight, show only a **labeled simulation**: disconnected phone → participating relay phone → server acknowledgement. Do not place real emergency calls.

9. **Deck and submission wording**

   A six-slide deck is enough:

   | Slide | Message |
   |---|---|
   | Problem | Reporting does not ensure ownership, repair, or verified resolution |
   | Solution | Everyday journeys generate evidence throughout the repair lifecycle |
   | Workflow | Road users → authority → contractor → independent verification |
   | Intelligence | Multi-user corroboration, coverage-aware scoring, and uncertainty |
   | Demo | One defect from detection to verified closure |
   | Pilot | Validate sensing and workflow with one road-owning organization |

   **Submission title:**  
   *Amber Spot — Road Intelligence That Verifies Repairs*

   **One-line pitch:**  
   “Amber Spot combines road-user reports and multi-user motion observations to identify recurring road problems, coordinate repairs, and verify whether conditions improve.”

   **Project description:**  
   “Amber Spot is an all-vehicle road intelligence and accountability concept for India. It connects road users, authorities, and contractors through a shared case history. Repeated observations help identify rough-road candidates; authorities review and assign cases; contractors submit repair evidence; and independent follow-up observations help determine whether repairs worked. The proposed prototype demonstrates this end-to-end workflow using clearly labeled synthetic journey data.”

   After building, replace “proposed prototype” with a precise description of what actually runs. Keep crash assistance and Bluetooth relay under **future work**.

10. **Risks and pilot success**

   | Risk | Practical response |
   |---|---|
   | Different phones, mounts, speeds, and vehicles | Calibrate separately; expose quality; validate against inspected road conditions |
   | Speed breakers or phone movement mistaken for defects | Corroborate across users; allow classification and reviewer correction |
   | Sparse or biased coverage | Display coverage and uncertainty; retain manual reporting |
   | Fabricated reports or repair proof | Limit contributor influence, audit changes, use independent follow-up |
   | Battery and platform restrictions | Measure consumption; test supported foreground/background behavior |
   | Sensitive routes, faces, or number plates | Minimize retention, restrict precise traces, redact incidental identifiers; omit face recognition |
   | No authority willing to operate the workflow | Pilot with a municipality, campus, fleet, or private road operator |
   | Unsafe warning or emergency claims | Start with retrospective intelligence; validate assistance separately |

   Measure **inspection-confirmed detection precision, location error, battery use per journey hour, assignment time, verified closure rate, and recurrence after repair**. Report results by vehicle class where samples permit. Assess missed defects using independently inspected routes, not only reported hotspots.

   **Tonight’s success criterion:** a reviewer can follow one road problem from corroborated evidence to assignment, repair proof, and an independent closure decision.
