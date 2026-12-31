// Telegram Serverless SDK ning sinov uchun kichik nusxasi (SQLite xotirada)
import { DatabaseSync } from 'node:sqlite';
const lite = new DatabaseSync(':memory:');
lite.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, photo TEXT DEFAULT '', games INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL DEFAULT 0, room TEXT DEFAULT '', seen INTEGER NOT NULL DEFAULT 0, meta TEXT DEFAULT '', mv INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0, day INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0, mute INTEGER NOT NULL DEFAULT 0, wk INTEGER NOT NULL DEFAULT 0, wpts INTEGER NOT NULL DEFAULT 0, lwk INTEGER NOT NULL DEFAULT 0, lpts INTEGER NOT NULL DEFAULT 0);
CREATE TABLE rooms (code TEXT PRIMARY KEY, v INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL DEFAULT 'lobby', host INTEGER NOT NULL, state TEXT NOT NULL, at INTEGER NOT NULL, deadline INTEGER NOT NULL DEFAULT 0, pub INTEGER NOT NULL DEFAULT 0, due INTEGER NOT NULL DEFAULT 0, told INTEGER NOT NULL DEFAULT 0);
CREATE TABLE plans (id TEXT PRIMARY KEY, code TEXT NOT NULL, uid INTEGER NOT NULL);`);
export const sql = (q, ...v) => ({ q: q.join('?'), v });
const later = () => new Promise((r) => setTimeout(r, Math.random() * 3));
export const db = {
  async run({ q, v }) { await later(); const r = lite.prepare(q).run(...v); return { rowsAffected: Number(r.changes), rows: [] }; },
  async all({ q, v }) { await later(); return lite.prepare(q).all(...v).map((r) => ({ ...r })); },
  async get(x) { return (await db.all(x))[0] ?? null; },
};
const store = () => {
  const m = new Map(), live = (k) => { const e = m.get(k); return e && (!e.x || e.x > Date.now()) ? e : null; };
  const put = (k, v, o) => m.set(k, { v: structuredClone(v), x: o?.ttl ? Date.now() + o.ttl * 1000 : 0 });
  return {
    get: async (k) => live(k)?.v ?? null, set: async (k, v, o) => { put(k, v, o); return true; },
    add: async (k, v, o) => (live(k) ? false : (put(k, v, o), true)), delete: async (k) => m.delete(k),
    incr: async (k, d = 1, o) => { const e = live(k); if (e) { e.v += d; return e.v; } put(k, d, o); return d; },
  };
};
export const cache = store(), kv = store();
export const sent = [];
export const api = new Proxy({}, { get: (_, m) => async (p) => { sent.push([m, p]); return m === 'getMe' ? { id: 1, username: 'manapoly_test_bot', has_main_web_app: false } : m === 'savePreparedInlineMessage' ? { id: 'msg1' } : { ok: true }; } });
export class EndpointError extends Error { constructor(m, p) { super(m); this.parameters = p; } }
export class InputFile { constructor(b, n) { this.b = b; this.n = n; } }
