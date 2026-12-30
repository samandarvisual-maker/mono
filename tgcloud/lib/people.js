// Foydalanuvchining doimiy ma'lumotlari: gavhar, vazifa, liga
import { db, sql } from 'sdk/db';
import { fresh, today, dayOf, weekOf, leaguePrize, gameDone, leaguePts, levelOf } from './meta.js';
import { refuse } from './refuse.js';

const parse = (t) => { try { return { ...fresh(), ...(t ? JSON.parse(t) : {}) }; } catch { return fresh(); } };
export const nowDay = () => dayOf(Date.now());

// O'qi, o'zgartir, yoz. RangeError bo'lsa, matni o'yinchiga ko'rsatiladi.
export async function withMeta(id, fn) {
  const day = nowDay();
  for (let k = 0; k < 6; k++) {
    const row = await db.get(sql`SELECT meta, mv, wk, wpts, lwk, lpts, mute FROM users WHERE id = ${id}`);
    if (!row) refuse('Avval o\'yinni oching', 'NO_USER');
    const m = today(parse(row.meta), day, id);
    let out;
    try { out = await fn(m, day, row); } catch (e) { if (e instanceof RangeError) refuse(e.message, 'RULE'); throw e; }
    const res = await db.run(sql`UPDATE users SET meta = ${JSON.stringify(m)}, mv = mv + 1, xp = ${m.xp}, day = ${m.day}, streak = ${m.streak} WHERE id = ${id} AND mv = ${row.mv}`);
    if (res.rowsAffected) return { m, out, row };
  }
  refuse('Server band, yana bir bosing', 'BUSY');
}
const rollWeek = (id, wk) => db.run(sql`UPDATE users SET lwk = wk, lpts = wpts, wk = ${wk}, wpts = 0 WHERE id = ${id} AND wk < ${wk}`);

// Ilova ochilganda: hafta almashgan bo'lsa, o'tgan hafta mukofotini beradi
export async function openMeta(id) {
  const wk = weekOf(nowDay());
  await rollWeek(id, wk);
  const u = await db.get(sql`SELECT lwk, lpts, meta FROM users WHERE id = ${id}`);
  let prize = null;
  if (u.lwk === wk - 1 && u.lpts > 0 && parse(u.meta).paid !== u.lwk) {
    const { c } = await db.get(sql`SELECT count(*) AS c FROM users WHERE (lwk = ${u.lwk} AND lpts > ${u.lpts}) OR (wk = ${u.lwk} AND wpts > ${u.lpts})`);
    prize = { place: c + 1, gems: leaguePrize(c + 1) };
  }
  const { m } = await withMeta(id, (m) => { if (prize) { if (m.paid === u.lwk) prize = null; else { m.paid = u.lwk; m.gems += prize.gems; } } });
  return { m, prize };
}
export async function onlineResult(id, place, humans, map) {
  const wk = weekOf(nowDay()), pts = leaguePts(place, humans), win = place === 0 ? 1 : 0;
  await rollWeek(id, wk);
  await db.run(sql`UPDATE users SET games = games + 1, wins = wins + ${win}, points = points + ${pts}, wpts = wpts + ${pts}, room = '' WHERE id = ${id}`);
  await withMeta(id, (m) => { gameDone(m, { win, online: true, place, map }); });
}
export async function look(id) { // xonadagi joy uchun: ramka va daraja
  const u = await db.get(sql`SELECT meta FROM users WHERE id = ${id}`), m = parse(u?.meta);
  return { frame: m.frame, lv: levelOf(m.xp), own: m.own };
}
