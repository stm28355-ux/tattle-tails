// 癖（何に化けるか）の決まりと、化ける子24ぴきの表。
// match(rule, page) は物ごとに true / false / null（あいまい）を返す純粋な関数。見るのは左のページ（もとの絵）だけ。
import { CATS, COLORS, KINDS, PATS, headKana, isKata } from './things.js';

const near = (page, i) => { const t = page.things[i]; const row = page.rows[t.row]; return [row[t.col - 1], row[t.col + 1]].filter((x) => x !== undefined).map((j) => page.things[j]); };
const isCat = (t, c) => { const k = KINDS[t.kind]; return k.amb.includes(c) ? null : k.cat === c; };
const anyOf = (l) => (l.includes(true) ? true : l.includes(null) ? null : false);
const allOf = (l) => (l.includes(false) ? false : l.includes(null) ? null : true);
const not = (v) => (v === null ? null : !v);

const RULES = {
  color: (r) => (t) => t.color === r.c,
  cat: (r) => (t) => isCat(t, r.c),
  round: () => (t) => KINDS[t.kind].round,
  fly: () => (t) => KINDS[t.kind].fly,
  pat: (r) => (t) => { const k = KINDS[t.kind]; return k.pat ? t.pat === r.c : k.fix === null ? null : k.fix === r.c; },
  face: (r) => (t) => (KINDS[t.kind].dir ? t.face === r.c : KINDS[t.kind].dir),
  row: (r, page) => (t) => t.row === (r.c < 0 ? page.rows.length + r.c : r.c),
  ends: (r, page) => (t) => t.col === 0 || t.col === page.rows[t.row].length - 1,
  left: () => (t) => t.col === 0,
  right: (r, page) => (t) => t.col === page.rows[t.row].length - 1,
  idx: (r) => (t) => t.col === r.c - 1,
  ridx: (r, page) => (t) => t.col === page.rows[t.row].length - r.c,
  nextCat: (r, page) => (t, i) => anyOf(near(page, i).map((x) => isCat(x, r.c))),
  nextColor: (r, page) => (t, i) => near(page, i).some((x) => x.color === r.c),
  same: (r, page) => (t, i) => near(page, i).some((x) => x.color === t.color),
  sand: (r, page) => (t, i) => { const n = near(page, i); return n.length === 2 && n[0].color === n[1].color; },
  lonely: (r, page) => (t, i) => !page.rows[t.row].some((j) => j !== i && page.things[j].color === t.color),
  pair: (r, page) => (t, i) => page.things.some((x, j) => j !== i && x.kind === t.kind),
  major: (r, page) => { const n = {}; for (const t of page.things) n[t.color] = (n[t.color] ?? 0) + 1; const l = Object.entries(n).sort((a, b) => b[1] - a[1]); const ok = l.length < 2 || l[0][1] - l[1][1] >= 2; return (t) => (ok ? t.color === l[0][0] : null); },
  kana: (r) => (t) => headKana(KINDS[t.kind].name) === r.c,
  kata: () => (t) => isKata(KINDS[t.kind].name),
  bou: () => (t) => KINDS[t.kind].name.includes('ー'),
  len: (r) => (t) => KINDS[t.kind].name.length === r.c,
  or: (r) => (t) => anyOf([t.color === r.c, isCat(t, r.d)]),
  and: (r) => (t) => allOf([t.color === r.c, isCat(t, r.d)]),
  but: (r) => (t) => allOf([not(t.color === r.c), isCat(t, r.d)]),
};
export function match(rule, page) {
  const f = RULES[rule.k](rule, page);
  return page.things.map((t, i) => f(t, i));
}
export const hits = (rule, page) => match(rule, page).flatMap((v, i) => (v ? [i] : []));

