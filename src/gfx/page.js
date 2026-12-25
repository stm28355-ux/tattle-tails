// 1ページの絵を作る：背景・つるすひも・物。物の絵は、同じ物を2回描かないように取っておく。
import { ART_H, ART_W, BOX, SCENES, slotY } from '../core/scenes.js';
import { drawThing } from './things.js';
import { drawCritter, drawTail } from './critters.js';
import { sceneCanvas } from './scenes.js';

const cache = new Map();
function keep(key, w, h, draw) {
  if (!cache.has(key)) { if (cache.size > 420) cache.clear(); const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); draw(c.getContext('2d')); cache.set(key, c); }
  return cache.get(key);
}
const PAD = 8;
export function thingSprite(t, k) {
  const px = BOX * k; const s = px / 100;
  return keep(`t:${t.kind}:${t.color}:${t.pat}:${t.face}:${t.part ? 1 : 0}:${px.toFixed(1)}`, px + PAD * 2 * k, px + PAD * 2 * k, (g) => { g.translate(PAD * k, PAD * k); g.scale(s, s); drawThing(g, t); });
}
export function critterSprite(id, size, blink = false) { return keep(`c:${id}:${size.toFixed(1)}:${blink}`, size * 1.4, size * 1.2, (g) => { g.translate(size * 0.2, size * 0.17); g.scale(size / 200, size / 200); drawCritter(g, id, { blink }); }); }
export function tailSprite(id, size, ghost = false) { return keep(`l:${id}:${size.toFixed(1)}:${ghost}`, size * 1.2, size * 1.2, (g) => { g.translate(size * 0.1, size * 0.1); g.scale(size / 100, size / 100); drawTail(g, id, ghost); }); }

// 物のまん中の下（床に着く所）と、まん中
export function spot(scene, t) { const r = SCENES[scene].rows[t.row]; const x = r.xs[t.col]; const y = slotY(r, x); const hang = r.type === 'hang'; const foot = hang ? y + 20 + BOX : y + 1; return { x, foot, cx: x, cy: foot - BOX / 2, hang, beam: y }; }

// 物1つを描く。o：{ dx, dy, rot, sx, sy, a }（動きのための、ずらし）
export function paintThing(g, scene, t, k, o = {}, tailId = null) {
  const s = spot(scene, t); const size = (t.size ?? 1); const lift = t.float ? 26 : 0;
  const px = BOX + PAD * 2;
  if (s.hang) { g.strokeStyle = scene === 'festival' ? '#4c3f63' : '#8a6a5c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(s.x, s.beam + 2); g.quadraticCurveTo(s.x + (o.dx ?? 0) * 0.3, s.beam + 20, s.x + (o.dx ?? 0), t.gone ? s.beam + 52 : s.foot - BOX * (size > 1 ? 0.7 : 0.6) - lift * 0.6); g.stroke(); if (t.gone) { g.beginPath(); g.arc(s.x, s.beam + 56, 4, 0, 7); g.stroke(); } }
  if (t.gone) return;
  if (!s.hang) { g.save(); g.globalAlpha = 0.18; g.fillStyle = '#4a2336'; g.beginPath(); g.ellipse(s.x + 2, s.foot + 0.5, (BOX / 2.6) * size * (t.float ? 0.7 : 1), 4, 0, 0, 7); g.fill(); g.restore(); }
  g.save();
  g.translate(s.x + (o.dx ?? 0), (s.hang ? s.beam + 24 : s.foot) + (o.dy ?? 0) - lift);
  g.rotate((((t.tilt ?? 0) + (o.rot ?? 0)) * Math.PI) / 180);
  g.scale(size * (o.sx ?? 1), size * (o.sy ?? 1)); if (o.a !== undefined) g.globalAlpha = o.a;
  const top = s.hang ? -4 : -BOX;
  if (tailId) { const ts = tailSprite(tailId, 46 * k); g.save(); g.translate(BOX * 0.3, top + BOX * 0.72); g.rotate(0.95 + (o.wag ?? 0)); g.drawImage(ts, -46 * 0.6, -46 * 1.06, 46 * 1.2, 46 * 1.2); g.restore(); }
  g.drawImage(thingSprite(t, k), -px / 2, top - PAD, px, px);
  g.restore();
}
// ページぜんぶ（動きなし）。k は 1 の絵の点が画面の何点か
export function paintPage(g, scene, things, k, tails = {}) {
  g.save(); g.scale(k, k);
  g.drawImage(sceneCanvas(scene, k), 0, 0, ART_W, ART_H);
  things.forEach((t, i) => paintThing(g, scene, t, k, {}, tails[i]));
  g.restore();
}
