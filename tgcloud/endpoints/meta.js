// Sovg'a, vazifa, do'kon va mahalliy o'yin natijasi
import { db, sql } from 'sdk/db';
import { caller, throttle, refuse } from '../lib/rooms.js';
import { withMeta } from '../lib/people.js';
import { claim, claimQuest, buy, wear, progress, gameDone } from '../lib/meta.js';

export default async function (input, ctx) {
  const u = caller(ctx), { op, id, kind } = input;
  await throttle(u.id);
  if (op === 'mute') { await db.run(sql`UPDATE users SET mute = ${input.on ? 1 : 0} WHERE id = ${u.id}`); return { mute: input.on ? 1 : 0 }; }
  const { m, out } = await withMeta(u.id, (m, day) => {
    switch (op) {
      case 'claim': return claim(m, day);
      case 'quest': return claimQuest(m, String(id));
      case 'buy': buy(m, String(kind), String(id), day); return 0;
      case 'wear': wear(m, String(kind), String(id || ''), day); return 0;
      case 'progress': progress(m, input.add); return 0;
      case 'local': { // botlarga qarshi yoki bitta telefonda tugagan o'yin
        const now = Date.now();
        if (now - (m.last || 0) < 90000) return 0;
        m.last = now;
        return gameDone(m, { win: !!input.win, online: false, map: String(input.map) });
      }
      default: return refuse('Noma\'lum buyruq');
    }
  });
  return { meta: m, out };
}
