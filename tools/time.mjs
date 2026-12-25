// 1まいの絵を作る時間（ミリ秒）。node tools/time.mjs
import * as G from '../src/core/game.js';
import { CRITTER_IDS } from '../src/core/habits.js';
for (const [name, book, n, past] of [['本1 はじめて', 1, 6, 0], ['本4 2回目', 4, 6, 2], ['本6 2回目', 6, 6, 2], ['おわりのない本 1〜12', 7, 12, 1], ['おわりのない本 13〜24', 7, 12, 1]]) {
  const l = []; for (let seed = 1; seed <= 4; seed++) { const save = { ...G.newSave(seed), tails: past ? Object.fromEntries(CRITTER_IDS.map((x) => [x, past])) : {}, books: past > 1 ? { [book]: { reads: 1 } } : {} }; let s = G.openBook(save, book, seed * 99); for (let i = 0; i < n; i++) { const at = name.includes('13') ? i + 12 : i; const t = performance.now(); G.specFor(s, { ...s.run, at }); l.push(performance.now() - t); } }
  l.sort((a, b) => a - b); console.log(`${name}：真ん中 ${l[l.length >> 1].toFixed(0)}・90% ${l[Math.floor(l.length * 0.9)].toFixed(0)}・最大 ${l.at(-1).toFixed(0)}`);
}
