import * as E from '../tgcloud/lib/engine.js';

const { CELLS, GROUPS } = E;
const $ = (q) => document.querySelector(q);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const V = '/*VER*/'; // rasm va ovoz versiyasi, build qo'yadi
const ico = (id, cls = '') => (id === 'house' || id === 'pips' ? `<svg class="ic ${cls}" viewBox="0 0 ${id === 'house' ? 12 : 16} 12" aria-hidden="true"><use href="#${id}"/></svg>` : `<img class="ic ${cls}" src="img/${id}.webp?v=${V}" alt="" draggable="false">`);
const scene = `<img class="sc" src="img/scene.webp?v=${V}" alt="" draggable="false">`;
// Odam: Telegram rasmi, bo'lmasa ismining bosh harfi. Bot: o'z donasi.
const letter = (n) => ([...String(n).trim()].find((c) => /[\p{L}\p{N}]/u.test(c)) || '?').toUpperCase();
const portrait = (p, badge = true) => (p.bot ? ico('p' + p.piece) : `<span class="av" style="--c:${COLORS[p.piece ?? 0]}"><b>${esc(letter(p.name))}</b>${/^https:\/\//.test(p.photo || '') ? `<img src="${esc(p.photo)}" alt="" referrerpolicy="no-referrer" draggable="false">` : ''}${badge && p.piece !== undefined ? ico('p' + p.piece, 'bd') : ''}</span>`);
document.addEventListener('error', (e) => { if (e.target.matches?.('.av>img:not(.bd)')) e.target.remove(); }, true); // rasm ochilmasa harf qoladi
const coin = (n) => `<span class="coin">${ico('coin')}${Math.round(n)}</span>`;
const COLORS = ['#2166d1', '#4a4f63', '#c21f3a', '#d07a12', '#8c9a10', '#8a3fb0'];
const PIECES = ['Choynak', 'Do\'ppi', 'Anor', 'Non', 'Qovun', 'Varrak'];
const EMOTES = ['😂', '😎', '😱', '😭', '👏', '🔥', '🙏', '🤝'];
const ICON = { luck: 'luck', chest: 'chest', tax: 'tax', start: 'start', jail: 'jail', rest: 'rest', gojail: 'gojail' };
const LIMITS = [[20, '20 aylana'], [30, '30 aylana'], [0, 'Oxirigacha']];
const RULES = ['Zar tashlab yuring. Startdan o\'tsangiz, 200 tanga olasiz.', 'Bo\'sh shaharga tushsangiz, sotib oling. Olmasangiz, auksionga chiqadi.', 'Birovning mulkiga tushsangiz, ijara to\'laysiz.', 'Bir rangdagi hamma shahar sizniki bo\'lsa, ijara ikki baravar bo\'ladi va uy qurasiz: 4 ta uy, keyin saroy.', 'Juft tushsa, yana yurasiz. Ketma-ket uch marta juft tushsa, zindonga ketasiz.', 'Zindondan 50 tanga, ozodlik qog\'ozi yoki juft zar bilan chiqasiz.', 'Pul yetmasa, uylarni yarim narxda soting yoki mulkni garovga qo\'ying.', 'Navbatingizda boshqalar bilan mulk ayirboshlang.', 'Oxirida qolgan odam yutadi. Aylana cheklangan bo\'lsa, eng boy odam yutadi.'];

// --- Telegram
const tg = window.Telegram?.WebApp?.initData ? window.Telegram.WebApp : null;
const online = !!tg?.Serverless;
const safe = (f) => { try { return f(); } catch { return undefined; } };
if (tg) {
  safe(() => tg.ready()); safe(() => tg.expand()); safe(() => tg.disableVerticalSwipes()); safe(() => tg.lockOrientation());
  safe(() => tg.setHeaderColor('#0b7c85')); safe(() => tg.setBackgroundColor('#0b7c85')); safe(() => tg.setBottomBarColor('#0b7c85'));
  safe(() => tg.BackButton.onClick(goBack));
}
const haptic = (t) => safe(() => (t === 'win' ? tg?.HapticFeedback.notificationOccurred('success') : t === 'bad' ? tg?.HapticFeedback.notificationOccurred('error') : tg?.HapticFeedback.impactOccurred(t)));
const call = (name, input = {}) => new Promise((ok, bad) => {
  tg.Serverless.call(name, input, (err, res) => (err ? bad(Object.assign(new Error(err.type === 'ENDPOINT_ERROR' ? err.message : 'Internet uzildi, qayta urinyapman'), { rule: err.type === 'ENDPOINT_ERROR', code: err.parameters?.code })) : ok(res)));
});

// --- Xotira va ovoz
const store = { get: (k, d) => safe(() => JSON.parse(localStorage.getItem('manapoly.' + k))) ?? d, set: (k, v) => safe(() => (v === null ? localStorage.removeItem('manapoly.' + k) : localStorage.setItem('manapoly.' + k, JSON.stringify(v)))) };
const set = { sound: 2, fast: false, ...store.get('settings', {}) };
if (typeof set.sound === 'boolean') set.sound = set.sound ? 2 : 0;
const SOUNDS = /*SOUNDS*/{}/*END*/; // nomi: [[boshlanishi, uzunligi], ...] bitta mp3 ichida
let audio, bank = null, others = false; // others: boshqa odam yoki bot yuryapti, ovoz pastroq
const wakeAudio = () => safe(() => {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    fetch(`snd/sounds.mp3?v=${V}`).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => audio.decodeAudioData(b, ok, no))).then((b) => { bank = b; }).catch(() => {});
  }
  if (audio.state !== 'running' && !document.hidden) audio.resume();
});
document.addEventListener('pointerdown', wakeAudio, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) safe(() => audio?.suspend()); else if (audio) wakeAudio(); });
function beep(kind) {
  if (!set.sound || !bank || !SOUNDS[kind] || audio.state !== 'running') return;
  const list = SOUNDS[kind], [at, len] = list[Math.floor(Math.random() * list.length)], n = audio.createBufferSource(), g = audio.createGain();
  n.buffer = bank;
  n.playbackRate.value = ['step', 'dice', 'coin', 'card'].includes(kind) ? .96 + Math.random() * .08 : 1; // bir xil takror asabga tegmasin
  g.gain.value = (set.sound === 2 ? 1 : .4) * (others && !['turn', 'win', 'out'].includes(kind) ? .5 : 1);
  n.connect(g).connect(audio.destination); n.start(0, at, len);
}
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2600); }

