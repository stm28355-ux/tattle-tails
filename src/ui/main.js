// 画面の入口。心臓部（core）の関数を呼び、描く。絵は stage.js、本えらびは shelf.js、しっぽ帖と豆本は notebook.js / glossary.js
import * as G from '../core/game.js';
import { CRITTERS, sayRule, hits } from '../core/habits.js';
import { KINDS } from '../core/things.js';
import { mix } from '../core/rng.js';
import { VERSION } from '../version.js';
import { TEST, SCENE, SCENES, scene, now, loop } from './test.js';
import { load, save, wipe, loadSettings, saveSettings, loadRecords, saveRecords, addCount, setMax, exportText, importText } from './store.js';
import { wake, play, setAudio } from './audio.js';
import { lullaby, setPlace } from './sounds.js';
import { openDialog, closeDialog, dialogOpen, setDialogFace } from './dialog.js';
import { openGlossary } from './glossary.js';
import { openTails } from './notebook.js';
import { man, num } from './format.js';
import { note, startPlaylog, exportPlaylog } from './playlog.js';
import * as S from './stage.js';
import { drawShelf, petAt } from './shelf.js';
import { drawEnd } from './end.js';
import { drawCandle, drawQuilt, COVER_COLOR } from '../gfx/room.js';

const $ = (q) => document.querySelector(q);
const newGame = () => G.newSave(Date.now() % 1e9);
let s = load() ?? newGame();
let rec = loadRecords();
const settings = loadSettings();
setAudio(settings);
setDialogFace(({ title }) => `<button class="x" data-act="close" aria-label="とじる">×</button><h2>${title}</h2><div data-dlg="body"></div><div data-dlg="foot"></div>`);
let bookT = now();
let screen = 'shelf';
let busy = false; // つかむ・めくる動きの間
let fast = 1; // 押すと早送り
let guard = 0; // 直後の誤押しを止める
let names = false;
let view = null;
let shownScore = 0;
let lastMove = 0; let lastRustle = 0; // 長く見つからない時の「がさっ」
let candle = []; // 炎の高さ（動き）
const T = () => performance.now();
const wait = (ms) => new Promise((r) => { const t0 = T(); const go = () => (T() - t0 >= ms / fast ? r() : setTimeout(go, 16)); go(); });
const big = (n) => (n < 1e6 ? num(n) : man(n));
const pt = (n) => (S.lay.tall && n >= 1e8 ? `${(Math.floor(n / 1e6) / 100).toFixed(2)}億` : S.lay.tall || (S.lay.W < 1100 && n >= 1e7) ? big(n) : num(n)); // 縦長や幅のせまい画面は、点の場所がせまい
const persist = () => { save(s); saveRecords(rec); };

// ---- 答えあわせで光らせる物（左の絵）。子ごとに色を変える ----
const GLOW = ['rgba(255,214,92,.95)', 'rgba(140,214,255,.95)', 'rgba(255,160,190,.95)'];
function glowOf(page) { const o = {}; page.team.forEach((t, n) => { for (const i of hits(t.rule, page)) o[i] = { color: GLOW[n], who: t.id }; }); return o; }
const sync = () => { const { pg } = s.run; const page = G.pageNow(s); view = { found: [...pg.found], wrong: [...pg.wrong], circles: [...pg.circles], names: names || page.scene === 'library', glow: pg.over ? glowOf(page) : null }; S.setPage(page, view); };

