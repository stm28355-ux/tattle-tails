// 種から決まる乱数（mulberry32）。同じ種なら、いつも同じ絵本になる
export function rand(seed) {
  let t = (seed + 0x6d2b79f5) >>> 0;
  const next = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}
// 続けて引く時の道具（関数の中だけで使い、外に状態を残さない）
export function dice(seed) {
  let q = seed >>> 0;
  const r = () => { const [v, n] = rand(q); q = n; return v; };
  const int = (n) => Math.floor(r() * n);
  const pick = (l) => l[int(l.length)];
  const shuffle = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { r, int, pick, shuffle };
}
export const mix = (...n) => n.reduce((a, b) => Math.imul(a ^ (b + 0x9e3779b9), 0x85ebca6b) >>> 0, 2166136261);
