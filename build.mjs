// web/ papkasidan bitta index.html yig'adi: dist/ Telegram uchun, preview/ brauzer uchun
import { readFileSync as r, writeFileSync as w, mkdirSync } from 'node:fs';
const at = (p) => new URL(p, import.meta.url), f = (p) => r(at(p), 'utf8');
const src = f('tgcloud/lib/engine.js');
const names = [...src.matchAll(/^export (?:const|function|class) (.+?)(?=;$|\(| extends| = [{[(A-Za-z])/gm)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s|=/)[0]));
const engine = `const E = (() => {\n${src.replace(/^export /gm, '')}\nreturn { ${names.join(', ')} };\n})();\n`;
const js = `${engine}\n${f('web/app.js').replace(/^import .*engine.*$/m, '')}`;
const page = (tg) => f('web/index.html')
  .replace('<!--TG-->', () => tg).replace('/*CSS*/', () => f('web/style.css')).replace('<!--SPRITES-->', () => f('web/sprites.svg')).replace('/*JS*/', () => js);
for (const [dir, tg] of [['dist', '<script src="https://telegram.org/js/telegram-web-app.js"></script>'], ['preview', '']]) {
  mkdirSync(at(dir), { recursive: true });
  w(at(`${dir}/index.html`), page(tg));
}
console.log('tayyor:', names.length, 'ta funksiya');