// ---- 描く ----
function setScreen(name) { screen = name; document.body.dataset.screen = name; }
export function render() {
  $('#end').hidden = screen !== 'end';
  if (screen === 'shelf') { setPlace('shelf'); drawShelf(s); return; }
  const { run } = s; const b = G.bookOf(run.book);
  $('#book').style.setProperty('--cloth', COVER_COLOR[run.book]);
  setPlace(G.pageNow(s).scene);
  if (screen === 'end') { drawEnd(s, rec); drawTray(); drawSide(); return; }
  sync();
  $('#where').innerHTML = b.endless ? `<b>${run.at + 1}</b><br>まいめ` : `<b>${run.at + 1}</b> / ${G.PAGES}`;
  drawText(); drawTray(); drawSide(); drawCard(); if (run.pg.over && !busy) prepare();
  const nb = $('#tabs [data-act=names]'); nb.setAttribute('aria-pressed', String(view.names)); nb.toggleAttribute('aria-disabled', G.pageNow(s).scene === 'library'); if (nb.hasAttribute('aria-disabled')) nb.setAttribute('aria-disabled', 'true');
  const hb = $('#tabs [data-act=hint]'); if (run.pg.hint || run.pg.over) hb.setAttribute('aria-disabled', 'true'); else hb.removeAttribute('aria-disabled');
}
function band(el, html) { if (el.innerHTML !== html) el.innerHTML = html; }
let said = ''; // はずれた時などの、その場の一言（次に丸をつけるまで）
function drawText() {
  const t = G.nextTask(s).text; const st = G.story(s);
  band($('#story'), st);
  band($('#task'), said || (S.lay.tall && (s.run.pg.hint || (!s.run.pg.over && !s.run.pg.circles.length)) ? `<span>${st}<br>${t}</span>` : t));
}
function drawTray() {
  const { run } = s; const slots = $('#slots'); const small = document.body.hasAttribute('data-small');
  if (screen === 'end') { slots.innerHTML = '<button class="again" data-act="again">もういちど よむ</button>'; mainButton('ほんだなへ', '本を えらぶ', 'next'); drawScore(); return; }
  const page = G.pageNow(s); const l = G.leftOf(s); const total = page.fakes.length;
  const wide = document.body.hasAttribute('data-big'); const avail = S.lay.tall ? S.lay.W - 20 : (S.lay.W - (small ? 236 : wide ? 430 : 316)) / 2 - (small ? 20 : 44);
  // 入りきらない時は、丸を2段にする
  const tw = small ? 25 : 34; const gap = small ? 2 : 4; const top = small ? 27 : wide ? 60 : 42; const bar = S.lay.tall ? 36 : small ? 44 : wide ? 100 : 74;
  const fit = (rows) => { const cols = l.reduce((x, t) => x + Math.ceil(t.all / rows), 0); return Math.floor(Math.min(top, bar / rows - (small ? 3 : 6), (avail - l.length * (tw + (small ? 17 : 34))) / cols - gap, (avail - l.length * (small ? 19 : 38)) / (cols + l.length * 1.24) - gap)); };
  const rows = fit(1) >= Math.min(fit(2), small ? 18 : 24) ? 1 : 2; const size = Math.max(12, fit(rows)); slots.style.setProperty('--rows', rows);
  slots.style.setProperty('--slot', `${size}px`);
  slots.replaceChildren(...l.map((t) => {
    const el = document.createElement('div'); el.className = 'team'; el.dataset.act = `team:${t.id}`; el.dataset.who = t.id;
    const known = G.isKnown(s, t.id); el.title = t.veil ? 'しっぽを かくしている' : known ? CRITTERS[t.id].name : 'だれの しっぽ？'; if (t.veil) el.dataset.act = 'team:';
    const tail = S.tailSprite(t.id, Math.max(size, small ? 20 : 28) * S.lay.dpr); const c = document.createElement('canvas'); c.width = tail.width; c.height = tail.height; c.style.width = `${tail.width / S.lay.dpr}px`; c.getContext('2d').drawImage(tail, 0, 0); const h = document.createElement('i'); h.className = 'tail'; if (t.veil && !run.pg.over) { h.classList.add('veil'); h.textContent = '？'; } else h.append(c); el.append(h);
    const dots = document.createElement('div'); dots.className = 'dots'; el.append(dots); const mine = page.fakes.filter((f) => f.who === t.id); const got = mine.filter((f) => view.found.includes(f.i)); const rest = mine.filter((f) => !view.found.includes(f.i)).sort((a, b) => (b.vis ? 1 : 0) - (a.vis ? 1 : 0));
    for (const f of [...got, ...rest]) { const q = document.createElement('i'); q.className = `slot${f.vis ? '' : ' deep'}${view.found.includes(f.i) ? ' got' : ''}`; if (view.found.includes(f.i)) q.append(face(t.id, size)); dots.append(q); }
    return el;
  }));
  const n = run.pg.circles.length; const rest = l.reduce((a, x) => a + x.seen + x.hidden, 0);
  if (run.pg.over) { const last = G.isLast(s); mainButton(last ? 'おしまい' : 'めくる', last ? '本を とじる' : 'つぎの 絵へ', 'next'); } else if (busy) mainButton('つかむ！', '……', 'off'); else if (!n) mainButton('つかむ！', `ぜんぶ 1回で つかむと ${big(G.previewAll(s))}点`, 'off'); else mainButton('つかむ！', n >= rest ? `${n}ひき まとめて ${big(G.preview(s))}点！` : `${n}ひきで ${big(G.preview(s))}・ぜんぶなら ${big(G.previewAll(s))}点`, n === rest ? 'full' : '');
  drawScore();
}
function face(id, size) { const im = S.critterSprite(id, size * 1.02 * S.lay.dpr); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.style.width = `${im.width / S.lay.dpr}px`; c.getContext('2d').drawImage(im, 0, 0); return c; }
function mainButton(a, b, kind) { const g = $('#grab'); g.firstElementChild.textContent = a; g.lastElementChild.textContent = b; for (const k of ['off', 'next', 'full']) g.toggleAttribute(`data-${k}`, k === kind); }
function drawScore() {
  const { run } = s; const best = s.books[run.book]?.best ?? 0;
  $('#score .mul b').textContent = `×${run.mul}`; if (!busy) shownScore = run.score;
  $('#score .pts b').textContent = pt(shownScore); $('#score .pts small').textContent = best && !S.lay.tall ? `点・いちばんは ${big(best)}` : '点';
}
function countTo(to, ms = 500) { const from = shownScore; const t0 = T(); const go = () => { const u = Math.min(1, (T() - t0) / ms); shownScore = Math.round(from + (to - from) * (1 - (1 - u) ** 3)); $('#score .pts b').textContent = pt(shownScore); if (u < 1) requestAnimationFrame(go); }; go(); }

