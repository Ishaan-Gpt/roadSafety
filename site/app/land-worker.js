// Paints the land away from the page, one season at a time, so nothing on screen waits for a brush.
import { paint } from './land.js';
const make = (w, h) => new OffscreenCanvas(w, h);
self.onmessage = ({ data }) => {
  const { names, bare, ...o } = data; o.make = make;
  for (const name of names) {
    if (bare === name) { const b = make(Math.round(o.W * o.k), Math.round(o.H * o.k)); paint(b.getContext('2d'), Object.assign(o, { name, bare: true })); const bitmap = b.transferToImageBitmap(); self.postMessage({ name, bare: true, bitmap }, [bitmap]); o.bare = false; }
    const c = make(Math.round(o.W * o.k), Math.round(o.H * o.k)); paint(c.getContext('2d'), Object.assign(o, { name })); const bitmap = c.transferToImageBitmap(); self.postMessage({ name, bitmap }, [bitmap]);
  }
  self.postMessage({ done: true });
};
