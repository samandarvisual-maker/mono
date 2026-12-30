// Haftalik liga va umumiy reyting: eng zo'r 50 kishi va mening o'rnim
import { db, sql } from 'sdk/db';
import { caller } from '../lib/rooms.js';
import { nowDay } from '../lib/people.js';
import { weekOf, levelOf } from '../lib/meta.js';

const row = (uid) => ({ id, meta, xp, ...r }) => { let frame = ''; try { frame = JSON.parse(meta || '{}').frame || ''; } catch { /* bo'sh */ } return { ...r, frame, lv: levelOf(xp), me: id === uid }; };
export default async function (_input, ctx) {
  const u = caller(ctx), wk = weekOf(nowDay());
  const week = await db.all(sql`SELECT id, name, photo, wins, games, wpts AS pts, meta, xp FROM users WHERE wk = ${wk} AND wpts > 0 ORDER BY wpts DESC, id LIMIT 50`);
  const all = await db.all(sql`SELECT id, name, photo, wins, games, points AS pts, meta, xp FROM users WHERE games > 0 ORDER BY points DESC, wins DESC, id LIMIT 50`);
  const me = await db.get(sql`SELECT wk, wpts FROM users WHERE id = ${u.id}`), mine = me?.wk === wk ? me.wpts : 0;
  const above = mine ? await db.get(sql`SELECT count(*) AS c FROM users WHERE wk = ${wk} AND wpts > ${mine}`) : null;
  return { week: week.map(row(u.id)), all: all.map(row(u.id)), place: above ? above.c + 1 : 0, pts: mine };
}
