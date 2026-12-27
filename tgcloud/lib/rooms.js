// Onlayn xonalar. Hamma yurish serverda tekshiriladi, telefon faqat ko'rsatadi.
import { api, cache, kv, EndpointError } from 'sdk';
import { db, sql } from 'sdk/db';
import { newGame, act, actor, botMove, autoMove, upgrade, GameError } from './engine.js';

export const MAX = 6;
const BOT_MS = 1900, EVENT_MS = 11000, SEEN_S = 25;
const LIMIT_MS = { auction: 20000, trade: 60000, turn: 60000 };
const LIMITS = [0, 20, 30, 50];
const BOTS = ['Zokir bot', 'Malika bot', 'Hoji bot', 'Nodira bot', 'Usta bot', 'Laylo bot'];
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const refuse = (text, code = 'NO') => { throw new EndpointError(text, { code }); };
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

export async function load(code) {
  if (!/^[A-Z0-9]{5}$/.test(code || '')) refuse('Xona kodi 5 ta belgi bo\'ladi', 'NO_ROOM');
  const r = await db.get(sql`SELECT code, v, status, host, state, at, deadline FROM rooms WHERE code = ${code}`);
  if (!r) refuse('Bunday xona topilmadi', 'NO_ROOM');
  const state = JSON.parse(r.state);
  return { ...r, state: r.status === 'lobby' ? state : upgrade(state) };
}
// Faqat hech kim oraga kirmagan bo'lsa yozadi
async function save(r) {
  const res = await db.run(sql`UPDATE rooms SET v = ${r.v + 1}, status = ${r.status}, host = ${r.host}, state = ${JSON.stringify(r.state)}, at = ${r.at}, deadline = ${r.deadline}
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
  r.deadline = now + (s.trade ? LIMIT_MS.trade : LIMIT_MS[s.phase] || LIMIT_MS.turn);
  if (s.hold) { s.hold = 0; r.at += EVENT_MS; r.deadline += EVENT_MS; } // voqea kartasi ko'rilguncha hamma kutadi
  if (s.phase === 'over') r.status = 'over';
}
// Bot yoki vaqti tugagan odam o'rniga bitta yurish
function tick(r, now) {
  if (r.status !== 'play') return false;
  const s = r.state, i = actor(s), p = s.players[i];
  if (p.bot || p.away) {
    if (now - r.at < BOT_MS) return false;
    act(s, i, p.bot ? botMove(s, i) : autoMove(s, i));
  } else {
    if (now < r.deadline) return false;
    act(s, i, autoMove(s, i));
    p.miss = (p.miss || 0) + 1;
    if (p.miss >= 2) p.away = true;
  }
  stamp(r, now);
  return true;
}

async function after(r, was) {
  const s = r.state;
  if (r.status === 'over' && was === 'play') {
    const people = s.players.filter((p) => !p.bot);
    for (const p of people) {
      const place = s.rank.findIndex((i) => s.players[i] === p), win = place === 0;
      // Reytingga faqat kamida ikki tirik odam o'ynagan o'yin kiradi
      const pts = people.length > 1 ? [30, 15, 8, 5, 3, 1][place] : 0, cnt = people.length > 1 ? 1 : 0;
      await db.run(sql`UPDATE users SET games = games + ${cnt}, wins = wins + ${win ? cnt : 0}, points = points + ${pts}, room = '' WHERE id = ${p.id}`);
    }
  }
  if (r.status === 'lobby' && was === 'over') for (const p of s.players) if (!p.bot) await setRoom(p.id, r.code);
  if (r.status !== 'play') return;
  const p = s.players[actor(s)];
  if (p.bot || p.away || await cache.get(`seen:${r.code}:${p.id}`)) return;
  if (!await cache.add(`ping:${r.code}:${p.id}`, 1, { ttl: 240 })) return;
  const url = await kv.get('app_url');
  if (!url) return;
  try {
    await api.sendMessage({ chat_id: p.id, text: '🎲 Manapoliyada navbat sizda! Do\'stlaringiz kutyapti.', reply_markup: { inline_keyboard: [[{ text: 'O\'yinga qaytish', web_app: { url: `${url}?room=${r.code}` } }]] } });
  } catch (e) { console.warn('xabar bormadi', e.code); } // botga /start bosmagan odam
}

// Mijozga: Telegram ID larsiz
export function view(r, uid) {
  const s = r.state, list = s.players;
  return {
    code: r.code, v: r.v, status: r.status, host: r.host === uid, me: list.findIndex((p) => p.id === uid),
    left: Math.max(0, r.deadline - Date.now()),
    state: { ...s, players: list.map(({ id, ...p }) => ({ ...p, host: id === r.host })) },
  };
}

const freePiece = (l) => { for (let k = 0; k < MAX; k++) if (!l.some((p) => p.piece === k)) return k; return 0; };
const seat = (u, l) => ({ id: u.id, name: u.name, photo: u.photo, bot: false, piece: freePiece(l) });

export async function create(u, limit) {
  await quitOld(u, '');
  const state = { limit: LIMITS.includes(limit) ? limit : 30, players: [seat(u, [])] };
  for (let k = 0; k < 6; k++) {
    const code = Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
    const res = await db.run(sql`INSERT INTO rooms (code, host, state, at) VALUES (${code}, ${u.id}, ${JSON.stringify(state)}, ${Date.now()}) ON CONFLICT (code) DO NOTHING`);
    if (res.rowsAffected) { await setRoom(u.id, code); return load(code); }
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
    await quitOld(u, code);
  }
  const r = await change(code, (r) => {
    const l = r.state.players;
    if (l.some((p) => p.id === u.id)) return false;
    if (r.status !== 'lobby') refuse('Bu xonada o\'yin boshlanib ketgan', 'STARTED');
    if (l.length >= MAX) {
      const b = l.findIndex((p) => p.bot);
      if (b < 0) refuse('Xona to\'lgan', 'FULL');
      l.splice(b, 1);
    }
    l.push(seat(u, l));
    r.at = Date.now();
  });
  if (r.status !== 'over') await setRoom(u.id, code);
  return r;
}
export async function leave(u, code) {
  const r = await change(code, (r) => {
    const l = r.state.players, i = l.findIndex((p) => p.id === u.id);
    if (i < 0) return false;
    if (r.status === 'lobby') {
      l.splice(i, 1);
      const h = l.find((p) => !p.bot);
      if (r.host === u.id) r.host = h ? h.id : 0;
    } else if (r.status === 'play') {
      if (l[i].out) return false;
      act(r.state, i, { t: 'quit' });
      stamp(r);
    } else l[i].gone = true; // tugagan o'yin: "Yana o'ynash"da joyi bo'shaydi
  });
  await setRoom(u.id, '');
  if (r.status === 'lobby' && !r.host) await db.run(sql`DELETE FROM rooms WHERE code = ${code} AND host = 0`);
}
// O'yin tugagach o'sha odamlar bilan yana kutish zaliga qaytish
export const again = (u, code) => change(code, (r) => {
  const s = r.state;
  if (r.status === 'lobby') return false;
  if (r.status !== 'over') refuse('O\'yin hali tugamagan');
  const l = s.players.filter((p) => p.bot || !p.gone).map((p) => ({ id: p.id, name: p.name, photo: p.photo, bot: p.bot, piece: p.piece }));
  if (!l.some((p) => p.id === u.id)) refuse('Siz bu xonadan chiqqansiz');
  r.state = { limit: s.opts.limit, players: l };
  r.status = 'lobby'; r.at = Date.now(); r.deadline = 0;
  if (!l.some((p) => p.id === r.host)) r.host = u.id;
});
export const lobby = (u, code, op, x) => change(code, (r) => {
  const s = r.state, l = s.players, me = l.find((p) => p.id === u.id);
  if (r.status !== 'lobby') refuse('O\'yin boshlangan', 'STARTED');
  if (!me) refuse('Siz bu xonada emassiz');
  r.at = Date.now();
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
    l.push({ id: 0, name: BOTS.find((n) => !l.some((p) => p.name === n)), photo: '', bot: true, piece: freePiece(l) });
  } else if (op === 'kick') {
    if (!l[x] || l[x] === me) refuse('Bunday o\'yinchi yo\'q');
    l.splice(x, 1);
  } else if (op === 'limit') {
    s.limit = LIMITS.includes(x) ? x : 30;
  } else if (op === 'start') {
    if (l.length < 2) refuse('Kamida 2 kishi kerak. Do\'st chaqiring yoki bot qo\'shing');
    for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; }
    r.state = newGame(l, { limit: s.limit });
    r.status = 'play';
    stamp(r);
  } else refuse('Noma\'lum buyruq');
});

const seen = (r, uid) => cache.set(`seen:${r.code}:${uid}`, 1, { ttl: SEEN_S });
export async function poll(u, code) {
  let r = await load(code);
  await seen(r, u.id);
  const now = Date.now(), i = r.status === 'play' ? actor(r.state) : -1, p = r.state.players[i];
  if (p && (p.bot || p.away ? now - r.at >= BOT_MS : now >= r.deadline)) r = await change(code, (x) => tick(x, Date.now()));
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
  stamp(r);
});
