// 見開きの2まいの絵と、その上を飛ぶ物（つかまえた子・けむり・星）を描く。何を描くかは main.js が view で渡す。
import { ART_H, ART_W, BOX } from '../core/scenes.js';
import { KINDS } from '../core/things.js';
import { rightThings } from '../core/page.js';
import { sceneCanvas } from '../gfx/scenes.js';
import { critterSprite, paintThing, spot, tailSprite } from '../gfx/page.js';
import { font, RED, drawCross, drawHanamaru, drawRing, star } from '../gfx/room.js';
import { INK } from '../gfx/ink.js';

const $ = (q) => document.querySelector(q);
// ページの大きさ（絵 600×510 のまわりに紙のふち、下に文の帯）
export const PAGE = { W: 624, H: 592, X: 12, Y: 12, BAND: 62 };
export const lay = { k: 1, tall: false, dpr: 1, W: 0, H: 0 };
const cv = [null, null]; const cx = [null, null];
let fx = null; let fg = null;
let page = null; let view = null; let dirty = true; let liveUntil = 0;
const drawn = new Map(); // 印が描かれ始めた時刻（印ののびる動き）
const wig = new Map(); // 物 → { t0, dur, kind }
let hover = null; // { side, i }
const items = []; // 上を飛ぶ物
const T = () => performance.now();
export const touch = (ms = 0) => { dirty = true; liveUntil = Math.max(liveUntil, T() + ms); };

export function initStage() {
  cv[0] = $('.page.left .art'); cv[1] = $('.page.right .art'); cx[0] = cv[0].getContext('2d'); cx[1] = cv[1].getContext('2d');
  fx = $('#fx'); fg = fx.getContext('2d');
  layout();
}

export function layout() {
  const W = innerWidth; const H = innerHeight; const tall = H > W * 1.05; const dpr = Math.min(2, devicePixelRatio || 1);
  const root = document.documentElement.style;
  let k;
  if (tall) k = Math.min((W - 10) / ART_W, (H - 46 - 58 - 108 - 14) / (ART_H * 2 + 6));
  else { const large = H >= 900 && W >= 1500; const bar = H < 480 ? 50 : large ? 118 : 84; const side = large ? 112 : W >= 1100 ? 80 : W < 900 ? 54 : 62; lay.side = side; k = Math.min((W - side * 2) / (PAGE.W * 2), (H - bar - 14) / PAGE.H); root.setProperty('--bar', `${bar}px`); root.setProperty('--side', `${side}px`); }
  Object.assign(lay, { k, tall, dpr, W, H });
  document.body.dataset.shape = tall ? 'tall' : 'wide'; document.body.toggleAttribute('data-small', H < 480 || W < 480); document.body.toggleAttribute('data-big', !tall && H >= 900 && W >= 1500);
  root.setProperty('--k', k.toFixed(4));
  for (const c of cv) { c.width = Math.round(ART_W * k * dpr); c.height = Math.round(ART_H * k * dpr); c.style.width = `${ART_W * k}px`; c.style.height = `${ART_H * k}px`; }
  fx.width = W * dpr; fx.height = H * dpr; fx.style.width = `${W}px`; fx.style.height = `${H}px`;
  touch();
}

// view：{ found, wrong, circles, names, glow（物→化けた子）, quiet }
export function setPage(p, v) { if (p !== page) { drawn.clear(); wig.clear(); hover = null; } page = p; view = v; touch(400); }
export const setHover = (h) => { if (h?.i !== hover?.i || h?.side !== hover?.side) { hover = h; touch(); } };
export const getHover = () => hover;
export function wiggle(i, dur = 700, kind = 'rustle') { wig.set(i, { t0: T(), dur, kind }); touch(dur + 60); }
export function forgetMark(i) { drawn.delete(i); }

function offsets(i) {
  const w = wig.get(i); if (!w) return {};
  const u = (T() - w.t0) / w.dur; if (u >= 1) { wig.delete(i); return {}; }
  const d = 1 - u;
  if (w.kind === 'shake') return { dx: Math.sin(u * 40) * 9 * d };
  if (w.kind === 'pop') { const s = 1 + Math.sin(u * Math.PI * 3) * 0.16 * d; return { sx: s, sy: 2 - s }; }
  return { rot: Math.sin(u * 32) * 9 * d, dy: -Math.abs(Math.sin(u * 16)) * 7 * d };
}
const progress = (key, dur) => { if (!drawn.has(key)) drawn.set(key, T()); const q = Math.min(1, (T() - drawn.get(key)) / dur); if (q < 1) touch(40); return q; };

