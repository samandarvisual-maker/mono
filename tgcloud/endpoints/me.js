// Ilova ochilganda: men kimman, qaysi xonadaman, bot nomi
import { api, kv } from 'sdk';
import { db, sql } from 'sdk/db';
import { caller, touchUser } from '../lib/rooms.js';

export default async function (_input, ctx) {
  const u = caller(ctx);
  await touchUser(u);
  const row = await db.get(sql`SELECT games, wins, points, room FROM users WHERE id = ${u.id}`);
  let room = '';
  if (row.room) {
    const r = await db.get(sql`SELECT status FROM rooms WHERE code = ${row.room}`);
    if (r && r.status !== 'over') room = row.room;
  }
  let bot = await kv.get('bot');
  if (!bot) {
    const me = await api.getMe();
    bot = { name: me.username, main: !!me.has_main_web_app };
    await kv.set('bot', bot, { ttl: 600 });
  }
  return { ...u, games: row.games, wins: row.wins, points: row.points, room, bot };
}
