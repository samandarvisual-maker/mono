// Har kunlik qiziqish: sovg'a, vazifalar, daraja, do'kon. Sof funksiyalar, server ham, telefon ham ishlatadi.
import { MAPS, MAP_KEYS } from './maps.js';

export const dayOf = (ms) => Math.floor((ms + 5 * 36e5) / 864e5); // Toshkent vaqti bilan kun
export const weekOf = (day) => Math.floor((day + 3) / 7); // dushanbadan boshlanadi
export const weekEnds = (day) => (weekOf(day) + 1) * 7 - 3 - day; // necha kun qoldi

export const GIFTS = [20, 30, 40, 60, 80, 100, 200]; // 7 kunlik sovg'a
export const levelOf = (xp) => Math.floor(Math.sqrt(xp / 40)) + 1;
export const xpFor = (lv) => 40 * (lv - 1) ** 2;
export const TITLES = [[1, 'Yangi kelgan'], [3, 'Savdogar'], [6, 'Ishbilarmon'], [10, 'Boyvachcha'], [15, 'Magnat'], [22, 'Shahar egasi'], [30, 'Afsona']];
export const titleOf = (lv) => TITLES.findLast(([l]) => lv >= l)[1];

// Haftalik liga: onlayn o'yin ochkolari. Dushanba kuni o'ringa qarab gavhar beriladi.
export const LEAGUE = [[1, 300], [3, 200], [10, 120], [50, 60], [1e9, 20]];
export const leaguePrize = (place) => LEAGUE.find(([p]) => place <= p)[1];

export const QUESTS = {
  buy: { x: '8 ta mulk sotib oling', n: 8, g: 20, k: 0 }, build: { x: '6 ta uy quring', n: 6, g: 25, k: 0 }, rent: { x: 'Ijaradan 400 tanga yig\'ing', n: 400, g: 25, k: 0 },
  dbl: { x: '5 marta juft zar tashlang', n: 5, g: 20, k: 0 }, event: { x: '4 ta voqeani ko\'ring', n: 4, g: 20, k: 0 },
  deal: { x: '1 ta savdoni kelishtiring', n: 1, g: 30, k: 1 }, palace: { x: '1 ta saroy quring', n: 1, g: 40, k: 1 }, set: { x: '1 ta rangni to\'ldiring', n: 1, g: 35, k: 1 }, finish: { x: '2 ta o\'yinni oxirigacha o\'ynang', n: 2, g: 40, k: 1 },
  win: { x: '1 marta g\'olib bo\'ling', n: 1, g: 50, k: 2 }, online: { x: '1 ta onlayn o\'yin o\'ynang', n: 1, g: 50, k: 2 }, today: { x: 'Bugungi xaritada 1 ta o\'yin tugating', n: 1, g: 50, k: 2 },
};
export const CHEST = 60; // uchala vazifa uchun qo'shimcha

