// The way to the shared office. On a plain website there is none, and the page keeps the case file on this device instead.
const KEY = 'amber-key'; let key = null; try { key = sessionStorage.getItem(KEY); } catch { /* a private window */ }
const ask = async (path, o = {}) => { const r = await fetch(new URL(`../../api/${path}`, import.meta.url), { ...o, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' } }), b = await r.json().catch(() => ({})); if (!r.ok) throw new Error(b.error || 'The server did not answer.'); return b; };
export const desk = {
  here: /(^|; )amber-office=1/.test(document.cookie), role: null,
  /** null when the key is known, otherwise why not */
  async enter(k) { key = k; try { const { role } = await ask('me'); if (!['Contractor', 'Engineer'].includes(role)) throw new Error('This key can only read.'); this.role = role; try { sessionStorage.setItem(KEY, k); } catch { /* same */ } return null; } catch (e) { key = null; return e.message; } },
  async back() { return !!key && !(await this.enter(key)); },
  out() { try { sessionStorage.removeItem(KEY); } catch { /* same */ } },
  read: (road) => ask(`case/${road}`),
  send: (road, file) => ask(`case/${road}`, { method: 'POST', body: JSON.stringify(file) }),
  listen(f) { new EventSource(new URL('../../api/news', import.meta.url)).onmessage = (e) => f(JSON.parse(e.data)); },
};
