// 人のまねのボット（手順20）。右のページで見える違いと、画面に出ている数だけを使う（答えは見ない）。
import { CRITTERS, HYPOTHESES, match } from './habits.js';
import { circle, grab, isOver, isKnown, isTold, leftOf, openBook, pageNow, turn } from './game.js';
import { dice, mix } from './rng.js';

// 決まりの思いつきやすさ（人が見えるまちがいを並べて、その決まりを思いつく見込み）
const IDEA = { color: 0.95, cat: 0.92, round: 0.85, pat: 0.9, row: 0.88, ends: 0.6, idx: 0.5, fly: 0.65, face: 0.5, pair: 0.6, nextCat: 0.4, nextColor: 0.4, major: 0.8, same: 0.45, sand: 0.3, lonely: 0.3, kana: 0.35, kata: 0.35, bou: 0.2, len: 0.15, left: 0.6, right: 0.6, ridx: 0.2, or: 0.3, and: 0.1, but: 0.05 };
const p = (o) => ({ idea: 1, know: 1, batch: 'all', guess: 'idea', slip: 0, ...o });
export const PLAYERS = {
  まっすぐな人: p({ batch: 'seen' }), //           見える分をまとめてつかみ、そのあと見えない子を考える
  全部盛りの人: p({ batch: 'all', guess: 'near' }), // 見える分＋「なんとなく似た物」まで、いつも全部まとめる
  '1種類だけの人': p({ batch: 'one' }), //         1つ見つけるたびに、すぐつかむ
  押すだけの人: p({ guess: 'none', batch: 'any' }), // 絵を見ずに、でたらめに丸をつける
  やり直す人: p({ batch: 'all', reread: 3 }), //     同じ本を何回も読む
  手がかりだけの人: p({ batch: 'all', idea: 0.75 }), // 下の文と数のとおりに動く
  はじめての人: p({ batch: 'seen', know: 0, idea: 0.6 }), // まとめると得なのを知らない。しっぽ帖も見返さない
  上手な人: p({ batch: 'all', idea: 9 }), //         思いつかない決まりがない
};

function plan(save, who, d, tried) {
  const o = PLAYERS[who]; const page = pageNow(save); const { pg } = save.run;
  const out = [];
  for (const t of leftOf(save)) {
    const vis = page.fakes.filter((f) => f.who === t.id && f.vis).map((f) => f.i);
    const need = t.all;
    const got = pg.found.filter((i) => page.fakes.find((f) => f.i === i).who === t.id);
    const sure = [...new Set([...vis, ...got])];
    if (sure.length >= need) continue;
    let set = null;
    const other = pg.found.filter((i) => !got.includes(i)); const free = (i) => !pg.wrong.includes(i) && !sure.includes(i) && !other.includes(i);
    if (o.know && isTold(save, t.id) && !t.pool) set = match(CRITTERS[t.id].rule, page).flatMap((v, i) => (v ? [i] : []));
    else if (o.guess === 'near') {
      // 見える物と、色か種類が同じ物をいくつか足す
      const like = page.things.map((x, i) => [i, sure.filter((j) => page.things[j].color === x.color).length + d.r()]).filter(([i]) => free(i)).sort((a, b) => b[1] - a[1]).map(([i]) => i);
      set = [...sure, ...like.slice(0, need - sure.length)];
    } else {
      const ok = HYPOTHESES.filter((h) => { const m = match(h, page); return sure.every((i) => m[i] !== false) && !pg.wrong.some((i) => m[i]) && !other.some((i) => m[i]) && m.filter((v) => v).length === need; });
      const pool = t.pool && o.know ? ok.filter((h) => Object.values(CRITTERS).some((c) => c.rule.k === h.k && c.rule.c === h.c) || h.k === 'row') : ok;
      const best = pool.sort((a, b) => a.level - b.level || IDEA[b.k] - IDEA[a.k])[0];
      const key = `${t.id}:${best?.k}:${best?.c}`;
      if (best) { tried[key] ??= d.r() < (t.pool && o.know ? 0.5 + 0.5 * (IDEA[best.k] ?? 0.2) : IDEA[best.k] ?? 0.2) * o.idea; if (tried[key]) set = match(best, page).flatMap((v, i) => (v ? [i] : [])); }
      // 思いつかない時は、見える物と一番多く重なる色か種類の物を1つ試す
      if (!set) { const c = page.things.map((x, i) => i).filter(free); set = [...sure, d.pick(c)]; out.weak = true; }
    }
    out.push(...set.filter(free));
  }
  return out;
}

export function playPage(save, who, seed) {
  const o = PLAYERS[who]; const d = dice(mix(seed, save.run.at, save.reads)); const tried = {};
  const put = (s, l) => l.reduce((a, i) => (a.run.pg.circles.includes(i) ? a : circle(a, i)), s);
  let steps = 0; let first = null;
  while (!save.run.pg.over && steps++ < 40) {
    const page = pageNow(save); const { pg } = save.run;
    const seen = d.shuffle(page.fakes.filter((f) => f.vis && !pg.found.includes(f.i)).map((f) => f.i));
    save = { ...save, run: { ...save.run, pg: { ...pg, circles: [] } } };
    let l;
    if (o.batch === 'any') l = [d.int(page.things.length)].filter((i) => !pg.found.includes(i) && !pg.wrong.includes(i));
    else if (seen.length && o.batch === 'one') l = [seen[0]];
    else if (seen.length && o.batch === 'seen') l = seen;
    else { const g = plan(save, who, d, tried); l = o.batch === 'one' ? g.slice(0, 1) : [...seen, ...g]; if (g.weak && seen.length) l = seen; }
    if (!l.length) continue;
    const r = grab(put(save, l));
    save = r.save; first ??= r.broke;
  }
  return save;
}

// 人の判断の種類（単調さの測り）：どの性質を見て見抜いたか・知っている子を何しゅるい より分けたか・見える数が足りない中で当てたか
function actsOf(before, save) {
  const page = pageNow(save);
  return page.team.flatMap((t) => [`${t.veil ? 'かくれた しっぽ' : isKnown(before, t.id) ? '思い出す' : '見抜く'}：${t.rule.k}${t.rule.c ?? ''}`, ...(page.team.length > 1 ? [`${page.team.length}しゅるいに分ける：${t.sig ?? 'しっぽだけ'}`] : [])]);
}

// 1冊を通して読む
export function playBook(save, book, who, seed = 1) {
  save = openBook(save, book);
  const pages = [];
  while (!isOver(save)) {
    const before = save;
    save = playPage(save, who, seed);
    const { pg } = save.run;
    pages.push({ acts: actsOf(before, save), at: save.run.at, team: pageNow(save).team.map((t) => t.id), one: pg.one, over: pg.over, pts: pg.pts, miss: pg.wrong.length, grabs: pg.grabs, known: pageNow(save).team.every((t) => isKnown(before, t.id)) });
    if (pages.length > 200) break;
    save = turn(save);
  }
  return { save, pages, score: save.run.score, ones: save.run.ones };
}
