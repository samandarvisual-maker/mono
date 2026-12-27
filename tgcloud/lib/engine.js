// Manapoliya o'yin mexanikasi. Sof funksiyalar: server ham, telefon ham shu faylni ishlatadi.
// Holat (state) oddiy JSON. Uni faqat act() o'zgartiradi.

export const CASH = 1500, BONUS = 200, BAIL = 50, JAIL = 10, GOJAIL = 26, SIZE = 32;
export const TRADES_PER_TURN = 3, BID_STEP = 10;

export const GROUPS = {
  A: { name: 'Orolbo\'yi', color: '#9a5b34', build: 50 },
  B: { name: 'Xorazm', color: '#2fa4dc', build: 50 },
  C: { name: 'Mirzacho\'l', color: '#d84f98', build: 100 },
  D: { name: 'Janub', color: '#f0801f', build: 100 },
  E: { name: 'Vodiy', color: '#d3273e', build: 150 },
  F: { name: 'Ipak yo\'li', color: '#eebc12', build: 150 },
  G: { name: 'Poytaxtlar', color: '#2c3ea3', build: 200 },
};

const city = (name, g, price) => ({ k: 'city', name, g, price });
const hub = (name, icon) => ({ k: 'hub', name, icon, price: 200 });
const util = (name, icon) => ({ k: 'util', name, icon, price: 150 });

export const CELLS = [
  { k: 'start', name: 'Start' },
  city('Mo\'ynoq', 'A', 60), { k: 'luck', name: 'Omad' }, city('Nukus', 'A', 70),
  hub('Avtobus', 'bus'),
  city('Urganch', 'B', 100), city('Xiva', 'B', 120), { k: 'tax', name: 'Soliq', amt: 120 },
  city('Guliston', 'C', 140), city('Jizzax', 'C', 140),
  { k: 'jail', name: 'Zindon' },
  city('Navoiy', 'C', 160), util('Elektr', 'bolt'), city('Termiz', 'D', 180), hub('Vokzal', 'train'), city('Qarshi', 'D', 190),
  { k: 'rest', name: 'Choyxona' },
  city('Shahrisabz', 'D', 200), { k: 'chest', name: 'Xazina' }, city('Namangan', 'E', 220), city('Andijon', 'E', 230),
  hub('Metro', 'metro'), city('Farg\'ona', 'E', 240), util('Suv', 'drop'), city('Marg\'ilon', 'F', 260), city('Qo\'qon', 'F', 270),
  { k: 'gojail', name: 'Zindonga!' },
  city('Buxoro', 'F', 300), { k: 'luck', name: 'Omad' }, city('Samarqand', 'G', 350), hub('Aeroport', 'plane'), city('Toshkent', 'G', 400),
];

export const LUCK = [
  { x: 'Videongiz millionta ko\'rildi', cash: 120 },
  { x: 'To\'yga aytishdi, to\'yona berdingiz', cash: -100 },
  { x: 'Svetoforni ko\'rmay qoldingiz, jarima', cash: -50 },
  { x: 'Yo\'l bepul: Samarqandga boring', to: 29 },
  { x: 'Ertalabki avtobus: Xivaga boring', to: 6 },
  { x: 'Startga qayting va bonusni oling', to: 0 },
  { x: 'Eng yaqin bekatga boring', hub: 1 },
  { x: 'Hamyoningiz esdan chiqibdi, 3 katak orqaga', step: -3 },
  { x: 'Qo\'shni ustingizdan yozib beribdi, zindonga', jail: 1 },
  { x: 'Ozodlik qog\'ozi: zindondan bir marta tekin chiqasiz', card: 1 },
  { x: 'Tom ketibdi: har uyga 25, saroyga 100 tanga', fix: [25, 100] },
  { x: 'Chumchuq otib emas, savdo qilib 80 tanga topdingiz', cash: 80 },
];
export const CHEST = [
  { x: 'Buvingiz sandig\'idan pul chiqdi', cash: 100 },
  { x: 'Tug\'ilgan kuningiz: har kim 25 tanga beradi', gift: 25 },
  { x: 'Mahallaga osh berdingiz', cash: -80 },
  { x: 'Telefon ekrani sindi', cash: -70 },
  { x: 'Soliq idorasi adashibdi, pulni qaytardi', cash: 60 },
  { x: 'Bog\'ingizdagi anor yaxshi hosil berdi', cash: 150 },
  { x: 'Ozodlik qog\'ozi: zindondan bir marta tekin chiqasiz', card: 1 },
  { x: 'Qarz bergan do\'stingiz topildi', cash: 50 },
  { x: 'Uyni ta\'mirladingiz: har uyga 20, saroyga 80 tanga', fix: [20, 80] },
];

