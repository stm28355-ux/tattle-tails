// 背景6まい（600×510）。物が主役なので、淡い色で描く。段の位置は core/scenes.js から取る（絵と決まりがずれない）。
import { ART_H, ART_W, SCENES, slotY } from '../core/scenes.js';
import { E, Pen, R, dark, light, noise } from './ink.js';

const W = ART_W; const H = ART_H; const SOFT = '#8a6a5c';
const star = (cx, cy, r, q = 0.45) => `M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const k = i % 2 ? r * q : r; return `${cx + Math.cos(a) * k} ${cy + Math.sin(a) * k}`; }).join(' L')} Z`.replace(/-?\d+\.\d+/g, (v) => Number(v).toFixed(1));
const wash = (p, c1, c2) => { const { ctx } = p; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
const cloud = (p, x, y, s, c = '#fffdf6') => p.at(x, y, 0, s, () => p.fill('M-40 10 C-56 8 -52 -14 -34 -10 C-30 -30 0 -30 6 -14 C20 -26 42 -14 36 0 C50 4 44 16 32 12 Q0 18 -40 10 Z', c, { edge: 0.12 }));
// 段：そりのある板。x0〜x1 と厚み
function board(p, row, x0, x1, th, color, o = {}) {
  const n = 12; const top = Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, slotY(row, x)]; });
  const d = `M${top.map(([x, y]) => `${x.toFixed(1)} ${(y - 3).toFixed(1)}`).join(' L')} L${top.reverse().map(([x, y]) => `${x.toFixed(1)} ${(y + th).toFixed(1)}`).join(' L')} Z`;
  p.shape(d, color, { ink: o.ink ?? SOFT, w: o.w ?? 0.9 }); return d;
}
const grainLines = (p, row, x0, x1, th, c) => { for (let i = 0; i < 7; i++) { const x = x0 + 20 + ((x1 - x0 - 60) * i) / 6.4; p.line(`M${x} ${slotY(row, x) + 3 + (i % 3) * (th / 4)} L${x + 34} ${slotY(row, x + 34) + 4 + (i % 3) * (th / 4)}`, 0.5, c); } };

