// 本のおわりの見開き：左に、つかまえた子の集合写真。右に、点・リボン・あたらしい しっぽ・ひらいた本。
import * as G from '../core/game.js';
import { ART_H, ART_W, SCENES } from '../core/scenes.js';
import { sceneCanvas } from '../gfx/scenes.js';
import { font, drawRibbon, star } from '../gfx/room.js';
import { INK } from '../gfx/ink.js';
import { num } from './format.js';
import { critterSprite, lay, tailSprite } from './stage.js';
import { canvas } from './shelf.js';

const $ = (q) => document.querySelector(q);
export function drawEnd(s) {
  const { run } = s; const b = G.bookOf(run.book); const el = $('#end'); const now = s.books[run.book]; const met = [...new Set(run.met)];
  const left = document.createElement('section'); left.className = 'page left';
  const photo = canvas(ART_W, ART_H, lay.k, (g) => {
    const id = b.scene ?? Object.keys(SCENES)[run.seed % 6]; g.drawImage(sceneCanvas(id, lay.k * lay.dpr), 0, 0, ART_W, ART_H); g.fillStyle = 'rgba(40,24,70,.3)'; g.fillRect(0, 0, ART_W, ART_H);
    g.font = font(64); g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 16; g.strokeText('おしまい', 300, 92); g.strokeStyle = '#fff6e2'; g.lineWidth = 8; g.strokeText('おしまい', 300, 92); g.fillStyle = '#e0483c'; g.fillText('おしまい', 300, 92);
    for (const [x, y, r] of [[70, 60, 14], [530, 56, 16], [110, 130, 9], [492, 128, 10]]) star(g, x, y, r, '#ffd65c');
    const n = met.length; const per = n > 14 ? 8 : n > 8 ? 6 : n > 4 ? 4 : Math.max(1, n); const rows = []; for (let i = 0; i < n; i += per) rows.push(met.slice(i, i + per)); const size = Math.min(190, 540 / Math.max(1, per) * 1.12, 380 / Math.max(1, rows.length) * 1.3);
    rows.reverse().forEach((r, j) => r.forEach((id, i) => { const x = 300 + (i - (r.length - 1) / 2) * size * 0.88 + (j % 2 ? 0 : 0); const y = 500 - (rows.length - 1 - j) * size * 0.72 - size * 0.5; g.drawImage(critterSprite(id, size * lay.k * lay.dpr), x - size * 0.7, y - size * 0.6, size * 1.4, size * 1.2); }));
    if (!n) { g.font = font(30); g.lineWidth = 8; g.strokeStyle = INK; g.strokeText('みんな にげちゃった。また あした', 300, 320); g.fillStyle = '#fff6e2'; g.fillText('みんな にげちゃった。また あした', 300, 320); }
  });
  photo.className = 'photo'; left.append(photo); const cap = document.createElement('p'); cap.className = 'band'; cap.textContent = b.endless ? `${run.at + (run.pg.over === 'all' ? 1 : 0)}まい 読んだ` : b.name; left.append(cap);

  const right = document.createElement('section'); right.className = 'page right result';
  const news = run.score > (run.wasBest ?? 0); const before = G.tailCount(s) - run.fresh.length; const opened = G.BOOKS.filter((x) => x.need > before && G.isOpen(s, x.id));
  const score = document.createElement('div'); score.innerHTML = `<h2>この本の 点</h2><p class="big">${num(run.score)}<small>点</small></p><p class="note${news ? ' hot' : ''}">${news ? (run.wasBest ? `いちばんを こえた！　まえは ${num(run.wasBest)}点` : 'はじめての きろく') : `いちばんは ${num(run.wasBest)}点`}</p>`;
  const ribs = document.createElement('div'); ribs.className = 'ribs';
  for (const r of G.RIBBONS) { const d = document.createElement('div'); if (run.ones < r.at) d.className = 'off'; d.append(canvas(30, 70, Math.max(0.62, lay.k * 0.95), (g) => drawRibbon(g, r.id))); const t = document.createElement('span'); t.textContent = `一発 ${r.at}まい`; d.append(t); ribs.append(d); }
  const rb = document.createElement('div'); const nx = G.RIBBONS.find((r) => run.ones < r.at); rb.innerHTML = `<p class="note">一発で つかんだ 絵は ${run.ones}まい${nx ? `。あと ${nx.at - run.ones}まいで ${nx.name}` : '。まんてん！'}</p>`; rb.prepend(ribs);
  const last = document.createElement('div');
  if (run.fresh.length) { const p = document.createElement('div'); p.className = 'new'; for (const id of run.fresh) { const t = tailSprite(id, Math.max(30, 48 * lay.k) * lay.dpr); const q = document.createElement('canvas'); q.width = t.width; q.height = t.height; q.style.width = `${t.width / lay.dpr}px`; q.getContext('2d').drawImage(t, 0, 0); p.append(q); } last.append(p); const n = document.createElement('p'); n.className = 'note'; n.textContent = `あたらしい しっぽ ${run.fresh.length}本`; last.append(n); } else { const n = document.createElement('p'); n.className = 'note'; n.textContent = `いちどの つかみで いちばん ${num(run.best)}点`; last.append(n); }
  if (opened.length) { const n = document.createElement('p'); n.className = 'note hot'; n.textContent = `「${opened.map((x) => x.name).join('」「')}」が ひらいた！`; last.append(n); }
  right.append(score, rb, last); el.replaceChildren(left, right);
}
