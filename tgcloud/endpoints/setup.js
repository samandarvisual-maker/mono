// Yuklashdan keyin bir marta ishlaydi: menyu tugmasi va buyruqlar. Ilovadan chaqirib bo'lmaydi.
import { api, kv, EndpointError, InputFile } from 'sdk';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function unbase64(t) {
  const s = t.replace(/=+$/, ''), out = new Uint8Array(Math.floor(s.length * 3 / 4));
  let n = 0, bits = 0, k = 0;
  for (const c of s) { bits = (bits << 6 | ABC.indexOf(c)) & 0xffffff; n += 6; if (n >= 8) { n -= 8; out[k++] = bits >> n & 255; } }
  return out;
}

export default async function (input, ctx) {
  if (ctx?.initData) throw new EndpointError('Mumkin emas', { code: 'CLI_ONLY' });
  if (/^https:\/\/[a-z0-9.-]+\.tgcloud\.ai\/?$/.test(input.url || '')) await kv.set('app_url', input.url.replace(/\/?$/, '/'));
  const url = await kv.get('app_url', { consistent: true });
  await kv.delete('bot');
  await api.setMyCommands({ commands: [{ command: 'start', description: 'O\'yinni ochish' }, { command: 'qoida', description: 'Qisqa qoidalar' }] });
  if (url) await api.setChatMenuButton({ menu_button: { type: 'web_app', text: 'O\'ynash', web_app: { url } } });
  // Bot avatari: rasm o'zgargan bo'lsa bir marta qo'yiladi. Xato bo'lsa, yuklash to'xtamaydi.
  let avatar = 'eski';
  if (input.jpg && input.avatar && await kv.get('avatar') !== input.avatar) {
    try {
      const bytes = unbase64(input.jpg);
      await api.setMyProfilePhoto({ photo: { type: 'static', photo: new InputFile(bytes, 'avatar.jpg', { type: 'image/jpeg' }) } });
      await kv.set('avatar', input.avatar);
      avatar = 'yangi';
    } catch (e) { avatar = `qo'yilmadi: ${e.description || e.message}`; }
  }
  return { ok: true, url, avatar };
}
