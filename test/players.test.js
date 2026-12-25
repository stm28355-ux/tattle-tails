// 人のまねのボット（手順20）：どの人も最後まで回る。1.0.0 に上げる前に、測った値の表が埋まっているかを見る。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VERSION } from '../src/version.js';
import { PLAYERS, playBook } from '../src/core/bot.js';
import { newSave } from '../src/core/game.js';
import { CRITTER_IDS } from '../src/core/habits.js';

export const WHO = ['まっすぐな人', '全部盛りの人', '1種類だけの人', '押すだけの人', 'やり直す人', '手がかりだけの人', 'はじめての人'];

// 測った値が空の人を返す（空ならよい）
export function empty(plan) {
  const part = plan.split(/^## /m).find((x) => x.startsWith('人のまねのボット')) ?? '';
  const rows = part.split('\n').filter((l) => /^\|/.test(l)).map((l) => l.split('|').slice(1, -1).map((x) => x.trim()));
  return WHO.filter((w) => !rows.find((r) => r[0] === w)?.[3]);
}

test('どの人のボットも、止まらずに回る', () => {
  const all = { ...newSave(1), tails: Object.fromEntries(CRITTER_IDS.map((x) => [x, 1])) };
  for (const who of Object.keys(PLAYERS)) for (const [save, book] of [[newSave(1), 1], [all, 3], [all, 5]]) for (const seed of [1, 5]) assert.equal(playBook(save, book, who, seed).pages.length, 6, `${who} 本${book}`);
});

test('まとめて つかむ人は、1ぴきずつの人より ずっと点が高い（芯がきいている）', () => {
  const sum = (who) => [1, 2, 3, 4].reduce((a, n) => a + playBook(newSave(n), 1, who, n).score, 0);
  assert.ok(sum('上手な人') > sum('まっすぐな人') * 1.5); assert.ok(sum('まっすぐな人') > sum('1種類だけの人') * 2); assert.ok(sum('1種類だけの人') > sum('押すだけの人'));
});

test('人のまねのボットの表が埋まっている（1.0.0 から）', { skip: VERSION.startsWith('0.') && '1.0.0 の前' }, () => {
  assert.deepEqual(empty(readFileSync(new URL('../docs/plan.md', import.meta.url), 'utf8')), []);
});

test('抜けの見つけ方：空なら見つけ、埋まっていれば通す', () => {
  const make = (v) => `## 人のまねのボット\n\n| 人 | 遊び方 | ねらい | 測った値 |\n|---|---|---|---|\n${WHO.map((w) => `| ${w} | | | ${v} |`).join('\n')}\n`;
  assert.deepEqual(empty(make('')), WHO);
  assert.deepEqual(empty(make('当てはまらない：1回きり')), []);
});
