// しっぽ帖：24ぴきの しっぽと くせ。見抜いた子は絵と くせ、にげられた子は くせだけ、会っていない子は しっぽの下書き。
import * as G from '../core/game.js';
import { CRITTERS, CRITTER_IDS } from '../core/habits.js';
import { COVER_COLOR } from '../gfx/room.js';
import { num, time } from './format.js';
import { openDialog } from './dialog.js';
import { critterSprite, lay, tailSprite } from './stage.js';

const pic = (im, cls) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.style.width = `${im.width / lay.dpr}px`; if (cls) c.className = cls; c.getContext('2d').drawImage(im, 0, 0); return c; };
export function openTails(s, rec, mark = null) {
  openDialog({
    title: `しっぽ帖　${G.tailCount(s)} / ${CRITTER_IDS.length}`, kind: 'tails',
    body: (el) => {
      const ch = document.createElement('div'); ch.className = 'chap';
      for (const b of [1, 4, 2, 5, 3, 6].map(G.bookOf)) {
        const sec = document.createElement('section'); sec.style.setProperty('--c', COVER_COLOR[b.id]); sec.innerHTML = `<h3>${b.name}</h3>`;
        for (const id of G.crittersOf(b.id)) {
          const c = CRITTERS[id]; const known = G.isKnown(s, id); const told = G.isTold(s, id); const d = document.createElement('div'); d.className = `cell${known ? '' : told ? ' told' : ' none'}${mark === id && known ? ' mark' : ''}`;
          const p = document.createElement('div'); p.className = 'pic'; if (known || told) p.append(pic(critterSprite(id, 62 * lay.dpr)), pic(tailSprite(id, 30 * lay.dpr), 't')); else p.append(pic(tailSprite(id, 52 * lay.dpr, mark !== id)));
          d.append(p); const t = document.createElement('div'); t.innerHTML = known ? `<b>${c.name}</b><br><span>${c.say}</span>` : told ? `<b>${c.name}</b><br><span>${c.say}</span><br>にげた子` : `<b>？？？</b>${mark === id ? '<br>いま さがしている子' : ''}`; d.append(t); sec.append(d);
        }
        ch.append(sec);
      }
      const r = document.createElement('p'); r.className = 'sum'; const { counts: n, max: m } = rec;
      r.innerHTML = [['つかまえた', `${num(n.catch ?? 0)}ひき`], ['一発', `${num(n.one ?? 0)}まい`], ['いちどの つかみ', `${num(m.grab ?? 0)}点`], ['読んだ本', `${num(n.read ?? 0)}冊`], ['読んだ時間', time(rec.playSec)]].map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join('');
      el.append(ch, r); el.querySelector('.mark')?.scrollIntoView({ block: 'nearest' });
    },
  });
}
