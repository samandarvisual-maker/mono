// Xona ishlari: create, quick, quick, join, leave, piece, bot, kick, limit, start, again, back
import { caller, throttle, touchUser, create, quick, join, leave, lobby, again, back, view } from '../lib/rooms.js';

export default async function (input, ctx) {
  const u = caller(ctx), code = String(input.code || '').toUpperCase();
  await throttle(u.id);
  await touchUser(u);
  switch (input.op) {
    case 'create': return view(await create(u, input.x, input.map), u.id);
    case 'quick': return view(await quick(u, input.map), u.id);
    case 'join': return view(await join(u, code), u.id);
    case 'leave': await leave(u, code); return { ok: true };
    case 'again': return view(await again(u, code), u.id);
    case 'back': return view(await back(u, code), u.id);
    default: return view(await lobby(u, code, input.op, input.x), u.id);
  }
}
