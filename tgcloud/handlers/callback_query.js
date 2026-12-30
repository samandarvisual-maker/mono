import { api } from 'sdk';
import { db, sql } from 'sdk/db';

export default async function (q) {
  if (q.data === 'mute') {
    await db.run(sql`UPDATE users SET mute = 1 WHERE id = ${q.from.id}`);
    await api.answerCallbackQuery({ callback_query_id: q.id, text: 'Bo\'ldi, kunlik eslatma kelmaydi. O\'yin sozlamasidan qayta yoqasiz.' });
  } else await api.answerCallbackQuery({ callback_query_id: q.id });
}
