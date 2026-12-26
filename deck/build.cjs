// Builds deck/amber-spot-deck.pptx. Results are read from bench/*.json, never typed twice.
// Usage: npm install --no-save pptxgenjs jszip && python3 deck/backdrops.py && node deck/build.cjs
// The screens in deck/shots are real pictures of the running site (npm run site), taken at twice the normal size.
// Then make the PDF: soffice --headless --convert-to pdf --outdir deck deck/amber-spot-deck.pptx
// Titles are set in Yatra One (OFL, fonts.google.com/specimen/Yatra+One). Install it, or read the PDF, where it is embedded.
const fs = require('fs'), path = require('path');
const Pptx = require('pptxgenjs');
const JSZip = require('jszip');
const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'bench', f)));
const { nh2: ck, nh9: c9 } = read('results-clocks.json'), luck = read('results-shuffle.json')['NH-2 Barwa-Adda–Panagarh'];

// ---- FILL THIS IN BEFORE SUBMITTING. One entry for each person (2 to 4 fit), then run the build again.
const TEAM = []; // one line per person: { name: 'Name', role: 'Role', line: 'What this person built' }. While it is empty the slide shows where to try the tool.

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
/** Plain white slides for reading, the homepage's own pictures for the opening and the ask. */
function layout(title, o) {
  const objects = [];
  if (!o.dark) for (const { shape } of stone(W - 1.17, H - 0.86, 0.52, 0.6)) objects.push({ rect: shape.options });
  objects.push({ placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.4, w: W - 2 * M, h: 0.75, fontSize: 32, bold: false, color: o.dark ? C.background1 : C.text1, align: 'left', valign: 'middle', margin: 0, ...o.title }, text: '' } });
  p.defineSlideMaster({ title, background: o.picture ? bg(o.picture) : { color: C.background1 }, objects, ...(o.dark ? {} : { slideNumber: { x: W - 1.17, y: H - 0.61, w: 0.52, h: 0.33, fontSize: 12, bold: true, color: C.text1, align: 'center', valign: 'middle', fontFace: '+mn-lt' } }) });
}
layout('PLAIN', {});
layout('COVER', { dark: true, picture: 'cover.jpg', title: { y: 1.5, w: 6.0, h: 1.3, fontSize: 33, valign: 'top' } });
layout('DUSK', { dark: true, picture: 'close.jpg', title: { w: 7.2, fontSize: 40 } });
// The parts the submission form asks for, in its own words, above each title.
const LABEL = {
  'Three jobs. We do the third': 'Novelty',
  'The same place, again and again': 'Problem',
  'From a crash to a proven repair': 'Proposed solution',
  'It works today, on real crash records': 'Proposed solution: the working product',
  'Eight agents do the checks. A person decides': 'Proposed solution: the agents',
  'The proof camera takes the photo and seals it': 'Proposed solution: the proof camera',
  'Repeats beat luck on NH-2, but not on NH-9': 'Evidence',
  'Fewer people hurt again at a “fixed” place': 'Road safety impact, feasibility and scalability',
  'One road, one year': 'Future roadmap',
};
const add = (section, master, title, notes) => { const s = p.addSlide({ masterName: master, sectionTitle: section }); s.addText(title, { placeholder: 'title' }); if (LABEL[title]) s.addText(LABEL[title], { isTextBox: true, margin: 0, x: M, y: 0.24, w: 11, h: 0.28, fontSize: 14, bold: true, color: master === 'PLAIN' ? C.text2 : C.background1, valign: 'top', objectName: 'part of the entry' }); s.addNotes(notes); return s; };
const text = (s, t, o) => s.addText(t, { isTextBox: true, margin: 0, fontSize: 16, color: C.text1, valign: 'top', align: 'left', ...o });
const head = (s, t, o) => text(s, t, { fontSize: 20, fontFace: '+mj-lt', h: 0.4, ...o });
const source = (s, t, dark) => text(s, t, { x: M, y: 6.98, w: 11.2, h: 0.28, fontSize: 11, color: dark ? C.background1 : C.text2, objectName: 'source' });
const card = (s, x, y, w, h, name, fill = C.background2) => s.addShape(S.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, objectName: name });
const tag = (s, t, o) => s.addText(t, { shape: S.roundRect, rectRadius: 0.06, margin: 0, h: 0.42, fontSize: 16, bold: true, align: 'center', valign: 'middle', color: C.background1, fill: { color: C.accent3 }, ...o });
const shot = (f) => path.join(__dirname, 'shots', f);
const r = Math.round;
const axis = { catAxisLabelColor: C.text1, catAxisLabelFontSize: 14, catAxisLabelFontFace: '+mn-lt', valAxisHidden: true, valAxisMinVal: 0, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, dataLabelColor: C.text1, dataLabelFontSize: 14, dataLabelFontBold: true, dataLabelFontFace: '+mn-lt', showValue: true, dataLabelPosition: 'outEnd', legendFontSize: 13, legendFontFace: '+mn-lt', legendColor: C.text1, legendPos: 'b' };

