// The pipeline as boxes and wires. The wires and the dots come from the hand-overs the agents report (Team.hop), nothing is staged.
import { AGENTS, WIRES } from '../../agents/team.js';
import { calm, h, num, s } from '../app/util.js';
const W = 1180, H = 540, BW = 176, BH = 82, AT = { police: [14, 34], intake: [258, 34], clock: [502, 34], priority: [746, 34], planner: [990, 34], follow: [14, 236], engineer: [258, 236], reader: [502, 236], proof: [746, 236], contractor: [990, 236], audit: [624, 432] };
const PEOPLE = { police: ['Police crash list', 'Real records', 'Sends each new crash to the intake agent. Nobody here can change a record.'], contractor: ['Contractor', 'Person (made up)', 'Goes to the place, repairs it and sends a photo as proof.'], engineer: ['Engineer', 'Person (made up)', 'The only one who can accept a repair. Open a case to decide it yourself.'] };
const WAKES = { intake: 'A new police record', clock: 'A serious crash, and every new day', priority: 'A clock starts or starts again', planner: 'A place has been ranked', proof: 'The contractor sends a photo', reader: 'The proof agent found nothing wrong', follow: 'A repair is accepted, and every new day', audit: 'Anything is written in the case file' };
const mid = (k) => [AT[k][0] + BW / 2, AT[k][1] + BH / 2], right = (a, b, d = 0) => `M${AT[a][0] + BW} ${mid(a)[1] + d}H${AT[b][0] - 7}`, left = (a, b, d = 0) => `M${AT[a][0]} ${mid(a)[1] + d}H${AT[b][0] + BW + 7}`;
const PATH = { 'police>intake': right('police', 'intake'), 'intake>clock': right('intake', 'clock'), 'clock>priority': right('clock', 'priority'), 'priority>planner': right('priority', 'planner'), 'planner>contractor': `M1090 116V229`, 'contractor>proof': left('contractor', 'proof', -14), 'proof>contractor': right('proof', 'contractor', 16), 'proof>reader': left('proof', 'reader'), 'reader>engineer': left('reader', 'engineer'), 'engineer>contractor': 'M346 236V190Q346 176 360 176H1016Q1030 176 1030 190V229', 'engineer>follow': left('engineer', 'follow', -14), 'follow>engineer': right('follow', 'engineer', 16), 'contractor>audit': 'M1078 318V459Q1078 473 1064 473H807', 'proof>audit': 'M834 318V360Q834 374 820 374H726Q712 374 712 388V425', 'engineer>audit': 'M346 318V459Q346 473 360 473H617' };
const BACK = new Set(['proof>contractor', 'engineer>contractor']);
export function nodes({ show }) {
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' }), wire = {}, box = {}, count = {}, dots = []; let pick = 'reader', st = null, m0 = null, going = false;
  const defs = s('defs'); for (const [id, c] of [['a', '#9aa69f'], ['b', '#c0584f']]) defs.append(s('marker', { id: `tip-${id}`, viewBox: '0 0 8 8', refX: 4, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0 0L8 4L0 8Z', fill: c }))); svg.append(defs);
  for (const w of WIRES) { wire[w] = s('path', { d: PATH[w], class: BACK.has(w) ? 'wire back' : 'wire', 'marker-end': `url(#tip-${BACK.has(w) ? 'b' : 'a'})` }); svg.append(wire[w]); }
  const layer = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'dots', 'aria-hidden': 'true' }), canvas = h('div.canvas', { style: `width:${W}px;height:${H}px` }, svg), side = h('aside.node-info', { 'aria-live': 'off' });
  for (const k of Object.keys(AT)) { const a = AGENTS.find((x) => x.id === k), [x, y] = AT[k]; count[k] = h('small', ''); box[k] = h('button.node', { type: 'button', 'data-node': k, style: `left:${x}px;top:${y}px;width:${BW}px;height:${BH}px`, 'data-kind': a ? a.kind : 'person', onclick: () => { pick = k; info(); } }, h('b', a ? a.name : PEOPLE[k][0]), h('span', a ? a.kind : PEOPLE[k][1]), count[k]); canvas.append(box[k]); }
  canvas.append(layer); const scroll = h('div.scroll', canvas), el = h('section.card.graph', scroll, side); new ResizeObserver(() => { canvas.style.zoom = Math.max(0.72, Math.min(1, scroll.clientWidth / W)); }).observe(scroll);
  const list = (o) => (o ? h('dl', Object.entries(o).map(([k, v]) => [h('dt', k), h('dd', String(v))])) : h('p', 'Nothing yet.'));
  function info() {
    for (const k in box) box[k].setAttribute('aria-pressed', k === pick); const a = AGENTS.find((x) => x.id === pick), r = st?.runs[pick], last = (st?.feed || []).filter((x) => x.agent === pick).slice(-3).reverse(), key = (x) => st.cases.get(x.case)?.key;
    side.replaceChildren(h('h2', a ? a.name : PEOPLE[pick][0]), h('p', a ? a.job : PEOPLE[pick][2]), ...(a ? [h('h3', 'Wakes up when'), h('p', `${WAKES[pick]}.`), h('h3', 'Last came in'), list(r?.in), h('h3', 'Last went out'), list(r?.out)] : []), h('h3', 'Latest'), h('ul', last.length ? last.map((x) => h('li', key(x) ? h('button', { type: 'button', onclick: () => show(key(x)) }, key(x)) : null, ` ${x.text}`)) : h('li', pick === 'police' ? `${num(st?.crashes || 0)} records so far.` : 'Nothing yet.')));
  }
  function lit(k) { const b = box[k]; b.setAttribute('data-on', ''); clearTimeout(b.off); b.off = setTimeout(() => b.removeAttribute('data-on'), 650); }
  function move() {
    const t = performance.now(); for (let i = dots.length; i--;) { const d = dots[i], p = (t - d.t) / 750; if (p < 0) continue; if (p >= 1) { d.g?.remove(); lit(d.to); dots.splice(i, 1); continue; }
      if (!d.g) { d.len = d.path.getTotalLength(); d.g = s('g', { class: d.back ? 'dot back' : 'dot' }, s('circle', { r: 6 })); if (d.key) { const x = s('text', { y: -11, 'text-anchor': 'middle' }); x.textContent = d.key; d.g.append(x); } layer.append(d.g); lit(d.from); } const q = d.path.getPointAtLength(d.len * (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2)); d.g.setAttribute('transform', `translate(${q.x} ${q.y})`); }
    if (dots.length) requestAnimationFrame(move); else going = false;
  }
  return { el, take(m, state) {
    st = state; const l = [...st.cases.values()], n = (...k) => l.filter((c) => k.includes(c.stage)).length;
    for (const a of AGENTS) count[a.id].textContent = `${num(m.runs[a.id].done)} runs`; count.police.textContent = `${num(m.crashes)} records`; count.contractor.textContent = `${num(n('visit', 'repair'))} cases waiting`; count.engineer.textContent = `${num(n('engineer'))} to decide`;
    if (el.isConnected && !document.hidden && m0 === m.road) { const after = {}, now = performance.now(); let i = 0; for (const x of m.hops.slice(-26)) { if (calm.matches) { lit(x.to); continue; } if (dots.length > 34) break; const w = `${x.from}>${x.to}`, k = x.key || 'new', start = Math.max(after[k] || after.new || 0, now + (x.key ? 0 : i++ * 90)); after[k] = start + 420; dots.push({ ...x, t: start, path: wire[w], back: BACK.has(w) }); } if (!going && dots.length) { going = true; requestAnimationFrame(move); } }
    m0 = m.road; if (el.isConnected || !side.childElementCount) info();
  } };
}
