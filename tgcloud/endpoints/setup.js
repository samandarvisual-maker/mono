// Yuklashdan keyin bir marta ishlaydi: menyu tugmasi va buyruqlar. Ilovadan chaqirib bo'lmaydi.
import { api, fetch, kv, EndpointError, InputFile } from 'sdk';

export default async function (input, ctx) {
  if (ctx?.initData) throw new EndpointError('Mumkin emas', { code: 'CLI_ONLY' });
  if (/^https:\/\/[a-z0-9.-]+\.tgcloud\.ai\/?$/.test(input.url || '')) await kv.set('app_url', input.url.replace(/\/?$/, '/'));
  const url = await kv.get('app_url', { consistent: true });
  await kv.delete('bot');
  await api.setMyCommands({ commands: [{ command: 'start', description: 'O\'yinni ochish' }, { command: 'qoida', description: 'Qisqa qoidalar' }] });
  if (url) await api.setChatMenuButton({ menu_button: { type: 'web_app', text: 'O\'ynash', web_app: { url } } });
  // Bot avatari: rasm o'zgargan bo'lsa bir marta qo'yiladi. Xato bo'lsa, yuklash to'xtamaydi.
  let avatar = 'eski';
  if (url && input.avatar && await kv.get('avatar') !== input.avatar) {
    try {
      const res = await fetch(`${url}img/avatar.jpg?v=${input.avatar}`);
      if (!res.ok) throw new Error(`rasm ${res.status}`);
      const parts = []; let n = 0;
      for await (const c of res.body) { parts.push(c); n += c.length; }
      const bytes = new Uint8Array(n); n = 0;
      for (const c of parts) { bytes.set(c, n); n += c.length; }
      await api.setMyProfilePhoto({ photo: { type: 'static', photo: new InputFile(bytes, 'avatar.jpg', { type: 'image/jpeg' }) } });
      await kv.set('avatar', input.avatar);
      avatar = 'yangi';
    } catch (e) { avatar = `qo'yilmadi: ${e.description || e.message}`; }
  }
  return { ok: true, url, avatar };
}
