// Three years pass over the road; the counters say what flashing and steady ask for.
export const url = '/app.html#road=nh2&date=2015-01-01&speed=month';
export const run = async ({ click, wait, mark, until, page }) => {
  await wait(700);
  await click('#play', 'play', 900);
  for (let i = 0; i < 80 && (await page.$eval('#shown-date', (e) => e.dataset.date)) < '2017-12-30'; i++) await wait(500);
  await mark('done'); await mark('flashed', '#count-flashed'); await mark('steady', '#count-steady'); await mark('official', '#count-official');
  await wait(2500);
};
