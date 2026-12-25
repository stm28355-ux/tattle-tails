// 夜のふとんの上の絵：パッチワークのキルト・本の表紙・題名・ろうそく・リボン・赤えんぴつの印。
import { E, INK, Pen, R, blend, dark, light, noise } from './ink.js';
import { SCENES } from '../core/scenes.js';
import { sceneCanvas } from './scenes.js';
import { TAILS } from './critters.js';
import { drawThing } from './things.js';
import { dice } from '../core/rng.js';

export const FONT = '"UD Digi Kyokasho NP","UD デジタル 教科書体 NP","UD Digi Kyokasho NP-B","Klee One","Klee","YuKyokasho","Hiragino Maru Gothic ProN","Zen Maru Gothic",sans-serif';
export const font = (px) => `bold ${px}px ${FONT}`;

// ---- キルト：四角い布を縫い合わせた、夜の色のふとん。glow は明かりのまん中（0〜1） ----
const CLOTH = ['#263a63', '#2f4f74', '#34456e', '#2b5a6e', '#4a4377', '#3a3a66', '#30647a', '#5a4a7c'];
export function drawQuilt(g, W, H, { size = 104, glow = [0.5, 0.4], shade = 1 } = {}) {
  const d = dice(7); const cols = Math.ceil(W / size) + 1; const rows = Math.ceil(H / size) + 1; const ox = -((cols * size - W) / 2); const oy = -((rows * size - H) / 2);
  let last = [];
  for (let j = 0; j < rows; j++) {
    const now = [];
    for (let i = 0; i < cols; i++) {
      const c = d.pick(CLOTH.filter((x) => x !== last[i] && x !== now[i - 1])); now.push(c);
      const x = ox + i * size; const y = oy + j * size; const kind = d.int(8);
      g.save(); g.beginPath(); g.rect(x, y, size, size); g.clip(); g.fillStyle = c; g.fillRect(x, y, size, size);
      const hi = light(c, 0.2); g.fillStyle = hi; g.strokeStyle = hi; const u = size / 104;
      if (kind === 0) for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { g.beginPath(); g.arc(x + (a * 24 + (b % 2) * 12 + 4) * u, y + (b * 24 + 6) * u, 4 * u, 0, 7); g.fill(); }
      if (kind === 1) for (let a = 0; a < 7; a++) g.fillRect(x + (a * 17 + 3) * u, y, 6 * u, size);
      if (kind === 2) { g.lineWidth = 5 * u; g.globalAlpha = 0.7; for (let a = 0; a < 5; a++) { g.beginPath(); g.moveTo(x + (a * 24 + 6) * u, y); g.lineTo(x + (a * 24 + 6) * u, y + size); g.moveTo(x, y + (a * 24 + 6) * u); g.lineTo(x + size, y + (a * 24 + 6) * u); g.stroke(); } }
      if (kind === 3) star(g, x + size / 2, y + size / 2, 30 * u, '#e9c978', 0.75);
      if (kind === 4) { for (const [a, b, r] of [[24, 26, 9], [74, 40, 12], [40, 78, 10]]) star(g, x + a * u, y + b * u, r * u, hi, 1); }
      if (kind === 5) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + size, y); g.lineTo(x, y + size); g.fillStyle = light(c, 0.1); g.fill(); }
      if (kind === 6) { g.lineWidth = 4 * u; for (let a = 0; a < 6; a++) { g.beginPath(); for (let q = 0; q <= 8; q++) g.lineTo(x + (q * 13) * u, y + (a * 20 + 6 + (q % 2) * 8) * u); g.stroke(); } }
      // 綿のふくらみ
      const p = g.createRadialGradient(x + size * 0.4, y + size * 0.35, size * 0.1, x + size / 2, y + size / 2, size * 0.78); p.addColorStop(0, 'rgba(255,240,220,.13)'); p.addColorStop(0.6, 'rgba(20,14,50,0)'); p.addColorStop(1, 'rgba(16,10,44,.42)'); g.fillStyle = p; g.fillRect(x, y, size, size);
      g.restore();
      // 縫い目
      g.save(); g.setLineDash([7 * u, 6 * u]); g.lineWidth = 1.7 * u; g.strokeStyle = 'rgba(240,226,200,.42)'; g.strokeRect(x + 6 * u, y + 6 * u, size - 12 * u, size - 12 * u); g.restore();
    }
    last = now;
  }
  const s = Math.max(W, H);
  const l = g.createRadialGradient(W * glow[0], H * glow[1], 0, W * glow[0], H * glow[1], s * 0.62); l.addColorStop(0, 'rgba(255,196,120,.26)'); l.addColorStop(0.5, 'rgba(255,170,110,.07)'); l.addColorStop(1, `rgba(10,8,34,${0.5 * shade})`); g.fillStyle = l; g.fillRect(0, 0, W, H);
}
export function star(g, x, y, r, c, a = 1) { g.save(); g.globalAlpha *= a; g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r * 0.46 : r; g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } g.closePath(); g.fill(); g.restore(); }