export class GameError extends Error {}
const no = (m) => { throw new GameError(m); };

export const groupOf = (g) => CELLS.flatMap((c, i) => (c.g === g ? [i] : []));
const HUBS = CELLS.flatMap((c, i) => (c.k === 'hub' ? [i] : []));
const UTILS = CELLS.flatMap((c, i) => (c.k === 'util' ? [i] : []));
const KIN = CELLS.map((c) => (c.g ? groupOf(c.g) : c.k === 'hub' ? HUBS : c.k === 'util' ? UTILS : []));
export const kin = (pos) => KIN[pos];
export const buyable = (pos) => CELLS[pos].price > 0;
export const buildCost = (pos) => GROUPS[CELLS[pos].g].build;
export const loan = (pos) => CELLS[pos].price / 2;
export const redeem = (pos) => Math.ceil(loan(pos) * 1.1);

const RATE = [0.08, 0.4, 1.1, 2.4, 3.1, 3.9];
export function cityRent(pos, lv) {
  const r = CELLS[pos].price * RATE[lv];
  return lv ? Math.round(r / 5) * 5 : Math.round(r);
}
export const owns = (s, i, pos) => s.own[pos] === i;
export const fullSet = (s, i, pos) => KIN[pos].length > 0 && KIN[pos].every((p) => s.own[p] === i);
export const hasBuildings = (s, pos) => !!CELLS[pos].g && KIN[pos].some((p) => s.lv[p] > 0);
export const alive = (s) => s.players.flatMap((p, i) => (p.out ? [] : [i]));

export function rentAt(s, pos, sum = 7) {
  const o = s.own[pos], c = CELLS[pos];
  if (o < 0 || s.mort[pos]) return 0;
  const n = KIN[pos].filter((p) => s.own[p] === o).length;
  if (c.k === 'hub') return 25 * 2 ** (n - 1);
  if (c.k === 'util') return sum * (n > 1 ? 10 : 4);
  return cityRent(pos, s.lv[pos]) * (!s.lv[pos] && fullSet(s, o, pos) ? 2 : 1);
}
export function worth(s, i) {
  let w = s.players[i].cash;
  CELLS.forEach((c, p) => {
    if (s.own[p] !== i) return;
    w += s.mort[p] ? c.price / 2 : c.price;
    if (s.lv[p]) w += s.lv[p] * buildCost(p);
  });
  return w;
}

export function newGame(players, opts = {}) {
  const s = {
    opts: { limit: opts.limit || 0 },
    players: players.map((p, i) => ({
      id: p.id ?? i, name: p.name, bot: !!p.bot, piece: p.piece ?? i, photo: p.photo || '',
      cash: CASH, pos: 0, jail: 0, card: 0, out: false,
    })),
    cur: 0, phase: 'roll', dice: [3, 4], dbl: 0, again: false, round: 1, trades: 0,
    own: CELLS.map(() => -1), lv: CELLS.map(() => 0), mort: CELLS.map(() => 0),
    debt: null, auc: null, trade: null, log: [], n: 0, winner: -1, rank: [],
  };
  ev(s, 'turn', { p: 0 });
  return s;
}

function ev(s, t, o = {}) {
  s.n++;
  s.log.push({ n: s.n, t, ...o, c: s.players.map((p) => p.cash) });
  if (s.log.length > 60) s.log.splice(0, s.log.length - 60);
}

