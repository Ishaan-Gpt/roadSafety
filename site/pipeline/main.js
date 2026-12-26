// Runs the real steps, one after the other, on the real place at kilometre 497.75. Nothing on this page is a recording.
import { append, broken } from '../../engine/file.js';
import { clocks } from '../../engine/clock.js';
import { index } from '../../engine/records.js';
import { check, codeFor, fingerprint, readPhoto, says } from '../../engine/proof.js';
import { boardSays, skySays } from '../../engine/look.js';
import { darkAt } from '../../engine/sun.js';
import { look } from '../look/client.js';
import { date, h, num } from '../app/util.js';

const at = (p) => new URL(p, import.meta.url), D = (y, m, d) => Date.UTC(y, m - 1, d), KM = 497.75, WORK = ['light', 'surface', 'speed'], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEPS = [
  ['Crash list', 'Loads the police records, already cleaned of typing mistakes and doubles.'],
  ['Clock keeper', 'Starts one year at every place where a walker, cyclist or rider was killed or badly hurt.'],
  ['Luck checker', 'Asks if so many crashes here could be plain bad luck.'],
  ['Photo clock', 'Reads the time saved inside the photo file, and gives the file a fingerprint so it cannot be used twice.'],
  ['Rule checker', 'Compares the repair and the photo with how people were hurt. It can say no, but never yes.'],
  ['Photo reader', 'Two small AI models find the writing in the picture and read it. They only warn.'],
  ['Case keeper', 'Writes it down so that nobody can change it later without being seen.'],
  ['The engineer', 'A person looks at the photo and decides.'],
];
const list = document.querySelector('#steps'), rows = STEPS.map(([t, p], i) => { const got = h('div.got'), li = h('li', h('div.mark', h('b', String(i + 1))), h('div.what', h('h3', t), h('p', p)), got); list.append(li); return { li, got }; });
let run = 0, road = null, total = 0;

async function inked(name, code) { // the demo photos have a blank board; the code is written on it, as a site crew would
  const img = new Image(); img.src = at(`../clock/demo-${name}.jpg`).href; await img.decode(); await document.fonts.load('60px Yatra');
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.translate(863, 662); g.rotate(-0.075); g.font = `62px ${getComputedStyle(document.documentElement).getPropertyValue('--paint')}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#22211d'; g.fillText(code, 0, 6, 142); return c.toDataURL('image/jpeg', 0.9);
}
async function go(name) {
  const me = ++run; for (const b of document.querySelectorAll('[data-photo]')) b.setAttribute('aria-pressed', String(b.dataset.photo === name));
  for (const r of rows) { delete r.li.dataset.on; delete r.li.dataset.now; r.got.replaceChildren(); }
  const step = async (i, f) => {
    if (me !== run) throw 0; const { li, got } = rows[i]; li.dataset.now = ''; const t = performance.now(), [text, small, ok = true] = await f(), ms = performance.now() - t; if (!still) await new Promise((r) => setTimeout(r, 650)); if (me !== run) throw 0;
    delete li.dataset.now; li.dataset.on = ok ? 'yes' : 'no'; got.replaceChildren(h('p', text), h('small', small, i < 7 ? ` Took ${ms < 1 ? 'less than 1' : num(Math.round(ms))} ms.` : ''));
  };
  try {
    let c, photo, print, out, seen, log, last;
    await step(0, async () => { if (!road) { const { records } = await (await fetch(at('../../data/nhai.json'))).json(); total = records.length; [road] = index(records.filter((r) => r.road === 'NH-2 Barwa-Adda–Panagarh' && r.km >= 398.24 && r.km <= 521.12), 250); } return [`${num(road.list.length)} crashes on NH-2`, `${num(total)} records in the file, from two highways.`]; });
    const today = D(2015, 8, 14); let running;
    await step(1, async () => { running = clocks(road, today, []).filter((x) => x.open); c = running.sort((a, b) => Math.abs(a.at.km - KM) - Math.abs(b.at.km - KM))[0]; last = c.crashes.at(-1); return [`${running.length} clocks are running on ${date(today)}`, `At this place the last person was hurt on ${date(last.date)}, at about ${says.clock(last.hour)}.`]; });
    await step(2, async () => [{ steady: 'Steady light: hardly luck', flashing: 'Flashing light: it may be luck', none: 'No light yet' }[c.light], `${c.crashes.length} serious crashes within 250 m, inside one year.`]);
    log = await append([], { place: '497.750', by: 'Contractor', kind: 'finding', date: D(2015, 7, 24), data: { km: c.at.km } }); const code = codeFor(log[0].print);
    await step(3, async () => { const b = await (await fetch(at(`../clock/demo-${name}.jpg`))).arrayBuffer(); photo = readPhoto(b); print = await fingerprint(b); return [`Taken at ${says.taken(photo.taken)} on ${date(photo.taken)}`, `Fingerprint ${print.slice(0, 16)}…`]; });
    await step(4, async () => { out = check({ km: c.at.km, work: WORK, photo: { ...photo, print } }, c, { today, seen: [], found: log[0].date }); const bad = out.checks.find((x) => x.ok === false); return bad ? [bad.text, `${out.checks.filter((x) => x.ok).length} other checks were fine, but one no is enough.`, false] : ['Nothing wrong found', `${out.checks.filter((x) => x.ok).length} checks passed: ${out.checks.filter((x) => x.ok).map((x) => x.id).join(', ')}.`]; });
    await step(5, async () => { seen = await look(await inked(name, code)); if (seen.error) return ['The AI could not start on this device', 'The engineer reads the board instead.', false]; const b = boardSays(seen.words, code), s = skySays(seen.sky, darkAt(photo.taken, road.road)); return [b.state === 'read' ? `The board says ${code}, the right code` : `It could not find the code ${code}`, `Everything it read: ${seen.words.map((w) => w.text).join(', ')}. ${s === 'fits' ? 'The sky fits the time on the photo.' : 'The sky does not fit the time on the photo.'}`, b.state === 'read']; });
    await step(6, async () => { log = await append(log, { place: '497.750', by: 'Contractor', kind: out.pass ? 'claimed' : 'refused', date: today, data: { km: c.at.km, works: WORK, print } }); const bad = await broken(log); return [`${log.length} entries, ${bad ? 'one was changed' : 'none changed'}`, `This entry ${log[1].print.slice(0, 16)}… is locked to the one before, ${log[1].prev.slice(0, 16)}…`]; });
    await step(7, async () => out.pass ? ['It is now up to the engineer', 'They tick each repair they have seen. Only then does the quiet year begin.'] : ['The engineer never has to see it', 'The contractor has to go back after dark and take another photo.', false]);
    list.dataset.done = name;
  } catch (e) { if (e !== 0) { console.error(e); rows.find((r) => r.li.dataset.now === '')?.got.replaceChildren(h('p', 'This step stopped. Reload the page to try again.')); } }
}
for (const b of document.querySelectorAll('[data-photo]')) { b.setAttribute('aria-pressed', 'false'); b.onclick = () => { delete list.dataset.done; go(b.dataset.photo); if (innerWidth < 861) list.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); }; }
go('day');
