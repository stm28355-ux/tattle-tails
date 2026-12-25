// 1まいの絵（見開き）を作る。種が同じなら同じ絵。
// 1) 物を並べ、化ける子の癖に当てはまる物がちょうど n こになるまで直す
// 2) 目で見えるまちがい（v こ）を選ぶ。その v こと「全部で n ひき」から、答えが1つに決まる組だけを使う
import { FLIPS, KINDS, KIND_IDS } from './things.js';
import { CRITTERS, HYPOTHESES, TELLS, hits, levelOf, match, tellsFor } from './habits.js';
import { SCENES } from './scenes.js';
import { dice, mix } from './rng.js';

const newThing = (d, kind = d.pick(KIND_IDS)) => { const k = KINDS[kind]; return { kind, color: d.pick(k.colors), pat: k.pat ? d.pick(['n', 'n', 's', 'd']) : 'n', face: d.r() < 0.5 ? 'R' : 'L' }; };

function cost(page, team, pairs) {
  let c = 0;
  const ms = team.map((t) => match(t.rule, page));
  ms.forEach((m, i) => { const n = m.filter((v) => v === true).length; c += Math.abs(n - team[i].n) * 2 + m.filter((v) => v === null).length; });
  for (let i = 0; i < page.things.length; i++) if (ms.filter((m) => m[i]).length > 1) c += 2;
  const kinds = {}; for (const t of page.things) kinds[t.kind] = (kinds[t.kind] ?? 0) + 1;
  let twice = 0; for (const n of Object.values(kinds)) { if (n === 2) twice++; if (n > 2) c += (n - 2) * 3; }
  c += Math.max(0, twice - pairs) * 2;
  const colors = {}; for (const t of page.things) colors[t.color] = (colors[t.color] ?? 0) + 1;
  const cap = team.some((t) => t.rule.k === 'major' || t.rule.k === 'color' || t.rule.k === 'or') ? 9 : 7;
  c += Math.max(0, Math.max(...Object.values(colors)) - cap);
  // 生き物のとなり：生き物どうしが並ぶと「どっちのとなり？」と迷うので、なるべく離す
  if (team.some((t) => t.rule.k === 'nextCat')) for (const row of page.rows) for (let i = 1; i < row.length; i++) if (KINDS[page.things[row[i]].kind].cat === 'animal' && KINDS[page.things[row[i - 1]].kind].cat === 'animal') c += 1;
  return c;
}

// 見えるまちがい vis と「全部で n」に合う、別の答えがあるか
export function otherAnswer(page, rule, vis, n, pool = null) {
  const truth = hits(rule, page).join();
  const max = Math.max(2, levelOf(rule));
  for (const h of pool ?? HYPOTHESES) {
    if (!pool && h.level > max) continue;
    const m = match(h, page);
    if (vis.some((i) => m[i] === false)) continue;
    const yes = m.filter((v) => v === true).length; const maybe = m.filter((v) => v === null).length;
    if (yes > n || yes + maybe < n) continue;
    if (hits(h, page).join() !== truth) return h;
  }
  return null;
}

const canTell = (tell, t) => { const k = KINDS[t.kind]; return tell === 'color' ? k.colors.length > 1 : tell === 'flip' ? FLIPS.has(t.kind) : tell === 'pat' ? k.pat : true; };
function changed(d, tell, t, page) {
  const k = KINDS[t.kind];
  switch (tell) {
    case 'color': return { ...t, color: d.pick(k.colors.filter((c) => c !== t.color)) };
    case 'gone': return { ...t, gone: 1 };
    case 'tilt': return { ...t, tilt: d.r() < 0.5 ? -24 : 24 };
    case 'swap': return newThing(d, d.pick(KIND_IDS.filter((id) => !page.things.some((x) => x.kind === id))));
    case 'flip': return { ...t, face: t.face === 'R' ? 'L' : 'R' };
    case 'size': return { ...t, size: d.r() < 0.5 ? 1.32 : 0.66 };
    case 'float': return { ...t, float: 1 };
    case 'pat': return { ...t, pat: d.pick(['n', 's', 'd'].filter((p) => p !== t.pat)) };
    default: return { ...t, part: 1 };
  }
}

