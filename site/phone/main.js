// The phone page: the hour changes the answer, and the button puts the tool on the phone.
const $ = (id) => document.getElementById(id), body = document.body;
const hour = (h) => { body.dataset.hour = h; for (const b of document.querySelectorAll('.hour button')) b.setAttribute('aria-pressed', String(b.dataset.hour === h)); };
for (const b of document.querySelectorAll('.hour button')) b.onclick = () => { clearTimeout(turn); hour(b.dataset.hour); };
const turn = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : setTimeout(() => hour('night'), 5200); // shown once by itself, then it is yours

let ask = null; const put = $('put'), here = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const done = () => { put.hidden = true; $('open').hidden = false; };
if (here) done();
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; });
addEventListener('appinstalled', done);
put.onclick = async () => { if (ask) { ask.prompt(); const r = await ask.userChoice; ask = null; if (r.outcome === 'accepted') done(); } else $('how').scrollIntoView({ behavior: 'smooth' }); };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { $('ready').textContent = 'Saved on this device. It now opens without a signal too.'; }).catch(() => {});

if ('IntersectionObserver' in window) { const see = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); see.unobserve(e.target); } }, { rootMargin: '0px 0px -10% 0px' }); for (const e of document.querySelectorAll('.walk li, .put article, .later p')) { e.classList.add('soon'); see.observe(e); } }