// Hozir kim qaror qilishi kerak
export function actor(s) {
  if (s.phase === 'over') return -1;
  if (s.trade) return s.trade.to;
  if (s.phase === 'auction') return s.auc.in[s.auc.k];
  return s.cur;
}

function done(s) {
  s.debt = null;
  if (s.phase === 'over') return;
  if (s.players[s.cur].out) return next(s);
  s.phase = s.again && !s.players[s.cur].jail ? 'roll' : 'end';
}
function next(s) {
  let i = s.cur;
  do {
    i = (i + 1) % s.players.length;
    if (i === 0) s.round++;
  } while (s.players[i].out);
  if (s.opts.limit && s.round > s.opts.limit) return finish(s);
  Object.assign(s, { cur: i, phase: 'roll', dbl: 0, again: false, trades: 0, debt: null, auc: null });
  ev(s, 'turn', { p: i });
}
function finish(s) {
  const left = alive(s).sort((a, b) => worth(s, b) - worth(s, a));
  s.rank = [...left, ...s.rank];
  Object.assign(s, { phase: 'over', winner: s.rank[0], trade: null, auc: null, debt: null });
  ev(s, 'over', { p: s.winner });
}

function charge(s, i, amt, to, why, move = 0) {
  const p = s.players[i];
  if (p.cash < amt) {
    s.phase = 'debt';
    s.debt = { amt, to, why, move };
    ev(s, 'debt', { p: i, amt, to });
    return false;
  }
  p.cash -= amt;
  if (to >= 0) s.players[to].cash += amt;
  ev(s, 'pay', { p: i, to, amt, why, pos: p.pos });
  return true;
}
function toJail(s, i) {
  const p = s.players[i], from = p.pos;
  p.pos = JAIL; p.jail = 1;
  s.again = false;
  ev(s, 'jail', { p: i, from });
  done(s);
}
function goTo(s, i, to, dir, rng) {
  const p = s.players[i], from = p.pos;
  p.pos = to;
  const pass = dir > 0 && to <= from;
  if (pass) p.cash += BONUS;
  ev(s, 'move', { p: i, from, to, dir, pass });
  land(s, i, rng);
}
const step = (s, i, n, rng) => goTo(s, i, (s.players[i].pos + n + SIZE) % SIZE, Math.sign(n), rng);

function land(s, i, rng) {
  const p = s.players[i], c = CELLS[p.pos];
  if (c.price) {
    const o = s.own[p.pos];
    if (o < 0) { s.phase = 'buy'; return; }
    if (o === i || s.mort[p.pos]) return done(s);
    if (charge(s, i, rentAt(s, p.pos, s.dice[0] + s.dice[1]), o, 'rent')) done(s);
    return;
  }
  if (c.k === 'tax') { if (charge(s, i, c.amt, -1, 'tax')) done(s); return; }
  if (c.k === 'gojail') return toJail(s, i);
  if (c.k === 'luck' || c.k === 'chest') return draw(s, i, c.k, rng);
  done(s);
}
function draw(s, i, deck, rng) {
  const list = deck === 'luck' ? LUCK : CHEST, k = Math.floor(rng() * list.length), c = list[k], p = s.players[i];
  if (c.cash > 0) p.cash += c.cash;
  if (c.card) p.card++;
  if (c.gift) for (const j of alive(s)) if (j !== i) {
    const g = Math.min(c.gift, s.players[j].cash);
    s.players[j].cash -= g; p.cash += g;
  }
  ev(s, 'card', { p: i, deck, k });
  if (c.cash < 0) { if (charge(s, i, -c.cash, -1, 'card')) done(s); return; }
  if (c.fix) {
    let sum = 0;
    s.lv.forEach((l, pos) => { if (l && s.own[pos] === i) sum += l === 5 ? c.fix[1] : l * c.fix[0]; });
    if (!sum || charge(s, i, sum, -1, 'card')) done(s);
    return;
  }
  if (c.jail) return toJail(s, i);
  if (c.step) return step(s, i, c.step, rng);
  if (c.to !== undefined) return goTo(s, i, c.to, 1, rng);
  if (c.hub) return goTo(s, i, HUBS.find((h) => h > p.pos) ?? HUBS[0], 1, rng);
  done(s);
}

