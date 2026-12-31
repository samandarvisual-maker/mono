import { table, integer, text, index } from 'sdk/db';

// Har bir odam va uning onlayn natijalari
export const users = table('users', {
  id: integer('id').primaryKey(), // Telegram ID
  name: text('name').notNull(),
  photo: text('photo').default(''),
  games: integer('games').notNull().default(0),
  wins: integer('wins').notNull().default(0),
  points: integer('points').notNull().default(0),
  room: text('room').default(''), // hozirgi xonasi, qaytib kirish uchun
  seen: integer('seen').notNull().default(0),
  meta: text('meta').default(''), // JSON: gavhar, vazifalar, sotib olinganlar (lib/meta.js)
  mv: integer('mv').notNull().default(0), // meta har yozilganda oshadi
  xp: integer('xp').notNull().default(0),
  day: integer('day').notNull().default(0), // sovg'a oxirgi olingan kun
  streak: integer('streak').notNull().default(0),
  mute: integer('mute').notNull().default(0), // 1: eslatma yuborilmasin
  wk: integer('wk').notNull().default(0), // shu hafta va uning ochkosi
  wpts: integer('wpts').notNull().default(0),
  lwk: integer('lwk').notNull().default(0), // o'tgan hafta va uning ochkosi
  lpts: integer('lpts').notNull().default(0),
}, (t) => ({ byPoints: index('idx_users_points').on(t.points), byWeek: index('idx_users_week').on(t.wk, t.wpts), byLast: index('idx_users_last').on(t.lwk, t.lpts), byDay: index('idx_users_day').on(t.day), bySeen: index('idx_users_seen').on(t.seen) }));

// Xona: kutish zali va o'yinning o'zi. v har o'zgarishda oshadi.
export const rooms = table('rooms', {
  code: text('code').primaryKey(),
  v: integer('v').notNull().default(1),
  status: text('status').notNull().default('lobby'), // lobby | play | over
  host: integer('host').notNull(),
  state: text('state').notNull(), // JSON
  at: integer('at').notNull(), // oxirgi yurish, ms
  deadline: integer('deadline').notNull().default(0), // yurish muddati, ms
  pub: integer('pub').notNull().default(0), // 1: "Tez o'yin", begona odam ham kira oladi
  due: integer('due').notNull().default(0), // belgilangan boshlanish vaqti, ms. 0: vaqtsiz
  told: integer('told').notNull().default(0), // 1: "2 daqiqa qoldi" eslatmasi ketgan
}, (t) => ({ byAt: index('idx_rooms_at').on(t.at), byPub: index('idx_rooms_pub').on(t.pub, t.at), byDue: index('idx_rooms_due').on(t.due) }));

// Belgilangan o'yinga yozilganlar: "mening o'yinlarim" ro'yxati uchun
export const plans = table('plans', {
  id: text('id').primaryKey(), // xona:odam
  code: text('code').notNull(),
  uid: integer('uid').notNull(),
}, (t) => ({ byUid: index('idx_plans_uid').on(t.uid), byCode: index('idx_plans_code').on(t.code) }));