function drawSide() {
  const c = $('#candles'); const { W, tall, dpr } = S.lay; const { run } = s; const max = G.bookOf(run.book).endless ? G.ENDLESS_CANDLES : G.CANDLES;
  const big = document.body.hasAttribute('data-big'); const h = tall ? 34 : Math.min(big ? 180 : 118, (S.lay.H - 200) / max, (S.lay.side - 14) * 2); const w = h / 2; const cw = tall ? w * max : w + 12; const ch = tall ? h : h * max;
  if (c.width !== Math.round(cw * dpr) || c.height !== Math.round(ch * dpr)) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = `${cw}px`; c.style.height = `${ch}px`; }
  while (candle.length < max) candle.push(1); candle.length = max;
  drawSide.o = { c, h, w, max, tall, W };
}
function flames(dt) {
  const o = drawSide.o; if (!o || screen === 'shelf') return; const g = o.c.getContext('2d'); const k = (o.h / 120) * S.lay.dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, o.c.width, o.c.height);
  for (let i = 0; i < o.max; i++) { const on = i < s.run.candles; candle[i] += ((on ? 1 : 0) - candle[i]) * Math.min(1, dt / 160); g.setTransform(k, 0, 0, k, o.tall ? i * o.w * S.lay.dpr : 6 * S.lay.dpr, o.tall ? 0 : i * o.h * S.lay.dpr); drawCandle(g, candle[i], T() / 1000, i, i * 0.35); }
}

// ---- 答えあわせの紙（右のページの下半分） ----
function drawCard() {
  const el = $('#card'); const { pg } = s.run; el.hidden = !pg.over; if (!pg.over) { el.replaceChildren(); return; }
  const page = G.pageNow(s); el.className = `${page.team.length > 1 ? 'many' : 'one'} ${pg.over}`;
  el.replaceChildren(...page.team.map((t) => {
    const c = CRITTERS[t.id]; const w = document.createElement('div'); w.className = 'who'; const px = (page.team.length > 1 ? 104 : 168) * S.lay.k; const pic = face(t.id, px); w.append(pic);
    const say = !c || c.rule.k === 'mimic' ? sayRule(t.rule) : c.say; const why = !c ? 'たびを する しっぽ。くせは いつも ちがう。' : c.rule.k === 'mimic' ? 'こんどは、この くせを まねていた。' : c.why;
    const d = document.createElement('div'); d.innerHTML = `<p class="name">${c?.name ?? '旅の子'}は${pg.over === 'out' ? '、にげた' : ''}</p><p class="say">${say}</p><p class="why">${why}</p>`; w.append(d); return w;
  }));
}

