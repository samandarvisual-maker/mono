import * as E from '../tgcloud/lib/engine.js';
import * as MP from '../tgcloud/lib/maps.js';
import * as M from '../tgcloud/lib/meta.js';

const { MAPS, MAP_KEYS } = MP;
let CELLS = [], GROUPS = {}, mapKey = ''; // tanlangan xaritaning nom va belgilari, useMap() to'ldiradi
const $ = (q) => document.querySelector(q);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const V = '/*VER*/'; // rasm va ovoz versiyasi, build qo'yadi
const src = (id) => `img/${id.startsWith('e:') ? `e/${id.slice(2)}` : id}.webp?v=${V}`;
const ico = (id, cls = '') => (id === 'house' || id === 'pips' ? `<svg class="ic ${cls}" viewBox="0 0 ${id === 'house' ? 12 : 16} 12" aria-hidden="true"><use href="#${id}"/></svg>` : `<img class="ic ${cls}" src="${src(id)}" alt="" draggable="false">`);
const sceneOf = (k) => src(k === 'uz' ? 'scene' : `map_${k}`);
const ICON = { luck: 'luck', chest: 'chest', tax: 'tax', start: 'start', jail: 'jail', rest: 'rest', gojail: 'gojail' };
function useMap(k) {
  if (!MAPS[k]) k = 'uz';
  if (k === mapKey) return;
  mapKey = k;
  const m = MAPS[k];
  CELLS = E.CELLS.map((c, i) => { const x = m.cells?.[i]; return { ...c, name: x?.name || c.name, icon: x?.icon || c.icon || (c.g ? `c${i}` : ICON[c.k]) }; });
  GROUPS = Object.fromEntries(Object.entries(E.GROUPS).map(([g, v]) => [g, { ...v, name: m.sets?.[g] || v.name }]));
  const b = document.body;
  b.dataset.map = k; b.style.setProperty('--tile', m.bg); b.style.setProperty('--frame', m.frame); b.style.setProperty('--acc', m.acc);
  if (tg) { safe(() => tg.setHeaderColor(m.bg)); safe(() => tg.setBackgroundColor(m.bg)); safe(() => tg.setBottomBarColor(m.bg)); }
}
// Odam: Telegram rasmi, bo'lmasa ismining bosh harfi. Bot ham harf bilan.
const letter = (n) => ([...String(n).trim()].find((c) => /[\p{L}\p{N}]/u.test(c)) || '?').toUpperCase();
const portrait = (p) => `<span class="av ${p.frame ? `fr fr-${p.frame}` : ''} ${p.bot ? 'bt' : ''}" style="--c:${COLORS[p.piece ?? 0]}"><b>${esc(letter(p.name))}</b>${/^https:\/\//.test(p.photo || '') ? `<img src="${esc(p.photo)}" alt="" referrerpolicy="no-referrer" draggable="false">` : ''}</span>`;
document.addEventListener('error', (e) => { if (e.target.matches?.('.av>img')) e.target.remove(); }, true); // rasm ochilmasa harf qoladi
const coin = (n) => `<span class="coin">${ico('coin')}${Math.round(n)}</span>`;
const COLORS = ['#2166d1', '#4a4f63', '#c21f3a', '#d07a12', '#8c9a10', '#8a3fb0'];
const TINTS = ['Ko\'k', 'Kulrang', 'Qizil', 'To\'q sariq', 'Yashil', 'Binafsha'];
const EMOTES = ['😂', '😎', '😱', '😭', '👏', '🔥', '🙏', '🤝'];
const LIMITS = [[20, '20 aylana'], [30, '30 aylana'], [0, 'Oxirigacha']];
const RULES = ['Zar tashlab yuring. Startdan o\'tsangiz, 200 tanga olasiz.', 'Bo\'sh shaharga tushsangiz, sotib oling. Olmasangiz, auksionga chiqadi.', 'Birovning mulkiga tushsangiz, ijara to\'laysiz.', 'Bir rangdagi hamma shahar sizniki bo\'lsa, ijara ikki baravar bo\'ladi va uy qurasiz: 4 ta uy, keyin saroy.', 'Juft tushsa, yana yurasiz. Ketma-ket uch marta juft tushsa, zindonga ketasiz.', 'Zindondan 50 tanga, ozodlik qog\'ozi yoki juft zar bilan chiqasiz.', 'Pul yetmasa, uylarni yarim narxda soting yoki mulkni garovga qo\'ying.', 'Navbatingizda boshqalar bilan mulk ayirboshlang.', '3, 5, 7, 10, 13, 15... aylanalarda voqea bo\'ladi: kimdir yutadi, kimdir zarar ko\'radi.', 'Pul kerak bo\'lsa, bankdan yoki o\'yinchidan foizga qarz oling. Har navbatda foiz qo\'shiladi.', 'Oxirida qolgan odam yutadi. Aylana cheklangan bo\'lsa, eng boy odam yutadi.'];

// --- Telegram
const tg = window.Telegram?.WebApp?.initData ? window.Telegram.WebApp : null;
const online = !!tg?.Serverless;
const safe = (f) => { try { return f(); } catch { return undefined; } };
if (tg) {
  safe(() => tg.ready()); safe(() => tg.expand()); safe(() => tg.disableVerticalSwipes()); safe(() => tg.lockOrientation());
  safe(() => tg.BackButton.onClick(goBack));
}
const haptic = (t) => safe(() => (t === 'win' ? tg?.HapticFeedback.notificationOccurred('success') : t === 'bad' ? tg?.HapticFeedback.notificationOccurred('error') : tg?.HapticFeedback.impactOccurred(t)));
const call = (name, input = {}) => new Promise((ok, bad) => {
  tg.Serverless.call(name, input, (err, res) => (err ? bad(Object.assign(new Error(err.type === 'ENDPOINT_ERROR' ? err.message : 'Internet uzildi, qayta urinyapman'), { rule: err.type === 'ENDPOINT_ERROR', code: err.parameters?.code })) : ok(res)));
});

// --- Xotira va ovoz
const store = { get: (k, d) => safe(() => JSON.parse(localStorage.getItem('manapoly.' + k))) ?? d, set: (k, v) => safe(() => (v === null ? localStorage.removeItem('manapoly.' + k) : localStorage.setItem('manapoly.' + k, JSON.stringify(v)))) };
const set = { sound: 2, fast: false, voice: true, ...store.get('settings', {}) };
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
// Diktor: har bir voqea matni uchun alohida mp3 (nomi matn xeshi, matn o'zgarsa eski ovoz o'qilmaydi)
const VOICE = /*VOICE*/{}/*END*/; // xesh: uzunligi (soniya)
const textKey = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); };
const voiceOn = () => set.voice && set.sound > 0;
// Ovoz `at` lahzada (performance.now) boshlanadi. Kech yoqilsa yoki kech yuklansa, matnga yetib olgan joyidan davom etadi
function narrate(text, at) {
  const key = textKey(text), len = VOICE[key];
  if (!len) return null;
  let node = null, buf = null, dead = false;
  const halt = () => { safe(() => node?.stop()); node = null; };
  const play = () => safe(() => {
    if (dead || node || !buf || !voiceOn() || !audio) return;
    const late = (performance.now() - at) / 1000;
    if (late > len - .3) return;
    const g = audio.createGain(); g.gain.value = set.sound === 2 ? 1 : .45;
    node = audio.createBufferSource(); node.buffer = buf; node.connect(g).connect(audio.destination);
    node.start(audio.currentTime + Math.max(0, -late), Math.max(0, late));
  });
  const load = () => { if (buf || !voiceOn() || !audio) return; fetch(`snd/v/${key}.mp3?v=${V}`).then((r) => { if (!r.ok) throw r; return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => audio.decodeAudioData(b, ok, no))).then((b) => { buf = b; play(); }).catch(() => {}); };
  load();
  return { len, sync() { if (voiceOn()) { load(); play(); } else halt(); }, stop() { dead = true; halt(); } };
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
  if (name !== 'game') flushTally();
  screen = name; closeSheet(); endEvent?.();
  safe(() => (name === 'home' && tab === 'home' ? tg?.BackButton.hide() : tg?.BackButton.show()));
  safe(() => (name === 'game' ? tg?.enableClosingConfirmation() : tg?.disableClosingConfirmation()));
  if (name === 'home') useMap(sel); else if (name === 'lobby' || name === 'invite') useMap(room.state.map);
  ({ home, setup, plan: planView, lobby: lobbyView, invite: inviteView, splash, game: gameView })[name]();
}
function goBack() {
  if (sheet) return sheet.kind === 'over' ? leaveGame() : closeSheet();
  if (screen === 'game') return openSheet('menu');
  if (screen === 'splash') return safe(() => tg.close());
  if (screen === 'lobby') return DO.lobbyBack();
  if (screen === 'invite') return closeRoom();
  if (screen === 'home' && tab !== 'home') return DO.tab('home');
  show('home');
}

// --- Men: gavhar, vazifa, daraja. Telegramda serverda, brauzerda shu telefonning o'zida saqlanadi
const day = () => M.dayOf(Date.now());
let own = null; // brauzerdagi hisob
const meta = () => { if (user?.meta) return M.today(user.meta, day(), user.id); own ||= { ...M.fresh(), ...store.get('meta', {}) }; return M.today(own, day(), 0); };
const mapOpen = (k) => M.owns(meta(), 'map', k, day());
async function metaDo(op, x = {}) {
  if (online) { const r = await call('meta', { op, ...x }); if (r.meta) user.meta = r.meta; if (r.mute !== undefined) user.mute = r.mute; return r.out; }
  const m = meta(), d = day();
  const out = { claim: () => M.claim(m, d), quest: () => M.claimQuest(m, x.id), buy: () => M.buy(m, x.kind, x.id, d) && 0, wear: () => M.wear(m, x.kind, x.id, d), progress: () => M.progress(m, x.add), local: () => M.gameDone(m, { win: x.win, online: false, map: x.map }) }[op]();
  store.set('meta', m);
  return out;
}
// O'yin davomida vazifalar uchun hisob: mening yurishlarim
let tally = {}, gain = null;
const meIn = () => (mode === 'online' ? room?.me ?? -1 : S.players.findIndex((p) => !p.bot));
function count(e) {
  const i = meIn(), add = (k, n = 1) => { tally[k] = (tally[k] || 0) + n; };
  if (i < 0) return;
  if (e.t === 'event') add('event');
  if (e.t === 'deal' && (e.p === i || e.to === i)) add('deal');
  if (e.t === 'pay' && e.why === 'rent' && e.to === i) add('rent', e.amt);
  if (['buy', 'won', 'deal'].includes(e.t) && (e.p === i || e.to === i)) { const n = 'ABCDEFG'.split('').filter((g) => E.groupOf(g).every((p) => S.own[p] === i)).length; if (n > (tally.sets || 0)) { add('set', n - (tally.sets || 0)); tally.sets = n; } }
  if (e.p !== i) return;
  if (e.t === 'buy' || (e.t === 'won' && e.amt)) add('buy');
  if (e.t === 'build') add(e.lv === 5 ? 'palace' : 'build');
  if (e.t === 'roll' && e.d[0] === e.d[1]) add('dbl');
}
function flushTally() {
  const { sets, ...add } = tally;
  tally = sets ? { sets } : {};
  if (Object.keys(add).length && (user || !online)) metaDo('progress', { add }).catch(() => {});
}
async function finishGame() { // natija oynasidagi mukofot
  if (gain?.n === S.n) return;
  const i = meIn(), place = S.rank.indexOf(i), people = S.players.filter((p) => !p.bot).length, mineG = gain = { n: S.n, xp: 0, pts: 0 };
  flushTally();
  try {
    if (mode === 'online') { mineG.pts = M.leaguePts(place, people); mineG.xp = M.onlineXp(place); await wait(700); if (user) setUser(await call('me')); } else mineG.xp = await metaDo('local', { win: place === 0, map: S.opts.map });
  } catch { /* internet yo'q, mukofot keyin */ }
  if (sheet?.kind === 'over') drawSheet();
}

