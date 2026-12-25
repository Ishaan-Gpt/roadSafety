export const url = '/app.html#road=nh2';
export const run = async ({ click, wait, mark, until, scroll }) => {
  await wait(600);
  await click('#tools [data-panel="check"]', 'press', 900);
  await until('#recheck[data-state="match"]', 'match');
  await wait(1800);
  await scroll('#stone-body', '[data-path="nh2.earlier.amber_first"]', 1400);
  await mark('first', '[data-path="nh2.earlier.amber_first"]'); await mark('median', '[data-path="nh2.earlier.median_days"]');
  await wait(3500);
};
