// Runs the photo reader (agents/read.js) off the main thread, so the page never freezes. Nothing is sent anywhere.
import * as ort from '../vendor/ort/ort.wasm.min.mjs';
import { nets, readPicture } from '../../agents/read.js';
const at = (p) => new URL(p, import.meta.url).href;
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { wasm: at('../vendor/ort/ort-wasm-simd-threaded.wasm'), mjs: at('../vendor/ort/ort-wasm-simd-threaded.mjs') };
let ready = null; const load = () => (ready ||= fetch(at('../vendor/ocr/letters.txt')).then((r) => r.text()).then((t) => nets(ort, at('../vendor/ocr/find.onnx'), at('../vendor/ocr/read.onnx'), t)));
load().catch(() => { ready = null; });
onmessage = async ({ data: { id, blob } }) => {
  const t = performance.now();
  try { const n = await load(), b = await createImageBitmap(blob, { imageOrientation: 'from-image' }), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d'); g.drawImage(b, 0, 0); postMessage({ id, ...(await readPicture(n, g.getImageData(0, 0, b.width, b.height))), ms: Math.round(performance.now() - t) }); }
  catch (e) { postMessage({ id, error: String(e.message || e) }); }
};
