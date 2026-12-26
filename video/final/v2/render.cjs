// node render.cjs sheet [every|cuts]      a contact sheet, out/sheet.jpg
// node render.cjs film <fps> <width> <out.mp4> [parts]   renders in parallel parts, joins them and adds build/mix.m4a
const { chromium } = require('playwright'), { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
process.chdir(__dirname); fs.mkdirSync('out', { recursive: true });
const URL = 'http://localhost:4173/video/final/v2/film.html', [mode, a1, a2, a3, a4] = process.argv.slice(2);
const open = async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.setDefaultTimeout(60000); await p.goto(URL); const cuts = await p.evaluate(() => window.ready); return { b, p, cuts, total: await p.evaluate(() => TL.total) }; };
(async () => {
  if (mode === 'sheet') {
    const { b, p, cuts, total } = await open(); let T = a1 === 'cuts' ? cuts.map((c, i) => ((cuts[i + 1] ?? total) - c) * +(a2 || .75) + c) : a1.includes(',') ? a1.split(',').map(Number) : Array.from({ length: Math.floor(total / a1) }, (_, i) => i * a1);
    fs.rmSync('out/s', { recursive: true, force: true }); fs.mkdirSync('out/s'); let i = 0; const s = Date.now();
    for (const t of T) fs.writeFileSync(`out/s/${String(i++).padStart(3, '0')}.jpg`, Buffer.from(await p.evaluate((t) => window.shoot(t), t), 'base64'));
    console.log(T.length, 'frames', (Date.now() - s) / T.length, 'ms each', cuts.length, 'shots', T.map((x, i) => `${i}:${x.toFixed(1)}`).join(' ')); await b.close();
    return;
  }
  const fps = +a1, w = +a2, parts = +(a4 || 4), t0 = Date.now(), tag = path.basename(a3, '.mp4');
  const total = JSON.parse(fs.readFileSync('build/timeline.json')).total, N = Math.round(total * fps);
  await Promise.all(Array.from({ length: parts }, async (_, k) => {
    const from = Math.round(N * k / parts), to = Math.round(N * (k + 1) / parts), { b, p } = await open();
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(fps), '-i', '-', '-vf', `scale=${w}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,hqdn3d=1.2:1:3:3`, '-c:v', 'libx264', '-preset', w > 700 ? 'fast' : 'veryfast', ...(w > 700 ? ['-maxrate', '2800k', '-bufsize', '5600k'] : []), '-crf', w > 700 ? '22' : '25', '-g', String(fps * 2), '-threads', '1', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', `out/${tag}-${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = from; i < to; i++) { const d = await p.evaluate((t) => window.shoot(t), i / fps); if (!ff.stdin.write(Buffer.from(d, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r)); if (i % (fps * 2) === 0) console.log(`${k}: ${Math.round(100 * (i - from) / (to - from))}% ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
  }));
  fs.writeFileSync(`out/${tag}.txt`, Array.from({ length: parts }, (_, k) => `file '${tag}-${k}.mp4'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', `out/${tag}.txt`, '-i', 'build/mix.m4a', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', a3]);
  console.log('done', N, 'frames', ((Date.now() - t0) / 1000).toFixed(0), 's', (fs.statSync(a3).size / 1e6).toFixed(1), 'MB');
})().catch((e) => { console.error(e.message); process.exit(1); });
