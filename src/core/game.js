// 遊びの決まり（純粋な関数）。save（ずっと残る物）と run（いま読んでいる1冊）を受け取り、新しい物を返す。
// 数（点・ろうそく・開く条件）は、ここの表に1回だけ書く。
import { CRITTERS, CRITTER_IDS, TRAVELER, levelOf } from './habits.js';
import { SCENES } from './scenes.js';
import { makePage } from './page.js';
import { dice, mix } from './rng.js';

export const SAVE_VERSION = 1;
export const PTS = 100; // 1ぴきの元の点
// 1回でつかむ k ひきめの倍率：×1・2・4・7・11・16・22…（1つふえるごとに、上がり方もふえる）
export const chain = (k) => 1 + (k * (k - 1)) / 2;
export const batch = (n) => Array.from({ length: n }, (_, i) => PTS * chain(i + 1)).reduce((a, b) => a + b, 0);
export const CANDLES = 3;
export const ENDLESS_CANDLES = 5;
export const ENDLESS_MISS = 2; // おわりのない本は、1まいで2回はずれると にげる（のこりのろうそくで 次へ）
export const PAGES = 6;
export const BOOKS = [
  { id: 1, name: 'だいどころの本', scene: 'kitchen', need: 0 },
  { id: 2, name: 'もりの本', scene: 'garden', need: 0 },
  { id: 3, name: 'こどもべやの本', scene: 'nursery', need: 5 },
  { id: 4, name: 'みなとの本', scene: 'harbor', need: 8 },
  { id: 5, name: 'ことばの本', scene: 'library', need: 11 },
  { id: 6, name: 'まよなかの本', scene: 'festival', need: 14 },
  { id: 7, name: 'おわりのない本', scene: null, need: 12, endless: true },
];
export const bookOf = (id) => BOOKS.find((b) => b.id === id);
export const crittersOf = (book) => CRITTER_IDS.filter((id) => CRITTERS[id].book === book);

export const newSave = (seed = 1) => ({ v: SAVE_VERSION, seed, reads: 0, tails: {}, told: {}, books: {}, run: null });
export const tailCount = (save) => CRITTER_IDS.filter((id) => save.tails[id]).length;
export const isOpen = (save, book) => tailCount(save) >= bookOf(book).need;
export const isKnown = (save, id) => !!save.tails[id];
// 癖の答えを見たことがあるか（つかまえた・にげられた後に見せてもらった）
export const isTold = (save, id) => !!save.told[id];

// ---- 1まいの絵の中身を決める ----
const fixedN = (rule, scene) => { const r = SCENES[scene].rows; return rule.k === 'row' ? r.at(rule.c).xs.length : rule.k === 'ends' ? r.length * 2 : rule.k === 'idx' ? r.length : null; };
const LIMIT = { light: 6, sound: 5, plant: 6, ride: 6 };
const sizeOf = (rule, scene, want) => fixedN(rule, scene) ?? (rule.k === 'pair' ? Math.max(4, want - (want % 2)) : rule.k === 'cat' ? Math.min(want, LIMIT[rule.c] ?? 7) : want);

// veil：しっぽを かくした子。しっぽ帖の だれかなので、くせの見当は 24とおりの中から付ける
const member = (save, id, scene, want, hide, rule = CRITTERS[id].rule, veil = false) => {
  const known = isKnown(save, id);
  const n = sizeOf(rule, scene, want);
  if (veil) return { id, rule, n, v: Math.min(n - 1, 3), known: false, pool: true, veil: true };
  // 初めての子は、見えるまちがいを多く。見抜いた子は、会うほど見えるまちがいが減る
  const v = known ? Math.max(0, Math.min(n - 1, 3 - save.tails[id])) : Math.min(n, Math.max(levelOf(rule) >= 3 ? 4 : 3, n - hide));
  return { id, rule, n, v, known };
};

function mimicOf(save, d) {
  const ok = CRITTER_IDS.filter((id) => id !== 'kitsune' && CRITTERS[id].rule.k !== 'mimic' && (isKnown(save, id) || CRITTERS[id].book < 6));
  return CRITTERS[d.pick(ok)].rule;
}