// --- Ilova holati
let screen = 'home', user = null; // user: serverdagi men
let S = null, mode = '', shown = 0, busy = false, gen = 0; // S: o'yin holati, gen: eski animatsiyani to'xtatish uchun
let room = null, queued = null, endAt = 0, span = 1, lost = 0; // onlayn xona
let turnOf = 0, sheet = null, draft = null, pop = '', line = '', at = [], money = [], spin = [[0, 0], [0, 0]], face = [3, 4];
let seats = [];

const nm = (i) => S.players[i].name;
const col = (i) => COLORS[S.players[i].piece];
const actorIdx = () => (S ? E.actor(S) : -1);
// Shu telefondagi odam hozir yura oladimi
const mine = () => { const i = actorIdx(); return i >= 0 && !busy && (mode === 'online' ? i === room.me : !S.players[i].bot); };
const myIdx = () => (mode === 'online' ? room.me : !S.players[S.cur].bot ? S.cur : S.players.findIndex((p) => !p.bot && !p.out));

function show(name) {
  screen = name; closeSheet();
  safe(() => (name === 'home' ? tg?.BackButton.hide() : tg?.BackButton.show()));
  safe(() => (name === 'game' ? tg?.enableClosingConfirmation() : tg?.disableClosingConfirmation()));
  ({ home, setup, lobby: lobbyView, game: gameView })[name]();
}
function goBack() {
  if (sheet) return sheet.kind === 'over' ? leaveGame() : closeSheet();
  if (screen === 'game') return openSheet('menu');
  if (screen === 'lobby') return DO.leaveRoom();
  show('home');
}

// --- Bosh ekran
function home() {
  const saved = store.get('game', null), back = user?.room || (saved ? 'local' : '');
  $('#screen').innerHTML = `<div class="home"><div class="hero">${scene}<h1>Manapoliya</h1></div>
  <div class="menu">${back ? `<button class="go big" data-do="${back === 'local' ? 'resume' : 'rejoin'}">O'yinni davom ettirish<small>${back === 'local' ? `${saved.round}-aylana, ${saved.players.length} o'yinchi` : `Onlayn xona ${esc(back)}`}</small></button>` : ''}
  <button class="${back ? 'white' : 'go'} big" data-do="online">Do'stlar bilan onlayn<small>Havola yuborasiz, ular kiradi</small></button>
  <button class="gold big" data-do="bots">Botlarga qarshi</button>
  <button class="white big" data-do="hot">Bitta telefonda birga</button>
  <div class="two"><button class="white" data-do="top">Reyting</button><button class="white" data-do="rules">Qoidalar</button></div></div></div>`;
}

// --- Yangi mahalliy o'yin
const BOTS = ['Zokir', 'Malika', 'Hoji bobo', 'Nodira', 'Usta', 'Laylo'];
let limit = store.get('limit', 30);
const freePiece = () => PIECES.findIndex((_, k) => !seats.some((s) => s.piece === k));
function addSeat(bot, name) { seats.push({ bot, name: name || (bot ? BOTS.find((n) => !seats.some((s) => s.name === n)) : `${seats.filter((s) => !s.bot).length + 1}-o'yinchi`), piece: freePiece() }); }
function limits(cur) { return `<div class="box"><h3>O'yin uzunligi</h3><div class="chips">${LIMITS.map(([v, t]) => `<button class="${v === cur ? 'on' : ''}" data-do="limit:${v}">${t}</button>`).join('')}</div><p class="note">${cur ? 'Aylana tugaganda eng boy odam yutadi.' : 'Bitta odam qolguncha davom etadi.'}</p></div>`; }
function setup() {
  $('#screen').innerHTML = `<div class="page"><div class="bar"><button data-do="home" aria-label="Orqaga">‹</button><h2>Yangi o'yin</h2></div>
  <div class="box"><h3>O'yinchilar</h3>${seats.map((s, i) => `<div class="seat"><button class="pc" data-do="piece:${i}" style="background:${COLORS[s.piece]}" aria-label="Donani almashtirish: ${PIECES[s.piece]}">${ico('p' + s.piece)}</button><input id="name${i}" data-name="${i}" maxlength="14" value="${esc(s.name)}" aria-label="Ism"><button data-do="kind:${i}">${s.bot ? 'Bot' : 'Odam'}</button><button class="x" data-do="drop:${i}" aria-label="O'chirish" ${seats.length < 3 ? 'disabled' : ''}>×</button></div>`).join('')}
  <div class="chips"><button data-do="add:0" ${seats.length > 5 ? 'disabled' : ''}>+ Odam</button><button data-do="add:1" ${seats.length > 5 ? 'disabled' : ''}>+ Bot</button></div><p class="note">Donani almashtirish uchun rasmiga bosing.</p></div>
  ${limits(limit)}<button class="go big" data-do="startLocal">Boshlash</button></div>`;
}

// --- Onlayn xona zali
const inviteLink = () => (user.bot.main ? `https://t.me/${user.bot.name}?startapp=${room.code}` : `https://t.me/${user.bot.name}?start=r_${room.code}`);
function lobbyView() {
  const { state: s, host, me, code } = room;
  $('#screen').innerHTML = `<div class="page"><div class="bar"><button data-do="leaveRoom" aria-label="Chiqish">‹</button><h2>Xona</h2></div>
  <div class="box code"><span class="note">Xona kodi</span><b>${code}</b><button class="go big" data-do="share">Do'stlarni chaqirish</button><button data-do="copy">Havolani nusxalash</button></div>
  <div class="box"><h3>O'yinchilar: ${s.players.length} / 6</h3>${s.players.map((p, i) => `<div class="seat"><button class="pc" ${i === me ? 'data-do="myPiece"' : 'tabindex="-1"'} style="background:${COLORS[p.piece]}" aria-label="${PIECES[p.piece]}">${portrait(p)}</button><b>${esc(p.name)}${i === me ? ' (siz)' : ''}</b><span class="note">${p.bot ? 'bot' : p.host ? 'xona egasi' : ''}</span>${host && i !== me ? `<button class="x" data-do="kick:${i}" aria-label="Chiqarish">×</button>` : '<span></span>'}</div>`).join('')}
  ${host && s.players.length < 6 ? '<button data-do="roomBot">+ Bot qo\'shish</button>' : ''}<p class="note">Donangizni almashtirish uchun rasmiga bosing.</p></div>
  ${host ? `${limits(s.limit)}<button class="go big" data-do="startRoom" ${s.players.length < 2 ? 'disabled' : ''}>${s.players.length < 2 ? 'Do\'st kutilyapti' : 'Boshlash'}</button>` : '<p class="dark">Xona egasi boshlashini kutyapmiz. Oynani yopmang.</p>'}</div>`;
}

