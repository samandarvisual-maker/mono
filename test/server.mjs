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
const t = await top({}, A); assert.equal(t.list.length, 2); assert.equal(t.list.reduce((a, r) => a + r.games, 0), 2);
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
    const i = actor(w.state); if (i === w.me) w = await act({ code: cc, a: botMove(w.state, i) }, C);
    if (w.state.log.at(-1).t === 'turn' && w.state.log.at(-2)?.t === 'event') { const rr = await R.load(cc); assert(rr.at >= clock + 10000 && w.left > 60000, 'voqea kutilmadi'); held = 1; }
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
clock += 5 * 86400e3; await cleanup(); assert.equal((await db.get(sql`SELECT count(*) AS c FROM rooms`)).c, 0);
console.log(`server sinovi o'tdi: ${n} qadam, ${slept} marta uxlab qolish`);
