export const url = '/app.html#road=nh2';
export const run = async ({ click, wait, mark }) => {
  await wait(1500);
  await click('#roads [data-road="nh9"]', 'switch', 900);
  await wait(800); await mark('say', '#stone-body');
  await wait(4500);
};
