// Har daqiqada: belgilangan o'yinlar. 2 daqiqa qolganda eslatadi, vaqti kelganda boshlaydi.
import { cache } from 'sdk';
import { soon } from '../lib/rooms.js';

export default async function () {
  await cache.set('soon_at', Date.now(), { ttl: 3600 }); // selftest shunga qarab jadval ishlayotganini biladi
  const { told, started } = await soon();
  if (told || started) console.log('eslatildi', told, 'boshlandi', started);
}
