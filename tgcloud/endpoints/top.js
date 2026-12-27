// Reyting: eng zo'r 50 kishi va mening o'rnim
import { db, sql } from 'sdk/db';
import { caller } from '../lib/rooms.js';

export default async function (_input, ctx) {
  const u = caller(ctx);
  const rows = await db.all(sql`SELECT id, name, photo, games, wins, points FROM users WHERE games > 0 ORDER BY points DESC, wins DESC, id LIMIT 50`);
  const me = await db.get(sql`SELECT games, wins, points FROM users WHERE id = ${u.id}`);
  const above = me?.games ? await db.get(sql`SELECT count(*) AS c FROM users WHERE games > 0 AND points > ${me.points}`) : null;
  return { list: rows.map(({ id, ...r }) => ({ ...r, me: id === u.id })), place: above ? above.c + 1 : 0 };
}
