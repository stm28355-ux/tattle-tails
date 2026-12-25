// 遊び方の豆本（手順10）：1つの話が1ページ。大きな絵と短い文、下の見出しでとべる。どこからでも開けて、閉じると元の画面。
import { GLOSSARY } from './glossary-data.js';
import { openDialog } from './dialog.js';
import { FIGS } from './glossary-figs.js';

export const items = () => GLOSSARY;
export function openGlossary(first = 'cycle', onClose) {
  const body = (el) => {
    el.innerHTML = `<div class="mame"><div class="fig"></div><h3></h3><div class="txt"></div><div class="idx">${GLOSSARY.map((it) => `<button data-act="gl:${it.id}" data-gl="${it.id}">${it.name}</button>`).join('')}</div></div>`;
    const show = (id) => { const it = GLOSSARY.find((x) => x.id === id) ?? GLOSSARY[0]; el.querySelector('.fig').replaceChildren(FIGS[it.id]()); el.querySelector('h3').textContent = it.name; el.querySelector('.txt').innerHTML = it.text.map((t) => `<p>${t}</p>`).join(''); for (const b of el.querySelectorAll('[data-gl]')) b.toggleAttribute('aria-current', b.dataset.gl === it.id); };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-gl]'); if (b) show(b.dataset.gl); });
    show(first);
  };
  return openDialog({ title: '遊び方', kind: 'glossary', body, onClose });
}
