RECORDABLE: v2

# App map: addresses and handles for recording `app.html`

## clock.html
The main tool. The crashes are real, the contractor, the engineer and the photos are made up.

| Address | What opens |
|---|---|
| `clock.html` | the clock |
| `clock.html?demo` | the walk through, from its first step |
| `clock.html?as=contractor`, `clock.html?as=engineer` | one side each, live between two tabs of one browser. On two computers: **Send case file**, then **Open a case file** |

The eight steps of the walk through: 1 the clock starts, 2 it restarts and goes to the top of the list, 3 the contractor's finding, 4 the daylight photo is refused, 5 the photo taken after dark passes the checks, 6 the engineer reads the code, ticks both boxes (`[data-tick=code]`, `[data-tick=work]`) and accepts (`#accept`), 7 the contractor writes "rider's fault" elsewhere, 8 the next crash, with everything said before.

Demo photos: `site/clock/demo-day.jpg` and `demo-night.jpg`. Picture for the deck and README: `site/clock/shot.png`.

Start it with `npm start` (http://localhost:4173). Wait for `body[data-ready="true"]` before doing anything. It is composed for 1440x900 and 1920x1080; the phone layout begins below 1000 px.

## What is on screen
The whole page is one painted land with the road folded across it. The lettering top left is the count, the kilometre stone on the right says everything else, and the shoulder of the road along the foot is time. Choosing a place walks the view towards it (1.1 s) and grows a stone beside it; closing the stone steps back.

The land follows the month on the shown date: winter from December to mid January, palash red in mid March, dry gold in mid May, flooded green from late July to early September, white kash in mid October. In between, two seasons are mixed.

**The opening.** Once per visit (once per browser tab session) the road is painted along its length and the stones and lights come up behind the brush. It starts the moment `data-ready` turns `true`, lasts 1.25 s, and `body.is-opening` is there while it runs. Any key or press skips it. A new browser context always shows it; to leave it out, run `sessionStorage.setItem('amber-spot-opened', '1')` before the page loads, or ask for reduced motion.

## Addresses (everything after `#`)
| Key | Values | Meaning |
|---|---|---|
| `road` | `nh2`, `nh9`, `sample` | which road; `sample` loads the sample register by itself |
| `date` | `2015-04-19` | the day shown. Left out means the last day on record |
| `km` | `497.75` | the stretch picked, lit or not |
| `panel` | `road`, `place`, `sheet`, `work`, `register`, `luck`, `check` | what the stone on the right says |
| `workdone` | `2016-06-01` | with `panel=work` |
| `speed` | `week`, `month`, `quarter` | how much time passes each second of play |
| `play` | `1` | play starts at once |
| `run` | `1` | with `panel=luck`, scattering starts at once |

Changing the hash in an open page moves it there without a reload.

## Good shots
| Shot | Address |
|---|---|
| Empty road, about to play | `app.html#road=nh2&date=2015-01-01&speed=month` then click `#play` |
| The stone at 497.75 before its light, playing towards it | `app.html#road=nh2&date=2015-03-05&km=497.75&speed=week&play=1` (lights 19 April, about 7 s in) |
| The day it lights | `app.html#road=nh2&date=2015-04-19&km=497.75` |
| The day it goes steady | `app.html#road=nh2&date=2015-07-19&km=497.75` |
| 402 days | `app.html#road=nh2&date=2016-05-25&km=497.75` (`#ahead` reads "402 days ahead of the official rule") |
| All three years | `app.html#road=nh2` (48 flashed, 17 steady, 62 official) |
| The land in flood, the lights at their warmest | `app.html#road=nh2&date=2017-08-20` |
| Palash red | `app.html#road=nh2&date=2015-03-18` |
| Work sheet | `app.html#road=nh2&km=497.75&panel=sheet` |
| Did the work help? | `app.html#road=nh2&km=497.75&panel=work&workdone=2016-06-01` (cannot tell yet) |
| Same check, a quiet stretch | `app.html#road=nh2&km=497.20&panel=work&workdone=2017-01-01` (reads "Fewer than expected". It is a what-if: no work is on record there, and the panel says so) |
| Could this be luck? | `app.html#road=nh2&panel=luck&run=1` (20 scattered roads, about 10 s; the crashes fly to random places each round) |
| Check our numbers | `app.html#panel=check` (runs on opening, about a second, 925 of 925) |
| A messy register | `app.html#panel=register` then click `#try-sample`, or `app.html#road=sample&panel=register` |
| The road where it helps least | `app.html#road=nh9` |
| A place with no light, and why | `app.html#road=nh2&km=455.2` |

## Handles
| What | Selector |
|---|---|
| Page is ready | `body[data-ready="true"]`; opening: `body.is-opening`; playing: `body.is-playing`; scattered road shown: `body.is-scattered`; view walked close to a place: `body.is-near` |
| Road switch | `#roads [data-road="nh2"]`, `[data-road="nh9"]`, `[data-road="own"]` (after a register is loaded) |
| Tools | `#tools [data-panel="register"]`, `[data-panel="luck"]`, `[data-panel="check"]` |
| Play or pause | `#play` (`data-playing`) or the space bar |
| Speed | `#speed` (click cycles; `data-speed` 0, 1, 2) |
| Date | `#shown-date` (`data-date`), slider `#scrub` (left and right arrows move a day, with Shift 30 days). The painted handle is `.tl-knob` |
| The count, top left | `#counters`; inside it `#count-flashed`, `#count-official`, `#count-crashes`, `#count-exposed`, `#count-steady` (number in `b[data-value]`) |
| The map | `#ribbon` (`data-season`); a light: `.light[data-km="497.75"]` with `data-state` `flashing` or `steady`; hidden until lit |
| Next or previous light | `]` and `[` keys |
| Kilometre stones on the map | `.kmstone[data-stone="495"]`; the one that grows beside the chosen place: `.rb-flag` |
| The stone | `#stone` (`data-state`, `data-panel`), lettering `#stone-sign`, title `#stone-title`, scrolling part `#stone-body`, close `#stone-close` or Escape |
| Dossier | `#ahead`, tally `#tallied`, `#summary`, `#meaning`, `#evidence`, `#after`, `#fixes [data-fix]`, `#approval`, `#open-sheet`, `#open-work` |
| Latest lights list | `#feed button` |
| Sheet | `dialog#sheet`, paper `#sheet-text`, `#sheet-print`, `#sheet-copy`, `#sheet-download`, `#sheet-close`, status `#sheet-said` |
| Did the work help? | date `#work-date`, answer `#verdict` (`data-verdict`: `working`, `worse`, `cannot tell`, `not enough`), `#verdict-text` |
| Register | file input `#register-file`, `#try-sample`, `#download-sample`, `#register-read`, `#refused [data-reason]`, `#column-map [data-field]`, `#register-roads button` |
| Luck | `#luck-run`, `#luck-view`, chart rows `#luck-chart [data-row]` (`data-real`, `data-random`), `#luck-count`, `#luck-say` |
| Check | `#recheck` (`data-state`: `running`, `match`, `mismatch`, `failed`; `data-matched`, `data-total`), rows `[data-path]` with `data-same`, `#recheck-run` |
| On a phone | the map is the page and scrolls; the stone lies low and `#stone-grip`, or a pull on its head, raises it (`body.is-raised`); the four tools are behind `#menu` (`body.is-menu`) |

Scroll inside the stone with `document.querySelector('#stone-body').scrollTo({ top: 500, behavior: 'smooth' })`.

`node scripts/check-site.mjs` opens every address above and checks the numbers (about a minute; it needs Playwright). `--shots folder` also saves a picture of each address.
