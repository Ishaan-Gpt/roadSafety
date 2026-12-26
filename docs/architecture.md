# How Amber Spot is built

Eight agents pass a case from one to the next. Each has one job, wakes up only for its own kind of event, and hands its result on as a new event. Watch them work as [boxes and wires on the dashboard](https://ishaan-gpt.github.io/roadSafety/dashboard.html#agents), or follow a single photo through the checks at [pipeline.html](https://ishaan-gpt.github.io/roadSafety/pipeline.html).

```mermaid
flowchart LR
  P[Police crash list] --> A[Intake agent] --> B[Clock agent] --> C[Priority agent] --> D[Planner agent]
  D --> K[Contractor repairs the road and sends a photo]
  K --> E[Proof agent]
  E -->|does not fit| K
  E -->|fits| F[Photo agent, AI]
  F --> G{Government engineer decides}
  G -->|no| K
  G -->|yes| H[Follow-up agent]
  H -->|someone is hurt again| B
  G -.-> J[Audit agent checks every entry]
  E -.-> J
```

| Agent | Its job | What it is | It never |
|---|---|---|---|
| Intake | Reads each new police record and passes on the serious ones | Rules | changes a record |
| Clock | Starts, restarts and ends the one-year clock | Rules | stops a clock because somebody asked |
| Priority | Compares the place with plain luck and says how urgent it is | Statistics | hides a place that looks like luck |
| Planner | Writes the work order, and says if the photo must be taken after dark | Rules | says a cause that is not in the record |
| Proof | Checks the time, place and work against how people were hurt | Rules | accepts a repair |
| Photo | Finds the board in the photo, reads the code and checks the sky | Two neural networks (PP-OCRv4) | accepts or refuses |
| Follow-up | Asks for a new look after 3 and 12 months, and points out late visits | Rules | marks a check as done |
| Audit | Checks the whole case file after every new entry | Hash chain | repairs a broken file quietly |

In the replay some made-up photos are wrong on purpose: taken in daylight, far from the place, or with an older code on the board. The made-up engineer reads the board directly and not through the AI. The photo agent reads boards that a program drew on a demo picture; it has not been tried on handwriting. The server checks uploaded proofs with the same rules, but does not yet run the photo agent on them (each phone or browser does).

Seven of the eight follow fixed rules on purpose. When a repair is refused, the contractor must be told exactly why, and a rule can always say why. If the photo agent fails, the engineer is told to read the board, and the rest carry on.

## The proof camera

An ordinary photo can be edited, so the phone app takes the repair photo itself ([camera.html](https://ishaan-gpt.github.io/roadSafety/camera.html), [engine/seal.js](../engine/seal.js)).

1. The camera takes the picture. An old photo cannot be chosen.
2. It notes the time, the place, the light and the code for that place, and works out the photo's fingerprint (SHA-256).
3. The phone signs all of it (ECDSA P-256). In the Android app the key is made inside the phone's own key store and cannot be copied out. The app also uses the light sensor, and notes when the phone reports a made-up position or its clock does not match GPS time.
4. The signed note travels inside the JPEG. On the other side one check says: nothing was changed, the photo was changed, the note was changed, or there is no seal.

What it does not do: it cannot tell a real road from a printed picture of one, and it does not yet prove that a key belongs to a real Amber Spot phone. The engineer compares the short phone number shown with the one from the first visit. It has not been tried at a real roadside.

The agents are in [agents/team.js](../agents/team.js), the rules they use are in [engine/](../engine/), and the photo reader is in [agents/read.js](../agents/read.js).

## Where it runs

**On the public website** the agents run on the visitor's own device, the AI too. It works with no signal and no photo leaves the phone.

**On your own server** (`npm start`) the agents run on the server and the dashboard watches them live. Each open dashboard gets its own replay. On the clock page, two people in two offices also share one case file. The server is in `server/` and needs nothing installed except Node.

- Each person has a key. A contractor's key cannot accept a repair, and an engineer's key cannot send one.
- The server judges every proof again with the same rules, whatever the page said.
- When one side writes, the other side's screen changes at once.
- An AI assistant can connect at `/mcp` with a reading key. It gets four tools: list the places, read a case, try a proof, compare two crash lists. There is no tool that accepts a repair.

## What keeps it safe

- The AI can only warn. It cannot accept or refuse anything, because it can misread.
- A place is accepted only by a person, who ticks each repair they have seen.
- Changed entries, swapped photos, reused photos, wrong keys, two people writing at once and an agent that fails are all tested (`npm test`).
- With `AMBER_LIVE=1` the server takes no demo photos and no entry with an old date.

## What it does not have

We did not train the photo reader; it is an open model by the PaddleOCR team. On 80 boards drawn by computer, it read all 40 clear ones and 35 of 40 made small, dim and blurred, and it never called a wrong code right (`node scripts/check-reader.mjs`). We have not tried it on handwriting at a real road. There is no chatbot, and no AI makes a decision. The agents on the dashboard work through a replay with made-up people; they are not yet connected to the shared case file two offices write on the clock page. The crash records are from 2015 to 2018, not a live feed, because India does not publish one. The keys are simple shared keys, not full user accounts. No public server is running yet, only the website.

## Put the server online

The `Dockerfile` runs on any host that takes containers. `render.yaml` is ready for Render: choose New, then Blueprint, and pick this repository. Render makes the two keys and shows them to you under Environment. On its free plan saved cases are lost when it restarts, which is fine for a demo and not for a real road.