const TRAVEL = [
  ...['r', 'b', 'y', 'g', 'w', 'p'].map((c) => ({ k: 'color', c })), ...['food', 'plant', 'animal', 'wear', 'vessel', 'light', 'ride'].map((c) => ({ k: 'cat', c })),
  { k: 'pat', c: 's' }, { k: 'pat', c: 'd' }, { k: 'round' }, { k: 'fly' }, { k: 'face', c: 'R' }, { k: 'face', c: 'L' }, { k: 'row', c: 1 }, { k: 'row', c: 2 }, { k: 'ends' }, { k: 'idx', c: 2 }, { k: 'idx', c: 4 },
  ...['r', 'b', 'y', 'g'].map((c) => ({ k: 'nextColor', c })), ...['food', 'wear', 'vessel'].map((c) => ({ k: 'nextCat', c })), { k: 'pair' }, { k: 'same' }, { k: 'kana', c: 'く' }, { k: 'kana', c: 'は' }, { k: 'kana', c: 'ち' },
];

// いっしょに出られない組（当てはまる物がどうしても重なる。tools/pairs.mjs で測った）
const APART = [['chipmunk', 'rabbit'], ['cow', 'chameleon'], ['tanuki', 'rabbit'], ['hamster', 'bear'], ['bat', 'sheep'], ['monkey', 'croc'], ['rabbit', 'parrot'], ['mole', 'mouse'], ['mole', 'sheep'], ['bat', 'mouse'], ['chameleon', 'hedgehog'], ['hamster', 'chameleon']];
const apart = (ids) => APART.some(([a, b]) => ids.includes(a) && ids.includes(b));

// この本の at まいめの絵の作り方（種・場所・化ける子）
export function specFor(save, run) {
  const b = bookOf(run.book);
  for (let t = 0; t < 40; t++) {
    const d = dice(mix(run.seed, run.at, t, 77));
    const seed = mix(run.seed, run.at, t);
    let scene = b.scene; let team; let hard = 3; let pairs = 0;
    if (b.endless) {
      scene = d.pick(Object.keys(SCENES));
      const met = d.shuffle(CRITTER_IDS.filter((id) => isKnown(save, id) && id !== 'kitsune'));
      const n = 4 + Math.min(2, Math.floor(run.at / 4));
      const traveler = run.at % 3 === 2 || !met.length;
      if (traveler) {
        const rule = d.pick(TRAVEL);
        const size = sizeOf(rule, scene, 6);
        team = [{ id: TRAVELER, rule, n: size, v: Math.min(size, 3 + (levelOf(rule) >= 3 ? 1 : 0)), known: false }];
        if (run.at >= 5 && met.length) team.push(member(save, met[0], scene, n, 9, undefined, run.at >= 11));
      } else {
        // 進むほど：1しゅるい → 2しゅるい → しっぽを かくす → 3しゅるい
        const ids = met.slice(0, run.at < 2 ? 1 : run.at >= 12 && run.at % 3 === 1 ? 3 : 2); if (apart(ids)) continue;
        team = ids.map((id, i) => member(save, id, scene, ids.length > 2 ? 4 : n, 9, undefined, run.at >= 9 || (run.at >= 3 && i === 0)));
      }
      pairs = 1;
    } else if (run.at < 4) {
      const id = run.order[run.at];
      const c = CRITTERS[id];
      const first = !isKnown(save, id);
      const rule = c.rule.k === 'mimic' ? mimicOf(save, d) : c.rule;
      const nth = crittersOf(b.id).indexOf(id);
      const want = b.id === 1 && first ? [4, 5, 6, 6][nth] : 6;
      const hide = b.id === 1 ? [0, 1, 2, 2][nth] : b.id === 2 ? 2 : 3;
      const m = member(save, id, scene, want, hide, rule, c.rule.k !== 'mimic' && save.tails[id] >= 2);
      if (c.rule.k === 'mimic') { m.known = false; m.pool = true; m.v = Math.max(m.v, 3); }
      if (b.id === 1 && nth === 0 && first) m.tail = true;
      team = [m];
      hard = b.id === 1 && first ? (nth < 2 ? 1 : 2) : 3;
      pairs = b.id >= 3 ? 1 : 0;
    } else {
      const mine = d.shuffle(crittersOf(b.id).filter((id) => id !== 'kitsune')).sort((x, y) => (isKnown(save, y) ? 1 : 0) - (isKnown(save, x) ? 1 : 0));
      const old = d.shuffle(CRITTER_IDS.filter((id) => isKnown(save, id) && CRITTERS[id].book !== b.id && id !== 'kitsune'));
      const ids = run.at === 4 ? [mine[0], old[0] ?? mine[1]] : [mine[1], old[1] ?? mine[2], ...(b.id >= 4 && old[2] ? [old[2]] : [])];
      if (apart(ids)) continue;
      team = ids.map((id, i) => member(save, id, scene, ids.length > 2 ? 4 : 5, 2, undefined, i > 0 && save.books[b.id] && save.tails[id] >= 2)); // 2回目からは、知っている子が しっぽを かくす
      pairs = 1;
    }
    if (team.length > 1) team = team.map((m) => ({ ...m, sig: true }));
    const spec = { seed, scene, team, hard, pairs };
    if (pageOf(spec)) return spec;
  }
  return null;
}

