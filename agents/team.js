// The agents. Each one has one job, wakes up only for its own kinds of event, and hands its result to the next as a new
// event. This file has no idea where it runs: a browser worker (site/desk/worker.js) and the server (server/team.mjs) both
// give it the crash records and a photo reader. No agent can accept a repair. That event only ever comes from a person.
import { accepted, append, broken, used } from '../engine/file.js';
import { clocks, isDark, opens } from '../engine/clock.js';
import { DAY, index } from '../engine/records.js';
import { WORKS, answersTo, check, codeFor, fingerprint, says } from '../engine/proof.js';
import { boardSays, skySays } from '../engine/look.js';
import { ROADS, darkAt } from '../engine/sun.js';

const iso = (t) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(t), kmOf = (km) => km.toFixed(2), cap = (s) => s[0].toUpperCase() + s.slice(1), and = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0] || '');
const PEOPLE = { pedestrian: 'walker', cyclist: 'cyclist', 'two-wheeler': 'two-wheeler rider' }, who = (r) => and([...new Set((r.users || []).filter((u) => PEOPLE[u]).map((u) => PEOPLE[u]))]) || 'person';
const works = (list) => and(list.map((k) => WORKS[k].toLowerCase()));

export const AGENTS = [
  { id: 'intake', name: 'Intake agent', kind: 'Rules', wakes: ['crash'], job: 'Reads each new police record and passes on the ones where a walker, cyclist or rider was killed or badly hurt.', never: 'Changes a police record' },
  { id: 'clock', name: 'Clock agent', kind: 'Rules', wakes: ['serious', 'day'], job: 'Starts a one-year clock at the place, starts it again after a new crash, and ends it after a quiet year.', never: 'Stops a clock because somebody asked' },
  { id: 'priority', name: 'Priority agent', kind: 'Statistics', wakes: ['opened', 'restarted'], job: 'Compares the place with plain luck and decides how urgent it is.', never: 'Hides a place that looks like luck' },
  { id: 'planner', name: 'Planner agent', kind: 'Rules', wakes: ['ranked'], job: 'Writes the work order: what has to be repaired, and whether the photo must be taken after dark.', never: 'Says a cause that is not in the record' },
  { id: 'proof', name: 'Proof agent', kind: 'Rules', wakes: ['proof'], job: 'Checks the time, the place and the work in a contractor’s proof against how people were hurt.', never: 'Accepts a repair' },
  { id: 'reader', name: 'Photo agent', kind: 'AI', wakes: ['proof-ok'], job: 'Two neural networks find the board in the photo and read the code on it. Then it checks if the sky fits the time.', never: 'Accepts or refuses. It only warns' },
  { id: 'follow', name: 'Follow-up agent', kind: 'Rules', wakes: ['day', 'accepted'], job: 'Asks for a new look after 3 and 12 months, and points out visits that are more than 15 days late.', never: 'Marks a check as done' },
  { id: 'audit', name: 'Audit agent', kind: 'Rules', wakes: ['written'], job: 'Checks the whole case file after every new entry, so a changed line is found at once.', never: 'Repairs a broken file quietly' },
];
/** Who hands work to whom. The dashboard draws these as wires, and Team.hop() counts each real hand-over. */
export const WIRES = ['police>intake', 'intake>clock', 'clock>priority', 'priority>planner', 'planner>contractor', 'contractor>proof', 'proof>contractor', 'proof>reader', 'reader>engineer', 'engineer>contractor', 'engineer>follow', 'follow>engineer', 'contractor>audit', 'proof>audit', 'engineer>audit'];
export const STAGES = [['visit', 'Needs a visit'], ['repair', 'Waiting for proof'], ['check', 'Agents checking'], ['engineer', 'With the engineer'], ['quiet', 'Quiet year'], ['closed', 'Closed']];