function tag(g, t, scale, strong) {
  const name = KINDS[t.kind].name; const s = spot(page.scene, t); const px = Math.max(strong ? 17 : 14.5, (strong ? 12.5 : 10.5) / lay.k);
  g.font = font(px); const w = g.measureText(name).width + px * 0.9; const h = px * 1.42; const y = s.foot + (s.hang ? 4 : 1); const x = Math.max(w / 2 + 3, Math.min(ART_W - w / 2 - 3, s.x));
  const yy = Math.min(y, ART_H - h - 1);
  g.save(); g.fillStyle = strong ? '#fff3c4' : 'rgba(255,250,236,.94)'; g.strokeStyle = INK; g.lineWidth = strong ? 1.8 : 1.1; g.beginPath(); g.roundRect(x - w / 2, yy, w, h, 4); g.fill(); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x, yy + h * 0.54); g.restore();
}

function side(n) {
  const g = cx[n]; const { k, dpr } = lay; const kk = k * dpr;
  g.setTransform(kk, 0, 0, kk, 0, 0);
  g.drawImage(sceneCanvas(page.scene, kk), 0, 0, ART_W, ART_H);
  const things = n ? rightThings(page, view.found) : page.things;
  const tails = n ? Object.fromEntries(page.fakes.filter((f) => f.tell === 'tail' && !view.found.includes(f.i)).map((f) => [f.i, f.who])) : {};
  const put = (t, i) => paintThing(g, page.scene, t, kk, n ? { ...offsets(i), wag: Math.sin(T() / 260 + i) * 0.16 } : {}, tails[i]);
  if (Object.keys(tails).length) touch(60);
  things.forEach(put);
  if (view.glow) {
    // 答えあわせ：絵を暗くして、当てはまる物だけを明るく出す
    g.fillStyle = 'rgba(38,24,58,.56)'; g.fillRect(0, 0, ART_W, ART_H);
    things.forEach((t, i) => { const c = view.glow[i]; if (!c) return; const s = spot(page.scene, t); const y = s.hang ? s.beam + 20 + BOX / 2 : s.cy; const q = g.createRadialGradient(s.x, y, 8, s.x, y, 62); q.addColorStop(0, c.color); q.addColorStop(0.55, c.color.replace(/[\d.]+\)$/, '.42)')); q.addColorStop(1, c.color.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(s.x - 64, y - 64, 128, 128); put(t, i); });
  }
  if (view.names || view.glow) things.forEach((t, i) => { if ((view.glow ? view.glow[i] : !n) && !t.gone) tag(g, t, k, false); });
  // 印
  const mark = (i, fn) => { const s = spot(page.scene, page.things[i]); g.save(); g.translate(s.x, s.hang ? s.beam + 22 + BOX / 2 : s.cy - 1); if (!n) g.globalAlpha = 0.5; fn(); g.restore(); };
  if (!view.glow || n) {
    for (const i of view.found) mark(i, () => drawHanamaru(g, 46, progress(`f${i}`, 420), 4));
    for (const i of view.wrong) mark(i, () => drawCross(g, 44, progress(`w${i}`, 260), 6));
    for (const i of view.circles) mark(i, () => drawRing(g, 49, (i * 1.7) % 6, progress(`c${i}`, 230), n ? 5.4 : 4));
  }
  if (hover && !view.glow) { const t = things[hover.i]; if (hover.side === n) { const s = spot(page.scene, t); g.save(); g.globalAlpha = 0.85; g.strokeStyle = '#fff8dc'; g.setLineDash([7, 6]); g.lineWidth = 3; g.beginPath(); g.arc(s.x, s.hang ? s.beam + 22 + BOX / 2 : s.cy - 1, 50, 0, 7); g.stroke(); g.restore(); tag(g, page.things[hover.i], k, true); } }
}

// 押した所の物（どちらのページでも）
export function hit(e) {
  if (!page) return null;
  for (const n of [0, 1]) {
    const r = cv[n].getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * ART_W; const y = ((e.clientY - r.top) / r.height) * ART_H;
    if (x < 0 || y < 0 || x > ART_W || y > ART_H) continue;
    let best = null; let bd = 1e9;
    page.things.forEach((t, i) => { const s = spot(page.scene, t); const cy = s.hang ? s.beam + 22 + BOX / 2 : s.cy; const d = Math.hypot((x - s.x) * 1.05, y - cy); if (d < bd) { bd = d; best = i; } });
    return bd < 60 ? { side: n, i: best } : { side: n, i: null };
  }
  return null;
}
export function screenSpot(i, n = 1) { const r = cv[n].getBoundingClientRect(); const s = spot(page.scene, page.things[i]); const q = r.width / ART_W; return { x: r.left + s.x * q, y: r.top + (s.hang ? s.beam + 20 + BOX / 2 : s.cy) * q, q }; }

