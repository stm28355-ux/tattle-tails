// 本をえらぶ所：ふとんの上に、本7冊としっぽ帖。つかまえた子が、まわりで ねている。
import * as G from '../core/game.js';
import { CRITTERS, CRITTER_IDS } from '../core/habits.js';
import { dice } from '../core/rng.js';
import { COVER, LOGO, font, drawCover, drawLogo, drawRibbon, drawRing } from '../gfx/room.js';
import { num } from './format.js';
import { critterSprite, fly, lay, tailSprite } from './stage.js';

const $ = (q) => document.querySelector(q);
export function canvas(w, h, k, draw) { const c = document.createElement('canvas'); c.width = Math.ceil(w * k * lay.dpr); c.height = Math.ceil(h * k * lay.dpr); c.style.width = `${w * k}px`; c.style.height = `${h * k}px`; const g = c.getContext('2d'); g.scale(k * lay.dpr, k * lay.dpr); draw(g); return c; }
const ROT = [-2.4, 1.6, -1.2, 2.2, 1.4, -1.8, 2, -2];
let pets = [];

export function drawShelf(s) {
  const { W, H, tall } = lay; const cols = tall ? (W < 520 ? 2 : 3) : 4; const rows = Math.ceil(8 / cols); const small = document.body.hasAttribute('data-small'); const big = document.body.hasAttribute('data-big'); const cap = small ? 36 : big ? 68 : 48;
  const lk = Math.min((W - 24) / LOGO[0], (H * (tall ? 0.12 : 0.21)) / LOGO[1], 1.15); const top = LOGO[1] * lk + (tall ? 60 : 20);
  const ch = Math.min((H - top - 14) / rows - cap - 12, ((W - (tall ? 40 : 260 * Math.min(1, W / 1366))) / cols - 40) * (COVER[1] / COVER[0]), 330); const k = ch / COVER[1]; const cw = COVER[0] * k;
  const logo = $('#logo'); const made = canvas(...LOGO, lk, drawLogo); logo.width = made.width; logo.height = made.height; logo.style.cssText = made.style.cssText; logo.getContext('2d').drawImage(made, 0, 0);
  const box = $('#books'); box.style.setProperty('--cols', cols); box.style.setProperty('--cw', `${cw}px`); box.style.setProperty('--colw', `${Math.min((W - (tall ? 10 : W < 900 ? 116 : 160)) / cols, cw + (small ? 60 : big ? 130 : 88))}px`);
  const reading = s.run && !s.run.done ? s.run.book : null;
  // つぎに読む本：よみかけ → まだ しっぽが のこっている、いちばん前の本 → おわりのない本
  const next = reading ?? (G.BOOKS.find((b) => !b.endless && G.isOpen(s, b.id) && G.crittersOf(b.id).some((id) => !G.isKnown(s, id))) ?? G.BOOKS[6]).id;
  box.replaceChildren(...G.BOOKS.map((b, i) => {
    const open = G.isOpen(s, b.id); const el = document.createElement('button'); el.className = 'book'; el.dataset.act = `book:${b.id}`; el.style.setProperty('--rot', `${ROT[i]}deg`); el.setAttribute('aria-label', b.name); if (!open) el.setAttribute('aria-disabled', 'true');
    const cover = canvas(...COVER, k, (g) => drawCover(g, b.id, b.name, { locked: !open, k: k * lay.dpr })); cover.className = 'cover'; el.append(cover);
    const rec = s.books[b.id]; const rib = rec && G.ribbonOf(rec.ones); if (rib) { const r = canvas(30, 70, k * 0.95, (g) => drawRibbon(g, rib.id)); r.className = 'rib'; r.style.top = `${(COVER[1] - 44) * k}px`; el.append(r); }
    const c = document.createElement('div'); c.className = 'cap';
    if (!open) c.innerHTML = `<span>しっぽ あと${b.need - G.tailCount(s)}本</span>`;
    else {
      const row = document.createElement('div'); row.className = 'row';
      if (b.endless) row.innerHTML = `<span>${rec?.far ? `いちばん ${rec.far}まい` : 'どこまで 読める？'}</span>`; else for (const id of G.crittersOf(b.id)) { const t = tailSprite(id, (small ? 17 : big ? 28 : 21) * lay.dpr, !G.isKnown(s, id)); const q = document.createElement('canvas'); q.width = t.width; q.height = t.height; q.style.width = `${t.width / lay.dpr}px`; q.getContext('2d').drawImage(t, 0, 0); row.append(q); }
      c.append(row); if (rec) { const p = document.createElement('span'); p.textContent = `${num(rec.best)}点`; c.append(p); } else if (b.id !== 1 && reading !== b.id) { const f = document.createElement('span'); f.className = 'flag cool'; f.textContent = 'はじめて'; el.append(f); }
    }
    el.append(c);
    if (reading === b.id) { const f = document.createElement('span'); f.className = 'flag'; f.textContent = b.endless ? `つづき ${s.run.at + 1}` : `つづき ${s.run.at + 1}/${G.PAGES}`; el.append(f); } else if (b.id === next && !Object.keys(s.books).length) { const f = document.createElement('span'); f.className = 'flag'; f.textContent = 'ここから'; el.append(f); }
    if (b.id === next) { const ring = canvas(COVER[0] + 60, COVER[1] + 60, k, (g) => { g.translate(130, 148); g.scale(1, 1.16); drawRing(g, 118, 0.5, 1, 7); }); ring.className = 'here'; ring.style.top = `${-30 * k}px`; el.append(ring); }
    return el;
  }), notebook(s, k, small, big));
  requestAnimationFrame(() => placePets(s));
}
function notebook(s, k, small, big) {
  const el = document.createElement('button'); el.className = 'book'; el.dataset.act = 'tails'; el.style.setProperty('--rot', `${ROT[7]}deg`); el.setAttribute('aria-label', 'しっぽ帖');
  const n = G.tailCount(s);
  const c = canvas(...COVER, k, (g) => {
    g.fillStyle = '#caa46a'; g.strokeStyle = '#3d2a33'; g.lineWidth = 2.6; g.beginPath(); g.roundRect(8, 6, 184, 224, 8); g.fill(); g.stroke(); g.fillStyle = '#fff6e2'; g.beginPath(); g.roundRect(34, 20, 144, 196, 5); g.fill(); g.lineWidth = 1.6; g.stroke();
    for (let i = 0; i < 9; i++) { g.fillStyle = '#e9e2d4'; g.beginPath(); g.arc(20, 26 + i * 23, 5, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = '#3d2a33'; g.textAlign = 'center'; g.font = font(26); g.fillText('しっぽ帖', 106, 52);
    const show = CRITTER_IDS; show.forEach((id, i) => { const t = tailSprite(id, 30 * k * lay.dpr, !G.isKnown(s, id)); g.drawImage(t, 42 + (i % 4) * 33, 62 + Math.floor(i / 4) * 24.6, 30, 30); });
  });
  c.className = 'cover'; el.append(c); const p = document.createElement('div'); p.className = 'cap'; p.innerHTML = `<span style="font-size:${small ? 14 : big ? 26 : 18}px">しっぽ ${n} / ${CRITTER_IDS.length}</span>`; el.append(p); return el;
}

// ねている子たち：本・題名・しおりに重ならない所をさがして置く
function placePets(s) {
  const c = $('#pets'); const { W, H, dpr } = lay; c.width = W * dpr; c.height = H * dpr; c.style.width = `${W}px`; c.style.height = `${H}px`; pets = [];
  const ids = CRITTER_IDS.filter((id) => G.isKnown(s, id)); if (!ids.length) return;
  const rects = [...document.querySelectorAll('.book, #logo, #tabs')].map((e) => e.getBoundingClientRect()).filter((r) => r.width); const d = dice(41);
  for (const size of document.body.hasAttribute('data-big') ? [128, 112, 96, 84, 70] : [88, 74, 62, 52, 44, 36]) {
    pets = []; const spots = [];
    for (let y = size * 0.62; y < H - size * 0.5; y += size * 0.5) for (let x = size * 0.6; x < W - size * 0.5; x += size * 0.5) spots.push([x + (d.r() - 0.5) * 6, y + (d.r() - 0.5) * 6]);
    for (const [x, y] of d.shuffle(spots)) {
      if (pets.length >= ids.length) break;
      if (rects.some((r) => x + size * 0.4 > r.left && x - size * 0.4 < r.right && y + size * 0.42 > r.top && y - size * 0.42 < r.bottom) || pets.some((p) => Math.hypot(p.x - x, p.y - y) < size * 0.86)) continue;
      pets.push({ id: ids[pets.length], x, y, size });
    }
    if (pets.length >= ids.length) break;
  }
  pets.sort((a, b) => a.y - b.y); paintPets();
}
function paintPets(skip = null) { const g = $('#pets').getContext('2d'); g.setTransform(lay.dpr, 0, 0, lay.dpr, 0, 0); g.clearRect(0, 0, lay.W, lay.H); for (const p of pets) { if (p === skip) continue; g.fillStyle = 'rgba(8,6,28,.4)'; g.beginPath(); g.ellipse(p.x, p.y + p.size * 0.46, p.size * 0.42, p.size * 0.1, 0, 0, 7); g.fill(); g.drawImage(critterSprite(p.id, p.size * lay.dpr, true), p.x - p.size * 0.7, p.y - p.size * 0.6, p.size * 1.4, p.size * 1.2); } }
export function clearPets() { pets = []; const c = $('#pets'); c.width = c.width; }
export function petAt(x, y) {
  const n = pets.findIndex((p) => Math.abs(p.x - x) < p.size * 0.45 && Math.abs(p.y - y) < p.size * 0.5); if (n < 0) return null;
  const p = pets[n]; paintPets(p); fly(520, (g, u) => { const im = critterSprite(p.id, p.size * lay.dpr); g.drawImage(im, p.x - p.size * 0.7, p.y - p.size * 0.6 - Math.sin(u * Math.PI) * p.size * 0.6, p.size * 1.4, p.size * 1.2); g.font = font(16); g.textAlign = 'center'; g.strokeStyle = '#1a1438'; g.lineWidth = 5; const y = p.y - p.size * 0.6 - Math.sin(u * Math.PI) * p.size * 0.6 - 6; const w = CRITTERS[p.id].name; g.strokeText(w, p.x, y); g.fillStyle = '#fff1d2'; g.fillText(w, p.x, y); }, { done: () => paintPets() });
  return n;
}
