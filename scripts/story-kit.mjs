// What the picture-taking and checking scripts of the story page share: a server on a free port and a browser.
// Playwright is not a dependency of the project. It is looked for here, then in the folder named by PLAYWRIGHT.
import { createRequire } from 'node:module';
import { server } from './serve.mjs';

export async function open() {
  const from = createRequire(import.meta.url);
  let chromium;
  for (const where of [process.env.PLAYWRIGHT, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean)) try { ({ chromium } = from(where)); break; } catch { /* try the next place */ }
  if (!chromium) throw new Error('Playwright was not found. Install it, or name its folder in PLAYWRIGHT.');
  await new Promise((ok) => server.listen(0, ok));
  // the painted world needs WebGL 2; without a graphics card the browser draws it in software, slowly but the same
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  return { browser, base: `http://localhost:${server.address().port}/`, close: async () => { await browser.close(); server.closeAllConnections?.(); server.close(); } };
}
// run in the page: a canvas saved as webp or jpeg, handed back as bytes
export const bytes = async (page, fn, arg) => Buffer.from(await page.evaluate(fn, arg), 'base64');
