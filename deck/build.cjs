// Builds deck/amber-spot-deck.pptx. Results are read from bench/*.json, never typed twice.
// Usage: npm install --no-save pptxgenjs jszip && python3 deck/backdrops.py && node deck/build.cjs
// Titles are set in Yatra One (OFL, fonts.google.com/specimen/Yatra+One). Install it, or read the PDF, where it is embedded.
const fs = require('fs'), path = require('path');
const Pptx = require('pptxgenjs');
const JSZip = require('jszip');
const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'bench', f)));
const { nh2: ck, nh9: c9 } = read('results-clocks.json'), luck = read('results-shuffle.json')['NH-2 Barwa-Adda–Panagarh'];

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
const axis = { catAxisLabelColor: C.text1, catAxisLabelFontSize: 14, catAxisLabelFontFace: '+mn-lt', valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, dataLabelColor: C.text1, dataLabelFontSize: 14, dataLabelFontBold: true, dataLabelFontFace: '+mn-lt', showValue: true, dataLabelPosition: 'outEnd' };

(async () => {
  p.addSection({ title: 'Novelty' });
  { const s = add('Novelty', 'DAWN', '“Fixed” needs proof', 'Novelty first, as the brief asks. The crash is real: record 291, NH-2, 19 July 2015. The contractor and the photo are made up for the demo. Among the public entries we could read, we found none that refuses a claim of repair because it does not match how people were hurt.');
    text(s, 'Amber Spot', { x: M, y: 0.6, w: 7.2, h: 1.25, fontSize: 72, fontFace: '+mj-lt', color: C.accent1, objectName: 'name' });
    text(s, 'A rider was killed here at about 9 pm. The contractor sends a repair photo taken at 2:10 pm. Amber Spot does not accept it: nobody can see in daylight what a rider could not see in the dark.', { x: M, y: 2.85, w: 5.9, h: 1.3, fontSize: 18, color: C.background1 });
    const rows = [['A crash starts a clock', 'When someone on foot or on two wheels is badly hurt, one year starts to run at that place. Only a crash record can start it.'], ['The proof must match', 'The photo\'s own time, the place and the work are checked against how people were hurt there.'], ['Luck is tested', `The order of the list is set against chance. Luck lights about one steady place. The real road has ${luck.steady.places}.`]];
    rows.forEach(([a, b], i) => { const x = M + i * 4.1; text(s, a, { x, y: 4.95, w: 3.8, h: 0.5, fontSize: 22, fontFace: '+mj-lt', color: C.accent1 }); text(s, b, { x, y: 5.5, w: 3.65, h: 1.1, fontSize: 15, color: C.background1 }); });
    text(s, 'Road Safety Hackathon 2027, Theme 02: riders and pedestrians. The crash is real, the contractor and photo are a demo.', { x: M, y: 6.88, w: 11, h: 0.3, fontSize: 12, color: C.background1 }); }

  p.addSection({ title: 'Problem' });
  { const s = add('Problem', 'WALL', 'The same place, again and again', 'Records 151, 291, 636, 639 and 735. Records 636 and 639 have the same hour a day apart and may be one crash typed twice, so the slide says a person on foot, once. We have no repair records for this road and do not say that nobody acted.');
    const y = 3.35, x0 = M + 0.1, x1 = W - M - 0.3, t = (d) => Date.parse(d), a = t('2015-02-15'), b = t('2016-06-20'), X = (d) => x0 + ((t(d) - a) / (b - a)) * (x1 - x0);
    s.addShape(S.rect, { x: x0, y: y - 0.21, w: x1 - x0, h: 0.42, fill: { color: C.text1 }, objectName: 'road' });
    for (let i = 0; i < 24; i++) s.addShape(S.rect, { x: x0 + 0.2 + i * ((x1 - x0) / 24), y: y - 0.02, w: 0.24, h: 0.04, fill: { color: C.background1 }, objectName: 'lane mark' });
    for (const d of ['2015-04-19', '2015-07-19', '2016-03-13', '2016-05-25']) s.addShape(S.ellipse, { x: X(d) - 0.25, y: y - 0.25, w: 0.5, h: 0.5, fill: { color: C.accent1 }, line: { color: C.background1, width: 3 }, objectName: `serious crash ${d}` });
    const when = (d, what, x, y, w) => text(s, [{ text: d, options: { bold: true, breakLine: true } }, { text: what }], { x, y, w, h: 0.95 });
    when('19 April 2015, about noon', 'A rider is badly hurt near km 497.75. The clock would start here.', M, 2.0, 3.6);
    when('19 July 2015, about 9 pm', 'A rider is killed, 91 days later.', X('2015-07-19') - 0.9, 3.85, 3.2);
    when('March 2016, 2 am', 'A person on foot is killed.', X('2016-03-13') - 1.5, 3.85, 2.9);
    when('25 May 2016', 'Another serious crash. Now it is an official black spot.', 9.9, 2.0, 2.9);
    text(s, `On this highway, ${ck.again} of ${ck.serious} crashes that killed or badly hurt a walker, cyclist or rider came within a year of an earlier one at the same place. India has identified 16,542 black spots on National Highways and permanently repaired 6,649. Parliament\'s transport committee is reported to have asked for safety audits 3 and 12 months after each repair.`, { x: M, y: 5.2, w: 9.6, h: 1.35, fontSize: 17 });
    text(s, 'Sources: NHAI crash records (Zenodo 7773156, CC BY 4.0); Business Standard, citing a March 2026 reply in Parliament; Vajiram & Ravi on the March 2025 committee report', { x: M, y: 6.85, w: 10.5, h: 0.3, fontSize: 11, color: C.text2 }); }

  p.addSection({ title: 'Solution' });
  { const s = add('Solution', 'WALL', 'Six steps from a crash to a proven repair', 'The tool can say no. It never says yes by itself: an engineer does.');
    const steps = [['A crash starts the clock', 'It comes from the police list. The contractor cannot open, edit or delete a clock.'], ['The worst come first', 'Places whose crashes are hardest to blame on luck go to the top.'], ['The contractor explains', '“Rider\'s fault” is allowed, but it stays on file.'], ['“Fixed” is checked', 'Photo after the last crash, at the place, after dark if people were hurt after dark, showing work that fits.'], ['An engineer decides', 'The tool can refuse a claim. Only the authority\'s engineer can accept one.'], ['A year has to pass', 'If somebody is badly hurt again, the clock restarts and both sides see the history.']];
    steps.forEach(([a, b], i) => { const x = M + (i % 3) * 4.1, y = 1.9 + Math.floor(i / 3) * 2.4; s.addShape(S.roundRect, { x, y, w: 3.83, h: 2.15, rectRadius: 0.08, fill: { color: C.background1, transparency: 25 }, objectName: `step ${i + 1}` }); for (const { shape } of stone(x + 0.25, y + 0.25, 0.45, 0.58)) s.addShape(shape.type, { ...shape.options, objectName: `step ${i + 1} stone` }); text(s, `${i + 1}`, { x: x + 0.25, y: y + 0.49, w: 0.45, h: 0.32, fontSize: 14, bold: true, align: 'center', valign: 'middle' }); text(s, a, { x: x + 0.88, y: y + 0.27, w: 2.85, h: 0.55, fontSize: 18, fontFace: '+mj-lt', valign: 'middle' }); text(s, b, { x: x + 0.25, y: y + 0.98, w: 3.35, h: 1.1, fontSize: 15, color: C.text2 }); }); }

  p.addSection({ title: 'Current stage' });
  { const s = add('Current stage', 'WALL', 'It runs today, and it says no', 'Open clock.html after npm start. The crash records are real. The contractor, the engineer and the photos are made up.');
    const shot = path.join(__dirname, '..', 'site', 'clock', 'shot.png'), img = fs.existsSync(shot) ? shot : path.join(__dirname, 'app.png');
    s.addImage({ path: img, x: M, y: 1.85, w: 7.7, h: 4.81, altText: img === shot ? 'The clock refusing a daylight repair photo at kilometre 497.75' : 'The map of NH-2 in Amber Spot', objectName: 'app screenshot' });
    const items = [['Working proof of concept', '1,846 crashes on 123 km of NH-2, replayed by date'], ['Old photos are caught', 'It must show a random code from the site visit. Its time and position are read'], ['A file nobody can quietly change', 'Each side holds a copy, so a change shows. No logins yet'], ['Your records stay yours', 'No server. Only the case file you send leaves the computer'], ['Not done yet', 'No road has used it. The contractor and photos here are made up']];
    items.forEach(([a, b], i) => { text(s, a, { x: 8.75, y: 1.8 + i * 0.89, w: 3.93, h: 0.33, fontSize: 17, bold: true }); text(s, b, { x: 8.75, y: 2.12 + i * 0.89, w: 3.93, h: 0.55, fontSize: 14, color: C.text2 }); }); }

  p.addSection({ title: 'Road safety impact' });
  { const s = add('Road safety impact', 'NIGHT', 'Someone else will walk there tonight', 'Counts from the record, not lives saved. The rule of one year was counted on this road after the fact.');
    big(s, `${ck.again} of ${ck.serious}`, 'serious walker and rider crashes on NH-2 came within a year of an earlier one at the same place', M, 1.8, 3.8, true, 50);
    big(s, `${ck.deaths}`, 'people died in those repeat crashes', 4.95, 1.8, 3.2, true, 50);
    big(s, `${ck.clocks.repeat_places_needing_a_photo_after_dark} of ${ck.clocks.restarted_at_least_once}`, 'places where the clock restarted had somebody hurt after dark. Daylight cannot show those are fixed', 8.75, 1.8, 3.9, true, 50);
    text(s, 'What should change', { x: M, y: 4.45, w: 3.6, h: 0.4, fontSize: 21, fontFace: '+mj-lt', color: C.accent1 });
    text(s, 'Fewer people hurt at a place that was already called fixed.', { x: M, y: 4.95, w: 3.5, h: 1.3, fontSize: 17, color: C.background1 });
    text(s, 'How a pilot measures it', { x: 4.6, y: 4.45, w: 3.9, h: 0.4, fontSize: 21, fontFace: '+mj-lt', color: C.accent1 });
    text(s, [{ text: 'Claims refused, and why', options: { bullet: true, breakLine: true } }, { text: 'Days from a crash to accepted work', options: { bullet: true, breakLine: true } }, { text: 'Clocks that ran a full year, against what luck predicts', options: { bullet: true } }], { x: 4.6, y: 4.95, w: 3.9, h: 1.9, fontSize: 16, color: C.background1, paraSpaceAfter: 5 }); }

  p.addSection({ title: 'Evidence' });
  { const s = add('Evidence', 'WALL', `${ck.again} repeats on NH-2. Luck gives ${Math.round(ck.scattered.mean)} to ${Math.round(ck.scattered_where_other_crashes_happened.mean)}`, 'The same crashes were scattered at random 200 times for the repeats and 100 times for the lights. The highest scattered round on NH-2 was 309, on NH-9 it was 42. British results are in docs/protocol.md.');
    const chart = (title, L, real, rand, x, w, alt) => { text(s, title, { x, y: 1.8, w, h: 0.35, fontSize: 16, bold: true }); s.addChart(p.charts.BAR, [{ name: 'Real road', labels: L, values: real }, { name: 'Same crashes, scattered at random', labels: L, values: rand }], { ...axis, x: x - 0.1, y: 2.1, w: w + 0.2, h: 2.75, barDir: 'col', barGapWidthPct: 60, chartColors: [C.accent1, C.accent2], showLegend: true, legendPos: 'b', legendFontSize: 13, legendFontFace: '+mn-lt', legendColor: C.text1, altText: alt }); };
    chart('Hurt again at the same place within a year', ['NH-2', 'NH-9'], [ck.again, c9.again], [ck, c9].map((r) => Math.round(r.scattered.mean)), M, 5.6, 'Repeat crashes on two highways against random scattering');
    const G = [luck.official, luck.flashing, luck.steady];
    chart('Places marked on NH-2', ['Official rule', 'Flashing amber', 'Steady amber'], G.map((g) => g.places), G.map((g) => (g.places_if_random < 5 ? g.places_if_random : Math.round(g.places_if_random))), 7.15, 5.4, 'Places marked on the real road against random scattering');
    text(s, 'Where it fails', { x: M, y: 5.12, w: 6, h: 0.42, fontSize: 21, fontFace: '+mj-lt' });
    [`NH-9 is not proven. ${c9.again} repeats, and luck alone reached ${c9.scattered.highest}`, `Scatter crashes only where others happened and luck gives ${Math.round(ck.scattered_where_other_crashes_happened.mean)}, never above ${ck.scattered_where_other_crashes_happened.highest}`, 'On British roads, town roads passed our test of the clock. Rural A and B roads failed it', 'A plain count finds next year\'s places about as well. The luck test says which to trust'].forEach((t, i) => text(s, t, { x: M + i * 2.8, y: 5.62, w: 2.55, h: 1.35, fontSize: 14, color: C.text2 })); }

  p.addSection({ title: 'Feasibility' });
  { const s = add('Feasibility', 'WALL', 'A second crash now has a price', 'Clause 14.4 of the model EPC agreement, October 2026, pages 73 and 74, quoted in docs/contract-clause.md. It binds only once written into a project contract, the amounts are bracketed, and it was not in force on NH-2 in 2015.');
    const cards = [['₹25 lakh', 'per death for a second accident within a year and 500 m, if traced to a fault in the project. ₹10 lakh per grievous injury'], ['₹50 lakh', 'per death for a third accident or more. ₹25 lakh per grievous injury'], ['One year', 'counted again from the day the remedy is finished, which is how our clock works']];
    cards.forEach(([a, b], i) => { const x = M + i * 4.1; text(s, a, { x, y: 1.85, w: 3.7, h: 0.85, fontSize: 46, fontFace: '+mj-lt' }); text(s, b, { x, y: 2.75, w: 3.6, h: 1.2, fontSize: 16, color: C.text2 }); });
    const who = [['The contractor\'s safety manager', 'uses it to know which place needs work now, and to have proof on file that will stand up later.'], ['The authority\'s engineer', 'uses it to turn down weak claims with a reason, and to sign only what can be checked.'], ['The gap we fill', 'The contractor hires the auditor whose finding the payment rests on. We start from the police list instead.']];
    who.forEach(([a, b], i) => { const x = M + i * 4.1; s.addShape(S.roundRect, { x, y: 4.3, w: 3.83, h: 2.1, rectRadius: 0.08, fill: { color: C.background1, transparency: 25 }, objectName: `user ${i + 1}` }); text(s, a, { x: x + 0.25, y: 4.5, w: 3.4, h: 0.4, fontSize: 18, bold: true }); text(s, b, { x: x + 0.25, y: 4.98, w: 3.35, h: 1.3, fontSize: 16, color: C.text2 }); });
    text(s, 'Clause 14.4, ministry\'s model EPC agreement, October 2026, pages 73 and 74. Binding once a project signs it, amounts set there', { x: M, y: 6.85, w: 10.5, h: 0.3, fontSize: 11, color: C.text2 }); }

  p.addSection({ title: 'Scalability' });
  { const s = add('Scalability', 'WALL', 'The next highway costs one more file', 'No hardware on the road and no server. Our estimate for NH-2: about 70 new clocks a year, 4 visits at an assumed 3,000 rupees and one engineer hour at 1,500 each, about 9.5 lakh a year, or 26 lakh if each of the 195 serious crashes a year needs its own round. The rates are assumptions, not quotes. Repairs are extra.');
    big(s, 'No server', 'and no sensors or licences. It runs in a browser', M, 1.9, 3.7, false, 44);
    big(s, 'One file', 'per road: a CSV with place, date, severity and who was involved', 4.85, 1.9, 3.7, false, 44);
    big(s, 'One photo', 'per repair, from any phone that keeps the time in the picture', 9.0, 1.9, 3.6, false, 44);
    s.addTable([[{ text: 'What changes as it grows', options: { bold: true } }, { text: 'One contract', options: { bold: true } }, { text: 'Every National Highway', options: { bold: true } }], ['Data', 'The police list for that road, once a month', 'An export from the national iRAD / e-DAR system, once access is granted'], ['Software', 'One web page', 'The same page, with logins and a shared server on the authority\'s own system'], ['Cost, our estimate', '₹9.5 to 26 lakh a year of visits and engineer time on 123 km', 'The same per road, plus hosting'], ['Rule', 'One year, 250 m', 'The distance and time each contract names']], { x: M, y: 3.95, w: 12.03, colW: [2.9, 4.0, 5.13], fontSize: 15, color: C.text1, border: { type: 'solid', pt: 0.75, color: C.accent2 }, fill: { color: C.background1 }, margin: [0.06, 0.12, 0.06, 0.12], objectName: 'growth table' });
    text(s, 'The right-hand column is our plan. iRAD access is our ask, not an agreement', { x: M, y: 6.85, w: 10.5, h: 0.3, fontSize: 11, color: C.text2 }); }

  p.addSection({ title: 'Team' });
  { const s = add('Team', 'WALL', 'The team', 'Fill in before submitting: names, roles and one line each.');
    for (let i = 0; i < 2; i++) { const x = M + i * 6.1; s.addShape(S.roundRect, { x, y: 1.95, w: 5.75, h: 2.4, rectRadius: 0.08, fill: { color: C.background1, transparency: 25 }, objectName: `member ${i + 1}` }); text(s, `[Name ${i + 1}]`, { x: x + 0.35, y: 2.2, w: 5, h: 0.45, fontSize: 24, bold: true }); text(s, '[Role, and what this person built]', { x: x + 0.35, y: 2.8, w: 5, h: 0.4, fontSize: 16, color: C.text2 }); }
    text(s, 'Before this we built Telltale, which watches car complaints for the first signs of a recall. The habit came with us: check every alarm against its evidence, and publish the misses. The code and the data here are new.', { x: M, y: 4.85, w: 9.5, h: 1.3, fontSize: 18 }); }

  p.addSection({ title: 'Roadmap' });
  { const s = add('Roadmap', 'DUSK', 'One contract, one year', 'The ask: one highway contract with its police crash list, one engineer who signs, and a researcher to challenge the method.');
    const steps = [['Month 1', 'Load one live police list, agree the format, check which contracts carry clause 14.4'], ['Months 2, 3', 'Every claim of “fixed” on that road goes through the clock'], ['Months 4 to 12', 'Count claims refused, work accepted and clocks that ran out, and publish it either way'], ['After that', 'Logins, phone passes that feel the repair, a link to iRAD / e-DAR']];
    steps.forEach(([a, b], i) => { text(s, a, { x: M, y: 1.85 + i * 0.88, w: 1.95, h: 0.4, fontSize: 18, fontFace: '+mj-lt', color: C.accent1 }); text(s, b, { x: M + 2.0, y: 1.87 + i * 0.88, w: 3.3, h: 0.8, fontSize: 15, color: C.background1 }); });
    text(s, 'What we need from CoERS', { x: M, y: 5.5, w: 5.3, h: 0.4, fontSize: 21, fontFace: '+mj-lt', color: C.accent1 });
    text(s, 'An introduction to one contractor and the engineer across the table, and a researcher who will try to fool the tool.', { x: M, y: 5.98, w: 5.2, h: 1.0, fontSize: 16, color: C.background1 }); }

  const out = path.join(__dirname, 'amber-spot-deck.pptx');
  await p.writeFile({ fileName: out }); await applyTheme(out, THEME); console.log('written', out);
})();
