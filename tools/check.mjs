// 押して通す確かめ（手順13）。本物のブラウザ（画面なし）で、本物のマウスとキーで押して通し、エラーがないかを見る。
// node tools/check.mjs（合わない所があれば終わりの番号が 1）。3つの筋を別々の保存で同時に走らせる
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 5200 + (process.pid % 90); const server = await serve(PORT);
const conn = await launch({ headless: true, port: PORT + 4000, userDataDir: join(tmpdir(), `pc-${Date.now()}`) });
const errors = []; const bad = [];
const ok = (name, v) => { console.log(`${v ? '○' : '×'} ${name}`); if (!v) bad.push(name); };
async function tab(W, H, fn) {
  const { browserContextId } = await conn.send('Target.createBrowserContext'); const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true });
  const p = await attach(conn, targetId); await p.send('Runtime.enable'); await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  conn.on((m) => { if (m.sessionId && m.sessionId !== p.sessionId) return; if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value).join(' ')); });
  const js = (x) => p.evaluate(x);
  const until = async (x, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js(x).catch(() => false)) return true; await sleep(60); } return false; };
  const open = async (q) => { await p.send('Page.navigate', { url: `http://localhost:${PORT}/${q}` }); await sleep(100); await until('window.__ready === true'); };
  const at = async (x, y) => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 }); };
  // 本物のマウスで押す。上に別の物が重なっていれば、押せないと言う
  const click = async (sel) => { const r = await js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2; const t = document.elementFromPoint(x, y); return { x, y, hit: !!t && (t === e || e.contains(t)), off: e.disabled || getComputedStyle(e).visibility === 'hidden' }; })()`); if (!r || !r.hit || r.off) throw new Error(`押せない：${sel} ${JSON.stringify(r)}`); await at(r.x, r.y); await sleep(40); };
  const thing = async (i, side = 1) => { const q = await js(`__game.spot(${i}, ${side})`); await at(q.x, q.y); await sleep(30); };
  const key = async (k) => { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, text: k === ' ' ? ' ' : undefined }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k }); await sleep(40); };
  const idle = () => until('!__game.busy');
  await fn({ js, until, open, click, thing, key, idle, at, has: (s) => js(`!!document.querySelector(${JSON.stringify(s)})`) });
}
const FAKES = '__game.page.fakes.map((f) => f.i)';
try {
  await Promise.all([
    // 1) マウスで、はじめから1冊を読み切る
    tab(1366, 657, async (t) => {
      await t.open('?test=start'); await t.click('[data-act="book:1"]'); await t.until('document.body.dataset.screen === "read"'); await sleep(250);
      ok('本を押すと 1まいめが ひらく', (await t.js('__game.s.run.at')) === 0);
      const l = await t.js(FAKES); await t.thing(l[0], 0); await t.thing(l[1], 1); ok('左右どちらの絵でも 丸がつく', (await t.js('__game.s.run.pg.circles.length')) === 2);
      await t.thing(l[1], 1); ok('もう一度押すと 丸が消える', (await t.js('__game.s.run.pg.circles.length')) === 1); await t.thing(l[1], 1);
      for (const i of l.slice(2)) await t.thing(i); await t.click('#grab'); ok('つかむと 動きが始まる', await t.js('__game.busy')); await t.idle(); await sleep(350);
      ok('一発で 倍率が ×2', (await t.js('__game.s.run.mul')) === 2 && (await t.js('document.querySelector("#score .mul b").textContent')) === '×2'); ok('答えあわせが出る', !(await t.js('document.querySelector("#card").hidden')));
      const box = await t.js('(() => { const r = document.querySelector("#grab").getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); })()');
      await t.click('#grab'); await t.idle(); await sleep(250); ok('めくると 2まいめ', (await t.js('__game.s.run.at')) === 1); ok('ボタンの場所が変わらない', box === (await t.js('(() => { const r = document.querySelector("#grab").getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); })()')));
      await t.click('[data-act=hint]'); ok('ヒントの文が 左のページに出る', /ヒント：/.test(await t.js('document.querySelector("#story").textContent')));
      await t.click('[data-act=names]'); ok('なまえの しおりが 押された形になる', (await t.js('document.querySelector("[data-act=names]").getAttribute("aria-pressed")')) === 'true');
      const no = await t.js('__game.page.things.findIndex((x, i) => !__game.page.fakes.some((f) => f.i === i))'); await t.thing(no); await t.click('#grab'); await t.idle(); await sleep(350); ok('はずれると ろうそくが 2本', (await t.js('__game.s.run.candles')) === 2 && /ほんもの/.test(await t.js('document.querySelector("#task").textContent')));
      for (let n = 0; n < 5; n++) { for (const i of await t.js(FAKES)) await t.thing(i); await t.click('#grab'); await sleep(200); await t.at(400, 300); await t.idle(); await sleep(350); await t.click('#grab'); await t.idle(); await sleep(250); }
      ok('6まい読むと おしまい', (await t.js('document.body.dataset.screen')) === 'end'); ok('しっぽが 4本', (await t.js('Object.keys(__game.s.tails).length')) === 4);
      await t.click('[data-act=again]'); await t.until('document.body.dataset.screen === "read"'); ok('もういちど で 1まいめから', (await t.js('__game.s.run.at')) === 0);
      await sleep(250); await t.click('[data-act=shut]'); ok('とじると 本だな', (await t.js('document.body.dataset.screen')) === 'shelf'); ok('つづきの札が出る', /つづき 1/.test(await t.js('document.querySelector("[data-act=\'book:1\']").textContent')));
      await t.click('[data-act="book:2"]'); ok('よみかけがある時、別の本は 1回では ひらかない', (await t.js('document.body.dataset.screen')) === 'shelf'); await t.click('[data-act="book:2"]'); ok('2回めで ひらく', (await t.js('__game.s.run.book')) === 2);
    }),
    // 2) 窓：開く・えらぶ・×・外・Esc、保存の続きと消すボタン
    tab(1024, 768, async (t) => {
      await t.open('?test=shelf'); await t.click('#tabs [data-act=help]'); await t.click('[data-gl=cats]'); ok('遊び方で 選べる', (await t.js('document.querySelector(".mame h3").textContent')) === 'なかま分け'); await t.at(4, 400); ok('窓の外で閉じる', !(await t.has('.dlg')));
      await t.click('#tabs [data-act=tails]'); ok('しっぽ帖に 24ぴき', (await t.js('document.querySelectorAll(".cell").length')) === 24); await t.click('.dlg .x'); ok('× で閉じる', !(await t.has('.dlg')));
      await t.click('#tabs [data-act=settings]'); await t.key('Escape'); ok('Esc で閉じる', !(await t.has('.dlg')));
      await t.click('[data-act="book:5"]'); await t.click('[data-act="book:5"]'); await sleep(250); const l = await t.js(FAKES); await t.thing(l[0]); const seed = await t.js('__game.s.run.seed'); await t.open('?test'); ok('読み込み直すと 本だなから', (await t.js('document.body.dataset.screen')) === 'shelf'); await t.click('[data-act="book:5"]'); await sleep(250); ok('つづきから・丸も のこる', (await t.js('__game.s.run.seed')) === seed && (await t.js('__game.s.run.pg.circles.length')) === 1);
      await t.click('[data-act=shut]'); await t.click('#tabs [data-act=settings]'); await t.click('[data-act=export]'); const text = await t.js('document.querySelector("[data-io]").value'); ok('書き出せる', text.includes('tattle-tails'));
      await t.click('[data-act=reset]'); ok('消すボタンは 1回では効かない', (await t.js('Object.keys(__game.s.tails).length')) > 0); await t.click('[data-act=reset]'); ok('2回めで消える', (await t.js('Object.keys(__game.s.tails).length')) === 0 && !(await t.has('.dlg')));
      await t.click('#tabs [data-act=settings]'); await t.js(`document.querySelector("[data-io]").value = ${JSON.stringify(text)}`); await t.click('[data-act=import]'); ok('読み込むと もどる', (await t.js('Object.keys(__game.s.tails).length')) === 12);
      await t.open('?test=lost'); await sleep(350); await t.click('#grab'); await t.idle(); ok('にげられても 次へめくれる', (await t.js('__game.s.run.at')) === 1);
    }),
    // 3) キーボードだけで1まい
    tab(1366, 657, async (t) => {
      await t.open('?test=first'); await sleep(250); await t.key('ArrowRight');
      for (const i of await t.js(FAKES)) { const g = await t.js(`(() => { const t = __game.page.things[${i}]; return [t.row, t.col]; })()`); for (let n = 0; n < 4 && (await t.js('__hover().row')) !== g[0]; n++) await t.key('ArrowDown'); for (let n = 0; n < 8 && (await t.js('__hover().col')) !== g[1]; n++) await t.key('ArrowRight'); await t.key(' '); }
      ok('キーボードで 全部に丸', (await t.js('__game.s.run.pg.circles.length')) === (await t.js('__game.page.fakes.length'))); await t.key('Enter'); await t.idle(); await sleep(350); ok('Enter で つかめる', (await t.js('__game.s.run.pg.over')) === 'all'); await t.key('Enter'); await t.idle(); ok('Enter で めくれる', (await t.js('__game.s.run.at')) === 1);
    }),
  ]);
} catch (e) { bad.push(e.message); console.log('×', e.message); } finally { await conn.close(); server.close(); }
ok(`エラー 0（${errors.length}）`, !errors.length); if (errors.length) console.log(errors.join('\n'));
process.exitCode = bad.length ? 1 : 0;
