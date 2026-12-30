// Ilova ochilganda: men kimman, qaysi xonadaman, sovg'a va vazifalarim, hozir nechta odam bor
import { api, kv } from 'sdk';
import { db, sql } from 'sdk/db';
import { caller, touchUser } from '../lib/rooms.js';
import { openMeta } from '../lib/people.js';

export default async function (_input, ctx) {
  const u = caller(ctx);
  await touchUser(u);
  const { m, prize } = await openMeta(u.id);
  const row = await db.get(sql`SELECT games, wins, points, wpts, room, mute FROM users WHERE id = ${u.id}`);
  let room = '';
  if (row.room) {
    const r = await db.get(sql`SELECT status FROM rooms WHERE code = ${row.room}`);
    if (r && r.status !== 'over') room = row.room;
  }
  const { c } = await db.get(sql`SELECT count(*) AS c FROM users WHERE seen > ${Date.now() - 120000}`);
  let bot = await kv.get('bot');
  if (!bot) {
    const me = await api.getMe();
    bot = { name: me.username, main: !!me.has_main_web_app };
    await kv.set('bot', bot, { ttl: 600 });
  }
  return { ...u, ...row, room, bot, meta: m, prize, on: c };
}