const D = {
  kitchen(p, [hang, s1, s2, fl]) {
    wash(p, '#d3ebe2', '#f7efd2');
    for (let y = 130; y < 484; y += 34) for (let x = (y / 34) % 2 < 1 ? -20 : -44; x < W; x += 48) if (noise(x, y) > 0.35) p.fill(R(x, y, 46, 32, 4), noise(x * 3, y) > 0.72 ? '#c3e2d6' : '#dcefe5', { edge: 0.12 });
    // 窓
    p.shape(R(196, 40, 208, 116, 10), '#c98f57', { ink: SOFT }).fill(R(206, 50, 188, 96, 4), '#cdeaf4', { flat: true }); cloud(p, 250, 92, 0.7); cloud(p, 344, 116, 0.6); p.line('M300 50 L300 146 M206 98 L394 98', 2.2, '#c98f57');
    p.fill('M196 40 C190 90 200 120 178 158 L160 158 C168 110 160 70 168 40 Z', '#f6b8a8').fill('M404 40 C410 90 400 120 422 158 L440 158 C432 110 440 70 432 40 Z', '#f6b8a8');
    board(p, hang, -10, 610, 14, '#c78e58'); grainLines(p, hang, 0, 600, 12, '#a87142');
    for (const s of [s1, s2]) { for (const x of [40, 560]) p.shape(`M${x - 8} ${s.y + 8} L${x + 8} ${s.y + 8} L${x + 5} ${s.y + 34} Q${x} ${s.y + 40} ${x - 5} ${s.y + 34} Z`, '#b77d49', { ink: SOFT, w: 0.8 }); board(p, s, 10, 590, 13, '#dba56a'); grainLines(p, s, 10, 590, 11, '#b8814b'); }
    board(p, fl, -10, 610, 40, '#fff5e6'); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) p.fill(R(i * 40 - 10, fl.y + j * 13, 40, 13, 0), '#ef9a8c', { flat: true, a: 0.75, off: 0 });
  },
  garden(p, [hang, s1, s2, fl]) {
    wash(p, '#c6e6f2', '#eef6d0');
    p.fill(E(520, 70, 40), '#fff3b8', { edge: 0.1 }); cloud(p, 130, 150, 1.1); cloud(p, 430, 178, 1.3);
    p.fill('M-10 330 C80 230 170 260 240 300 C330 220 440 230 610 310 L610 520 L-10 520 Z', '#cfe5b0', { edge: 0.15 }).fill('M-10 400 C120 340 260 380 360 372 C460 350 560 360 610 386 L610 520 L-10 520 Z', '#bcdc9c', { edge: 0.15 });
    for (const [x, y, s] of [[60, 300, 0.9], [560, 290, 1], [300, 306, 0.7]]) p.at(x, y, 0, s, () => p.line('M0 40 L0 0', 3, '#b98d63').fill('M-34 4 C-44 -30 -16 -58 0 -58 C18 -58 44 -30 34 4 Q0 18 -34 4 Z', '#a9d18c', { edge: 0.2 }));
    // 枝
    board(p, hang, -10, 610, 14, '#a9764a'); grainLines(p, hang, 0, 600, 12, '#85572f');
    for (const [x, y, r] of [[20, 14, 10], [110, 6, -30], [192, 40, 160], [250, 2, 0], [330, 38, 200], [392, 2, 20], [470, 40, 170], [570, 4, 10], [590, 44, 200]]) p.at(x, y, r, 1, () => p.shape('M0 0 C-10 -14 -4 -28 12 -32 C20 -18 14 -4 0 0 Z', '#8cc873', { ink: '#5f8c4e', w: 0.7 }));
    // 木の柵
    for (let i = 0; i < 9; i++) { const x = 22 + i * 69; p.shape(`M${x - 13} ${s1.y + 2} L${x + 13} ${s1.y + 2} L${x + 12} ${s1.y + 62} L${x - 12} ${s1.y + 62} Z`, '#f1dfbd', { ink: '#b59a76', w: 0.7 }); }
    board(p, s1, -10, 610, 14, '#e8cfa2'); grainLines(p, s1, 0, 600, 12, '#c9a873');
    // 石垣
    const d = board(p, s2, -10, 610, 44, '#d8d6cb'); p.clip(d, () => { for (let j = 0; j < 2; j++) for (let i = -1; i < 11; i++) p.shape(R(i * 62 + (j ? 30 : 0), s2.y - 1 + j * 21, 58, 19, 7), noise(i * 5, j * 9) > 0.5 ? '#e6e4d8' : '#cfccc0', { ink: '#a39e90', w: 0.6 }); });
    board(p, fl, -10, 610, 60, '#9acb74', { ink: '#6f9e52' }); for (let i = 0; i < 26; i++) { const x = i * 24 + 6; p.line(`M${x} ${slotY(fl, x) + 2} Q${x - 2} ${slotY(fl, x) - 8} ${x - 6} ${slotY(fl, x) - 11} M${x} ${slotY(fl, x) + 2} Q${x + 3} ${slotY(fl, x) - 7} ${x + 7} ${slotY(fl, x) - 9}`, 0.7, '#6f9e52'); } for (const [x, c] of [[36, '#fff'], [170, '#ffd0dc'], [300, '#fff3a8'], [420, '#fff'], [560, '#ffd0dc']]) p.fill(E(x, fl.y + 14, 5), c, { flat: true }).dot(x, fl.y + 14, 1.8, '#f0b43a');
  },
  nursery(p, [hang, s1, s2, fl]) {
    wash(p, '#fbe3e0', '#fdf3d8');
    for (let y = 60; y < 480; y += 62) for (let x = (y / 62) % 2 < 1 ? 20 : 62; x < W; x += 84) p.fill(star(x, y, 9), '#fbd3cd', { flat: true });
    // 丸い窓と月
    p.shape(E(300, 150, 70, 66), '#e9b98a', { ink: SOFT }).fill(E(300, 150, 59, 55), '#b9cdeb', { flat: true }).fill('M318 112 C286 118 286 176 322 184 C298 190 268 172 270 148 C272 124 294 108 318 112 Z', '#fff3b8', { flat: true }).fill(star(330, 146, 7), '#fffbe0', { flat: true }).fill(star(286, 186, 4), '#fffbe0', { flat: true }).line('M300 94 L300 206 M242 150 L358 150', 1.8, '#e9b98a');
    // 三角の旗のひも
    const c = ['#f2a7a0', '#f8d98a', '#a8d6b2', '#a8cbe8', '#d3b8e6'];
    for (let i = 0; i < 20; i++) { const x = 15 + i * 30; p.shape(`M${x - 11} ${slotY(hang, x) + 2} L${x + 11} ${slotY(hang, x) + 2} L${x} ${slotY(hang, x) + 22} Z`, c[i % 5], { ink: '#b08a80', w: 0.6 }); }
    board(p, hang, -10, 610, 4, '#c78e78', { w: 0.7 });
    board(p, s1, 6, 594, 14, '#fffaf0', { ink: '#c0a090' }); for (const x of [28, 572]) p.shape(E(x, s1.y + 26, 10, 14), '#f8d98a', { ink: '#c0a090', w: 0.7 });
    // おもちゃ箱のような段
    const d = board(p, s2, 6, 594, 74, '#cfe6ee', { ink: '#90aab8' }); p.clip(d, () => { for (let i = 0; i < 6; i++) p.fill(R(18 + i * 97, s2.y + 14, 86, 48, 8), ['#f6c3ba', '#fae3a6', '#c6e3c8'][i % 3], { edge: 0.2 }).fill(E(61 + i * 97, s2.y + 22, 8, 5), '#fffaf0', { flat: true }); });
    p.fill(R(-10, fl.y - 8, 620, 60, 0), '#ecc79a', { off: 0 }); p.shape('M20 484 Q300 470 580 484 L600 516 L0 516 Z', '#f6b6bd', { ink: '#c98a94', w: 0.8 }).line('M40 494 Q300 482 560 494', 1.4, '#fff3e2');
  },
  harbor(p, [hang, s1, s2, fl]) {
    wash(p, '#fbe6c4', '#c3e4ea');
    p.fill(E(470, 178, 34), '#ffd9a0', { flat: true }); p.fill('M-10 214 L610 206 L610 520 L-10 520 Z', '#b5dde6', { edge: 0.1 }); for (let i = 0; i < 16; i++) { const x = (i * 131) % 580; const y = 226 + ((i * 47) % 230); p.line(`M${x} ${y} Q${x + 10} ${y - 5} ${x + 20} ${y} Q${x + 30} ${y + 5} ${x + 40} ${y}`, 0.7, '#8fc3d0'); }
    // 灯台と船
    p.shape('M100 206 L108 110 L136 110 L144 206 Z', '#fffaf0', { ink: '#b8a090', w: 0.8 }).fill('M105 140 L139 140 L141 164 L103 164 Z', '#f2a095', { flat: true }).shape(R(104, 92, 36, 18, 3), '#ffe9a0', { ink: '#b8a090', w: 0.8 }).shape('M100 92 L122 74 L144 92 Z', '#f2a095', { ink: '#b8a090', w: 0.8 }).shape('M300 206 L370 206 L358 220 L312 220 Z', '#d6b08a', { ink: '#b8a090', w: 0.7 }).shape('M334 204 L334 150 L366 196 Z', '#fffaf0', { ink: '#b8a090', w: 0.7 });
    p.line('M220 130 Q228 122 234 130 Q242 122 250 130 M252 152 Q258 146 264 152 Q270 146 276 152', 0.9, '#a08d86');
    // ひさし
    for (let i = 0; i < 13; i++) p.shape(`M${i * 48 - 12} -6 L${i * 48 + 36} -6 L${i * 48 + 36} 20 Q${i * 48 + 12} 42 ${i * 48 - 12} 20 Z`, i % 2 ? '#fffaf0' : '#f2968a', { ink: '#b8806f', w: 0.7 });
    p.line('M-5 22 L605 22', 1.6, '#a9764a');
    for (const s of [s1, s2]) { for (const x of [24, 300, 576]) p.shape(R(x - 7, s.y, 14, s === s1 ? 120 : 140, 2), '#cfa06c', { ink: SOFT, w: 0.7 }); board(p, s, 4, 596, 15, '#e2b67c'); grainLines(p, s, 4, 596, 13, '#bf8d53'); }
    board(p, fl, -10, 610, 50, '#d3a673'); for (let i = 0; i < 12; i++) p.line(`M${i * 54 + 8} ${fl.y + 2} L${i * 54 - 4} 512`, 0.8, '#a87c4c');
  },
  library(p, [hang, s1, s2, fl]) {
    wash(p, '#efe3f0', '#f7ecd4');
    // 奥の本棚：淡い背表紙
    for (const [y, h] of [[148, 80], [262, 86], [386, 90]]) for (let x = 14, i = 0; x < 580; i++) { const w = 13 + Math.floor(noise(i * 3.1, y) * 16); const hh = h * (0.62 + noise(i * 7.7, y) * 0.36); p.fill(R(x, y + h - hh, w - 2, hh, 2), ['#e6d0dc', '#d5dcea', '#e9dcc0', '#d3e2d4', '#ecd2c4'][i % 5], { edge: 0.2 }); if (w > 20) p.line(`M${x + 4} ${y + h - hh * 0.7} L${x + w - 6} ${y + h - hh * 0.7}`, 0.6, '#c9b6b0'); x += w; }
    // 字のかけら
    p.ctx.save(); p.ctx.fillStyle = '#dcc7dc'; p.ctx.font = '700 34px "UD Digi Kyokasho N-B","UD デジタル 教科書体 N-B",serif'; for (const [t, x, y, r] of [['あ', 36, 130, -14], ['か', 170, 140, 10], ['ア', 268, 128, -8], ['ん', 372, 140, 12], ['ー', 470, 130, 8], ['さ', 548, 136, -10]]) { p.ctx.save(); p.ctx.translate(x, y); p.ctx.rotate((r * Math.PI) / 180); p.ctx.fillText(t, 0, 0); p.ctx.restore(); } p.ctx.restore();
    p.fill('M-6 14 C20 60 14 130 30 200 L-10 210 Z', '#c9a6cf').fill('M606 14 C580 60 586 130 570 200 L610 210 Z', '#c9a6cf');
    board(p, hang, -10, 610, 9, '#e6c06a', { ink: '#a98444' }); for (const x of [6, 594]) p.shape(E(x, 24, 13), '#e6c06a', { ink: '#a98444', w: 0.8 });
    for (const s of [s1, s2]) { board(p, s, 6, 594, 15, '#b98a72'); grainLines(p, s, 6, 594, 13, '#956a55'); }
    for (const x of [2, 584]) p.shape(R(x, 214, 14, 280, 3), '#b98a72', { ink: SOFT, w: 0.8 });
    board(p, fl, -10, 610, 50, '#a9765e'); grainLines(p, fl, -10, 610, 22, '#875847'); p.shape(R(-10, fl.y + 14, 620, 30, 0), '#97664f', { ink: SOFT, w: 0.7 });
  },
  festival(p, [hang, s1, s2, fl]) {
    wash(p, '#7f7ab8', '#c3a4cb');
    p.fill(E(96, 108, 44), '#fff2c0', { edge: 0.1 }).fill(E(84, 100, 9, 7), '#f3e0a0', { flat: true }).fill(E(110, 122, 7, 5), '#f3e0a0', { flat: true });
    for (let i = 0; i < 46; i++) { const x = (i * 167) % 600; const y = 34 + ((i * 89) % 190); p.dot(x, y, 0.8 + (i % 3) * 0.7, '#f7eccf'); }
    const fire = (x, y, r, c) => { for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; p.line(`M${x + Math.cos(a) * r * 0.35} ${y + Math.sin(a) * r * 0.35} L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`, 1.2, c).dot(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15, 2, c); } }; fire(440, 120, 46, '#f7c6d6'); fire(270, 170, 30, '#f9e3a0');
    p.fill('M-10 320 C60 262 150 262 220 306 C300 244 420 250 610 300 L610 520 L-10 520 Z', '#8c80b4', { edge: 0.15 });
    // 灯りのひも
    board(p, hang, -10, 610, 3, '#5d4f74', { w: 0.6, ink: '#5d4f74' }); for (let i = 0; i < 13; i++) { const x = 8 + i * 49; p.fill(E(x, slotY(hang, x) + 14, 14, 14), '#ffe9a0', { flat: true, a: 0.35 }).shape(E(x, slotY(hang, x) + 13, 7, 8), i % 2 ? '#ffd98a' : '#ffb7a0', { ink: '#8a5f6c', w: 0.6 }); }
    // 屋台の台
    for (const [s, a, b] of [[s1, '#f2a095', '#fff3e0'], [s2, '#fff3e0', '#9cc4dc']]) { const d = board(p, s, 2, 598, 42, a, { ink: '#8a6a7c' }); p.clip(d, () => { for (let i = 0; i < 13; i += 2) p.fill(R(i * 48 + 2, s.y - 4, 48, 60, 0), b, { flat: true, off: 0 }); }).line(d, 0.8, '#8a6a7c'); board(p, s, 0, 600, 9, '#c9966a', { ink: '#8a6a5c' }); }
    const d = board(p, fl, -10, 610, 50, '#a79bbd', { ink: '#7a6c96' }); p.clip(d, () => { for (let i = 0; i < 12; i++) p.shape(E(24 + i * 54, fl.y + 16, 24, 9), i % 2 ? '#bab0cc' : '#b0a5c4', { ink: '#8a7ea6', w: 0.6 }); });
  },
};

const cache = new Map();
// 背景を k 倍の canvas にして返す
export function sceneCanvas(id, k) {
  const key = `${id}@${k.toFixed(3)}`;
  if (!cache.has(key)) {
    if (cache.size > 8) cache.clear();
    const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const g = c.getContext('2d'); g.scale(k, k);
    D[id](new Pen(g, { seed: 21, amp: 1.3, lw: 2.2, off: 1.6 }), SCENES[id].rows);
    cache.set(key, c);
  }
  return cache.get(key);
}
export { dark, light };