// ---- 上を飛ぶ物 ----
export const fly = (dur, draw, { wait = 0, done } = {}) => items.push({ t0: T() + wait, dur, draw, done });
export const clearFly = () => { items.length = 0; };
const ease = (u) => 1 - (1 - u) ** 3;
export function poof(x, y, s = 1, color = '#fffaf0') { const l = Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2 + Math.random(), r: 16 + Math.random() * 12, d: 34 + Math.random() * 20 })); fly(420, (g, u) => { g.globalAlpha = (1 - u) * 0.95; g.fillStyle = color; g.strokeStyle = 'rgba(61,42,51,.5)'; g.lineWidth = 1.5; for (const p of l) { const e = ease(u); g.beginPath(); g.arc(x + Math.cos(p.a) * p.d * e * s, y + Math.sin(p.a) * p.d * e * s, p.r * s * (0.5 + 0.5 * e) * (1 - u * 0.4), 0, 7); g.fill(); g.stroke(); } }); }
export function sparks(x, y, n = 14, s = 1, colors = ['#ffd65c', '#fff3c4', '#ff9f7a']) { const l = Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2 + Math.random() * 0.5, v: (60 + Math.random() * 90) * s, r: (5 + Math.random() * 7) * s, c: colors[i % colors.length], w: Math.random() * 6 })); fly(800, (g, u) => { const e = ease(u); for (const p of l) { g.save(); g.globalAlpha = 1 - u * u; g.translate(x + Math.cos(p.a) * p.v * e, y + Math.sin(p.a) * p.v * e + 60 * s * u * u); g.rotate(p.w + u * 5); star(g, 0, 0, p.r, p.c); g.restore(); } }); }
// つかまえた子：化けていた物の所から飛び出して、下の枠へ
export function jump(id, from, to, size, slot, dur = 900) {
  fly(dur, (g, u) => {
    const a = Math.min(1, u / 0.3); const b = Math.max(0, (u - 0.46) / 0.54); const e = b * b * (3 - 2 * b);
    const hop = Math.sin(Math.min(1, u / 0.46) * Math.PI) * size * 0.55; const pop = a < 1 ? a * (1.9 - 0.9 * a) : 1;
    const x = from.x + (to.x - from.x) * e; const y = from.y + (to.y - from.y) * e - hop - Math.sin(e * Math.PI) * 60; const s = (size + (slot - size) * e) * pop;
    if (s < 2) return; const im = critterSprite(id, size * lay.dpr, u < 0.2); g.translate(x, y); g.rotate(Math.sin(e * Math.PI) * 0.35); g.drawImage(im, -s * 0.7, -s * 0.6, s * 1.4, s * 1.2);
  });
}
export function words(text, x, y, { size = 26, color = RED, dur = 900, rise = 40, wait = 0, edge = '#fffaf0', rot = 0 } = {}) {
  fly(dur, (g, u) => { const a = Math.min(1, u * 7); const s = size * (a < 1 ? 0.4 + a * 0.85 : 1.25 - Math.min(0.25, (u - 1 / 7) * 1.6)); g.globalAlpha = u > 0.75 ? (1 - u) * 4 : 1; g.translate(x, y - rise * ease(u)); g.rotate(rot); g.font = font(s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = s * 0.34; g.strokeText(text, 0, 0); g.strokeStyle = edge; g.lineWidth = s * 0.2; g.strokeText(text, 0, 0); g.fillStyle = color; g.fillText(text, 0, 0); }, { wait });
}
// 「一発」の大きなはんこ
export function stamp(text, x, y, r, dur = 1500) {
  fly(dur, (g, u) => {
    const a = Math.min(1, u / 0.13); const s = 2.4 - 1.4 * ease(a); g.globalAlpha = u > 0.82 ? (1 - u) / 0.18 : Math.min(1, a * 1.4); g.translate(x, y); g.rotate(-0.16); g.scale(s, s);
    g.fillStyle = 'rgba(255,248,228,.95)'; g.beginPath(); g.arc(0, 0, r * 1.06, 0, 7); g.fill(); g.strokeStyle = RED; g.lineWidth = r * 0.09; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = r * 0.03; g.beginPath(); g.arc(0, 0, r * 0.86, 0, 7); g.stroke();
    g.fillStyle = RED; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(r * 0.82); g.fillText(text, 0, r * 0.03);
  });
}

let had = false;
export function tick() {
  const t = T();
  if (page && document.body.dataset.screen === 'read' && (dirty || t < liveUntil)) { dirty = false; side(0); side(1); }
  if (items.length || had) {
    fg.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0); fg.clearRect(0, 0, lay.W, lay.H); had = items.length > 0;
    for (const o of [...items]) { const u = (t - o.t0) / o.dur; if (u < 0) continue; if (u >= 1) { items.splice(items.indexOf(o), 1); o.done?.(); continue; } fg.save(); o.draw(fg, u); fg.restore(); }
  }
}
// めくる前の見た目を、紙の両面に写す
export function copyPage(n) { const c = document.createElement('canvas'); c.width = cv[n].width; c.height = cv[n].height; c.getContext('2d').drawImage(cv[n], 0, 0); c.className = 'art'; c.style.cssText = cv[n].style.cssText; return c; }
export function paintNow() { if (page) { dirty = false; side(0); side(1); } }
export { critterSprite, tailSprite };
