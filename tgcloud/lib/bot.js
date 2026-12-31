// Botning odamlarga yozadigan xabarlari va havolalar
import { api, kv } from 'sdk';
import { MAPS } from './maps.js';

const TZ = 5 * 3600e3; // Toshkent
const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
export const html = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
export function whenText(ms, now = Date.now()) {
  const d = new Date(ms + TZ), days = Math.floor((ms + TZ) / 86400e3) - Math.floor((now + TZ) / 86400e3);
  const rel = days === 0 ? 'bugun, ' : days === 1 ? 'ertaga, ' : '';
  return `${rel}${d.getUTCDate()}-${OY[d.getUTCMonth()]}, soat ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
export async function botInfo() {
  let bot = await kv.get('bot');
  if (!bot) {
    const me = await api.getMe();
    bot = { name: me.username, main: !!me.has_main_web_app };
    await kv.set('bot', bot, { ttl: 600 });
  }
  return bot;
}
// Asosiy Mini App yoqilgan bo'lsa bitta bosishda o'yin ochiladi, bo'lmasa bot orqali
export const linkOf = (bot, code) => (bot.main ? `https://t.me/${bot.name}?startapp=${code}` : `https://t.me/${bot.name}?start=r_${code}`);

export const infoText = (r, now) => {
  const s = r.state, l = s.players;
  return `${r.due ? `🗓 <b>${whenText(r.due, now)}</b> (Toshkent vaqti)\n` : ''}🗺 ${MAPS[s.map || 'uz'].name} xaritasi, ${s.limit ? `${s.limit} aylana` : 'oxirigacha'}\n👥 ${l.length} kishi: ${l.map((p) => html(p.name)).join(', ')}`;
};
// Bitta odamga xabar. Botga ruxsat bermagan bo'lsa false qaytadi, o'yin to'xtamaydi.
export async function tell(id, text, code, button = 'O\'yinni ochish') {
  const url = await kv.get('app_url');
  if (!url || !(id > 0)) return false;
  try {
    await api.sendMessage({ chat_id: id, text, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: button, web_app: { url: code ? `${url}?room=${code}` : url } }]] } });
    return true;
  } catch (e) { console.warn('xabar bormadi', e.code); return false; }
}
export const tellAll = async (players, but, text, code, button) => { for (const p of players) if (!p.bot && p.id !== but) await tell(p.id, text, code, button); };

// Guruhga ulashiladigan tayyor xabar: rasm, ma'lumot va tugma
export async function prepare(u, r) {
  const url = await kv.get('app_url'), map = r.state.map || 'uz', link = linkOf(await botInfo(), r.code);
  if (!url) return null;
  const m = await api.savePreparedInlineMessage({
    user_id: u.id, allow_user_chats: true, allow_group_chats: true, allow_channel_chats: true,
    result: {
      type: 'photo', id: r.code, photo_url: `${url}img/inv_${map}.jpg`, thumbnail_url: `${url}img/inv_${map}.jpg`, photo_width: 960, photo_height: 720,
      caption: `🎲 <b>${html(u.name)} sizni Manapoliyaga chaqiryapti!</b>\n\n${infoText(r)}\n\n🔑 Xona kodi: <code>${r.code}</code>`, parse_mode: 'HTML',
      reply_markup: { inline_keyboard: [[{ text: '🎲 O\'yinni ko\'rish', url: link }]] },
    },
  });
  return m.id;
}