export class Team {
  /** road: one road from engine/records.js index(). read(key, code): looks at a demo photo and gives { words, sky, ms }. */
  constructor({ road, read, tell = () => {}, start, people = true, wait = () => null }) {
    Object.assign(this, { road, readPhoto: read, tell, people, wait, today: start, next: 0, queue: [], cases: new Map(), log: [], feed: [], n: 0, seq: 0, hops: [], wires: Object.fromEntries(WIRES.map((w) => [w, 0])), runs: Object.fromEntries(AGENTS.map((a) => [a.id, { done: 0, ms: 0, stopped: 0, last: null, busy: false }])) });
    this.end = road.list.at(-1).date;
  }
  say(agent, text, c = null, tone = '') { const x = { n: ++this.n, date: this.today, agent, text, case: c?.id || null, tone }; this.feed.push(x); if (this.feed.length > 1500) this.feed.splice(0, 500); if (c) { c.history.push(x); c.touched = this.n; } this.runs[agent] && (this.runs[agent].last = { text, date: this.today }); this.tell(); return x; }
  /** One piece of work goes along one wire. */
  hop(from, to, data, c = null) { this.wires[`${from}>${to}`]++; this.hops.push({ from, to, key: c?.key || null }); if (this.hops.length > 60) this.hops.shift(); if (this.runs[to]) this.runs[to].in = data; if (this.runs[from]) this.runs[from].out = data; }
  send(kind, data = {}) { this.queue.push({ kind, ...data }); }
  /** Work through the queue until nobody has anything left to do. An agent that fails is noted and the rest go on. */
  async work() {
    while (this.queue.length) {
      const e = this.queue.shift();
      for (const a of AGENTS) {
        if (!a.wakes.includes(e.kind)) continue; const r = this.runs[a.id], t = performance.now(); r.busy = true;
        try { await this[a.id](e); } catch (x) { r.stopped++; this.say(a.id, `Stopped with an error: ${x.message}. A person has to look.`, e.case, 'bad'); }
        r.busy = false; r.done++; r.ms += performance.now() - t; const pause = this.wait(a, e); if (pause) await pause;
      }
    }
  }
  /** One day passes: its crashes come in, then the made-up people do what they had planned. */
  async day() {
    if (this.today >= this.end) return false; this.today += DAY;
    while (this.next < this.road.list.length && this.road.list[this.next].date <= this.today) this.crash(this.road.list[this.next++]);
    this.send('day'); await this.work();
    if (this.people) await this.made();
    this.tell(); return true;
  }
  crash(r) { this.hop('police', 'intake', { record: r.id, km: kmOf(r.km), who: (r.users || []).join(', '), 'how bad': r.severity }); this.send('crash', { crash: r }); }
  /** A made-up crash, typed on the dashboard to see the agents react. It only exists in this visitor's replay. */
  async test({ km, who: u, severity, hour }) {
    if (!(km >= this.road.km[0] && km <= this.road.km[1]) || !PEOPLE[u] || !['fatal', 'serious'].includes(severity) || !(hour >= 0 && hour < 24)) return;
    const r = { id: `test ${this.tests = (this.tests || 0) + 1}`, test: true, road: this.road.road, km: Math.round(km * 100) / 100, date: this.today, hour: Math.floor(hour), severity, deaths: severity === 'fatal' ? 1 : 0, users: [u], how: u === 'pedestrian' ? 'pedestrian hit' : 'skidding' };
    const keep = this.road.km; [this.road] = index([...this.road.list, r], 250); this.road.km = keep; this.next++; this.crash(r); await this.work();
  }
  live() { return [...this.cases.values()].filter((c) => c.stage !== 'closed'); }