const hash = (n) => { let h = (n ^ 0x9e3779b9) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
export const questsOf = (day, id) => [0, 1, 2].map((k) => { const l = Object.keys(QUESTS).filter((q) => QUESTS[q].k === k); return l[hash(day * 31 + (id % 1e6) * 7 + k * 101) % l.length]; });
// Har kuni bitta pullik xarita hammaga bepul
const PAID = MAP_KEYS.filter((k) => MAPS[k].price);
export const mapOfDay = (day) => PAID[day % PAID.length];

export const FRAMES = { gold: ['Oltin', 100], ice: ['Muz', 150], fire: ['Olov', 200], leaf: ['Zumrad', 200], neon: ['Neon', 250], rainbow: ['Kamalak', 300], royal: ['Toj', 500] };
export const DICE = { ruby: ['Yoqut', 80], night: ['Tun', 120], gold: ['Tilla', 200], ice: ['Muz', 200], neon: ['Neon', 250] };
export const priceOf = (kind, id) => (kind === 'map' ? MAPS[id]?.price : kind === 'frame' ? FRAMES[id]?.[1] : kind === 'dice' ? DICE[id]?.[1] : undefined);

export const fresh = () => ({ gems: 100, xp: 0, day: 0, streak: 0, own: [], frame: '', dice: '', q: null, cap: null });
export const today = (m, day, id) => { // kun almashsa, vazifalar yangilanadi
  if (m.q?.day !== day) m.q = { day, ids: questsOf(day, id), p: {}, got: [], chest: 0 };
  if (m.cap?.day !== day) m.cap = { day, games: 0 };
  return m;
};
export const canClaim = (m, day) => m.day < day;
export const nextGift = (m, day) => (m.day === day - 1 ? m.streak % 7 : m.day === day ? (m.streak - 1) % 7 : 0); // bugungi katak
export const owns = (m, kind, id, day) => priceOf(kind, id) === 0 || !id || m.own.includes(`${kind}:${id}`) || (kind === 'map' && mapOfDay(day) === id);

const fail = (t) => { throw new RangeError(t); };
export function claim(m, day) {
  if (!canClaim(m, day)) fail('Bugungi sovg\'a olingan, ertaga keling');
  const k = nextGift(m, day);
  m.streak = m.day === day - 1 ? m.streak + 1 : 1; m.day = day; m.gems += GIFTS[k];
  return GIFTS[k];
}
export function claimQuest(m, id) {
  const q = m.q;
  if (id === 'chest') { if (q.chest || q.got.length < 3) fail('Avval uchala vazifani bajaring'); q.chest = 1; m.gems += CHEST; return CHEST; }
  if (!q.ids.includes(id) || q.got.includes(id) || (q.p[id] || 0) < QUESTS[id].n) fail('Vazifa hali bajarilmagan');
  q.got.push(id); m.gems += QUESTS[id].g; m.xp += 10;
  return QUESTS[id].g;
}
export function buy(m, kind, id, day) {
  const p = priceOf(kind, id);
  if (p === undefined) fail('Bunday narsa yo\'q');
  if (p === 0 || m.own.includes(`${kind}:${id}`)) fail('Bu sizda bor');
  if (m.gems < p) fail(`Yana ${p - m.gems} gavhar kerak`);
  m.gems -= p; m.own.push(`${kind}:${id}`);
  if (kind !== 'map') m[kind] = id;
  return today(m, day, 0);
}
export function wear(m, kind, id, day) {
  if (!['frame', 'dice'].includes(kind) || !owns(m, kind, id, day)) fail('Avval sotib oling');
  m[kind] = id;
}
// Telefon aytgan sonlar: bitta o'yinda bo'lishi mumkin bo'lganidan oshmaydi
const MAX = { buy: 28, build: 60, rent: 6000, dbl: 40, event: 30, deal: 20, palace: 12, set: 7 };
export function progress(m, add, max = MAX) {
  for (const [k, v] of Object.entries(add || {})) if (max[k] && Number.isInteger(v) && v > 0) m.q.p[k] = (m.q.p[k] || 0) + Math.min(v, max[k]);
}
export function gameDone(m, { win, online, place = 0, map }) {
  const day = m.q.day;
  if (!online && ++m.cap.games > 8) return 0; // kuniga 8 ta mahalliy o'yin hisobga olinadi
  progress(m, { finish: 1, win: win ? 1 : 0, online: online ? 1 : 0, today: map === mapOfDay(day) ? 1 : 0 }, { finish: 1, win: 1, online: 1, today: 1 });
  const xp = online ? onlineXp(place) : win ? 35 : 20;
  m.xp += xp;
  return xp;
}

// Onlayn o'yin ochkosi. Raqiblar faqat bot bo'lsa, uchdan biri.
export const leaguePts = (place, humans) => Math.round(([30, 18, 10, 6, 4, 2][place] ?? 1) / (humans > 1 ? 1 : 3));
export const onlineXp = (place) => [70, 50, 40, 30, 25, 20][place] ?? 20;
