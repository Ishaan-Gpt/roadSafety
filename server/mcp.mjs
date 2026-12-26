// Amber Spot as tools for an AI assistant (Model Context Protocol, JSON over HTTP). An assistant can look things up and
// try out a proof. There is no tool that accepts a repair: only an engineer with their own key can do that.
import { missing } from '../engine/file.js';
import { parseCsv, guessColumns, toRecords } from '../engine/import.js';
const S = (properties, required) => ({ type: 'object', properties, required, additionalProperties: false }), day = { type: 'string', description: 'A day, like 2015-08-14' }, road = { type: 'string', enum: ['nh2', 'nh9'] };
export const TOOLS = [
  { name: 'list_places', description: 'Places on a road where a one-year clock is running because a walker, cyclist or two-wheeler rider was killed or badly hurt. Most urgent first.', inputSchema: S({ road, date: day, limit: { type: 'integer', minimum: 1, maximum: 50 } }, ['road']) },
  { name: 'read_case', description: 'Everything the contractor and the engineer wrote about a road, in order.', inputSchema: S({ road }, ['road']) },
  { name: 'try_proof', description: 'Would this proof be stopped? Checks the kind of repair and the time of the photo against how people were hurt. It never accepts a repair.', inputSchema: S({ road, km: { type: 'number' }, works: { type: 'array', items: { type: 'string', enum: ['crossing', 'light', 'surface', 'speed', 'conflict', 'audit'] } }, date: day, photo_taken: { type: 'string', description: 'Local road time on the photo, like 2015-08-14T19:45' } }, ['road', 'km', 'works', 'date', 'photo_taken']) },
  { name: 'compare_lists', description: 'Crashes that are in the police list (CSV) but missing from the contractor list (CSV).', inputSchema: S({ police_csv: { type: 'string' }, contractor_csv: { type: 'string' } }, ['police_csv', 'contractor_csv']) },
].map((t) => ({ ...t, annotations: { readOnlyHint: true } }));
const when = (s, what) => { const t = Date.parse(/T/.test(s) ? `${s}Z` : s); if (!Number.isFinite(t)) throw new Error(`${what} is not a date.`); return t; };
const rows = (csv) => { const p = parseCsv(csv); return toRecords(p, guessColumns(p.columns)).records.filter((r) => Number.isFinite(r.km)); };
function use(o, name, a) {
  if (name === 'list_places') return o.places(a.road, a.date && when(a.date, 'date')).slice(0, a.limit || 10).map(({ raw, last, ...x }) => ({ ...x, clock_ends: new Date(last + 365 * 86400000).toISOString().slice(0, 10) }));
  if (name === 'read_case') return o.read(a.road).log.map(({ n, by, kind, date, data }) => ({ n, by, kind, date: new Date(date).toISOString().slice(0, 10), km: data.km, works: data.works, why: data.why }));
  if (name === 'try_proof') return o.test(a.road, a.km, a.works, when(a.date, 'date'), when(a.photo_taken, 'photo_taken'));
  if (name === 'compare_lists') return missing(rows(a.police_csv), rows(a.contractor_csv)).map((r) => ({ date: new Date(r.date).toISOString().slice(0, 10), km: r.km, severity: r.severity }));
}
export function answer(o, m) {
  const ok = (result) => ({ jsonrpc: '2.0', id: m.id, result }), bad = (code, message) => ({ jsonrpc: '2.0', id: m?.id ?? null, error: { code, message } });
  if (m?.jsonrpc !== '2.0' || typeof m.method !== 'string') return bad(-32600, 'Not a request');
  if (m.id === undefined) return null;
  if (m.method === 'initialize') return ok({ protocolVersion: ['2025-06-18', '2025-03-26'].includes(m.params?.protocolVersion) ? m.params.protocolVersion : '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'amber-spot', version: '0.2.0' }, instructions: 'Crash records are real, from 2015 to 2018. Say so. These tools warn; an engineer decides.' });
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: TOOLS });
  if (m.method !== 'tools/call') return bad(-32601, 'No such method');
  if (!TOOLS.some((t) => t.name === m.params?.name)) return bad(-32602, 'No such tool');
  try { return ok({ content: [{ type: 'text', text: JSON.stringify(use(o, m.params.name, m.params.arguments || {})) }] }); } catch (e) { return ok({ isError: true, content: [{ type: 'text', text: e.message }] }); }
}
