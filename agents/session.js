// One visitor's replay: loads the road, runs quietly up to 1 July 2015, then plays day by day. The same in a browser and on the server.
import { Team } from './team.js';
import { index } from '../engine/records.js';
import { DAY } from '../engine/records.js';
const LIMITS = { nh2: ['NH-2 Barwa-Adda–Panagarh', [398.24, 521.12]], nh9: ['NH-9 Pune–Solapur', [144.4, 249]] }, START = { nh2: Date.UTC(2015, 6, 1), nh9: Date.UTC(2015, 6, 1) };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function session({ records, read, send }) {
  let team = null, sent = 0, playing = false, speed = 2, gone = false, busy = Promise.resolve(), timer = null, last = 0;
  const show = () => { if (gone || !team) return; const v = team.view(sent); sent = v.n; last = Date.now(); send({ ...v, playing, speed }); };
  const soon = () => { if (timer || gone) return; timer = setTimeout(() => { timer = null; show(); }, Math.max(0, 200 - (Date.now() - last))); };
  const open = async (k) => { const [name, km] = LIMITS[k] || LIMITS.nh2, [road] = index(records.filter((r) => r.road === name && r.km >= km[0] && r.km <= km[1]), 250); road.km = km; const t = new Team({ road, read, start: road.list[0].date - DAY, people: false }); while (t.today < (START[k] || START.nh2) - DAY && !gone) { for (let i = 0; i < 20 && t.today < START.nh2 - DAY; i++) await t.day(); await sleep(0); } t.people = true; t.tell = soon; team = t; sent = 0; show(); };
  const loop = async () => { while (playing && !gone) { const t = Date.now(); await act(() => team.day()).then((more) => { if (more === false) playing = false; }); await sleep(Math.max(0, 1000 / speed - (Date.now() - t))); } show(); };
  // one thing at a time, so a click cannot land in the middle of a day
  const act = (f) => { const p = busy.then(() => (gone ? null : f())); busy = p.catch(() => {}); return p; };
  const find = (id) => team?.cases.get(id);
  return {
    async do(m) {
      if (m.do === 'open') { playing = false; await act(() => open(m.road)); return; }
      if (!team) return;
      if (m.do === 'play') { if (!playing) { playing = true; loop(); } } else if (m.do === 'pause') playing = false; else if (m.do === 'speed') speed = [1, 2, 8].includes(m.speed) ? m.speed : 2; else if (m.do === 'day') await act(() => team.day()); else if (m.do === 'people') team.people = !!m.on; else if (m.do === 'test') await act(() => team.test({ km: Number(m.km), who: m.who, severity: m.severity, hour: Number(m.hour) }));
      else { const c = find(m.case); if (c) await act(() => ({ visit: () => team.visit(c), noon: () => team.prove(c, 'day'), night: () => team.prove(c, 'night'), wrong: () => team.prove(c, 'night', { board: 'K7RP' }), accept: () => team.decide(c, true), return: () => team.decide(c, false), looked: () => team.looked(c) })[m.do]?.()); }
      show();
    },
    stop() { gone = true; playing = false; clearTimeout(timer); },
  };
}
