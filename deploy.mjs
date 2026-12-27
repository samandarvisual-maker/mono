// Telegram'ga yuklash. Token faqat TGCLOUD_TOKEN muhit o'zgaruvchisidan olinadi.
import { spawnSync } from 'node:child_process';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const cli = new URL('node_modules/@tgcloud/cli/bin/tgcloud.js', import.meta.url).pathname;
function tg(...args) {
  console.log(`\n> tgcloud ${args.join(' ').slice(0, 200)}`);
  const r = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  console.log(out.replace(/[A-Za-z0-9+/]{300,}=*/g, '(rasm)'));
  if (r.status !== 0) { console.error(`To'xtadi: "tgcloud ${args[0]}" bajarilmadi`); process.exit(1); }
  return out;
}
if (!process.env.TGCLOUD_TOKEN) { console.error('TGCLOUD_TOKEN topilmadi. GitHub: Settings > Secrets and variables > Actions'); process.exit(1); }

// Bulutdagi kodni ko'ramiz: boshqa botning kodi bo'lsa, ustidan yozmaymiz
const count = +(/(\d+) modules?/.exec(tg('fetch'))?.[1] || 0);
const has = (dir) => existsSync(dir) && readdirSync(dir, { recursive: true }).some((f) => String(f).endsWith('endpoints/poll.js'));
if (count && !has('.tgcloud') && process.env.FORCE !== 'true') {
  console.error(`\nBu botda boshqa kod bor (${count} ta modul). U o'chib ketmasligi uchun to'xtadim.\nManapoliya uchun @BotFather'da yangi bot oching va o'shaning tokenini qo'ying.`);
  process.exit(1);
}
const url = /Static: (https:\/\/\S+)/.exec(tg('push'))?.[1] || '';
tg('migrate', '--yes');
const jpg = readFileSync(new URL('web/avatar.jpg', import.meta.url));
const avatar = createHash('sha256').update(jpg).digest('hex').slice(0, 10);
tg('run', 'endpoints/setup', JSON.stringify({ ...(url && { url }), avatar, jpg: jpg.toString('base64') }));
tg('run', 'endpoints/selftest', '{}');
console.log(`\nTayyor! ${url || 'Manzil o\'zgarmagan.'}`);