  // ---- the agents
  intake({ crash: r }) { if (!opens(r)) return; this.say('intake', `${cap(who(r))} ${r.severity === 'fatal' ? 'killed' : 'badly hurt'} at km ${kmOf(r.km)}${r.hour != null ? `, about ${says.clock(r.hour)}` : ''}. Record ${r.id}.`, null, r.severity === 'fatal' ? 'bad' : ''); this.hop('intake', 'clock', { record: r.id, km: kmOf(r.km), hurt: who(r), dark: isDark(r) ? 'yes' : 'no' }); this.send('serious', { crash: r }); }
  clock(e) {
    if (e.kind === 'day') { for (const c of this.live()) if (c.due < this.today) { c.stage = 'closed'; c.closed = this.today; this.say('clock', c.work ? 'A full year with nobody badly hurt. Closed.' : 'The year ran out with nobody hurt again, but no repair is on file. Closed.', c, c.work ? 'good' : ''); } return; }
    for (const k of clocks(this.road, this.today, accepted(this.log)).filter((x) => x.open && x.crashes.includes(e.crash))) {
      let c = this.cases.get(k.id); const again = !!c;
      if (!c) { c = { key: `AS-${++this.seq}`, id: k.id, km: k.at.km, opened: k.opened, history: [], proofs: [], plan: null, code: null, late: false, looks: [] }; this.cases.set(k.id, c); }
      const had = c.work; Object.assign(c, { stage: 'visit', due: k.due, light: k.light, deaths: k.deaths, crashes: k.crashes, work: null, code: null, looks: [], visitBy: this.today + 15 * DAY, late: false, clock: k });
      this.say('clock', again ? `Someone was hurt here again, so the year starts again${had ? ' and the case opens again' : ''}.` : 'New case. The one-year clock starts today.', c, again ? 'bad' : ''); this.hop('clock', 'priority', { case: c.key, crashes: c.crashes.length, deaths: c.deaths, 'clock ends': iso(c.due) }, c); this.send(again ? 'restarted' : 'opened', { case: c });
    }
  }
  priority({ case: c }) { c.urgency = c.light === 'steady' || c.deaths > 1 ? 'Urgent' : c.light === 'flashing' || c.deaths || c.crashes.length > 1 ? 'High' : 'Normal'; this.say('priority', { steady: 'This is hardly luck. Go here first.', flashing: 'More crashes than usual, but it may still be luck.', none: 'One place among many so far.' }[c.light] + ` Marked ${c.urgency.toLowerCase()}.`, c); this.hop('priority', 'planner', { case: c.key, light: { none: 'off', flashing: 'may be luck', steady: 'hardly luck' }[c.light], urgency: c.urgency }, c); this.send('ranked', { case: c }); }
  planner({ case: c }) {
    const need = new Map(); for (const r of c.crashes) { const a = answersTo(r), exact = a.filter((k) => k !== 'light'); for (const k of [...(exact.length ? exact.slice(0, 1) : []), ...(a.includes('light') ? ['light'] : []), ...(!exact.length && !a.includes('light') ? a.slice(0, 1) : [])]) need.set(k, [...(need.get(k) || []), r]); }
    c.plan = { works: [...need].map(([id, rs]) => ({ id, name: WORKS[id], for: rs.map((r) => `${who(r)}, ${iso(r.date)}`) })), dark: c.crashes.some(isDark) };
    this.say('planner', `Work order: ${works(c.plan.works.map((w) => w.id))}. ${c.plan.dark ? 'The photo must be taken after dark.' : 'A daytime photo is enough.'}`, c); this.hop('planner', 'contractor', { case: c.key, repair: works(c.plan.works.map((w) => w.id)), photo: c.plan.dark ? 'after dark' : 'any time' }, c);
  }
  async proof({ case: c, claim }) {
    const f = this.log.filter((x) => x.kind === 'finding' && x.data.km === c.km).at(-1), out = check({ km: c.km, work: claim.works, photo: { taken: claim.taken, print: claim.print, lat: claim.lat, lon: claim.lon } }, c.clock, { today: this.today, seen: used(this.log), site: f?.data.lat != null ? f.data : null, found: f?.date }), no = out.checks.filter((x) => x.ok === false), p = { date: this.today, demo: claim.demo, code: c.code, board: claim.board, works: claim.works, taken: claim.taken, print: claim.print, checks: out.checks, pass: out.pass, reader: null }; c.proofs.push(p); this.runs.proof.no = (this.runs.proof.no || 0) + (out.pass ? 0 : 1);
    if (!out.pass) { c.stage = 'repair'; this.say('proof', `Stopped the proof. ${no.map((x) => x.text).join(' ')}`, c, 'bad'); } else { c.stage = 'check'; this.say('proof', `Nothing wrong found in ${out.checks.filter((x) => x.ok).length} checks.`, c, 'good'); }
    await this.write('Contractor', out.pass ? 'claimed' : 'refused', c, { works: claim.works, done: claim.taken - (claim.taken % DAY), print: claim.print, taken: claim.taken, lat: claim.lat, lon: claim.lon, why: no.map((x) => x.text) }); this.hop('proof', out.pass ? 'reader' : 'contractor', out.pass ? { case: c.key, photo: says.taken(claim.taken), 'code to find': c.code } : { case: c.key, answer: 'not accepted', why: no.map((x) => x.text).join(' ') }, c); if (out.pass) this.send('proof-ok', { case: c, p });
  }
  async reader({ case: c, p }) {
    let r; try { r = await this.readPhoto(p.demo, p.board); } catch (x) { this.runs.reader.stopped++; p.reader = { state: 'none', sky: 'fits', saw: [], ms: 0 }; c.stage = 'engineer'; c.since = this.today; this.say('reader', `Could not look at the photo (${x.message}). Please read the board yourself.`, c, 'warn'); this.hop('reader', 'engineer', { case: c.key, read: 'nothing' }, c); return; }
    const b = boardSays(r.words, p.code), s = skySays(r.sky, darkAt(p.taken, this.road.road)); p.reader = { ...b, sky: s, saw: r.words.map((x) => x.text), ms: r.ms };
    c.stage = 'engineer'; c.since = this.today; this.say('reader', `${b.state === 'read' ? `The board says ${p.code}, the right code.` : b.state === 'none' ? `Could not find the code ${p.code}. Please read the board.` : `The board seems to say ${b.said}, not ${p.code}. Please look closely.`} ${s === 'fits' ? 'The sky fits the time.' : 'The sky does not fit the time on the photo.'}`, c, b.state === 'read' && s === 'fits' ? 'good' : 'warn'); this.hop('reader', 'engineer', { case: c.key, 'words seen': p.reader.saw.join(', '), code: b.state === 'read' ? 'right' : 'not right', sky: s === 'fits' ? 'fits the time' : 'does not fit' }, c);
  }
  follow(e) {
    if (e.kind === 'accepted') { this.say('follow', `Will ask for a new look on ${e.case.looks.map((l) => iso(l.due)).join(' and ')}.`, e.case); return; }
    for (const c of this.live()) { if (c.stage === 'visit' && !c.late && this.today > c.visitBy) { c.late = true; this.say('follow', 'No visit after 15 days. This one is late.', c, 'warn'); } for (const l of c.looks) if (!l.asked && this.today >= l.due) { l.asked = true; this.say('follow', `It is time for the ${l.months}-month look. Is the repair still working?`, c, 'warn'); this.hop('follow', 'engineer', { case: c.key, ask: `${l.months}-month look` }, c); } }
  }
  async audit({ case: c }) { const bad = await broken(this.log); if (bad) this.say('audit', `Entry ${bad} was changed after it was written.`, c, 'bad'); else this.runs.audit.out = { entries: this.log.length, changed: 0 }, this.runs.audit.last = { text: `${this.log.length} entries checked, none changed.`, date: this.today }; }
  async write(by, kind, c, data) { this.log = await append(this.log, { place: kmOf(c.km), by, kind, date: this.today, data: { km: c.km, ...data } }); this.hop(by === 'Engineer' ? 'engineer' : kind === 'finding' ? 'contractor' : 'proof', 'audit', { entry: this.log.length, case: c.key, wrote: kind }, c); this.send('written', { case: c }); return this.log.at(-1); }

