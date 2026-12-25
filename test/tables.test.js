import test from 'node:test';
import assert from 'node:assert/strict';
import { auditTables } from '../src/core/audit.js';
import { CRITTERS, HYPOTHESES } from '../src/core/habits.js';

test('物・子・本の表に、抜けや同じ名前がない（手順22）', () => assert.deepEqual(auditTables(), []));
test('どの子の くせも、人が思いつく考えの一覧に入っている（きゅうび以外）', () => {
  for (const c of Object.values(CRITTERS)) if (c.rule.k !== 'mimic') assert.ok(HYPOTHESES.some((h) => h.k === c.rule.k && (c.rule.k === 'row' ? true : h.c === c.rule.c) && h.d === c.rule.d), c.name);
});