// ---- 本をひらく・読む ----
function openBook(id) {
  if (busy) return;
  if (!s.run || s.run.done || s.run.book !== id) { s = G.openBook(s, id); bookT = now(); shownScore = 0; said = ''; note('盤', `始める:本${id}:種${s.run.seed}`); } else note('盤', `つづき:本${id}:${s.run.at + 1}まいめ`);
  candle = []; names = false; guard = T() + 200; lastMove = T(); persist(); setScreen('read'); render(); play('open'); logPage();
}
const logPage = () => note('盤', `絵:${s.run.at + 1}:${G.pageNow(s).team.map((t) => `${t.id}${t.n}-${t.v}`).join('+')}`);

function tap(i) {
  if (busy || s.run.pg.over) return;
  const before = s; s = G.circle(s, i); if (s === before) { play('no'); return; }
  const on = s.run.pg.circles.includes(i); S.forgetMark(`c${i}`); said = '';
  note('盤', `${on ? '丸' : '消す'}:${i}:${KINDS[G.pageNow(s).things[i].kind].name}`);
  play(on ? 'ring' : 'erase'); lastMove = T(); persist(); render();
}

async function doGrab() {
  if (busy || !s.run.pg.circles.length) { nudge(); return; }
  const page = G.pageNow(s); const before = s; const r = G.grab(s); busy = true; fast = 1; said = '';
  note('盤', `つかむ:${before.run.pg.circles.length}:${r.broke ? 'はずれ' : 'あたり'}${r.over ? `:${r.over}` : ''}${r.one ? ':一発' : ''}`);
  // 先に保存する（動きの間に閉じても、結果は残る）
  s = r.save; for (const e of r.ev) if (e.ok) addCount(rec, 'catch'); if (r.one) addCount(rec, 'one'); setMax(rec, 'grab', r.sum); setMax(rec, 'chain', r.ev.filter((e) => e.ok).length); persist();
  const after = s; s = before; drawTray(); S.setHover(null); play('reach'); await wait(170);
  let run = 0;
  for (const [n, e] of r.ev.entries()) {
    const p = S.screenSpot(e.i); const big = Math.max(96, 150 * S.lay.k);
    view.circles = view.circles.filter((x) => x !== e.i);
    if (!e.ok) { S.wiggle(e.i, 420, 'shake'); await wait(300); view.wrong.push(e.i); S.touch(400); play('miss'); S.poof(p.x, p.y, 0.8, '#c9c4d8'); break; }
    S.wiggle(e.i, 200, 'pop'); await wait(110);
    view.found.push(e.i); run += e.pts; S.touch(500); S.poof(p.x, p.y, S.lay.k + 0.2); if (!e.vis) S.sparks(p.x, p.y, 16, S.lay.k + 0.2);
    play(e.vis ? 'got' : 'deep', n);
    const order = page.fakes.filter((f) => f.who === e.who && view.found.includes(f.i)).length - 1; const slot = document.querySelectorAll(`[data-who="${e.who}"] .slot`)[order]; const q = slot.getBoundingClientRect(); const land = { x: q.left + q.width / 2, y: q.top + q.height / 2 };
    S.jump(e.who, p, land, big, q.width, 820 / fast); setTimeout(() => { if (slot.isConnected) { slot.classList.add('got', 'now'); slot.classList.remove('deep'); slot.replaceChildren(face(e.who, q.width)); } }, 800 / fast);
    S.words(`×${e.x}`, p.x, p.y - 34 * S.lay.k, { size: Math.min(64, 24 + n * 4) * (0.45 + S.lay.k * 0.6), dur: 820, color: e.vis ? '#e0322b' : '#e08a1e', rise: 46 * S.lay.k + 16 });
    await wait(Math.max(230, 430 - n * 24) + (e.vis ? 0 : 90));
  }
  const mid = S.screenSpot(0); void mid; const rect = $('#book').getBoundingClientRect(); const c = { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.42 };
  await wait(r.broke ? 420 : 380);
  if (r.sum) { const sz = Math.min(100, 34 + 12 * Math.log10(r.sum)) * (0.42 + S.lay.k * 0.58); S.words(`＋${num(r.sum)}`, c.x, c.y + (r.one ? 150 * S.lay.k : 0), { size: sz, dur: 1500, rise: 26, color: '#e08a1e' }); s = after; shownScore = before.run.score; countTo(after.run.score, 700); }
  if (r.one) { play('one'); S.stamp('一発', c.x, c.y - 20 * S.lay.k, 104 * (0.35 + S.lay.k * 0.65), 1500); S.sparks(c.x, c.y, 34, 2 * S.lay.k + 0.6); await wait(900); const m = $('#score .mul b'); m.textContent = `×${after.run.mul}`; m.classList.remove('up'); void m.offsetWidth; m.classList.add('up'); await wait(450); } else if (r.over === 'all') { play('all'); await wait(800); } else if (r.over === 'out') { play('lost'); await wait(900); } else if (r.broke) await wait(200);
  s = after; busy = false; fast = 1; shownScore = s.run.score; guard = T() + 300; lastMove = T();
  if (r.broke && !r.over) { const w = KINDS[page.things[r.ev.at(-1).i].kind].name; said = `<span><em>ほんものの ${w}だった！</em><br>${run ? 'この回の 点は なし。' : ''}のこりの ろうそくは ${s.run.candles}本</span>`; }
  render();
}
function nudge() { const el = $('#task'); el.removeAttribute('data-shake'); void el.offsetWidth; el.setAttribute('data-shake', ''); play('no'); }

