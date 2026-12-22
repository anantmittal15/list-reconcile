# List Reconcile

List Reconcile compares two pasted lists of invoice, shipment, or other reference IDs in your browser. It shows which IDs appear only in List A, only in List B, or in both, plus the IDs that appear more than once in each list.

## Use it offline

1. Keep the project files together and open [index.html](index.html) directly in a browser. The page runs from the local file with no server or dependencies.
2. Paste one ID per line into **List A** and **List B**. **Load sample** replaces both inputs with sample data and resets the case option.
3. Select **Ignore letter case** if IDs such as `INV-7` and `inv-7` should count as the same ID. The default is case-sensitive.
4. Select **Compare lists**. Review the IDs unique to each list, the IDs in both, and the duplicate counts for each list.
5. Select **Clear results** to hide the results while keeping the pasted lists and case option. Editing either list or the case option also clears the previous results.

The page keeps inputs and results in memory and makes no network requests. It uses no telemetry or browser storage. The browser and operating system control their own clipboard and session behavior.

## How matching works

1. Each line is one candidate ID. Unix (LF), Windows (CRLF), and older Mac (CR) line endings are accepted. JavaScript's `trim()` removes surrounding whitespace from each line. Any line that is empty after trimming is ignored.
2. The trimmed ID is a string. Leading zeros, internal whitespace, punctuation, and Unicode characters remain part of the ID. For example, `0012` and `12` are different IDs.
3. By default, keys are the trimmed strings as entered. Case-insensitive mode uses JavaScript's `toLowerCase()` to make keys. It uses Unicode default lowercasing without locale-specific rules, full Unicode case folding, or Unicode normalization. For example, `ß` and `SS` remain different keys.
4. Each matching key is counted separately in each list. A result row displays the first trimmed spelling for that key in the relevant list. A shared result shows the first spelling and occurrence count from each side. Results follow first occurrence in the relevant list, using List A's order for shared IDs.
5. Duplicate results show every key that occurs at least twice in a list and its total count there. Each list reports its total entries, distinct IDs, number of IDs with duplicates, and number of occurrences beyond the first. If `0012` appears three times, it contributes one duplicate ID and two extra occurrences.

An empty list has zero entries. If only one list has entries, its IDs appear under that side's exclusive results. If both lists are empty after trimming, the page prompts you to enter an ID before comparing.

## Limitations

Paste IDs from a single column. Structured CSV, headers, and multiple IDs on one line are outside the input format. For example, a header pasted on its own line is treated as an ID.

The tool does not compare invoice amounts, quantities, dates, or other fields. A shared ID means the matching keys agree. It does not establish that either underlying record is correct.

## Contributing and testing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, the privacy requirements, and how to report bugs using synthetic data.

Keep the app runnable by opening `index.html` and preserve the offline behavior. [reconcile.js](reconcile.js) contains the matching logic, [app.js](app.js) handles the interface, and [styles.css](styles.css) controls the layout. If you change matching behavior, update these instructions and add a regression test.

From the project folder, use an installed Node.js version with the built-in test runner. No packages are needed.

```sh
node --test test/reconcile.test.js
```

### Verification

- All nine automated tests passed on Node.js v24.24.0. They cover matching rules, duplicate counts, empty inputs, markup-like IDs as data, and loading the matching engine as a classic script in Node.
- A manual check of the local page in Chrome with synthetic IDs confirmed case-sensitive and case-insensitive results, duplicate counts, and literal rendering of pasted markup.
- Automated browser checks, keyboard navigation, narrow layouts, and screen-reader behavior remain unverified. Headless Chrome failed to start during the automated browser attempt.

### Manual browser checklist

- Open `index.html` with the browser offline. Use **Load sample**, compare, and check the exclusive, shared, and duplicate groups. Confirm in the browser's Network panel that the page only loads local project files.
- Put `0012`, `0012`, and `Ref-7` on separate lines in List A. Put `12` and `ref-7` on separate lines in List B. With case-sensitive matching, the shared group is empty. With **Ignore letter case** selected, `Ref-7` and `ref-7` are shared, and `0012` still has two occurrences in List A.
- Compare with one empty list, then try with both lists empty. Check that the first comparison shows the populated side's IDs and the second prompts for an ID.
- Paste `<em>REF</em>` as an ID and check that the result displays the angle brackets and text literally.
- Navigate with Tab and use the keyboard to compare and clear the results. Check that controls have visible focus and understandable labels, and that clearing the results leaves the inputs available to compare again. Narrow the viewport and check that the fields and results stay readable.
- With a screen reader, check that the input labels, results heading, table headers, and status messages are announced.

## License

[MIT](LICENSE).
