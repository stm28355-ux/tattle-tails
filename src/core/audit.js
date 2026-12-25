// 見せる物の総点検（手順22）。問題の一覧を返す。test/audit.test.js が「空であること」を見張る。
// 種で作る絵は、本ごとに数を区切って作り、答えが1つに決まるか・数が合うか・違いが本当に違うかを見る。
import { BOOKS, PAGES, crittersOf, hintText, newSave, openBook, specFor, pageOf } from './game.js';
import { CRITTERS, CRITTER_IDS, TELLS, hits, levelOf, sayRule } from './habits.js';
import { KINDS, COLORS } from './things.js';
import { SCENES } from './scenes.js';
import { POOL, otherAnswer, rightThings } from './page.js';
import { mix } from './rng.js';

export function auditTables() {
  const out = [];
  for (const l of [KINDS, CRITTERS]) { const names = new Set(); for (const [id, x] of Object.entries(l)) { if (!x.name) out.push(`${id}：名前がない`); if (names.has(x.name)) out.push(`${x.name}：同じ名前が2つある`); names.add(x.name); } }
  for (const [id, k] of Object.entries(KINDS)) for (const c of k.colors) if (!COLORS[c]) out.push(`${id}：ない色 ${c}`);
  for (const id of CRITTER_IDS) { const c = CRITTERS[id]; if (!c.say || !c.why) out.push(`${c.name}：文がない`); if (c.rule.k !== 'mimic' && !sayRule(c.rule)) out.push(`${c.name}：くせを文にできない`); }
  for (const b of BOOKS) if (!b.endless) { if (crittersOf(b.id).length !== 4) out.push(`${b.name}：4ひきでない`); if (!SCENES[b.scene]) out.push(`${b.name}：背景がない`); }
  return out;
}

// 1まいの絵の点検。known は、くせを知っている子（見える分だけでは決まらなくてよい）
export function auditPage(page, name = '') {
  const out = []; const say = (t) => out.push(`${name}：${t}`);
  const used = page.fakes.map((f) => f.i); if (new Set(used).size !== used.length) say('1つの物に2ひきが ばけている');
  const right = rightThings(page);
  for (const t of page.team) {
    const mine = page.fakes.filter((f) => f.who === t.id); const truth = hits(t.rule, page);
    if (truth.length !== t.n || mine.length !== t.n || mine.some((f) => !truth.includes(f.i))) say(`${t.id} の数が合わない（${mine.length}・${truth.length}・${t.n}）`);
    const vis = mine.filter((f) => f.vis); if (vis.length !== t.v) say(`${t.id} の見える数が合わない`);
    for (const f of vis) { if (f.tell !== 'tail' && !TELLS[f.tell]) say(`ない ちがい方 ${f.tell}`); if (JSON.stringify(right[f.i]) === JSON.stringify(page.things[f.i])) say('見えるはずの ちがいが 同じ絵'); }
    for (const f of mine) if (!f.vis && JSON.stringify(right[f.i]) !== JSON.stringify(page.things[f.i])) say('見えないはずの子に ちがいがある');
    if (!t.known && t.v < t.n) { const o = otherAnswer(page, t.rule, vis.map((f) => f.i), t.n, t.pool ? POOL : null); if (o) say(`${t.id}：別の答え ${o.k}${o.c ?? ''}（本当は 考えやすさ ${levelOf(t.rule)}）`); }
  }
  for (let i = 0; i < page.things.length; i++) if (!used.includes(i) && JSON.stringify(right[i]) !== JSON.stringify(page.things[i])) say('ばけていない物が ちがう');
  return out;
}

// 本を seeds 冊ずつ作って点検する。past は、何びき見抜いた後か
export function auditBooks(seeds = 3, books = BOOKS.map((b) => b.id)) {
  const out = []; let pages = 0;
  for (const id of books) for (let s = 0; s < seeds; s++) for (const past of [0, 1, 4]) {
    const known = CRITTER_IDS.filter((x) => CRITTERS[x].book < id || past > 0); const tails = Object.fromEntries(known.map((x) => [x, Math.max(1, past)]));
    // 開く条件をみたすように、前の本の子は全部見抜いたことにする
    let save = { ...newSave(s * 7 + past), tails: id <= 2 && !past ? {} : tails }; if (past) save.books = { [id]: { reads: 1, best: 0, ones: 0, far: 0 } }; save = openBook(save, id, mix(s, id, past)); if (!save.run) { out.push(`本${id} が開かない`); continue; }
    for (let at = 0; at < (BOOKS[id - 1].endless ? 15 : PAGES); at++) {
      const run = { ...save.run, at }; const spec = specFor({ ...save, run }, run); if (!spec) { out.push(`本${id} 種${s} ${at + 1}まいめ：作れない`); continue; }
      const page = pageOf(spec); pages++; page.team.forEach((t, i) => { t.known = spec.team[i].known; });
      out.push(...auditPage(page, `本${id} 種${s} ${at + 1}まいめ`)); if (!hintText({ ...save, run: { ...run, spec } }) || /undefined/.test(hintText({ ...save, run: { ...run, spec } }))) out.push(`本${id}：ヒントの文がない`);
    }
  }
  return { out, pages };
}
