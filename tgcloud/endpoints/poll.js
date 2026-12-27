// "Yangilik bormi?" Bot yurishi va vaqt tugashini ham shu so'rov haydaydi.
import { caller, throttle, poll, view } from '../lib/rooms.js';

export default async function (input, ctx) {
  const u = caller(ctx);
  await throttle(u.id);
  const r = await poll(u, String(input.code || '').toUpperCase());
  if (r.v === input.v) return { same: true, left: Math.max(0, r.deadline - Date.now()) };
  return view(r, u.id);
}
