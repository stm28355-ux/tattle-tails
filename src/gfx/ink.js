// 絵本のペン。少しゆれる墨の線と、線からわずかにずれた色（古い刷り物の絵本のような手ざわり）を、canvas に描く。
// 形は「M C L Q Z」の文字列か、E（だ円）・R（角丸の四角）で渡す。大きさは物が 100×100、動物が 200×200。
export const INK = '#3d2a33';
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const x0 = Math.floor(x); const y0 = Math.floor(y); const u = x - x0; const v = y - y0; const a = u * u * (3 - 2 * u); const b = v * v * (3 - 2 * v);
  return (hash(x0, y0) * (1 - a) + hash(x0 + 1, y0) * a) * (1 - b) + (hash(x0, y0 + 1) * (1 - a) + hash(x0 + 1, y0 + 1) * a) * b;
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (l) => `#${l.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
export const blend = (a, b, t) => { const p = rgb(a); const q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
export const dark = (c, t = 0.25) => blend(c, '#4a2336', t);
export const light = (c, t = 0.4) => blend(c, '#fffaf0', t);

export const E = (cx, cy, rx, ry = rx, rot = 0) => {
  const n = Math.max(16, Math.round((rx + ry) * 0.6)); const c = Math.cos((rot * Math.PI) / 180); const s = Math.sin((rot * Math.PI) / 180);
  return [{ closed: true, p: Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - 1.2; const x = Math.cos(a) * rx; const y = Math.sin(a) * ry; return [cx + x * c - y * s, cy + x * s + y * c]; }) }];
};
export const R = (x, y, w, h, r = 4) => `M${x + r} ${y} L${x + w - r} ${y} Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} L${x + r} ${y + h} Q${x} ${y + h} ${x} ${y + h - r} L${x} ${y + r} Q${x} ${y} ${x + r} ${y} Z`;
export const G = (...l) => l.flatMap((d) => flat(d)); // いくつかの形を1つにまとめる（重なりは穴になる）

export function flat(d) {
  if (typeof d !== 'string') return d;
  const out = []; let cur = null; let x = 0; let y = 0;
  const tok = d.match(/[MLCQZ]|-?\d*\.?\d+/g); let i = 0; let cmd = '';
  const num = () => Number(tok[i++]);
  const seg = (n, f) => { for (let k = 1; k <= n; k++) cur.p.push(f(k / n)); };
  while (i < tok.length) {
    if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M') { x = num(); y = num(); cur = { closed: false, p: [[x, y]] }; out.push(cur); cmd = 'L'; }
    else if (cmd === 'L') { const a = num(); const b = num(); const X = x; const Y = y; seg(Math.max(1, Math.round(Math.hypot(a - x, b - y) / 5)), (t) => [X + (a - X) * t, Y + (b - Y) * t]); x = a; y = b; }
    else if (cmd === 'C') { const v = [num(), num(), num(), num(), num(), num()]; const X = x; const Y = y; const L = Math.hypot(v[0] - x, v[1] - y) + Math.hypot(v[2] - v[0], v[3] - v[1]) + Math.hypot(v[4] - v[2], v[5] - v[3]); seg(Math.max(4, Math.round(L / 5)), (t) => { const u = 1 - t; const a = u * u * u; const b = 3 * u * u * t; const c = 3 * u * t * t; const e = t * t * t; return [a * X + b * v[0] + c * v[2] + e * v[4], a * Y + b * v[1] + c * v[3] + e * v[5]]; }); x = v[4]; y = v[5]; }
    else if (cmd === 'Q') { const v = [num(), num(), num(), num()]; const X = x; const Y = y; const L = Math.hypot(v[0] - x, v[1] - y) + Math.hypot(v[2] - v[0], v[3] - v[1]); seg(Math.max(3, Math.round(L / 5)), (t) => { const u = 1 - t; return [u * u * X + 2 * u * t * v[0] + t * t * v[2], u * u * Y + 2 * u * t * v[1] + t * t * v[3]]; }); x = v[2]; y = v[3]; }
    else if (cmd === 'Z') { cur.closed = true; const [a, b] = cur.p[0]; if (Math.hypot(a - x, b - y) < 1) cur.p.pop(); [x, y] = [a, b]; cmd = ''; if (i < tok.length && !/[A-Z]/.test(tok[i])) throw new Error(`形の書き間違い：${d}`); }
  }
  return out;
}

let grain = null;
function grainOf() {
  if (grain) return grain;
  const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); const im = g.createImageData(160, 160);
  for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
    const v = 0.5 * hash(x, y) + 0.5 * hash(Math.floor((x + y) / 2), Math.floor((x - y + 320) / 5) + 999); // 色えんぴつの細かい筋
    const k = (y * 160 + x) * 4; const on = v > 0.5; im.data[k] = im.data[k + 1] = im.data[k + 2] = on ? 255 : 60; im.data[k + 3] = Math.abs(v - 0.5) * 92;
  }
  g.putImageData(im, 0, 0); grain = c; return c;
}

export class Pen {
  constructor(ctx, { seed = 0, amp = 0.9, lw = 2.7, off = 1.3 } = {}) { Object.assign(this, { ctx, seed, amp, lw, off }); }

  pts(d, dx = 0, dy = 0) {
    const { amp, seed } = this;
    return flat(d).map((s) => ({ closed: s.closed, p: s.p.map(([x, y]) => [x + dx + (noise(x * 0.07 + seed, y * 0.07) - 0.5) * 2 * amp, y + dy + (noise(x * 0.07 + 50, y * 0.07 + seed) - 0.5) * 2 * amp]) }));
  }

  path(d, dx, dy) {
    const P = new Path2D();
    for (const { p, closed } of this.pts(d, dx, dy)) {
      if (p.length < 3) { P.moveTo(...p[0]); if (p[1]) P.lineTo(...p[1]); continue; }
      const n = p.length; const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (closed) { P.moveTo(...m(p[n - 1], p[0])); for (let i = 0; i < n; i++) P.quadraticCurveTo(...p[i], ...m(p[i], p[(i + 1) % n])); P.closePath(); } else { P.moveTo(...p[0]); for (let i = 1; i < n - 1; i++) P.quadraticCurveTo(...p[i], ...m(p[i], p[i + 1])); P.lineTo(...p[n - 1]); }
    }
    return P;
  }

  // 色をぬる：地の色 → 左上の明るさと右下の影 → 色えんぴつの粒 → ふちの色だまり
  fill(d, color, { flat: plain = false, a = 1, off = this.off, edge = 0.4 } = {}) {
    const { ctx } = this; const P = this.path(d, off, off);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fill(P, 'evenodd');
    if (!plain) {
      const all = flat(d).flatMap((s) => s.p); const x0 = Math.min(...all.map((q) => q[0])); const x1 = Math.max(...all.map((q) => q[0])); const y0 = Math.min(...all.map((q) => q[1])); const y1 = Math.max(...all.map((q) => q[1]));
      ctx.clip(P, 'evenodd');
      const g = ctx.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.7, y1);
      g.addColorStop(0, 'rgba(255,250,235,.34)'); g.addColorStop(0.45, 'rgba(255,250,235,0)'); g.addColorStop(0.6, 'rgba(90,30,60,0)'); g.addColorStop(1, 'rgba(90,30,60,.2)');
      ctx.fillStyle = g; ctx.fillRect(x0 - 4, y0 - 4, x1 - x0 + 10, y1 - y0 + 10);
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = ctx.createPattern(grainOf(), 'repeat'); ctx.globalAlpha = a; ctx.save(); ctx.scale(0.5, 0.5); ctx.fillRect(x0 * 2 - 8, y0 * 2 - 8, (x1 - x0) * 2 + 20, (y1 - y0) * 2 + 20); ctx.restore();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a * edge; ctx.strokeStyle = dark(color, 0.32); ctx.lineWidth = this.lw * 1.9; ctx.stroke(P);
    }
    ctx.restore(); return this;
  }

  // 墨の線：太さが少しゆれる
  line(d, w = 1, color = INK, a = 1) {
    const { ctx } = this; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const { p, closed } of this.pts(d)) {
      const q = closed ? [...p, p[0], p[1] ?? p[0]] : p;
      const m = (i) => [(q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2];
      if (q.length < 3) { ctx.lineWidth = w * this.lw; ctx.beginPath(); ctx.moveTo(...q[0]); ctx.lineTo(...(q[1] ?? [q[0][0] + 0.1, q[0][1]])); ctx.stroke(); continue; }
      for (let i = 0; i < q.length - 1; i++) {
        ctx.lineWidth = w * this.lw * (0.72 + 0.56 * noise(q[i][0] * 0.05 + 7 + this.seed, q[i][1] * 0.05 + 3));
        ctx.beginPath();
        if (i === 0) { ctx.moveTo(...(closed ? m(0) : q[0])); if (!closed) ctx.lineTo(...m(0)); } else if (i < q.length - 1) { ctx.moveTo(...m(i - 1)); if (i === q.length - 1) ctx.lineTo(...q[i]); else ctx.quadraticCurveTo(...q[i], ...m(i)); }
        ctx.stroke();
      }
      if (!closed) { ctx.beginPath(); ctx.moveTo(...m(q.length - 2)); ctx.lineTo(...q.at(-1)); ctx.stroke(); }
    }
    ctx.restore(); return this;
  }

  shape(d, color, o = {}) { this.fill(d, color, o); this.line(d, o.w ?? 1, o.ink); return this; }

  clip(d, fn) { this.ctx.save(); this.ctx.clip(this.path(d, this.off, this.off), 'evenodd'); fn(); this.ctx.restore(); return this; }

  // 物のもよう：しま・水玉
  pattern(d, pat, color, { step = 15, rot = 0 } = {}) {
    if (pat !== 's' && pat !== 'd') return this;
    const { ctx } = this; const all = flat(d).flatMap((s) => s.p); const x0 = Math.min(...all.map((q) => q[0])); const x1 = Math.max(...all.map((q) => q[0])); const y0 = Math.min(...all.map((q) => q[1])); const y1 = Math.max(...all.map((q) => q[1]));
    this.clip(d, () => {
      ctx.fillStyle = color; ctx.globalAlpha = 0.93;
      const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2; const L = Math.hypot(x1 - x0, y1 - y0) / 2 + 8;
      ctx.translate(cx, cy); ctx.rotate((rot * Math.PI) / 180);
      if (pat === 's') for (let y = -L; y < L; y += step) ctx.fillRect(-L, y + step * 0.28, L * 2, step * 0.44);
      else for (let j = 0, y = -L; y < L; y += step * 0.86, j++) for (let x = -L + (j % 2) * step * 0.55; x < L; x += step * 1.1) { ctx.beginPath(); ctx.arc(x, y, step * 0.27, 0, 7); ctx.fill(); }
    });
    return this;
  }

  shine(x, y, rx, ry = rx, rot = -30, a = 0.75) { const { ctx } = this; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, (rot * Math.PI) / 180, 0, 7); ctx.fill(); ctx.restore(); return this; }

  dot(x, y, r, color = INK) { const { ctx } = this; ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.04, 0, 0, 7); ctx.fill(); ctx.restore(); return this; }

  // 向きを変えて描く
  at(x, y, rot, s, fn) { const { ctx } = this; ctx.save(); ctx.translate(x, y); ctx.rotate((rot * Math.PI) / 180); ctx.scale(Array.isArray(s) ? s[0] : s, Array.isArray(s) ? s[1] : s); fn(this); ctx.restore(); return this; }
}
