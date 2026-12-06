# Contributing

Contributions are welcome! This project intentionally stays **zero-dependency** (built-in Node.js modules + vanilla HTML/CSS/JS + built-in Windows `.NET Framework csc.exe` for the optional tray launcher).

## Running Tests Locally

```bash
npm test
```

## Adding a Translation

Add a new language entry in `public/i18n.js` matching all keys from `pl` / `en`, add the `<option>` in `public/index.html`, and run `npm test` — the test suite automatically verifies 100% key completeness.

## Rebuilding `YamahaControl.exe` (Windows)

```bat
build.bat
```
