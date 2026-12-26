# How Amber Spot is built

Seven steps and then a person. You can watch all of them run on real crash records at [pipeline.html](https://ishaan-gpt.github.io/roadSafety/pipeline.html).

```mermaid
flowchart LR
  A[Police crash list] --> B[1 Crash list, cleaned]
  B --> C[2 Clock keeper]
  C --> D[3 Luck checker]
  D --> E[Contractor repairs the road and sends a photo]
  E --> F[4 Photo clock]
  F --> G[5 Rule checker]
  G -->|does not fit| E
  G -->|fits| H[6 Photo reader, AI]
  H --> I{Government engineer decides}
  I --> J[7 Case keeper]
  J -->|someone is hurt again| C
```

| Step | What it does | What it is | Code |
|---|---|---|---|
| 1 Crash list | Reads a crash list, fixes typed places and dates, says which rows it refused | Rules | `engine/import.js`, `scripts/prepare_nhai.mjs` |
| 2 Clock keeper | Starts one year at a place when a walker, cyclist or rider is killed or badly hurt | Rules | `engine/clock.js` |
| 3 Luck checker | Says if a place has more crashes than plain luck would give | Statistics | `engine/amber.js`, `bench/` |
| 4 Photo clock | Reads the time and place saved inside the photo file, and its fingerprint | Rules | `engine/proof.js` |
| 5 Rule checker | Compares the repair and the photo with how people were hurt. Can say no, never yes | Rules | `engine/proof.js` |
| 6 Photo reader | Finds the writing in the picture and reads it, and looks at how bright the sky is. It only warns | Two neural networks (PP-OCRv4), on the device | `site/look/`, `engine/look.js` |
| 7 Case keeper | Keeps every entry in order, each one locked to the one before | Hash chain and server | `engine/file.js`, `server/` |

## Where it runs

**On the public website** everything runs on the visitor's own device, the AI too. It works with no signal and no photo leaves the phone.

**On your own server** (`npm start`) two people in two offices share one case file. The server is in `server/` and needs nothing installed except Node.

- Each person has a key. A contractor's key cannot accept a repair, and an engineer's key cannot send one.
- The server judges every proof again with the same rules, whatever the page said.
- When one side writes, the other side's screen changes at once.
- An AI assistant can connect at `/mcp` with a reading key. It gets four tools: list the places, read a case, try a proof, compare two crash lists. There is no tool that accepts a repair.

## What keeps it safe

- The AI can only warn. It cannot accept or refuse anything, because it can misread.
- A place is accepted only by a person, who ticks each repair they have seen.
- Changed entries, swapped photos, reused photos, wrong keys and two people writing at once are all tested (`npm test`).
- With `AMBER_LIVE=1` the server takes no demo photos and no entry with an old date.

## What it does not have

We did not train the photo reader; it is an open model by the PaddleOCR team. On 80 boards drawn by computer, it read all 40 clear ones and 36 of 40 made small, dim and blurred, and it never called a wrong code right (`node scripts/check-reader.mjs`). We have not tried it on handwriting at a real road. There is no chatbot and no group of AI agents making decisions. The crash records are from 2015 to 2018, not a live feed, because India does not publish one. The keys are simple shared keys, not full user accounts. No public server is running yet, only the website.

## Put the server online

The `Dockerfile` runs on any host that takes containers. `render.yaml` is ready for Render: choose New, then Blueprint, and pick this repository. Render makes the two keys and shows them to you under Environment. On its free plan saved cases are lost when it restarts, which is fine for a demo and not for a real road.
