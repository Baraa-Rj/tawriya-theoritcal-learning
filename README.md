# Tawriya Platform · مدرّب التؤوريا

A public, Arabic-first (RTL), mobile-first study site for the Palestinian driving theory exam (التؤوريا).

> **Status:** v1 in progress. Milestone 1 (scaffold, tooling, CI, RTL layout shell) is in place. Features land milestone by milestone; see [CHANGELOG.md](CHANGELOG.md).

## Content policy: the platform ships with no exam content

The platform is content-agnostic. Question banks are imported by an admin, and every bank carries a licence status (`unverified`, `permitted`, `official_public`). Public routes will only serve banks that are `permitted` or `official_public`. That check lives in the data-access layer and is covered by tests (Milestone 2).

- `data/`, `build/`, `dist/`, `*.pdf`, `*.bundle` and `.env*` are git-ignored. **Never commit exam content, PDFs or secrets.**
- Development and tests use clearly fake seed data only.
- No AI-generated questions, answers or explanations.

## Requirements

- Node 24 (see `.nvmrc`)
- For the question-bank extractor only: Python 3.11+, `pdftotext` (poppler-utils), `pip install pymupdf pillow`

## Setup

```bash
npm install
cp .env.example .env.local   # then edit values
npx playwright install chromium   # once, for e2e tests
npm run dev                   # http://localhost:3000
```

## Environment variables

Validated with Zod at server start (`lib/env.ts`, called from `instrumentation.ts`). See `.env.example`.

| Variable               | Required | Default                 | Purpose                                |
| ---------------------- | -------- | ----------------------- | -------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | no       | `http://localhost:3000` | Base URL for metadata and absolute links |

## Scripts

| Command              | What it does                                                          |
| -------------------- | --------------------------------------------------------------------- |
| `npm run dev`        | Next.js dev server                                                    |
| `npm run lint`       | ESLint (incl. a rule that rejects physical-direction Tailwind classes) |
| `npm run typecheck`  | `tsc --noEmit` (strict)                                               |
| `npm test`           | Vitest unit tests                                                     |
| `npm run test:e2e`   | Playwright e2e (390px mobile + desktop)                               |
| `npm run build`      | Production build                                                      |
| `npm run check`      | lint + format check + typecheck + unit tests + legacy tests + build   |
| `npm run extract`    | Run the PDF extractor locally into `build/` (git-ignored)             |

Run `npm run check` before every commit.

## Layout

```
app/                 Next.js App Router pages (Arabic, dir="rtl")
components/          small presentational components (≤150 lines, no business logic)
lib/                 env validation, site config; later: domain/ (pure logic) and data/ (all DB access)
tests/unit/          Vitest
e2e/                 Playwright
scripts/             PDF → JSON + images extractor (run locally; output never committed)
legacy/              the original single-file trainer (v0.1.0); its domain logic is ported in Milestone 3
```

### RTL conventions

- Root is `<html lang="ar" dir="rtl">`; the Arabic font (IBM Plex Sans Arabic) is self-hosted via `next/font`.
- Use logical Tailwind utilities only: `ms-`/`me-`, `ps-`/`pe-`, `start-`/`end-`, `text-start`/`text-end`. ESLint fails on `ml-`, `pr-`, `left-`, `text-right`, etc.

## Workflow

- Short-lived feature branches, one milestone per PR, squash-merge into `main`.
- Conventional Commits (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`, `ci:`).
- CI (GitHub Actions) runs `npm run check` and Playwright e2e on every push and PR.
