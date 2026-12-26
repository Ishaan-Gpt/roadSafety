// The agents. Each one has one job, wakes up only for its own kinds of event, and hands its result to the next as a new
// event. This file has no idea where it runs: a browser worker (site/desk/worker.js) and the server (server/team.mjs) both
// give it the crash records and a photo reader. No agent can accept a repair. That event only ever comes from a person.
import { accepted, append, broken, used } from '../engine/file.js';
import { clocks, isDark, opens } from '../engine/clock.js';
import { DAY } from '../engine/records.js';
import { WORKS, answersTo, check, codeFor, fingerprint, says } from '../engine/proof.js';
import { boardSays, skySays } from '../engine/look.js';
import { darkAt } from '../engine/sun.js';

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
export const STAGES = [['visit', 'Needs a visit'], ['repair', 'Waiting for proof'], ['check', 'Agents checking'], ['engineer', 'With the engineer'], ['quiet', 'Quiet year'], ['closed', 'Closed']];

export class Team {
  /** road: one road from engine/records.js index(). read(key, code): looks at a demo photo and gives { words, sky, ms }. */
  constructor({ road, read, tell = () => {}, start, people = true, wait = () => null }) {
    Object.assign(this, { road, readPhoto: read, tell, people, wait, today: start, next: 0, queue: [], cases: new Map(), log: [], feed: [], n: 0, seq: 0, plans: [], runs: Object.fromEntries(AGENTS.map((a) => [a.id, { done: 0, ms: 0, stopped: 0, last: null, busy: false }])) });
    this.end = road.list.at(-1).date;
  }
  say(agent, text, c = null, tone = '') { const x = { n: ++this.n, date: this.today, agent, text, case: c?.id || null, tone }; this.feed.push(x); if (this.feed.length > 1500) this.feed.splice(0, 500); if (c) { c.history.push(x); c.touched = this.n; } this.runs[agent] && (this.runs[agent].last = { text, date: this.today }); this.tell(); return x; }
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
    while (this.next < this.road.list.length && this.road.list[this.next].date <= this.today) this.send('crash', { crash: this.road.list[this.next++] });
    this.send('day'); await this.work();
    if (this.people) await this.made();
    this.tell(); return true;
  }
  live() { return [...this.cases.values()].filter((c) => c.stage !== 'closed'); }

  // ---- the agents
  intake({ crash: r }) { if (!opens(r)) return; this.say('intake', `${cap(who(r))} ${r.severity === 'fatal' ? 'killed' : 'badly hurt'} at km ${kmOf(r.km)}${r.hour != null ? `, about ${says.clock(r.hour)}` : ''}. Record ${r.id}.`, null, r.severity === 'fatal' ? 'bad' : ''); this.send('serious', { crash: r }); }
  clock(e) {
    if (e.kind === 'day') { for (const c of this.live()) if (c.due < this.today) { c.stage = 'closed'; c.closed = this.today; this.say('clock', c.work ? 'A full year with nobody badly hurt. Closed.' : 'The year ran out with nobody hurt again, but no repair is on file. Closed.', c, c.work ? 'good' : ''); } return; }
    for (const k of clocks(this.road, this.today, accepted(this.log)).filter((x) => x.open && x.crashes.includes(e.crash))) {
      let c = this.cases.get(k.id); const again = !!c;
      if (!c) { c = { key: `AS-${++this.seq}`, id: k.id, km: k.at.km, opened: k.opened, history: [], proofs: [], plan: null, code: null, late: false, looks: [] }; this.cases.set(k.id, c); }
      const had = c.work; Object.assign(c, { stage: 'visit', due: k.due, light: k.light, deaths: k.deaths, crashes: k.crashes, work: null, code: null, looks: [], visitBy: this.today + 15 * DAY, late: false, clock: k });
      this.say('clock', again ? `Someone was hurt here again, so the year starts again${had ? ' and the case opens again' : ''}.` : 'New case. The one-year clock starts today.', c, again ? 'bad' : ''); this.send(again ? 'restarted' : 'opened', { case: c });
    }
  }
  priority({ case: c }) { c.urgency = c.light === 'steady' || c.deaths > 1 ? 'Urgent' : c.light === 'flashing' || c.deaths || c.crashes.length > 1 ? 'High' : 'Normal'; this.say('priority', { steady: 'This is hardly luck. Go here first.', flashing: 'More crashes than usual, but it may still be luck.', none: 'One place among many so far.' }[c.light] + ` Marked ${c.urgency.toLowerCase()}.`, c); this.send('ranked', { case: c }); }
  planner({ case: c }) {
    const need = new Map(); for (const r of c.crashes) { const a = answersTo(r), exact = a.filter((k) => k !== 'light'); for (const k of [...(exact.length ? exact.slice(0, 1) : []), ...(a.includes('light') ? ['light'] : []), ...(!exact.length && !a.includes('light') ? a.slice(0, 1) : [])]) need.set(k, [...(need.get(k) || []), r]); }
    c.plan = { works: [...need].map(([id, rs]) => ({ id, name: WORKS[id], for: rs.map((r) => `${who(r)}, ${iso(r.date)}`) })), dark: c.crashes.some(isDark) };
    this.say('planner', `Work order: ${works(c.plan.works.map((w) => w.id))}. ${c.plan.dark ? 'The photo must be taken after dark.' : 'A daytime photo is enough.'}`, c);
  }
  async proof({ case: c, claim }) {
    const f = this.log.filter((x) => x.kind === 'finding' && x.data.km === c.km).at(-1), out = check({ km: c.km, work: claim.works, photo: { taken: claim.taken, print: claim.print, lat: null, lon: null } }, c.clock, { today: this.today, seen: used(this.log), found: f?.date }), no = out.checks.filter((x) => x.ok === false), p = { date: this.today, demo: claim.demo, code: c.code, works: claim.works, taken: claim.taken, print: claim.print, checks: out.checks, pass: out.pass, reader: null }; c.proofs.push(p); this.runs.proof.no = (this.runs.proof.no || 0) + (out.pass ? 0 : 1);
    if (!out.pass) { c.stage = 'repair'; this.say('proof', `Stopped the proof. ${no.map((x) => x.text).join(' ')}`, c, 'bad'); } else { c.stage = 'check'; this.say('proof', `Nothing wrong found in ${out.checks.filter((x) => x.ok).length} checks.`, c, 'good'); }
    await this.write('Contractor', out.pass ? 'claimed' : 'refused', c, { works: claim.works, done: claim.taken - (claim.taken % DAY), print: claim.print, taken: claim.taken, unplaced: true, why: no.map((x) => x.text) }); if (out.pass) this.send('proof-ok', { case: c, p });
  }
  async reader({ case: c, p }) {
    let r; try { r = await this.readPhoto(p.demo, p.code); } catch (x) { this.runs.reader.stopped++; p.reader = { state: 'none', sky: 'fits', saw: [], ms: 0 }; c.stage = 'engineer'; c.since = this.today; this.say('reader', `Could not look at the photo (${x.message}). Please read the board yourself.`, c, 'warn'); return; }
    const b = boardSays(r.words, p.code), s = skySays(r.sky, darkAt(p.taken, this.road.road)); p.reader = { ...b, sky: s, saw: r.words.map((x) => x.text), ms: r.ms };
    c.stage = 'engineer'; c.since = this.today; this.say('reader', `${b.state === 'read' ? `The board says ${p.code}, the right code.` : b.state === 'none' ? `Could not find the code ${p.code}. Please read the board.` : `The board seems to say ${b.said}, not ${p.code}. Please look closely.`} ${s === 'fits' ? 'The sky fits the time.' : 'The sky does not fit the time on the photo.'}`, c, b.state === 'read' && s === 'fits' ? 'good' : 'warn');
  }
  follow(e) {
    if (e.kind === 'accepted') { this.say('follow', `Will ask for a new look on ${e.case.looks.map((l) => iso(l.due)).join(' and ')}.`, e.case); return; }
    for (const c of this.live()) { if (c.stage === 'visit' && !c.late && this.today > c.visitBy) { c.late = true; this.say('follow', 'No visit after 15 days. This one is late.', c, 'warn'); } for (const l of c.looks) if (!l.asked && this.today >= l.due) { l.asked = true; this.say('follow', `It is time for the ${l.months}-month look. Is the repair still working?`, c, 'warn'); } }
  }
  async audit({ case: c }) { const bad = await broken(this.log); if (bad) this.say('audit', `Entry ${bad} was changed after it was written.`, c, 'bad'); else this.runs.audit.last = { text: `${this.log.length} entries checked, none changed.`, date: this.today }; }
  async write(by, kind, c, data) { this.log = await append(this.log, { place: kmOf(c.km), by, kind, date: this.today, data: { km: c.km, ...data } }); this.send('written', { case: c }); return this.log.at(-1); }

  // ---- what people do. On the dashboard a visitor can do it; otherwise made-up people do.
  async visit(c) { if (c.stage !== 'visit') return; const e = await this.write('Contractor', 'finding', c, {}); c.code = codeFor(e.print); c.stage = 'repair'; this.say('contractor', `Went to the place and wrote down what was wrong. The code for the photo is ${c.code}.`, c); await this.work(); }
  async prove(c, demo, list = c.plan.works.map((w) => w.id)) { if (c.stage !== 'repair') return; const taken = this.today - (this.today % DAY) + (demo === 'day' ? 14 * 60 + 10 : 19 * 60 + 45) * 60000; this.say('contractor', `Sent a photo taken at ${says.taken(taken)}, for ${works(list)}.`, c); this.send('proof', { case: c, claim: { demo, works: list, taken, print: await fingerprint(new TextEncoder().encode(`${demo} ${c.code} ${taken} ${c.proofs.length}`)) } }); await this.work(); }
  async decide(c, yes) { if (c.stage !== 'engineer') return; const p = c.proofs.at(-1), done = p.taken - (p.taken % DAY); await this.write('Engineer', yes ? 'accepted' : 'returned', c, { works: p.works, done, print: p.print }); if (yes) { c.stage = 'quiet'; c.work = { done, works: p.works }; c.due = done + 365 * DAY; c.looks = [{ months: 3, due: done + 91 * DAY }, { months: 12, due: done + 365 * DAY }]; this.say('engineer', 'Accepted the repair. The quiet year begins.', c, 'good'); this.send('accepted', { case: c }); } else { c.stage = 'repair'; this.say('engineer', 'Sent it back for better proof.', c, 'warn'); } await this.work(); }
  async looked(c) { const l = c.looks.find((x) => x.asked && !x.seen); if (!l) return; l.seen = this.today; await this.write('Engineer', 'held', c, { months: l.months }); this.say('engineer', `Looked again at ${l.months} months. Still working.`, c, 'good'); await this.work(); }
  /** Made-up people: one visit every third day, a photo twelve days later (every other first photo is taken in daylight), a decision after two. */
  async made() {
    const day = Math.floor(this.today / DAY), rank = { Urgent: 2, High: 1, Normal: 0 }, live = this.live(), due = (c, n) => day - Math.floor((c.history.at(-1)?.date ?? this.today) / DAY) >= n;
    if (day % 3 === 0) { const c = live.filter((x) => x.stage === 'visit').sort((a, b) => rank[b.urgency] - rank[a.urgency] || b.deaths - a.deaths)[0]; if (c) await this.visit(c); }
    const r = live.find((c) => c.stage === 'repair' && due(c, c.proofs.length ? 4 : 12)); if (r) { const first = !r.proofs.some((p) => p.code === r.code), hasty = first && Number(r.key.slice(3)) % 2 === 1; await this.prove(r, r.plan.dark && !hasty ? 'night' : 'day'); }
    const w = live.find((c) => c.stage === 'engineer' && day - Math.floor(c.since / DAY) >= 2); if (w) await this.decide(w, w.proofs.at(-1).reader?.state === 'read');
    const l = live.find((c) => c.looks.some((x) => x.asked && !x.seen && this.today - x.due >= 3 * DAY)); if (l) await this.looked(l);
  }

  view(since = 0) {
    const cases = [...this.cases.values()].filter((c) => c.touched > since || !since).map((c) => ({ key: c.key, id: c.id, km: c.km, stage: c.stage, urgency: c.urgency, light: c.light, deaths: c.deaths, opened: c.opened, due: c.due, late: c.late, code: c.code, plan: c.plan, looks: c.looks, touched: c.touched, crashes: c.crashes.map((r) => ({ id: r.id, date: r.date, hour: r.hour, severity: r.severity, who: who(r), how: r.how, dark: isDark(r) })), proofs: c.proofs, history: c.history }));
    return { n: this.n, today: this.today, end: this.end, road: this.road.road, km: this.road.km, people: this.people, entries: this.log.length, crashes: this.next, queue: this.queue.length, cases, runs: structuredClone(this.runs), feed: this.feed.filter((x) => x.n > since).slice(-300) };
  }
}
