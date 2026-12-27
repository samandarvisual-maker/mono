// Yuklashdan keyin bir marta ishlaydi: menyu tugmasi va buyruqlar. Ilovadan chaqirib bo'lmaydi.
import { api, kv, EndpointError } from 'sdk';

export default async function (input, ctx) {
  if (ctx?.initData) throw new EndpointError('Mumkin emas', { code: 'CLI_ONLY' });
  if (/^https:\/\/[a-z0-9.-]+\.tgcloud\.ai\/?$/.test(input.url || '')) await kv.set('app_url', input.url.replace(/\/?$/, '/'));
  const url = await kv.get('app_url', { consistent: true });
  await kv.delete('bot');
  await api.setMyCommands({ commands: [{ command: 'start', description: 'O\'yinni ochish' }, { command: 'qoida', description: 'Qisqa qoidalar' }] });
  if (url) await api.setChatMenuButton({ menu_button: { type: 'web_app', text: 'O\'ynash', web_app: { url } } });
  return { ok: true, url };
}
