// 書いてある得を、有りと無しで比べる（手順16）。重い2つは、働き手に分けて同時に。node tools/effects.mjs
import { fileURLToPath } from 'node:url';
import { runAll, isMainThread, parentPort, workerData } from './pool.mjs';
import * as G from '../src/core/game.js';
import { PLAYERS, playPage } from '../src/core/bot.js';
import { CRITTER_IDS } from '../src/core/habits.js';
const all = (s) => G.pageNow(s).fakes.reduce((a, f) => G.circle(a, f.i), s);
const read = (seed, book, save, page) => { let s = G.openBook(save, book, seed); while (!s.run.done && s.run.at < 40) { s = page(s); s = G.turn(s); } return s; };
const full = { ...G.newSave(1), tails: Object.fromEntries(CRITTER_IDS.map((x) => [x, 1])), told: Object.fromEntries(CRITTER_IDS.map((x) => [x, 1])) };
PLAYERS.忘れる人 = { ...PLAYERS.手がかりだけの人, know: 0 };
const JOB = {
  batch: (n) => read(n, 1, G.newSave(n), (s) => G.grab(all(s)).save).run.score,
  single: (n) => read(n, 1, G.newSave(n), (s) => { for (const f of G.pageNow(s).fakes) s = G.grab(G.circle(s, f.i)).save; return s; }).run.score,
  noMul: (n) => read(n, 1, G.newSave(n), (s) => G.grab(all(G.hint(s))).save).run.score,
  know: (n) => read(n, 3, full, (s) => playPage(s, '手がかりだけの人', n)).run.score,
  forget: (n) => read(n, 3, full, (s) => playPage(s, '忘れる人', n)).run.score,
  back: (n) => read(n * 31, 7, full, (s) => playPage(s, '手がかりだけの人', n)).run.at + 1,
  noBack: (n) => read(n * 31, 7, full, (s) => { const c = s.run.candles; const r = playPage(s, '手がかりだけの人', n); return r.run.pg.one ? { ...r, run: { ...r.run, candles: c } } : r; }).run.at + 1,
};
if (isMainThread) {
  const jobs = Object.keys(JOB).flatMap((k) => Array.from({ length: 6 }, (_, i) => ({ k, seeds: Array.from({ length: 4 }, (_, j) => i * 4 + j + 1) })));
  const rs = await runAll(fileURLToPath(import.meta.url), jobs); const m = (k) => { const l = rs.flatMap((r, i) => (jobs[i].k === k ? r : [])); return l.reduce((a, b) => a + b, 0) / l.length; };
  const show = (name, a, b) => console.log(`${name}：${(m(a) / m(b)).toFixed(2)}（${m(a).toFixed(1)}・${m(b).toFixed(1)}）`);
  show('まとめて全部 ÷ 1ぴきずつ（倍率を抜いて）', 'noMul', 'single'); show('一発で倍率がふえる ÷ ふえない', 'batch', 'noMul'); show('しっぽ帖の くせを使う ÷ 使わない', 'know', 'forget'); show('おわりのない本：一発で ろうそくが もどる ÷ もどらない', 'back', 'noBack');
} else parentPort.postMessage(workerData.seeds.map(JOB[workerData.k]));
