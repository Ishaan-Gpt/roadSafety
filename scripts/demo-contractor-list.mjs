// A made-up contractor's list for the demo: the real NH-2 records to 14 August 2015 with some crashes left out on purpose.
import fs from 'node:fs';
import { opens } from '../engine/clock.js';
import { iso } from '../engine/records.js';
const all = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url))).records.filter((r) => r.road.startsWith('NH-2') && r.km >= 398.24 && r.km <= 521.12 && r.date <= Date.UTC(2015, 7, 14)).sort((a, b) => a.date - b.date);
let n = 0; const kept = all.filter((r) => !(opens(r) && (r.id === 291 || ++n % 14 === 0)));
fs.writeFileSync(new URL('../data/demo-contractor-list.csv', import.meta.url), ['Highway,Chainage,Date,Time,Severity,Killed,Persons involved', ...kept.map((r) => ['NH-2 Barwa-Adda–Panagarh', `${Math.floor(r.km)}+${String(Math.round((r.km % 1) * 1000)).padStart(3, '0')}`, iso(r.date).split('-').reverse().join('/'), `${String(r.hour ?? 0).padStart(2, '0')}:00`, { fatal: 'Fatal', serious: 'Grievous', minor: 'Minor', none: 'No injury' }[r.severity], r.deaths, r.users.join(' and ')].join(','))].join('\n') + '\n');
console.log(all.length, 'on record,', kept.length, 'kept');
