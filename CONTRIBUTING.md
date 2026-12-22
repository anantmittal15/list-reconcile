# Contributing to List Reconcile

## Local setup

Keep the project files together and open `index.html` directly in a browser. Select **Load sample** to try the tool with synthetic IDs. Run the existing test suite from the project folder using an installed Node.js runtime with the built-in test runner.

```sh
node --test test/reconcile.test.js
```

## Report a bug

- Include the browser and version, operating system, and steps to reproduce the issue. Note whether **Ignore letter case** was selected.
- Provide the smallest pair of synthetic lists that reproduces the issue, with one ID per line. Use invented values such as `INV-0001` and preserve details that matter, such as duplicate lines or surrounding spaces.
- Describe what you expected and what happened. For layout or keyboard issues, include the viewport width or key sequence if relevant.
- Use synthetic data in examples, screenshots, and test fixtures. Keep real IDs, records, and business files out of reports.

## Make changes

Keep changes focused. Matching logic lives in `reconcile.js`, interface behavior in `app.js`, and layout in `styles.css`. For a matching change, update the relevant documentation and add a regression test with synthetic data. When sharing a change, report the results of automated tests and any manual browser checks you ran.

Preserve the privacy constraint. The app must work offline from `index.html` without dependencies, a server, network calls, telemetry, or browser storage. Keep pasted IDs in page memory and render them as plain text.
