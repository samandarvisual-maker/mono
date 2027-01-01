// Onlayn xonalar. Hamma yurish serverda tekshiriladi, telefon faqat ko'rsatadi.
import { cache, EndpointError } from 'sdk';
import { db, sql } from 'sdk/db';
import { refuse } from './refuse.js';
import { tell, tellAll, whenText, infoText, prepare, html } from './bot.js';
import { onlineResult, look, nowDay } from './people.js';
import { owns, mapOfDay } from './meta.js';
import { MAPS } from './maps.js';
import { newGame, act, actor, botMove, autoMove, upgrade, GameError } from './engine.js';

export const MAX = 6;
const QUICK_MS = 25000, QUICK_N = 4, BOT_MS = 1900, EVENT_MS = 17000, SEEN_S = 25;
// Yurishga vaqt (soniya), xona egasi tanlaydi. 0: cheklovsiz. Unda faqat ilovadan chiqib ketgan odam o'rniga bot o'tiradi
const TURNS = [0, 15, 30, 60, 120], TURN = 30, GRACE_MS = 3000, GONE_MS = 180000;
const turnOf = (x) => (TURNS.includes(x) ? x : TURN);
function turnMs(s) {
  const t = (s.opts.turn ?? 60) * 1000; // ?? 60: sozlama qo'shilmasidan oldin boshlangan o'yinlar
  if (!t) return 0;
  return (s.phase === 'auction' && !s.trade ? Math.min(t, 20000) : s.trade ? Math.max(t, 30000) : t) + GRACE_MS; // zar va yurish animatsiyasiga ham joy
}
const LIMITS = [0, 20, 30, 50];
const BOTS = ['Zokir bot', 'Malika bot', 'Hoji bot', 'Nodira bot', 'Usta bot', 'Laylo bot'];
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export { refuse };
export function caller(ctx) {
  const u = ctx.initData?.user;
  if (!u) refuse('O\'yinni bot ichidan oching', 'NO_USER');
  return { id: u.id, name: [u.first_name, u.last_name].filter(Boolean).join(' ').slice(0, 24) || 'O\'yinchi', photo: /^https:\/\//.test(u.photo_url || '') ? u.photo_url : '' };
}
export async function throttle(id) {
  if (await cache.incr(`rate:${id}`, 1, { ttl: 10 }) > 60) refuse('Juda tez bosyapsiz, biroz kuting', 'SLOW');
}
export async function touchUser(u) {
  await db.run(sql`INSERT INTO users (id, name, photo, seen) VALUES (${u.id}, ${u.name}, ${u.photo}, ${Date.now()})
    ON CONFLICT (id) DO UPDATE SET name = excluded.name, photo = excluded.photo, seen = excluded.seen`);
}
const setRoom = (id, code) => db.run(sql`UPDATE users SET room = ${code} WHERE id = ${id}`);
const dropRoom = (id, code) => db.run(sql`UPDATE users SET room = '' WHERE id = ${id} AND room = ${code}`); // orada boshqa xona ochgan bo'lsa, tegmaydi
const HOST_S = 180, SOON_MS = 130000, DAYS = 14, PLANS = 5; // egasi shuncha vaqt ko'rinmasa, xona boshqaga o'tadi

export async function load(code) {
  if (!/^[A-Z0-9]{5}$/.test(code || '')) refuse('Xona kodi 5 ta belgi bo\'ladi', 'NO_ROOM');
  const r = await db.get(sql`SELECT code, v, status, host, state, at, deadline, pub, due FROM rooms WHERE code = ${code}`);
  if (!r) refuse('Bunday xona topilmadi', 'NO_ROOM');
  const state = JSON.parse(r.state);
  return { ...r, state: r.status === 'lobby' ? state : upgrade(state) };
}
// Faqat hech kim oraga kirmagan bo'lsa yozadi
async function save(r) {
  const res = await db.run(sql`UPDATE rooms SET v = ${r.v + 1}, status = ${r.status}, host = ${r.host}, state = ${JSON.stringify(r.state)}, at = ${r.at}, deadline = ${r.deadline}, pub = ${r.pub}, due = ${r.due}
    WHERE code = ${r.code} AND v = ${r.v}`);
  if (!res.rowsAffected) return false;
  r.v++;
  return true;
}
// O'qi, o'zgartir, yoz. Ikki odam bir vaqtda bossa, qaytadan urinadi.
async function change(code, fn) {
  for (let k = 0; k < 5; k++) {
    const r = await load(code), was = r.status;
    if (await fn(r) === false) return r;
    if (await save(r)) { await after(r, was); return r; }
  }
  refuse('Server band, yana bir bosing', 'BUSY');
}

function stamp(r, now = Date.now()) {
  const s = r.state;
  r.at = now;
  const ms = turnMs(s), hold = s.hold ? EVENT_MS : 0;
  r.deadline = ms && now + ms + hold;
  if (hold) { s.hold = 0; r.at += hold; } // voqea kartasi ko'rilguncha hamma kutadi
  if (s.phase === 'over') r.status = 'over';
}
// Bot yoki vaqti tugagan odam o'rniga bitta yurish
function tick(r, now, gone) {
  if (r.status !== 'play') return false;
  const s = r.state, i = actor(s), p = s.players[i];
  if (p.bot || p.away) {
    if (now - r.at < BOT_MS) return false;
    act(s, i, p.bot ? botMove(s, i) : autoMove(s, i));
  } else {
    if (r.deadline ? now < r.deadline : !gone || now - r.at < GONE_MS) return false;
    act(s, i, autoMove(s, i));
    p.miss = r.deadline ? (p.miss || 0) + 1 : 2;
    if (p.miss >= 2) p.away = true;
  }
  stamp(r, now);
  return true;
}

async function after(r, was) {
  const s = r.state;
  if (r.status === 'over' && was === 'play') {
    const people = s.players.filter((p) => !p.bot);
    for (const p of people) await onlineResult(p.id, s.rank.findIndex((i) => s.players[i] === p), people.length, s.opts.map);
  }
  if (r.status === 'lobby' && was === 'over') for (const p of s.players) if (!p.bot) await setRoom(p.id, r.code);
  if (r.status !== 'play') return;
  const p = s.players[actor(s)];
  if (p.bot || p.away || await cache.get(`seen:${r.code}:${p.id}`)) return;
  if (!await cache.add(`ping:${r.code}:${p.id}`, 1, { ttl: 240 })) return;
  await tell(p.id, '🎲 Manapoliyada navbat sizda! Do\'stlaringiz kutyapti.', r.code, 'O\'yinga qaytish');
}

export const leftOf = (r) => Math.max(0, (r.status === 'lobby' ? (r.pub ? r.state.start : r.due) : r.deadline) - Date.now());
// Mijozga: Telegram ID larsiz
export function view(r, uid) {
  const s = r.state, list = s.players;
  return {
    code: r.code, v: r.v, status: r.status, host: r.host === uid, me: list.findIndex((p) => p.id === uid),
    left: leftOf(r), pub: !!r.pub, due: r.due,
    state: { ...s, players: list.map(({ id, ...p }) => ({ ...p, host: id === r.host })) },
  };
}

const freePiece = (l) => { for (let k = 0; k < MAX; k++) if (!l.some((p) => p.piece === k)) return k; return 0; };
const seat = async (u, l) => { const { frame, lv } = await look(u.id); return { id: u.id, name: u.name, photo: u.photo, bot: false, piece: freePiece(l), frame, lv }; };
const addBot = (l) => l.push({ id: 0, name: BOTS.find((n) => !l.some((p) => p.name === n)), photo: '', bot: true, piece: freePiece(l) });
// Pullik xarita: sotib olingan yoki bugun bepul bo'lsa ochiladi
const mapFor = async (u, map) => (MAPS[map] && owns({ own: (await look(u.id)).own }, 'map', map, nowDay()) ? map : 'uz');

// Belgilangan vaqt: 3 daqiqadan 14 kungacha
function checkDue(due) {
  if (!due) return 0;
  due = Math.floor(+due / 60000) * 60000;
  const d = due - Date.now();
  if (!(d >= 120000)) refuse('Vaqt kamida 3 daqiqadan keyin bo\'lsin', 'DUE');
  if (d > DAYS * 86400e3) refuse(`Ko'pi bilan ${DAYS} kun oldin belgilash mumkin`, 'DUE');
  return due;
}
const plan = (code, uid) => db.run(sql`INSERT INTO plans (id, code, uid) VALUES (${`${code}:${uid}`}, ${code}, ${uid}) ON CONFLICT (id) DO NOTHING`);
const dropPlans = (code) => db.run(sql`DELETE FROM plans WHERE code = ${code}`);
export async function create(u, limit, map, pub = 0, when = 0, turn = TURN) {
  const due = checkDue(when);
  if (due) {
    const { c } = await db.get(sql`SELECT count(*) AS c FROM rooms WHERE host = ${u.id} AND due > 0 AND status = 'lobby'`);
    if (c >= PLANS) refuse(`Birdaniga ${PLANS} ta o'yin belgilash mumkin. Avval bittasini bekor qiling`, 'MANY');
  } else await quitOld(u, '');
  const state = { limit: LIMITS.includes(limit) ? limit : 30, turn: turnOf(turn), map: await mapFor(u, map), players: [await seat(u, [])], ...(pub && { start: Date.now() + QUICK_MS }) };
  for (let k = 0; k < 6; k++) {
    const code = Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
    const res = await db.run(sql`INSERT INTO rooms (code, host, state, at, pub, due) VALUES (${code}, ${u.id}, ${JSON.stringify(state)}, ${Date.now()}, ${pub}, ${due}) ON CONFLICT (code) DO NOTHING`);
    if (res.rowsAffected) { await (due ? plan(code, u.id) : setRoom(u.id, code)); return load(code); }
  }
  refuse('Xona ochilmadi, yana urinib ko\'ring', 'BUSY');
}
async function quitOld(u, code) {
  const me = await db.get(sql`SELECT room FROM users WHERE id = ${u.id}`);
  if (me?.room && me.room !== code) { try { await leave(u, me.room); } catch (e) { if (!(e instanceof EndpointError)) throw e; } }
}
export async function join(u, code) {
  const r0 = await load(code);
  if (!r0.state.players.some((p) => p.id === u.id)) {
    if (r0.status !== 'lobby') refuse('Bu xonada o\'yin boshlanib ketgan', 'STARTED');
    if (!r0.due) await quitOld(u, code);
  }
  const mine = await seat(u, []);
  let fresh = false;
  const r = await change(code, (r) => {
    const l = r.state.players;
    fresh = !l.some((p) => p.id === u.id);
    if (!fresh) return false;
    if (r.status !== 'lobby') refuse('Bu xonada o\'yin boshlanib ketgan', 'STARTED');
    if (l.length >= MAX) {
      const b = l.findIndex((p) => p.bot);
      if (b < 0) refuse('Xona to\'lgan', 'FULL');
      l.splice(b, 1);
    }
    l.push({ ...mine, piece: freePiece(l) });
    r.at = Date.now();
    if (r.pub) r.state.start = Math.min(r.state.start, r.at + (l.length >= QUICK_N ? 3000 : 12000)); // raqib topildi, uzoq kutmaymiz
  });
  if (r.due && r.status === 'lobby') {
    await plan(code, u.id);
    if (fresh) {
      await tell(u.id, `✅ <b>Yozildingiz!</b>\n\n${infoText(r)}\n\nBoshlanishiga 2 daqiqa qolganda eslataman.`, code, 'O\'yinni ko\'rish');
      const h = r.state.players.find((p) => p.id === r.host);
      if (h && h.id !== u.id) await tell(h.id, `🙌 <b>${html(u.name)}</b> o'yiningizga qo'shildi!\n\n${infoText(r)}`, code, 'O\'yinni ko\'rish');
    }
  } else if (r.status !== 'over') await setRoom(u.id, code);
  return r;
}
// Havoladan kelgan odam: qo'shmasdan faqat ko'rsatadi. busy: hozir boshqa o'yinda o'ynayapti
export async function peek(u, code) {
  let r = await load(code);
  if (r.due && r.status === 'lobby' && Date.now() >= r.due) r = await startDue(code);
  const row = await db.get(sql`SELECT r.status AS st FROM users u JOIN rooms r ON r.code = u.room WHERE u.id = ${u.id} AND u.room <> ${code}`);
  return { ...view(r, u.id), busy: row?.st === 'play' && !r.due };
}
// Mening belgilangan o'yinlarim, yaqini birinchi
export async function plansOf(id) {
  const l = await db.all(sql`SELECT r.code AS code, r.due AS due, r.host AS host, r.state AS state FROM plans p JOIN rooms r ON r.code = p.code WHERE p.uid = ${id} AND r.status = 'lobby' AND r.due > 0 ORDER BY r.due LIMIT 6`);
  return l.map((r) => { const s = JSON.parse(r.state); return { code: r.code, due: r.due, left: Math.max(0, r.due - Date.now()), host: r.host === id, map: s.map || 'uz', n: s.players.length }; });
}
// Vaqti kelgan o'yinni boshlaydi. Hali kirmaganlar o'rnida bot yurib turadi, ularga xabar boradi.
export async function startDue(code) {
  let mine = false;
  const r = await change(code, async (r) => {
    mine = false;
    if (r.status !== 'lobby' || !r.due || r.due > Date.now()) return false;
    const l = r.state.players;
    if (l.length < 2) while (l.length < 3) addBot(l);
    const here = new Set();
    for (const p of l) if (!p.bot && await cache.get(`seen:${code}:${p.id}`)) here.add(p.id);
    begin(r);
    for (const p of r.state.players) if (!p.bot && !here.has(p.id)) p.away = true;
    mine = true;
  });
  if (mine) await launched(r);
  return r;
}
async function launched(r) {
  await dropPlans(r.code);
  for (const p of r.state.players) if (!p.bot) {
    // boshqa o'yin ichida bo'lsa, uni buzmaymiz: xabardagi tugma orqali kiradi
    await db.run(sql`UPDATE users SET room = ${r.code} WHERE id = ${p.id} AND (room = '' OR room NOT IN (SELECT code FROM rooms WHERE status = 'play'))`);
    if (p.away) await tell(p.id, '🚀 <b>O\'yin boshlandi!</b>\nSiz kelguncha o\'rningizda bot yurib turibdi. Tezroq kiring!', r.code, 'O\'yinga kirish');
  }
}
// Har daqiqada: yaqinlashganlarga eslatma, vaqti kelganini boshlash
export async function soon() {
  const now = Date.now(), l = await db.all(sql`SELECT code, due, told FROM rooms WHERE due > 0 AND due <= ${now + SOON_MS} AND status = 'lobby' ORDER BY due LIMIT 60`);
  let told = 0, started = 0;
  for (const x of l) try {
    if (x.due <= Date.now()) { if ((await startDue(x.code)).status === 'play') started++; continue; }
    if (x.told || !(await db.run(sql`UPDATE rooms SET told = 1 WHERE code = ${x.code} AND told = 0`)).rowsAffected) continue;
    const r = await load(x.code), min = Math.max(1, Math.round((r.due - Date.now()) / 60000));
    await tellAll(r.state.players, 0, `⏰ <b>O'yin ${min} daqiqadan keyin boshlanadi!</b>\n\n${infoText(r)}`, r.code, 'O\'yinga kirish');
    told++;
  } catch (e) { console.warn('belgilangan o\'yin', x.code, e.message); }
  return { told, started };
}
// Guruhga ulashish uchun tayyor xabar
export async function share(u, code) {
  const r = await load(code);
  if (r.status !== 'lobby') refuse('O\'yin boshlanib ketgan', 'STARTED');
  return { id: await prepare(u, r) };
}
// Egasi belgilangan o'yinni bekor qiladi
export async function cancel(u, code) {
  const r = await load(code);
  if (r.host !== u.id) refuse('Buni faqat xona egasi qiladi');
  if (r.status !== 'lobby' || !r.due) refuse('O\'yin boshlanib ketgan', 'STARTED');
  const res = await db.run(sql`DELETE FROM rooms WHERE code = ${code} AND v = ${r.v}`);
  if (!res.rowsAffected) refuse('Server band, yana bir bosing', 'BUSY');
  await dropPlans(code);
  await tellAll(r.state.players, u.id, `😔 <b>${html(u.name)}</b> ${whenText(r.due)}dagi o'yinni bekor qildi.`, '', 'O\'zim o\'yin ochaman');
}
// Tez o'yin: ochiq xonaga kiradi, bo'lmasa o'zi ochadi. Vaqti kelganda poll() uni boshlaydi.
export async function quick(u, map) {
  const list = await db.all(sql`SELECT code, state, host FROM rooms WHERE pub = 1 AND status = 'lobby' AND at > ${Date.now() - QUICK_MS} ORDER BY at LIMIT 8`);
  for (const x of list) {
    const l = JSON.parse(x.state).players;
    if (l.length >= QUICK_N && !l.some((p) => p.id === u.id)) continue;
    try { return await join(u, x.code); } catch (e) { if (!(e instanceof EndpointError)) throw e; } // orada boshlanib ketgan
  }
  return create(u, 20, map || mapOfDay(nowDay()), 1);
}
function begin(r) {
  const s = r.state, l = s.players;
  for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; }
  r.state = newGame(l, { limit: s.limit, map: s.map });
  r.state.opts.turn = turnOf(s.turn);
  r.status = 'play'; r.pub = 0; r.due = 0;
  stamp(r);
}
export async function leave(u, code) {
  let name = '';
  const r = await change(code, (r) => {
    const l = r.state.players, i = l.findIndex((p) => p.id === u.id);
    if (i < 0) return false;
    if (r.status === 'lobby') {
      l.splice(i, 1);
      const h = l.find((p) => !p.bot);
      if (r.host === u.id) r.host = h ? h.id : 0;
      name = u.name;
    } else if (r.status === 'play') {
      if (l[i].out) return false;
      act(r.state, i, { t: 'quit' });
      stamp(r);
    } else l[i].gone = true; // tugagan o'yin: "Yana o'ynash"da joyi bo'shaydi
  });
  await dropRoom(u.id, code);
  await db.run(sql`DELETE FROM plans WHERE id = ${`${code}:${u.id}`}`);
  if (r.status === 'lobby' && !r.host) await db.run(sql`DELETE FROM rooms WHERE code = ${code} AND host = 0`);
  else if (r.due && name && r.status === 'lobby') await tell(r.host, `👋 <b>${html(name)}</b> o'yindan chiqdi.\n\n${infoText(r)}`, code, 'O\'yinni ko\'rish');
}
// O'yin tugagach o'sha odamlar bilan yana kutish zaliga qaytish
export const again = (u, code) => change(code, (r) => {
  const s = r.state;
  if (r.status === 'lobby') return false;
  if (r.status !== 'over') refuse('O\'yin hali tugamagan');
  const l = s.players.filter((p) => p.bot || !p.gone).map((p) => ({ id: p.id, name: p.name, photo: p.photo, bot: p.bot, piece: p.piece, frame: p.frame, lv: p.lv }));
  if (!l.some((p) => p.id === u.id)) refuse('Siz bu xonadan chiqqansiz');
  r.state = { limit: s.opts.limit, turn: turnOf(s.opts.turn), map: s.opts.map, players: l };
  r.status = 'lobby'; r.at = Date.now(); r.deadline = 0; r.due = 0;
  if (!l.some((p) => p.id === r.host)) r.host = u.id;
});
export async function lobby(u, code, op, x) {
  const r = await change(code, (r) => order(r, u, op, x));
  if (op === 'due') { await db.run(sql`UPDATE rooms SET told = 0 WHERE code = ${code}`); await tellAll(r.state.players, u.id, `🔁 <b>O'yin vaqti o'zgardi.</b>\n\n${infoText(r)}`, code, 'O\'yinni ko\'rish'); }
  if (op === 'start' && r.status === 'play') await launched(r);
  return r;
}
async function order(r, u, op, x) {
  const s = r.state, l = s.players, me = l.find((p) => p.id === u.id);
  if (r.status !== 'lobby') refuse('O\'yin boshlangan', 'STARTED');
  if (!me) refuse('Siz bu xonada emassiz');
  r.at = Date.now();
  if (r.pub) refuse('O\'yin hozir boshlanadi');
  if (op === 'piece') {
    if (!Number.isInteger(x) || x < 0 || x >= MAX || l.some((p) => p.piece === x && !p.bot && p !== me)) refuse('Bu dona band');
    const b = l.find((p) => p.piece === x && p.bot);
    if (b) b.piece = me.piece;
    me.piece = x;
    return;
  }
  if (r.host !== u.id) refuse('Buni faqat xona egasi qiladi');
  if (op === 'bot') {
    if (l.length >= MAX) refuse('Xona to\'lgan', 'FULL');
    addBot(l);
  } else if (op === 'kick') { // x: rang raqami, u har odamda boshqacha. Tartib raqami esa orada siljib ketishi mumkin
    const k = l.findIndex((p) => p.piece === x);
    if (k < 0 || l[k] === me) refuse('Bunday o\'yinchi yo\'q');
    const [p] = l.splice(k, 1);
    if (!p.bot) { await dropRoom(p.id, r.code); await db.run(sql`DELETE FROM plans WHERE id = ${`${r.code}:${p.id}`}`); }
  } else if (op === 'due') {
    if (!r.due) refuse('Bu o\'yinga vaqt belgilanmagan');
    r.due = checkDue(x);
  } else if (op === 'limit') {
    s.limit = LIMITS.includes(x) ? x : 30;
  } else if (op === 'turn') {
    s.turn = turnOf(x);
  } else if (op === 'map') {
    s.map = await mapFor(u, x);
  } else if (op === 'start') {
    if (l.length < 2) refuse('Kamida 2 kishi kerak. Do\'st chaqiring yoki bot qo\'shing');
    const was = r.due, here = new Set();
    if (was) for (const p of l) if (p.id === u.id || (!p.bot && await cache.get(`seen:${r.code}:${p.id}`))) here.add(p.id);
    begin(r);
    if (was) for (const p of r.state.players) if (!p.bot && !here.has(p.id)) p.away = true;
  } else refuse('Noma\'lum buyruq');
}

