# Later: detect, warn, rescue, verify

**This is a plan, and the entry does not claim it.** Two scoring formulas are written (`engine/hotspot.js`). Nothing collects data for them yet and the app does not use them. What works today is the clock and the proof check in the README. The one piece that would strengthen it first is the last: phone passes before and after a repair, as a second proof.

Aim: roads report themselves. Citizens do not file complaints; phones detect danger, government assigns fixer, fixer proof is verified, repeat sensor passes confirm smoothness improved.

## Three bodies
1. Citizen app: accelerometer+gyroscope+GPS detects pothole/bump, road smoothness, traffic slowdown, suspected crash. Repeated passes cluster hazard, confidence rises.
2. Government: validates cluster, prioritises, assigns fixer, engineer sign-off.
3. Fixer/contractor: repairs, submits time/place/photo proof. Cannot approve own work.

Loop: detected -> corroborated -> assigned -> proof -> independent verification -> closed/reopened.

## Prevention
Approaching driver gets audio warning before corroborated pothole/black spot. No screen interaction while driving.

## Crash + Bluetooth relay
Suspected crash: abrupt acceleration/rotation/speed drop/inactivity, cancel countdown. No cancel + no internet: encrypted BLE alert to nearest participating phone, relay phone uploads, acknowledgement returns. One-hop first, mesh later. Prototype mock emergency dashboard, no claim live ambulance dispatch.

## Verification
Before/after roughness from citizen passes + contractor proof matching crash time/place/harm + engineer decision. Daylight proof cannot close night hazard.

## Limits
Phone placement, braking, drops cause false positives; corroboration required. Bluetooth needs nearby opted-in phone. Privacy: opt-in trip mode, local processing, minimal event upload, no full route retention.

All vehicles covered, auto + manual reporting, contractor exact who/when/what/where proof, loop iterates until verified smooth.
