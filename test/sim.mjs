// Minglab o'yinni botlar bilan o'ynatib, qoidalar buzilmasligini tekshiradi: node test/sim.mjs
import * as E from '../tgcloud/lib/engine.js';
import { MAPS, MAP_KEYS } from '../tgcloud/lib/maps.js';
const N = +process.argv[2] || 2000;
let seed = 7;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const check = (s, was) => {
  const bad = (m) => { throw new Error(`${m} ${JSON.stringify({ ...s, log: s.log.slice(-4) })}`); };
  s.players.forEach((p) => { if (!Number.isInteger(p.cash) || p.cash < 0) bad('pul'); if (p.pos < 0 || p.pos > 31) bad('joy'); });
  s.own.forEach((o, x) => {
    if (o >= 0 && (!E.buyable(x) || s.players[o].out)) bad('egasi');
    if (s.lv[x] && !E.fullSet(s, o, x)) bad('uy'); if (s.lv[x] > 5 || (s.lv[x] && s.mort[x])) bad('daraja');
    if (E.CELLS[x].g) { const l = E.kin(x).map((k) => s.lv[k]); if (Math.max(...l) - Math.min(...l) > 1) bad('teng emas'); }
  });
  if (s.n <= was) bad('hodisa yo\'q');
  s.loans.forEach((q) => { if (s.players[q.from].out || (q.to >= 0 && s.players[q.to].out) || !Number.isInteger(q.owe) || q.owe <= 0 || q.from === q.to) bad('qarz'); });
};
for (const [np, limit] of [[2, 0], [3, 0], [4, 0], [4, 20], [6, 0], [6, 30]]) {
  const rounds = [], ev = {}, wins = Array(np).fill(0), seen = {}; let stuck = 0, acts = 0;
  for (let g = 0; g < N; g++) {
    const s = E.newGame(Array.from({ length: np }, (_, i) => ({ name: 'B' + i, bot: true })), { limit, map: MAP_KEYS[g % MAP_KEYS.length] });
    let k = 0;
    while (s.phase !== 'over' && k < 20000) {
      const i = E.actor(s), was = s.n;
      let a = g % 5 === 4 && i === 0 ? E.autoMove(s, i) : E.botMove(s, i, rng);
      if (g % 50 === 7 && k === 60) { const q = E.alive(s)[Math.floor(rng() * E.alive(s).length)]; E.act(s, q, { t: 'quit' }, rng); k++; continue; }
      E.act(s, i, a, rng); s.log.forEach((e) => { if (e.n > was && e.t === 'event') { ev[e.k] = (ev[e.k] || 0) + 1; if (!E.eventRound(s.round)) throw new Error('voqea vaqti'); } }); seen[a.t] = (seen[a.t] || 0) + 1; check(s, was); k++;
    }
    if (s.phase !== 'over') stuck++; else { rounds.push(s.round); wins[s.winner]++; if (new Set(s.rank).size !== np) throw new Error('rank'); }
    acts += k;
  }
  rounds.sort((a, b) => a - b);
  const q = (f) => rounds[Math.floor(rounds.length * f)];
  console.log(`${np} kishi, limit ${limit}: tugamagan ${stuck}, aylana 10%/50%/90% = ${q(.1)}/${q(.5)}/${q(.9)}, yurish/o'yin ${Math.round(acts / N)}, g'alaba ${wins.map((w) => Math.round(w / N * 100)).join('/')}%`);
  if (np === 4 && !limit) console.log(seen, `voqealar: ${Object.keys(ev).length} xil / ${E.eventsOf('uz').length}, o'yiniga ${(Object.values(ev).reduce((a, b) => a + b, 0) / N).toFixed(1)}`);
}

// Xaritalar to'liqmi
for (const k of MAP_KEYS) {
  const ev = E.eventsOf(k), own = MAPS[k].cells;
  if (own) for (let p = 0; p < 32; p++) if (E.CELLS[p].price && !(own[p]?.name && own[p].icon)) throw new Error(`${k} xaritasida ${p}-katak bo'sh`);
  for (const e of ev) { if (!e.h || !e.x || !(e.e || e.i) || !e.do.length) throw new Error(`${k}: voqea chala ${e.h}`); for (const x of e.do) if (x.c?.some((p) => !E.CELLS[p]?.price)) throw new Error(`${k}: ${e.h} katagi xato`); }
  console.log(MAPS[k].name, ev.length, 'voqea', own ? Math.max(...Object.values(own).map((c) => c.name.length)) : '');
}
// Tartibsiz odam: tasodifiy savdo, qarshi taklif va qarzlar. Xato faqat GameError bo'lishi mumkin.
{
  const pick = (l) => l[Math.floor(rng() * l.length)], ok = {}; let over = 0;
  const M = Math.max(100, N / 2);
  for (let g = 0; g < M; g++) {
    const np = 2 + g % 5, s = E.newGame(Array.from({ length: np }, (_, i) => ({ name: 'T' + i, bot: true })), { limit: 25 });
    for (let k = 0; k < 6000 && s.phase !== 'over'; k++) {
      const i = E.actor(s), was = s.n, j = pick(E.alive(s)), some = (o) => s.own.flatMap((w, p) => (w === o && rng() < .25 ? [p] : [])), cash = () => pick([0, 0, 50, 120, 400]);
      const foe = s.trade ? s.trade.from : j, deal = { give: some(i), get: some(foe), gc: cash(), rc: cash(), gk: rng() < .1, rk: rng() < .1 };
      const a = rng() < .3 ? pick([{ t: 'trade', to: j, ...deal }, { t: 'counter', ...deal }, { t: 'accept' }, { t: 'decline' }, { t: 'borrow', amt: pick([50, 100, 300, 800]) }, { t: 'trade', to: j, loan: { amt: pick([50, 200, 1000]), pct: pick([0, 3, 5, 10]), turns: pick([3, 5, 8]) } }, { t: 'repay', to: pick([-1, j]) }, { t: 'quit' }].slice(0, rng() < .02 ? 8 : 7)) : E.botMove(s, i, rng);
      const copy = JSON.stringify(s);
      try { E.act(s, i, a, rng); ok[a.t] = (ok[a.t] || 0) + 1; check(s, was); } catch (e) { if (!(e instanceof E.GameError)) throw e; if (JSON.stringify(s) !== copy) throw new Error('rad etilgan yurish holatni buzdi: ' + a.t + ' ' + e.message); }
    }
    if (s.phase === 'over') over++;
  }
  if (over !== M) throw new Error('tartibsiz o\'yin tugamadi');
  console.log('tartibsiz sinov:', over, 'ta o\'yin', JSON.stringify(ok));
}
