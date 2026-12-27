// Minglab o'yinni botlar bilan o'ynatib, qoidalar buzilmasligini tekshiradi: node test/sim.mjs
import * as E from '../tgcloud/lib/engine.js';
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
};
for (const [np, limit] of [[2, 0], [3, 0], [4, 0], [4, 20], [6, 0], [6, 30]]) {
  const rounds = [], wins = Array(np).fill(0), seen = {}; let stuck = 0, acts = 0;
  for (let g = 0; g < N; g++) {
    const s = E.newGame(Array.from({ length: np }, (_, i) => ({ name: 'B' + i, bot: true })), { limit });
    let k = 0;
    while (s.phase !== 'over' && k < 20000) {
      const i = E.actor(s), was = s.n;
      let a = g % 5 === 4 && i === 0 ? E.autoMove(s, i) : E.botMove(s, i, rng);
      if (g % 50 === 7 && k === 60) { const q = E.alive(s)[Math.floor(rng() * E.alive(s).length)]; E.act(s, q, { t: 'quit' }, rng); k++; continue; }
      E.act(s, i, a, rng); seen[a.t] = (seen[a.t] || 0) + 1; check(s, was); k++;
    }
    if (s.phase !== 'over') stuck++; else { rounds.push(s.round); wins[s.winner]++; if (new Set(s.rank).size !== np) throw new Error('rank'); }
    acts += k;
  }
  rounds.sort((a, b) => a - b);
  const q = (f) => rounds[Math.floor(rounds.length * f)];
  console.log(`${np} kishi, limit ${limit}: tugamagan ${stuck}, aylana 10%/50%/90% = ${q(.1)}/${q(.5)}/${q(.9)}, yurish/o'yin ${Math.round(acts / N)}, g'alaba ${wins.map((w) => Math.round(w / N * 100)).join('/')}%`);
  if (np === 4 && !limit) console.log(seen);
}
