# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Admin "new question" form (`/admin/banks/<id>/questions/new`): add questions written by the admin to an existing bank, numbered after the last one, with images, topic and an explicitly chosen answer. The form checks the question in the browser and the Server Function checks it again.

- Admin "new bank" form (`/admin/banks/new`): create an empty bank with its topics, always unverified and inactive, to fill with the new question form.

### Changed

- Question image uploads are tied to the bank instead of an existing question, so new questions can have images before they are saved.

## [1.0.0] - 2026-12-05

First public-platform release (not deployed to production: no licensed question bank yet).

### Added

- Accessibility checks with axe-core (WCAG 2.0/2.1 A and AA) across public, practice, exam and signed-in pages; `robots.txt`, sitemap and site icon.

- Next.js 16 (App Router) scaffold with strict TypeScript, Tailwind CSS 4, ESLint, Prettier, Vitest and Playwright.
- Arabic RTL layout shell (`lang="ar" dir="rtl"`), self-hosted IBM Plex Sans Arabic, skip link, visible focus styles, Arabic 404 and error pages.
- Lint rule that rejects physical-direction Tailwind classes (`ml-`, `pr-`, `text-left`, …).
- Environment variables validated with Zod at server start.
- GitHub Actions CI (`check` and `e2e` jobs) and Dependabot for npm and GitHub Actions.
- Prisma 7 data model and first migration (with CHECK constraints), local Postgres via Docker Compose.
- Licence-gated public data layer (`lib/data/public.ts`): only active `permitted` / `official_public` banks are served; public questions never carry the answer. Integration tests against Postgres.
- ESLint rule: database access only through `lib/data/`.
- Image storage interface with a local adapter; unverified banks always stay on local storage.
- Fake seed data: 1 category, 1 permitted fake bank, 40 fake questions, 4 fake topics, 5 generated fake sign images.
- Study logic ported to TypeScript (`lib/domain`): exam generation and scoring, mistakes review, practice rounds (unseen first, then weakest), topic stats. 100% test coverage enforced; ESLint keeps the layer pure.

- Landing page with licence categories and each bank's mock-exam settings (marked unverified when they are).
- Guest practice by topic: rounds of 20, keyboard answers (1–4, Enter), instant server-checked feedback, option images, inferred-answer notice, own notes in `localStorage`.
- Licence-gated image route (`/api/images/banks/<bankId>/…`).
- Sign-in with Auth.js v5: Google and email magic links (Resend), database sessions, `learner`/`admin` roles, `admin:grant` script.
- Guest-progress merge into the account after sign-in; signed-in practice stores attempts, progress and notes on the server.
- Postgres-backed rate limiting for answer checks, sign-in requests and magic-link emails.
- Admin area: bank import from the extractor's JSON + images (Zod validation with per-row errors, preview, banks created unverified and inactive, batched image upload checked by content), question editor (text, options, images, correct answer, verified tick, official explanation, topic), bank settings (licence, source, permission note, exam rules, active), stats (learners, answers per day, hardest questions).
- Vercel Blob storage for images of public banks only; images move between local storage and Blob when the licence changes.
- Search by question number, sign number or keyword with Arabic normalisation (harakat, alef forms, ta marbuta, alef maksura, Arabic-Indic digits), and a sign library with filtering.
- Mistakes review (rounds from the mistakes list, weakest first) and a progress dashboard (per-topic accuracy and coverage, mistakes count, last 10 exams, "ready for the exam?" after 3 passed mock exams in a row).
- Server-side mock exam: generation with shuffled options, server deadline and atomic answer saving, server scoring, results review; guest exams via an httpOnly cookie and moved to the account on sign-in.

### Changed

- Font loaded in two weights (400, 700) instead of three: 144 KB → 94 KB.
- The original single-file trainer UI, build script and tests moved to `legacy/`.
- Topics are per-bank data instead of hardcoded number ranges; ranges are only used at import time.

### Fixed

- Question extractor: handles both poppler `pdftotext` line layouts (on poppler 26.x it found 15 of 509 questions; now 509 of 509).
- Forms with Server Functions no longer reset the admin's input after a validation error.

### Security

- Override `effect` to 3.22.6 (ReDoS advisory GHSA-7589-6fvf-x4pw in the version pinned by Prisma's CLI config loader).
- Override nested `zod` (pinned to 4.1.11 by `@vercel/cli-config`) to the project's version (advisory GHSA-mrhx-c7xc-m3w5).

## [0.1.0] - 2026-12-05

### Added

- Personal offline trainer: PDF extractor scripts, study logic with unit tests, single-file Arabic RTL UI.

[Unreleased]: https://github.com/Baraa-Rj/tawriya-theoritcal-learning/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/Baraa-Rj/tawriya-theoritcal-learning/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/Baraa-Rj/tawriya-theoritcal-learning/releases/tag/v0.1.0
