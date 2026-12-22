'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const test = require('node:test');
const { runInNewContext } = require('node:vm');
const { reconcile } = require('../reconcile.js');

test('ignores blank lines and trims surrounding whitespace with mixed line endings', () => {
  const result = reconcile('\r\n\t  001 \t\rREF-2\n\u00a0\r\n', '001\n\tREF-2  \n');

  assert.deepEqual(result.common, [
    { leftId: '001', rightId: '001', leftCount: 1, rightCount: 1 },
    { leftId: 'REF-2', rightId: 'REF-2', leftCount: 1, rightCount: 1 },
  ]);
  assert.deepEqual(result.leftOnly, []);
  assert.deepEqual(result.rightOnly, []);
  assert.deepEqual(result.leftStats, {
    total: 2, unique: 2, duplicateIds: 0, extraOccurrences: 0,
  });
});

test('retains leading zeros, internal whitespace, punctuation, and numeric-looking text', () => {
  const result = reconcile(
    '001\nA  B\nX-01\n1e3\n9007199254740993\nINV,7',
    '1\nA B\nX01\n1000\n9007199254740992\nINV\n7',
  );

  assert.deepEqual(result.common, []);
  assert.deepEqual(result.leftOnly.map(({ id }) => id), [
    '001', 'A  B', 'X-01', '1e3', '9007199254740993', 'INV,7',
  ]);
  assert.deepEqual(result.rightOnly.map(({ id }) => id), [
    '1', 'A B', 'X01', '1000', '9007199254740992', 'INV', '7',
  ]);
});

test('counts duplicates independently, including repeated IDs present on both sides', () => {
  const result = reconcile(
    'SHIP-0\nINV-9\n SHIP-0 \nINV-9\nINV-9\nL-2',
    'R-3\nINV-9\nR-3\nR-3\nINV-9',
  );

  assert.deepEqual(result, {
    leftOnly: [{ id: 'SHIP-0', count: 2 }, { id: 'L-2', count: 1 }],
    rightOnly: [{ id: 'R-3', count: 3 }],
    common: [{ leftId: 'INV-9', rightId: 'INV-9', leftCount: 3, rightCount: 2 }],
    leftDuplicates: [{ id: 'SHIP-0', count: 2 }, { id: 'INV-9', count: 3 }],
    rightDuplicates: [{ id: 'R-3', count: 3 }, { id: 'INV-9', count: 2 }],
    leftStats: { total: 6, unique: 3, duplicateIds: 2, extraOccurrences: 3 },
    rightStats: { total: 5, unique: 2, duplicateIds: 2, extraOccurrences: 3 },
  });
});

test('matches case exactly by default', () => {
  const result = reconcile('Ab-7\nab-7', 'AB-7\nAb-7');

  assert.deepEqual(result.leftOnly, [{ id: 'ab-7', count: 1 }]);
  assert.deepEqual(result.rightOnly, [{ id: 'AB-7', count: 1 }]);
  assert.deepEqual(result.common, [
    { leftId: 'Ab-7', rightId: 'Ab-7', leftCount: 1, rightCount: 1 },
  ]);
  assert.deepEqual(result.leftDuplicates, []);
  assert.deepEqual(result.rightDuplicates, []);
});

test('can match case-insensitively and retain the first spelling on each side', () => {
  const result = reconcile(
    ' Ref-9 \nREF-2\nREF-9\nÅ-6\nX-01\nx-01',
    'ref-2\nref-9\nREF-9\nå-6\nY-01\ny-01',
    { ignoreCase: true },
  );

  assert.deepEqual(result.common, [
    { leftId: 'Ref-9', rightId: 'ref-9', leftCount: 2, rightCount: 2 },
    { leftId: 'REF-2', rightId: 'ref-2', leftCount: 1, rightCount: 1 },
    { leftId: 'Å-6', rightId: 'å-6', leftCount: 1, rightCount: 1 },
  ]);
  assert.deepEqual(result.leftOnly, [{ id: 'X-01', count: 2 }]);
  assert.deepEqual(result.rightOnly, [{ id: 'Y-01', count: 2 }]);
  assert.deepEqual(result.leftDuplicates, [{ id: 'Ref-9', count: 2 }, { id: 'X-01', count: 2 }]);
  assert.deepEqual(result.rightDuplicates, [{ id: 'ref-9', count: 2 }, { id: 'Y-01', count: 2 }]);
});

test('does not normalize Unicode or apply full Unicode case folding', () => {
  const result = reconcile('Café\nStraße', 'Cafe\u0301\nSTRASSE', { ignoreCase: true });

  assert.deepEqual(result.common, []);
  assert.deepEqual(result.leftOnly.map(({ id }) => id), ['Café', 'Straße']);
  assert.deepEqual(result.rightOnly.map(({ id }) => id), ['Cafe\u0301', 'STRASSE']);
});

test('handles empty input on either side or both sides', () => {
  const emptyStats = { total: 0, unique: 0, duplicateIds: 0, extraOccurrences: 0 };
  const empty = reconcile('   \n \r\n\t', '');
  const left = reconcile('002', '');
  const right = reconcile('', '002');

  assert.deepEqual(empty, {
    leftOnly: [], rightOnly: [], common: [], leftDuplicates: [], rightDuplicates: [],
    leftStats: emptyStats, rightStats: emptyStats,
  });
  assert.deepEqual(left.leftOnly, [{ id: '002', count: 1 }]);
  assert.deepEqual(left.rightStats, emptyStats);
  assert.deepEqual(right.rightOnly, [{ id: '002', count: 1 }]);
  assert.deepEqual(right.leftStats, emptyStats);
});

test('treats markup-like IDs and object property names as ordinary text', () => {
  const tag = '<img src=x onerror=alert(1)>';
  const result = reconcile(`__proto__\nconstructor\n${tag}\n__proto__`, `${tag}\ntoString`);

  assert.deepEqual(result.leftOnly, [{ id: '__proto__', count: 2 }, { id: 'constructor', count: 1 }]);
  assert.deepEqual(result.rightOnly, [{ id: 'toString', count: 1 }]);
  assert.deepEqual(result.common, [{ leftId: tag, rightId: tag, leftCount: 1, rightCount: 1 }]);
  assert.deepEqual(result.leftDuplicates, [{ id: '__proto__', count: 2 }]);
});

test('exports the engine as a classic script without a module loader', () => {
  const source = readFileSync(require.resolve('../reconcile.js'), 'utf8');
  const context = {};
  runInNewContext(source, context);

  const result = context.ListReconcile.reconcile('001', '001');
  assert.equal(result.common.length, 1);
  assert.equal(result.common[0].leftId, '001');
});
