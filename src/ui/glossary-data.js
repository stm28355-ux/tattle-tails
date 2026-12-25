// 遊び方の中身（手順10）。絵は glossary-figs.js、文は3行まで。数は表（core）から作る。
import { CANDLES, ENDLESS_CANDLES, ENDLESS_MISS, PAGES, PTS, RIBBONS, batch, chain } from '../core/game.js';
import { TELLS } from '../core/habits.js';
import { CATS, KINDS } from '../core/things.js';

export const GLOSSARY = [
  { id: 'cycle', name: 'ひとまわり', text: ['右の絵には、動物が 物に ばけて まぎれている。', '左の もとの絵と くらべて、あやしい物に 赤い丸を つける。', '「つかむ！」で 正体が わかる。丸は どちらの絵に つけても 同じ。'] },
  { id: 'deep', name: '見えない子', text: ['かんぺきに ばけた子は、左右の絵が まったく 同じ。', 'でも、1ぴきの しっぽが ばける物は 決まっている（食べ物だけ、など）。', '見える子の なかまを さがせば、見えない子も つかまえられる。'] },
  { id: 'chain', name: 'まとめて つかむ', text: [`1ぴきめは ${PTS}点。続けて つかむほど ×${chain(2)}・×${chain(3)}・×${chain(4)}・×${chain(5)}・×${chain(6)}……と ふえる。`, `だから 6ぴきを 1回で つかむと ${batch(6).toLocaleString('ja-JP')}点、1ぴきずつだと ${6 * PTS}点。`, 'とちゅうで はずれると、その回の 点は 0。先に つかんだ子は のこる。'] },
  { id: 'one', name: '一発と 本の倍率', text: ['1まいの絵の 全員を、1回の「つかむ！」で つかむと「一発」。', '一発のたびに 本の倍率が 1 ふえて、次の絵から 点が ずっと その倍。', 'はずれると、本の倍率は 1 へる。'] },
  { id: 'candle', name: 'ろうそく', text: [`はずれると、ろうそくが 1本 消える。${CANDLES}本 消えると、のこりの子は にげる。`, 'にげても、くせは 教えてもらえて、次の絵へ 進める。', `おわりのない本は ぜんぶで ${ENDLESS_CANDLES}本。1まいで ${ENDLESS_MISS}本 消えると にげる。一発で 1本 もどる。`] },
  { id: 'tails', name: 'しっぽ', text: ['その子を 全員 つかむと しっぽが もらえ、しっぽ帖に くせが のこる。', 'しっぽを 集めると、あたらしい本が ひらく。', 'つかまえた子は、しっぽで わかる。何度も 会うと「？」で しっぽを かくす。しっぽ帖の だれかだ。'] },
  { id: 'tells', name: 'ちがい方', text: [`見える ちがいは ${Object.keys(TELLS).length}しゅるい。色・いない・かたむき・別の物・左右さかさ・大きさ・ういている・もよう・足りない所。`, 'しっぽが 2しゅるい いじょう いる絵では、ちがい方が しっぽごとに 同じ。', 'ちがい方で 分けると、それぞれの なかまが 見えてくる。'] },
  { id: 'cats', name: 'なかま分け', text: [`物の なかまは、${Object.entries(CATS).filter(([, v]) => v).map(([, v]) => v).join('・')}。`, 'ほかに、色・かたち・もよう・場所・となり・むき・名まえで 選ぶ子も いる。', 'どちらとも 言える物は、まよう絵には 出てこない。'] },
  { id: 'hint', name: 'ヒントと なまえ', text: ['ヒント：どこを 見れば よいかが わかる。使うと、その絵は 一発に ならない。', 'なまえ：左の絵の 物に、名まえを つける。点は へらない。', 'しばらく 見つからない時は、見える子が がさっと 動く。'] },
  { id: 'ribbon', name: '本の リボン', text: [`1さつは ${PAGES}まいの絵。一発の 数で、本に リボンが つく。`, `${RIBBONS.map((r) => `${r.at}まいで ${r.name}`).join('、')}。`, '同じ本でも、読むたびに 絵が かわる。'] },
];
export const CAT_SAMPLES = Object.fromEntries(Object.keys(CATS).filter((c) => c !== 'misc').map((c) => [c, Object.entries(KINDS).filter(([, k]) => k.cat === c && !k.amb.length).slice(0, 5).map(([id]) => id)]));
