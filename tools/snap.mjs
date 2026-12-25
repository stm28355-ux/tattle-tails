// 1まいだけ撮る。node tools/snap.mjs <出力.png> <パス> [幅x高さ] [待ち ms] [押す式]
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
const [out, path, size = '1366x657', wait = '300', js] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number); const port = 5400 + Math.floor(Math.random() * 400);
const server = await serve(port); const conn = await launch({ port: port + 4000, userDataDir: join(tmpdir(), `snap-${port}-${Date.now()}`) });
try {
  const p = await attach(conn, (await conn.send('Target.createTarget', { url: 'about:blank' })).targetId);
  await p.send('Runtime.enable');
  conn.on((m) => { if (m.method === 'Runtime.exceptionThrown') console.log('×', m.params.exceptionDetails.exception?.description?.slice(0, 400)); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') console.log('×', m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 400)); });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 500 });
  await p.send('Page.navigate', { url: `http://localhost:${port}/${path}` });
  for (let i = 0; i < 80 && !(await p.evaluate('window.__ready === true').catch(() => false)); i++) await sleep(50);
  if (js) { const v = await p.evaluate(js, { gesture: true }); if (v !== undefined && v !== null) console.log(typeof v === 'string' ? v : JSON.stringify(v)); }
  await sleep(Number(wait));
  writeFileSync(out, Buffer.from((await p.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
} finally { await conn.close(); server.close(); }
