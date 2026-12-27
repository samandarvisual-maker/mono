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
}, (t) => ({ byPoints: index('idx_users_points').on(t.points) }));

// Xona: kutish zali va o'yinning o'zi. v har o'zgarishda oshadi.
export const rooms = table('rooms', {
  code: text('code').primaryKey(),
  v: integer('v').notNull().default(1),
  status: text('status').notNull().default('lobby'), // lobby | play | over
  host: integer('host').notNull(),
  state: text('state').notNull(), // JSON
  at: integer('at').notNull(), // oxirgi yurish, ms
  deadline: integer('deadline').notNull().default(0), // yurish muddati, ms
}, (t) => ({ byAt: index('idx_rooms_at').on(t.at) }));
