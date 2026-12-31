// Har kecha: 3 kundan beri tinch yotgan xonalarni o'chiradi
import { db, sql } from 'sdk/db';

export default async function () {
  const old = Date.now() - 3 * 86400e3;
  await db.run(sql`UPDATE users SET room = '' WHERE room IN (SELECT code FROM rooms WHERE at < ${old} AND due < ${old})`);
  const r = await db.run(sql`DELETE FROM rooms WHERE at < ${old} AND due < ${old}`);
  await db.run(sql`DELETE FROM plans WHERE code NOT IN (SELECT code FROM rooms)`);
  console.log('o\'chirildi', r.rowsAffected);
}