  // ---- what people do. On the dashboard a visitor can do it; otherwise made-up people do.
  async visit(c) { if (c.stage !== 'visit') return; const e = await this.write('Contractor', 'finding', c, this.spot(c)); c.code = codeFor(e.print); c.stage = 'repair'; this.say('contractor', `Went to the place and wrote down what was wrong. The code for the photo is ${c.code}.`, c); await this.work(); }
  /** A made-up position inside the road's area: the records give kilometres, not coordinates. */
  spot(c, off = 0) { const b = ROADS[this.road.road].box; return { lat: (b[0] + b[1]) / 2 + (c.km % 1) / 1000 + off / 111320, lon: (b[2] + b[3]) / 2 }; }
  /** board: the code really written on the board in the photo. far: metres from the spot of the first visit. */
  async prove(c, demo, { board = c.code, far = 15 } = {}) { if (c.stage !== 'repair') return; const list = c.plan.works.map((w) => w.id); const taken = this.today - (this.today % DAY) + (demo === 'day' ? 14 * 60 + 10 : 19 * 60 + 45) * 60000; this.say('contractor', `Sent a photo taken at ${says.taken(taken)}, for ${works(list)}.`, c); this.hop('contractor', 'proof', { case: c.key, photo: says.taken(taken), repair: works(list) }, c); this.send('proof', { case: c, claim: { demo, board, ...this.spot(c, far), works: list, taken, print: await fingerprint(new TextEncoder().encode(`${demo} ${c.code} ${taken} ${c.proofs.length}`)) } }); await this.work(); }
  async decide(c, yes) { if (c.stage !== 'engineer') return; const p = c.proofs.at(-1), done = p.taken - (p.taken % DAY); await this.write('Engineer', yes ? 'accepted' : 'returned', c, { works: p.works, done, print: p.print }); if (yes) { c.stage = 'quiet'; c.work = { done, works: p.works }; c.due = done + 365 * DAY; c.looks = [{ months: 3, due: done + 91 * DAY }, { months: 12, due: done + 365 * DAY }]; this.say('engineer', 'Accepted the repair. The quiet year begins.', c, 'good'); this.hop('engineer', 'follow', { case: c.key, answer: 'accepted' }, c); this.send('accepted', { case: c }); } else { c.stage = 'repair'; this.say('engineer', p.board === p.code ? 'Sent it back for better proof.' : `Sent it back. The board says ${p.board}, and the code for this place is ${p.code}.`, c, 'warn'); this.hop('engineer', 'contractor', { case: c.key, answer: 'sent back' }, c); } await this.work(); }
  async looked(c) { const l = c.looks.find((x) => x.asked && !x.seen); if (!l) return; l.seen = this.today; await this.write('Engineer', 'held', c, { months: l.months }); this.say('engineer', `Looked again at ${l.months} months. Still working.`, c, 'good'); await this.work(); }
  /** Made-up people: one visit every third day, a photo twelve days later, a decision after two.
   * Some first photos are wrong on purpose: taken in daylight, far from the place, or with an older code on the board. The made-up engineer reads the board with their own eyes, so the AI does not decide even here. */
  async made() {
    const day = Math.floor(this.today / DAY), rank = { Urgent: 2, High: 1, Normal: 0 }, live = this.live(), due = (c, n) => day - Math.floor((c.history.at(-1)?.date ?? this.today) / DAY) >= n;
    if (day % 3 === 0) { const c = live.filter((x) => x.stage === 'visit').sort((a, b) => rank[b.urgency] - rank[a.urgency] || b.deaths - a.deaths)[0]; if (c) await this.visit(c); }
    const r = live.find((c) => c.stage === 'repair' && due(c, c.proofs.length ? 4 : 12)); if (r) { const first = !r.proofs.some((p) => p.code === r.code), slip = first ? ['day', 'code', 'day', 'none', 'far', 'none'][Number(r.key.slice(3)) % 6] : 'none', old = [...this.cases.values()].find((c) => c !== r && c.code)?.code; await this.prove(r, r.plan.dark && slip !== 'day' ? 'night' : 'day', { ...(slip === 'code' && old ? { board: old } : {}), ...(slip === 'far' ? { far: 1900 } : {}) }); }
    const w = live.find((c) => c.stage === 'engineer' && day - Math.floor(c.since / DAY) >= 2); if (w) await this.decide(w, w.proofs.at(-1).board === w.proofs.at(-1).code);
    const l = live.find((c) => c.looks.some((x) => x.asked && !x.seen && this.today - x.due >= 3 * DAY)); if (l) await this.looked(l);
  }

  view(since = 0) {
    const cases = [...this.cases.values()].filter((c) => c.touched > since || !since).map((c) => ({ key: c.key, id: c.id, km: c.km, stage: c.stage, urgency: c.urgency, light: c.light, deaths: c.deaths, opened: c.opened, due: c.due, late: c.late, code: c.code, plan: c.plan, looks: c.looks, touched: c.touched, crashes: c.crashes.map((r) => ({ id: r.id, date: r.date, hour: r.hour, severity: r.severity, who: who(r), how: r.how, dark: isDark(r) })), proofs: c.proofs, history: c.history }));
    return { n: this.n, today: this.today, end: this.end, road: this.road.road, km: this.road.km, people: this.people, entries: this.log.length, crashes: this.next, queue: this.queue.length, wires: { ...this.wires }, hops: this.hops.splice(0), cases, runs: structuredClone(this.runs), feed: this.feed.filter((x) => x.n > since).slice(-300) };
  }
}
