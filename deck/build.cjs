// Builds deck/amber-spot-deck.pptx. Results are read from bench/*.json, never typed twice.
// Usage: npm install --no-save pptxgenjs jszip && python3 deck/backdrops.py && node deck/build.cjs
// Titles are set in Yatra One (OFL, fonts.google.com/specimen/Yatra+One). Install it, or read the PDF, where it is embedded.
const fs = require('fs'), path = require('path');
const Pptx = require('pptxgenjs');
const JSZip = require('jszip');
const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'bench', f)));
const { nh2, nh9 } = read('results-india.json'), luck = read('results-shuffle.json')['NH-2 Barwa-Adda–Panagarh'];
const uk = { rural: read('results-uk.json'), urban: read('results-uk-urban.json'), b: read('results-uk-b.json') };
const sum = (f) => Object.values(uk).reduce((s, r) => s + f(r), 0), n = (x) => x.toLocaleString('en-IN');

const THEME = { name: 'Kilometre stone', headFontFace: 'Yatra One', bodyFontFace: 'Calibri', colors: { dk1: '1E2224', lt1: 'FFFFFF', dk2: '4C5356', lt2: 'EEF0EB', accent1: 'F2B400', accent2: '9AA19F', accent3: '8E3B22', accent4: '3F5E3E', accent5: 'B07F00', accent6: '1E2224', hlink: '8E3B22', folHlink: '4C5356' } };
const p = new Pptx(); p.layout = 'LAYOUT_WIDE'; p.title = 'Amber Spot'; p.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = p.SchemeColor, S = p.ShapeType;
const W = 13.333, H = 7.5, M = 0.65;
const stone = (x, y, w, h) => [ // the painted kilometre stone: yellow head, white body
  { shape: { type: S.round2SameRect, options: { x, y, w, h: h * 0.4, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0.5 } } } },
  { shape: { type: S.rect, options: { x, y: y + h * 0.4, w, h: h * 0.6, fill: { color: C.background1 }, line: { color: C.accent2, width: 0.75 } } } },
];
/** The library writes scheme colours but keeps Office's stock palette in the theme; put ours there. */
async function applyTheme(file, theme) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  for (const f of Object.keys(zip.files).filter((k) => /^ppt\/theme\/theme\d+\.xml$/.test(k))) {
    let x = await zip.file(f).async('string');
    x = x.replace(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/, `<a:clrScheme name="${theme.name}">${Object.entries(theme.colors).map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join('')}</a:clrScheme>`);
    zip.file(f, x);
  }
  for (const f of Object.keys(zip.files)) if (zip.files[f].dir) delete zip.files[f]; // some viewers refuse folder entries
  fs.writeFileSync(file, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}
const bg = (f) => ({ path: path.join(__dirname, 'bg', f) });
/** The wall slides carry their title on the stone's yellow head; the others stand in the homepage's own world. */
function layout(title, picture, o) {
  const objects = [];
  if (!o.dark) for (const { shape } of stone(W - 1.32, H - 1.02, 0.72, 0.82)) objects.push({ rect: shape.options });
  objects.push({ placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.22, w: W - 2 * M, h: 1.2, fontSize: 32, bold: false, color: o.dark ? C.background1 : C.text1, align: 'left', valign: 'middle', margin: 0, ...o.title }, text: '' } });
  p.defineSlideMaster({ title, background: bg(picture), objects, ...(o.dark ? {} : { slideNumber: { x: W - 1.32, y: H - 0.66, w: 0.72, h: 0.4, fontSize: 14, bold: true, color: C.text1, align: 'center', valign: 'middle', fontFace: '+mn-lt' } }) });
}
layout('WALL', 'wall.jpg', { dark: false });
layout('DAWN', 'dawn.jpg', { dark: true, title: { y: 2.0, w: 7.6, h: 0.6, fontSize: 26 } });
layout('NIGHT', 'night.jpg', { dark: true, title: { y: 0.5 } });
layout('DUSK', 'dusk.jpg', { dark: true, title: { y: 0.45, w: 7.2, valign: 'top' } });
const add = (section, master, title, notes) => { const s = p.addSlide({ masterName: master, sectionTitle: section }); s.addText(title, { placeholder: 'title' }); s.addNotes(notes); return s; };
const text = (s, t, o) => s.addText(t, { isTextBox: true, margin: 0, fontSize: 16, color: C.text1, valign: 'top', align: 'left', ...o });
const big = (s, num, label, x, y, w, dark, size = 60) => { text(s, num, { x, y, w, h: 0.95, fontSize: size, fontFace: '+mj-lt', color: dark ? C.accent1 : C.text1, objectName: `figure ${num}` }); text(s, label, { x, y: y + 1.0, w, h: 1.0, fontSize: 16, color: dark ? C.background1 : C.text2, objectName: `label ${num}` }); };
const light = (s, x, y, d, kind) => { s.addShape(S.ellipse, { x, y, w: d, h: d, fill: { color: kind === 'black' ? C.text1 : C.accent1, transparency: kind === 'flashing' ? 55 : 0 }, line: { color: kind === 'black' ? C.text1 : C.accent5, width: 2, dashType: kind === 'flashing' ? 'dash' : 'solid' }, objectName: `${kind} light`, altText: `${kind} light` }); };
const axis = { catAxisLabelColor: C.text1, catAxisLabelFontSize: 14, catAxisLabelFontFace: '+mn-lt', valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, dataLabelColor: C.text1, dataLabelFontSize: 14, dataLabelFontBold: true, dataLabelFontFace: '+mn-lt', showValue: true, dataLabelPosition: 'outEnd' };