const seen = (r, uid) => cache.set(`seen:${r.code}:${uid}`, 1, { ttl: SEEN_S });
export async function poll(u, code) {
  let r = await load(code);
  if (r.state.players.some((p) => p.id === u.id)) await seen(r, u.id);
  if (await cache.add(`on:${u.id}`, 1, { ttl: 60 })) await db.run(sql`UPDATE users SET seen = ${Date.now()} WHERE id = ${u.id}`);
  if (r.due && r.status === 'lobby' && Date.now() >= r.due) return startDue(code);
  if (r.status === 'lobby' && !r.pub && !r.due && r.state.players.some((p) => p.id === u.id)) { // egasi yo'qolib qolsa, xona qotib qolmasin
    if (r.host === u.id) await cache.set(`host:${code}`, 1, { ttl: HOST_S });
    else if (await cache.add(`host:${code}`, 1, { ttl: HOST_S })) return change(code, (x) => { if (x.status !== 'lobby' || x.host === u.id || !x.state.players.some((p) => p.id === u.id)) return false; x.host = u.id; });
  }
  if (r.pub && r.status === 'lobby' && Date.now() >= r.state.start) {
    return change(code, (x) => {
      if (x.status !== 'lobby' || !x.pub) return false;
      while (x.state.players.length < QUICK_N) addBot(x.state.players);
      begin(x);
    });
  }
  const now = Date.now(), i = r.status === 'play' ? actor(r.state) : -1, p = r.state.players[i];
  const gone = !!p && !p.bot && !p.away && !r.deadline && now - r.at >= GONE_MS && !await cache.get(`seen:${code}:${p.id}`);
  if (p && (p.bot || p.away ? now - r.at >= BOT_MS : r.deadline ? now >= r.deadline : gone)) r = await change(code, (x) => tick(x, Date.now(), gone && x.v === r.v));
  return r;
}
export async function play(u, code, a) {
  const r = await change(code, (r) => {
    if (r.status !== 'play') refuse('O\'yin tugagan', 'OVER');
    const s = r.state, i = s.players.findIndex((p) => p.id === u.id);
    if (i < 0) refuse('Siz bu o\'yinda emassiz');
    if (a?.t === 'quit') refuse('Chiqish uchun menyudan foydalaning');
    try { act(s, i, a || {}); } catch (e) { if (e instanceof GameError) refuse(e.message, 'RULE'); throw e; }
    if (a.t === 'emote') return;
    s.players[i].miss = 0;
    s.players[i].away = false;
    stamp(r);
  });
  await seen(r, u.id);
  return r;
}
// Ulanib qolgan odam qaytganda bot o'rnidan turadi
export const back = (u, code) => change(code, (r) => {
  const p = r.state.players.find((p) => p.id === u.id);
  if (r.status !== 'play' || !p?.away) return false;
  p.away = false; p.miss = 0;
  if (r.state.players[actor(r.state)] === p) stamp(r); // boshqaning navbati bo'lsa, uning vaqtiga tegmaymiz
});