// --- Qurilish va garov. Har biri "nega bo'lmaydi" matnini yoki null qaytaradi.
export function cantBuild(s, i, pos) {
  if (!CELLS[pos].g || s.own[pos] !== i) return 'Bu shahar sizniki emas';
  if (!fullSet(s, i, pos)) return 'Avval shu rangdagi hamma shaharni oling';
  if (KIN[pos].some((p) => s.mort[p])) return 'Rangdagi shahar garovda';
  if (s.lv[pos] >= 5) return 'Saroy qurilgan';
  if (KIN[pos].some((p) => s.lv[p] < s.lv[pos])) return 'Uylarni teng quring';
  if (s.players[i].cash < buildCost(pos)) return 'Pul yetmaydi';
  return null;
}
export function cantSell(s, i, pos) {
  if (s.own[pos] !== i || !s.lv[pos]) return 'Sotadigan uy yo\'q';
  if (KIN[pos].some((p) => s.lv[p] > s.lv[pos])) return 'Uylarni teng soting';
  return null;
}
export function cantMort(s, i, pos) {
  if (s.own[pos] !== i || s.mort[pos]) return 'Garovga qo\'yib bo\'lmaydi';
  if (hasBuildings(s, pos)) return 'Avval uylarni soting';
  return null;
}
export function cantRedeem(s, i, pos) {
  if (s.own[pos] !== i || !s.mort[pos]) return 'Garovda emas';
  if (s.players[i].cash < redeem(pos)) return 'Pul yetmaydi';
  return null;
}
export const canTrade = (s, i, pos) => s.own[pos] === i && !hasBuildings(s, pos);

export function badTrade(s, t) {
  const a = s.players[t.from], b = s.players[t.to];
  if (!a || !b || t.from === t.to || a.out || b.out) return 'Savdo sherigi topilmadi';
  if (!t.give.every((p) => canTrade(s, t.from, p)) || !t.get.every((p) => canTrade(s, t.to, p))) return 'Bu mulkni sotib bo\'lmaydi';
  if (a.cash < t.gc || b.cash < t.rc) return 'Pul yetmaydi';
  if (!(t.give.length || t.gc) || !(t.get.length || t.rc)) return 'Ikki tomon ham biror narsa berishi kerak';
  if (!t.give.length && !t.get.length) return 'Kamida bitta mulk tanlang';
  return null;
}

// --- Auksion
function startAuction(s) {
  const n = s.players.length, order = [];
  for (let k = 0; k < n; k++) { const j = (s.cur + 1 + k) % n; if (!s.players[j].out) order.push(j); }
  s.phase = 'auction';
  s.auc = { pos: s.players[s.cur].pos, bid: 0, lead: -1, in: order, k: 0 };
  ev(s, 'auction', { pos: s.auc.pos });
  tidyAuction(s);
}
function tidyAuction(s) {
  const a = s.auc;
  for (;;) {
    if (!a.in.length || (a.in.length === 1 && a.lead === a.in[0])) return endAuction(s);
    a.k %= a.in.length;
    const j = a.in[a.k];
    if (j !== a.lead && s.players[j].cash >= a.bid + BID_STEP) return;
    if (j === a.lead) { a.k++; continue; }
    a.in.splice(a.k, 1);
  }
}
function endAuction(s) {
  const { pos, bid, lead } = s.auc;
  s.auc = null;
  if (lead >= 0) { s.players[lead].cash -= bid; s.own[pos] = lead; }
  ev(s, 'won', { p: lead, pos, amt: bid });
  done(s);
}

