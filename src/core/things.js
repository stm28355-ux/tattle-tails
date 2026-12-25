// 絵の中の物の表。癖（habits.js）が見る性質は、全部ここに1回だけ書く。
// round・fly・dir・cat は、はっきり言えない物を null（あいまい）にし、その癖のページには出さない（人が見て迷わないように）。
export const COLORS = {
  r: { name: '赤', adj: '赤い' }, b: { name: '青', adj: '青い' }, y: { name: '黄色', adj: '黄色い' }, g: { name: '緑', adj: '緑の' },
  w: { name: '白', adj: '白い' }, p: { name: '紫', adj: '紫の' }, t: { name: '茶色', adj: '茶色い' },
};
export const CATS = {
  food: '食べ物', plant: '花と草', animal: '生き物', wear: '身につける物', vessel: '入れ物', sound: '音の鳴る物', light: 'あかり', ride: '乗り物', misc: '',
};
export const PATS = { s: 'しま', d: '水玉' };

const ANY = 'rbygwp';
// id: [名前, 区分, 色, { round, fly, dir, pat（つけられる）, fix（決まった柄）, amb（あいまいな区分）}]
const T = {
  apple: ['りんご', 'food', 'rgy', { round: 1 }],
  donut: ['ドーナツ', 'food', 'rwpt', { round: 1 }],
  cookie: ['クッキー', 'food', 't', { round: 1 }],
  cake: ['ケーキ', 'food', 'wrpt', {}],
  onigiri: ['おにぎり', 'food', 'w', {}],
  berry: ['いちご', 'food', 'r', { fix: null }],
  cheese: ['チーズ', 'food', 'y', { fix: null }],
  ice: ['アイス', 'food', 'rbgwpy', { round: null }],
  candy: ['あめ', 'food', 'rbgyp', { round: null, fix: null }],
  egg: ['たまご', 'food', 'w', { round: null }],
  bread: ['パン', 'food', 't', {}],
  banana: ['バナナ', 'food', 'y', { dir: null }],
  grape: ['ぶどう', 'food', 'pg', { round: null }],
  melon: ['すいか', 'food', 'g', { round: 1, fix: 's' }],
  pudding: ['プリン', 'food', 'y', {}],
  tulip: ['チューリップ', 'plant', 'rypw', {}],
  sunflower: ['ひまわり', 'plant', 'y', { round: null }],
  cactus: ['サボテン', 'plant', 'g', { fix: null }],
  clover: ['クローバー', 'plant', 'g', { fix: null }],
  rose: ['ばら', 'plant', 'rwpy', { round: null }],
  asagao: ['あさがお', 'plant', 'bp', { round: null, fix: null }],
  mushroom: ['きのこ', 'misc', 'rtp', { fix: 'd', amb: ['food', 'plant'] }],
  bird: ['ことり', 'animal', 'rbygwp', { fly: 1, dir: 1, round: null, amb: ['sound'] }],
  fish: ['さかな', 'animal', 'rbygp', { dir: 1, pat: 1, amb: ['food'] }],
  frog: ['かえる', 'animal', 'g', { round: null, amb: ['sound'] }],
  butterfly: ['ちょう', 'animal', 'bypwr', { fly: 1, fix: null }],
  snail: ['かたつむり', 'animal', 'rbpyg', { dir: 1, round: null, fix: null }],
  ladybug: ['てんとうむし', 'animal', 'ry', { fly: 1, round: null, fix: 'd', dir: null }],
  chick: ['ひよこ', 'animal', 'y', { dir: 1, fly: null, round: null, amb: ['sound'] }],
  turtle: ['かめ', 'animal', 'g', { dir: 1, round: null, fix: null }],
  bee: ['はち', 'animal', 'y', { fly: 1, dir: 1, fix: 's' }],
  crab: ['かに', 'animal', 'r', { amb: ['food'] }],
  hat: ['ぼうし', 'wear', ANY, { pat: 1 }],
  sock: ['くつした', 'wear', ANY, { pat: 1, dir: null }],
  mitten: ['てぶくろ', 'wear', ANY, { pat: 1, dir: null }],
  boots: ['ながぐつ', 'wear', ANY, { pat: 1, dir: null }],
  scarf: ['マフラー', 'wear', ANY, { pat: 1 }],
  ribbon: ['リボン', 'wear', ANY, { pat: 1 }],
  shirt: ['シャツ', 'wear', ANY, { pat: 1 }],
  cup: ['カップ', 'vessel', ANY, { pat: 1, dir: null }],
  pot: ['ポット', 'vessel', ANY, { pat: 1, dir: null, round: null }],
  bottle: ['びん', 'vessel', 'bgpyr', {}],
  vase: ['かびん', 'vessel', ANY, { pat: 1, round: null }],
  bucket: ['バケツ', 'vessel', ANY, { pat: 1 }],
  basket: ['かご', 'vessel', 't', { fix: null }],
  nabe: ['なべ', 'vessel', 'rbywg', { round: null }],
  bell: ['ベル', 'sound', 'y', {}],
  drum: ['たいこ', 'sound', 'rbyg', { round: null, fix: null }],
  trumpet: ['ラッパ', 'sound', 'y', { dir: null }],
  suzu: ['すず', 'sound', 'yr', { round: 1 }],
  guitar: ['ギター', 'sound', 'trb', { round: null }],
  candle: ['ろうそく', 'light', 'wrbyp', {}],
  lantern: ['ランタン', 'light', 'rbgyp', {}],
  lamp: ['ランプ', 'light', 'rbgyp', {}],
  chochin: ['ちょうちん', 'light', 'rwy', { round: null, fix: null }],
  bulb: ['でんきゅう', 'light', 'yw', { round: null }],
  torch: ['かいちゅうでんとう', 'light', 'rbgy', { dir: null }],
  car: ['くるま', 'ride', ANY, { dir: 1 }],
  boat: ['ふね', 'ride', ANY, { dir: 1 }],
  rocket: ['ロケット', 'ride', 'rwby', { fly: 1 }],
  plane: ['ひこうき', 'ride', ANY, { fly: 1, dir: 1 }],
  balloon: ['ききゅう', 'ride', ANY, { fly: 1, round: null, fix: null }],
  train: ['でんしゃ', 'ride', ANY, { dir: 1 }],
  book: ['ほん', 'misc', ANY + 't', { dir: null }],
  key: ['かぎ', 'misc', 'y', { round: null, dir: null }],
  umbrella: ['かさ', 'misc', ANY, { pat: 1, amb: ['wear'] }],
  ball: ['ボール', 'misc', ANY, { pat: 1, round: 1 }],
  fuusen: ['ふうせん', 'misc', ANY, { pat: 1, fly: 1, round: null }],
  star: ['ほし', 'misc', 'yrbp', { fly: null, amb: ['light'] }],
  top: ['こま', 'misc', 'rbgp', { round: null, fix: null }],
  button: ['ボタン', 'misc', ANY, { round: 1, amb: ['wear'] }],
  yarn: ['けいと', 'misc', ANY, { round: 1, fix: null }],
  pencil: ['えんぴつ', 'misc', 'rbgyp', { fix: null }],
  windmill: ['かざぐるま', 'misc', 'rbyp', { round: null, fix: null }],
  plush: ['ぬいぐるみ', 'misc', 'twp', { amb: ['animal'] }],
  scissors: ['はさみ', 'misc', 'rbgyp', {}],
  blocks: ['つみき', 'misc', 'rbyg', { fix: null }],
  cushion: ['クッション', 'misc', ANY, { pat: 1 }],
  broom: ['ほうき', 'misc', 't', { fly: null, fix: null }],
  plate: ['おさら', 'misc', ANY, { pat: 1, round: 1, amb: ['vessel'] }],
  clock: ['とけい', 'misc', 'rbgywt', { round: 1, amb: ['sound'] }],
  gift: ['プレゼント', 'misc', ANY, { fix: null, amb: ['vessel'] }],
  mirror: ['かがみ', 'misc', 'pytb', { round: null, amb: ['light'] }],
};

