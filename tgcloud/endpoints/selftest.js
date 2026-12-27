// Har yuklashdan keyin haqiqiy bazada qisqa o'yin o'tkazib, izini o'chiradi. Ilovadan chaqirib bo'lmaydi.
import { cache, kv, EndpointError } from 'sdk';
import { db, sql } from 'sdk/db';
import { actor, botMove } from '../lib/engine.js';
import { touchUser, create, join, leave, lobby, play, poll, view, load } from '../lib/rooms.js';

export default async function (_input, ctx) {
  if (ctx?.initData) throw new EndpointError('Mumkin emas', { code: 'CLI_ONLY' });
  const must = (ok, text) => { if (!ok) throw new Error(`Sinov: ${text}`); };
  const a = { id: -101, name: 'Sinov A', photo: '' }, b = { id: -102, name: 'Sinov B', photo: '' };
  let code = '', moves = 0;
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
  } finally {
    await db.run(sql`DELETE FROM users WHERE id IN (${a.id}, ${b.id})`);
    if (code) await db.run(sql`DELETE FROM rooms WHERE code = ${code}`);
  }
  return { ok: true, moves, app: await kv.get('app_url'), rooms: (await db.get(sql`SELECT count(*) AS c FROM rooms`)).c };
}