// 次の絵は、答えあわせを見ている間に作っておく（めくる時に待たせない）
let ahead = null;
function prepare() { const from = s; setTimeout(() => { if (s === from && from.run?.pg.over && !from.run.done && ahead?.from !== from) ahead = { from, to: G.turn(from) }; }, 500); }
const still = matchMedia('(prefers-reduced-motion: reduce)');
async function doTurn() {
  if (busy || !s.run.pg.over) return;
  busy = true; said = '';
  const next = ahead?.from === s ? ahead.to : G.turn(s); const end = next.run.done;
  if (end) { addCount(rec, 'read'); setMax(rec, 'score', next.run.score); if (G.bookOf(next.run.book).endless) setMax(rec, 'far', next.run.at + (next.run.pg.over === 'all' ? 1 : 0)); rec.laps.push(Math.round((now() - bookT) / 1000)); if (rec.laps.length > 200) rec.laps.shift(); note('盤', `おわり:${next.run.score}点:一発${next.run.ones}`); }
  $('#card').hidden = true;
  const flip = !S.lay.tall && !still.matches && !end; let leaf = null;
  if (flip) {
    leaf = document.createElement('div'); leaf.className = 'leaf'; const front = $('.page.right').cloneNode(false); front.append(S.copyPage(1), $('#task').cloneNode(true)); const back = document.createElement('section'); back.className = 'page left'; leaf.append(front, back); $('#book').append(leaf);
    const oldLeft = $('.page.left').cloneNode(false); oldLeft.append(S.copyPage(0), $('#story').cloneNode(true)); for (const x of [front, oldLeft]) for (const y of x.querySelectorAll('[id]')) y.removeAttribute('id'); oldLeft.style.zIndex = 1; $('#book').append(oldLeft);
    s = next; persist(); busy = false; render(); busy = true; S.paintNow(); back.append(S.copyPage(0)); const st = $('#story').cloneNode(true); st.removeAttribute('id'); back.append(st);
    play('turn'); await leaf.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }], { duration: 620, easing: 'cubic-bezier(.45,.05,.35,1)' }).finished; leaf.remove(); oldLeft.remove();
  } else { s = next; persist(); play(end ? 'end' : 'turn'); if (end) setScreen('end'); }
  busy = false; guard = T() + 200; lastMove = T(); if (!end) logPage(); render();
}
function shut() { if (busy) { fast = 4; return; } if (s.run?.done) s = G.closeBook(s); S.clearFly(); persist(); setScreen('shelf'); render(); play('turn'); }
function again() { const id = s.run.book; s = G.closeBook(s); openBook(id); }
function main() {
  if (busy) { fast = 4; return; }
  if (T() < guard) return;
  if (screen === 'end') shut(); else if (s.run.pg.over) doTurn(); else doGrab();
}
function hint() { if (screen !== 'read') return; if (busy || s.run.pg.over || s.run.pg.hint) { if (s.run.pg.hint) nudge(); return; } s = G.hint(s); said = ''; note('盤', 'ヒント'); addCount(rec, 'hint'); play('hint'); persist(); render(); }

function pickBook(id, el) {
  if (!G.isOpen(s, id)) { play('no'); return; }
  const other = s.run && !s.run.done && s.run.book !== id;
  if (other && el.dataset.armed !== '1') { el.dataset.armed = '1'; const f = document.createElement('span'); f.className = 'flag'; f.textContent = 'よみかけを とじて ひらく？'; el.querySelector('.flag')?.remove(); el.append(f); play('ok'); return; }
  openBook(id);
}