const cache = new Map();
export function pageOf(spec) {
  const key = JSON.stringify(spec);
  if (!cache.has(key)) {
    if (cache.size > 30) cache.clear();
    cache.set(key, makePage(spec));
  }
  return cache.get(key);
}

// ---- 1冊を読む ----
const freshPage = () => ({ circles: [], found: [], wrong: [], grabs: 0, over: null, pts: 0, one: false, hint: false });
export function openBook(save, book, seed = mix(save.seed, save.reads, book)) {
  if (!isOpen(save, book)) return save;
  const b = bookOf(book);
  const d = dice(mix(seed, 5));
  const ids = b.endless ? [] : crittersOf(book);
  // 初めて読む時は、決まった順。2回目からは、まだ見抜いていない子を先に
  const order = ids.every((id) => isKnown(save, id)) ? d.shuffle(ids) : [...ids.filter((id) => !isKnown(save, id)), ...d.shuffle(ids.filter((id) => isKnown(save, id)))];
  const run = { book, seed, at: 0, order, score: 0, mul: 1, ones: 0, best: 0, candles: b.endless ? ENDLESS_CANDLES : CANDLES, met: [], fresh: [], done: false, pg: freshPage() };
  run.spec = specFor(save, run);
  return { ...save, reads: save.reads + 1, run };
}
export const pageNow = (save) => pageOf(save.run.spec);
export const isOver = (save) => !save.run || save.run.done;

// 丸をつける・消す
export function circle(save, i) {
  const { run } = save;
  if (!run || run.done || run.pg.over || run.pg.found.includes(i) || run.pg.wrong.includes(i) || !pageNow(save).things[i]) return save;
  const on = run.pg.circles.includes(i);
  return { ...save, run: { ...run, pg: { ...run.pg, circles: on ? run.pg.circles.filter((x) => x !== i) : [...run.pg.circles, i] } } };
}
// いまの丸が全部あたりなら何点か・残りの全部を1回でつかむと何点か
export const preview = (save) => batch(save.run.pg.circles.length) * save.run.mul;
export const previewAll = (save) => batch(leftOf(save).reduce((a, x) => a + x.seen + x.hidden, 0)) * save.run.mul;

