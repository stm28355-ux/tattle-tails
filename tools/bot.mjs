// 人のまねのボットに、本1〜7 を順に読ませる。node tools/bot.mjs [回数 24] [--mono ファイル]
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import { runAll, isMainThread, parentPort, workerData } from './pool.mjs';
import { BOOKS, isOpen, newSave, tailCount } from '../src/core/game.js';
import { PLAYERS, playBook } from '../src/core/bot.js';
const mid = (l) => l.sort((a, b) => a - b)[Math.floor(l.length / 2)];
const avg = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
if (isMainThread) {
  const N = Number(process.argv[2] ?? 24); const who = Object.keys(PLAYERS); const chunk = 3;
  const jobs = who.flatMap((w) => Array.from({ length: Math.ceil(N / chunk) }, (_, k) => ({ w, seeds: Array.from({ length: chunk }, (_, i) => k * chunk + i) })));
  const rs = await runAll(fileURLToPath(import.meta.url), jobs);
  for (const w of who) {
    const all = rs.flatMap((r, i) => (jobs[i].w === w ? r : []));
    console.log(`${w}　しっぽ ${mid(all.map((r) => r.tails))}/24　読んだ本 ${mid(all.map((r) => r.reads))} 冊`);
    for (const b of BOOKS) {
      const g = all.flatMap((r) => r.books.filter((x) => x.id === b.id)); if (!g.length) { console.log(`   ${b.name}：開かない`); continue; }
      console.log(`   ${b.name.padEnd(9, '　')} 点 ${String(mid(g.map((x) => x.score))).padStart(8)}  一発 ${avg(g.map((x) => x.ones)).toFixed(1)}/${avg(g.map((x) => x.pages)).toFixed(1)}まい  にげた ${avg(g.map((x) => x.out)).toFixed(1)}  はずれ ${avg(g.map((x) => x.miss)).toFixed(1)}  いちどの最高 ${mid(g.map((x) => x.best))}`);
    }
  }
  const mi = process.argv.indexOf('--mono');
  if (mi > 0) { const l = rs.flatMap((r, i) => (jobs[i].w === '手がかりだけの人' ? r : [])); const segs = BOOKS.map((b) => { const actions = {}; for (const r of l) for (const x of r.books.filter((q) => q.id === b.id)) for (const a of x.acts) actions[a] = (actions[a] ?? 0) + 1; return { name: b.name.replace('の本', ''), actions }; }); writeFileSync(process.argv[mi + 1], JSON.stringify({ game: 'しっぽの絵本', unit: '本', segments: segs })); }
  const slow = rs.flat().map((r) => r.ms); console.log(`ボット ${slow.length} 人ぶん`);
} else {
  const { w, seeds } = workerData; const out = [];
  for (const s of seeds) {
    let save = newSave(s * 13 + 1); const books = []; const t0 = performance.now();
    for (const b of BOOKS) for (let rep = 0; rep < (PLAYERS[w].reread ?? 1); rep++) {
      for (let t = 0; !isOpen(save, b.id) && t < 4; t++) { const back = BOOKS.filter((x) => x.id < b.id && isOpen(save, x.id)).at(-1 - (t % 2)); save = playBook(save, (back ?? BOOKS[0]).id, w, s + t).save; }
      if (!isOpen(save, b.id)) break;
      const g = playBook(save, b.id, w, s + rep * 100); save = g.save;
      books.push({ id: b.id, rep, score: g.score, ones: g.ones, pages: g.pages.length, miss: g.pages.reduce((a, p) => a + p.miss, 0), out: g.pages.filter((p) => p.over === 'out').length, best: save.run.best, acts: g.pages.flatMap((p) => p.acts) });
    }
    out.push({ tails: tailCount(save), reads: save.reads, books, ms: performance.now() - t0 });
  }
  parentPort.postMessage(out);
}