// ---- 毛のあるしっぽの字（「し」と「っ」）。pts は通る点、w は太さ ----
function curve(pts, n = 60) {
  const out = []; const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n / (pts.length - 1); k++) { const t = k / (n / (pts.length - 1)); const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t * t * t))); }
  out.push(at(pts.length)); return out;
}
function furry(g, pts, wide, color, tip) {
  const l = curve(pts); const n = l.length; const W = (t) => wide * (0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.18)));
  const ink = 5;
  for (const [pass, extra] of [[0, ink], [1, 0]]) {
    l.forEach(([x, y], i) => { const t = i / (n - 1); const w = W(t) * (t > 0.9 ? 1 - (t - 0.9) * 5.5 : 1) + extra; g.fillStyle = pass ? (t > 0.72 ? tip : color) : INK; g.beginPath(); g.ellipse(x, y, Math.max(1, w), Math.max(1, w), 0, 0, 7); g.fill(); });
  }
  // 毛なみ
  g.strokeStyle = dark(color, 0.35); g.lineCap = 'round'; g.lineWidth = 1.8;
  for (let i = 4; i < n * 0.7; i += 5) { const [x, y] = l[i]; const [x2, y2] = l[Math.min(n - 1, i + 3)]; const a = Math.atan2(y2 - y, x2 - x); const w = W(i / n); const o = (i % 2 ? 0.45 : -0.4) * w; g.beginPath(); g.moveTo(x - Math.sin(a) * o, y + Math.cos(a) * o); g.lineTo(x - Math.sin(a) * o * 0.8 + Math.cos(a) * 9, y + Math.cos(a) * o * 0.8 + Math.sin(a) * 9); g.stroke(); }
}
// 題名「しっぽの絵本」。大きさは 640×150
export const LOGO = [640, 150];
export function drawLogo(g) {
  const put = (c, x, y, s, rot, color) => { g.save(); g.translate(x, y); g.rotate((rot * Math.PI) / 180); g.font = font(s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = s * 0.17; g.strokeText(c, 0, 0); g.strokeStyle = '#fff6e2'; g.lineWidth = s * 0.06; g.strokeText(c, 0, 0); g.fillStyle = color; g.fillText(c, 0, 0); g.restore(); };
  furry(g, [[46, 14], [40, 58], [42, 104], [72, 130], [112, 108], [128, 72]], 13, '#ef8a45', '#fff3dc');
  furry(g, [[152, 98], [186, 76], [216, 84], [222, 112], [196, 132], [172, 134]], 9, '#a8794f', '#4c3530');
  put('ぽ', 286, 78, 108, -4, '#e5493b'); put('の', 378, 88, 84, 3, '#f0ab32'); put('絵', 470, 76, 112, -3, '#3f88cf'); put('本', 580, 78, 112, 4, '#5fae52');
}

// ---- 本の表紙。大きさは 200×236 ----
export const COVER = [200, 236];
export const COVER_COLOR = { 1: '#d9604c', 2: '#4f9a5b', 3: '#e09a3c', 4: '#3f7fb5', 5: '#8a62ad', 6: '#3f3a72', 7: '#2f7f7c' };
const COVER_ART = { 1: ['cow', 'apple'], 2: ['tanuki', 'mushroom'], 3: ['sheep', 'top'], 4: ['otter', 'boat'], 5: ['chameleon', 'book'], 6: ['kitsune', 'lantern'], 7: ['traveler', 'star'] };
export function drawCover(g, id, name, { locked = false, k = 1 } = {}) {
  const c = COVER_COLOR[id]; const p = new Pen(g, { seed: id * 3, amp: 1, lw: 2.6, off: 1 }); const scene = { 1: 'kitchen', 2: 'garden', 3: 'nursery', 4: 'harbor', 5: 'library', 6: 'festival' }[id];
  // 中の紙
  p.shape(R(12, 8, 184, 224, 5), '#f3e6c8', { edge: 0.1 }); g.strokeStyle = 'rgba(120,90,60,.4)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(191 + i * 1.6, 12); g.lineTo(191 + i * 1.6, 228); g.stroke(); }
  p.shape(R(4, 4, 186, 226, 7), c); p.fill(R(4, 4, 20, 226, 6), dark(c, 0.35), { edge: 0.2 }); p.line('M24 6 L24 228', 0.8, dark(c, 0.55));
  // 絵の窓
  const win = R(38, 62, 138, 126, 10);
  p.clip(win, () => { if (scene) g.drawImage(sceneCanvas(scene, k), 0, 90 * k, 480 * k, 420 * k, 34, 60, 150, 130); else { const s = g.createLinearGradient(0, 60, 0, 190); s.addColorStop(0, '#1f2a5a'); s.addColorStop(1, '#5a6fae'); g.fillStyle = s; g.fillRect(30, 50, 160, 150); for (let i = 0; i < 26; i++) star(g, 38 + noise(i * 3.1, 2) * 142, 62 + noise(i * 1.7, 9) * 90, 2 + noise(i, 4) * 4, '#ffe9a8'); } });
  const [tail, thing] = COVER_ART[id];
  // 物のうしろから、しっぽが出ている
  g.save(); g.translate(96, 92); g.scale(0.74, 0.74); g.translate(50, 96); g.rotate(0.75); g.translate(-50, -96); TAILS[tail](new Pen(g, { seed: 5, amp: 0.9, lw: 3.4, off: 1.4 })); g.restore();
  g.save(); g.translate(48, 92); g.scale(0.92, 0.92); drawThing(g, { kind: thing, color: { 1: 'r', 2: 'r', 3: 'b', 4: 'r', 5: 'g', 6: 'y', 7: 'y' }[id], pat: 'n', face: 'R' }); g.restore();
  p.line(win, 1, dark(c, 0.6));
  // 題名の紙
  p.shape(R(36, 18, 142, 34, 6), '#fff6e2', { edge: 0.15 }); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 19; g.font = font(s); while (g.measureText(name).width > 130) { s -= 1; g.font = font(s); } g.fillText(name, 107, 36);
  if (locked) { g.save(); g.globalAlpha = 0.45; g.fillStyle = '#141232'; g.fill(p.path(R(2, 2, 196, 232, 7))); g.restore(); p.line('M4 118 L196 118', 2.8, '#e8d6a8').line('M100 4 L100 232', 2.8, '#e8d6a8').shape(E(82, 108, 17, 9, -20), '#e8d6a8').shape(E(118, 108, 17, 9, 20), '#e8d6a8').shape(E(100, 116, 7, 7), '#e8d6a8').line('M96 122 L82 144 M104 122 L118 144', 2, '#e8d6a8'); }
}

// ---- しおりのリボン（一発の数のごほうび）。大きさは 30×70 ----
export const RIB = { w: '#f7f0df', b: '#4a90d0', r: '#e0483c', y: '#f3bd35' };
export function drawRibbon(g, id) { const p = new Pen(g, { seed: 3, amp: 0.5, lw: 2, off: 0.8 }); p.shape('M5 2 L25 2 L25 64 L15 54 L5 64 Z', RIB[id]); if (id === 'y') star(g, 15, 22, 8, '#fff6d8'); }

// ---- ろうそく1本（60×120）。fire は炎の高さ 0〜1、t は時間（秒） ----
export function drawCandle(g, fire, t, seed = 0, burn = 0) {
  const p = new Pen(g, { seed: 9 + seed, amp: 0.8, lw: 2.3, off: 1 }); const top = 52 + burn * 18;
  p.shape(E(30, 108, 27, 8), '#c98d3f').shape(`M16 ${top} Q30 ${top - 6} 44 ${top} L44 104 Q30 110 16 104 Z`, '#fff1d6').shape(`M16 ${top + 1} Q18 ${top + 26} 23 ${top + 14} Q27 ${top + 8} 31 ${top + 22} Q36 ${top + 30} 38 ${top + 10} Q44 ${top + 8} 44 ${top} Q30 ${top - 7} 16 ${top} Z`, '#fffaf0', { w: 0.6, ink: '#c9a878', edge: 0.1 }).line(`M30 ${top - 2} L30 ${top - 11}`, 1.1);
  if (fire > 0.02) {
    const f = fire * (1 + 0.07 * Math.sin(t * 9 + seed * 2) + 0.04 * Math.sin(t * 17 + seed)); const sw = Math.sin(t * 3.1 + seed * 1.7) * 2.4;
    const gl = g.createRadialGradient(30, top - 24, 2, 30, top - 24, 40); gl.addColorStop(0, `rgba(255,214,120,${0.55 * fire})`); gl.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = gl; g.fillRect(-14, top - 68, 88, 84);
    const F = (w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(30, top - 6); g.bezierCurveTo(30 - w * 1.5, top - 8, 30 - w, top - 6 - h * 0.6, 30 + sw, top - 8 - h); g.bezierCurveTo(30 + w, top - 6 - h * 0.6, 30 + w * 1.5, top - 8, 30, top - 6); g.fill(); };
    F(10, 34 * f, '#f08a2c'); F(6.6, 24 * f, '#ffc845'); F(3.2, 13 * f, '#fff6d0');
  } else { g.strokeStyle = 'rgba(230,226,240,.5)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 16; i++) g.lineTo(30 + Math.sin(i * 0.6 - t * 1.6 + seed) * i * 0.5, top - 12 - i * 2.4); g.stroke(); }
}

// ---- 赤えんぴつ（まん中が 0,0、大きさ r）。q は描けた所まで 0〜1 ----
export const RED = '#e0322b';
function pencil(g, pts, w, c = RED) {
  if (pts.length < 2) return;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = c;
  for (const [o, a, ww] of [[0, 0.82, w], [0.9, 0.35, w * 0.7], [-1, 0.3, w * 0.6]]) { g.globalAlpha = a; g.lineWidth = ww; g.beginPath(); pts.forEach(([x, y], i) => { const n = (noise(i * 0.9 + o * 7, o * 3 + 5) - 0.5) * w * 0.5; if (i) g.lineTo(x + o + n, y + o * 0.6 + n); else g.moveTo(x + o, y + o * 0.6); }); g.stroke(); }
  g.restore();
}
export function drawRing(g, r, seed, q = 1, w = 4.4) { const n = 54; const pts = []; for (let i = 0; i <= n * q; i++) { const t = i / n; const a = -1.9 + t * Math.PI * 2 * 1.12 + seed; const k = r * (1 + 0.05 * Math.sin(a * 2 + seed * 3) + (t - 0.5) * 0.12); pts.push([Math.cos(a) * k * 1.04, Math.sin(a) * k * 0.97]); } pencil(g, pts, w); }
export function drawHanamaru(g, r, q = 1, w = 4) { const pts = []; const n = 120; for (let i = 0; i <= n * q; i++) { const t = i / n; if (t < 0.42) { const a = t * 15 - 1.4; const k = r * 0.12 + r * 1.35 * t; pts.push([Math.cos(a) * k, Math.sin(a) * k]); } else { const a = 0.42 * 15 - 1.4 + ((t - 0.42) / 0.58) * Math.PI * 2; const k = r * (0.92 + 0.2 * Math.abs(Math.sin(((t - 0.42) / 0.58) * Math.PI * 7))); pts.push([Math.cos(a) * k, Math.sin(a) * k]); } } pencil(g, pts, w); }
export function drawCross(g, r, q = 1, w = 5) { const L = (a, b, t) => Array.from({ length: 10 }, (_, i) => [a[0] + (b[0] - a[0]) * (i / 9) * t, a[1] + (b[1] - a[1]) * (i / 9) * t]); pencil(g, L([-r * 0.62, -r * 0.62], [r * 0.62, r * 0.66], Math.min(1, q * 2)), w, '#4f5d86'); if (q > 0.5) pencil(g, L([r * 0.6, -r * 0.66], [-r * 0.64, r * 0.62], q * 2 - 1), w, '#4f5d86'); }
export { blend };
