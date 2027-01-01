// Xona ishlari: create, quick, peek, join, share, cancel, leave, piece, bot, kick, limit, turn, map, due, start, again, back
import { caller, throttle, touchUser, create, quick, peek, share, cancel, join, leave, lobby, again, back, view } from '../lib/rooms.js';

export default async function (input, ctx) {
  const u = caller(ctx), code = String(input.code || '').toUpperCase();
  await throttle(u.id);
  await touchUser(u);
  switch (input.op) {
    case 'create': return view(await create(u, input.x, input.map, 0, input.due, input.turn), u.id);
    case 'quick': return view(await quick(u, input.map), u.id);
    case 'peek': return peek(u, code);
    case 'share': return share(u, code);
    case 'cancel': await cancel(u, code); return { ok: true };
    case 'join': return view(await join(u, code), u.id);
    case 'leave': await leave(u, code); return { ok: true };
    case 'again': return view(await again(u, code), u.id);
    case 'back': return view(await back(u, code), u.id);
    default: return view(await lobby(u, code, input.op, input.x), u.id);
  }
}
