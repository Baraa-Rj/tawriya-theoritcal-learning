# Tawriya Trainer

A personal, offline study app for the Palestinian private-licence driving theory exam (التؤوريا · خصوصي). Arabic, right-to-left, single HTML file, no server, no accounts.

## Features

- **Mock exam**: random questions (default 30), shuffled options, optional timer (default 40 min), configurable pass mark (default 26).
- **Mistakes review**: every wrong answer goes to a list; a question leaves it after 2 correct answers in a row.
- **Practice by topic**: rounds of 20 with instant feedback; unseen questions come first, then your weakest.
- **Your own explanations**: write the rule in your own words under every answered question.
- **Search** by question number, sign number or keyword.
- **Progress** per topic and exam history, stored in `localStorage`; export/import as a JSON backup.

## Important: question data is not in this repo

The question bank comes from a third-party PDF (Mekkawi driving school, 2026 private bank) and is used for personal study only. `data/`, `build/` and `dist/` are git-ignored, so **no exam content is ever committed**. Keep the repository private.

In the source PDF the correct answer is always listed first (option أ). The extractor records that as `correctIndex: 0`, and the app shuffles the options every time they are shown.

## Build

Requirements: Python 3.11+, `pdftotext` (poppler-utils), Node 20+.

```bash
pip install pymupdf pillow
mkdir -p data && cp /path/to/private.pdf data/private.pdf
npm run build      # extract questions, extract images, write dist/tawriya.html
npm test           # unit tests for the study logic
npm run e2e        # optional: headless browser check (needs playwright + Chrome)
```

Open `dist/tawriya.html` in any browser.

## Layout

```
scripts/extract_questions.py   PDF text -> questions (fixes RTL word order)
scripts/extract_images.py      PDF images -> per-question / per-option images
scripts/build.py               inline CSS, JS, data and images into one HTML file
src/domain.js                  pure logic: topics, exam generation, scoring, mistakes
src/app.js                     UI
src/styles.css, src/index.html
tests/domain.test.js           node:test unit tests
tests/e2e_check.py             Playwright end-to-end check
```

## Conventions

- Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- Logic changes in `src/domain.js` come with a test in `tests/domain.test.js`.
- Run `npm test` before committing.
