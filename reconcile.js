(function () {
  'use strict';

  function readList(text, ignoreCase) {
    const entries = new Map();
    let total = 0;

    for (const line of text.split(/\r\n|\n|\r/)) {
      const id = line.trim();
      if (id === '') {
        continue;
      }

      const key = ignoreCase ? id.toLowerCase() : id;
      const entry = entries.get(key);
      if (entry) {
        entry.count += 1;
      } else {
        entries.set(key, { id, count: 1 });
      }
      total += 1;
    }

    const duplicates = Array.from(entries.values()).filter(({ count }) => count > 1);
    return {
      entries,
      duplicates,
      stats: {
        total,
        unique: entries.size,
        duplicateIds: duplicates.length,
        extraOccurrences: total - entries.size,
      },
    };
  }

  function reconcile(leftText, rightText, { ignoreCase = false } = {}) {
    const left = readList(leftText, ignoreCase);
    const right = readList(rightText, ignoreCase);
    const leftOnly = [];
    const rightOnly = [];
    const common = [];

    for (const [key, leftEntry] of left.entries) {
      const rightEntry = right.entries.get(key);
      if (rightEntry) {
        common.push({
          leftId: leftEntry.id,
          rightId: rightEntry.id,
          leftCount: leftEntry.count,
          rightCount: rightEntry.count,
        });
      } else {
        leftOnly.push(leftEntry);
      }
    }

    for (const [key, entry] of right.entries) {
      if (!left.entries.has(key)) {
        rightOnly.push(entry);
      }
    }

    return {
      leftOnly,
      rightOnly,
      common,
      leftDuplicates: left.duplicates,
      rightDuplicates: right.duplicates,
      leftStats: left.stats,
      rightStats: right.stats,
    };
  }

  // Keep the same engine available to the local page and the Node test runner.
  if (typeof module === 'object' && module.exports) {
    module.exports = { reconcile };
  } else {
    globalThis.ListReconcile = { reconcile };
  }
})();