function openSettings() {
  openDialog({
    title: '設定', kind: 'settings',
    body: (el) => {
      el.innerHTML = `<div class="set">
        <label><span>効果音の大きさ</span><input type="range" min="0" max="1" step="0.05" value="${settings.volume}" data-act="volume"></label>
        <label><span>子守歌の大きさ</span><input type="range" min="0" max="1" step="0.05" value="${settings.bgm}" data-act="bgm"></label>
        <label><span>音を切る</span><input type="checkbox" ${settings.mute ? 'checked' : ''} data-act="mute"></label>
        <div class="row"><span>保存</span><div class="btns"><button data-act="export">書き出す</button><button data-act="import">読み込む</button></div></div>
        <textarea data-io rows="2" placeholder="書き出した文字を ここに"></textarea>
        <div class="row"><span>操作の記録</span><button data-act="playlog">書き出す</button></div>
        <div class="row"><span>初めから</span><button data-act="reset">消して始める</button></div>
        <small>版 ${VERSION}</small></div>`;
      const io = el.querySelector('[data-io]'); const on = (a, ev, fn) => el.querySelector(`[data-act=${a}]`).addEventListener(ev, fn);
      on('volume', 'input', (e) => { settings.volume = Number(e.target.value); setAudio(settings); saveSettings(settings); });
      on('volume', 'change', () => play('got', 2));
      on('bgm', 'input', (e) => { settings.bgm = Number(e.target.value); setAudio(settings); saveSettings(settings); });
      on('mute', 'change', (e) => { settings.mute = e.target.checked; setAudio(settings); saveSettings(settings); });
      on('export', 'click', () => { io.value = exportText(s); io.select(); });
      on('import', 'click', () => { try { const t = importText(io.value); if (!t.tails || !t.books) throw new Error('読み込めない文字です'); s = t; setScreen('shelf'); persist(); render(); closeDialog('import'); } catch (err) { io.value = ''; io.placeholder = err.message.includes('JSON') ? '読み込めない文字です' : err.message; } });
      on('playlog', 'click', exportPlaylog);
      const reset = el.querySelector('[data-act=reset]'); let armed = -1e9;
      reset.addEventListener('click', () => { if (T() - armed > 3000) { armed = T(); reset.textContent = 'もう一度 押すと 消える'; return; } wipe(); s = newGame(); rec = { counts: {}, max: {}, playSec: 0, laps: [] }; setScreen('shelf'); persist(); render(); closeDialog('reset'); });
    },
  });
}

// ---- 押した時 ----
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled || el.closest('.dlg')) return;
  wake(); if (e.detail) el.blur?.();
  const a = el.dataset.act;
  if (a === 'main') return main();
  if (a.startsWith('book:')) return pickBook(Number(a.slice(5)), el);
  if (a === 'again') return again();
  if (a === 'shut') return shut();
  if (a === 'hint') return hint();
  if (a === 'names') { if (screen !== 'read') return; if (el.getAttribute('aria-disabled') === 'true') return play('no'); names = !names; play('ok'); return render(); }
  if (busy) { fast = 4; return; }
  if (a === 'tails') { play('turn'); openTails(s, rec); } else if (a.startsWith('team:')) { play('turn'); openTails(s, rec, a.slice(5)); } else if (a === 'help') { play('turn'); openGlossary(); } else if (a === 'settings') { play('ok'); openSettings(); }
});
for (const c of document.querySelectorAll('.page .art')) {
  c.addEventListener('pointerdown', (e) => { if (e.button > 0 || screen !== 'read') return; wake(); if (busy) { fast = 4; return; } if (T() < guard) return; const h = S.hit(e); if (h && h.i !== null) { if (e.pointerType !== 'mouse') { S.setHover(h); setTimeout(() => S.setHover(null), 900); } tap(h.i); } });
  c.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || busy) return; const h = S.hit(e); S.setHover(h && h.i !== null ? h : null); });
  c.addEventListener('pointerleave', () => S.setHover(null));
}
document.addEventListener('pointerdown', (e) => { if (screen === 'shelf' && !e.target.closest('button, .dlg-back')) { wake(); const n = petAt(e.clientX, e.clientY); if (n !== null) play('pet', n % 8); } });