// 考えの一覧（人が思いつきそうな決まり）。level が小さいほど思いつきやすい。
// ページを作る時、本当の癖と同じか、それより思いつきやすい考えで「合ってしまう別の答え」が残らないようにする（R4）
const H = [];
const add = (level, k, c, d) => H.push({ level, k, c, d });
for (const c of Object.keys(COLORS)) { add(1, 'color', c); add(2, 'nextColor', c); }
for (const c of Object.keys(CATS)) if (c !== 'misc') { add(1, 'cat', c); add(2, 'nextCat', c); }
for (const c of Object.keys(PATS)) add(1, 'pat', c);
add(1, 'round'); add(2, 'fly'); add(2, 'face', 'R'); add(2, 'face', 'L');
for (const c of [0, 1, 2, 3]) add(1, 'row', c);
add(2, 'ends'); add(2, 'left'); add(2, 'right');
for (const c of [2, 3, 4, 5]) { add(2, 'idx', c); add(3, 'ridx', c); }
add(2, 'same'); add(2, 'pair'); add(2, 'major'); add(3, 'sand'); add(3, 'lonely');
for (const c of new Set(Object.values(KINDS).map((k) => headKana(k.name)))) add(3, 'kana', c);
add(3, 'kata'); add(3, 'bou'); for (const c of [2, 3, 4]) add(3, 'len', c);
for (const c of Object.keys(COLORS)) for (const d of Object.keys(CATS)) if (d !== 'misc') { add(4, 'or', c, d); add(4, 'and', c, d); add(4, 'but', c, d); }
export const HYPOTHESES = H;
export const levelOf = (rule) => H.find((h) => h.k === rule.k && h.c === (rule.k === 'row' && rule.c < 0 ? 3 : rule.c) && h.d === rule.d)?.level ?? 3;

// まちがい方（右のページで、どこが違って見えるか）
export const TELLS = {
  color: { name: '色', easy: 1 }, gone: { name: 'いない', easy: 1 }, tilt: { name: 'かたむき', easy: 1 }, swap: { name: '別の物', easy: 1 },
  flip: { name: '左右さかさ', easy: 2 }, size: { name: '大きさ', easy: 2 }, float: { name: 'ういている', easy: 2 }, pat: { name: 'もよう', easy: 2 }, part: { name: '足りない所', easy: 3 },
};
// 癖の見分けをじゃまするまちがい方は使わない（赤い物に化ける子が、色をまちがえると、左右どちらの色かで迷う）
const CLASH = {
  color: ['color', 'swap'], or: ['color', 'swap'], major: ['color', 'swap'], same: ['color', 'swap'], sand: ['color', 'swap'], lonely: ['color', 'swap'], and: ['color', 'swap'],
  cat: ['swap'], round: ['swap', 'size'], fly: ['swap', 'float'], pat: ['swap', 'pat'], face: ['swap', 'flip'], pair: ['swap', 'part'], nextCat: ['swap'], nextColor: ['swap'],
  kana: ['swap'], kata: ['swap'], bou: ['swap'], len: ['swap'],
};
export const tellsFor = (rule) => Object.keys(TELLS).filter((t) => !(CLASH[rule.k] ?? []).includes(t));

