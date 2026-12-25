// Talks to the worker. Each long job gets its own worker, so it can be stopped by closing it.
export function run(job, args, onNote) {
  const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  let stop;
  const done = new Promise((ok, no) => {
    stop = () => { w.terminate(); no(new Error('stopped')); };
    w.onmessage = ({ data }) => { if (data.note) return onNote?.(data.note); w.terminate(); data.error ? no(new Error(data.error)) : ok(data.out); };
    w.onerror = (e) => { w.terminate(); no(new Error(e.message || 'The counting stopped unexpectedly.')); };
    w.postMessage({ id: 1, job, args });
  });
  done.stop = stop; done.catch(() => {});
  return done;
}
