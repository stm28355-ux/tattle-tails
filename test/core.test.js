import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/core/game.js';

const open = (seed = 1, book = 1, save = G.newSave(seed)) => G.openBook(save, book);
const all = (s, n = 99) => G.pageNow(s).fakes.slice(0, n).reduce((a, f) => G.circle(a, f.i), s);
const real = (s) => G.pageNow(s).things.findIndex((x, i) => !G.pageNow(s).fakes.some((f) => f.i === i));

test('関数は save を書き換えず、新しい物を返す', () => {
  const s = open(); const copy = JSON.stringify(s);
  G.grab(all(s)); G.hint(s); G.circle(s, 0);
  assert.equal(JSON.stringify(s), copy);
});
test('同じ種なら同じ絵、種がちがえば ちがう絵', () => {
  assert.deepEqual(G.pageNow(open(7)), G.pageNow(open(7)));
  assert.notDeepEqual(G.pageNow(open(7)).things, G.pageNow(open(8)).things);
});
test('丸は つけたり消したりでき、ない物には つかない', () => {
  const s = open(); assert.deepEqual(G.circle(s, 3).run.pg.circles, [3]); assert.deepEqual(G.circle(G.circle(s, 3), 3).run.pg.circles, []); assert.equal(G.circle(s, 999), s);
});
test('1回で全部つかむと一発：点は ×1・×2・×4…の合計、本の倍率が1ふえ、しっぽがもらえる', () => {
  const s = open(); const n = G.pageNow(s).fakes.length; const r = G.grab(all(s));
  assert.equal(r.sum, G.batch(n)); assert.equal(r.one, true); assert.equal(r.save.run.mul, 2); assert.equal(G.tailCount(r.save), 1); assert.equal(r.save.run.pg.over, 'all');
  assert.equal(G.batch(4), 100 * (1 + 2 + 4 + 7));
});
test('とちゅうで はずれると、その回の点は0・ろうそくが1本消える・先につかんだ子は残る', () => {
  const s = open(); const x = real(s); const r = G.grab(G.circle(all(s, 2), x));
  assert.equal(r.broke, true); assert.equal(r.sum, 0); assert.equal(r.save.run.score, 0); assert.equal(r.save.run.candles, G.CANDLES - 1); assert.equal(r.save.run.pg.found.length, 2); assert.deepEqual(r.save.run.pg.wrong, [x]);
  assert.equal(G.grab(all(r.save)).one, false, '2回目でそろえても一発ではない');
});
test('ろうそくが全部消えると にげるが、くせは分かって 次へめくれる', () => {
  let s = open(); const page = G.pageNow(s); const no = page.things.flatMap((x, i) => (page.fakes.some((f) => f.i === i) ? [] : [i]));
  for (let i = 0; i < G.CANDLES; i++) s = G.grab(G.circle(s, no[i])).save;
  assert.equal(s.run.pg.over, 'out'); assert.equal(G.isTold(s, page.team[0].id), true); assert.equal(G.isKnown(s, page.team[0].id), false);
  s = G.turn(s); assert.equal(s.run.at, 1); assert.equal(s.run.candles, G.CANDLES);
});
test('ヒントを聞くと、その絵は一発にならない。2回聞いても同じ', () => {
  const s = G.hint(open()); assert.equal(G.hint(s), s); const r = G.grab(all(s)); assert.equal(r.one, false); assert.equal(r.save.run.mul, 1); assert.ok(r.sum > 0);
});
test('6まい読むと本が終わり、記録が残る。閉じると本だなへ', () => {
  let s = open(); for (let i = 0; i < G.PAGES; i++) { s = G.grab(all(s)).save; s = G.turn(s); }
  assert.equal(s.run.done, true); assert.equal(s.books[1].ones, G.PAGES); assert.equal(s.books[1].best, s.run.score); assert.equal(G.ribbonOf(6).id, 'y'); assert.equal(G.tailCount(s), 4); assert.equal(G.closeBook(s).run, null);
});
test('しっぽが足りない本は開かない。集めると開く', () => {
  const s = G.newSave(1); assert.equal(G.openBook(s, 3), s); assert.equal(G.isOpen(s, 1), true);
  const t = { ...s, tails: { cow: 1, hamster: 1, chipmunk: 1, cat: 1, tanuki: 1 } }; assert.equal(G.openBook(t, 3).run.book, 3);
});
test('1〜4の本だけで、どの本も開けられる（つまらない）', () => {
  for (const b of G.BOOKS) assert.ok(b.need <= 4 * (b.endless ? 6 : b.id - 1), b.name);
});
test('おわりのない本：ろうそくは引きつぎ、一発で1本もどる', () => {
  let s = { ...G.newSave(3), tails: Object.fromEntries(['cow', 'hamster', 'chipmunk', 'cat', 'tanuki', 'rabbit', 'bat', 'mole', 'mouse', 'sheep', 'peacock', 'penguin'].map((x) => [x, 1])) };
  s = G.openBook(s, 7); assert.equal(s.run.candles, G.ENDLESS_CANDLES); s = G.grab(G.circle(s, real(s))).save; assert.equal(s.run.candles, G.ENDLESS_CANDLES - 1);
  s = G.grab(all(s)).save; s = G.turn(s); assert.equal(s.run.candles, G.ENDLESS_CANDLES - 1); s = G.grab(all(s)).save; assert.equal(s.run.candles, G.ENDLESS_CANDLES);
});
test('今やること：見える数 → 見えない数 → つかもう、と進む', () => {
  let s = { ...G.newSave(1), tails: { cow: 1 } }; s = open(1, 1, s); s = { ...s, run: { ...s.run, at: 1 } }; s.run.spec = G.specFor(s, s.run);
  const page = G.pageNow(s); const vis = page.fakes.filter((f) => f.vis); const hid = page.fakes.filter((f) => !f.vis); assert.ok(hid.length > 0);
  assert.match(G.nextTask(s).text, new RegExp(`あと ${vis.length}$`)); s = vis.reduce((a, f) => G.circle(a, f.i), s); assert.match(G.nextTask(s).text, /見えない/); s = hid.reduce((a, f) => G.circle(a, f.i), s); assert.match(G.nextTask(s).text, /まとめて/); assert.match(G.nextTask(G.circle(s, real(s))).text, /多い/);
});
