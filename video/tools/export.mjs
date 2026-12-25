// The finished film: node tools/export.mjs out/film.mp4 [from] [to]   HEIGHT=270 CRF=30 for a rough one, WORKERS=2
import fs from 'fs';
import path from 'path';
import { spawn, execFileSync } from 'child_process';
import { film, shoot } from './film.mjs';
const [, , out = 'out/film.mp4', from = 0, to = 1e9] = process.argv, FPS = 24, HH = +(process.env.HEIGHT || 1080), CRF = process.env.CRF || '18', K = +(process.env.WORKERS || 2);
fs.mkdirSync(path.dirname(out), { recursive: true });
const TL = JSON.parse(fs.readFileSync('build/timeline.json')), n0 = Math.round(from * FPS), n1 = Math.floor(Math.min(+to, TL.total) * FPS), t0 = Date.now();
const part = async (k) => {
  const a = n0 + Math.round(((n1 - n0) * k) / K), b = n0 + Math.round(((n1 - n0) * (k + 1)) / K), f = `build/part-${path.basename(out, '.mp4')}-${k}.mp4`;
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', `scale=-2:${HH}:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-preset', process.env.PRESET || 'medium', '-tune', 'film', '-crf', CRF, '-g', '48', '-threads', '2', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f], { stdio: ['pipe', 'inherit', 'inherit'] });
  const F = await film((_, b) => new Promise((r) => (ff.stdin.write(b) ? r() : ff.stdin.once('drain', r))));
  for (let i = a; i < b; i++) { await shoot(F.p, i / FPS, i, HH < 700 ? 0.85 : 0.95); if ((i - a) % 240 === 239) console.log(`worker ${k}: ${i - a + 1}/${b - a}, ${((Date.now() - t0) / (i - a + 1)).toFixed(0)} ms a frame`); }
  await F.done(); ff.stdin.end(); await new Promise((r) => ff.on('close', r)); if (F.bad()) throw Error('the page reported errors'); return f;
};
const P = await Promise.all(Array.from({ length: K }, (_, k) => part(k)));
fs.writeFileSync('build/parts.txt', P.map((f) => `file '${path.resolve(f)}'`).join('\n'));
const snd = process.env.SOUND || 'build/mix.m4a';
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', 'build/parts.txt', '-ss', String(n0 / FPS), '-t', String((n1 - n0) / FPS), '-i', snd, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', out]);
P.forEach((f) => fs.unlinkSync(f));
const n = +execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out], { encoding: 'utf8' }).trim();
console.log(`${out}: ${n} frames, ${(n / FPS).toFixed(2)} s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s to make`);
if (n !== n1 - n0) (console.log(`FAILED: expected ${n1 - n0} frames`), process.exit(1));
