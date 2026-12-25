// 背景ごとの、物を置く段。絵の大きさは 600×510。段の y は棚の上の面（1段目だけは、つるす梁の高さ）。
// bend は段のそり（まん中がどれだけ下がるか。負なら上がる）。物は x の順に並ぶ。
export const ART_W = 600;
export const ART_H = 510;
export const BOX = 88; // 物1つの大きさ
const row = (type, y, n, x0, x1, bend = 0) => ({ type, y, bend, xs: Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1)) });
export const SCENES = {
  kitchen: { name: 'だいどころ', rows: [row('hang', 22, 5, 74, 526), row('shelf', 232, 6, 60, 540), row('shelf', 352, 5, 84, 516), row('floor', 484, 6, 52, 548)] },
  garden: { name: 'もりの にわ', rows: [row('hang', 26, 6, 58, 546, -8), row('shelf', 234, 5, 70, 530, 10), row('shelf', 358, 6, 56, 544, 0), row('floor', 484, 6, 56, 544, -8)] },
  nursery: { name: 'こどもべや', rows: [row('hang', 20, 6, 60, 540, 14), row('shelf', 236, 6, 56, 544), row('shelf', 356, 5, 80, 520), row('floor', 484, 6, 50, 550)] },
  harbor: { name: 'みなとの いちば', rows: [row('hang', 22, 5, 70, 530), row('shelf', 230, 6, 56, 544), row('shelf', 354, 6, 56, 544), row('floor', 484, 6, 60, 540, 6)] },
  library: { name: 'ことばの としょしつ', rows: [row('hang', 20, 5, 80, 520), row('shelf', 232, 6, 58, 542), row('shelf', 354, 6, 58, 542), row('floor', 484, 6, 56, 544)] },
  festival: { name: 'まよなかの おまつり', rows: [row('hang', 20, 6, 56, 544, 16), row('shelf', 234, 6, 58, 542), row('shelf', 356, 6, 58, 542), row('floor', 484, 7, 46, 554)] },
};
export const slotY = (r, x) => { const u = (x - ART_W / 2) / (ART_W / 2); return r.y + r.bend * (1 - u * u); };
