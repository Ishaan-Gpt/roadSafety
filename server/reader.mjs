// The photo reader on the server: the same networks and the same code as in the browser, started once and shared.
import fs from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import * as ort from '../site/vendor/ort/ort.wasm.min.mjs';
import decode from '../site/vendor/jpeg/decoder.js';
import { nets, readPicture } from '../agents/read.js';
import { board } from '../agents/board.js';
const at = (p) => new URL(`../${p}`, import.meta.url), file = (p) => fs.readFileSync(at(p));
let ready = null, turn = Promise.resolve();
const load = () => (ready ||= (async () => { ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = file('site/vendor/ort/ort-wasm-simd-threaded.wasm'); ort.env.wasm.wasmPaths = { mjs: at('site/vendor/ort/ort-wasm-simd-threaded.mjs').href }; return nets(ort, new Uint8Array(file('site/vendor/ocr/find.onnx')), new Uint8Array(file('site/vendor/ocr/read.onnx')), file('site/vendor/ocr/letters.txt').toString(), Number(process.env.AMBER_READ_SIDE) || 640); })());
const letters = JSON.parse(file('agents/letters.json')), demo = {}, picture = (bytes) => { const { data, width, height } = decode(bytes, { useTArray: true }); return { data, width, height }; };
/** One picture at a time, so that many visitors cannot make the server read twenty at once. */
export const read = (img) => { const job = turn.then(async () => { const t = performance.now(), out = await readPicture(await load(), img); return { ...out, ms: Math.round(performance.now() - t) }; }); turn = job.catch(() => {}); return job; };
export const readDemo = (key, code) => read(board(demo[key] ||= picture(file(`site/clock/demo-${key}.jpg`)), code, letters));
export const readJpeg = (bytes) => read(picture(bytes));