export const KINDS = Object.fromEntries(Object.entries(T).map(([id, [name, cat, colors, o]]) => [id, {
  id, name, cat, colors: [...colors],
  round: o.round === undefined ? false : o.round && true, fly: o.fly === undefined ? false : o.fly && true, dir: o.dir === undefined ? false : o.dir && true,
  pat: !!o.pat, fix: o.fix === undefined ? 'n' : o.fix, amb: o.amb ?? [],
}]));
// 左右をひっくり返すと、はっきり違って見える物
export const FLIPS = new Set(['bird', 'fish', 'snail', 'chick', 'turtle', 'bee', 'car', 'boat', 'plane', 'train', 'cup', 'pot', 'sock', 'boots', 'trumpet', 'torch', 'key', 'banana', 'mitten', 'lamp', 'pencil', 'broom', 'guitar', 'scarf', 'nabe', 'book']);
export const KIND_IDS = Object.keys(KINDS);

// カタカナの名前か（全部カタカナと「ー」）
export const isKata = (name) => /^[ァ-ヶー]+$/.test(name);
// 頭の字（ひらがなにそろえる）
export const headKana = (name) => { const c = name.charCodeAt(0); return c >= 0x30a1 && c <= 0x30f6 ? String.fromCharCode(c - 0x60) : name[0]; };