// --- Bosh ekran: to'rtta bo'lim
let tab = 'home', sel = store.get('map', 'uz'), topTab = 'week', topData = null;
const e3 = (n, cls = '') => ico(`e:${n}`, cls);
const ICONS_USED = ['e:gem-stone', 'e:house', 'e:bullseye', 'e:shopping-bags', 'e:trophy', 'e:wrapped-gift', 'e:busts-in-silhouette', 'e:robot', 'e:gear', 'e:locked', 'e:fire', 'e:1st-place-medal', 'e:2nd-place-medal', 'e:3rd-place-medal', 'e:crown', 'e:game-die', 'e:mobile-phone', 'e:check-mark-button', 'e:world-map', 'e:glowing-star', 'e:bell', 'e:alarm-clock'];
document.addEventListener('pointerdown', () => comeBack());
setTimeout(() => ICONS_USED.forEach((i) => { new Image().src = src(i); }), 1500);
const gems = (n) => `<span class="gem">${e3('gem-stone')}${n}</span>`;
const myFace = () => portrait({ name: user?.name || store.get('name', 'Men'), photo: user?.photo, piece: 0, frame: meta().frame });
const mapState = (k) => (!MAPS[k].price ? '' : meta().own.includes(`map:${k}`) ? '' : M.mapOfDay(day()) === k ? 'today' : 'lock');
const ready = () => meta().q.ids.filter((q) => (meta().q.p[q] || 0) >= M.QUESTS[q].n && !meta().q.got.includes(q)).length + (M.canClaim(meta(), day()) ? 1 : 0) + (meta().q.got.length === 3 && !meta().q.chest ? 1 : 0);

function home() {
  const m = meta(), lv = M.levelOf(m.xp), lo = M.xpFor(lv), hi = M.xpFor(lv + 1), n = ready();
  $('#screen').innerHTML = `<div class="shell"><img class="wall" src="${sceneOf(sel)}" alt=""><header class="hud"><button class="me" data-do="settings" aria-label="Profil va sozlamalar">${myFace()}<em>${lv}</em></button><div class="lv"><b>${esc(user?.name || store.get('name', 'O\'yinchi'))}</b><i><u style="width:${Math.round((m.xp - lo) / (hi - lo) * 100)}%"></u></i><span>${M.titleOf(lv)}</span></div><button class="gemb" data-do="tab:shop">${gems(m.gems)}</button><button class="cog" data-do="settings" aria-label="Sozlamalar">${e3('gear')}</button></header>
  <div class="tabv" id="tabv">${TABS[tab]()}</div>
  <nav class="tabs">${[['home', 'house', 'O\'yin'], ['quests', 'bullseye', 'Vazifalar'], ['shop', 'shopping-bags', 'Do\'kon'], ['top', 'trophy', 'Liga']].map(([k, i, t]) => `<button class="${tab === k ? 'on' : ''}" data-do="tab:${k}">${e3(i)}${t}${k === 'quests' && n ? `<em>${n}</em>` : ''}</button>`).join('')}</nav></div>`;
  if (tab === 'home') carousel();
}
function carousel() {
  const c = $('.maps'), i = MAP_KEYS.indexOf(sel);
  c.scrollLeft = c.children[i].offsetLeft - (c.clientWidth - c.children[i].clientWidth) / 2;
  let t;
  c.onscroll = () => { clearTimeout(t); t = setTimeout(() => {
    const mid = c.scrollLeft + c.clientWidth / 2, k = MAP_KEYS[[...c.children].reduce((b, x, j) => (Math.abs(x.offsetLeft + x.clientWidth / 2 - mid) < Math.abs(c.children[b].offsetLeft + c.children[b].clientWidth / 2 - mid) ? j : b), 0)];
    if (k !== sel) { pickMap(k); beep('tap'); haptic('light'); }
  }, 90); };
}
function pickMap(k) {
  sel = k; store.set('map', k); useMap(k);
  if (screen !== 'home') return;
  $('.wall').src = sceneOf(k);
  document.querySelectorAll('.maps>*').forEach((x, j) => x.classList.toggle('on', MAP_KEYS[j] === k));
  document.querySelectorAll('.dots i').forEach((x, j) => x.classList.toggle('on', MAP_KEYS[j] === k));
}
const playMap = () => (mapOpen(sel) ? sel : M.mapOfDay(day()));
const mapCard = (k) => { const m = MAPS[k], st = mapState(k); return `<button class="mcard ${k === sel ? 'on' : ''}" data-do="map:${k}"><img src="${sceneOf(k)}" alt="" draggable="false"><span class="tag">${esc(m.genre)}</span>${st === 'today' ? '<span class="tag free">Bugun bepul</span>' : st === 'lock' ? `<span class="tag lock">${gems(m.price)}</span>` : ''}<span class="cap"><b>${esc(m.name)}</b><small>${esc(m.line)}</small></span></button>`; };
const TABS = {
  home() {
    const pl = user?.plans || [], saved = store.get('game', null), back = user?.room ? 'rejoin' : saved ? 'resume' : '', m = meta(), gift = M.canClaim(m, day()), done = m.q.got.length;
    return `<div class="start"><h1>Manapoliya</h1><div class="maps">${MAP_KEYS.map(mapCard).join('')}</div><div class="dots">${MAP_KEYS.map((k) => `<i class="${k === sel ? 'on' : ''}"></i>`).join('')}</div>
    <div class="acts">${pl.length ? `<button class="cont soon" data-do="${pl.length > 1 ? 'plans' : `openPlan:${pl[0].code}`}">${e3('alarm-clock')}<span><b>${whenOf(pl[0].due).short}</b><small>${esc(MAPS[pl[0].map].name)}, ${pl[0].n} kishi${pl.length > 1 ? `, yana ${pl.length - 1} ta o'yin` : ''}</small></span><i data-left="${pl[0].at}"></i></button>` : ''}${back ? `<button class="cont" data-do="${back}">${e3('game-die')}<span><b>Davom ettirish</b><small>${back === 'rejoin' ? 'Onlayn o\'yiningiz kutyapti' : `${saved.round}-aylanada to'xtagan`}</small></span></button>` : ''}
    <button class="play" data-do="quick"><b>O'YNASH</b><small>${online ? (user?.on > 1 ? `Hozir ${user.on} kishi onlayn` : 'Onlayn raqib o\'zi topiladi') : 'Onlayn raqiblar bilan'}</small></button>
    <div class="duo"><button data-do="online">${e3('busts-in-silhouette')}Do'stlar bilan</button><button data-do="bots">${e3('robot')}Botlarga qarshi</button></div>
    <div class="tiles"><button class="${gift ? 'hot' : ''}" data-do="gift">${e3('wrapped-gift')}<b>${gift ? 'Sovg\'a!' : 'Olindi'}</b><small>${m.streak ? `${m.streak}-kun` : 'Har kuni'}</small></button><button data-do="tab:quests">${e3('bullseye')}<b>${done} / 3</b><small>Vazifalar</small></button><button data-do="tab:top">${e3('trophy')}<b>${user?.wpts || 0}</b><small>Liga</small></button></div></div></div>`;
  },
  quests() {
    const m = meta(), d = day(), k = MAPS[M.mapOfDay(d)];
    return `<div class="pane"><section class="panel"><h2>Kunlik sovg'a</h2>${giftGrid()}<button class="gold big" data-do="claim" ${M.canClaim(m, d) ? '' : 'disabled'}>${M.canClaim(m, d) ? `Olish: +${M.GIFTS[M.nextGift(m, d)]}` : 'Ertaga yana keling'}</button></section>
    <section class="panel"><h2>Bugungi vazifalar</h2>${m.q.ids.map((q) => { const x = M.QUESTS[q], p = Math.min(m.q.p[q] || 0, x.n), got = m.q.got.includes(q), ok = p >= x.n; return `<div class="quest ${got ? 'got' : ''}"><div><b>${esc(x.x)}</b><i><u style="width:${p / x.n * 100}%"></u></i><small>${p} / ${x.n}</small></div>${got ? e3('check-mark-button') : `<button class="${ok ? 'go' : ''}" data-do="quest:${q}" ${ok ? '' : 'disabled'}>${gems(`+${x.g}`)}</button>`}</div>`; }).join('')}
    <div class="quest chest"><div><b>Uchalasi uchun sandiq</b><i><u style="width:${m.q.got.length / 3 * 100}%"></u></i><small>${m.q.got.length} / 3</small></div>${m.q.chest ? e3('check-mark-button') : `<button class="${m.q.got.length === 3 ? 'go' : ''}" data-do="quest:chest" ${m.q.got.length === 3 ? '' : 'disabled'}>${gems(`+${M.CHEST}`)}</button>`}</div></section>
    <section class="panel day" data-do="todayMap"><img src="${sceneOf(M.mapOfDay(d))}" alt=""><div><small>Bugungi bepul xarita</small><h2>${esc(k.name)}</h2><p>Ertaga boshqasi ochiladi</p></div></section></div>`;
  },
  shop() {
    const m = meta(), d = day(), it = (kind, id, name, price, pic) => { const has = M.owns(m, kind, id, d) && (kind !== 'map' || mapState(id) !== 'today'), on = m[kind] === id; return `<div class="item">${pic}<b>${esc(name)}</b>${kind === 'map' && has ? '<small>Ochiq</small>' : has ? `<button class="${on ? 'on' : ''}" data-do="wear:${kind}:${on ? '' : id}">${on ? 'Taqilgan' : 'Taqish'}</button>` : `<button class="${m.gems >= price ? 'gold' : ''}" data-do="buy:${kind}:${id}">${gems(price)}</button>`}</div>`; };
    const face = (f) => `<span class="pic">${portrait({ name: user?.name || 'Men', photo: user?.photo, piece: 0, frame: f })}</span>`;
    return `<div class="pane"><section class="panel"><h2>Xaritalar</h2><div class="shelf wide">${MAP_KEYS.filter((k) => MAPS[k].price).map((k) => it('map', k, MAPS[k].name, MAPS[k].price, `<img class="mp" src="${sceneOf(k)}" alt="">`)).join('')}</div></section>
    <section class="panel"><h2>Rasm ramkasi</h2><p class="note">Hamma o'yinda sizni shu ramkada ko'radi.</p><div class="shelf">${Object.entries(M.FRAMES).map(([k, [n, p]]) => it('frame', k, n, p, face(k))).join('')}</div></section>
    <section class="panel"><h2>Zarlar</h2><div class="shelf">${Object.entries(M.DICE).map(([k, [n, p]]) => it('dice', k, n, p, `<span class="pic dc-${k}"><span class="flat">${pips(5)}</span></span>`)).join('')}</div></section><p class="note mid0">Gavhar faqat o'ynab yig'iladi, pulga sotilmaydi.</p></div>`;
  },
  top() {
    const d = topData, list = d?.[topTab] || [], medal = ['1st', '2nd', '3rd'];
    return `<div class="pane"><section class="panel"><div class="chips"><button class="${topTab === 'week' ? 'on' : ''}" data-do="topTab:week">Shu hafta</button><button class="${topTab === 'all' ? 'on' : ''}" data-do="topTab:all">Hamma vaqt</button></div>
    ${topTab === 'week' ? `<p class="note">Dushanbagacha ${M.weekEnds(day())} kun. Mukofot: 1-o'rin ${M.LEAGUE[0][1]}, 2-3 o'rin ${M.LEAGUE[1][1]}, 10 gacha ${M.LEAGUE[2][1]}, 50 gacha ${M.LEAGUE[3][1]} gavhar.</p>` : ''}
    ${!online ? '<p>Liga Telegram botning ichida ishlaydi.</p>' : !d ? '<p class="note">Yuklanyapti…</p>' : list.length ? `<div>${list.map((p, k) => `<div class="rank ${p.me ? 'me' : ''}">${k < 3 ? e3(`${medal[k]}-place-medal`, 'md') : `<b>${k + 1}</b>`}<span class="rf">${portrait({ ...p, piece: k % 6 })}</span><span><b>${esc(p.name)}</b><small>${p.lv}-daraja, ${p.wins} g'alaba</small></span><b>${p.pts}</b></div>`).join('')}</div>${topTab === 'week' && d.place > 50 ? `<p>Sizning o'rningiz: <b>${d.place}</b></p>` : ''}` : `<div class="won">${e3('trophy')}<p><b>Birinchi o'rin hali bo'sh!</b></p><p class="note">Bitta onlayn o'yin o'ynang, liga jadvali sizdan boshlanadi.</p></div><button class="go big" data-do="quick">O'ynash</button>`}</section></div>`;
  },
};
function giftGrid() {
  const m = meta(), d = day(), k = M.nextGift(m, d), can = M.canClaim(m, d);
  return `<div class="gifts">${M.GIFTS.map((g, i) => `<div class="${i < k || (i === k && !can) ? 'got' : i === k ? 'now' : ''}"><small>${i + 1}-kun</small>${e3(i === 6 ? 'wrapped-gift' : 'gem-stone')}<b>+${g}</b></div>`).join('')}</div>`;
}

