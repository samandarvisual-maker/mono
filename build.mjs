// web/ papkasidan index.html, rasm va ovozlarni yig'adi: dist/ Telegram uchun, preview/ brauzer uchun
import { readFileSync as r, writeFileSync as w, mkdirSync, cpSync, rmSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const at = (p) => new URL(p, import.meta.url), f = (p) => r(at(p), 'utf8');

// Har bir lib faylini alohida quticha qilib qo'yadi: const E = (() => { ... return { eksportlar } })()
const LIBS = { events: 'EV_', maps: 'MP', engine: 'E', meta: 'M' };
const lib = (n) => {
  let s = f(`tgcloud/lib/${n}.js`);
  const names = [...s.matchAll(/^export (?:const|function|class) (.+?)(?=;$|\(| extends| = [{[(A-Za-z])/gm)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s|=/)[0]));
  s = s.replace(/^import (\{[^}]+\}) from '\.\/(\w+)\.js';$/gm, (_, x, k) => `const ${x} = ${LIBS[k]};`).replace(/^export /gm, '');
  return `const ${LIBS[n]} = (() => {\n${s}\nreturn { ${names.join(', ')} };\n})();\n`;
};
const hash = createHash('sha256');
for (const d of ['web/img/', 'web/img/e/', 'web/snd/']) for (const n of readdirSync(at(d)).sort()) if (/\.\w+$/.test(n)) hash.update(n).update(r(at(d + n)));
const ver = hash.digest('hex').slice(0, 8);
const js = `${Object.keys(LIBS).map(lib).join('')}\n${f('web/app.js').replace(/^import .*$/gm, '')}`.replace('/*VER*/', ver).replace('/*SOUNDS*/{}/*END*/', () => f('web/snd/map.json'));
const page = (tg) => f('web/index.html')
  .replace('<!--TG-->', () => tg).replace('/*CSS*/', () => f('web/style.css')).replace('<!--SPRITES-->', () => f('web/sprites.svg')).replace('/*JS*/', () => js);
for (const [dir, tg] of [['dist', '<script src="https://telegram.org/js/telegram-web-app.js"></script>'], ['preview', '']]) {
  rmSync(at(dir), { recursive: true, force: true }); mkdirSync(at(`${dir}/snd`), { recursive: true });
  cpSync(at('web/img'), at(`${dir}/img`), { recursive: true }); cpSync(at('web/snd/sounds.mp3'), at(`${dir}/snd/sounds.mp3`));
  w(at(`${dir}/index.html`), page(tg));
}
console.log('tayyor', ver);
