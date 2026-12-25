// Writes data/sample-register.csv: a real 40 km slice of the NH-2 records typed the way a police register is, plus six
// deliberately broken rows so anyone can watch the reader refuse them with a reason. Usage: node scripts/make_sample.mjs
import fs from 'node:fs';
import { iso } from '../engine/records.js';
const { records } = JSON.parse(fs.readFileSync(new URL('../data/nhai.json', import.meta.url)));
const SEV = { fatal: 'Fatal', serious: 'Grievous Injury', minor: 'Minor Injury', none: 'No Injury' };
const place = (km) => `${Math.floor(km)}+${String(Math.round((km % 1) * 1000)).padStart(3, '0')}`;
const day = (t) => iso(t).split('-').reverse().join('/');
const rows = records.filter((r) => r.km >= 481 && r.km <= 521.12).map((r) => [r.id, 'NH-2', place(r.km), day(r.date), r.hour == null ? '' : `${String(r.hour).padStart(2, '0')}:00`, SEV[r.severity], r.deaths, r.users.join(' and ') || 'not recorded', r.how, r.cause]);
rows.splice(12, 0, ['X1', 'NH-2', '', '03/03/2015', '10:00', 'Minor Injury', 0, 'car', 'rear-end', 'speeding']);
rows.splice(40, 0, ['X2', 'NH-2', '495+200', '31/02/2015', '11:00', 'Fatal', 1, 'pedestrian', 'hit pedestrian', 'speeding'], rows[39].slice());
rows.splice(90, 0, ['X3', 'NH-2', '499+000', '', '', 'Minor Injury', 0, 'two-wheeler', 'skidding', 'other'], ['X4', 'NH-2', '490+100', '12/06/2015', '20:00', 'unknown', 0, 'truck', 'rear-end', 'other'], rows[80].slice());
const q = (c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c);
fs.writeFileSync(new URL('../data/sample-register.csv', import.meta.url), [['FIR No', 'Highway', 'Chainage', 'Date of Accident', 'Time', 'Severity', 'Persons Killed', 'Vehicles and Persons Involved', 'Nature of Accident', 'Cause'], ...rows].map((r) => r.map(q).join(',')).join('\n') + '\n');
console.log(`${rows.length} rows written`);
