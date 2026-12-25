export const url = '/app.html#road=nh2';
export const run = async ({ click, wait, mark, until }) => {
  await wait(600);
  await click('#tools [data-panel="register"]', 'open', 800);
  await wait(900);
  await click('#try-sample', 'drop', 800);
  await until('#refused', 'read');
  await wait(900); await mark('refused', '#refused');
  await wait(3200);
};