// --- Yangi mahalliy o'yin
const BOTS = ['Zokir', 'Malika', 'Hoji bobo', 'Nodira', 'Usta', 'Laylo'];
let limit = store.get('limit', 30);
const freePiece = () => TINTS.findIndex((_, k) => !seats.some((s) => s.piece === k));
function addSeat(bot, name) { seats.push({ bot, name: name || (bot ? BOTS.find((n) => !seats.some((s) => s.name === n)) : `${seats.filter((s) => !s.bot).length + 1}-o'yinchi`), piece: freePiece() }); }
function limits(cur) { return `<div class="box"><h3>O'yin uzunligi</h3><div class="chips">${LIMITS.map(([v, t]) => `<button class="${v === cur ? 'on' : ''}" data-do="limit:${v}">${t}</button>`).join('')}</div><p class="note">${cur ? 'Aylana tugaganda eng boy odam yutadi.' : 'Bitta odam qolguncha davom etadi.'}</p></div>`; }
let turnT = store.get('turn', 30);
const TURN_T = [[15, '15 soniya'], [30, '30 soniya'], [60, '1 daqiqa'], [120, '2 daqiqa'], [0, 'O\'chirilgan']];
const turnText = (t) => (t ? `Yurishga ${t < 60 ? `${t} soniya` : `${t / 60} daqiqa`}` : 'Yurishga vaqt cheklanmagan');
const turns = (cur) => `<div class="box"><h3>Yurishga vaqt</h3><div class="chips wch">${TURN_T.map(([v, t]) => `<button class="${v === cur ? 'on' : ''}" data-do="turnTime:${v}">${t}</button>`).join('')}</div><p class="note">${cur ? 'Ulgurmagan odam o\'rniga o\'yin o\'zi yuradi.' : 'Hamma bemalol o\'ylaydi. Ilovadan chiqib ketgan odam o\'rniga 3 daqiqadan keyin bot yuradi.'}</p></div>`;
const mapRow = (cur, can = true) => `<div class="box"><h3>Xarita</h3><div class="mrowx">${MAP_KEYS.filter((k) => can || k === cur).map((k) => `<button class="${k === cur ? 'on' : ''}" data-do="useMap:${k}" ${can ? '' : 'disabled style="opacity:1"'}><img src="${sceneOf(k)}" alt=""><b>${esc(MAPS[k].name)}</b>${mapOpen(k) ? '' : e3('locked', 'lk')}</button>`).join('')}</div></div>`;
function setup() {
  $('#screen').innerHTML = `<div class="page"><div class="bar"><button data-do="home" aria-label="Orqaga">‹</button><h2>Yangi o'yin</h2></div>${mapRow(playMap())}
  <div class="box"><h3>O'yinchilar</h3>${seats.map((s, i) => `<div class="seat"><button class="pc" data-do="piece:${i}" aria-label="Rangni almashtirish: ${TINTS[s.piece]}">${portrait(s)}</button><input id="name${i}" data-name="${i}" maxlength="14" value="${esc(s.name)}" aria-label="Ism"><button data-do="kind:${i}">${s.bot ? 'Bot' : 'Odam'}</button><button class="x" data-do="drop:${i}" aria-label="O'chirish" ${seats.length < 3 ? 'disabled' : ''}>×</button></div>`).join('')}
  <div class="chips"><button data-do="add:0" ${seats.length > 5 ? 'disabled' : ''}>+ Odam</button><button data-do="add:1" ${seats.length > 5 ? 'disabled' : ''}>+ Bot</button></div><p class="note">Yoningizda do'stingiz bormi? <b>+ Odam</b> bosing va bitta telefonda navbat bilan o'ynang.</p></div>
  ${limits(limit)}<button class="go big" data-do="startLocal">Boshlash</button></div>`;
}

// --- Vaqt
const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'], KUN = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
const two = (n) => String(n).padStart(2, '0'), dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
function whenOf(ms) {
  const d = new Date(ms), k = Math.round((dayStart(d) - dayStart(new Date())) / 864e5), time = `${two(d.getHours())}:${two(d.getMinutes())}`, date = `${d.getDate()}-${OY[d.getMonth()]}`;
  const near = k === 0 ? 'Bugun' : k === 1 ? 'Ertaga' : '';
  return { time, date: `${near || KUN[d.getDay()][0].toUpperCase() + KUN[d.getDay()].slice(1)}, ${date}`, short: `${near || date}, ${time}` };
}
const leftText = (ms) => { const t = Math.ceil(Math.max(0, ms) / 1000), m = Math.floor(t / 60); return t <= 0 ? 'hozir' : m < 60 ? `${m}:${two(t % 60)}` : m < 1440 ? `${Math.floor(m / 60)} soat ${m % 60} daq` : `${Math.floor(m / 1440)} kun ${Math.floor(m % 1440 / 60)} soat`; };
setInterval(() => document.querySelectorAll('[data-left]').forEach((e) => { const t = leftText(e.dataset.left - Date.now()); if (e.textContent !== t) e.textContent = t; }), 400);
let plan = { mode: 'now', day: '', time: '21:00' };
const up5 = (ms) => Math.ceil(ms / 3e5) * 3e5;
const evening = () => { const d = new Date(); d.setHours(21, 0, 0, 0); return d.getTime() - Date.now() > 6e5 ? d.getTime() : d.getTime() + 864e5; };
const iso = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
function planDue() { // 0: hozir, NaN: noto'g'ri
  if (plan.mode === 'now') return 0;
  if (plan.mode === 'eve') return evening();
  if (plan.mode === 'own') return new Date(`${plan.day}T${plan.time}`).getTime();
  const t = Date.now() + plan.mode * 6e4;
  return plan.mode < 30 ? Math.ceil(t / 6e4) * 6e4 : up5(t); // qisqa vaqt daqiqagacha, uzuni 5 daqiqagacha yaxlitlanadi
}
function planNote() {
  const t = planDue();
  if (!t) return t === 0 ? 'Do\'stlar yig\'ilgach, o\'zingiz boshlaysiz.' : 'Kun va soatni tanlang.';
  if (t - Date.now() < 18e4) return 'Bu vaqt juda yaqin yoki o\'tib ketgan. Eng kami: 3 daqiqadan keyin.';
  if (t - Date.now() > 14 * 864e5) return 'Ko\'pi bilan 14 kun oldin belgilash mumkin.';
  const w = whenOf(t); return `${w.date}, soat ${w.time}. Bot 2 daqiqa qolganda hammaga eslatadi.`;
}
const planOk = () => { const t = planDue(); return t === 0 || (t - Date.now() >= 18e4 && t - Date.now() <= 14 * 864e5); };
function whenBox(now = true) {
  const o = [...(now ? [['now', 'Hozir']] : []), ['3', '3 daqiqada'], ['10', '10 daqiqada'], ['30', '30 daqiqada'], ['60', '1 soatda'], ['eve', `${whenOf(evening()).short}`], ['own', 'Kun va soat tanlash']], d = new Date();
  if (!plan.day) plan.day = iso(new Date(d.getTime() + 864e5));
  return `<div class="chips wch">${o.map(([k, t]) => `<button class="${plan.mode === k ? 'on' : ''}" data-do="when:${k}">${t}</button>`).join('')}</div>
  ${plan.mode === 'own' ? `<div class="dt"><label>Kun<input type="date" id="pday" value="${plan.day}" min="${iso(d)}" max="${iso(new Date(d.getTime() + 14 * 864e5))}"></label><label>Soat<input type="time" id="ptime" value="${plan.time}"></label></div>` : ''}<p class="note" id="pnote">${planNote()}</p>`;
}
const wall = (k) => `<img class="wall" src="${sceneOf(k)}" alt="">`;
function splash(err) {
  $('#screen').innerHTML = `<div class="hunt">${wall(sel)}<h1 class="lg">Manapoliya</h1>${err ? `<p>${esc(err)}</p><button class="gold big" data-do="retry">Qayta urinish</button><button data-do="bots">Botlarga qarshi o'ynash</button>` : '<div class="ld" role="status" aria-label="Yuklanyapti"><i></i><i></i><i></i></div>'}</div>`;
}
// Do'stlar bilan yangi o'yin: qachon, qayerda, qancha
function planView() {
  const top = $('.page')?.scrollTop || 0;
  $('#screen').innerHTML = `<div class="room">${wall(playMap())}<div class="page"><div class="bar"><button data-do="home" aria-label="Orqaga">‹</button><h2>Do'stlar bilan</h2></div>
  <form class="box codebox" id="codef"><label for="codein"><b>Kod berishganmi?</b></label><input id="codein" maxlength="5" autocomplete="off" autocapitalize="characters" placeholder="ABCDE"><button class="gold">Ko'rish</button></form>
  <div class="box"><h3>O'yin qachon?</h3>${whenBox()}</div>${turns(turnT)}${mapRow(playMap())}${limits(limit)}</div>
  <div class="cta"><button class="go big" data-do="create" ${planOk() ? '' : 'disabled'}>Yaratish va ulashish</button></div></div>`;
  $('.page').scrollTop = top;
}