function bankrupt(s, i, to) {
  const p = s.players[i];
  for (let pos = 0; pos < SIZE; pos++) {
    if (s.own[pos] !== i) continue;
    if (s.lv[pos]) { p.cash += (s.lv[pos] * buildCost(pos)) / 2; s.lv[pos] = 0; }
    s.own[pos] = to;
    if (to < 0) s.mort[pos] = 0;
  }
  if (to >= 0) { s.players[to].cash += p.cash; s.players[to].card += p.card; }
  Object.assign(p, { cash: 0, card: 0, jail: 0, out: true });
  s.rank.unshift(i);
  if (s.trade && (s.trade.from === i || s.trade.to === i)) s.trade = null;
  ev(s, 'out', { p: i, to });
  if (alive(s).length === 1) return finish(s);
  if (s.auc) {
    const a = s.auc, k = a.in.indexOf(i);
    if (a.lead === i) { a.lead = -1; a.bid = 0; }
    if (k >= 0) { a.in.splice(k, 1); if (k < a.k) a.k--; }
    tidyAuction(s);
  } else if (i === s.cur) next(s);
}

const int = (x) => (Number.isInteger(x) && x >= 0 ? x : no('Noto\'g\'ri son'));
const cells = (x) => (Array.isArray(x) && x.length <= SIZE && x.every((p) => Number.isInteger(p) && CELLS[p]?.price) ? [...new Set(x)] : no('Noto\'g\'ri mulk'));

export function act(s, i, a, rng = Math.random) {
  const p = s.players[i];
  if (!p) no('Siz bu o\'yinda emassiz');
  if (a.t === 'emote') { ev(s, 'emote', { p: i, e: int(a.e) }); return s; }
  if (s.phase === 'over') no('O\'yin tugagan');
  if (p.out) no('Siz o\'yindan chiqqansiz');
  if (a.t === 'quit') { bankrupt(s, i, -1); return s; }

  if (s.trade) {
    const t = s.trade;
    if (a.t === 'cancel' && i === t.from) { s.trade = null; ev(s, 'no', { p: i, to: t.to, own: 1 }); return s; }
    if (i !== t.to) no('Savdo javobi kutilmoqda');
    if (a.t === 'decline') { s.trade = null; ev(s, 'no', { p: i, to: t.from }); return s; }
    if (a.t !== 'accept') no('Avval savdoga javob bering');
    const bad = badTrade(s, t);
    if (bad) no(bad);
    s.trade = null;
    const from = s.players[t.from];
    from.cash += t.rc - t.gc; p.cash += t.gc - t.rc;
    t.give.forEach((x) => { s.own[x] = t.to; });
    t.get.forEach((x) => { s.own[x] = t.from; });
    ev(s, 'deal', { p: t.from, to: t.to });
    return s;
  }

  if (s.phase === 'auction') {
    const u = s.auc;
    if (i !== u.in[u.k]) no('Navbat sizniki emas');
    if (a.t === 'bid') {
      const amt = int(a.amt);
      if (amt < u.bid + BID_STEP) no(`Kamida ${u.bid + BID_STEP} tanga ayting`);
      if (amt > p.cash) no('Pul yetmaydi');
      u.bid = amt; u.lead = i; u.k++;
      ev(s, 'bid', { p: i, amt });
    } else if (a.t === 'pass') {
      u.in.splice(u.k, 1);
      ev(s, 'pass', { p: i });
    } else no('Narx ayting yoki o\'tkazib yuboring');
    tidyAuction(s);
    return s;
  }

  if (i !== s.cur) no('Navbat sizniki emas');
  const pos = a.pos, ph = s.phase;
  const need = (...x) => { if (!x.includes(ph)) no('Hozir buni qilib bo\'lmaydi'); };
  const check = (f) => { if (!Number.isInteger(pos) || !CELLS[pos]?.price) no('Noto\'g\'ri mulk'); const m = f(s, i, pos); if (m) no(m); };

  switch (a.t) {
    case 'roll': {
      need('roll');
      const d = s.dice = [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)], same = d[0] === d[1], sum = d[0] + d[1];
      ev(s, 'roll', { p: i, d });
      if (p.jail) {
        s.again = false;
        if (same) { p.jail = 0; ev(s, 'free', { p: i, how: 'dice' }); step(s, i, sum, rng); }
        else if (p.jail >= 3) {
          p.jail = 0;
          if (charge(s, i, BAIL, -1, 'bail', sum)) step(s, i, sum, rng);
        } else { p.jail++; s.phase = 'end'; }
        break;
      }
      s.again = same;
      if (same && ++s.dbl === 3) { toJail(s, i); break; }
      step(s, i, sum, rng);
      break;
    }
    case 'bail': case 'card':
      need('roll');
      if (!p.jail) no('Siz zindonda emassiz');
      if (a.t === 'card') { if (!p.card) no('Ozodlik qog\'ozi yo\'q'); p.card--; }
      else if (p.cash < BAIL) no('Pul yetmaydi');
      else p.cash -= BAIL;
      p.jail = 0;
      ev(s, 'free', { p: i, how: a.t });
      break;
    case 'buy': {
      need('buy');
      const c = CELLS[p.pos];
      if (p.cash < c.price) no('Pul yetmaydi');
      p.cash -= c.price; s.own[p.pos] = i;
      ev(s, 'buy', { p: i, pos: p.pos, amt: c.price });
      done(s);
      break;
    }
    case 'auction': need('buy'); startAuction(s); break;
    case 'build': need('roll', 'end'); check(cantBuild); p.cash -= buildCost(pos); s.lv[pos]++; ev(s, 'build', { p: i, pos, lv: s.lv[pos] }); break;
    case 'sell': need('roll', 'end', 'buy', 'debt'); check(cantSell); p.cash += buildCost(pos) / 2; s.lv[pos]--; ev(s, 'sell', { p: i, pos, lv: s.lv[pos] }); break;
    case 'mort': need('roll', 'end', 'buy', 'debt'); check(cantMort); p.cash += loan(pos); s.mort[pos] = 1; ev(s, 'mort', { p: i, pos }); break;
    case 'redeem': need('roll', 'end'); check(cantRedeem); p.cash -= redeem(pos); s.mort[pos] = 0; ev(s, 'redeem', { p: i, pos }); break;
    case 'trade': {
      need('roll', 'end');
      if (s.trades >= TRADES_PER_TURN) no('Bu navbatda boshqa taklif berib bo\'lmaydi');
      const t = { from: i, to: int(a.to), give: cells(a.give), get: cells(a.get), gc: int(a.gc), rc: int(a.rc) }, bad = badTrade(s, t);
      if (bad) no(bad);
      s.trades++; s.trade = t;
      ev(s, 'offer', { p: i, to: t.to });
      break;
    }
    case 'pay': {
      need('debt');
      const d = s.debt;
      if (p.cash < d.amt) no('Pul hali yetmaydi');
      s.debt = null;
      charge(s, i, d.amt, d.to, d.why);
      if (d.move) step(s, i, d.move, rng); else done(s);
      break;
    }
    case 'bankrupt': need('debt'); bankrupt(s, i, s.debt.to); break;
    case 'end': need('end'); next(s); break;
    default: no('Noma\'lum buyruq');
  }
  return s;
}