// ヒント：どこを見ればよいかを1行で。聞くと、このページは一発にならない
const LOOK = {
  color: '色を 見てごらん', cat: '何に つかう物か、考えてごらん', round: 'かたちを 見てごらん', pat: 'もようを 見てごらん', row: 'どこに あるか、場所を 見てごらん', ends: 'どこに あるか、場所を 見てごらん', idx: 'どこに あるか、場所を 見てごらん',
  nextCat: 'その となりを 見てごらん', nextColor: 'その となりを 見てごらん', same: 'その となりと くらべてごらん', sand: '右どなりと 左どなりを 見てごらん', lonely: '同じ だんの 色を くらべてごらん', pair: 'もう1つ ないか、さがしてごらん',
  fly: 'もし うごいたら、どう うごくかな', face: 'どっちを むいているかな', kana: '名まえを 声に出してごらん', kata: '名まえを 字で 書いてごらん', major: 'ぜんぶの 色を かぞえてごらん', or: 'すきな物が 二つ あるみたい',
};
export const hintText = (save) => pageNow(save).team.map((t) => (t.id === 'kitsune' ? 'だれかの まねを している。しっぽ帖を 見てごらん' : LOOK[t.rule.k])).join('／');
export const hint = (save) => (!save.run || save.run.done || save.run.pg.over || save.run.pg.hint ? save : { ...save, run: { ...save.run, pg: { ...save.run.pg, hint: true } } });

// つかむ：丸をつけた順に正体が出る。はずれたら、そこで止まり、この回の点は無くなる
export function grab(save) {
  const { run } = save;
  if (!run || run.done || run.pg.over || !run.pg.circles.length) return { save, ev: [], sum: 0, broke: false };
  const page = pageNow(save);
  const ev = [];
  let sum = 0; let broke = false;
  const pg = { ...run.pg, found: [...run.pg.found], wrong: [...run.pg.wrong], grabs: run.pg.grabs + 1 };
  let left = [...pg.circles];
  for (const [k, i] of pg.circles.entries()) {
    left = left.filter((x) => x !== i);
    const f = page.fakes.find((x) => x.i === i);
    if (!f) { ev.push({ i, ok: false, k: k + 1 }); pg.wrong.push(i); broke = true; break; }
    const pts = PTS * chain(k + 1) * run.mul;
    sum += pts; pg.found.push(i);
    ev.push({ i, ok: true, k: k + 1, x: chain(k + 1), who: f.who, vis: f.vis, pts });
  }
  pg.circles = left;
  if (broke) sum = 0;
  const r = { ...run, pg, score: run.score + sum, best: Math.max(run.best, sum), candles: run.candles - (broke ? 1 : 0), mul: broke ? Math.max(1, run.mul - 1) : run.mul };
  pg.pts = run.pg.pts + sum;
  let { tails, told } = save;
  const all = pg.found.length === page.fakes.length;
  if (all) {
    pg.over = 'all';
    pg.one = pg.grabs === 1 && !pg.hint;
    if (pg.one) { r.mul += 1; r.ones += 1; if (bookOf(run.book).endless) r.candles = Math.min(ENDLESS_CANDLES, r.candles + 1); }
  } else if (r.candles <= 0 || (bookOf(run.book).endless && pg.wrong.length >= ENDLESS_MISS)) pg.over = 'out';
  if (pg.over) {
    // しっぽは、その子を全部つかんだ時にもらえる
    for (const t of page.team) if (page.fakes.filter((f) => f.who === t.id).every((f) => pg.found.includes(f.i))) {
      r.met = [...r.met, t.id];
      if (CRITTERS[t.id]) { if (!tails[t.id]) r.fresh = [...r.fresh, t.id]; tails = { ...tails, [t.id]: (tails[t.id] ?? 0) + 1 }; }
    }
    for (const t of page.team) if (CRITTERS[t.id]) told = { ...told, [t.id]: 1 };
  }
  return { save: { ...save, tails, told, run: r }, ev, sum, broke, one: pg.one, over: pg.over };
}

// この絵で本が終わるか
export const isLast = ({ run }) => (bookOf(run.book).endless ? run.candles <= 0 : run.at + 1 >= PAGES);

