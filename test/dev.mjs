// Telegramsiz sinash: http://localhost:8787/?u=1 va ?u=2 ni ikki oynada oching
import http from 'node:http';
import { readFileSync } from 'node:fs';
import setup from '../tgcloud/endpoints/setup.js';
const FAKE = `<script>const u=+new URLSearchParams(location.search).get('u')||1;window.Telegram={WebApp:{initData:'x',initDataUnsafe:{},BackButton:{show(){},hide(){},onClick(f){window.tgBack=f}},HapticFeedback:{impactOccurred(){},notificationOccurred(){}},openTelegramLink(l){window.shared=l},isVersionAtLeast(){return true},shareMessage(id,cb){window.shared=id;setTimeout(()=>cb&&cb(true),300)},requestWriteAccess(cb){window.asked=1;setTimeout(()=>cb(true),100)},onEvent(){},Serverless:{call(n,i,cb){fetch('/api/'+n,{method:'POST',headers:{'x-user':u},body:JSON.stringify(i)}).then(r=>r.json()).then(r=>r.ok?cb(null,r.result):cb({type:r.type,message:r.message,parameters:r.parameters})).catch(()=>cb({type:'NET'}))}}}}</script>`;
await setup({ url: 'https://app1.tgcloud.ai/' }, {});
const names = ['', 'Samandar', 'Aziza', 'Jasur'];
http.createServer(async (q, s) => {
  const path = q.url.split('?')[0];
  if (!path.startsWith('/api/')) {
    if (/^\/(img|snd)\/([ev]\/)?[\w.-]+$/.test(path)) return s.end(readFileSync(new URL('../preview' + path, import.meta.url)));
    s.setHeader('content-type', 'text/html'); return s.end(path === '/' ? readFileSync(new URL('../preview/index.html', import.meta.url), 'utf8').replace('<link rel="preconnect"', FAKE + '<link rel="preconnect"') : ''); }
  let b = ''; for await (const c of q) b += c;
  const id = +q.headers['x-user'];
  try {
    const f = (await import(`../tgcloud/endpoints/${path.slice(5)}.js`)).default;
    s.end(JSON.stringify({ ok: true, result: await f(JSON.parse(b || '{}'), { initData: { user: { id, first_name: names[id], photo_url: id === 2 ? 'https://example.com/yoq.jpg' : id === 1 ? 'https://app9130791580.tgcloud.ai/img/c29.webp' : undefined } } }) }));
  } catch (e) { if (!e.parameters) console.error(e); s.end(JSON.stringify({ ok: false, type: e.parameters ? 'ENDPOINT_ERROR' : 'INTERNAL', message: e.message, parameters: e.parameters })); }
}).listen(8787, () => console.log('http://localhost:8787/?u=1'));
