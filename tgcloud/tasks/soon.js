// Har daqiqada: belgilangan o'yinlar. 2 daqiqa qolganda eslatadi, vaqti kelganda boshlaydi.
import { soon } from '../lib/rooms.js';

export default async function () {
  const { told, started } = await soon();
  if (told || started) console.log('eslatildi', told, 'boshlandi', started);
}