// 化ける子。book は本の番号、rule は癖。say は見抜いた後に出す1文（癖）、why はその子らしいわけ
export const CRITTERS = {
  cow: { name: 'うし', book: 1, rule: { k: 'color', c: 'r' }, say: '赤い物に ばける', why: '赤を見ると、もう がまんできない。' },
  hamster: { name: 'ハムスター', book: 1, rule: { k: 'cat', c: 'food' }, say: '食べ物に ばける', why: 'ほおぶくろは、いつも いっぱい。' },
  chipmunk: { name: 'しまりす', book: 1, rule: { k: 'pat', c: 's' }, say: 'しまもようの物に ばける', why: 'せなかと おそろいが うれしい。' },
  cat: { name: 'ねこ', book: 1, rule: { k: 'cat', c: 'vessel' }, say: '入れ物に ばける', why: 'はいれる物には、はいりたい。' },
  tanuki: { name: 'たぬき', book: 2, rule: { k: 'round' }, say: 'まるい物に ばける', why: 'おなかの まるさには じしんが ある。' },
  rabbit: { name: 'うさぎ', book: 2, rule: { k: 'cat', c: 'plant' }, say: '花と草に ばける', why: 'つまみぐいも できて いちどに 二つ おいしい。' },
  bat: { name: 'コウモリ', book: 2, rule: { k: 'row', c: 0 }, say: 'ぶらさがっている物に ばける', why: 'さかさまの ほうが おちつく。' },
  mole: { name: 'もぐら', book: 2, rule: { k: 'row', c: -1 }, say: 'いちばん下の物に ばける', why: '土に ちかい所が すき。' },
  mouse: { name: 'ねずみ', book: 3, rule: { k: 'ends' }, say: 'だんの 両はしに ばける', why: 'すみっこを はしるのが くせ。' },
  sheep: { name: 'ひつじ', book: 3, rule: { k: 'idx', c: 3 }, say: '左から 3つめに ばける', why: 'ひつじが いっぴき、にひき、さんびき……。' },
  peacock: { name: 'くじゃく', book: 3, rule: { k: 'cat', c: 'wear' }, say: '身につける物に ばける', why: 'おしゃれの ことなら まけない。' },
  penguin: { name: 'ペンギン', book: 3, rule: { k: 'fly' }, say: '空をとぶ物に ばける', why: 'いちど とんで みたかった。' },
  otter: { name: 'かわうそ', book: 4, rule: { k: 'pair' }, say: '2つある物に ばける', why: 'はぐれないように、いつも いっしょ。' },
  dog: { name: 'いぬ', book: 4, rule: { k: 'nextCat', c: 'animal' }, say: '生き物の となりに ばける', why: 'だれかの となりが いちばん いい。' },
  crow: { name: 'からす', book: 4, rule: { k: 'cat', c: 'light' }, say: 'あかりに ばける', why: 'ひかる物には 目が ない。' },
  horse: { name: 'うま', book: 4, rule: { k: 'face', c: 'R' }, say: '右をむいた物に ばける', why: 'ゴールは、いつも 右に ある。' },
  kangaroo: { name: 'カンガルー', book: 5, rule: { k: 'kana', c: 'か' }, say: '「か」ではじまる物に ばける', why: 'じぶんの 名まえが だいすき。' },
  parrot: { name: 'オウム', book: 5, rule: { k: 'kata' }, say: 'カタカナの物に ばける', why: 'よその国の ことばも おてのもの。' },
  chameleon: { name: 'カメレオン', book: 5, rule: { k: 'major' }, say: 'いちばん多い色に ばける', why: 'まわりの色に あわせるのが しごと。' },
  monkey: { name: 'さる', book: 5, rule: { k: 'same' }, say: 'となりと 同じ色の物に ばける', why: 'さるまね、というくらいだからね。' },
  hedgehog: { name: 'ハリネズミ', book: 6, rule: { k: 'lonely' }, say: 'だんで ひとりだけの色に ばける', why: 'ちくちくするから、ひとりが きらく。' },
  croc: { name: 'ワニ', book: 6, rule: { k: 'sand' }, say: '同じ色に はさまれた物に ばける', why: 'はさむのも はさまれるのも すき。' },
  bear: { name: 'くま', book: 6, rule: { k: 'or', c: 'y', d: 'food' }, say: '食べ物と 黄色い物に ばける', why: 'はちみつに 見える物は、ぜんぶ。' },
  kitsune: { name: 'きゅうび', book: 6, rule: { k: 'mimic' }, say: 'ほかの子の くせを まねる', why: '9本の しっぽで、9とおりに ばける。' },
};
export const CRITTER_IDS = Object.keys(CRITTERS);
export const TRAVELER = 'traveler'; // おわりのない本に出る、毎回ちがう癖の子

// 決まりを1文にする（旅の子・きゅうびの答えあわせに使う）
export function sayRule(r) {
  const C = COLORS[r.c]?.adj; const K = CATS[r.c];
  switch (r.k) {
    case 'color': return `${C}物に ばける`;
    case 'cat': return `${K}に ばける`;
    case 'pat': return `${PATS[r.c]}もようの物に ばける`;
    case 'round': return 'まるい物に ばける';
    case 'fly': return '空をとぶ物に ばける';
    case 'face': return `${r.c === 'R' ? '右' : '左'}をむいた物に ばける`;
    case 'row': return r.c === 0 ? 'ぶらさがっている物に ばける' : r.c === -1 || r.c === 3 ? 'いちばん下の物に ばける' : `上から ${r.c + 1}だんめに ばける`;
    case 'ends': return 'だんの 両はしに ばける';
    case 'idx': return `左から ${r.c}つめに ばける`;
    case 'nextCat': return `${K}の となりに ばける`;
    case 'nextColor': return `${C}物の となりに ばける`;
    case 'same': return 'となりと 同じ色の物に ばける';
    case 'pair': return '2つある物に ばける';
    case 'major': return 'いちばん多い色に ばける';
    case 'kana': return `「${r.c}」ではじまる物に ばける`;
    case 'kata': return 'カタカナの物に ばける';
    case 'sand': return '同じ色に はさまれた物に ばける';
    case 'lonely': return 'だんで ひとりだけの色に ばける';
    case 'or': return `${CATS[r.d]}と ${C}物に ばける`;
    default: return '';
  }
}
