(function () {
  'use strict';

  const { reconcile } = globalThis.ListReconcile;

  const form = document.querySelector('#comparison-form');
  const listA = document.querySelector('#list-a');
  const listB = document.querySelector('#list-b');
  const ignoreCase = document.querySelector('#ignore-case');
  const loadSample = document.querySelector('#load-sample');
  const compare = document.querySelector('#compare');
  const clearResults = document.querySelector('#clear-results');
  const status = document.querySelector('#status');
  const results = document.querySelector('#results');
  const resultsHeading = document.querySelector('#results-heading');
  const resultsMode = document.querySelector('#results-mode');
  const groups = {
    leftOnly: document.querySelector('#left-only'),
    rightOnly: document.querySelector('#right-only'),
    common: document.querySelector('#common'),
    leftDuplicates: document.querySelector('#left-duplicates'),
    rightDuplicates: document.querySelector('#right-duplicates'),
  };

  const sampleA = ['INV-00127', 'INV-00128', 'INV-00128', 'SHIP-0042', 'REF-0007'];
  const sampleB = ['INV-00128', 'INV-00130', 'INV-00130', 'SHIP-0042', 'ref-0007'];
  const editedMessage = 'Inputs changed. Compare again to see updated results.';
  const numberFormat = new Intl.NumberFormat('en');

  function formatCount(count, singular, plural = singular + 's') {
    return numberFormat.format(count) + ' ' + (count === 1 ? singular : plural);
  }

  function renderGroup(group, entries, getValues) {
    const rows = document.createDocumentFragment();

    for (const entry of entries) {
      const row = document.createElement('tr');
      for (const value of getValues(entry)) {
        const cell = row.insertCell();
        if (typeof value === 'string') {
          cell.className = 'id-value';
          cell.dir = 'auto';
          // Pasted IDs may contain markup. Always add them as text.
          cell.textContent = value;
        } else {
          cell.className = 'numeric';
          cell.textContent = numberFormat.format(value);
        }
      }
      rows.append(row);
    }

    const table = group.querySelector('table');
    table.tBodies[0].replaceChildren(rows);
    table.hidden = entries.length === 0;
    group.querySelector('[data-empty]').hidden = entries.length !== 0;
    group.querySelector('[data-count]').textContent = formatCount(entries.length, 'ID');
  }

  function renderStats(group, { total, unique, extraOccurrences }) {
    group.querySelector('[data-stats]').textContent = [
      formatCount(total, 'entry', 'entries'),
      formatCount(unique, 'distinct ID'),
      formatCount(extraOccurrences, 'extra occurrence'),
    ].join(' · ');
  }

  function hideResults() {
    results.hidden = true;
    clearResults.disabled = true;
    for (const body of results.querySelectorAll('tbody')) {
      body.replaceChildren();
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const comparison = reconcile(listA.value, listB.value, { ignoreCase: ignoreCase.checked });

    if (comparison.leftStats.total + comparison.rightStats.total === 0) {
      hideResults();
      status.textContent = 'Enter at least one ID before comparing.';
      listA.focus();
      return;
    }

    const idValues = ({ id, count }) => [id, count];
    renderGroup(groups.leftOnly, comparison.leftOnly, idValues);
    renderGroup(groups.rightOnly, comparison.rightOnly, idValues);
    renderGroup(groups.common, comparison.common, ({ leftId, leftCount, rightId, rightCount }) => [
      leftId, leftCount, rightId, rightCount,
    ]);
    renderGroup(groups.leftDuplicates, comparison.leftDuplicates, idValues);
    renderGroup(groups.rightDuplicates, comparison.rightDuplicates, idValues);
    renderStats(groups.leftDuplicates, comparison.leftStats);
    renderStats(groups.rightDuplicates, comparison.rightStats);

    resultsMode.textContent = ignoreCase.checked ? 'Case-insensitive matching' : 'Case-sensitive matching';
    status.textContent = '';
    clearResults.disabled = false;
    results.hidden = false;
    resultsHeading.focus();
  });

  loadSample.addEventListener('click', () => {
    listA.value = sampleA.join('\n');
    listB.value = sampleB.join('\n');
    ignoreCase.checked = false;
    hideResults();
    status.textContent = 'Sample loaded. Select Compare lists to see the results.';
  });

  clearResults.addEventListener('click', () => {
    hideResults();
    status.textContent = 'Results cleared.';
    compare.focus();
  });

  function handleEdit() {
    if (!results.hidden) {
      hideResults();
      status.textContent = editedMessage;
    } else if (status.textContent !== editedMessage) {
      status.textContent = '';
    }
  }

  listA.addEventListener('input', handleEdit);
  listB.addEventListener('input', handleEdit);
  ignoreCase.addEventListener('change', handleEdit);

  loadSample.disabled = false;
  compare.disabled = false;
})();