// --- Taxta
const SIDE = (i) => (i % 16 === 0 || i === 10 || i === 26 ? 'corner' : i < 10 ? 'L' : i < 16 ? 'T' : i < 26 ? 'R' : 'B');
const SPOT = (i) => (i <= 10 ? [11 - i, 1] : i <= 16 ? [1, i - 9] : i <= 26 ? [i - 15, 7] : [11, 33 - i]);
const W = [1.36, 1, 1, 1, 1, 1, 1.36], H = [1.18, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.18];
const mid = (a, k) => { const t = a.reduce((x, y) => x + y); let s = 0; for (let j = 0; j < k; j++) s += a[j]; return (s + a[k] / 2) / t * 100; };
const XY = CELLS.map((_, i) => { const [r, c] = SPOT(i); return [mid(W, c - 1), mid(H, r - 1)]; });
const gcol = (p) => (CELLS[p].g ? GROUPS[CELLS[p].g].color : CELLS[p].k === 'hub' ? '#3d4659' : '#0c7f92');

function gameView() {
  $('#screen').innerHTML = `<div class="game"><div class="people" id="people"></div>
  <div class="wrap"><div class="board">${CELLS.map((c, i) => { const [r, k] = SPOT(i), side = SIDE(i); return `<button class="cell ${side}" id="c${i}" style="grid-area:${r}/${k}" data-do="deed:${i}"></button>`; }).join('')}
  <div class="mid">${scene}<div class="logo">Manapoliya</div><div class="round" id="round"></div><div class="dice" aria-hidden="true">${[0, 1].map((k) => `<div class="die" id="d${k}">${[1, 2, 3, 4, 5, 6].map(pips).join('')}</div>`).join('')}</div><div class="say" id="say" role="status"></div><div class="pop" id="pop"></div></div>
  <div id="men"></div></div></div><div class="dock" id="dock"></div></div>`;
  $('#men').innerHTML = S.players.map((p, i) => `<div class="man" id="m${i}" style="--c:${col(i)}">${portrait(p, false)}</div>`).join('');
  turnDice(face, false); syncAll();
}
const PIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const pips = (n) => `<div>${PIP[n].map((k) => `<s style="grid-area:${1 + Math.floor(k / 3)}/${1 + k % 3}"></s>`).join('')}</div>`;
const FACE = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
function turnDice(d, roll) {
  face = d;
  d.forEach((n, k) => {
    if (roll) { spin[k][0] += 360 * (2 + k); spin[k][1] += 360 * (3 - k); }
    const e = $('#d' + k);
    if (e) e.style.transform = `rotateX(-22deg) rotateY(${k ? -18 : 18}deg) rotateX(${spin[k][0] + FACE[n][0]}deg) rotateY(${spin[k][1] + FACE[n][1]}deg)`;
  });
}
function syncAll() { if (actorIdx() >= 0) turnOf = actorIdx(); at = S.players.map((p) => p.pos); money = S.players.map((p) => p.cash); paint(); }

