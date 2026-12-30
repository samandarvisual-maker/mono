// Har oqshom 18:40 da: kecha kelib, bugun hali sovg'asini olmaganlarga bitta eslatma
import { api, kv } from 'sdk';
import { db, sql } from 'sdk/db';
import { GIFTS, MAP_OF } from '../lib/remind.js';

export default async function () {
  const url = await kv.get('app_url');
  if (!url) return;
  const { day, map } = MAP_OF();
  const list = await db.all(sql`SELECT id, streak FROM users WHERE day = ${day - 1} AND mute = 0 LIMIT 1000`);
  let sent = 0;
  for (const u of list) {
    const text = `🎁 Bugungi sovg'angiz kutyapti: +${GIFTS[u.streak % 7]} gavhar.\n🔥 ${u.streak} kunlik seriyangiz bugun uzilib qolmasin!\n🗺 Bugun \"${map}\" xaritasi hammaga bepul.`;
    try {
      await api.sendMessage({ chat_id: u.id, text, reply_markup: { inline_keyboard: [[{ text: 'Sovg\'ani olish', web_app: { url } }], [{ text: 'Eslatma kerakmas', callback_data: 'mute' }]] } });
      sent++;
    } catch (e) { if (e.code === 403 || /blocked|chat not found/i.test(e.description || e.message || '')) await db.run(sql`UPDATE users SET mute = 1 WHERE id = ${u.id}`); }
  }
  console.log('eslatma', sent, '/', list.length);
}
