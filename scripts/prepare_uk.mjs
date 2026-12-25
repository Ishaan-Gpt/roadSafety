// Turn the UK government's open crash files into Amber Spot records. Usage: node scripts/prepare_uk.mjs <collision.csv> <casualty.csv> [urban|b]
// Source: Road Safety Data, last five years, Department for Transport, Open Government Licence v3.0 (data.dft.gov.uk).
// Scope fixed in docs/protocol.md before the run: rural A roads, one "road" per road number and local authority.
import fs from 'node:fs';
import readline from 'node:readline';
const [collisions, casualties, area = 'rural'] = process.argv.slice(2);
async function* rows(file) {
  let head = null;
  for await (const line of readline.createInterface({ input: fs.createReadStream(file) })) {
    const c = line.split(',');
    if (!head) { head = Object.fromEntries(c.map((h, i) => [h, i])); continue; }
    yield (k) => c[head[k]];
  }
}
const who = new Map();
const KIND = { 0: 'pedestrian', 1: 'cyclist', 2: 'two-wheeler', 3: 'two-wheeler', 4: 'two-wheeler', 5: 'two-wheeler', 23: 'two-wheeler', 97: 'two-wheeler', 103: 'two-wheeler', 104: 'two-wheeler', 105: 'two-wheeler', 106: 'two-wheeler' };
const deaths = new Map();
for await (const v of rows(casualties)) {
  const id = v('collision_index'), u = KIND[v('casualty_type')];
  if (u) { if (!who.has(id)) who.set(id, new Set()); who.get(id).add(u); }
  if (v('casualty_severity') === '1') deaths.set(id, (deaths.get(id) || 0) + 1);
}
const out = [];
let seen = 0, noPlace = 0;
for await (const v of rows(collisions)) {
  seen++;
  if (area === 'b' ? v('first_road_class') !== '4' : !(v('first_road_class') === '3' && v('urban_or_rural_area') === (area === 'urban' ? '1' : '2'))) continue;
  const x = Number(v('location_easting_osgr')), y = Number(v('location_northing_osgr'));
  if (!(x > 0 && y > 0)) { noPlace++; continue; }
  const [d, m, yr] = v('date').split('/').map(Number), id = v('collision_index');
  out.push({ id, road: `${area === 'b' ? 'B' : 'A'}${v('first_road_number')} · ${v('local_authority_ons_district')}`, x, y, date: Date.UTC(yr, m - 1, d), hour: Number(v('time').slice(0, 2)), severity: { 1: 'fatal', 2: 'serious', 3: 'minor' }[v('collision_severity')], deaths: deaths.get(id) || 0, users: [...(who.get(id) || [])] });
}
fs.mkdirSync(new URL('../data/local/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL(`../data/local/${{ rural: 'uk', urban: 'uk-urban', b: 'uk-b' }[area]}.json`, import.meta.url), JSON.stringify({ source: 'DfT Road Safety Data, last 5 years, OGL v3.0', rows: seen, refused: { 'no usable position': noPlace }, records: out }));
console.log(`${seen} collisions read · ${out.length} kept (${area}) · ${noPlace} without a position`);
