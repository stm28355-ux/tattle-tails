// 遊び方の絵。ゲームの本物の絵で作る（640×220）
import { KINDS, CATS } from '../core/things.js';
import { chain } from '../core/game.js';
import { TELLS } from '../core/habits.js';
import { drawThing } from '../gfx/things.js';
import { font, RIB, drawCandle, drawHanamaru, drawRibbon, drawRing } from '../gfx/room.js';
import { INK } from '../gfx/ink.js';
import { drawCritter, drawTail } from '../gfx/critters.js';
import { CAT_SAMPLES } from './glossary-data.js';
import { lay } from './stage.js';

const fig = (draw, w = 640, h = 220) => () => { const c = document.createElement('canvas'); c.width = w * lay.dpr; c.height = h * lay.dpr; c.style.width = `${w}px`; const g = c.getContext('2d'); g.scale(lay.dpr, lay.dpr); draw(g); return c; };
const thing = (g, x, y, s, t, o = {}) => { g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((s / 100) * (o.k ?? 1), (s / 100) * (o.k ?? 1)); g.translate(-50, -50); if (o.tail) { g.save(); g.translate(62, 6); g.rotate(0.5); g.scale(0.55, 0.55); drawTail(g, o.tail); g.restore(); } drawThing(g, { pat: 'n', face: 'R', ...t }); g.restore(); };
const pet = (g, id, x, y, s) => { g.save(); g.translate(x - s / 2, y - s / 2); g.scale(s / 200, s / 200); drawCritter(g, id); g.restore(); };
const tail = (g, id, x, y, s) => { g.save(); g.translate(x - s / 2, y - s / 2); g.scale(s / 100, s / 100); drawTail(g, id); g.restore(); };
const ring = (g, x, y, r, seed = 0) => { g.save(); g.translate(x, y); drawRing(g, r, seed, 1, 5); g.restore(); };
const text = (g, s, x, y, size = 18, color = INK, align = 'center') => { g.font = font(size); g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y); };
const arrow = (g, x, y, w = 34) => { g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.moveTo(x + w - 11, y - 9); g.lineTo(x + w, y); g.lineTo(x + w - 11, y + 9); g.stroke(); };
const paper = (g, x, y, w, h) => { g.fillStyle = '#fffaf0'; g.strokeStyle = '#c9a878'; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill(); g.stroke(); };
const A = { kind: 'apple', color: 'r' }; const B = { kind: 'boots', color: 'b' };

export const FIGS = {
  cycle: fig((g) => { paper(g, 16, 24, 220, 172); paper(g, 244, 24, 220, 172); thing(g, 78, 104, 92, A); thing(g, 172, 104, 92, B); thing(g, 306, 104, 92, A, { rot: 0.42 }); thing(g, 402, 104, 92, B); ring(g, 306, 104, 54); text(g, 'もとの絵', 126, 178, 16); text(g, 'ばけた絵', 354, 178, 16); arrow(g, 476, 110); pet(g, 'cow', 574, 104, 116); }),
  deep: fig((g) => { const l = [['apple', 'r', 0.4], ['bread', 't', 0, 1.3], ['cookie', 't'], ['boots', 'b']]; l.forEach(([kind, color, rot = 0, k = 1], i) => { const x = 82 + i * 150; paper(g, x - 66, 40, 132, 122); thing(g, x, 100, 84, { kind, color }, { rot, k }); if (i < 2) { ring(g, x, 100, 52, i); text(g, '見える', x, 184, 17); } if (i === 2) { ring(g, x, 100, 52, 2); text(g, '見えない（食べ物）', x, 184, 16, '#c46a08'); } if (i === 3) text(g, 'ほんもの', x, 184, 17); }); }),
  chain: fig((g) => { for (let i = 0; i < 6; i++) { const x = 58 + i * 104; pet(g, 'hamster', x, 78, 82); text(g, `×${chain(i + 1)}`, x, 158, 22 + i * 5, i < 3 ? '#e0322b' : '#c46a08'); } }),
  one: fig((g) => { for (let i = 0; i < 4; i++) { thing(g, 66 + i * 84, 104, 72, { kind: ['apple', 'cherry', 'berry', 'tomato'][i] in KINDS ? ['apple', 'cherry', 'berry', 'tomato'][i] : 'apple', color: 'r' }); ring(g, 66 + i * 84, 104, 41, i); } arrow(g, 374, 106); g.save(); g.translate(494, 106); g.rotate(-0.12); g.strokeStyle = '#e0322b'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 62, 0, 7); g.stroke(); text(g, '一発', 0, 2, 50, '#e0322b'); g.restore(); text(g, '×1 → ×2', 494, 194, 22, '#c46a08'); }),
  candle: fig((g) => { for (let i = 0; i < 3; i++) { g.save(); g.translate(110 + i * 150, 18); g.scale(1.5, 1.5); drawCandle(g, i < 2 ? 1 : 0, 1.2, i, 0); g.restore(); } }),
  tails: fig((g) => { ['tanuki', 'kitsune', 'chameleon', 'peacock', 'chipmunk'].forEach((id, i) => { tail(g, id, 74 + i * 122, 104, 104); }); }),
  tells: fig((g) => { const t = { kind: 'cup', color: 'b' }; const l = { color: [{ ...t, color: 'r' }], gone: null, tilt: [t, { rot: 0.42 }], swap: [{ kind: 'duck' in KINDS ? 'duck' : 'bell', color: 'y' }], flip: [{ ...t, face: 'L' }], size: [t, { k: 0.62 }], float: [t, { up: 16 }], pat: [{ ...t, pat: 's' }], part: [{ ...t, part: 1 }] }; paper(g, 12, 62, 98, 96); thing(g, 61, 110, 70, t); text(g, 'もと', 61, 176, 15); Object.keys(TELLS).forEach((id, i) => { const x = 164 + (i % 5) * 104; const y = 56 + Math.floor(i / 5) * 106; const o = l[id]; if (o) thing(g, x, y - (o[1]?.up ?? 0), 62, o[0], o[1] ?? {}); g.strokeStyle = '#c9a878'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 38, y + 34); g.lineTo(x + 38, y + 34); g.stroke(); text(g, TELLS[id].name, x, y + 46, 14); }); }),
  cats: fig((g) => { Object.entries(CAT_SAMPLES).forEach(([c, l], i) => { const x = 14 + (i % 2) * 314; const y = 32 + Math.floor(i / 2) * 53; text(g, CATS[c], x, y, 15, INK, 'left'); l.slice(0, 4).forEach((kind, j) => thing(g, x + 132 + j * 48, y, 44, { kind, color: KINDS[kind].colors[(i + j) % KINDS[kind].colors.length] })); }); }),
  hint: fig((g) => { paper(g, 40, 56, 330, 90); text(g, 'ヒント：かたちを 見てごらん', 205, 101, 20); thing(g, 500, 88, 96, { kind: 'bell', color: 'y' }); g.fillStyle = '#fff3c4'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.roundRect(456, 146, 88, 30, 5); g.fill(); g.stroke(); text(g, KINDS.bell.name, 500, 162, 18); }),
  ribbon: fig((g) => { Object.keys(RIB).forEach((id, i) => { g.save(); g.translate(76 + i * 140, 26); g.scale(2.1, 2.1); drawRibbon(g, id); g.restore(); }); g.save(); g.translate(596, 60); g.scale(0.6, 0.6); drawHanamaru(g, 50); g.restore(); }),
};