// キーボード：矢印で物を選ぶ・Space で丸・Enter でつかむ／めくる・H ヒント・N なまえ・T しっぽ帖
document.addEventListener('keydown', (e) => {
  if (dialogOpen() || e.ctrlKey || e.metaKey || e.altKey || screen === 'shelf') return;
  const onButton = document.activeElement?.closest?.('button'); if (onButton && (e.key === ' ' || e.key === 'Enter')) return;
  wake();
  if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) main(); return; }
  if (screen !== 'read') return;
  const k = e.key.toLowerCase(); if (k === 'h') return void hint(); if (k === 'n') return void $('#tabs [data-act=names]').click(); if (k === 't') return void $('#tabs [data-act=tails]').click();
  const page = G.pageNow(s); const h = S.getHover();
  if (e.key === ' ') { e.preventDefault(); if (h && !e.repeat) tap(h.i); return; }
  const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!d || busy || s.run.pg.over) return;
  e.preventDefault(); if (!h) return S.setHover({ side: 1, i: page.rows[0][0] });
  const t = page.things[h.i]; let r = t.row; let c = t.col;
  if (d[1]) { c += d[1]; if (c < 0) c = page.rows[r].length - 1; if (c >= page.rows[r].length) c = 0; } else { const u = c / (page.rows[r].length - 1); r = (r + d[0] + page.rows.length) % page.rows.length; c = Math.round(u * (page.rows[r].length - 1)); }
  S.setHover({ side: h.side, i: page.rows[r][c] });
});

function quilt() { const c = $('#quilt'); const { dpr, W, H } = S.lay; c.width = W * dpr; c.height = H * dpr; c.style.width = `${W}px`; c.style.height = `${H}px`; const g = c.getContext('2d'); g.scale(dpr, dpr); drawQuilt(g, W, H, { size: Math.max(64, Math.min(116, W / 12)) }); }
let rs = 0;
addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { S.layout(); quilt(); render(); }, 60); });

