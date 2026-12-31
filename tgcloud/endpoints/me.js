// Ilova ochilganda: men kimman, qaysi xonadaman, sovg'a va vazifalarim, hozir nechta odam bor
import { db, sql } from 'sdk/db';
import { caller, touchUser, plansOf } from '../lib/rooms.js';
import { botInfo } from '../lib/bot.js';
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
  return { ...u, ...row, room, bot: await botInfo(), plans: await plansOf(u.id), meta: m, prize, on: c };
}