function drawCells() {
  CELLS.forEach((c, i) => {
    const e = $('#c' + i), o = S.own[i], lv = S.lv[i];
    const small = c.price ? (o >= 0 ? E.rentAt(S, i) : c.price) : c.amt || '';
    const key = `${o}|${lv}|${S.mort[i]}|${small}`;
    if (e.dataset.key === key) return;
    e.dataset.key = key;
    e.classList.toggle('mort', !!S.mort[i]);
    e.style.cssText += `;--g:${c.price ? gcol(i) : 'none'};--bg:${o >= 0 ? `color-mix(in srgb,${col(o)} 24%,#fff)` : c.price ? '#fff' : '#fff3d9'};--o:${o >= 0 ? col(o) : 'none'}`;
    const img = c.g ? 'c' + i : c.icon || ICON[c.k];
    e.innerHTML = `${img ? ico(img) : ''}<span>${esc(c.name)}</span>${small ? `<small>${small}</small>` : ''}${c.price ? `<u>${lv === 5 ? ico('pips', 'pal') : ico('house').repeat(lv)}</u>` : ''}${o >= 0 ? '<em></em>' : ''}`;
    e.setAttribute('aria-label', `${c.name}${c.price ? `, ${o >= 0 ? `egasi ${nm(o)}, ijara` : 'narxi'} ${small}` : ''}`);
  });
}
function drawMen() {
  const n = actorIdx();
  S.players.forEach((p, i) => {
    const e = $('#m' + i);
    if (!e) return;
    const same = S.players.flatMap((q, j) => (!q.out && at[j] === at[i] ? [j] : [])), k = same.indexOf(i), many = same.length;
    const dx = many > 1 ? ((k % 3) - (Math.min(many, 3) - 1) / 2) * 4.6 : 0, dy = many > 3 ? (k < 3 ? -1.5 : 1.5) : 0;
    e.style.left = `${XY[at[i]][0] + dx}%`; e.style.top = `${XY[at[i]][1] + dy}%`;
    e.style.display = p.out ? 'none' : '';
    e.classList.toggle('now', i === n);
  });
}
function drawPeople() {
  const n = actorIdx(), box = $('#people');
  if (box.children.length !== S.players.length) box.innerHTML = S.players.map((p, i) => `<button data-do="person:${i}" style="--c:${col(i)}"><span class="fc">${portrait(p)}</span><span></span><span class="coin"></span></button>`).join('');
  S.players.forEach((p, i) => {
    const b = box.children[i];
    b.className = `${i === n ? 'now' : ''} ${p.out ? 'out' : ''}`;
    b.children[1].textContent = p.name + (p.away ? ' 💤' : '');
    b.children[2].innerHTML = p.out ? 'bankrot' : money[i];
  });
  const cur = box.children[n];
  if (cur && box.scrollWidth > box.clientWidth) box.scrollTo({ left: cur.offsetLeft - 60, behavior: 'smooth' });
}
function setMoney(c) {
  c.forEach((v, i) => {
    const d = v - money[i];
    if (!d) return;
    const b = $('#people')?.children[i];
    if (b) { const f = document.createElement('b'); f.className = `fly ${d > 0 ? 'plus' : 'minus'}`; f.textContent = (d > 0 ? '+' : '−') + Math.abs(d); b.append(f); setTimeout(() => f.remove(), 1500); }
  });
  money = [...c]; drawPeople();
}
const say = (t) => { line = t; const e = $('#say'); if (e) e.textContent = t; };
const setPop = (h) => { const e = $('#pop'); if (e && pop !== h) { pop = h; e.innerHTML = h; } };

function deed(i, o = S.own[i]) {
  const c = CELLS[i], row = (a, b, is) => `<li class="${is ? 'is' : ''}"><span>${a}</span>${b}</li>`;
  const n = o >= 0 ? E.kin(i).filter((p) => S.own[p] === o).length : 0, full = o >= 0 && E.fullSet(S, o, i), lv = S.lv[i];
  let rows;
  if (c.g) rows = [['Ijara', 0], ['Rang to\'liq', 0, 2], ['1 uy', 1], ['2 uy', 2], ['3 uy', 3], ['4 uy', 4], ['Saroy', 5]].map(([t, l, x]) => row(t, coin(E.cityRent(i, l) * (x || 1)), o >= 0 && l === lv && (l > 0 || !!x === full))).join('') + row('Uy qurish', coin(E.buildCost(i)));
  else if (c.k === 'hub') rows = [1, 2, 3, 4].map((k) => row(`${k} ta bekat`, coin(25 * 2 ** (k - 1)), n === k)).join('');
  else rows = row('1 ta korxona', '<b>zar × 4</b>', n === 1) + row('2 ta korxona', '<b>zar × 10</b>', n === 2);
  return `<article class="deed ${c.g === 'F' ? 'yel' : ''}" style="--g:${gcol(i)}"><header>${ico(c.icon || 'c' + i)}<h3>${esc(c.name)}</h3><span>${c.g ? esc(GROUPS[c.g].name) : c.k === 'hub' ? 'Bekat' : 'Korxona'}</span></header><ul>${rows}${row('<b>Narxi</b>', coin(c.price))}</ul></article>`;
}

function paint() { // hammasini S bo'yicha chizadi
  if (screen !== 'game') return;
  drawCells(); drawMen(); drawPeople();
  $('#round').textContent = `${Math.min(S.round, S.opts.limit || 1e9)}-aylana${S.opts.limit ? ` / ${S.opts.limit}` : ''}`;
  document.querySelectorAll('.hot').forEach((e) => e.classList.remove('hot'));
  const spot = S.phase === 'buy' ? S.players[S.cur].pos : S.phase === 'auction' ? S.auc.pos : -1;
  if (spot >= 0) $('#c' + spot).classList.add('hot');
  setPop(spot >= 0 && !busy ? deed(spot, -1) : '');
  say(busy ? line : S.phase === 'auction' ? (S.auc.lead < 0 ? `Auksion: ${CELLS[spot].name}. Hali narx yo'q` : `Eng yuqori narx ${S.auc.bid}: ${nm(S.auc.lead)}`) : S.phase === 'debt' ? `${nm(S.cur)}: ${S.debt.amt} tanga to'lash kerak${S.debt.to >= 0 ? ` → ${nm(S.debt.to)}` : ''}` : line); dock();
  if (S.phase === 'over' && !busy && sheet?.kind !== 'over') openSheet('over');
  else if (S.trade && mine() && sheet?.kind !== 'answer') openSheet('answer');
  else if (sheet?.kind === 'answer' && !S.trade) closeSheet();
  else if (sheet && ['mine', 'answer', 'person'].includes(sheet.kind)) drawSheet();
}
function dock() {
  const d = $('#dock'), i = actorIdx(), can = mine(), p = S.players[i], my = myIdx(), hot = mode === 'hot' && S.players.filter((q) => !q.bot).length > 1;
  const b = (cls, what, text, off) => `<button class="${cls} big" data-do="${what}" ${off ? 'disabled' : ''}>${text}</button>`;
  let main;
  const act = (t) => `act:${t}`;
  if (!can) {
    const me = my >= 0 ? S.players[my] : null;
    main = S.phase === 'over' ? b('go', 'result', 'Natija') : `<div class="wait">${me?.out && !busy ? 'Siz bankrot bo\'ldingiz. Tomosha qilyapsiz' : `${esc(nm(turnOf))} ${S.trade && !busy ? 'taklifni o\'ylayapti' : 'yuryapti'}…`}</div>`;
  } else if (S.trade) main = b('go', 'answer', 'Taklifni ko\'rish');
  else if (S.phase === 'roll') main = p.jail ? b('go', act('roll'), 'Juft tashlash') + b('gold', act(p.card ? 'card' : 'bail'), p.card ? 'Ozodlik qog\'ozi' : 'To\'lash 50', !p.card && p.cash < E.BAIL) : b('go', act('roll'), hot ? `${esc(p.name)}, zar tashlang` : 'Zar tashlash');
  else if (S.phase === 'buy') { const c = CELLS[p.pos]; main = b('go', act('buy'), `Sotib olish ${c.price}`, p.cash < c.price) + b('white', act('auction'), 'Auksion'); }
  else if (S.phase === 'auction') main = [10, 50, 100].map((k) => b('go', `bid:${S.auc.bid + k}`, `${S.auc.bid + k}`, p.cash < S.auc.bid + k)).join('') + b('white', act('pass'), 'Yo\'q');
  else if (S.phase === 'debt') main = p.cash >= S.debt.amt ? b('go', act('pay'), `To'lash ${S.debt.amt}`) : b('gold', 'mine', 'Pul yig\'ish') + (E.raise(S, i) ? '' : b('go', act('bankrupt'), 'Taslim bo\'lish'));
  else main = b('go', act('end'), 'Navbatni berish');
  const turn = can && !S.trade && i === S.cur && ['roll', 'end'].includes(S.phase);
  d.innerHTML = `<div class="main">${main}</div><div class="sub"><button data-do="mine" ${my < 0 || S.players[my].out ? 'disabled' : ''}>Mulklarim</button><button data-do="trade" ${turn && S.trades < E.TRADES_PER_TURN ? '' : 'disabled'}>Savdo</button>${mode === 'online' ? '<button data-do="emotes">Reaksiya</button>' : ''}<button data-do="menu">Menyu</button></div>`;
}

// --- Hodisalarni ketma-ket ko'rsatish
const pace = (ms) => wait(set.fast ? ms * .45 : ms);
async function walk(i, from, to, dir, my) {
  for (let k = from; k !== to;) {
    k = (k + dir + 32) % 32; at[i] = k;
    drawMen(); beep('step');
    const e = $('#m' + i);
    if (e) { e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); }
    await wait(set.fast ? 80 : 175);
    if (my !== gen) return;
  }
}
async function playEvent(e, my) {
  const n = e.p >= 0 ? nm(e.p) : '', c = e.pos >= 0 ? CELLS[e.pos].name : '', me = mode === 'online' ? e.p === room.me : e.p >= 0 && !S.players[e.p].bot;
  others = e.p >= 0 && !me && !(['pay', 'deal', 'offer', 'out'].includes(e.t) && e.to >= 0 && (mode === 'online' ? e.to === room.me : !S.players[e.to].bot));
  if (e.t !== 'card') setPop('');
  switch (e.t) {
    case 'turn': turnOf = e.p; dock(); say(`Navbat: ${n}`); if (me) { beep('turn'); haptic('medium'); } await pace(350); break;
    case 'roll': beep('dice'); haptic('light'); turnDice(e.d, true); await pace(900); say(`${n}: ${e.d[0]} + ${e.d[1]} = ${e.d[0] + e.d[1]}${e.d[0] === e.d[1] ? ', juft!' : ''}`); await pace(250); break;
    case 'move': await walk(e.p, at[e.p], e.to, e.dir, my); if (e.pass) { say(`${n}: Start bonusi 200`); beep('bonus'); setMoney(e.c); } await pace(200); break;
    case 'jail': say(`${n} zindonga tushdi`); beep('jail'); haptic('bad'); at[e.p] = E.JAIL; drawMen(); await pace(1000); break;
    case 'free': say(`${n} zindondan chiqdi`); setMoney(e.c); beep('deal'); await pace(600); break;
    case 'pay': say(e.to >= 0 ? `${n} → ${nm(e.to)}: ${e.amt} ijara` : `${n}: ${e.amt} ${{ tax: 'soliq', bail: 'zindon to\'lovi' }[e.why] || 'to\'lov'}`); setMoney(e.c); beep(e.to >= 0 && !me ? 'coin' : 'lose'); if (me) haptic('heavy'); await pace(900); break;
    case 'card': { const k = (e.deck === 'luck' ? E.LUCK : E.CHEST)[e.k]; say(`${n}: ${e.deck === 'luck' ? 'Omad' : 'Xazina'}`); beep('card'); setPop(`<div class="luckcard ${e.deck}">${ico(e.deck)}<span>${esc(k.x)}</span>${k.cash ? coin(k.cash) : ''}</div>`); await pace(me ? 2100 : 1700); setMoney(e.c); await pace(300); break; }
    case 'buy': say(`${n}: ${c} sotib olindi`); S.own[e.pos] = e.p; drawCells(); setMoney(e.c); beep('buy'); haptic('light'); await pace(700); break;
    case 'build': say(`${c}: ${e.lv === 5 ? 'saroy' : `${e.lv}-uy`} qurildi`); setMoney(e.c); drawCells(); beep('build'); await pace(me ? 150 : 500); break;
    case 'sell': say(`${c}: uy sotildi`); setMoney(e.c); beep('coin'); await pace(me ? 100 : 350); break;
    case 'mort': say(`${c} garovga qo'yildi`); setMoney(e.c); beep('coin'); await pace(me ? 100 : 350); break;
    case 'redeem': say(`${c} garovdan chiqdi`); setMoney(e.c); beep('lose'); await pace(me ? 100 : 350); break;
    case 'debt': say(`${n}: ${e.amt} tanga yetmayapti`); beep('lose'); await pace(700); break;
    case 'auction': say(`Auksion: ${c}`); beep('card'); await pace(700); break;
    case 'bid': say(`${n}: ${e.amt} tanga`); beep('bid'); await pace(me ? 150 : 450); break;
    case 'pass': say(`${n}: menga kerakmas`); beep('pass'); await pace(me ? 100 : 350); break;
    case 'won': say(e.p >= 0 ? `${c} ${e.amt} tangaga ketdi: ${n}` : `${c} sotilmadi`); setMoney(e.c); drawCells(); beep(e.p >= 0 ? 'buy' : 'pass'); await pace(1000); break;
    case 'offer': say(`${n} → ${nm(e.to)}: savdo taklifi`); beep('card'); await pace(700); break;
    case 'deal': say(`${n} va ${nm(e.to)} kelishdi`); setMoney(e.c); drawCells(); beep('deal'); await pace(900); break;
    case 'no': say(e.own ? `${n} taklifni qaytarib oldi` : `${n} rad etdi`); beep('pass'); await pace(700); break;
    case 'emote': setPop(`<div><div class="luckcard"><span class="bigemo">${EMOTES[e.e] || '👋'}</span><span>${esc(n)}</span></div></div>`); beep('emote'); await wait(1100); setPop(''); break;
    case 'out': say(e.to >= 0 ? `${n} bankrot. Hamma narsasi ${nm(e.to)} qo'liga o'tdi` : `${n} o'yindan chiqdi`); setMoney(e.c); drawCells(); drawMen(); beep('out'); await pace(1600); break;
    case 'over': say(`${n} yutdi!`); await pace(500); break;
  }
}
async function present(my) {
  busy = true; dock();
  const news = S.log.filter((e) => e.n > shown), gap = news.length && news[0].n > shown + 1;
  if (!gap && news.length < 25 && !document.hidden) {
    for (const e of news) { await playEvent(e, my); if (my !== gen) return false; }
  } else if (news.length) line = 'O\'yin davom etyapti';
  shown = S.n; busy = false; pop = '\0';
  syncAll();
  return true;
}