(async () => {
  p.addSection({ title: 'The new idea' });
  { const s = add('The new idea', 'COVER', 'A 2:10 pm photo cannot show a 9 pm danger', 'Here is our idea. Many teams find dangerous places. We ask what happens after that, when somebody says the place is fixed. This is km 497.75 on NH-2. On 19 July 2015 a rider was killed here at about 9 pm. In our demo, the company that repaired the road sends a photo taken at 2:10 pm. Amber Spot does not accept it, because a photo in daylight cannot show what the rider could not see in the dark. The crash is real, record 291. The company and the photo are made up for the demo.');
    text(s, 'Amber Spot', { x: M, y: 0.6, w: 5.5, h: 0.65, fontSize: 32, fontFace: '+mj-lt', color: C.accent1, objectName: 'name' });
    text(s, [{ text: '“Fixed” needs proof.', options: { bold: true, breakLine: true } }, { text: 'Others find dangerous places. Amber Spot does not believe “fixed” until the proof fits how people were hurt.' }], { x: M, y: 3.0, w: 5.6, h: 1.45, fontSize: 20, color: C.background1 });
    s.addImage({ path: shot('photo-day.jpg'), x: 6.95, y: 0.6, w: 5.73, h: 3.82, altText: 'Demo repair photo in bright daylight: the km 497.75 stone, new street lights and a board with the code VEC4', objectName: 'repair photo' });
    [['About 9 pm', 'A rider was killed here'], ['2:10 pm', 'The repair photo was taken']].forEach(([a, b], i) => { const x = M + i * 3.85; text(s, a, { x, y: 5.15, w: 3.5, h: 0.7, fontSize: 36, fontFace: '+mj-lt', color: C.accent1 }); text(s, b, { x, y: 5.9, w: 3.4, h: 0.4, fontSize: 18, color: C.background1 }); });
    tag(s, 'Not accepted', { x: 8.75, y: 5.13, w: 3.93, h: 0.74, fontSize: 30, bold: false, fontFace: '+mj-lt', objectName: 'verdict' });
    text(s, 'Daylight cannot show the dark', { x: 8.75, y: 5.95, w: 3.93, h: 0.4, fontSize: 18, color: C.background1, align: 'center' });
    source(s, 'Road Safety Hackathon 2027, Theme 02: riders and pedestrians. The crash is real (NH-2, 19 July 2015, record 291). The company and its photo are made up for the demo.', true); }

  { const s = add('The new idea', 'PLAIN', 'Three jobs. We do the third', 'There are three different jobs here. The first is to find danger, and many tools do that well. The second is to take complaints. One entry this year asks for a photo before it closes a complaint, and that is good work. The third job is ours. We take a claim that says fixed, and we check it against how people were hurt at that place. Among the entries we could read, we found none that does this. We also test ourselves. If you move the same crashes to random places, about one place is marked as hardly luck. On the real road, 17 are.');
    const jobs = [['1', 'Find danger', 'Where is the road dangerous?', 'Many tools do this well.'], ['2', 'Take complaints', 'What did people report?', 'One entry this year asks for a photo before it closes a complaint.'], ['3', 'Check the repair', 'Does the repair fit how people were hurt?', 'Amber Spot can refuse the claim, and it says why.']];
    jobs.forEach(([n, a, q, b], i) => { const x = M + i * 4.1, us = i === 2; card(s, x, 1.5, 3.83, 2.75, `job ${n}`, us ? C.text1 : C.background2);
      s.addText(n, { shape: S.ellipse, x: x + 0.28, y: 1.78, w: 0.5, h: 0.5, margin: 0, fontSize: 18, bold: true, align: 'center', valign: 'middle', color: us ? C.text1 : C.background1, fill: { color: us ? C.accent1 : C.text2 }, objectName: `job ${n} number` });
      head(s, a, { x: x + 0.95, y: 1.78, w: 2.75, h: 0.5, fontSize: 22, valign: 'middle', color: us ? C.accent1 : C.text1 });
      text(s, q, { x: x + 0.28, y: 2.5, w: 3.3, h: 0.7, fontSize: 18, bold: true, color: us ? C.background1 : C.text1 });
      text(s, b, { x: x + 0.28, y: 3.3, w: 3.3, h: 0.8, fontSize: 16, color: us ? C.background1 : C.text2 }); });
    head(s, 'What it says no to', { x: M, y: 4.65, w: 6 });
    ['A daylight photo, when people were hurt after dark', 'Work that does not answer how they were hurt', 'A photo from the wrong place, or from before the last crash', 'A photo that was already used'].forEach((t, i) => { const x = M + i * 3.06; s.addShape(S.mathMultiply, { x: x - 0.06, y: 5.2, w: 0.45, h: 0.45, fill: { color: C.accent3 }, objectName: `no ${i + 1}` }); text(s, t, { x: x + 0.45, y: 5.24, w: 2.3, h: 1.1, fontSize: 16 }); });
    text(s, 'Among the entries we could read, we found none that does the third job.', { x: M, y: 6.6, w: 10.5, h: 0.4, fontSize: 18, bold: true, objectName: 'comparison' }); }

  p.addSection({ title: 'The problem' });
  { const s = add('The problem', 'PLAIN', 'The same place, again and again', 'This is one place on NH-2. In April 2015 a rider was badly hurt. In July a rider was killed. In March 2016 a person on foot was killed. Only in May 2016 did it meet the official rule for a black spot, which is 5 serious crashes or 10 deaths in 3 years. It is not only one place. On this road, 394 of the 584 crashes that killed or badly hurt a walker, cyclist or rider came within a year of an earlier one at the same place. Plain luck would give 283, or 347 on a harder test. We have no repair records for this road, so we do not say that nobody acted. The records are 151, 291, 636, 639 and 735. Records 636 and 639 may be one crash typed twice, so we count that death once.');
    const y = 2.98, x0 = M, x1 = W - M, t = (d) => Date.parse(d), a = t('2015-02-15'), b = t('2016-06-20'), X = (d) => x0 + ((t(d) - a) / (b - a)) * (x1 - x0);
    s.addShape(S.rect, { x: x0, y: y - 0.21, w: x1 - x0, h: 0.42, fill: { color: C.text1 }, objectName: 'road' });
    for (let i = 0; i < 24; i++) s.addShape(S.rect, { x: x0 + 0.13 + i * ((x1 - x0) / 24), y: y - 0.02, w: 0.24, h: 0.04, fill: { color: C.background1 }, objectName: 'lane mark' });
    for (const d of ['2015-04-19', '2015-07-19', '2016-03-13', '2016-05-25']) s.addShape(S.ellipse, { x: X(d) - 0.25, y: y - 0.25, w: 0.5, h: 0.5, fill: { color: C.accent1 }, line: { color: C.background1, width: 3 }, objectName: `serious crash ${d}` });
    const when = (d, what, x, y, w) => text(s, [{ text: d, options: { bold: true, breakLine: true } }, { text: what }], { x, y, w, h: 0.95, fontSize: 17 });
    when('19 April 2015', 'A rider is badly hurt near km 497.75', M, 1.65, 4.5);
    when('19 July 2015, about 9 pm', 'A rider is killed, 91 days later', X('2015-07-19') - 0.25, 3.45, 3.6);
    when('March 2016, 2 am', 'A person on foot is killed', X('2016-03-13') - 1.2, 3.45, 2.9);
    when('25 May 2016', 'Only now is it an official black spot', W - M - 3.45, 1.65, 3.45);
    [[`${ck.again} of ${ck.serious}`, 'crashes that killed or badly hurt a walker, cyclist or rider on NH-2 came within a year of an earlier one at the same place. Luck gives 283 to 347'], ['2 of 3', 'people killed on Indian roads in 2024 were on a two-wheeler or on foot'], ['6,649', 'of 16,542 black spots on National Highways have had a permanent repair']].forEach(([n, l], i) => { const x = [M, 5.65, 9.2][i], w = [4.5, 3.05, 3.4][i]; text(s, n, { x, y: 4.7, w, h: 0.85, fontSize: 48, fontFace: '+mj-lt', objectName: `figure ${n}` }); text(s, l, { x, y: 5.55, w: w - 0.1, h: 1.15, fontSize: 16, color: C.text2 }); });
    source(s, 'NHAI crash records, 2015 to 2017 (Zenodo 7773156, CC BY 4.0). MoRTH, Road Accidents in India 2024. Business Standard, citing Parliament, March 2026.'); }

  p.addSection({ title: 'The solution' });
  { const s = add('The solution', 'PLAIN', 'From a crash to a proven repair', 'It works in six steps. A crash in the police list starts a one-year clock, and nobody else can start or stop it. Places that are hardly luck go to the top. The contractor, which is the company that builds or runs the road, visits the place, repairs it and sends a photo. The photo must show a code given at the visit. Amber Spot checks the time, the place and the work. If the photo does not fit, it says no and tells them why. If it finds nothing wrong, a government engineer looks and decides. Then the place must stay quiet for a year. If someone is badly hurt again, the case opens again with its whole history. The two photos are drawings made for the demo.');
    const steps = [['Police list', 'A crash starts a clock for one year'], ['Amber Spot', 'The worst places go to the top'], ['Contractor', 'Repairs the road and sends a photo'], ['Amber Spot', 'Checks time, place and work'], ['Engineer', 'Looks at the work and decides'], ['One quiet year', 'A new crash opens the case again']], cw = 2.04;
    s.addShape(S.rect, { x: M, y: 1.83, w: W - 2 * M, h: 0.1, fill: { color: C.text1 }, objectName: 'road' });
    steps.forEach(([a, b], i) => { const x = M + i * cw; for (const { shape } of stone(x, 1.5, 0.52, 0.72)) s.addShape(shape.type, { ...shape.options, objectName: `step ${i + 1} stone` }); text(s, `${i + 1}`, { x, y: 1.79, w: 0.52, h: 0.43, fontSize: 18, bold: true, align: 'center', valign: 'middle' }); text(s, a, { x, y: 2.4, w: cw - 0.15, h: 0.32, fontSize: 17, bold: true }); text(s, b, { x, y: 2.74, w: cw - 0.2, h: 0.85, fontSize: 16, color: C.text2 }); });
    const ph = 2.98, pw = ph * 1.5;
    [['photo-day.jpg', 'Photo at 2:10 pm', 'Not accepted', C.accent3, 'The rider was killed at about 9 pm. Daylight proves nothing about the dark.', 'daylight'], ['photo-night.jpg', 'Photo at 7:45 pm', 'Sent to the engineer', C.accent4, 'After dark, at the right place, with the right code.', 'night']].forEach(([f, a, v, c, why, alt], i) => { const x = M + i * 6.17;
      s.addImage({ path: shot(f), x, y: 3.85, w: 3.7, h: 3.7 / 1.5, altText: `Demo repair photo, ${alt}`, objectName: `${alt} photo` });
      text(s, a, { x: x + 3.95, y: 3.85, w: 1.95, h: 0.35, fontSize: 17, bold: true }); tag(s, v, { x: x + 3.95, y: 4.25, w: 1.9, fontSize: 14, fill: { color: c }, objectName: `${alt} verdict` });
      text(s, why, { x: x + 3.95, y: 4.82, w: 1.9, h: 1.5, fontSize: 15, color: C.text2 }); });
    source(s, 'The crash is real. The company, the engineer, the repair and both photos are made up for the demo.'); }

  p.addSection({ title: 'Proof of concept' });
  { const s = add('Proof of concept', 'PLAIN', 'It works today, on real crash records', 'This is our working dashboard. It plays back 1,846 real crashes on 123 km of NH-2, day by day. Every dot on the road is a place where someone walking, cycling or riding was badly hurt or killed. Below it you see which places to act on first and what the agents just did. It runs in a web browser. The photo check also works on a phone with no signal, which we tested in a phone-size browser and not yet at a real roadside. On the right is how it is built: plain JavaScript, eight agents joined by an event queue, two small AI models that run on the device, and signed records. A small server lets two offices share one case file, and it runs on our own computer today. The crashes are real. The contractor, the engineer, the repairs and the photos are made up, and nobody has used it on a real road yet.');
    s.addImage({ path: shot('dashboard.png'), x: M, y: 1.4, w: 6.7, h: 4.1875, altText: 'The Amber Spot dashboard: clocks running along NH-2, the places to act on first, and what the agents just did', objectName: 'dashboard screenshot' });
    s.addShape(S.rect, { x: M, y: 1.4, w: 6.7, h: 4.1875, fill: { type: 'none' }, line: { color: C.accent2, width: 0.75 }, objectName: 'screenshot edge' });
    [['1,846', 'real crashes played back, on 123\u00a0km of NH-2'], ['68', 'automated tests, all passing'], ['No signal', 'needed (tested in a phone-size browser)']].forEach(([a, b], i) => { const x = M + i * 2.32; text(s, a, { x, y: 5.75, w: 2.15, h: 0.5, fontSize: 24, fontFace: '+mj-lt', objectName: `figure ${a}` }); text(s, b, { x, y: 6.22, w: 2.1, h: 0.65, fontSize: 14, color: C.text2 }); });
    head(s, 'How it is built', { x: 7.75, y: 1.35, w: 4.95 });
    [['Website', 'JavaScript and three.js, with no framework'], ['Agents', 'Eight, joined by an event queue. They run in the browser or on Node.js'], ['Photo AI', 'Two ONNX models that run on the device, even with no signal'], ['Security', 'ECDSA P-256 signs decisions and photos. SHA-256 links the records'], ['Statistics', 'The same crashes shuffled 200 times, to compare the road with luck'], ['Scale', 'A static site. The work runs on each viewer’s device']].forEach(([a, b], i) => { const y = 1.85 + i * 0.81; card(s, 7.75, y, 4.95, 0.7, 'built ' + a); text(s, a, { x: 7.92, y, w: 1.2, h: 0.7, fontSize: 15, bold: true, valign: 'middle' }); text(s, b, { x: 9.15, y, w: 3.45, h: 0.7, fontSize: 14, color: C.text2, valign: 'middle' }); });
    source(s, 'Real screen. The crashes are real records. The contractor, the engineer, the repairs and the photos are made up. Not used on a real road yet.'); }

  { const s = add('Proof of concept', 'PLAIN', 'Eight agents do the checks. A person decides', 'These are eight small programs that we call agents. Each has one job, and each hands the case to the next. Every dot you see is a case on the move. The red line is a repair that was sent back. Seven agents follow fixed rules, so they can always say why they refused. One uses AI to read the code on the board in the photo, and it can only warn. We tested it on 80 boards drawn by computer. It read all 40 clear ones and 35 of 40 blurred ones, and it never called a wrong code right. We have not tried it on handwriting at a real road. Only a person can accept a repair. The two people in this picture are made up.');
    const w = 11.55, h = w * 1048 / 2360; s.addImage({ path: shot('agents.png'), x: (W - w) / 2, y: 1.2, w, h, altText: 'The agent pipeline: cases moving as dots between the police crash list, eight agents, the contractor and the engineer', objectName: 'pipeline screenshot' });
    [['7', 'follow fixed rules'], ['1', 'uses AI to read the photo'], ['0', 'can accept a repair. Only a person can']].forEach(([n, l], i) => { const x = [M + 0.24, 3.75, 7.5][i]; text(s, n, { x, y: 6.4, w: 0.45, h: 0.5, fontSize: 30, fontFace: '+mj-lt', valign: 'middle' }); text(s, l, { x: x + 0.5, y: 6.4, w: i === 2 ? 4.0 : 3.1, h: 0.5, fontSize: 17, valign: 'middle' }); });
    source(s, 'Real screen, playing back real crash records. The contractor and the engineer are made up.'); }

  { const s = add('Proof of concept', 'PLAIN', 'The proof camera takes the photo and seals it', 'This is our newest part, the proof camera. The contractor cannot pick an old photo here. The app takes the photo itself. It writes down the time, the place and how bright it is, and it seals them into the picture. On the right, we changed one single dot in the photo. The check shows it at once. A seal makes a fake much harder, but not impossible, because somebody could still point the camera at a printed picture. That is why a person decides. The picture, the time and the place on this screen are made up for the demo. We have not tried it on a real road yet.');
    text(s, 'The app takes it live', { x: M, y: 1.32, w: 3.1, h: 0.35, fontSize: 18, bold: true }); text(s, 'One dot was changed, and the check shows it', { x: 4.0, y: 1.32, w: 8.1, h: 0.35, fontSize: 18, bold: true });
    s.addImage({ path: shot('camera-phone.png'), x: M, y: 1.8, w: 4.95 * (1134 / 2319), h: 4.95, altText: 'The proof camera on a phone: the photo is sealed with the time, the place, the light and the code on the board', objectName: 'proof camera' });
    s.addImage({ path: shot('camera-changed.png'), x: 4.0, y: 1.8, w: 8.1, h: 8.1 * (1263 / 2082), altText: 'The check says: this photo was changed. A magnifier shows the one dot', objectName: 'seal check' });
    source(s, 'Real screens with a made-up picture, time and place. It makes a fake much harder, not impossible. Not tried on a real road yet.'); }

  p.addSection({ title: 'Evidence' });
  { const s = add('Evidence', 'PLAIN', 'Repeats beat luck on NH-2, but not on NH-9', 'We test everything against plain luck. We take the same crashes and move them to random places, 200 times. On NH-2 the real road has 394 repeats. Luck gives 283 on average, and never more than 309. A harder test gives 347, and never more than 372, so NH-2 still stands out, but by less. On NH-9 it does not work. The real road has 40 repeats, and luck alone reached 42. We say this openly. In Britain, main town roads passed our test, and country main roads and smaller B roads failed. A simple count of crashes also finds the next crashes about as well as our list. What we add is the check on the repair.');
    text(s, 'Hurt again at the same place within a year', { x: M, y: 1.4, w: 7.2, h: 0.35, fontSize: 17, bold: true });
    s.addChart(p.charts.BAR, [['Real road', [ck.again, c9.again]], ['Plain luck, average', [ck, c9].map((q) => r(q.scattered.mean))], ['Plain luck, highest of 200', [ck, c9].map((q) => q.scattered.highest)]].map(([name, values]) => ({ name, labels: ['NH-2', 'NH-9'], values })), { ...axis, x: M - 0.1, y: 1.75, w: 7.4, h: 3.1, valAxisMaxVal: 440, barDir: 'col', barGapWidthPct: 50, chartColors: [C.accent1, C.accent2, C.text2], showLegend: true, altText: 'Repeat crashes on two highways against random scattering' });
    text(s, 'Places marked “hardly luck”, NH-2', { x: 8.4, y: 1.4, w: 4.3, h: 0.35, fontSize: 17, bold: true });
    s.addChart(p.charts.BAR, [{ name: 'Places', labels: ['Real road', 'Plain luck'], values: [luck.steady.places, r(luck.steady.places_if_random)] }], { ...axis, x: 8.3, y: 1.75, w: 4.4, h: 3.1, valAxisMaxVal: 20, barDir: 'col', barGapWidthPct: 90, chartColors: [C.accent1], showLegend: false, altText: 'Places with a steady light on the real road against random scattering' });
    head(s, 'Where it fails', { x: M, y: 5.1, w: 6 });
    [['NH-9', `${c9.again} repeats, but luck alone reached ${c9.scattered.highest}`], ['A harder test on NH-2', `Luck gives ${r(ck.scattered_where_other_crashes_happened.mean)}, so the gap is smaller`], ['Britain', 'Town main roads passed. Country main roads and B roads failed'], ['Finding places', 'A simple count of crashes does it about as well']].forEach(([a, b], i) => text(s, [{ text: a, options: { bold: true, breakLine: true } }, { text: b, options: { color: C.text2 } }], { x: M + i * 3.03, y: 5.58, w: 2.75, h: 1.2, fontSize: 16 }));
    source(s, 'NHAI and IL&FS crash records (Zenodo 7773156, CC BY 4.0). Road Safety Data, Department for Transport, Great Britain (Open Government Licence v3.0).'); }

  p.addSection({ title: 'Impact and cost' });
  { const s = add('Impact and cost', 'PLAIN', 'Fewer people hurt again at a “fixed” place', 'This is the change we want. On NH-2 there were 47 to 111 more repeat crashes than luck explains, in three years on 123 km. In proportion, about 7 to 17 deaths go with them. Better repairs could go after these. It is an estimate and not a promise. At 94 of the 107 places where the clock started again, someone was hurt after dark, so a daylight photo is not proof there. Two people would use it, the contractor and the government engineer. The new model contract of the road ministry puts a price on a second crash, if the crash study finds a defect in the project. It binds only once a project signs it. The cost is our own estimate, about 9.5 to 26 lakh rupees a year for site visits and engineers. The rates are assumptions, and repairs are extra. The next highway needs only its crash list. The national records are our plan, and nobody has agreed yet.');
    card(s, M, 1.45, 4.75, 5.05, 'impact card', C.text1);
    const lo = ck.again - r(ck.scattered_where_other_crashes_happened.mean), hi = ck.again - r(ck.scattered.mean);
    text(s, `${lo} to ${hi}`, { x: M + 0.35, y: 1.7, w: 4.1, h: 0.85, fontSize: 48, fontFace: '+mj-lt', color: C.accent1, objectName: 'figure impact' });
    text(s, 'repeat crashes on NH-2 that luck does not explain, in 3 years. In proportion, about 7 to 17 deaths. Better repairs could go after these. This is an estimate, not a promise.', { x: M + 0.35, y: 2.6, w: 4.05, h: 1.5, fontSize: 16, color: C.background1 });
    text(s, `${ck.clocks.repeat_places_needing_a_photo_after_dark} of ${ck.clocks.restarted_at_least_once}`, { x: M + 0.35, y: 4.35, w: 4.1, h: 0.85, fontSize: 48, fontFace: '+mj-lt', color: C.accent1, objectName: 'figure dark places' });
    text(s, 'places where the clock started again had someone hurt after dark. A daylight photo is not proof there.', { x: M + 0.35, y: 5.25, w: 4.05, h: 1.0, fontSize: 16, color: C.background1 });
    [['Feasibility: who uses it', 'Two people', 'The contractor sees what needs work and keeps the proof. The government engineer can say no, with a reason.'], ['Feasibility: why they would', '₹25 lakh', 'for each death in a second crash within a year and 500 m, if a defect in the project caused it. Model contract only, and only once a project signs it.'], ['Scalability: cost to grow', '₹9.5 to 26 lakh', 'a year for visits and engineers on 123 km. Our estimate, repairs extra. The next road needs only its crash list, and nothing on the road.']].forEach(([k, a, b], i) => { const y = 1.45 + i * 1.75; card(s, 5.7, y, 6.98, 1.55, `row ${i + 1}`); text(s, k, { x: 5.98, y: y + 0.24, w: 2.7, h: 0.3, fontSize: 14, bold: true, color: C.text2 }); text(s, a, { x: 5.98, y: y + 0.58, w: 2.65, h: 0.75, fontSize: i === 2 ? 22 : 28, fontFace: '+mj-lt', valign: 'top' }); text(s, b, { x: 8.75, y: y + 0.08, w: 3.7, h: 1.39, fontSize: 15, valign: 'middle' }); });
    source(s, 'MoRTH model EPC contract, October 2026, clause 14.4(iv), pages 73 and 74. NHAI crash records, 2015 to 2017 (Zenodo 7773156). Costs: our estimate.'); }

  p.addSection({ title: 'The ask and the team' });
  { const s = add('The ask and the team', 'DUSK', 'One road, one year', 'We ask for one road and one year. Please introduce us to one contractor and the engineer who checks its work, and to a researcher who will try to fool the tool. In month 1 we load the police list. In months 2 and 3 every repair called fixed on that road goes through the tool. From month 4 to 12 we count what happens. We stop if the engineer overrules the tool in more than 1 of 5 cases, or if fewer than 1 in 10 claims are refused. We will share the result either way. After that, we test the phone at a real roadside, give each person a sign-in, use the national crash records once we have access, and run the photo agent on the server too. This is our own proposal, and nobody has agreed to it yet. Before this we built Telltale, which watches car complaints for the first signs of a recall. It taught us to check every alarm and to show where we were wrong. The code and the data here are new. Thank you. (Before you submit, fill in TEAM at the top of deck/build.cjs.)');
    head(s, 'The first year', { x: M, y: 1.45, w: 5.6, fontSize: 22, color: C.accent1 });
    [['Month 1', 'Load the police list'], ['Months 2 and 3', 'Check every repair called “fixed”'], ['Months 4 to 12', 'Count refusals and quiet places']].forEach(([a, b], i) => { text(s, a, { x: M, y: 1.98 + i * 0.42, w: 1.75, h: 0.35, fontSize: 17, bold: true, color: C.background1 }); text(s, b, { x: M + 1.8, y: 1.98 + i * 0.42, w: 3.8, h: 0.35, fontSize: 17, color: C.background1 }); });
    text(s, 'We stop if the engineer overrules the tool in more than 1 of 5 cases, or if fewer than 1 in 10 claims are refused.', { x: M, y: 3.35, w: 5.5, h: 0.6, fontSize: 16, color: C.background1 });
    head(s, 'After that', { x: M, y: 4.3, w: 5.6, fontSize: 22, color: C.accent1 });
    const list = (items, o) => text(s, items.map((t, i) => ({ text: t, options: { bullet: { indent: 16 }, breakLine: i < items.length - 1 } })), { fontSize: 17, color: C.background1, paraSpaceAfter: 5, ...o });
    list(['Test the phone at a real roadside', 'A sign-in for each person', 'The national crash records, once we have access', 'The photo agent on the server too'], { x: M, y: 4.82, w: 5.6, h: 1.7 });
    head(s, 'What we ask CoERS for', { x: 7.0, y: 1.45, w: 5.6, fontSize: 22, color: C.accent1 });
    list(['One contractor, and the engineer who checks its work', 'The police crash list for that road', 'A researcher who will try to fool the tool'], { x: 7.0, y: 1.98, w: 5.68, h: 1.3 });
    head(s, TEAM.length ? 'The team' : 'Try it now', { x: 7.0, y: 3.6, w: 5.6, fontSize: 22, color: C.accent1 });
    if (!TEAM.length) TEAM.push({ name: 'Dashboard and agents', role: '', line: 'ishaan-gpt.github.io/roadSafety/dashboard.html' }, { name: 'Proof camera', role: '', line: 'ishaan-gpt.github.io/roadSafety/camera.html?demo' });
    const wide = TEAM.length < 3, cw = wide ? 5.68 : 2.77, ch = 0.9; // one below the other for two people, a square of four for more
    TEAM.forEach((m, i) => { const x = 7.0 + (wide ? 0 : (i % 2) * 2.91), y = 4.12 + (wide ? i : Math.floor(i / 2)) * 1.04; card(s, x, y, cw, ch, 'member ' + (i + 1), C.background1); text(s, [{ text: m.name, options: { bold: true, fontSize: wide ? 20 : 16, breakLine: !wide } }, { text: (wide ? '   ' : '') + m.role, options: { color: C.text2, breakLine: true } }, { text: m.line }], { x: x + 0.2, y, w: cw - 0.4, h: ch, fontSize: wide ? 16 : 14, valign: 'middle' }); });
    text(s, 'Before this we built Telltale, which watches car complaints for the first signs of a recall.', { x: 7.0, y: 6.2, w: 5.68, h: 0.55, fontSize: 15, color: C.background1 });
    source(s, 'Our own proposal. Nobody has agreed to it yet.', true); }

  const out = path.join(__dirname, 'amber-spot-deck.pptx');
  await p.writeFile({ fileName: out }); await applyTheme(out, THEME); console.log('written', out);
})();
