// 2ひきが同じ絵に出られるか（組の相性）を全部測る。node tools/pairs.mjs
import { fileURLToPath } from 'node:url';
import { runAll, isMainThread, parentPort, workerData } from './pool.mjs';
import { CRITTERS, CRITTER_IDS } from '../src/core/habits.js';
import { makePage } from '../src/core/page.js';
import { SCENES } from '../src/core/scenes.js';
const ids = CRITTER_IDS.filter((x) => x !== 'kitsune');
const size = (rule) => (rule.k === 'row' ? 6 : rule.k === 'ends' ? 8 : rule.k === 'idx' ? 4 : rule.k === 'pair' ? 4 : 5);
if (isMainThread) {
  const jobs = []; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) jobs.push([ids[i], ids[j]]);
  const parts = Array.from({ length: 12 }, (_, k) => jobs.filter((_, i) => i % 12 === k));
  const rs = (await runAll(fileURLToPath(import.meta.url), parts)).flat().sort((a, b) => a.ok - b.ok || b.ms - a.ms);
  console.log(`組 ${rs.length}。1回も作れない ${rs.filter((r) => !r.ok).length}、半分以下 ${rs.filter((r) => r.ok && r.ok <= 2).length}`);
  for (const r of rs.filter((r) => r.ok <= 2)) console.log(`  ${CRITTERS[r.a].name}×${CRITTERS[r.b].name}：${r.ok}/4　${r.ms.toFixed(0)}ms`);
  const slow = rs.filter((r) => r.ok > 2).sort((a, b) => b.ms - a.ms).slice(0, 5); console.log('作れるが遅い：', slow.map((r) => `${r.a}×${r.b} ${r.ms.toFixed(0)}ms`).join('、'));
} else {
  const out = [];
  for (const [a, b] of workerData) {
    let ok = 0; const t0 = performance.now();
    for (let s = 0; s < 4; s++) { const sc = Object.entries(SCENES)[(s * 5 + 1) % 6][0]; const fix = (r) => (r.k === 'row' ? SCENES[sc].rows.at(r.c).xs.length : size(r)); if (makePage({ seed: s + 1, scene: sc, pairs: 1, team: [a, b].map((id) => ({ id, rule: CRITTERS[id].rule, n: fix(CRITTERS[id].rule), v: 2, known: true, sig: true })) })) ok++; }
    out.push({ a, b, ok, ms: (performance.now() - t0) / 4 });
  }
  parentPort.postMessage(out);
}