// --- Bot
function value(s, i, pos) { // i uchun shu mulk qancha turadi (allaqachon uniki bo'lsa ham)
  const c = CELLS[pos], mine = KIN[pos].filter((p) => p !== pos && s.own[p] === i).length, all = KIN[pos].length - 1;
  const k = c.k === 'hub' ? 0.25 * mine : c.k === 'util' ? 0.2 * mine : mine === all ? 1.3 : 0.3 * mine;
  return c.price * (1 + k) - (s.mort[pos] ? c.price * 0.55 : 0);
}
function goodDeal(s, t) {
  const me = t.to;
  let gain = t.gc, lose = t.rc;
  t.give.forEach((x) => { gain += value(s, me, x); });
  t.get.forEach((x) => {
    lose += value(s, me, x);
    if (CELLS[x].g && KIN[x].every((p) => p === x || s.own[p] === t.from || t.get.includes(p))) lose += CELLS[x].price * 0.7;
  });
  return gain >= lose * 1.05 && s.players[me].cash - t.rc + t.gc >= 60;
}
export function raise(s, i) {
  const mine = CELLS.flatMap((c, p) => (s.own[p] === i ? [p] : []));
  const loose = mine.filter((p) => !cantMort(s, i, p)).sort((a, b) => fullSet(s, i, a) - fullSet(s, i, b) || CELLS[a].price - CELLS[b].price);
  if (loose.length && !fullSet(s, i, loose[0])) return { t: 'mort', pos: loose[0] };
  const house = mine.filter((p) => !cantSell(s, i, p)).sort((a, b) => CELLS[a].price - CELLS[b].price)[0];
  if (house !== undefined) return { t: 'sell', pos: house };
  return loose.length ? { t: 'mort', pos: loose[0] } : null;
}
function settle(s, i) {
  if (s.players[i].cash >= s.debt.amt) return { t: 'pay' };
  return raise(s, i) || { t: 'bankrupt' };
}
function offer(s, i) {
  const cash = s.players[i].cash;
  for (const g of Object.keys(GROUPS)) {
    const set = groupOf(g), miss = set.filter((p) => s.own[p] !== i);
    if (miss.length !== 1 || s.own[miss[0]] < 0) continue;
    const x = miss[0], to = s.own[x];
    if (!canTrade(s, to, x)) continue;
    const base = { t: 'trade', to, get: [x], rc: 0 };
    const spare = CELLS.flatMap((c, p) => (canTrade(s, i, p) && !set.includes(p) && !fullSet(s, i, p) && !s.mort[p] ? [p] : []))
      .sort((a, b) => value(s, to, b) / value(s, i, b) - value(s, to, a) / value(s, i, a));
    for (const give of [spare.slice(0, 1), []]) {
      for (let gc = 0; gc <= Math.min(cash - 120, CELLS[x].price * 1.9); gc += 20) {
        const t = { ...base, from: i, give, gc };
        if ((give.length || gc) && goodDeal(s, t)) return { ...base, give, gc };
      }
    }
  }
  return null;
}
export function botMove(s, i, rng = Math.random) {
  const p = s.players[i], free = s.own.filter((o, x) => o < 0 && buyable(x)).length;
  if (s.trade) return { t: goodDeal(s, s.trade) ? 'accept' : 'decline' };
  if (s.phase === 'auction') {
    const top = Math.min(p.cash - 60, value(s, i, s.auc.pos) * 0.95), min = s.auc.bid + BID_STEP;
    if (min > top) return { t: 'pass' };
    const jump = Math.floor((top - min) * 0.35 * rng() / 10) * 10;
    return { t: 'bid', amt: min + jump };
  }
  if (s.phase === 'debt') return settle(s, i);
  if (s.phase === 'buy') {
    const c = CELLS[p.pos], hot = value(s, i, p.pos) > c.price * 1.25;
    return { t: p.cash - c.price >= (hot ? 0 : 60) ? 'buy' : 'auction' };
  }
  const keep = free > 8 ? 250 : 180;
  const spots = CELLS.flatMap((c, x) => (cantBuild(s, i, x) ? [] : [x])).filter((x) => p.cash - buildCost(x) >= keep)
    .sort((a, b) => (s.lv[a] >= 3) - (s.lv[b] >= 3) || CELLS[b].price - CELLS[a].price);
  if (spots.length) return { t: 'build', pos: spots[0] };
  if (!s.trades && rng() < 0.5) { const t = offer(s, i); if (t) return t; }
  if (p.cash > keep + 250) {
    const x = CELLS.findIndex((c, q) => !cantRedeem(s, i, q));
    if (x >= 0) return { t: 'redeem', pos: x };
  }
  if (s.phase === 'end') return { t: 'end' };
  if (p.jail && free > 5) { if (p.card) return { t: 'card' }; if (p.cash > 250) return { t: 'bail' }; }
  return { t: 'roll' };
}
// Vaqti tugagan odam uchun eng ehtiyotkor yurish
export function autoMove(s, i) {
  if (s.trade) return { t: 'decline' };
  return { auction: { t: 'pass' }, buy: { t: 'auction' }, roll: { t: 'roll' }, end: { t: 'end' } }[s.phase] || settle(s, i);
}
