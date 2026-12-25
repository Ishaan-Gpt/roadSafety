export const url = '/app.html#road=nh2';
export const run = async ({ click, wait, mark, page }) => {
  await wait(600);
  await click('#tools [data-panel="luck"]', 'open', 800);
  await wait(700);
  await click('#luck-run', 'run', 700);
  for (let i = 0; i < 26; i++) { await wait(500); await new Promise((r) => setTimeout(r, 60)); }
  await mark('done'); for (const e of await page.$$eval('#luck-chart [data-row]', (a) => a.map((x) => x.dataset.row))) await mark('row-' + e, `#luck-chart [data-row="${e}"]`);
  await wait(2000);
};