// --- Mahalliy o'yin
async function run() {
  const my = ++gen;
  for (;;) {
    if (!await present(my)) return;
    const i = E.actor(S);
    if (i < 0 || !S.players[i].bot) return;
    busy = true; dock();
    await pace(S.phase === 'auction' ? 350 : 600);
    if (my !== gen) return;
    E.act(S, i, E.botMove(S, i)); saveGame();
  }
}
const saveGame = () => store.set('game', S.phase === 'over' ? null : { ...S, mode });
function startLocal(s, m) {
  S = s; mode = m; room = null; shown = S.n > 1 ? S.n : 0; line = `Navbat: ${nm(S.cur)}`; face = S.dice; busy = false; pop = '\0';
  show('game'); saveGame(); run();
}

// --- Onlayn o'yin
function take(v) { // serverdan yangi ko'rinish
  if (!room || v.code !== room.code) return;
  if (v.same) { endAt = Date.now() + v.left; return; }
  if (v.v <= room.v) return;
  const was = room.status;
  if (busy) { queued = v; return; }
  if (v.me < 0 && v.status === 'lobby' && was === 'lobby') { toast('Xona egasi sizni chiqardi'); closeRoom(); return; }
  room = v; endAt = Date.now() + v.left; span = Math.max(1, v.left);
  if (v.status === 'lobby') { if (was !== 'lobby') { gen++; S = null; user.room = v.code; show('lobby'); } else if (screen === 'lobby') lobbyView(); return; }
  S = v.state;
  if (was === 'lobby' || screen !== 'game') { shown = was === 'lobby' ? 0 : S.n; line = `Navbat: ${nm(S.cur)}`; face = S.dice; pop = '\0'; at = S.players.map((p) => (was === 'lobby' ? 0 : p.pos)); show('game'); }
  if (v.status === 'over' && user) user.room = '';
  onlinePlay();
}
async function onlinePlay() {
  const my = ++gen;
  if (!await present(my)) return;
  if (queued) { const q = queued; queued = null; take(q); }
}
function openRoom(v) { room = { ...v, v: 0, status: v.status === 'lobby' ? 'lobby' : 'join' }; mode = 'online'; S = null; busy = false; queued = null; gen++; user.room = v.code; if (v.status === 'lobby') { room = v; show('lobby'); } else take(v); loop(); }
function closeRoom() { gen++; room = null; S = null; busy = false; queued = null; if (user) user.room = ''; show('home'); }
let looping = false;
async function loop() {
  if (looping) return;
  looping = true;
  while (room) {
    const my = room.status === 'play' && mine();
    await wait(document.hidden ? 5000 : my ? 3500 : room.status === 'over' ? 6000 : 1500);
    if (!room || document.hidden) continue;
    const code = room.code;
    try { const v = await call('poll', { code, v: Math.max(room.v, queued?.v || 0) }); lost = 0; if (room?.code === code) take(v); } catch (e) {
      if (e.code === 'NO_ROOM') { toast(e.message); closeRoom(); } else if (++lost === 3) toast(e.message);
    }
  }
  looping = false;
}
setInterval(() => { // vaqt chizig'i
  if (screen !== 'game' || mode !== 'online' || room?.status !== 'play') return;
  const n = actorIdx(), left = endAt - Date.now();
  [...$('#people').children].forEach((b, i) => {
    let bar = b.querySelector('i');
    if (i !== n) { bar?.remove(); return; }
    if (!bar) { bar = document.createElement('i'); b.append(bar); }
    bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left / span))})`;
  });
}, 500);

let sending = false;
async function send(a) { // bitta yurish: mahalliy yoki serverga
  if (busy || sending) return;
  if (mode !== 'online') {
    const i = E.actor(S);
    try { E.act(S, i, a); } catch (e) { if (!(e instanceof E.GameError)) throw e; toast(e.message); return; }
    saveGame(); run(); return;
  }
  sending = true;
  try { take(await call('act', { code: room.code, a })); } catch (e) { toast(e.message); }
  sending = false;
}
async function toRoom(op, x) {
  if (sending) return;
  sending = true;
  try { take(await call('room', { op, code: room.code, x })); } catch (e) { toast(e.message); }
  sending = false;
}
async function enter(op, code, x) {
  try {
    if (!user) user = await call('me');
    openRoom(await call('room', { op, code, x }));
  } catch (e) { if (user && op === 'join') user.room = user.room === code ? '' : user.room; toast(e.message); show('home'); }
}

// --- Oynalar
function openSheet(kind, arg) { sheet = { kind, arg }; drawSheet(); $('#shade').hidden = false; $('#sheet').scrollTop = 0; $('#sheet').focus({ preventScroll: true }); }
function closeSheet() { sheet = null; $('#shade').hidden = true; document.querySelectorAll('.conf').forEach((e) => e.remove()); }
const head = (t, x = true) => `<div class="head"><h2>${t}</h2>${x ? '<button data-do="close" aria-label="Yopish">×</button>' : ''}</div>`;
const propsOf = (i) => CELLS.flatMap((c, p) => (S.own[p] === i ? [p] : []));
const status = (p) => (S.mort[p] ? 'garovda' : `ijara ${CELLS[p].k === 'util' ? (E.fullSet(S, S.own[p], p) ? 'zar × 10' : 'zar × 4') : E.rentAt(S, p)}${S.lv[p] === 5 ? ', saroy' : S.lv[p] ? `, ${S.lv[p]} uy` : ''}`);
const pickList = (who, side) => { const l = propsOf(who).filter((p) => E.canTrade(S, who, p)); return l.length ? `<div class="pick">${l.map((p) => `<button style="--g:${gcol(p)}" class="${draft[side].has(p) ? 'on' : ''}" data-do="pick:${side}:${p}" aria-pressed="${draft[side].has(p)}">${esc(CELLS[p].name)} ${CELLS[p].price}${S.mort[p] ? ' (garov)' : ''}</button>`).join('')}</div>` : '<p class="note">Ayirboshlaydigan mulk yo\'q</p>'; };
const names = (l) => l.map((p) => `<div class="prop" style="--g:${gcol(p)}"><i></i><div><b>${esc(CELLS[p].name)}</b><small>narxi ${CELLS[p].price}${S.mort[p] ? ', garovda' : ''}</small></div><span></span></div>`).join('');

const SHEETS = {
  menu: () => `${head('Menyu')}<button data-do="sound">Ovoz: ${['o\'chiq', 'past', 'baland'][set.sound]}</button><button data-do="fast">Tezlik: ${set.fast ? 'tez' : 'oddiy'}</button><button data-do="rules">Qoidalar</button>${mode === 'online' ? '' : '<button data-do="pause">Bosh ekranga chiqish (o\'yin saqlanadi)</button>'}<button class="go" data-do="quitAsk">${mode === 'online' ? 'Taslim bo\'lib chiqish' : 'O\'yinni tugatish'}</button>`,
  quit: () => `${head('Aniqmi?')}<p>${mode === 'online' ? 'Hamma mulkingiz bankka qaytadi va o\'yin sizsiz davom etadi.' : 'Bu o\'yin o\'chadi, qaytarib bo\'lmaydi.'}</p><button class="go big" data-do="quit">Ha, chiqaman</button><button class="big" data-do="close">O'ynayman</button>`,
  rules: () => `${head('Qoidalar')}<ol class="rules">${RULES.map((r) => `<li>${r}</li>`).join('')}</ol>`,
  deed: (i) => `${head(esc(CELLS[i].name))}<div style="display:grid;justify-items:center">${deed(i)}</div><p class="note">${S.own[i] >= 0 ? `Egasi: ${esc(nm(S.own[i]))}${S.mort[i] ? ', garovda' : ''}` : 'Hali hech kimniki emas'}</p>`,
  person: (i) => { const p = S.players[i], l = propsOf(i); return `${head(esc(p.name))}<p>Puli ${coin(p.cash)} &nbsp; Jami boyligi ${coin(E.worth(S, i))}${p.card ? ` &nbsp; Ozodlik qog'ozi: ${p.card}` : ''}</p><div>${l.length ? l.map((x) => `<div class="prop" style="--g:${gcol(x)}"><i></i><div><b>${esc(CELLS[x].name)}</b><small>${status(x)}</small></div><span></span></div>`).join('') : '<p class="note">Hali mulki yo\'q</p>'}</div>`; },
  mine: () => {
    const i = myIdx(), l = propsOf(i), can = mine() && i === E.actor(S) && !S.trade && S.phase !== 'auction', debt = S.phase === 'debt' && i === S.cur;
    return `${head('Mulklarim')}<p>Puli ${coin(S.players[i].cash)}${debt ? ` &nbsp; Qarz ${coin(S.debt.amt)}` : ''}</p>${debt && S.players[i].cash >= S.debt.amt ? `<button class="go big" data-do="act:pay">To'lash ${S.debt.amt}</button>` : ''}<div>${l.length ? l.map((p) => {
      const btn = []; const free = can && ['roll', 'end'].includes(S.phase);
      if (free && !E.cantBuild(S, i, p)) btn.push(`<button class="gold" data-do="act:build:${p}">${S.lv[p] === 4 ? 'Saroy' : 'Uy'} −${E.buildCost(p)}</button>`);
      if (can && !E.cantSell(S, i, p)) btn.push(`<button data-do="act:sell:${p}">Sotish +${E.buildCost(p) / 2}</button>`);
      if (can && !E.cantMort(S, i, p)) btn.push(`<button data-do="act:mort:${p}">Garov +${E.loan(p)}</button>`);
      if (free && !E.cantRedeem(S, i, p)) btn.push(`<button data-do="act:redeem:${p}">Qaytarish −${E.redeem(p)}</button>`);
      return `<div class="prop" style="--g:${gcol(p)}"><i></i><div><b>${esc(CELLS[p].name)}</b><small>${status(p)}</small></div><div>${btn.join('')}</div></div>`;
    }).join('') : '<p class="note">Hali mulkingiz yo\'q. Bo\'sh shaharga tushsangiz, sotib oling.</p>'}</div>${l.length && !can ? '<p class="note">Qurish va garov o\'z navbatingizda ochiladi.</p>' : ''}`;
  },
  trade: () => {
    const i = S.cur, others = E.alive(S).filter((j) => j !== i), j = draft.to, a = S.players[i], b = S.players[j];
    return `${head('Savdo')}<div class="chips">${others.map((k) => `<button class="${k === j ? 'on' : ''}" data-do="tradeTo:${k}">${esc(nm(k))}</button>`).join('')}</div>
    <div class="side"><h3>Siz berasiz</h3>${pickList(i, 'give')}<label for="gc">Pul: <b id="gcv">${draft.gc}</b> tanga</label><input type="range" id="gc" min="0" max="${Math.floor(a.cash / 10) * 10}" step="10" value="${draft.gc}"></div>
    <div class="side"><h3>${esc(b.name)} beradi</h3>${pickList(j, 'get')}<label for="rc">Pul: <b id="rcv">${draft.rc}</b> tanga</label><input type="range" id="rc" min="0" max="${Math.floor(b.cash / 10) * 10}" step="10" value="${draft.rc}"></div>
    <button class="go big" data-do="offer">Taklif qilish</button>`;
  },
  answer: () => { const t = S.trade; if (!t) return ''; return `${head('Savdo taklifi', false)}<p><b>${esc(nm(t.to))}</b>, sizga <b>${esc(nm(t.from))}</b> taklif qilyapti:</p><div class="side"><h3>Siz olasiz</h3>${names(t.give)}${t.gc ? coin(t.gc) : ''}</div><div class="side"><h3>Siz berasiz</h3>${names(t.get)}${t.rc ? coin(t.rc) : ''}</div><button class="go big" data-do="act:accept">Roziman</button><button class="big" data-do="act:decline">Yo'q, rahmat</button>`; },
  emotes: () => `${head('Reaksiya')}<div class="emos">${EMOTES.map((e, i) => `<button data-do="emote:${i}">${e}</button>`).join('')}</div>`,
  pieces: () => `${head('Donangizni tanlang')}<div class="chips">${PIECES.map((n, i) => { const o = room.state.players.find((p) => p.piece === i && !p.bot); return `<button data-do="takePiece:${i}" ${o ? 'disabled' : ''} style="display:grid;justify-items:center;flex:1 0 28%"><span style="width:52px">${ico('p' + i, 'pk')}</span>${n}</button>`; }).join('')}</div>`,
  over: () => `${head(`${esc(nm(S.winner))} yutdi!`, false)}<div>${S.rank.map((i, k) => `<div class="rank ${mode === 'online' && i === room?.me ? 'me' : ''}"><b>${k + 1}</b><span class="rf" style="background:${col(i)}">${portrait(S.players[i])}</span><span>${esc(nm(i))}</span>${S.players[i].out ? '<small>bankrot</small>' : coin(E.worth(S, i))}</div>`).join('')}</div><button class="go big" data-do="again">Yana o'ynash</button><button class="big" data-do="leaveOver">Bosh ekran</button>`,
  join: () => `${head('Do\'stlar bilan onlayn')}<button class="go big" data-do="create">Xona ochish</button><label for="codein"><b>Yoki xona kodini yozing</b></label><div class="seat" style="grid-template-columns:1fr auto"><input id="codein" maxlength="5" autocomplete="off" autocapitalize="characters" placeholder="ABCDE"><button class="gold" data-do="joinCode">Kirish</button></div>`,
  offline: () => `${head('Onlayn o\'yin')}<p>Do'stlar bilan onlayn o'yin va reyting Telegram botning ichida ishlaydi. Bu yerda botlarga qarshi yoki bitta telefonda birga o'ynab ko'ring.</p><button class="go big" data-do="bots">Botlarga qarshi</button>`,
  top: (d) => `${head('Reyting')}${!d ? '<p class="note">Yuklanyapti…</p>' : d.list.length ? `<div>${d.list.map((p, k) => `<div class="rank ${p.me ? 'me' : ''}"><b>${k + 1}</b><span class="rf">${portrait({ ...p, piece: k % 6 }, false)}</span><span><b>${esc(p.name)}</b><small>${p.wins} g'alaba, ${p.games} o'yin</small></span><b>${p.points}</b></div>`).join('')}</div>${d.place > 50 ? `<p>Sizning o'rningiz: <b>${d.place}</b></p>` : ''}` : '<p>Hali hech kim yo\'q. Do\'stlaringiz bilan bitta onlayn o\'yinni tugating va birinchi bo\'ling.</p>'}<p class="note">Ochko faqat kamida ikki odam qatnashgan onlayn o'yindan beriladi.</p>`,
};
function drawSheet() { const e = $('#sheet'), y = e.scrollTop; e.innerHTML = SHEETS[sheet.kind](sheet.arg); e.scrollTop = y; if (sheet.kind === 'over' && !sheet.party) { sheet.party = true; party(); } }
function party() {
  beep('win'); haptic('win');
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  for (let k = 0; k < 44; k++) { const c = document.createElement('i'); c.className = 'conf'; c.style.cssText = `left:${Math.random() * 100}%;background:${['#d3273e', '#f5c62e', '#2fb4bd', '#fff', '#2c3ea3'][k % 5]};animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random()}s`; document.body.append(c); setTimeout(() => c.remove(), 5600); }
}
const newDraft = (to) => ({ to, give: new Set(), get: new Set(), gc: 0, rc: 0 });
function leaveGame() { if (mode === 'online') DO.leaveRoom(); else { gen++; busy = false; S = null; store.set('game', null); show('home'); } }