// team：[{ id, rule, n, v, sig（この子のまちがい方を1つに決める） }]。hard はまちがい方の見つけにくさ（1〜3）
// t.pool：しっぽ帖にいる子の くせの中だけで、答えが1つに決まればよい（きゅうびの まね・しっぽを かくした子）
export const POOL = Object.values(CRITTERS).filter((c) => c.rule.k !== 'mimic').map((c) => c.rule);
export function makePage({ seed, scene, team, hard = 3, pairs = 0 }) {
  const sc = SCENES[scene];
  for (let round = 0; round < (team.length > 1 ? 6 : 40); round++) {
    const d = dice(mix(seed, round));
    const page = { scene, seed, rows: [], things: [], fakes: [] };
    sc.rows.forEach((r, ri) => { page.rows.push(r.xs.map((x, col) => { page.things.push({ ...newThing(d), row: ri, col }); return page.things.length - 1; })); });
    const allowPairs = team.some((t) => t.rule.k === 'pair') ? 99 : pairs;
    let c = cost(page, team, allowPairs);
    for (let step = 0; step < 1500 && c > 0; step++) {
      const i = d.int(page.things.length); const old = page.things[i];
      if (d.r() < 0.25) {
        const j = d.int(page.things.length); const o2 = page.things[j];
        page.things[i] = { ...o2, row: old.row, col: old.col }; page.things[j] = { ...old, row: o2.row, col: o2.col };
        const n = cost(page, team, allowPairs);
        if (n <= c) c = n; else { page.things[i] = old; page.things[j] = o2; }
      } else {
        // 同じ種類の2つを作りたい時は、今ある物の種類を写す
        const kind = allowPairs > 0 && d.r() < 0.3 ? d.pick(page.things).kind : undefined;
        page.things[i] = { ...newThing(d, kind), row: old.row, col: old.col };
        const n = cost(page, team, allowPairs);
        if (n <= c) c = n; else page.things[i] = old;
      }
    }
    if (c > 0) continue;
    const fakes = [];
    let ok = true;
    const sigs = [];
    for (const t of team) {
      const all = hits(t.rule, page);
      const tells = tellsFor(t.rule).filter((x) => TELLS[x].easy <= hard && (!t.tells || t.tells.includes(x)));
      let vis = null; let sig = null;
      for (let k = 0; k < 80 && !vis; k++) {
        const s = t.sig ? d.pick(tells.filter((x) => !sigs.includes(x))) : null;
        const l = d.shuffle(all.filter((i) => !s || canTell(s, page.things[i]))).slice(0, t.v);
        if (l.length < t.v) continue;
        if (!t.known && t.v < all.length && otherAnswer(page, t.rule, l, all.length, t.pool ? POOL : null)) continue;
        vis = l; sig = s;
      }
      if (!vis) { ok = false; break; }
      if (sig) sigs.push(sig);
      const used = {};
      for (const i of all) {
        const seen = vis.includes(i);
        let tell = null;
        if (seen) {
          const able = tells.filter((x) => canTell(x, page.things[i]));
          const least = Math.min(...able.map((x) => used[x] ?? 0));
          tell = t.tail ? 'tail' : sig ?? d.pick(able.filter((x) => (used[x] ?? 0) === least));
          used[tell] = (used[tell] ?? 0) + 1;
        }
        fakes.push({ i, who: t.id, vis: seen, tell, to: tell === 'tail' ? { ...page.things[i], tail: 1 } : tell ? changed(d, tell, page.things[i], page) : null });
      }
    }
    if (!ok) continue;
    page.fakes = d.shuffle(fakes);
    page.team = team.map((t) => ({ id: t.id, rule: t.rule, n: t.n, v: t.v, pool: !!t.pool, veil: !!t.veil, sig: page.fakes.find((f) => f.who === t.id && f.vis && t.sig)?.tell ?? null }));
    page.round = round;
    return page;
  }
  return null;
}
export const ruleOf = (id) => CRITTERS[id]?.rule;
// 右のページに見える物（化けた子が違って見せている分を入れかえる。つかまった子は、もとの物に戻る）
export const rightThings = (page, found = []) => page.things.map((t, i) => { const f = page.fakes.find((x) => x.i === i); return f?.to && !found.includes(i) ? { ...f.to, row: t.row, col: t.col } : t; });
