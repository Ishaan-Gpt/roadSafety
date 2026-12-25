// Exact frames, H.264 in the page, then the sound: node tools/export.mjs out/film.mp4 [from] [to]
// Only after the owner has watched the preview and said yes. HEIGHT=1080 for 1080p.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { film, num } from './browser.mjs';
const [, , out = 'out/film.mp4', from, to] = process.argv;
const H = num(process.env.HEIGHT, 720),
  W = Math.round((H * 16) / 9 / 2) * 2,
  FPS = num(process.env.FPS, 30),
  a = num(from, 0);
fs.mkdirSync(path.dirname(out), { recursive: true });
const raw = out.replace(/\.mp4$/, '.h264'),
  fd = fs.openSync(raw, 'w');
const { p, done } = await film({ w: W, h: H, q: `cap=1&rs=${H / 1080}` });
const z = Math.min(num(to, 1e9), await p.evaluate(() => TL.total)),
  n0 = Math.round(a * FPS),
  n1 = Math.floor(z * FPS);
await p.exposeFunction('sink', (s) => void fs.writeSync(fd, Buffer.from(s, 'base64')));
await p.exposeFunction('say', (s) => console.log(s));
const t0 = Date.now();
const r = await p.evaluate(
  async (n0, n1, FPS, W, H) => {
    const c = new OffscreenCanvas(W, H),
      x = c.getContext('2d', { alpha: false }),
      gl = document.getElementById('gl'),
      hud = document.getElementById('hud');
    x.imageSmoothingQuality = 'high';
    let q = Promise.resolve(),
      err = null;
    const enc = new VideoEncoder({
      output: (ch) => {
        const u = new Uint8Array(ch.byteLength);
        ch.copyTo(u);
        q = q.then(() => {
          let s = '';
          for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
          return sink(btoa(s));
        });
      },
      error: (e) => (err = e.message),
    });
    const cfg = {
      codec: H > 720 ? 'avc1.640032' : 'avc1.640020',
      width: W,
      height: H,
      bitrate: H > 720 ? 20e6 : 12e6,
      framerate: FPS,
      avc: { format: 'annexb' },
      latencyMode: 'quality',
      hardwareAcceleration: 'prefer-software',
    };
    if (!(await VideoEncoder.isConfigSupported(cfg)).supported) return 'this Chrome cannot encode ' + cfg.codec;
    enc.configure(cfg);
    F.frame(n0 / FPS);
    for (let i = n0; i < n1; i++) {
      F.frame(i / FPS);
      x.drawImage(gl, 0, 0, W, H);
      x.drawImage(hud, 0, 0, W, H);
      const f = new VideoFrame(c, { timestamp: Math.round(((i - n0) * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      enc.encode(f, { keyFrame: (i - n0) % 60 === 0 });
      f.close();
      while (enc.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 2));
      if (err) return err;
      if ((i - n0) % 600 === 599) await say(`${i - n0 + 1}/${n1 - n0}`);
    }
    await enc.flush();
    await q;
    return err || 'ok';
  },
  n0,
  n1,
  FPS,
  W,
  H,
);
fs.closeSync(fd);
await done();
if (r !== 'ok') (console.log('FAILED', r), process.exit(1));
execFileSync('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-r',
  String(FPS),
  '-i',
  raw,
  '-ss',
  String(n0 / FPS),
  '-t',
  String((n1 - n0) / FPS),
  '-i',
  'build/mix.m4a',
  '-map',
  '0:v',
  '-map',
  '1:a',
  '-c:v',
  'copy',
  '-c:a',
  'aac',
  '-b:a',
  '256k',
  '-movflags',
  '+faststart',
  out,
]);
fs.unlinkSync(raw);
const [frames, dur] = execFileSync(
  'ffprobe',
  [
    '-v',
    'error',
    '-select_streams',
    'v',
    '-count_packets',
    '-show_entries',
    'stream=nb_read_packets,duration',
    '-of',
    'csv=p=0',
    out,
  ],
  { encoding: 'utf8' },
)
  .trim()
  .split(',')
  .reverse();
console.log(
  `${out}: ${W}x${H}, ${frames} frames, ${(+dur).toFixed(1)} s, ${(fs.statSync(out).size / 1e6).toFixed(0)} MB, ${((Date.now() - t0) / (n1 - n0)).toFixed(0)} ms a frame`,
);
if (+frames !== n1 - n0) (console.log(`FAILED: expected ${n1 - n0} frames`), process.exit(1));
