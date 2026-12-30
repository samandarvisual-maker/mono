// Onlayn xonalarni sinaydi: node --import ./test/mock/register.mjs test/server.mjs
import assert from 'node:assert/strict';
import { db, sql, sent, kv } from 'sdk';
import { actor, botMove } from '../tgcloud/lib/engine.js';
import * as R from '../tgcloud/lib/rooms.js';
import room from '../tgcloud/endpoints/room.js';
import act from '../tgcloud/endpoints/act.js';
import poll from '../tgcloud/endpoints/poll.js';
import me from '../tgcloud/endpoints/me.js';
import top from '../tgcloud/endpoints/top.js';
import meta from '../tgcloud/endpoints/meta.js';
import remind from '../tgcloud/tasks/remind.js';
import callback from '../tgcloud/handlers/callback_query.js';
import * as M from '../tgcloud/lib/meta.js';
import setup from '../tgcloud/endpoints/setup.js';
import selftest from '../tgcloud/endpoints/selftest.js';
import message from '../tgcloud/handlers/message.js';
import cleanup from '../tgcloud/tasks/cleanup.js';

let clock = 1e12; Date.now = () => clock;
const U = (id, n) => ({ initData: { user: { id, first_name: n } } });
const A = U(11, 'Ali'), B = U(22, 'Vali'), C = U(33, 'Guli'), fails = (p, re) => assert.rejects(p, re);
await setup({ url: 'https://app1.tgcloud.ai/' }, {});
const { readFileSync } = await import('node:fs'), jpg = readFileSync(new URL('../web/avatar.jpg', import.meta.url));
assert.equal((await setup({ avatar: 'x1', jpg: jpg.toString('base64') }, {})).avatar, 'yangi');
assert.deepEqual(Buffer.from(sent.findLast(([m]) => m === 'setMyProfilePhoto')[1].photo.photo.b), jpg); assert.equal((await setup({ avatar: 'x1', jpg: 'AAAA' }, {})).avatar, 'eski');
await fails(setup({}, A), /Mumkin emas/);
await setup({ url: 'https://yomon.example.com/' }, {}); assert.equal(await kv.get('app_url'), 'https://app1.tgcloud.ai/');
assert.equal((await selftest({}, {})).rooms, 0); await fails(selftest({}, A), /Mumkin emas/);
await me({}, A);
let v = await room({ op: 'create', x: 20 }, A); const code = v.code;
assert.equal(v.host, true);
await fails(room({ op: 'start', code }, A), /Kamida 2/);
await Promise.all([room({ op: 'join', code }, B), room({ op: 'join', code }, C)]);
v = await poll({ code }, A); assert.equal(v.state.players.length, 3);
assert.equal(new Set(v.state.players.map((p) => p.piece)).size, 3);
assert(!JSON.stringify(v).includes('"id"'), 'Telegram ID chiqib ketdi');
await fails(room({ op: 'bot', code }, B), /egasi/);
await room({ op: 'bot', code }, A); await room({ op: 'kick', code, x: 3 }, A);
await room({ op: 'leave', code }, C); await room({ op: 'bot', code }, A);
await room({ op: 'start', code }, A);
await fails(room({ op: 'join', code }, C), /boshlanib/);
v = await poll({ code, v: -1 }, A);
const who = { 0: A, 1: B }, ctxOf = (view) => view.me;
// noto'g'ri navbat
const vb = await poll({ code, v: -1 }, B), cur = v.state.cur, wrong = v.me === cur ? B : A;
await fails(act({ code, a: { t: 'roll' } }, wrong), /Navbat/);
assert.equal((await poll({ code, v: v.v }, A)).same, true);
// oxirigacha o'ynaymiz: odamlar bot aqli bilan, botlar poll orqali; ba'zan odam uxlab qoladi
let n = 0, slept = 0;
while (v.status === 'play' && n++ < 5000) {
  clock += 2000;
  const i = actor(v.state), human = i === v.me ? A : i === (await poll({ code, v: -1 }, B)).me ? B : null;
  if (human && n % 40 === 5) { clock += 61000; slept++; v = await poll({ code, v: -1 }, A); continue; }
  if (human && !v.state.players[i].bot) {
    const mv = botMove(v.state, i);
    const two = await Promise.allSettled([act({ code, a: mv }, human), poll({ code, v: -1 }, A), poll({ code, v: -1 }, B)]);
    if (two[0].status === 'rejected') throw two[0].reason;
  }
  v = await poll({ code, v: -1 }, A);
}
assert.equal(v.status, 'over'); assert(slept > 0);
const t = await top({}, A); assert.equal(t.all.length, 2); assert.equal(t.week.length, 2); assert(t.week[0].pts > t.week[1].pts); assert(t.place >= 1); assert(!JSON.stringify(t).includes('"id"'));
await fails(act({ code, a: { t: 'roll' } }, A), /tugagan/);
assert.equal((await me({}, A)).room, '');
// yana o'ynash: ketgan odam qolmaydi, xona egasi bor
await room({ op: 'leave', code }, B);
const [g1] = await Promise.all([room({ op: 'again', code }, A), room({ op: 'again', code }, A)]);
assert.equal(g1.status, 'lobby'); assert.equal(g1.host, true); assert.deepEqual(g1.state.players.map((p) => p.bot).sort(), [false, true]);
assert.equal((await me({}, A)).room, code);
await room({ op: 'join', code }, B); assert.equal((await poll({ code, v: -1 }, B)).state.players.length, 3);
// voqea vaqtida botlar kutadi
{
  const v0 = await room({ op: 'create', x: 0 }, C), cc = v0.code; await room({ op: 'bot', code: cc }, C); await room({ op: 'start', code: cc }, C);
  let held = 0;
  for (let k = 0; k < 900 && !held; k++) {
    clock += 2000; let w = await poll({ code: cc, v: -1 }, C); if (w.status !== 'play') break;
    const look = async () => { const l = w.state.log; if (l.slice(-4).some((e, q, z) => e.t === 'event' && z.slice(q + 1).every((x) => ['turn', 'pay', 'debt'].includes(x.t)))) { const rr = await R.load(cc); assert(rr.at >= clock + 10000 && w.left > 60000, 'voqea kutilmadi'); held = 1; } };
    await look(); if (held) break;
    const i = actor(w.state); if (i === w.me) { w = await act({ code: cc, a: botMove(w.state, i) }, C); if (w.status === 'play') await look(); }
  }
  assert(held, 'voqea chiqmadi'); await room({ op: 'leave', code: cc }, C);
}
// uzilib ketgan odam va eslatma
v = await room({ op: 'create', x: 0 }, A); const c2 = v.code; await room({ op: 'join', code: c2 }, B);
sent.length = 0; await room({ op: 'start', code: c2 }, A); // Vali birinchi chiqsa, eslatma shu yerda ketadi
const asleep = async () => (await R.load(c2)).state.players.find((p) => p.id === 22).away;
for (let k = 0; k < 300 && !await asleep(); k++) { clock += 61000; await poll({ code: c2, v: -1 }, A); }
assert(sent.some(([m, p]) => m === 'sendMessage' && p.chat_id === 22), 'eslatma ketmadi');
let r = await R.load(c2); assert(r.state.players.find((p) => p.id === 22).away);
await room({ op: 'back', code: c2 }, B); r = await R.load(c2); assert(!r.state.players.find((p) => p.id === 22).away);
await room({ op: 'create', x: 0 }, B); // boshqa xona ochsa, eskisidan chiqadi
r = await R.load(c2); assert.equal(r.status, 'over');
await message({ chat: { id: 5, type: 'private' }, from: { first_name: 'Ali' }, text: `/start r_${c2}` });
assert(sent.at(-1)[1].reply_markup.inline_keyboard[0][0].web_app.url.endsWith(`?room=${c2}`));
// har kunlik sovg'a, vazifa, do'kon
{
  const D = U(44, 'Dono'), m0 = await me({}, D); assert.equal(m0.meta.gems, 100); assert.equal(m0.meta.q.ids.length, 3); assert.equal(m0.prize, null);
  let g = (await meta({ op: 'claim' }, D)).meta; assert.equal(g.gems, 120); await fails(meta({ op: 'claim' }, D), /ertaga/);
  clock += 86400e3; g = (await meta({ op: 'claim' }, D)).meta; assert.equal(g.gems, 150); assert.equal(g.streak, 2);
  sent.length = 0; clock += 86400e3; await remind(); const note = sent.filter(([k, p]) => k === 'sendMessage' && p.chat_id === 44); assert.equal(note.length, 1); assert(note[0][1].text.includes('+40'));
  await callback({ id: 'x', from: { id: 44 }, data: 'mute' }); sent.length = 0; await remind(); assert.equal(sent.length, 0);
  clock += 86400e3 * 3; g = (await meta({ op: 'claim' }, D)).meta; assert.equal(g.streak, 1); assert.equal(g.gems, 170);
  await fails(meta({ op: 'buy', kind: 'map', id: 'future' }, D), /gavhar kerak/); await fails(meta({ op: 'buy', kind: 'map', id: 'uz' }, D), /bor/); await fails(meta({ op: 'buy', kind: 'x', id: 'y' }, D), /yo'q/);
  g = (await meta({ op: 'buy', kind: 'frame', id: 'gold' }, D)).meta; assert.equal(g.frame, 'gold'); assert.equal(g.gems, 70); await fails(meta({ op: 'wear', kind: 'frame', id: 'neon' }, D), /sotib/);
  const q = g.q.ids[0]; await fails(meta({ op: 'quest', id: q }, D), /bajarilmagan/); await meta({ op: 'progress', add: { [q]: 9999 } }, D); await Promise.all([meta({ op: 'quest', id: q }, D), assert.rejects(meta({ op: 'quest', id: q }, D))]).catch(() => {});
  g = (await meta({ op: 'progress', add: { win: 5, online: 1, gems: 1e6 } }, D)).meta; assert.equal(g.gems, 70 + M.QUESTS[q].g); assert(!g.q.p.win && !g.q.p.online);
  const x1 = (await meta({ op: 'local', win: true, map: 'uz' }, D)); assert.equal(x1.out, 35); assert.equal((await meta({ op: 'local', win: true, map: 'uz' }, D)).out, 0);
}
// tez o'yin: ikki begona bitta xonaga tushadi, qolgani bot
{
  const D = U(44, 'Dono'), F = U(55, 'Farhod'); await me({}, F);
  const [a, b] = [await room({ op: 'quick' }, D), await room({ op: 'quick' }, F)]; assert.equal(a.code, b.code); assert(a.pub); assert.equal(b.state.players.length, 2); assert.equal(b.state.players[0].frame, 'gold');
  await fails(room({ op: 'bot', code: a.code }, D), /hozir boshlanadi/);
  assert.equal((await poll({ code: a.code, v: -1 }, D)).status, 'lobby'); clock += 13000; const w = await Promise.all([poll({ code: a.code, v: -1 }, D), poll({ code: a.code, v: -1 }, F)]);
  assert.equal(w[0].status, 'play'); assert.equal(w[0].state.players.length, 4); assert.equal(w[0].state.players.filter((p) => p.bot).length, 2);
  const again = await room({ op: 'quick' }, U(66, 'Hech')); assert.notEqual(again.code, a.code); clock += 26000; assert.equal((await poll({ code: again.code, v: -1 }, U(66, 'Hech'))).status, 'play');
  await room({ op: 'leave', code: a.code }, F); // Dono botlar bilan qoladi
  await fails(room({ op: 'create', map: 'x', x: 0 }, D).then((r) => { assert.equal(r.state.map, 'uz'); throw new Error('ok'); }), /ok/);
}
// yangi hafta: o'tgan hafta mukofoti bir marta
{
  const before = (await me({}, A)).meta.gems; clock += 7 * 86400e3; const pts = (await db.get(sql`SELECT wpts, lpts, wk FROM users WHERE id = ${11}`)), n = await me({}, A);
  if (pts.wk === M.weekOf(M.dayOf(clock)) - 1 && pts.wpts > 0) { assert(n.prize.place >= 1); assert.equal(n.meta.gems, before + n.prize.gems); }
  assert.equal((await me({}, A)).prize, null); assert.equal((await top({}, A)).pts, 0);
}
clock += 5 * 86400e3; await cleanup(); assert.equal((await db.get(sql`SELECT count(*) AS c FROM rooms`)).c, 0);
console.log(`server sinovi o'tdi: ${n} qadam, ${slept} marta uxlab qolish`);