// --- Tugmalar
const DO = {
  home: () => show('home'), close: closeSheet, rules: () => openSheet('rules'), menu: () => openSheet('menu'), mine: () => openSheet('mine'), emotes: () => openSheet('emotes'), answer: () => openSheet('answer'), result: () => openSheet('over'),
  bots() { seats = []; addSeat(false, user?.name?.slice(0, 14) || store.get('name', 'Men')); seats[0].photo = user?.photo; for (let k = 0; k < 3; k++) addSeat(true); show('setup'); },
  hot() { seats = []; addSeat(false, user?.name?.slice(0, 14)); seats[0].photo = user?.photo; addSeat(false); show('setup'); },
  add(b) { addSeat(b === '1'); setup(); }, drop(i) { seats.splice(i, 1); setup(); },
  kind(i) { const s = seats[i], auto = BOTS.includes(s.name) || /^\d-o'yinchi$/.test(s.name); s.bot = !s.bot; if (auto) { s.name = ''; s.name = s.bot ? BOTS.find((n) => !seats.some((q) => q.name === n)) : `${+i + 1}-o'yinchi`; } setup(); },
  piece(i) { const s = seats[i], k = (s.piece + 1) % 6, o = seats.find((q) => q.piece === k); if (o) o.piece = s.piece; s.piece = k; setup(); },
  limit(v) { if (screen === 'lobby') toRoom('limit', +v); else { limit = +v; store.set('limit', limit); setup(); } },
  startLocal() {
    seats.forEach((s, i) => { s.name = s.name.trim() || `${i + 1}-o'yinchi`; });
    const h = seats.filter((s) => !s.bot); if (h.length === 1) store.set('name', h[0].name);
    startLocal(E.newGame(seats, { limit }), 'hot');
  },
  resume() { const g = store.get('game', null); if (!g) return show('home'); const { mode: m, ...s } = g; startLocal(s, m || 'hot'); },
  online: () => openSheet(online ? 'join' : 'offline'),
  create: () => enter('create', '', 30),
  joinCode() { const c = $('#codein').value.trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(c)) return toast('Kod 5 ta belgi bo\'ladi'); enter('join', c); },
  rejoin: () => enter('join', user.room),
  roomBot: () => toRoom('bot'), kick: (i) => toRoom('kick', +i), startRoom: () => toRoom('start'), myPiece: () => openSheet('pieces'), takePiece(i) { closeSheet(); toRoom('piece', +i); },
  share: () => safe(() => tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(inviteLink())}&text=${encodeURIComponent('Manapoliya o\'ynaymizmi? Xonam tayyor, kel!')}`)),
  copy: () => navigator.clipboard.writeText(inviteLink()).then(() => toast('Havola nusxalandi')).catch(() => toast(inviteLink())),
  leaveRoom() { const c = room.code; closeRoom(); call('room', { op: 'leave', code: c }).catch(() => {}); },
  async top() { if (!online) return openSheet('offline'); openSheet('top'); try { const d = await call('top'); if (sheet?.kind === 'top') openSheet('top', d); } catch (e) { toast(e.message); } },
  deed(i) { if (CELLS[i].price) openSheet('deed', +i); else toast({ luck: 'Omad: tasodifiy karta', chest: 'Xazina: tasodifiy karta', tax: `Soliq: ${CELLS[i].amt} tanga`, start: 'Start: har o\'tganda 200 tanga', jail: 'Zindon: shunchaki tushsangiz, mehmonsiz', rest: 'Choyxona: dam oling, hech narsa to\'lamaysiz', gojail: 'Bu yerga tushsangiz, zindonga ketasiz' }[CELLS[i].k]); },
  person: (i) => openSheet('person', +i),
  act(t, pos) { if (['accept', 'decline', 'pay'].includes(t)) closeSheet(); haptic('light'); send(pos === undefined ? { t } : { t, pos: +pos }); },
  bid: (n) => send({ t: 'bid', amt: +n }),
  emote(i) { closeSheet(); if (!busy) send({ t: 'emote', e: +i }); else toast('Yurish tugashini kuting'); },
  trade() { const j = E.alive(S).find((k) => k !== S.cur); draft = newDraft(j); openSheet('trade'); },
  tradeTo(j) { const d = newDraft(+j); d.give = draft.give; d.gc = draft.gc; draft = d; drawSheet(); },
  pick(side, p) { const s = draft[side]; if (!s.delete(+p)) s.add(+p); drawSheet(); },
  offer() { const t = { t: 'trade', to: draft.to, give: [...draft.give], get: [...draft.get], gc: draft.gc, rc: draft.rc }, bad = E.badTrade(S, { ...t, from: S.cur }); if (bad) return toast(bad); closeSheet(); send(t); },
  sound() { set.sound = (set.sound + 2) % 3; store.set('settings', set); drawSheet(); others = false; beep('turn'); }, fast() { set.fast = !set.fast; store.set('settings', set); drawSheet(); },
  pause() { gen++; busy = false; S = null; show('home'); }, quitAsk: () => openSheet('quit'),
  quit() { if (mode === 'online') DO.leaveRoom(); else leaveGame(); },
  again() { if (mode === 'online') toRoom('again'); else startLocal(E.newGame(S.players.map(({ name, bot, piece, photo }) => ({ name, bot, piece, photo })), S.opts), mode); },
  leaveOver: leaveGame,
};
document.addEventListener('click', (e) => {
  if (e.target.id === 'shade' && !['over', 'answer'].includes(sheet?.kind)) return closeSheet();
  const b = e.target.closest('[data-do]');
  if (!b || b.disabled) return;
  const [f, ...a] = b.dataset.do.split(':');
  if (!['act', 'bid', 'sound', 'emote'].includes(f)) { others = false; beep('tap'); }
  DO[f](...a);
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.name) seats[t.dataset.name].name = t.value;
  if (t.id === 'gc' || t.id === 'rc') { draft[t.id] = +t.value; $(`#${t.id}v`).textContent = t.value; }
  if (t.id === 'codein') t.value = t.value.toUpperCase();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') goBack(); if (e.key === 'Enter' && e.target.id === 'codein') DO.joinCode(); });

show('home');
if (online) {
  const code = (new URLSearchParams(location.search).get('room') || tg.initDataUnsafe?.start_param || '').toUpperCase();
  call('me').then((u) => { user = u; if (/^[A-Z0-9]{5}$/.test(code)) enter('join', code); else if (screen === 'home') home(); }).catch((e) => toast(e.message));
}
