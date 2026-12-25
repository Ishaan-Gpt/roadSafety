// The painted tailboard of the lorry: node tools/tail.mjs  ->  build/tail.png
import fs from 'fs';
import { launch } from './chrome.mjs';
import { serve } from './serve.mjs';
const s = await serve(), b = await launch(), p = await b.newPage();
await p.goto(s.url + '/preview.html?cap=1'); await p.waitForFunction('window.READY');
const d = await p.evaluate(async () => {
  await document.fonts.load('400 40px "Yatra One"', 'A');
  const c = document.createElement('canvas'), W = (c.width = 1210), H = (c.height = 1000), g = c.getContext('2d');
  g.fillStyle = '#c8871a'; g.fillRect(0, 0, W, H); g.fillStyle = '#7a261b'; g.fillRect(0, 0, W, 130); g.fillRect(0, H - 150, W, 150); g.fillStyle = '#1d5447'; g.fillRect(40, 175, W - 80, H - 370);
  g.strokeStyle = '#ecd9a0'; g.lineWidth = 10; g.strokeRect(62, 197, W - 124, H - 414);
  g.textAlign = 'center'; g.fillStyle = '#f0e2b4'; g.font = '400 172px "Yatra One"'; g.fillText('HORN', W / 2, 400); g.fillText('PLEASE', W / 2, 580); g.font = '400 74px "Yatra One"'; g.fillStyle = '#f2c230'; g.fillText('USE DIPPER AT NIGHT', W / 2, 720);
  const lotus = (x, y, r) => { for (let i = -3; i <= 3; i++) { g.save(); g.translate(x, y); g.rotate(i * 0.42); g.fillStyle = i % 2 ? '#e7a7a0' : '#d9695d'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-r * 0.34, -r * 0.6, 0, -r); g.quadraticCurveTo(r * 0.34, -r * 0.6, 0, 0); g.fill(); g.restore(); } };
  lotus(150, 108, 88); lotus(W - 150, 108, 88); lotus(W / 2, 112, 96);
  for (let i = 0; i < 17; i++) { g.fillStyle = i % 2 ? '#f0e2b4' : '#f2c230'; g.beginPath(); g.moveTo(i * 71, H - 150); g.lineTo(i * 71 + 71, H - 150); g.lineTo(i * 71 + 35, H - 95); g.fill(); }
  g.fillStyle = '#f0e2b4'; g.font = '400 62px "Yatra One"'; g.fillText('GOODS CARRIER', W / 2, H - 30);
  g.fillStyle = 'rgba(20,16,12,.55)'; for (const x of [0, W / 2 - 4, W - 8]) g.fillRect(x, 0, 8, H);
  return c.toDataURL('image/png').split(',')[1];
});
fs.writeFileSync('build/tail.png', Buffer.from(d, 'base64')); await b.close(); s.close();
