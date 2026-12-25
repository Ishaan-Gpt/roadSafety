// Turns a video of the app into rec/<name> frames: node tools/frames.mjs dash take.mp4 7 8.6 [crop=w:h:x:y] [click=9.4 result=11]
// Times are seconds in the video. Moments you name can be used in clip().
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
export function save(name, F, meta) {
  const d = `rec/${name}`;
  fs.mkdirSync(d, { recursive: true });
  for (const f of fs.readdirSync(d)) if (/^\d{4}\.jpg$/.test(f)) fs.unlinkSync(`${d}/${f}`);
  if (!F) return;
  F.forEach((b, i) => fs.writeFileSync(`${d}/${String(i + 1).padStart(4, '0')}.jpg`, b));
  index(name, { n: F.length, ...meta });
}
function index(name, meta) {
  fs.writeFileSync(`rec/${name}/meta.json`, JSON.stringify(meta, null, 1));
  const all = {};
  for (const e of fs.readdirSync('rec', { withFileTypes: true }))
    if (e.isDirectory() && fs.existsSync(`rec/${e.name}/meta.json`))
      all[e.name] = JSON.parse(fs.readFileSync(`rec/${e.name}/meta.json`));
  fs.writeFileSync('rec/index.js', `export default ${JSON.stringify(all)};\n`);
  console.log(`rec/${name}: ${meta.n} frames at ${meta.fps} fps, ${meta.w}x${meta.h}, moments ${JSON.stringify(meta.events)}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const [, , name, src, from, len, ...o] = process.argv,
    opt = Object.fromEntries(o.map((x) => x.split('=')));
  if (!len)
    (console.log('usage: node tools/frames.mjs <name> <video> <from> <length> [crop=w:h:x:y] [moment=seconds ...]'),
      process.exit(1));
  const { crop, ...ev } = opt,
    fps = 15;
  save(name);
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-ss',
    from,
    '-t',
    len,
    '-i',
    src,
    '-vf',
    `fps=${fps}${crop ? ',crop=' + crop : ''}`,
    '-q:v',
    '3',
    `rec/${name}/%04d.jpg`,
  ]);
  const n = fs.readdirSync(`rec/${name}`).filter((f) => /^\d{4}\.jpg$/.test(f)).length;
  const [w, h] = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', `rec/${name}/0001.jpg`],
    { encoding: 'utf8' },
  )
    .trim()
    .split(',')
    .map(Number);
  index(name, {
    n,
    fps,
    t0: +from,
    w,
    h,
    events: { start: +from, ...Object.fromEntries(Object.entries(ev).map(([k, v]) => [k, +v])), end: +from + (n - 1) / fps },
  });
}
