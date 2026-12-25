// A contact sheet with the seconds on it: node tools/sheet.mjs out.jpg columns t1 t2 ...   or   out.jpg 6 every 2 [from to]
import fs from 'fs';
import { execFileSync } from 'child_process';
import { film, shoot } from './film.mjs';
const [, , out, cols, ...a] = process.argv, TL = JSON.parse(fs.readFileSync('build/timeline.json'));
const T = a[0] === 'every' ? Array.from({ length: Math.floor(((+a[3] || TL.total) - (+a[2] || 0)) / +a[1]) }, (_, i) => (+a[2] || 0) + i * +a[1]) : a.map(Number);
const d = fs.mkdtempSync('build/sheet-'), F = await film((u, b) => fs.writeFileSync(`${d}/${u.split('/').pop().padStart(4, '0')}.jpg`, b));
for (let i = 0; i < T.length; i++) await shoot(F.p, T[i], i, 0.9);
await F.done();
const w = Math.round((process.env.WIDTH || 1920) / cols / 2) * 2, h = Math.round((w * 9) / 16 / 2) * 2;
T.forEach((t, i) => execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${d}/${String(i).padStart(4, '0')}.jpg`, '-vf', `scale=${w}:${h},drawbox=0:0:${Math.round(w * 0.17)}:${Math.round(h * 0.12)}:black@0.7:fill,drawtext=text='${t.toFixed(1)}':x=6:y=4:fontsize=${Math.round(h * 0.085)}:fontcolor=white`, `${d}/s${String(i).padStart(4, '0')}.jpg`]));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${d}/s%04d.jpg`, '-vf', `tile=${cols}x${Math.ceil(T.length / cols)}`, '-frames:v', '1', '-q:v', '3', out]);
fs.rmSync(d, { recursive: true });
console.log(out, T.length, 'frames');
