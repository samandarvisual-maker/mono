// "Yangilik bormi?" Bot yurishi va vaqt tugashini ham shu so'rov haydaydi.
import { caller, throttle, poll, view, leftOf } from '../lib/rooms.js';

export default async function (input, ctx) {
  const u = caller(ctx);
  await throttle(u.id);
  const r = await poll(u, String(input.code || '').toUpperCase());
  if (r.v === input.v) return { same: true, left: leftOf(r) };
  return view(r, u.id);
}