// めくる：次の絵へ。終わりなら本をとじる
export function turn(save) {
  const { run } = save;
  if (!run || run.done || !run.pg.over) return save;
  const b = bookOf(run.book);
  const end = isLast(save);
  if (end) {
    const old = save.books[run.book] ?? { reads: 0, best: 0, ones: 0, far: 0 };
    const now = { reads: old.reads + 1, best: Math.max(old.best, run.score), ones: Math.max(old.ones, run.ones), far: Math.max(old.far, run.at + (run.pg.over === 'all' ? 1 : 0)) };
    return { ...save, books: { ...save.books, [run.book]: now }, run: { ...run, done: true, wasBest: old.best } };
  }
  const r = { ...run, at: run.at + 1, candles: b.endless ? run.candles : CANDLES, pg: freshPage() };
  r.spec = specFor(save, r);
  return { ...save, run: r };
}
export const closeBook = (save) => ({ ...save, run: null });

// 本のリボン：一発でつかんだページの数で決まる
export const RIBBONS = [{ at: 1, name: '白いリボン', id: 'w' }, { at: 3, name: '青いリボン', id: 'b' }, { at: 5, name: '赤いリボン', id: 'r' }, { at: 6, name: '金のリボン', id: 'y' }];
export const ribbonOf = (ones) => RIBBONS.filter((r) => ones >= r.at).at(-1) ?? null;

// いまのページで、残りの数（見える・見えない）を子ごとに出す
export function leftOf(save) {
  const page = pageNow(save); const { found } = save.run.pg;
  return page.team.map((t) => { const l = page.fakes.filter((f) => f.who === t.id); return { ...t, all: l.length, got: l.filter((f) => found.includes(f.i)).length, seen: l.filter((f) => f.vis && !found.includes(f.i)).length, hidden: l.filter((f) => !f.vis && !found.includes(f.i)).length }; });
}
// 「今やること」：右のページの下の文
export function nextTask(save) {
  const { run } = save;
  if (!run) return { text: '本を えらぼう', left: 0 };
  if (run.done) return { text: 'おしまい', left: 0 };
  const l = leftOf(save); const seen = l.reduce((a, x) => a + x.seen, 0); const hidden = l.reduce((a, x) => a + x.hidden, 0);
  const n = run.pg.circles.length;
  if (run.pg.over === 'all') return { text: 'みんな つかまえた！', left: 0 };
  if (run.pg.over === 'out') return { text: 'にげられちゃった……', left: seen + hidden };
  if (n === seen + hidden) return { text: '数が そろった。まとめて つかもう！', left: 0 };
  if (n > seen + hidden) return { text: `丸が ${n - seen - hidden}こ 多い。あやしくない丸を 消そう`, left: 0 };
  if (n < seen) return { text: `左と ちがう所に 丸を つけよう。見えるのは あと ${seen - n}`, left: seen - n };
  return { text: `あと ${seen + hidden - n}ひきは ちがいが 見えない。同じ なかまを さがそう`, left: seen + hidden - n };
}
// 左のページの下の文：この絵に だれが 何びき いるか
export function story(save) {
  const { run } = save; const page = pageNow(save); const all = page.fakes.length; const hidden = page.fakes.filter((f) => !f.vis).length;
  if (run.pg.over) return `${run.pg.over === 'all' ? 'みんな つかまえた！' : 'にげられちゃった。'}光っているのが ばけていた 物`;
  if (run.pg.hint) return `ヒント：${hintText(save)}`;
  if (!hidden) return `左が もとの絵。右の絵には、だれか ${all}ひき ばけている`;
  if (tailCount(save) < 3 && page.team.length === 1) return `${all}ひきとも 同じ なかま。どんな 物に ばけている？`;
  if (page.team.some((t) => t.veil)) return page.team.length > 1 ? `${page.team.length}しゅるいで ${all}ひき。しっぽを かくしている子は、しっぽ帖の だれか` : `${all}ひき ばけて、しっぽを かくしている。しっぽ帖の だれかな？`;
  if (page.team.length > 1) return `しっぽは ${page.team.length}しゅるい。ばける物も、ちがい方も、しっぽごとに 決まっている`;
  return `だれかが ${all}ひき ばけている。だれの しっぽかな？`;
}