// ---- 確かめの場面（?test=名前）。tools/shots.mjs が全部を撮る ----
const IDS = Object.keys(CRITTERS);
const demo = (n, extra = {}) => ({ ...G.newSave(5), reads: 3, tails: Object.fromEntries(IDS.slice(0, n).map((id) => [id, 1])), told: Object.fromEntries(IDS.slice(0, Math.min(24, n + 2)).map((id) => [id, 1])), ...extra });
const read = (sv, book, at = 0, seed = 11) => { let t = G.openBook(sv, book, mix(seed, book)); t = { ...t, run: { ...t.run, at } }; t.run.spec = G.specFor(t, t.run); return t; };
const to = (t) => { s = t; shownScore = t.run?.score ?? 0; setScreen(t.run?.done ? 'end' : 'read'); };
const solve = (t, n = 99) => { for (const f of G.pageNow(t).fakes.slice(0, n)) t = G.circle(t, f.i); return t; };
scene('start', '始まり', () => { s = G.newSave(1); });
scene('play', '遊んでいる所', () => { let t = read(demo(9), 3, 2); t.run = { ...t.run, score: 12400, mul: 3, ones: 2 }; t = solve(t, 3); to(t); });
scene('first', 'はじめての1まいめ', () => to(read(G.newSave(1), 1, 0)));
scene('second', '見えない子が はじめて出る', () => to(read({ ...G.newSave(1), tails: { cow: 1 } }, 1, 1)));
scene('miss', 'はずれた後', () => { let t = read(demo(9), 2, 4); const page = G.pageNow(t); const no = page.things.findIndex((x, i) => !page.fakes.some((f) => f.i === i)); t = G.circle(solve(t, 2), no); t = G.grab(t).save; to(t); });
scene('ready', '全部に丸がついた所', () => { let t = read(demo(4), 2, 1); t.run = { ...t.run, score: 8200, mul: 2, ones: 1 }; to(solve(t)); });
scene('ready2', 'はずれが1つ まざった丸', () => { let t = read(demo(4), 2, 1); const page = G.pageNow(t); t = G.circle(solve(t, 3), page.things.findIndex((x, i) => !page.fakes.some((f) => f.i === i))); t.run = { ...t.run, score: 8200, mul: 2, ones: 1 }; to(t); });
scene('answer', '答えあわせ（1しゅるい）', () => to(G.grab(solve(read(demo(4), 2, 1))).save));
scene('answer3', '答えあわせ（3しゅるい）', () => to(G.grab(solve(read(demo(18), 4, 5))).save));
scene('lost', 'にげられた', () => { let t = read(demo(4), 2, 0); const page = G.pageNow(t); const no = page.things.flatMap((x, i) => (page.fakes.some((f) => f.i === i) ? [] : [i])); for (let i = 0; i < 3; i++) t = G.grab(G.circle(t, no[i])).save; to(t); });
scene('words', 'ことばの本', () => to(solve(read(demo(17), 5, 0), 2)));
scene('hint', 'ヒントを聞いた所', () => to(G.hint(solve(read(demo(10), 3, 1), 2))));
scene('night', 'まよなかの本・3しゅるい', () => to(read(demo(22), 6, 5)));
const finish = (t, one = true) => { while (!t.run.done) { t = G.grab(solve(t)).save; if (!one) t.run.ones = 2; t = G.turn(t); } return t; };
scene('end', '本のおわり', () => to(finish(read(demo(4), 2, 0))));
scene('end2', '本のおわり（まんてんでない・新しい本なし）', () => { const t = finish(read(demo(12), 3, 5), false); t.run.score = 5400; to({ ...t, run: { ...t.run, wasBest: 88000, best: 1400, met: ['mouse'], fresh: [] } }); });
scene('shelf', '本だな（なかほど）', () => { s = demo(12, { books: { 1: { reads: 3, best: 105000, ones: 6 }, 2: { reads: 2, best: 42600, ones: 3 }, 3: { reads: 1, best: 9800, ones: 1 } } }); s = read(s, 3, 3); });
scene('shelfall', '本だな（ぜんぶ）', () => { s = demo(24, { books: Object.fromEntries(G.BOOKS.map((b) => [b.id, { reads: 9, best: 8723400, ones: 6 }])) }); });
scene('long', '一番長くなる数（はみ出しの確かめ）', () => { let t = read(demo(24, { books: { 7: { reads: 9, best: 888888888, ones: 200, far: 201 } } }), 7, 201); t.run = { ...t.run, score: 606914900, mul: 188, candles: 4 }; to(solve(t)); });
scene('tails', 'しっぽ帖', () => { s = demo(13); return () => openTails(s, rec); });
scene('tailsall', 'しっぽ帖（ぜんぶ）', () => { s = demo(24); rec = { counts: { catch: 99999, one: 9999, read: 999 }, max: { grab: 8723400, chain: 12 }, playSec: 99999, laps: [] }; return () => openTails(s, rec, 'bear'); });
scene('help', '遊び方', () => () => openGlossary());
scene('help2', '遊び方（なかま分け）', () => () => openGlossary('cats'));
scene('settings', '設定', () => () => openSettings());

// ---- 始める ----
S.initStage(); quilt();
let after = null;
if (TEST && SCENES[SCENE]) after = SCENES[SCENE].setup() ?? null;
render();
if (document.fonts?.ready) document.fonts.ready.then(() => render());
after?.();
if (!TEST) startPlaylog();
window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note }));
if (TEST) window.__game = { get s() { return s; }, get page() { return s.run ? G.pageNow(s) : null; }, get busy() { return busy; }, spot: (i, n = 1) => S.screenSpot(i, n), set(t) { s = t; render(); } };
if (TEST) window.__hover = () => G.pageNow(s).things[S.getHover()?.i] ?? {};
window.__ready = true;

let saveIn = 5000; let bgmIn = 0;
loop((dt) => {
  S.tick(); flames(dt);
  if (document.hidden) return;
  rec.playSec += dt / 1000; saveIn -= dt; bgmIn -= dt;
  if (saveIn <= 0) { saveIn = 5000; if (!TEST) saveRecords(rec); }
  if (bgmIn <= 0) { bgmIn = 400; lullaby(); }
  // 長く見つからない時は、見えるまちがいの1つが「がさっ」と動く
  if (screen === 'read' && !busy && !dialogOpen() && !s.run.pg.over && T() - lastMove > 22000 && T() - lastRustle > 9000) {
    const l = G.pageNow(s).fakes.filter((f) => f.vis && !s.run.pg.circles.includes(f.i) && !s.run.pg.found.includes(f.i));
    if (l.length) { lastRustle = T(); const f = l[Math.floor(Math.random() * l.length)]; if (f.to?.gone) lastRustle -= 8000; else { S.wiggle(f.i); play('rustle'); note('盤', `がさっ:${f.i}`); } }
  }
});
