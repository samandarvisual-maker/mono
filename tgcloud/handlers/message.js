import { api, kv } from 'sdk';

const RULES = `<b>Manapoliya qoidalari</b>

🎲 Zar tashlang va yuring. Startdan o'tsangiz, 200 tanga olasiz.
🏙 Bo'sh shaharga tushsangiz, sotib oling. Olmasangiz, auksionga chiqadi.
💰 Birovning shahriga tushsangiz, ijara to'laysiz.
🏠 Bir rangdagi hamma shahar sizniki bo'lsa, uy qurasiz va ijara oshadi.
🤝 Shaharlarni boshqalar bilan ayirboshlang.
⛓ Uch marta ketma-ket juft tushsa, zindonga ketasiz.
👑 Oxirida puli qolgan odam yutadi.`;

export default async function (message) {
  if (message.chat.type !== 'private') return;
  const chat_id = message.chat.id, [cmd, arg = ''] = (message.text || '').trim().split(/\s+/);
  const url = await kv.get('app_url');
  if (!url) { await api.sendMessage({ chat_id, text: 'O\'yin hali o\'rnatilyapti, birozdan keyin qaytib keling 🛠' }); return; }
  const room = /^r_([A-Z0-9]{5})$/.exec(arg)?.[1];
  const button = (text, to) => ({ inline_keyboard: [[{ text, web_app: { url: to } }]] });
  if (cmd === '/start' && room) {
    await api.sendMessage({ chat_id, text: `🎲 Sizni Manapoliyaga chaqirishyapti!\nXona: ${room}`, reply_markup: button('Xonaga kirish', `${url}?room=${room}`) });
  } else if (cmd === '/qoida') {
    await api.sendMessage({ chat_id, text: RULES, parse_mode: 'HTML', reply_markup: button('O\'ynash', url) });
  } else {
    await api.sendMessage({ chat_id, text: `Assalomu alaykum, ${message.from?.first_name || 'do\'stim'}! 👋\nManapoliyada shaharlarni sotib oling, uy quring va do'stlaringizni bankrot qiling 😄`, reply_markup: button('O\'ynash', url) });
  }
}
