// 絵が作れるか・答えが1つに決まるかを、癖ごとに測る。node tools/gen.mjs [回数 30]
import { CRITTERS, HYPOTHESES, hits, match } from '../src/core/habits.js';
import { makePage } from '../src/core/page.js';
import { SCENES } from '../src/core/scenes.js';
const N = Number(process.argv[2] ?? 30);
const scenes = Object.keys(SCENES);
for (const [id, c] of Object.entries(CRITTERS)) {
  if (c.rule.k === 'mimic') continue;
  const line = [];
  for (const v of [2, 3, 4]) {
    let ok = 0; let ms = 0; let rounds = 0; let alt = 0; const ns = {};
    for (let s = 0; s < N; s++) {
      const scene = scenes[c.book - 1];
      const n = fixedN(c.rule, scene) ?? 6;
      const t0 = performance.now();
      const p = makePage({ seed: s * 7 + 1, scene, team: [{ id, rule: c.rule, n, v }] });
      ms += performance.now() - t0;
      if (!p) continue;
      ok++; rounds += p.round; ns[n] = 1;
      const vis = p.fakes.filter((f) => f.vis).map((f) => f.i);
      alt += HYPOTHESES.filter((h) => { const m = match(h, p); return vis.every((i) => m[i] !== false); }).length;
    }
    line.push(`見え${v}：${ok}/${N}・${(ms / N).toFixed(0)}ms・やり直し${(rounds / Math.max(1, ok)).toFixed(1)}・合う考え${(alt / Math.max(1, ok)).toFixed(1)}`);
  }
  console.log(`${c.name.padEnd(7, '　')} ${line.join(' ｜ ')}`);
}
export function fixedN(rule, scene) {
  const rows = SCENES[scene].rows;
  if (rule.k === 'row') return rows.at(rule.c).xs.length;
  if (rule.k === 'ends') return rows.length * 2;
  if (rule.k === 'idx') return rows.length;
  return null;
}
