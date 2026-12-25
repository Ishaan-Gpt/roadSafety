// The whole middle of the film, in one take: nothing is cut, so what you see is what the app does. Every action hangs on a spoken word.
import { at } from '../engine/lib.js';
import path from 'path';
export const t0 = at('dossier', 'open') - 0.75;
export const end = at('close', 'no') - 0.1;
export const url = '/app.html#road=nh2&date=2015-04-19&speed=quarter';
const SB = '#stone-body';
export const run = async ({ page, click, hover, wait, scroll, mark, film, rate, now }) => {
  const A = (l, w, n) => at(l, w, n);
  const go = async (t, sel, k, ms = 600) => { await film(t - ms / 1000 - 0.12); await click(sel, k, ms); };
  // open me up: the light, the evidence, the work, the officer, the sheet
  await go(A('dossier', 'open') + 0.35, '.light[data-km="497.75"]', 'open', 650);
  await film(A('dossier', 'three') - 0.35); await scroll(SB, '#evidence', 900); await mark('evidence', '#evidence');
  await film(A('dossier', 'work') - 0.45); await scroll(SB, '#fixes', 850); await mark('fixes', '#fixes');
  await film(A('dossier', 'officer') - 0.4); await scroll(SB, '#approval', 700); await mark('approval', '#approval');
  await film(A('dossier', 'on') - 0.75); await scroll(SB, '#summary', 600);
  await go(A('dossier', 'one') + 0.25, '#open-sheet', 'sheet', 420);
  await film(A('dossier', 'ready') - 0.1); await hover('#sheet-print', 450); await mark('print', '#sheet-print'); await mark('paper', '#sheet-text');
  // two lights
  await go(A('lights', 'flashing') + 0.15, '#sheet-close', 'sheet-gone', 450);
  await go(A('lights', 'flashing') + 0.95, '#stone-close', 'stone-gone', 550);
  await mark('key-flashing', '#stone-body :has(> .lamp--flashing)'); await mark('key-steady', '#stone-body :has(> .lamp--steady)');
  await go(A('lights', 'look') + 0.1, '#play', 'play', 700);
  rate(0.62); await film(A('lights', 'money')); rate(1); await mark('played');
  for (const k of ['flashed', 'steady', 'official']) await mark(k, '#count-' + k);
  // luck
  await go(A('luck', 'scatter') + 0.25, '#tools [data-panel="luck"]', 'luck', 650);
  await go(A('luck', 'random') - 0.05, '#luck-run', 'run', 600); await hover([1250, 640], 500);
  rate(2.1); await film(A('luck', 'ninety') - 0.7);
  await scroll(SB, '#luck-chart', 600); for (const k of ['flashing', 'steady', 'official']) await mark('row-' + k, `#luck-chart [data-row="${k}"]`);
  await film(A('luck', 'our')); rate(1); await mark('scattered');
  // your own register
  await go(A('own', 'drop') + 0.2, '#tools [data-panel="register"]', 'register', 600); await wait(250);
  await film(A('own', 'register') + 0.2); await page.setInputFiles('#register-file', path.resolve('../data/sample-register.csv')); await mark('drop');
  await film(A('own', 'row') + 0.1); await mark('read', '#register-read');
  await film(A('own', 'tells') - 0.2); await scroll(SB, '#refused', 600); await mark('refused', '#refused');
  // check the numbers
  await go(A('check', 'button') + 0.05, '#tools [data-panel="check"]', 'check', 600); await wait(700); await mark('match', '#recheck');
  await film(A('check', 'first') - 0.75); await scroll(SB, '[data-path="nh2.official.places"]', 750);
  await mark('first', '[data-path="nh2.earlier.amber_first"]'); await mark('median', '[data-path="nh2.earlier.median_days"]'); await mark('official-row', '[data-path="nh2.official.places"]');
  // under the British number, back to NH-2 with all its lights
  await go(A('uk', 'black') + 0.3, '#roads [data-road="nh2"]', 'nh2', 600); await wait(300);
  if (await page.$('#stone-close:visible')) await click('#stone-close', 'plain', 400);
  await hover([1130, 985], 700);
  // the road where it helps least
  await go(A('limit', 'because') + 0.1, '#roads [data-road="nh9"]', 'nh9', 700); await hover([1290, 985], 700);
  await film(A('limit', 'hardly')); await mark('say', '#stone-body');
  await film(end);
};
