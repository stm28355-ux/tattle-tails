import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLOSSARY, CAT_SAMPLES } from '../src/ui/glossary-data.js';

const figs = readFileSync(new URL('../src/ui/glossary-figs.js', import.meta.url), 'utf8');
test('遊び方の項目は、絵があり、説明は3行まで。変な字がない', () => {
  for (const it of GLOSSARY) { assert.match(figs, new RegExp(`\\n  ${it.id}: fig\\(`), it.name); assert.ok(it.text.length >= 1 && it.text.length <= 3, it.name); assert.doesNotMatch(it.text.join(''), /undefined|NaN/); }
});
test('先頭は遊びのひとまわり', () => assert.equal(GLOSSARY[0].id, 'cycle'));
test('なかま分けの見本が、どの なかまにも 4つ以上ある', () => { for (const [c, l] of Object.entries(CAT_SAMPLES)) assert.ok(l.length >= 4, c); });
