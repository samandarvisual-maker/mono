// Har yuklashdan keyin haqiqiy bazada qisqa o'yin o'tkazib, izini o'chiradi. Ilovadan chaqirib bo'lmaydi.
import { cache, kv, EndpointError } from 'sdk';
import { db, sql } from 'sdk/db';
import { actor, botMove } from '../lib/engine.js';
import { touchUser, create, join, leave, lobby, play, poll, view, load, peek, cancel, plansOf } from '../lib/rooms.js';
import { botInfo, prepare } from '../lib/bot.js';

export default async function (_input, ctx) {
  if (ctx?.initData) throw new EndpointError('Mumkin emas', { code: 'CLI_ONLY' });
  const must = (ok, text) => { if (!ok) throw new Error(`Sinov: ${text}`); };
  const a = { id: -101, name: 'Sinov A', photo: '' }, b = { id: -102, name: 'Sinov B', photo: '' };
  let code = '', plan = '', moves = 0, share = 'odam yo\'q';
  try {
    await touchUser(a); await touchUser(b);
    code = (await create(a, 20)).code;
    must(await cache.incr('selftest', 1, { ttl: 60 }) >= 1, 'cache');
    must((await join(b, code)).state.players.length === 2, 'xonaga kirish');
    await lobby(a, code, 'bot');
    let r = await lobby(a, code, 'start');
    must(r.status === 'play' && r.state.players.length === 3, 'boshlash');
    must(!JSON.stringify(view(r, a.id)).includes('-101'), 'ID yashirilmagan');
    for (let k = 0; k < 25 && r.status === 'play'; k++) {
      const i = actor(r.state), p = r.state.players[i];
      if (p.bot) { await db.run(sql`UPDATE rooms SET at = 0 WHERE code = ${code}`); r = await poll(a, code); } else r = await play(p.id === a.id ? a : b, code, botMove(r.state, i));
      moves++;
    }
    must(r.v > 10 && (await load(code)).v === r.v, 'yurishlar saqlanmadi');
    await leave(b, code); await leave(a, code);
    must((await load(code)).status === 'over', 'tugatish');
    must((await db.get(sql`SELECT games FROM users WHERE id = ${a.id}`)).games === 1, 'reyting');
    // belgilangan o'yin: ochish, ko'rish, yozilish, bekor qilish
    plan = (await create(a, 20, 'uz', 0, Date.now() + 3600e3)).code;
    must((await peek(b, plan)).me === -1, 'ko\'rish');
    const p = await join(b, plan);
    must(p.status === 'lobby' && p.due > Date.now() && (await plansOf(b.id)).length === 1, 'yozilish');
    // guruhga ulashiladigan xabar tayyorlanadimi (hech kimga yuborilmaydi)
    const real = await db.get(sql`SELECT id, name FROM users WHERE id > 0 ORDER BY seen DESC LIMIT 1`);
    if (real) try { share = (await prepare(real, p)) ? 'tayyor' : 'bo\'sh'; } catch (e) { share = `xato: ${e.description || e.message}`; }
    await cancel(a, plan); plan = '';
    must((await plansOf(b.id)).length === 0, 'bekor qilish');
  } finally {
    await db.run(sql`DELETE FROM users WHERE id IN (${a.id}, ${b.id})`);
    if (plan) { await db.run(sql`DELETE FROM rooms WHERE code = ${plan}`); await db.run(sql`DELETE FROM plans WHERE code = ${plan}`); }
    if (code) await db.run(sql`DELETE FROM rooms WHERE code = ${code}`);
  }
  const last = await cache.get('soon_at');
  return { ok: true, moves, share, jadval: last ? `${Math.round((Date.now() - last) / 1000)} soniya oldin ishladi` : 'hali ishlamagan', birBosishda: (await botInfo()).main, app: await kv.get('app_url'), rooms: (await db.get(sql`SELECT count(*) AS c FROM rooms`)).c };
}