// --- Onlayn xona zali
const inviteLink = () => (user.bot.main ? `https://t.me/${user.bot.name}?startapp=${room.code}` : `https://t.me/${user.bot.name}?start=r_${room.code}`);
const pmOk = () => !tg || !!(tg.initDataUnsafe?.user?.allows_write_to_pm || user?.pm);
// Bot xabar yozishi uchun Telegramning o'z oynasi orqali ruxsat so'raydi
const askWrite = () => new Promise((ok) => {
  if (pmOk() || !tg?.requestWriteAccess) return ok(pmOk());
  const end = (y) => { if (y && user) user.pm = true; ok(!!y); };
  try { tg.requestWriteAccess(end); } catch { end(false); }
  setTimeout(() => ok(false), 20000);
});
const roomHero = (r, text) => { const s = r.state, w = r.due ? whenOf(r.due) : null; return `<section class="rh"><img src="${sceneOf(s.map || 'uz')}" alt=""><div><p>${text}</p>${w ? `<h1>${w.time}</h1><h3>${w.date}</h3><span class="cd">Boshlanishiga <b data-left="${endAt}">${leftText(endAt - Date.now())}</b></span>` : `<h1 class="nm">${esc(MAPS[s.map || 'uz'].name)}</h1>`}<div class="facts">${w ? `<span>${esc(MAPS[s.map || 'uz'].name)}</span>` : ''}<span>${s.limit ? `${s.limit} aylana` : 'Oxirigacha'}</span><span>${turnText(s.turn ?? 30)}</span><span>Kod: <b>${r.code}</b></span></div></div></section>`; };
const roomFaces = (r, live) => { const l = r.state.players, kick = live && r.host; return `<div class="box"><h3>O'yinchilar: ${l.length} / 6</h3><div class="party">${l.map((p, i) => `<div class="pf">${i === r.me && live ? `<button class="pb" data-do="myPiece" aria-label="Rangimni almashtirish">${portrait(p)}<em></em></button>` : `<span class="pb">${portrait(p)}</span>`}${kick && i !== r.me ? `<button class="kx" data-do="kick:${p.piece}" aria-label="${esc(p.name)}ni chiqarish">×</button>` : ''}<b>${i === r.me ? 'Siz' : esc(p.name)}</b><small>${p.host ? 'xona egasi' : p.bot ? 'bot' : p.lv ? `${p.lv}-daraja` : ''}</small></div>`).join('')}${live ? Array.from({ length: 6 - l.length }, () => '<button class="pf free" data-do="share"><span class="pb">+</span><b>Chaqirish</b></button>').join('') : ''}</div>${kick && l.length < 6 ? '<button data-do="roomBot">Bot qo\'shish</button>' : ''}</div>`; };
function inviteView() { // havoladan kelgan odam: avval ko'radi, keyin o'zi qo'shiladi
  const r = room, l = r.state.players, h = l.find((p) => p.host) || l[0], full = l.length >= 6 && !l.some((p) => p.bot), open = r.status === 'lobby', top = $('.page')?.scrollTop || 0;
  const who = `<b>${esc(h?.name || 'Do\'stingiz')}</b> sizni o'yinga chaqiryapti`;
  $('#screen').innerHTML = `<div class="room">${wall(r.state.map || r.state.opts?.map || 'uz')}<div class="page"><div class="bar"><button data-do="homeOut" aria-label="Bosh ekran">‹</button><h2>Taklif</h2></div>
  ${open ? roomHero(r, who) + roomFaces(r, false) : `<div class="box won">${e3('game-die')}<h2>${r.status === 'play' ? 'O\'yin boshlanib ketgan' : 'Bu o\'yin tugagan'}</h2><p class="note">${r.status === 'play' ? 'Bu safar kechikdingiz.' : ''} O'zingiz yangi o'yin ochib, do'stlarni chaqiring.</p></div>${roomFaces({ ...r, me: -1 }, false)}`}
  ${open && r.busy ? '<p class="box warn">Hozir boshqa onlayn o\'yindasiz. Bunga qo\'shilsangiz, u o\'yinda taslim bo\'lasiz.</p>' : ''}</div>
  <div class="cta">${open ? `<button class="go big" data-do="joinRoom" ${full || sending ? 'disabled' : ''}>${full ? 'Joy qolmagan' : 'Qo\'shilish'}</button>` : '<button class="go big" data-do="online">Yangi o\'yin ochish</button>'}</div></div>`;
  $('.page').scrollTop = top;
}
function lobbyView() {
  const { state: s, host, me } = room;
  if (room.pub) { // raqib qidirish
    const n = s.players.length;
    $('#screen').innerHTML = `<div class="hunt">${wall(s.map)}<button class="hx" data-do="leaveRoom" aria-label="Bekor qilish">×</button><h2>Raqib qidiryapmiz</h2><p>${esc(MAPS[s.map].name)} xaritasi, 20 aylana</p>
    <div class="radar"><i></i><i></i><i></i><span class="c">${portrait(s.players[me] || s.players[0])}</span>${[0, 1, 2].map((k) => { const p = s.players.filter((_, i) => i !== me)[k]; return `<span class="o o${k} ${p ? 'in' : ''}">${p ? portrait(p) : '<b>?</b>'}</span>`; }).join('')}</div>
    <h3>${n > 1 ? `${n - 1} raqib topildi!` : 'Hozircha birinchi sizsiz'}</h3><p>O'yin <b id="huntT">${Math.ceil(Math.max(0, endAt - Date.now()) / 1000)}</b> soniyadan keyin boshlanadi. Bo'sh joylarni botlar egallaydi.</p></div>`;
    return;
  }
  const n = s.players.length, top = $('.page')?.scrollTop || 0, x = $('.mrowx')?.scrollLeft || 0;
  $('#screen').innerHTML = `<div class="room">${wall(s.map || 'uz')}<div class="page"><div class="bar"><button data-do="lobbyBack" aria-label="Orqaga">‹</button><h2>${room.due ? 'Belgilangan o\'yin' : 'Xona'}</h2></div>
  ${roomHero(room, room.due ? 'O\'yin vaqti' : 'Do\'stlar yig\'ilyapti')}
  <button class="gold big shr" data-do="share">${e3('busts-in-silhouette')}Guruhga ulashish</button>
  ${room.due && !pmOk() ? '<button class="box warn" data-do="allow"><b>Bot sizga eslata olmaydi.</b> Ruxsat berish uchun bosing.</button>' : ''}${roomFaces(room, true)}
  ${host ? `${room.due ? '<div class="box duo2"><button data-do="retime">Vaqtni o\'zgartirish</button><button data-do="cancelAsk">Bekor qilish</button></div>' : ''}${turns(s.turn ?? 30)}${mapRow(s.map || 'uz')}${limits(s.limit)}` : room.due ? '<button class="ghost" data-do="leaveAsk">O\'yindan chiqish</button>' : ''}</div>
  <div class="cta">${host ? `<button class="go big" data-do="startRoom" ${n < 2 ? 'disabled' : ''}>${n < 2 ? (room.due ? 'Do\'stlaringizni chaqiring' : 'Do\'st kutilyapti') : room.due ? 'Vaqtini kutmay boshlash' : 'Boshlash'}</button>` : `<p>${room.due ? 'Vaqti kelganda o\'zi boshlanadi. Bemalol chiqib turing, bot eslatadi.' : 'Xona egasi boshlashini kutyapmiz. Oynani yopmang.'}</p>`}</div></div>`;
  $('.page').scrollTop = top; if ($('.mrowx')) $('.mrowx').scrollLeft = x;
}
setInterval(() => { const e = $('#huntT'); if (e) e.textContent = Math.ceil(Math.max(0, endAt - Date.now()) / 1000); }, 250);

// --- Taxta
const SIDE = (i) => (i % 16 === 0 || i === 10 || i === 26 ? 'corner' : i < 10 ? 'L' : i < 16 ? 'T' : i < 26 ? 'R' : 'B');
const SPOT = (i) => (i <= 10 ? [11 - i, 1] : i <= 16 ? [1, i - 9] : i <= 26 ? [i - 15, 7] : [11, 33 - i]);
const W = [1.36, 1, 1, 1, 1, 1, 1.36], H = [1.18, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.18];
const mid = (a, k) => { const t = a.reduce((x, y) => x + y); let s = 0; for (let j = 0; j < k; j++) s += a[j]; return (s + a[k] / 2) / t * 100; };
const XY = E.CELLS.map((_, i) => { const [r, c] = SPOT(i); return [mid(W, c - 1), mid(H, r - 1)]; });
const gcol = (p) => (CELLS[p].g ? GROUPS[CELLS[p].g].color : CELLS[p].k === 'hub' ? '#3d4659' : '#0c7f92');

function gameView() {
  $('#screen').innerHTML = `<div class="game"><div class="people" id="people"></div>
  <div class="wrap"><div class="board">${CELLS.map((c, i) => { const [r, k] = SPOT(i), side = SIDE(i); return `<button class="cell ${side}" id="c${i}" style="grid-area:${r}/${k}" data-do="deed:${i}"></button>`; }).join('')}
  <div class="mid"><img class="sc" src="${sceneOf(mapKey)}" alt="" draggable="false"><div class="logo ${mapKey !== 'uz' && MAPS[mapKey].name.length > 11 ? 'sm' : ''}">${esc(mapKey === 'uz' ? 'Manapoliya' : MAPS[mapKey].name)}</div><div class="round" id="round"></div><div class="dice dc-${meta().dice}" aria-hidden="true">${[0, 1].map((k) => `<div class="die" id="d${k}">${[1, 2, 3, 4, 5, 6].map(pips).join('')}</div>`).join('')}</div><div class="say" id="say" role="status"></div><div class="pop" id="pop"></div></div>
  <div id="men"></div></div></div><div class="dock" id="dock"></div></div>`;
  $('#men').innerHTML = S.players.map((p, i) => `<div class="man" id="m${i}" style="--c:${col(i)}">${portrait(p)}</div>`).join('');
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
    const boost = S.mods[i]?.k, key = `${o}|${lv}|${S.mort[i]}|${small}|${boost}`;
    if (e.dataset.key === key) return;
    e.dataset.key = key;
    e.classList.toggle('mort', !!S.mort[i]);
    e.style.cssText += `;--g:${c.price ? gcol(i) : 'none'};--bg:${o >= 0 ? `color-mix(in srgb,${col(o)} 24%,#fff)` : c.price ? '#fff' : '#fff3d9'};--o:${o >= 0 ? col(o) : 'none'}`;
    const img = c.icon;
    e.innerHTML = `${img ? ico(img) : ''}<span>${esc(c.name)}</span>${small ? `<small>${small}</small>` : ''}${c.price ? `<u>${lv === 5 ? ico('pips', 'pal') : ico('house').repeat(lv)}</u>` : ''}${o >= 0 ? '<em></em>' : ''}${boost ? `<q>×${boost}</q>` : ''}`;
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
  if (box.children.length !== S.players.length) box.innerHTML = S.players.map((p, i) => `<button data-do="person:${i}" style="--c:${col(i)}"><s hidden>qarz</s><span class="fc">${portrait(p)}</span><span></span><span class="coin"></span></button>`).join('');
  S.players.forEach((p, i) => {
    const b = box.children[i];
    b.className = `${i === n ? 'now' : ''} ${p.out ? 'out' : ''}`;
    b.children[0].hidden = !S.loans.some((q) => q.from === i);
    b.children[2].textContent = p.name + (p.away ? ' 💤' : '');
    b.children[3].innerHTML = p.out ? 'bankrot' : money[i];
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
  return `<article class="deed ${c.g === 'F' ? 'yel' : ''}" style="--g:${gcol(i)}"><header>${ico(c.icon)}<h3>${esc(c.name)}</h3><span>${c.g ? esc(GROUPS[c.g].name) : c.k === 'hub' ? 'Bekat' : 'Korxona'}</span></header><ul>${rows}${row('<b>Narxi</b>', coin(c.price))}</ul></article>`;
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
  else if (sheet && ['mine', 'answer', 'person', 'loan'].includes(sheet.kind)) drawSheet();
}
function dock() {
  const d = $('#dock'), i = actorIdx(), can = mine(), p = S.players[i], my = myIdx(), hot = mode === 'hot' && S.players.filter((q) => !q.bot).length > 1;
  const b = (cls, what, text, off) => `<button class="${cls} big" data-do="${what}" ${off ? 'disabled' : ''}>${text}</button>`;
  let main;
  const act = (t) => `act:${t}`;
  if (!can) {
    const me = my >= 0 ? S.players[my] : null;
    main = S.phase === 'over' ? b('go', 'result', 'Natija') : me?.away && !me.out ? b('gold', 'wake', 'Qaytdim! Botdan boshqaruvni olish') : `<div class="wait">${me?.out && !busy ? 'Siz bankrot bo\'ldingiz. Tomosha qilyapsiz' : `${esc(nm(turnOf))} ${S.trade && !busy ? 'taklifni o\'ylayapti' : 'yuryapti'}…`}</div>`;
  } else if (S.trade) main = b('go', 'answer', 'Taklifni ko\'rish');
  else if (S.phase === 'roll') main = p.jail ? b('go', act('roll'), 'Juft tashlash') + b('gold', act(p.card ? 'card' : 'bail'), p.card ? 'Ozodlik qog\'ozi' : 'To\'lash 50', !p.card && p.cash < E.BAIL) : b('go', act('roll'), hot ? `${esc(p.name)}, zar tashlang` : 'Zar tashlash');
  else if (S.phase === 'buy') { const c = CELLS[p.pos]; main = b('go', act('buy'), `Sotib olish ${c.price}`, p.cash < c.price) + b('white', act('auction'), 'Auksion'); }
  else if (S.phase === 'auction') main = [10, 50, 100].map((k) => b('go', `bid:${S.auc.bid + k}`, `${S.auc.bid + k}`, p.cash < S.auc.bid + k)).join('') + b('white', act('pass'), 'Yo\'q');
  else if (S.phase === 'debt') main = p.cash >= S.debt.amt ? b('go', act('pay'), `To'lash ${S.debt.amt}`) : b('gold', 'mine', 'Pul yig\'ish') + (E.bankLimit(S, i) ? b('white', 'loan', 'Qarz olish') : '') + (E.raise(S, i) || E.bankLimit(S, i) ? '' : b('go', act('bankrupt'), 'Taslim bo\'lish'));
  else main = b('go', act('end'), 'Navbatni berish');
  const turn = can && !S.trade && i === S.cur && ['roll', 'end', 'buy', 'debt'].includes(S.phase);
  d.innerHTML = `<div class="main">${main}</div><div class="sub"><button data-do="mine" ${my < 0 || S.players[my].out ? 'disabled' : ''}>Mulklarim</button><button data-do="trade" ${turn && S.trades < E.TRADES_PER_TURN ? '' : 'disabled'}>Savdo</button><button data-do="loan" ${my < 0 || S.players[my].out ? 'disabled' : ''}>Qarz</button>${mode === 'online' ? '<button class="sq" data-do="emotes" aria-label="Reaksiya">😀</button>' : ''}<button class="sq" data-do="menu" aria-label="Menyu">☰</button></div>`;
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
  count(e);
  switch (e.t) {
    case 'turn': turnOf = e.p; dock(); say(`Navbat: ${n}`); if (me) { beep('turn'); haptic('medium'); } await pace(350); break;
    case 'roll': beep('dice'); haptic('light'); turnDice(e.d, true); await pace(900); say(`${n}: ${e.d[0]} + ${e.d[1]} = ${e.d[0] + e.d[1]}${e.d[0] === e.d[1] ? ', juft!' : ''}`); await pace(250); break;
    case 'move': await walk(e.p, at[e.p], e.to, e.dir, my); if (e.pass) { say(`${n}: Start bonusi 200`); beep('bonus'); setMoney(e.c); } await pace(200); break;
    case 'jail': say(`${n} zindonga tushdi`); beep('jail'); haptic('bad'); at[e.p] = E.JAIL; drawMen(); await pace(1000); break;
    case 'free': say(`${n} zindondan chiqdi`); setMoney(e.c); beep('deal'); await pace(600); break;
    case 'pay': say(e.why === 'loan' ? `${n}: ${e.amt} tanga qarzini qaytardi` : e.to >= 0 ? `${n} → ${nm(e.to)}: ${e.amt} ijara` : `${n}: ${e.amt} ${{ tax: 'soliq', bail: 'zindon to\'lovi' }[e.why] || 'to\'lov'}`); setMoney(e.c); beep(e.to >= 0 && !me ? 'coin' : 'lose'); if (me) haptic('heavy'); await pace(900); break;
    case 'card': { const k = (e.deck === 'luck' ? E.LUCK : E.CHEST)[e.k]; say(`${n}: ${e.deck === 'luck' ? 'Omad' : 'Xazina'}`); beep('card'); setPop(`<div class="luckcard ${e.deck}">${ico(e.deck)}<span>${esc(k.x.replace(/\{(\d+)\}/, (_, n) => CELLS[n].name))}</span>${k.cash ? coin(k.cash) : ''}</div>`); await pace(me ? 2100 : 1700); setMoney(e.c); await pace(300); break; }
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
    case 'event': await showEvent(e, my); break;
    case 'loan': say(e.to < 0 ? `${n} bankdan ${e.amt} tanga qarz oldi` : `${nm(e.to)} → ${n}: ${e.amt} tanga qarz`); setMoney(e.c); beep('coin'); await pace(900); break;
    case 'counter': say(`${n}: qarshi taklif bor`); beep('card'); await pace(700); break;
    case 'offer': say(e.loan ? `${n} → ${nm(e.to)}: ${e.loan} tanga qarz so'rayapti` : `${n} → ${nm(e.to)}: savdo taklifi`); beep('card'); await pace(700); break;
    case 'deal': say(`${n} va ${nm(e.to)} kelishdi`); setMoney(e.c); drawCells(); beep('deal'); await pace(900); break;
    case 'no': say(e.own ? `${n} taklifni qaytarib oldi` : `${n} rad etdi`); beep('pass'); await pace(700); break;
    case 'emote': setPop(`<div><div class="luckcard"><span class="bigemo">${EMOTES[e.e] || '👋'}</span><span>${esc(n)}</span></div></div>`); beep('emote'); await wait(1100); setPop(''); break;
    case 'out': say(e.to >= 0 ? `${n} bankrot. Hamma narsasi ${nm(e.to)} qo'liga o'tdi` : `${n} o'yindan chiqdi`); setMoney(e.c); drawCells(); drawMen(); beep('out'); await pace(1600); break;
    case 'over': say(`${n} yutdi!`); await pace(500); break;
  }
}
// Aylana voqeasi: karta sekin ochiladi, matn so'zma-so'z chiqadi, keyin yashil tablo
let endEvent = null;
const voiceBtn = () => `<button class="vox" aria-pressed="${voiceOn()}">${e3(voiceOn() ? 'speaker-high-volume' : 'muted-speaker')}<span>Diktor ${voiceOn() ? 'yoqilgan' : 'o\'chiq'}</span></button>`;
const setVoice = (on) => { set.voice = on; if (on && !set.sound) set.sound = 1; store.set('settings', set); }; // umumiy ovoz o'chiq bo'lsa, past qilib yoqamiz
async function showEvent(e, my) {
  const v = E.eventsOf(S.opts.map)[e.k], box = $('#event'), sum = (i) => (e.d[i] || 0);
  const rows = S.players.map((p, i) => [p, i, sum(i)]).filter(([p, , d]) => !p.out || d).sort((a, b) => Math.sign(b[2]) - Math.sign(a[2]) || Math.abs(b[2]) - Math.abs(a[2]));
  const led = [...rows.map(([p, , d]) => `<li class="${d > 0 ? 'up' : d < 0 ? 'down' : 'zero'}"><span class="fc">${portrait(p)}</span><b>${esc(p.name)}</b><i>${d > 0 ? '▲ +' : d < 0 ? '▼ −' : ''}${Math.abs(d)}</i></li>`),
    ...e.m.map(([p, k, t]) => `<li class="up m"><span class="fc">${ico(CELLS[p].icon)}</span><b>${esc(CELLS[p].name)}</b><i>ijara ×${k}, ${t} aylana</i></li>`),
    ...(e.owe || []).filter(([, d]) => d).map(([i, d]) => `<li class="${d < 0 ? 'up' : 'down'}"><span class="fc">${portrait(S.players[i])}</span><b>${esc(nm(i))}</b><i>qarzi ${d > 0 ? '+' : '−'}${Math.abs(d)}</i></li>`)];
  const words = v.x.split(' '), slow = set.fast ? .6 : 1, read = 1.9 * slow;
  setPop(''); say(`${v.h}!`); wakeAudio(); others = false; beep('event'); haptic('heavy');
  const voice = narrate(v.x, performance.now() + read * 1000);
  const speak = voice && voiceOn() ? voice.len : words.length * .15 * slow, board = read + speak + .4; // ovoz bo'lsa, so'zlar u bilan birga chiqadi
  let past = 0; const when = words.map((w) => { const t = read + past / (v.x.length + 1) * speak; past += w.length + 1; return t.toFixed(2); });
  box.style.setProperty('--sp', slow); box.style.setProperty('--tb', `${board}s`);
  box.innerHTML = `<div class="film">${voice ? voiceBtn() : ''}<p class="when">${S.round}-aylana voqeasi</p><div class="flip"><div class="front ${v.i ? '' : 'mix'}"><img src="${v.i ? src(`ev_${v.i}`) : sceneOf(mapKey)}" alt="">${v.i ? '' : ico(`e:${v.e}`, 'hero')}<h2>${esc(v.h)}</h2></div><div class="back"><img src="img/luck.webp?v=${V}" alt=""></div></div>
    <p class="tell" aria-label="${esc(v.x)}">${words.map((w, k) => `<span aria-hidden="true" style="animation-delay:${when[k]}s">${esc(w)}</span>`).join(' ')}</p>
    <ul class="led">${led.map((l, k) => l.replace('<li', `<li style="animation-delay:${(board + .3 + k * .16).toFixed(2)}s"`)).join('')}</ul><button class="gold big">Davom etish</button></div>`;
  box.classList.remove('all'); box.hidden = false;
  const ring = setTimeout(() => { beep(rows.some(([, , d]) => d > 0) || e.m.length ? 'up' : 'down'); setMoney(e.c); }, (board + .3) * 1000);
  const total = Math.max(9000, (board + .3 + led.length * .16 + 3.2) * 1000);
  await new Promise((ok) => {
    const t = setTimeout(ok, mode === 'online' ? Math.min(total, 17500) : total * 1.5);
    endEvent = () => { clearTimeout(t); ok(); };
    box.onclick = (c) => { if (c.target.closest('.vox')) { setVoice(!voiceOn()); voice.sync(); box.querySelector('.vox').outerHTML = voiceBtn(); return; } if (c.target.closest('button') || box.classList.contains('all')) endEvent(); else box.classList.add('all'); }; // birinchi bosish: hammasini ko'rsat, ikkinchisi: yop
  });
  clearTimeout(ring); voice?.stop(); endEvent = null; box.hidden = true; box.innerHTML = '';
  if (my === gen) { setMoney(e.c); drawCells(); await pace(250); }
}
async function present(my) {
  busy = true; dock();
  const news = S.log.filter((e) => e.n > shown), gap = news.length && news[0].n > shown + 1;
  if (!gap && news.length < 25 && !document.hidden) {
    for (const e of news) { await playEvent(e, my); if (my !== gen) return false; }
  } else if (news.length) line = 'O\'yin davom etyapti';
  shown = S.n; busy = false; pop = '\0';
  if (S.phase === 'over') finishGame();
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
  S = E.upgrade(s); useMap(S.opts.map); tally = {}; mode = m; room = null; shown = S.n > 1 ? S.n : 0; line = `Navbat: ${nm(S.cur)}`; face = S.dice; busy = false; pop = '\0';
  show('game'); saveGame(); run();
}

