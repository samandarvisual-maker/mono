// O'yindagi yurish. Qoidani server tekshiradi.
import { caller, throttle, play, view } from '../lib/rooms.js';

export default async function (input, ctx) {
  const u = caller(ctx);
  await throttle(u.id);
  return view(await play(u, String(input.code || '').toUpperCase(), input.a), u.id);
}