(async () => {
  p.addSection({ title: 'Novelty' });
  { const s = add('Novelty', 'DAWN', 'Two crashes can be enough to go and look', 'Novelty first, as the brief asks. We replayed real crash records in date order and measured how much sooner a warning would have come, and we tested the official rule itself against chance.');
    text(s, 'Amber Spot', { x: M, y: 0.6, w: 7.2, h: 1.25, fontSize: 72, fontFace: '+mj-lt', color: C.accent1, objectName: 'name' });
    text(s, 'India calls a stretch of highway a black spot after five serious crashes. Amber Spot can light it after as few as two, when they involve people walking, cycling or on a two-wheeler and one of them was serious.', { x: M, y: 2.85, w: 5.9, h: 1.3, fontSize: 18, color: C.background1 });
    const rows = [[`${luck.flashing.serious_after}, where luck gives ${Math.round(luck.flashing.serious_after_if_random)}`, 'We replayed real crash records one day at a time. This is how many serious crashes came to our lit places afterwards.'], [`${Math.round(luck.official.places_if_random)} by luck, ${luck.official.places} for real`, 'We tested the official rule against luck. Scatter the same crashes at random and it still names this many black spots.'], ['Flashing, then steady', `Flashing asks for a visit. Steady asks for money, and luck lights about ${luck.steady.places_if_random < 1.5 ? 'one' : Math.round(luck.steady.places_if_random)} steady place where the real road has ${luck.steady.places}.`]];
    rows.forEach(([a, b], i) => { const x = M + i * 4.1; text(s, a, { x, y: 4.95, w: 3.8, h: 0.5, fontSize: 22, fontFace: '+mj-lt', color: C.accent1 }); text(s, b, { x, y: 5.5, w: 3.65, h: 1.1, fontSize: 15, color: C.background1 }); });
    text(s, 'Road Safety Hackathon 2027, Theme 02: riders and pedestrians', { x: M, y: 6.88, w: 9, h: 0.3, fontSize: 12, color: C.background1 }); }

  p.addSection({ title: 'Problem' });
  { const s = add('Problem', 'WALL', 'At kilometre 497.75 the wait took 402 days', 'Every date here is in the published NHAI records: 86, 88, 151, 291, 636, 639 and 735. The official rule is replayed on the same records.');
    const y = 3.35, x0 = M + 0.1, x1 = W - M - 0.3, t = (d) => Date.parse(d), a = t('2015-02-15'), b = t('2016-06-20'), X = (d) => x0 + ((t(d) - a) / (b - a)) * (x1 - x0);
    s.addShape(S.rect, { x: x0, y: y - 0.21, w: x1 - x0, h: 0.42, fill: { color: C.text1 }, objectName: 'road' });
    for (let i = 0; i < 24; i++) s.addShape(S.rect, { x: x0 + 0.2 + i * ((x1 - x0) / 24), y: y - 0.02, w: 0.24, h: 0.04, fill: { color: C.background1 }, objectName: 'lane mark' });
    for (const [d, k] of [['2015-04-19', 'steady'], ['2016-05-25', 'black']]) { s.addShape(S.ellipse, { x: X(d) - 0.33, y: y - 0.33, w: 0.66, h: 0.66, fill: { color: k === 'black' ? C.text1 : C.accent1 }, line: { color: C.background1, width: 3 }, objectName: `${k} on ${d}` }); }
    for (const d of ['2015-07-19', '2016-03-14']) s.addShape(S.ellipse, { x: X(d) - 0.12, y: y - 0.12, w: 0.24, h: 0.24, fill: { color: C.background1 }, objectName: `deaths ${d}` });
    text(s, [{ text: '19 April 2015', options: { bold: true, breakLine: true } }, { text: 'The third rider in six weeks comes down here. Amber Spot flashes.' }], { x: M, y: 2.0, w: 3.6, h: 1.0 });
    text(s, [{ text: '25 May 2016', options: { bold: true, breakLine: true } }, { text: 'The fifth serious crash. The official rule is met.' }], { x: 10.1, y: 2.0, w: 2.6, h: 1.0 });
    text(s, [{ text: '19 July 2015', options: { bold: true, breakLine: true } }, { text: 'A rider is killed.' }], { x: X('2015-07-19') - 0.9, y: 3.85, w: 2.2, h: 0.65 });
    text(s, [{ text: '13 and 14 March 2016', options: { bold: true, breakLine: true } }, { text: 'Two people on foot are killed on consecutive nights.' }], { x: X('2016-03-14') - 1.5, y: 3.85, w: 2.9, h: 0.9 });
    text(s, 'The rule counts serious crashes only, of any kind, and waits for five in three years. People on two-wheelers and on foot were 66.8% of the 1,77,175 killed on Indian roads in 2024, and the minor crashes that came before are never counted.', { x: M, y: 5.35, w: 8.6, h: 1.1, fontSize: 17 });
    text(s, 'Sources: NHAI crash records (Zenodo 7773156, CC BY 4.0); MoRTH, Road Accidents in India 2024; MoRTH black-spot protocol, 2015', { x: M, y: 6.85, w: 10.5, h: 0.3, fontSize: 11, color: C.text2 }); }

  p.addSection({ title: 'Solution' });
  { const s = add('Solution', 'WALL', 'In goes a crash register, out comes a repair list', 'The same 500 metres and three years as the official rule, so the comparison is fair. The repair is chosen by what the crashes there have in common.');
    const cols = [['flashing', 'Flashing amber', 'Go and look', 'At least two crashes on different days that involve someone on foot or two wheels, one of them serious, and more than this road\'s average.'], ['steady', 'Steady amber', 'Spend money here', 'The pattern still stands after allowing for every stretch on the road that luck could have picked.'], ['black', 'Black spot', 'The official rule', 'Five serious crashes or ten deaths in three years. Shown beside ours, on the same records.']];
    cols.forEach(([k, a, b, c], i) => { const x = M + i * 4.1; s.addShape(S.roundRect, { x, y: 1.95, w: 3.83, h: 2.75, rectRadius: 0.08, fill: { color: C.background1, transparency: 25 }, objectName: `${k} card` }); light(s, x + 0.3, 2.2, 0.55, k); text(s, a, { x: x + 1.05, y: 2.12, w: 2.6, h: 0.4, fontSize: 20, fontFace: '+mj-lt' }); text(s, b, { x: x + 1.05, y: 2.5, w: 2.6, h: 0.3, fontSize: 16, color: C.text2 }); text(s, c, { x: x + 0.3, y: 3.05, w: 3.25, h: 1.5, fontSize: 15 }); });
    const steps = [['The evidence', 'Each crash, with its date, place, hour and record number'], ['The repair', 'Chosen by what the crashes share, with the IRC standard'], ['The sheet', 'One page the District Road Safety Committee can sign'], ['The check', 'Did it help, or was it just a quiet year?']];
    steps.forEach(([a, b], i) => { const x = M + i * 2.95; text(s, a, { x, y: 5.0, w: 2.65, h: 0.4, fontSize: 20, fontFace: '+mj-lt' }); text(s, b, { x, y: 5.42, w: 2.65, h: 0.8, fontSize: 15, color: C.text2 }); }); }

  p.addSection({ title: 'Current stage' });
  { const s = add('Current stage', 'WALL', 'It runs today, in a browser, on real highway records', 'Everything on this slide can be opened from the repository with npm start. The app, the benchmark and the tests share one engine.');
    const img = path.join(__dirname, 'app.png');
    if (fs.existsSync(img)) s.addImage({ path: img, x: M, y: 1.85, w: 7.7, h: 4.81, altText: 'Amber Spot showing NH-2 with its lights and the evidence for kilometre 497.75', objectName: 'app screenshot' }); else s.addShape(S.rect, { x: M, y: 1.85, w: 7.7, h: 4.81, fill: { color: C.background2 }, objectName: 'app screenshot missing' });
    const items = [['Working proof of concept', '123 km of NH-2 and 105 km of NH-9, three to six years, day by day'], ['Takes your own register', 'Any CSV, Indian dates and chainage, a reason for every refused row'], ['Nothing leaves the computer', 'No server, no login, no sensors'], ['Checks itself', 'Recomputes our published numbers in front of you'], ['Not done yet', 'No road has been repaired because of it. That is what the pilot is for']];
    items.forEach(([a, b], i) => { text(s, a, { x: 8.75, y: 1.8 + i * 0.89, w: 3.93, h: 0.33, fontSize: 17, bold: true }); text(s, b, { x: 8.75, y: 2.12 + i * 0.89, w: 3.93, h: 0.55, fontSize: 14, color: C.text2 }); }); }

  p.addSection({ title: 'Road safety impact' });
  { const s = add('Road safety impact', 'NIGHT', 'After the light came on, the crashes kept coming to the same places', 'These are counts from the record, not lives saved. They show what was still ahead when the warning was already possible.');
    const k = nh2.stake;
    big(s, `${nh2.flashing.serious_after}`, `serious crashes involving walkers, cyclists and riders at ${nh2.flashing.places} half-kilometre places on NH-2, after they flashed`, M, 1.95, 3.6, true, 66);
    big(s, `${k[0].deaths}`, 'people killed in those crashes', 4.85, 1.95, 3.2, true, 66);
    big(s, `${Math.round(nh2.flashing.share_after)}%`, 'of all such crashes on the road, on 24 of its 123 km', 8.75, 1.95, 3.6, true, 66);
    text(s, 'Time to act', { x: M, y: 4.45, w: 3.6, h: 0.4, fontSize: 21, fontFace: '+mj-lt', color: C.accent1 });
    text(s, `If repairs had taken 90 days, ${k[1].serious_crashes} of those crashes were still to come. At 180 days, ${k[2].serious_crashes}.`, { x: M, y: 4.95, w: 3.5, h: 1.3, fontSize: 17, color: C.background1 });
    text(s, 'How a pilot measures it', { x: 4.6, y: 4.45, w: 3.9, h: 0.4, fontSize: 21, fontFace: '+mj-lt', color: C.accent1 });
    text(s, [{ text: 'Days from the first warning to finished work', options: { bullet: true, breakLine: true } }, { text: 'Serious crashes per treated place, against what its own history predicts', options: { bullet: true, breakLine: true } }, { text: 'Places treated before they met the official rule', options: { bullet: true } }], { x: 4.6, y: 4.95, w: 3.9, h: 1.9, fontSize: 16, color: C.background1, paraSpaceAfter: 5 }); }

  p.addSection({ title: 'Evidence' });
  { const s = add('Evidence', 'WALL', `After the lights: ${luck.flashing.serious_after} serious crashes, ${Math.round(luck.flashing.serious_after_if_random)} by luck`, 'The pass marks were committed to the repository before each British run. The failed marks are in docs/protocol.md with the passed ones.');
    text(s, 'Black spots in Britain where amber came first', { x: M, y: 1.8, w: 6.2, h: 0.35, fontSize: 16, bold: true });
    const rows = [['Urban A roads', uk.urban], ['B roads', uk.b], ['Rural A roads', uk.rural]].sort((x, y) => x[1].earlier.share - y[1].earlier.share);
    s.addChart(p.charts.BAR, [{ name: 'Amber first', labels: rows.map((r) => r[0]), values: rows.map((r) => r[1].earlier.share / 100) }], { ...axis, x: M - 0.1, y: 2.1, w: 6.3, h: 2.6, barDir: 'bar', barGapWidthPct: 45, chartColors: [C.accent1], dataLabelFormatCode: '0%', valAxisMaxVal: 1, valAxisMinVal: 0, showLegend: false, altText: 'Share of black spots where amber came first, by road set' });
    text(s, 'Places marked on NH-2, and by luck alone', { x: 7.25, y: 1.8, w: 5.4, h: 0.35, fontSize: 16, bold: true });
    const L = ['Official rule', 'Flashing amber', 'Steady amber'], G = [luck.official, luck.flashing, luck.steady];
    s.addChart(p.charts.BAR, [{ name: 'Real road', labels: L, values: G.map((g) => g.places) }, { name: 'Same crashes, scattered at random', labels: L, values: G.map((g) => (g.places_if_random < 5 ? g.places_if_random : Math.round(g.places_if_random))) }], { ...axis, x: 7.15, y: 2.1, w: 5.6, h: 2.6, barDir: 'col', barGapWidthPct: 60, chartColors: [C.accent1, C.accent2], showLegend: true, legendPos: 'b', legendFontSize: 13, legendFontFace: '+mn-lt', legendColor: C.text1, altText: 'Bar chart of places marked on the real road against random scattering' });
    text(s, `In Britain: ${n(sum((r) => r.crashes))} crashes, ${n(sum((r) => r.earlier.amber_first))} of ${n(sum((r) => r.earlier.black_spots))} black spots had amber first. We have not run the luck test there.`, { x: M, y: 4.72, w: 12.0, h: 0.35, fontSize: 15 });
    text(s, 'Where it fails', { x: M, y: 5.22, w: 6, h: 0.42, fontSize: 21, fontFace: '+mj-lt' });
    ['On Pune to Solapur, crashes hardly come back to the same place, so the lights mean less there', `Amber came first at ${nh2.earlier.amber_first} of ${nh2.earlier.black_spots} black spots on NH-2, but luck gives about ${luck.amber_first.black_spots_if_random}, so that head start proves nothing`, 'A plain count of walker and rider crashes finds next year\'s places about as well. Counting them at all is what helps', 'British rural A roads fell short of the half we had asked for. Rain is too rare in the records to judge'].forEach((t, i) => text(s, t, { x: M + i * 2.8, y: 5.72, w: 2.55, h: 1.35, fontSize: 14, color: C.text2 })); }

  p.addSection({ title: 'Feasibility' });
  { const s = add('Feasibility', 'WALL', 'The permission and the money already exist', 'The missing piece is a list saying which places. Sources: MoRTH circular RW/NH-29011/01/2021-S&R of 9 September 2021; NHAI guidelines 2023 as reported by The Statesman and PSU Connect.');
    const cards = [['2021', 'The ministry told officers to act on accident spots "without waiting for converting them into black spots"'], ['₹10 lakh', 'A Project Director can approve this much at a spot the police chief or the District Road Safety Committee recommends'], ['₹25 lakh', 'The Regional Officer can approve short-term work up to this much']];
    cards.forEach(([a, b], i) => { const x = M + i * 4.1; text(s, a, { x, y: 1.85, w: 3.7, h: 0.85, fontSize: 46, fontFace: '+mj-lt' }); text(s, b, { x, y: 2.75, w: 3.6, h: 1.2, fontSize: 16, color: C.text2 }); });
    const steps = [['Police or highway office', 'exports the crash register once a month'], ['Project Director\'s engineer', 'opens the page, visits each flashing stretch'], ['District Road Safety Committee', 'signs the sheet for each steady stretch'], ['Contractor', 'does the work named on the sheet'], ['Same engineer', 'asks "did it help?" and closes the light']];
    steps.forEach(([a, b], i) => { const x = M + i * 2.45; for (const { shape } of stone(x, 4.4, 0.5, 0.62)) s.addShape(shape.type, { ...shape.options, objectName: `step ${i + 1} stone` }); text(s, `${i + 1}`, { x, y: 4.66, w: 0.5, h: 0.32, fontSize: 14, bold: true, align: 'center', valign: 'middle', fontFace: '+mj-lt' }); text(s, a, { x, y: 5.15, w: 2.2, h: 0.6, fontSize: 15, bold: true, valign: 'bottom' }); text(s, b, { x, y: 5.8, w: 2.15, h: 0.75, fontSize: 14, color: C.text2 }); });
    text(s, 'Sources: MoRTH circular of 9 September 2021; NHAI guidelines, 2023, as reported by The Statesman and PSU Connect', { x: M, y: 6.85, w: 10.5, h: 0.3, fontSize: 11, color: C.text2 }); }

  p.addSection({ title: 'Scalability' });
  { const s = add('Scalability', 'WALL', 'The next highway costs one more file', 'No hardware on the road and no server. The cost of the programme is engineers and repairs, which is where it should be.');
    big(s, '₹0', 'for software, servers, sensors and licences, on one highway or five hundred', M, 1.9, 3.6);
    big(s, n(sum((r) => r.crashes)), 'British crash records read by the same code with no change to the rule', 4.85, 1.9, 3.7);
    big(s, '1', 'file per road: a CSV with place, date, severity and who was involved', 9.0, 1.9, 3.5);
    s.addTable([[{ text: 'What changes as it grows', options: { bold: true } }, { text: 'One highway', options: { bold: true } }, { text: 'Every National Highway', options: { bold: true } }], ['Data', 'The office\'s own register', 'An export from the national iRAD / e-DAR system, once access is granted'], ['Software', 'One web page', 'The same web page'], ['People', 'One engineer, about a day a month', 'One per Project Director\'s office'], ['Repairs', 'Up to ₹10 lakh a place', 'Existing short-term budgets, spent on steady places first']], { x: M, y: 4.25, w: 12.03, colW: [2.9, 3.6, 5.53], fontSize: 15, color: C.text1, border: { type: 'solid', pt: 0.75, color: C.accent2 }, fill: { color: C.background1 }, margin: [0.06, 0.12, 0.06, 0.12], objectName: 'growth table' });
    text(s, 'Engineer time and iRAD access are our estimate and our ask, not agreements', { x: M, y: 6.85, w: 10.5, h: 0.3, fontSize: 11, color: C.text2 }); }

  p.addSection({ title: 'Team' });
  { const s = add('Team', 'WALL', 'The team', 'Fill in before submitting: names, roles and one line each.');
    for (let i = 0; i < 2; i++) { const x = M + i * 6.1; s.addShape(S.roundRect, { x, y: 1.95, w: 5.75, h: 2.4, rectRadius: 0.08, fill: { color: C.background1, transparency: 25 }, objectName: `member ${i + 1}` }); text(s, `[Name ${i + 1}]`, { x: x + 0.35, y: 2.2, w: 5, h: 0.45, fontSize: 24, bold: true }); text(s, '[Role, and what this person built]', { x: x + 0.35, y: 2.8, w: 5, h: 0.4, fontSize: 16, color: C.text2 }); }
    text(s, 'Before this we built Telltale, which watches car complaints for the first signs of a recall. The habit came with us: warn early, show the evidence, replay history without peeking, and publish the misses. The code and the data here are new.', { x: M, y: 4.85, w: 9.5, h: 1.3, fontSize: 18 }); }

  p.addSection({ title: 'Roadmap' });
  { const s = add('Roadmap', 'DUSK', 'Give us one district and a hundred and eighty days', 'The ask: one highway or district register with place and date, one engineer to visit, and a road-safety mentor to challenge the method.');
    const steps = [['Days 1 to 30', 'Load one live register, agree the format, visit every flashing place'], ['Days 31 to 90', 'Repair the first steady places within the ₹10 lakh limit'], ['Days 91 to 180', 'Compare treated places with what their own history predicts, and publish it either way'], ['After that', 'Link to iRAD / e-DAR, add traffic counts, cover every highway in one state']];
    steps.forEach(([a, b], i) => { text(s, a, { x: M, y: 1.85 + i * 0.88, w: 1.95, h: 0.4, fontSize: 18, fontFace: '+mj-lt', color: C.accent1 }); text(s, b, { x: M + 2.0, y: 1.87 + i * 0.88, w: 3.3, h: 0.8, fontSize: 15, color: C.background1 }); });
    text(s, 'What we need from CoERS', { x: M, y: 5.5, w: 5.3, h: 0.4, fontSize: 21, fontFace: '+mj-lt', color: C.accent1 });
    text(s, 'One recent crash register with chainage, an introduction to a District Road Safety Committee, and a researcher who will try to break the method.', { x: M, y: 5.98, w: 5.2, h: 1.0, fontSize: 16, color: C.background1 }); }

  const out = path.join(__dirname, 'amber-spot-deck.pptx');
  await p.writeFile({ fileName: out }); await applyTheme(out, THEME); console.log('written', out);
})();
