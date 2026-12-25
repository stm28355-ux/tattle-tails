// 種で作る絵の総点検（手順22）：本 3・4。ファイルを分けて、同時に回す
import test from 'node:test';
import assert from 'node:assert/strict';
import { auditBooks } from '../src/core/audit.js';

test('本 3・4 の絵は、答えが1つに決まり、数と ちがいが 合っている', () => {
  const { out, pages } = auditBooks(3, [3, 4]);
  assert.deepEqual(out, []); assert.ok(pages > 60);
});
