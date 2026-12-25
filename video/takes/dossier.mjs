// The road on the day the light came on; open the stone, read its three crashes, open the work sheet.
export const url = '/app.html#road=nh2&date=2015-04-19';
export const run = async ({ click, hover, wait, scroll, mark }) => {
  await wait(900);
  await click('.light[data-km="497.75"]', 'open', 900);
  await wait(900);
  await scroll('#stone-body', '#evidence', 900); await mark('evidence', '#evidence');
  await wait(1500);
  await scroll('#stone-body', '#fixes', 1000); await mark('fixes', '#fixes');
  await wait(1300);
  await scroll('#stone-body', '#approval', 700); await mark('approval', '#approval');
  await wait(1300);
  await scroll('#stone-body', 0, 700);
  await click('#open-sheet', 'sheet', 700);
  await wait(1200); await mark('sheet-text', '#sheet-text');
  await hover('#sheet-print', 900); await mark('print', '#sheet-print');
  await wait(2200);
};