// --- Onlayn o'yin
function take(v) { // serverdan yangi ko'rinish
  if (!room || v.code !== room.code) return;
  if (v.same) { endAt = Date.now() + v.left; return; }
  if (room.peek) { if (v.v > room.v) { room = { ...v, peek: true, busy: room.busy }; endAt = Date.now() + v.left; if (screen === 'invite') inviteView(); } return; }
  if (v.v <= room.v) return;
  const was = room.status;
  if (busy) { queued = v; return; }
  if (v.me < 0 && v.status === 'lobby' && was === 'lobby') { toast('Xona egasi sizni chiqardi'); closeRoom(); return; }
  room = v; endAt = Date.now() + v.left; span = Math.max(1, v.left);
  if (v.status === 'lobby') { if (was !== 'lobby') { gen++; S = null; user.room = v.code; show('lobby'); } else if (screen === 'lobby') { useMap(v.state.map); lobbyView(); } return; }
  user.room = v.status === 'over' ? '' : v.code;
  S = E.upgrade(v.state); useMap(S.opts.map);
  if (was === 'lobby' || screen !== 'game') { shown = was === 'lobby' ? 0 : S.n; line = `Navbat: ${nm(S.cur)}`; face = S.dice; pop = '\0'; at = S.players.map((p) => (was === 'lobby' ? 0 : p.pos)); show('game'); }
  if (v.status === 'over' && user) user.room = '';
  onlinePlay();
}
async function onlinePlay() {
  const my = ++gen;
  if (!await present(my)) return;
  if (queued) { const q = queued; queued = null; take(q); }
}
function openRoom(v) { room = { ...v, v: 0, status: v.status === 'lobby' ? 'lobby' : 'join' }; mode = 'online'; S = null; busy = false; queued = null; gen++; endAt = Date.now() + v.left; if (!v.due) user.room = v.code; if (v.status === 'lobby') { room = v; show('lobby'); } else { take(v); setTimeout(comeBack, 400); } loop(); }
function openPeek(v) { room = { ...v, peek: true }; mode = 'online'; S = null; busy = false; queued = null; gen++; endAt = Date.now() + v.left; show('invite'); loop(); }
// Uxlab qolgandan keyin qaytish: bot o'rnidan turadi
const iAmAway = () => mode === 'online' && room?.status === 'play' && room.me >= 0 && !!room.state.players[room.me]?.away;
function comeBack() { if (iAmAway() && !sending && !document.hidden) toRoom('back'); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) comeBack(); });
const refreshMe = () => { if (online) return call('me').then((u) => { setUser(u); if (screen === 'home') home(); }).catch(() => {}); };
function setUser(u) { const pm = user?.pm; user = u; user.pm = pm; for (const p of u.plans || []) p.at = Date.now() + p.left; }
function closeRoom() { gen++; if (user && room && !room.peek && !room.due) user.room = ''; room = null; S = null; busy = false; queued = null; tab = 'home'; show('home'); refreshMe(); }
let looping = false;
async function loop() {
  if (looping) return;
  looping = true;
  while (room) {
    const my = room.status === 'play' && mine();
    await wait(document.hidden ? 5000 : room.pub && room.status === 'lobby' ? 1200 : my ? 3500 : room.status === 'over' ? 6000 : room.status === 'lobby' && room.due && endAt - Date.now() > 9e4 ? 4000 : 1500);
    if (!room || document.hidden) continue;
    const code = room.code;
    try { const v = await call('poll', { code, v: Math.max(room.v, queued?.v || 0) }); lost = 0; if (room?.code === code) take(v); } catch (e) {
      if (e.code === 'NO_ROOM') { const d = room.due; closeRoom(); toast(d ? 'O\'yin bekor qilindi' : e.message); } else if (++lost === 3) toast(e.message);
    }
  }
  looping = false;
}
let warned = 0;
setInterval(() => { // vaqt chizig'i, oxirgi 10 soniyada raqam
  if (screen !== 'game' || mode !== 'online' || room?.status !== 'play') return;
  const n = S?.opts.turn === 0 ? -1 : actorIdx(), left = endAt - Date.now(), sec = Math.ceil(left / 1000), hot = left > 0 && sec <= 10;
  if (hot && sec <= 5 && n === room.me && sec !== warned) { warned = sec; haptic('light'); beep('tap'); }
  [...$('#people').children].forEach((b, i) => {
    let bar = b.querySelector('i');
    let num = b.querySelector('em.sec');
    if (i !== n || !hot) num?.remove(); else { if (!num) { num = document.createElement('em'); num.className = 'sec'; b.append(num); } num.textContent = sec; }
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
async function enter(op, code, x, map, due, turn) {
  try {
    if (!user) setUser(await call('me'));
    openRoom(await call('room', { op, code, x, map, due, turn }));
    return true;
  } catch (e) { if (user && op === 'join') user.room = user.room === code ? '' : user.room; if (['splash', 'home'].includes(screen) || op === 'join') show('home'); toast(e.message); return false; }
}
async function enterCode(code) { // kod yoki havola: a'zo bo'lsa kiradi, bo'lmasa faqat ko'rsatadi
  try {
    const v = await call('room', { op: 'peek', code });
    if (v.me >= 0 && v.status !== 'over') return enter('join', code);
    openPeek(v);
  } catch (e) { if (screen !== 'plan') show('home'); if (e.code === 'NO_ROOM') openSheet('gone'); else toast(e.message); }
}
async function shareRoom() { // tayyor xabar: Telegram guruh tanlatadi. Eski Telegramda oddiy havola ketadi
  const code = room.code, w = room.due ? whenOf(room.due) : null;
  const old = () => safe(() => tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(inviteLink())}&text=${encodeURIComponent(`Manapoliya o'ynaymizmi? ${w ? `${w.date}, soat ${w.time}` : 'Xonam tayyor, kel!'}`)}`));
  if (!safe(() => tg.isVersionAtLeast('8.0')) || !tg.shareMessage) return old();
  try {
    const { id } = await call('room', { op: 'share', code });
    if (!id) return old();
    shareOld = old;
    tg.shareMessage(id, (ok) => { if (ok) { shareOld = null; toast('Taklif yuborildi!'); } });
  } catch { old(); }
}
let shareOld = null;
safe(() => tg?.onEvent('shareMessageFailed', (e) => { const f = shareOld; shareOld = null; if (f && e?.error !== 'USER_DECLINED') f(); }));

// --- Oynalar
function openSheet(kind, arg) { sheet = { kind, arg }; drawSheet(); $('#shade').hidden = false; $('#sheet').scrollTop = 0; $('#sheet').focus({ preventScroll: true }); }
function closeSheet() { sheet = null; $('#shade').hidden = true; document.querySelectorAll('.conf').forEach((e) => e.remove()); }
const head = (t, x = true) => `<div class="head"><h2>${t}</h2>${x ? '<button data-do="close" aria-label="Yopish">×</button>' : ''}</div>`;
const propsOf = (i) => CELLS.flatMap((c, p) => (S.own[p] === i ? [p] : []));
const status = (p) => (S.mort[p] ? 'garovda' : `ijara ${CELLS[p].k === 'util' ? (E.fullSet(S, S.own[p], p) ? 'zar × 10' : 'zar × 4') : E.rentAt(S, p)}${S.lv[p] === 5 ? ', saroy' : S.lv[p] ? `, ${S.lv[p]} uy` : ''}`);
const cellIco = (p) => ico(CELLS[p].icon);
// Shu savdodan keyin rang to'ladimi
const fills = (p, who, moving) => !!CELLS[p].g && E.kin(p).every((q) => q === p || (moving.includes(q) ? moving.includes(p) && (S.own[q] === S.own[p] || S.own[q] === who) : S.own[q] === who));
const propCard = (p, who, moving, extra = '') => `<div class="pcard" style="--g:${gcol(p)}" ${extra}>${cellIco(p)}<span><b>${esc(CELLS[p].name)}</b><small>${S.mort[p] ? 'garovda' : CELLS[p].price}</small></span>${fills(p, who, moving) ? '<em>★ rang</em>' : ''}</div>`;
function tradeCol(who, side, cash, card) {
  const l = propsOf(who).filter((p) => E.canTrade(S, who, p)), other = side === 'give' ? draft.to : draft.me, max = Math.floor(S.players[who].cash / 10) * 10, chosen = [...draft.give, ...draft.get];
  return `${l.map((p) => propCard(p, other, [...new Set([...chosen, p])], `role="button" tabindex="0" data-do="pick:${side}:${p}" aria-pressed="${draft[side].has(p)}"`)).join('') || '<p class="note">Mulk yo\'q</p>'}
  ${S.players[who].card ? `<div class="pcard" role="button" tabindex="0" data-do="card:${card}" aria-pressed="${!!draft[card]}"><span><b>Ozodlik qog'ozi</b></span></div>` : ''}
  <label for="${cash}">Pul: <b class="num" id="${cash}v">${draft[cash]}</b></label><input type="range" id="${cash}" min="0" max="${max}" step="10" value="${draft[cash]}"><div class="chips tight"><button data-do="cash:${cash}:-50">−50</button><button data-do="cash:${cash}:50">+50</button></div>`;
}
// Savdo tarozisi: kimga foydali
function meter(t, me) {
  if (!t.give.length && !t.get.length && !t.gk && !t.rk) return '<div class="meter" id="meter"><p>Kamida bitta mulk tanlang</p></div>';
  const foe = me === t.from ? t.to : t.from, a = E.dealFor(S, t, me), b = E.dealFor(S, t, foe), rate = ({ score, size }) => Math.max(-1, Math.min(1, score / Math.max(1, size) * 2));
  const bar = (n, x) => `<div class="mrow"><span>${n}</span><i><u class="${x < 0 ? 'neg' : ''}" style="width:${Math.abs(x) * 50}%;${x < 0 ? 'right' : 'left'}:50%"></u></i></div>`;
  const q = b.score / Math.max(1, b.size), bot = S.players[foe].bot && t.to === foe, mood = bot ? (q >= .03 ? `${esc(nm(foe))} rozi bo'lsa kerak 😀` : q > -.35 ? `${esc(nm(foe))} ko'proq so'raydi 🤔` : `${esc(nm(foe))} ko'nmaydi 😤`) : a.score > 0 && b.score > 0 ? 'Ikkalangizga ham foydali' : a.score >= 0 ? 'Sizga foydaliroq' : 'Sizga zarar tomoni ko\'proq';
  return `<div class="meter" id="meter">${bar('Sizga', rate(a))}${bar(esc(nm(foe)), rate(b))}<p>${mood}</p></div>`;
}
const terms = () => ({ give: [...draft.give], get: [...draft.get], gc: draft.gc, rc: draft.rc, gk: draft.gk, rk: draft.rk });
const loanDraft = { bank: 200, amt: 100, pct: 5, turns: 5, to: -1 };
const bankNote = (a) => { const f = Math.ceil(a * E.BANK_PCT / 100); return `Darrov ${a + f} tanga qarz bo'ladi, har navbatingizda yana +${f}. ${E.BANK_TURNS} navbat ichida qaytarasiz, ko'pi bilan ${a + f * (E.BANK_TURNS + 1)}.`; };

const optRow = (t, v, d) => `<button class="opt" data-do="${d}"><span>${t}</span><b>${v}</b></button>`;
const options = () => `${optRow('Ovoz', ['o\'chiq', 'past', 'baland'][set.sound], 'sound')}${optRow('Diktor', voiceOn() ? 'yoqilgan' : 'o\'chiq', 'voice')}${optRow('O\'yin tezligi', set.fast ? 'tez' : 'oddiy', 'fast')}`;
const SHEETS = {
  menu: () => `${head('Menyu')}${options()}<button data-do="rules">Qoidalar</button>${mode === 'online' ? '' : '<button data-do="pause">Bosh ekranga chiqish (o\'yin saqlanadi)</button>'}<button class="go" data-do="quitAsk">${mode === 'online' ? 'Taslim bo\'lib chiqish' : 'O\'yinni tugatish'}</button>`,
  quit: () => `${head('Aniqmi?')}<p>${mode === 'online' ? 'Hamma mulkingiz bankka qaytadi va o\'yin sizsiz davom etadi.' : 'Bu o\'yin o\'chadi, qaytarib bo\'lmaydi.'}</p><button class="go big" data-do="quit">Ha, chiqaman</button><button class="big" data-do="close">O'ynayman</button>`,
  rules: () => `${head('Qoidalar')}<ol class="rules">${RULES.map((r) => `<li>${r}</li>`).join('')}</ol><p class="note">Diktor ovozi sun'iy: Gapiring by Gapi (gapi.uz), Kyutai Pocket TTS asosida, CC BY 4.0.</p>`,
  deed: (i) => `${head(esc(CELLS[i].name))}<div style="display:grid;justify-items:center">${deed(i)}</div><p class="note">${S.own[i] >= 0 ? `Egasi: ${esc(nm(S.own[i]))}${S.mort[i] ? ', garovda' : ''}` : 'Hali hech kimniki emas'}</p>${S.mods[i] ? `<p><b>Voqea sababli ijara ×${S.mods[i].k}</b>, ${S.mods[i].until}-aylana oxirigacha</p>` : ''}${mine() && !S.trade && S.cur === E.actor(S) && ['roll', 'end', 'buy', 'debt'].includes(S.phase) && S.trades < E.TRADES_PER_TURN && S.own[i] >= 0 && S.own[i] !== S.cur && E.canTrade(S, S.own[i], i) ? `<button class="go big" data-do="want:${i}">Sotib olishni taklif qilish</button>` : ''}`,
  person: (i) => { const p = S.players[i], l = propsOf(i); return `${head(esc(p.name))}<p>Puli ${coin(p.cash)} &nbsp; Jami boyligi ${coin(E.worth(S, i))}${p.card ? ` &nbsp; Ozodlik qog'ozi: ${p.card}` : ''}</p>${S.loans.filter((q) => q.from === i).map((q) => `<p>Qarzi: <b>${q.owe}</b> (${q.to < 0 ? 'bank' : esc(nm(q.to))}), ${q.left} navbat qoldi</p>`).join('')}<div>${l.length ? l.map((x) => `<div class="prop" style="--g:${gcol(x)}"><i></i><div><b>${esc(CELLS[x].name)}</b><small>${status(x)}</small></div><span></span></div>`).join('') : '<p class="note">Hali mulki yo\'q</p>'}</div>`; },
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
    const i = draft.me, j = draft.to, others = E.alive(S).filter((k) => k !== i), t = { ...terms(), from: i, to: j }, tips = draft.back ? [] : E.ideas(S, i, 4);
    return `${head(draft.back ? 'Qarshi taklif' : 'Savdo')}${draft.back ? '' : `<div class="faces">${others.map((k) => `<button class="${k === j ? 'on' : ''}" data-do="tradeTo:${k}"><span class="fc">${portrait(S.players[k])}</span>${esc(nm(k))}</button>`).join('')}</div>`}
    ${tips.length ? `<h3>Tayyor takliflar</h3><div class="tips">${tips.map((x, k) => `<button data-do="tip:${k}" style="--g:${gcol(x.get[0])}">${cellIco(x.get[0])}<span><b>${esc(CELLS[x.get[0]].name)}</b><small>${esc(nm(x.to))}ga: ${[...x.give.map((p) => esc(CELLS[p].name)), ...(x.gc ? [`${x.gc} tanga`] : [])].join(' + ')}</small></span></button>`).join('')}</div>` : ''}
    <div class="deal"><div class="side"><h3>Siz berasiz</h3>${tradeCol(i, 'give', 'gc', 'gk')}</div><div class="side"><h3>${esc(nm(j))} beradi</h3>${tradeCol(j, 'get', 'rc', 'rk')}</div></div>
    <div class="foot">${meter(t, i)}<button class="go big" data-do="offer">${draft.back ? 'Qarshi taklif yuborish' : 'Taklif qilish'}</button></div>`;
  },
  loan: () => {
    const i = myIdx(), p = S.players[i], can = mine() && i === E.actor(S) && !S.trade && ['roll', 'end', 'buy', 'debt'].includes(S.phase), max = E.bankLimit(S, i), friends = E.alive(S).filter((k) => k !== i);
    const mineL = S.loans.filter((q) => q.from === i), gave = S.loans.filter((q) => q.to === i), l = loanDraft;
    l.bank = Math.min(Math.max(50, l.bank), max || 50); if (!friends.includes(l.to)) l.to = friends[0];
    const top = Math.max(50, Math.min(1000, Math.floor((S.players[l.to]?.cash || 50) / 50) * 50)); l.amt = Math.min(l.amt, top);
    const late = (a, pct, t) => a + Math.ceil(a * pct / 100) * (t + 1);
    return `${head('Qarz')}<p>Puli ${coin(p.cash)}</p>
    ${mineL.map((q) => `<div class="prop" style="--g:var(--red)"><i></i><div><b>${q.to < 0 ? 'Bankka' : esc(nm(q.to))}${q.to < 0 ? '' : 'ga'} ${q.owe} tanga</b><small>har navbatda +${q.pct}%, ${q.left} navbat qoldi</small></div><div><button class="gold" data-do="act:repay:${q.to}" ${can && ['roll', 'end'].includes(S.phase) && p.cash >= q.owe ? '' : 'disabled'}>Qaytarish</button></div></div>`).join('')}
    ${gave.map((q) => `<div class="prop" style="--g:#12813f"><i></i><div><b>${esc(nm(q.from))} sizga ${q.owe} qarz</b><small>${q.left} navbatdan keyin qaytaradi</small></div><span></span></div>`).join('')}
    <div class="side"><h3>Bankdan</h3>${max ? `<label for="lb"><b class="num" id="lbv">${l.bank}</b> tanga</label><input type="range" id="lb" min="50" max="${max}" step="50" value="${l.bank}"><p class="note" id="lbn">${bankNote(l.bank)}</p><button class="go" data-do="borrow" ${can ? '' : 'disabled'}>Bankdan olish</button>` : `<p class="note">${mineL.some((q) => q.to < 0) ? 'Avval eski qarzni qaytaring, keyin bank yana beradi.' : 'Mulkingiz kam, bank hozircha qarz bermaydi.'}</p>`}</div>
    ${friends.length ? `<div class="side"><h3>O'yinchidan</h3><div class="faces">${friends.map((k) => `<button class="${k === l.to ? 'on' : ''}" data-do="lender:${k}"><span class="fc">${portrait(S.players[k])}</span>${esc(nm(k))}</button>`).join('')}</div>
      <label for="la"><b class="num" id="lav">${l.amt}</b> tanga</label><input type="range" id="la" min="50" max="${top}" step="50" value="${l.amt}">
      <div class="chips">${E.LOAN_PCTS.map((x) => `<button class="${x === l.pct ? 'on' : ''}" data-do="pct:${x}">${x ? `+${x}%` : 'Foizsiz'}</button>`).join('')}</div><div class="chips">${E.LOAN_TURNS.map((x) => `<button class="${x === l.turns ? 'on' : ''}" data-do="turns:${x}">${x} navbat</button>`).join('')}</div>
      <p class="note">Muddat oxirida ko'pi bilan ${late(l.amt, l.pct, l.turns)} tanga qaytarasiz.</p><button class="go" data-do="askLoan" ${can && S.trades < E.TRADES_PER_TURN && !mineL.some((q) => q.to >= 0) ? '' : 'disabled'}>Qarz so'rash</button></div>` : ''}
    ${can ? '' : '<p class="note">Qarz olish va qaytarish o\'z navbatingizda ochiladi.</p>'}`;
  },
  answer: () => {
    const t = S.trade; if (!t) return '';
    if (t.loan) { const { amt, pct, turns } = t.loan; return `${head('Qarz so\'rayapti', false)}<div class="ask"><span class="fc">${portrait(S.players[t.from])}</span><p><b>${esc(nm(t.from))}</b> sizdan <b>${amt} tanga</b> qarz so'rayapti.</p></div><div class="side"><p>Foiz: <b>${pct ? `har navbatda +${pct}%` : 'foizsiz'}</b></p><p>Muddat: <b>${turns} navbat</b></p><p>Qaytadi: <b>${amt + Math.ceil(amt * pct / 100) * (turns + 1)} tangagacha</b></p><p class="note">Boyligi ${Math.round(E.worth(S, t.from))} tanga. Bankrot bo'lsa, qarz kuyadi.</p></div><button class="go big" data-do="act:accept">Beraman</button><button class="big" data-do="act:decline">Yo'q, uzr</button>`; }
    const list = (l, c, k) => `${l.map((p) => propCard(p, l === t.give ? t.to : t.from, [...t.give, ...t.get])).join('')}${c ? `<p class="cash">${coin(c)}</p>` : ''}${k ? '<p class="cash">Ozodlik qog\'ozi</p>' : ''}`;
    return `${head(t.n ? 'Qarshi taklif' : 'Savdo taklifi', false)}<div class="ask"><span class="fc">${portrait(S.players[t.from])}</span><p><b>${esc(nm(t.to))}</b>, <b>${esc(nm(t.from))}</b> ${t.n ? 'boshqacha taklif qildi' : 'savdo taklif qilyapti'}</p></div>
    <div class="deal"><div class="side"><h3>Siz olasiz</h3>${list(t.give, t.gc, t.gk)}</div><div class="side"><h3>Siz berasiz</h3>${list(t.get, t.rc, t.rk)}</div></div>${meter(t, t.to)}
    <button class="go big" data-do="act:accept">Roziman</button><div class="chips">${(t.n || 0) < E.COUNTERS ? '<button class="gold" data-do="counter">Qarshi taklif</button>' : ''}<button data-do="act:decline">Yo'q, rahmat</button></div>`;
  },
  emotes: () => `${head('Reaksiya')}<div class="emos">${EMOTES.map((e, i) => `<button data-do="emote:${i}">${e}</button>`).join('')}</div>`,
  pieces: () => `${head('Rangni tanlang')}<div class="chips tint">${TINTS.map((n, i) => { const o = room.state.players.find((p) => p.piece === i && !p.bot); return `<button data-do="takePiece:${i}" ${o ? 'disabled' : ''}><i style="background:${COLORS[i]}"></i>${n}</button>`; }).join('')}</div>`,
  over: () => `${head(`${esc(nm(S.winner))} yutdi!`, false)}<div>${S.rank.map((i, k) => `<div class="rank ${mode === 'online' && i === room?.me ? 'me' : ''}"><b>${k + 1}</b><span class="rf" style="background:${col(i)}">${portrait(S.players[i])}</span><span>${esc(nm(i))}</span>${S.players[i].out ? '<small>bankrot</small>' : coin(E.worth(S, i))}</div>`).join('')}</div>${gain ? `<div class="gain">${e3('glowing-star')}<b>+${gain.xp || 0} tajriba</b>${gain.pts ? `${e3('trophy')}<b>+${gain.pts} liga ochkosi</b>` : ''}${ready() ? `<span>${ready()} ta mukofot sizni kutyapti</span>` : ''}</div>` : ''}<button class="go big" data-do="again">Yana o'ynash</button><button class="big" data-do="leaveOver">Bosh ekran</button>`,
  gone: () => `${head('O\'yin topilmadi')}<p>Bu o'yin tugagan, bekor qilingan yoki kod xato yozilgan.</p><button class="go big" data-do="online">Yangi o'yin ochish</button>`,
  plans: () => `${head('Belgilangan o\'yinlar')}${user.plans.map((p) => `<button class="cont soon" data-do="openPlan:${p.code}">${e3('alarm-clock')}<span><b>${whenOf(p.due).short}</b><small>${esc(MAPS[p.map].name)}, ${p.n} kishi${p.host ? ', siz ochgansiz' : ''}</small></span><i data-left="${p.at}"></i></button>`).join('')}`,
  retime: () => `${head('Vaqtni o\'zgartirish')}${whenBox(false)}<button class="go big" id="psave" data-do="saveTime" ${planOk() ? '' : 'disabled'}>Saqlash</button><p class="note">Yozilganlarning hammasiga bot xabar beradi.</p>`,
  cancelAsk: () => `${head('Bekor qilasizmi?')}<p>O'yin o'chadi va yozilganlarning hammasiga bot xabar beradi.</p><button class="go big" data-do="cancelPlan">Ha, bekor qilish</button><button class="big" data-do="close">Yo'q, qolsin</button>`,
  leaveAsk: () => `${head('Chiqasizmi?')}<p>${room.due ? 'O\'yinchilar ro\'yxatidan o\'chasiz, bot ham eslatmaydi.' : 'Xonadan chiqasiz. Qaytish uchun havola yoki kod kerak bo\'ladi.'}</p><button class="go big" data-do="leaveRoom">Ha, chiqaman</button><button class="big" data-do="close">Qolaman</button>`,
  offline: () => `${head('Onlayn o\'yin')}<p>Begona raqiblar va do'stlar bilan onlayn o'yin, liga va sovg'alar Telegram botning ichida ishlaydi. Bu yerda botlarga qarshi o'ynab ko'ring.</p><button class="go big" data-do="bots">Botlarga qarshi</button>`,
  gift: () => `${head('Kunlik sovg\'a')}<p>Har kuni kiring, sovg'a kattalashib boradi. Bir kun qoldirsangiz, boshidan boshlanadi.</p>${giftGrid()}<button class="gold big" data-do="claim" ${M.canClaim(meta(), day()) ? '' : 'disabled'}>${M.canClaim(meta(), day()) ? `Olish: +${M.GIFTS[M.nextGift(meta(), day())]} gavhar` : 'Bugungisi olindi'}</button>`,
  unlock: (k) => `${head(esc(MAPS[k].name))}<img class="ulk" src="${sceneOf(k)}" alt=""><p>${esc(MAPS[k].line)}. 18 ta yangi shahar, o'z voqealari va o'z ko'rinishi bor.</p>${meta().gems >= MAPS[k].price ? `<button class="gold big" data-do="buy:map:${k}">${gems(MAPS[k].price)} ga ochish</button>` : `<button class="big" disabled>${gems(MAPS[k].price)} kerak, sizda ${meta().gems}</button><p class="note">Kunlik sovg'a va vazifalar bilan yig'asiz. Har kuni bitta xarita hammaga bepul ochiladi.</p>`}`,
  settings: () => { const m = meta(), lv = M.levelOf(m.xp); return `${head(esc(user?.name || 'Sozlamalar'))}<div class="stats"><div><b>${lv}</b><small>daraja</small></div><div><b>${user?.games ?? 0}</b><small>onlayn o'yin</small></div><div><b>${user?.wins ?? 0}</b><small>g'alaba</small></div><div><b>${m.streak}</b><small>kun ketma-ket</small></div></div><p class="note">Keyingi darajagacha ${M.xpFor(lv + 1) - m.xp} tajriba.</p>${options()}${user ? optRow('Kunlik eslatma', user.mute ? 'o\'chiq' : 'yoqilgan', 'mute') : ''}<button data-do="rules">Qoidalar</button>`; },
  prize: (p) => `${head('Haftalik liga', false)}<div class="won">${e3(p.place <= 3 ? `${['1st', '2nd', '3rd'][p.place - 1]}-place-medal` : 'trophy')}<p>O'tgan hafta <b>${p.place}-o'rin</b>ni oldingiz!</p>${gems(`+${p.gems}`)}</div><button class="gold big" data-do="close">Zo'r!</button>`,
};
function drawSheet() { const e = $('#sheet'), y = e.scrollTop; e.innerHTML = SHEETS[sheet.kind](sheet.arg); e.scrollTop = y; if (sheet.kind === 'over' && !sheet.party) { sheet.party = true; party(); } }
function party() {
  beep('win'); haptic('win');
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  for (let k = 0; k < 44; k++) { const c = document.createElement('i'); c.className = 'conf'; c.style.cssText = `left:${Math.random() * 100}%;background:${['#d3273e', '#f5c62e', '#2fb4bd', '#fff', '#2c3ea3'][k % 5]};animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random()}s`; document.body.append(c); setTimeout(() => c.remove(), 5600); }
}
const newDraft = (to, me = S.cur) => ({ to, me, give: new Set(), get: new Set(), gc: 0, rc: 0, gk: 0, rk: 0, back: false });
const setDraft = (t, me, back = false) => { const f = t.from === me; draft = { to: f ? t.to : t.from, me, give: new Set(f ? t.give : t.get), get: new Set(f ? t.get : t.give), gc: f ? t.gc : t.rc, rc: f ? t.rc : t.gc, gk: f ? t.gk : t.rk, rk: f ? t.rk : t.gk, back }; };
function leaveGame() { if (mode === 'online') DO.leaveRoom(); else { gen++; busy = false; S = null; store.set('game', null); show('home'); } }

// --- Tugmalar
const DO = {
  home() { tab = 'home'; show('home'); }, tab(k) { tab = k; show('home'); if (k === 'top' && online) call('top').then((d) => { topData = d; if (tab === 'top' && screen === 'home') home(); }).catch((e) => toast(e.message)); },
  topTab(k) { topTab = k; home(); }, settings: () => openSheet('settings'), gift: () => openSheet('gift'),
  map(k) { const c = $('.maps'), x = c.children[MAP_KEYS.indexOf(k)]; if (k !== sel) { x.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); pickMap(k); } else if (mapState(k) === 'lock') openSheet('unlock', k); },
  todayMap() { sel = M.mapOfDay(day()); store.set('map', sel); DO.home(); },
  useMap(k) { if (!mapOpen(k)) return openSheet('unlock', k); if (screen === 'lobby') toRoom('map', k); else { sel = k; store.set('map', k); useMap(k); screen === 'plan' ? planView() : setup(); } },
  async claim() { try { const g = await metaDo('claim'); beep('deal'); haptic('win'); toast(`+${g} gavhar`); if (sheet) closeSheet(); home(); } catch (e) { toast(e.message); } },
  async quest(id) { try { const g = await metaDo('quest', { id }); beep('deal'); haptic('win'); toast(`+${g} gavhar`); home(); } catch (e) { toast(e.message); } },
  async buy(kind, id) { try { await metaDo('buy', { kind, id }); beep('win'); haptic('win'); toast('Endi bu sizniki!'); if (sheet) closeSheet(); if (kind === 'map') { sel = id; store.set('map', id); useMap(id); } if (screen === 'setup') setup(); else if (screen === 'plan') planView(); else if (screen === 'lobby') toRoom('map', id); else home(); } catch (e) { toast(e.message); } },
  async wear(kind, id) { try { await metaDo('wear', { kind, id }); home(); } catch (e) { toast(e.message); } },
  async mute() { try { await metaDo('mute', { on: !user.mute }); drawSheet(); } catch (e) { toast(e.message); } },
  quick() { if (!online) return openSheet('offline'); enter('quick', '', 20, playMap()); },
  close: closeSheet, rules: () => openSheet('rules'), menu: () => openSheet('menu'), mine: () => openSheet('mine'), emotes: () => openSheet('emotes'), answer: () => openSheet('answer'), result: () => openSheet('over'),
  bots() { seats = []; addSeat(false, user?.name?.slice(0, 14) || store.get('name', 'Men')); Object.assign(seats[0], { photo: user?.photo, frame: meta().frame }); for (let k = 0; k < 3; k++) addSeat(true); show('setup'); },
  add(b) { addSeat(b === '1'); setup(); }, drop(i) { seats.splice(i, 1); setup(); },
  kind(i) { const s = seats[i], auto = BOTS.includes(s.name) || /^\d-o'yinchi$/.test(s.name); s.bot = !s.bot; if (auto) { s.name = ''; s.name = s.bot ? BOTS.find((n) => !seats.some((q) => q.name === n)) : `${+i + 1}-o'yinchi`; } setup(); },
  piece(i) { const s = seats[i], k = (s.piece + 1) % 6, o = seats.find((q) => q.piece === k); if (o) o.piece = s.piece; s.piece = k; setup(); },
  turnTime(v) { if (screen === 'lobby') toRoom('turn', +v); else { turnT = +v; store.set('turn', turnT); planView(); } },
  limit(v) { if (screen === 'lobby') toRoom('limit', +v); else { limit = +v; store.set('limit', limit); screen === 'plan' ? planView() : setup(); } },
  startLocal() {
    seats.forEach((s, i) => { s.name = s.name.trim() || `${i + 1}-o'yinchi`; });
    const h = seats.filter((s) => !s.bot); if (h.length === 1) store.set('name', h[0].name);
    startLocal(E.newGame(seats, { limit, map: playMap() }), 'hot');
  },
  resume() { const g = store.get('game', null); if (!g) return show('home'); const { mode: m, ...s } = g; startLocal(s, m || 'hot'); },
  online() { if (!online) return openSheet('offline'); if (room) { gen++; room = null; S = null; } plan.mode = 'now'; show('plan'); },
  when(k) { plan.mode = k; if (sheet) drawSheet(); else planView(); },
  async create(b) {
    if (sending || !planOk()) return;
    const due = planDue(); sending = true;
    if (due) await askWrite();
    const ok = await enter('create', '', limit, playMap(), due, turnT); sending = false;
    if (ok) shareRoom();
  },
  retry: () => boot(), wake: comeBack, plans: () => openSheet('plans'), openPlan: (c) => enter('join', c), homeOut: () => closeRoom(),
  allow: () => askWrite().then((y) => { if (screen === 'lobby') lobbyView(); toast(y ? 'Zo\'r, bot eslatib turadi' : 'Ruxsat berilmadi'); }),
  async joinRoom() {
    if (sending || !room?.peek) return;
    const { code, due } = room; sending = true; inviteView();
    if (due) await askWrite();
    let v; try { v = await call('room', { op: 'join', code }); } catch (e) { toast(e.message); }
    sending = false;
    if (v) { openRoom(v); beep('deal'); haptic('win'); if (due) toast('Yozildingiz! O\'yin oldidan bot eslatadi'); } else if (screen === 'invite') enterCode(code);
  },
  lobbyBack() { if (room.due || room.state.players.filter((p) => !p.bot).length < 2) return room.due ? closeRoom() : DO.leaveRoom(); openSheet('leaveAsk'); },
  retime() { plan.mode = 'own'; const d = new Date(room.due); plan.day = iso(d); plan.time = `${two(d.getHours())}:${two(d.getMinutes())}`; openSheet('retime'); },
  saveTime() { if (!planOk()) return; const t = planDue(); closeSheet(); toRoom('due', t); }, cancelAsk: () => openSheet('cancelAsk'), leaveAsk: () => openSheet('leaveAsk'),
  async cancelPlan() { const c = room.code; try { await call('room', { op: 'cancel', code: c }); closeRoom(); toast('O\'yin bekor qilindi'); } catch (e) { toast(e.message); } },
  joinCode() { const c = $('#codein').value.trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(c)) return toast('Kod 5 ta belgi bo\'ladi'); enterCode(c); },
  rejoin: () => enter('join', user.room),
  roomBot: () => toRoom('bot'), kick: (i) => toRoom('kick', +i), startRoom: () => toRoom('start'), myPiece: () => openSheet('pieces'), takePiece(i) { closeSheet(); toRoom('piece', +i); },
  share: () => shareRoom(),
  leaveRoom() { const c = room.code, d = room.due; if (d && user) user.plans = user.plans.filter((p) => p.code !== c); const p = call('room', { op: 'leave', code: c }).catch(() => {}); if (d) room.due = 0; closeRoom(); p.then(refreshMe); },
    deed(i) { if (CELLS[i].price) openSheet('deed', +i); else toast({ luck: 'Omad: tasodifiy karta', chest: 'Xazina: tasodifiy karta', tax: `Soliq: ${CELLS[i].amt} tanga`, start: 'Start: har o\'tganda 200 tanga', jail: 'Zindon: shunchaki tushsangiz, mehmonsiz', rest: `${CELLS[i].name}: dam oling, hech narsa to\'lamaysiz`, gojail: 'Bu yerga tushsangiz, zindonga ketasiz' }[CELLS[i].k]); },
  person: (i) => openSheet('person', +i),
  act(t, pos) { if (['accept', 'decline', 'pay'].includes(t)) closeSheet(); haptic('light'); send(pos === undefined ? { t } : t === 'repay' ? { t, to: +pos } : { t, pos: +pos }); },
  bid: (n) => send({ t: 'bid', amt: +n }),
  emote(i) { closeSheet(); if (!busy) send({ t: 'emote', e: +i }); else toast('Yurish tugashini kuting'); },
  trade() { const j = E.alive(S).find((k) => k !== S.cur); draft = newDraft(j); openSheet('trade'); },
  tradeTo(j) { const d = newDraft(+j); d.give = draft.give; d.gc = draft.gc; d.gk = draft.gk; draft = d; drawSheet(); },
  tip(k) { setDraft(E.ideas(S, S.cur, 4)[k], S.cur); drawSheet(); },
  card(k) { draft[k] = draft[k] ? 0 : 1; drawSheet(); },
  cash(k, d) { const who = k === 'gc' ? draft.me : draft.to; draft[k] = Math.max(0, Math.min(Math.floor(S.players[who].cash / 10) * 10, draft[k] + +d)); drawSheet(); },
  counter() { setDraft(S.trade, S.trade.to, true); openSheet('trade'); },
  want(p) { const i = S.cur, to = S.own[p], t = { from: i, to, give: [], get: [+p], gc: 0, rc: 0, gk: 0, rk: 0 }, { score, size } = E.dealFor(S, t, to); t.gc = Math.max(0, Math.min(Math.floor(S.players[i].cash / 10) * 10, Math.ceil((size * .04 - score) / .96 / 10) * 10)); setDraft(t, i); openSheet('trade'); },
  loan: () => openSheet('loan'), lender(k) { loanDraft.to = +k; drawSheet(); }, pct(x) { loanDraft.pct = +x; drawSheet(); }, turns(x) { loanDraft.turns = +x; drawSheet(); },
  borrow() { closeSheet(); send({ t: 'borrow', amt: loanDraft.bank }); },
  askLoan() { closeSheet(); send({ t: 'trade', to: loanDraft.to, loan: { amt: loanDraft.amt, pct: loanDraft.pct, turns: loanDraft.turns } }); },
  pick(side, p) { const s = draft[side]; if (!s.delete(+p)) s.add(+p); drawSheet(); },
  offer() { const t = { t: draft.back ? 'counter' : 'trade', to: draft.to, ...terms() }, bad = E.badTrade(S, { ...t, from: draft.me }); if (bad) return toast(bad); closeSheet(); send(t); },
  sound() { set.sound = (set.sound + 2) % 3; store.set('settings', set); drawSheet(); others = false; beep('turn'); }, voice() { setVoice(!voiceOn()); drawSheet(); }, fast() { set.fast = !set.fast; store.set('settings', set); drawSheet(); },
  pause() { gen++; busy = false; S = null; show('home'); }, quitAsk: () => openSheet('quit'),
  quit() { if (mode === 'online') DO.leaveRoom(); else leaveGame(); },
  again() { if (mode === 'online') toRoom('again'); else startLocal(E.newGame(S.players.map(({ name, bot, piece, photo, frame }) => ({ name, bot, piece, photo, frame })), S.opts), mode); },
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
  if (t.id === 'gc' || t.id === 'rc') { draft[t.id] = +t.value; $(`#${t.id}v`).textContent = t.value; $('#meter').outerHTML = meter({ ...terms(), from: draft.me, to: draft.to }, draft.me); }
  if (t.id === 'lb') { loanDraft.bank = +t.value; $('#lbv').textContent = t.value; $('#lbn').textContent = bankNote(+t.value); }
  if (t.id === 'la') { loanDraft.amt = +t.value; $('#lav').textContent = t.value; }
  if (t.id === 'codein') t.value = t.value.toUpperCase();
  if (t.id === 'pday' || t.id === 'ptime') { plan[t.id === 'pday' ? 'day' : 'time'] = t.value; $('#pnote').textContent = planNote(); const b = $('#psave') || $('[data-do=create]'); if (b) b.disabled = !planOk(); }
});
document.addEventListener('change', (e) => { if (e.target.id === 'la') drawSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') goBack(); });
document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'codef') { e.target.querySelector('input').blur(); DO.joinCode(); } });

useMap(sel);
const hello = () => { if (user?.prize) { openSheet('prize', user.prize); user.prize = null; } else if (M.canClaim(meta(), day()) && screen === 'home') openSheet('gift'); };
async function boot() {
  show('splash');
  try {
    setUser(await call('me'));
    const code = (new URLSearchParams(location.search).get('room') || tg.initDataUnsafe?.start_param || '').toUpperCase();
    if (/^[A-Z0-9]{5}$/.test(code) && !boot.done) { boot.done = true; await enterCode(code); } else if (screen === 'splash') { show('home'); hello(); }
  } catch (e) { if (screen === 'splash') splash(e.message === 'Internet uzildi, qayta urinyapman' ? 'Internet uzilib qoldi. Ulanishni tekshirib, qayta urining.' : e.message); }
}
if (online) boot(); else { show('home'); setTimeout(hello, 600); }
