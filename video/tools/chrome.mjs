// One way to open Chromium for every tool here. It uses Playwright if it is installed anywhere node can find it.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = createRequire(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim() + '/')('playwright'); }
export const launch = (args = []) => pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--hide-scrollbars', ...args] });
