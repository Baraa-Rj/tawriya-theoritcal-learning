# Tawriya Platform · مدرّب التؤوريا

**A free, Arabic-first study site for the Palestinian driving theory exam (التؤوريا). Practice by topic, sit a timed mock exam, and review only what you got wrong. No sign-up needed.**

[![CI](https://github.com/Baraa-Rj/tawriya-theoritcal-learning/actions/workflows/ci.yml/badge.svg)](https://github.com/Baraa-Rj/tawriya-theoritcal-learning/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma%207-4169E1?logo=postgresql&logoColor=white)
![Direction: right to left](https://img.shields.io/badge/layout-right--to--left-0a5c45)

| Home | Mock exam | Results and review | Sign library |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/m4-home.png" width="200" alt="Home page in Arabic with a Start practising button and how practice works"> | <img src="docs/screenshots/m6-exam.png" width="200" alt="Mock exam question with four options, a countdown and a grid of 30 question numbers"> | <img src="docs/screenshots/m6-results.png" width="200" alt="Result page showing the score, the pass mark and a review of wrong answers"> | <img src="docs/screenshots/m8-signs.png" width="200" alt="Grid of placeholder signs with numbers, meanings and links to related questions"> |

<sub>Development screenshots. All questions and signs shown are placeholders.</sub>

**For learners**

- Rounds of 20 questions that start with what you haven't seen, then what you get wrong most
- Mock exams timed and scored on the server
- A mistakes list: a question leaves it after two correct answers in a row
- Progress stays on your device, or follows you if you sign in

**For developers**

- **Answers never reach the browser early.** Pages get questions without the answer key, and exams are scored on the server from the learner's saved choices.
- **A licence gate on every public query.** Content without permission can't be served, and integration tests against a real PostgreSQL prove it.
- **Tested end to end:** 100% coverage enforced on the study logic, Playwright at phone and desktop size, and axe accessibility checks on every public page
- **Right-to-left done properly:** a lint rule rejects any left/right CSS class

> **Status: v1.0.0.** Guest practice by topic, server-side mock exams, mistakes review, progress dashboard, search and a sign library for learners; sign-in (Google, email magic link) with progress that follows you across devices; and an admin area to import, fix and verify question banks. See [CHANGELOG.md](CHANGELOG.md).
>
> **Not deployed to production.** The only question bank available today is a private driving school's PDF, imported locally as `unverified`, so it is never public. Production waits for a bank with a real permission or an official public source (see [Deployment](#deployment)).

## Content policy: the platform ships with no exam content

The platform is content-agnostic. Question banks are imported by an admin, and every bank carries a licence status (`unverified`, `permitted`, `official_public`). Public routes only serve banks that are `permitted` or `official_public` **and** active. See [The licence gate](#the-licence-gate).

- `data/`, `build/`, `dist/`, `*.pdf`, `*.bundle` and `.env*` are git-ignored. **Never commit exam content, PDFs or secrets.**
- Development and tests use clearly fake seed data only.
- No AI-generated questions, answers or explanations.

## Requirements

- Node 24 (see `.nvmrc`)
- Docker (for local Postgres), or your own Postgres 16+
- For the question-bank extractor only: Python 3.11+, `pdftotext` (poppler-utils), `pip install pymupdf pillow`

## Setup

```bash
npm install                       # also runs `prisma generate`
cp .env.example .env.local        # defaults match compose.yaml
npm run db:up                     # Postgres 18 on 127.0.0.1:5433 (dev db + tawriya_test)
npm run db:deploy                 # apply migrations
npm run db:seed                   # fake bank: 40 fake questions, 4 topics, 5 fake signs
npx playwright install chromium   # once, for e2e tests
npm run dev                       # http://localhost:3000
```

## Database

Prisma 7 (`prisma/schema.prisma`, `prisma.config.ts`, driver adapter `@prisma/adapter-pg`). Migrations are committed in `prisma/migrations/`; the first one adds CHECK constraints Prisma can't express (exactly 4 options, `correctIndex` 0–3, `passMark ≤ questionCount`, an exam session must belong to a user or a guest token, …).

| Model | Purpose |
| --- | --- |
| `LicenseCategory` | licence type (`private`, `truck`, …) |
| `QuestionBank` | `licenseStatus`, `source`, `permissionNote`, `answerKeyMethod`, `isActive` (new banks start inactive) |
| `ExamRules` | per bank: question count, pass mark, minutes, `source`, `verified` (defaults 30/26/40 are unverified) |
| `Topic`, `Question`, `Sign` | bank content; `Question.optionImages` is JSON (4 nullable keys) |
| `User` | learners and admins (`role`); Auth.js tables come with sign-in |
| `Attempt`, `QuestionProgress`, `Note` | per-learner answers, mistakes state, own explanations |
| `ExamSession` | server-generated mock exam (owned by a user or a guest token) |

- `npm run db:migrate` creates a migration after a schema change (dev only).
- `npm run db:seed` refuses to run with `NODE_ENV=production`: the fake bank is `permitted`, so it would be public.

## The licence gate

All database access goes through `lib/data/`. Public routes may only use `lib/data/public.ts`, whose every query filters with `publicBankWhere()` from `lib/data/license.ts`:

```ts
{ isActive: true, licenseStatus: { in: ["permitted", "official_public"] } }
```

- Public question objects never include `correctIndex` or the explanation; `getPublicAnswerKeys()` is a separate, server-only call.
- ESLint blocks runtime imports of the Prisma client, `pg` and `lib/data/db` outside `lib/data/`, `prisma/` and the integration tests.
- `tests/integration/license-gate.test.ts` builds every licence status × active combination against a real Postgres and checks each public function. Weakening the filter makes those tests fail.

## Study logic (`lib/domain`)

Ported from the trainer's `domain.js` with the same behaviour, now typed:

- `rng.ts`: seedable Mulberry32 RNG and shuffle. Randomness is always injected.
- `exam.ts`: `presentQuestion` (shuffled options, "جميع الإجابات صحيحة" kept last), `buildExam`, `scoreExam`, pass-mark cap, default rules (30/26/40, unverified).
- `progress.ts`: `recordAnswer` (a wrong answer enters the mistakes list; 2 correct in a row graduates), `mistakeIds` (weakest first), `accuracy`.
- `practice.ts`: rounds of 20, unseen questions first, then weakest.
- `topics.ts`: question-number ranges → topic (used at import), per-topic stats.

Rules: no I/O, no framework imports, no `Math.random()` / `Date.now()` (ESLint enforces this). `npm test` fails if coverage of `lib/domain` drops below 100%.

## Guest practice

- `/` landing page, `/practice` topics per public bank, `/practice/<bankId>/<topicId>` a round of 20 (unseen first, then weakest).
- Answer with a tap or keys **1–4** (Arabic-Indic digits work too), **Enter** for the next question.
- The page only receives questions without answers. `checkPracticeAnswer` (Server Function, Zod-validated, licence-gated) returns the correct answer **after** the learner has chosen.
- Banks with an inferred answer key show a notice on the topic list and under every answer not yet verified.
- Guest progress and notes live in `localStorage` (`tawriya:guest:v1`), validated with Zod on load; invalid data is moved aside to `tawriya:guest:v1:corrupt`, never silently overwritten.

## Mock exam (server-side)

- `/exam` → **start** (Server Function): the server picks the questions and shuffles every question's options (`lib/domain/exam.ts`), and stores them with the deadline in `ExamSession`. Rules come from the bank's `ExamRules` (defaults 30/26/40, marked unverified).
- `/exam/<id>`: the browser gets the questions with options **already in display order** and no answer key. It answers by display position; the server maps the position back to the original option.
- Answers are saved with one atomic update that also checks the owner, that the exam is open, and the deadline (+5 s grace). The timer uses server time; when it reaches zero the client submits, and the server auto-submits on the next visit anyway.
- **Submit** claims the session and reads its final answers in one statement, then scores in the same transaction, so a double submit or a late answer can't change the score.
- `/exam/<id>/results`: score, pass mark, duration, and a review (wrong answers first, optional full list) with official explanations and the inferred-answer notice. If the bank stops being public, the score stays and the review is hidden.
- Owners: signed-in user, or a guest identified by a random httpOnly cookie (only its SHA-256 hash is stored). Guest exams move to the account in the sign-in merge. Signed-in exams record attempts and progress (unanswered questions count as mistakes); guest results update the progress kept on the device.

## Bank import (admin)

1. **Extract locally** (never commit the output): put the PDF in `data/`, then
   ```bash
   pip install pymupdf pillow
   npm run extract        # build/questions.json + build/img/*.webp
   ```
   The parser accepts both poppler line layouts (the "سؤال N" cell and the option labels may come first or last). Hand fixes that contain exam text live in the git-ignored `data/text_fixes.json`.
2. **Sign in as an admin** (`npm run admin:grant -- <email>`), open **/admin/import**:
   - choose `build/questions.json`, fill in title, year, source, category and answer-key method (`inferred_first_option` when the correct answer is always option أ), and optionally topic ranges, one per line: `1-171: اسم الموضوع`;
   - **فحص الملف** validates everything with Zod and lists per-row errors; nothing is written;
   - **إنشاء البنك** re-validates on the server and creates the bank **unverified and inactive**;
   - upload the images (pick the whole `build/img` folder); only files the bank references are accepted, checked by content type (PNG/JPEG/WebP, ≤ 2 MB), sent in batches under the hosting request limit.
3. **/admin/banks/&lt;id&gt;**: licence status, source, permission note (required before going public), answer-key method, active flag, mock-exam rules with their source and a "verified" flag, a missing-images check, and the question list (filter unverified, search).
4. **/admin/questions/&lt;id&gt;**: fix text, options, images and option images, topic, correct answer, official explanation, and tick **answer verified** (learners stop seeing the inferred-answer notice for that question).
5. **/admin/banks/new** ("بنك جديد"): create an empty bank (title, year, source, category, answer-key method, topics one per line) to fill by hand. Like imported banks it starts unverified and inactive.
6. **/admin/banks/&lt;id&gt;/questions/new** ("إضافة سؤال" on the bank page): add a question you wrote yourself to the bank: text, four options, the correct answer (none is pre-selected), topic, images, official explanation. It gets the next free number. Only add content you have the right to use; if the bank is public, the question is live as soon as it is saved.
7. **/admin**: banks, registered learners, submitted exams, answers per day, hardest questions.

Images follow the licence: unverified banks keep them on local storage; when a bank becomes `permitted`/`official_public` and Blob is configured, its images are copied to Blob first (nothing changes if one is missing); when it goes back to unverified, the gate closes first, the images are copied back and deleted from Blob. Admins see images of any bank through `/api/admin/images/…` (admin only, never cached). On Vercel the local disk is not persistent, so import unverified banks on your own machine.

## Mistakes review and progress

- `/mistakes`: rounds of up to 20 questions from the mistakes list, weakest first (`mistakeIds`). Two correct answers in a row take a question off the list. Answers are recorded with mode `mistakes`. Guests' lists come from `localStorage`; the questions themselves come from the licence-gated `loadReviewQuestions` Server Function (order kept, non-public questions dropped).
- `/progress`: per bank, questions answered, accuracy and mistakes count; per topic, coverage and accuracy; the last 10 mock exams; and **"ready for the exam?"** (`lib/domain/readiness.ts`): ready when the last 3 mock exams were all passed, with a note that mock-exam rules may not match the official exam. Progress only counts questions that are still public.
- Header on phones: site name and account on the first row, then تدرّب · امتحان · الأخطاء · تقدّمي.

## Search and sign library

- `normalizeArabic` (`lib/domain/arabic.ts`) removes harakat, shadda, tanween and tatweel; unifies alef forms (أ إ آ ٱ → ا), ة → ه and ى → ي; maps Arabic-Indic digits to 0-9 and presentation forms to base letters.
- Every question stores `searchText` (normalised text + options). **Every writer must set it** with `questionSearchText()` (seed, import, editor).
- `/search?q=`: digits search question numbers and sign numbers (exact question number first); words must all match. Results list the options, and the answer is behind a "show answer" toggle (with the inferred-answer notice when relevant). Licence-gated like everything else.
- `/signs`: grid of signs from public banks with their meaning (or "not stated in the source"), a filter by number or meaning, and a link to related questions.

## Sign-in, roles and rate limits

- **Auth.js v5** (`next-auth@5.0.0-beta.32`, the App Router release line, still published as beta) with the Prisma adapter and database sessions (30 days).
- **Google** sign-in when `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` are set. **Email magic links** via Resend when `AUTH_RESEND_KEY` is set; in development without a key, the link is printed to the server log. Production never logs links.
- Roles: `learner` (default) and `admin`. Grant admin with `npm run admin:grant -- <email>` after that person has signed in once. `requireAdmin()` returns 404 for everyone else, so admin pages are not discoverable.
- **Guest merge:** after sign-in, if this device has guest progress, a banner offers to move it into the account (counts add up; the most recent answer decides streak/mistakes; different notes are both kept). Only questions from public banks are merged.
- Signed-in practice records attempts and progress on the server, and notes are saved to the account.
- **Rate limits** (Postgres, fixed window): answer checks 120/min per user or IP; Auth.js POSTs and sign-in actions 30 per 15 min per IP; magic-link emails 5 per 15 min per address; account writes 120/min per user; mock-exam starts 30/hour and answer saves 300/min per user or guest. The client IP comes from `X-Forwarded-For` as set by Vercel; behind another proxy, make sure it overwrites that header.
- e2e tests sign in through the real email code path: `AUTH_RESEND_API_URL` points at a local mock (`e2e/mock-resend.mjs`).

## Image storage

Images sit behind `lib/storage` (`StorageAdapter`). `storageKindFor()` keeps images of **unverified banks on local storage** (`LOCAL_STORAGE_DIR`, git-ignored) in every environment, because Blob URLs are reachable by anyone with the link. Only `permitted` / `official_public` banks may use Vercel Blob (adapter added with the admin import).

Images are served by `/api/images/banks/<bankId>/…`, which returns 404 unless that bank is public (the same licence gate) and caches for 5 minutes only, so a licence change takes effect quickly. `next/image` may only optimise that route (`images.localPatterns`).

## Environment variables

Validated with Zod at server start (`lib/env.ts`, called from `instrumentation.ts`). See `.env.example`.

| Variable               | Required | Default                 | Purpose                                |
| ---------------------- | -------- | ----------------------- | -------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | no       | `http://localhost:3000` | Base URL for metadata and absolute links |
| `DATABASE_URL`         | yes (server) | none            | Postgres connection string             |
| `TEST_DATABASE_URL`    | for tests | none                   | Integration-test database; name must end in `_test` |
| `LOCAL_STORAGE_DIR`    | no       | `data/storage`          | Local image storage root               |
| `AUTH_SECRET`          | yes (server) | none            | Auth.js secret (`openssl rand -base64 32`) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | no | none       | Google sign-in (both or neither)       |
| `AUTH_RESEND_KEY`      | for email sign-in in production | none | Resend API key for magic links |
| `AUTH_EMAIL_FROM`      | no       | Resend onboarding sender | From address for magic links          |
| `AUTH_RESEND_API_URL`  | no       | `https://api.resend.com` | Overridden by e2e tests (local mock)  |
| `BLOB_READ_WRITE_TOKEN` | no      | none                    | Vercel Blob, only for images of public banks |

## Scripts

| Command              | What it does                                                          |
| -------------------- | --------------------------------------------------------------------- |
| `npm run dev`        | Next.js dev server                                                    |
| `npm run lint`       | ESLint (incl. a rule that rejects physical-direction Tailwind classes) |
| `npm run typecheck`  | `tsc --noEmit` (strict)                                               |
| `npm test`           | Vitest: unit + integration (needs `TEST_DATABASE_URL`)                |
| `npm run test:unit`  | Unit tests only (no database)                                         |
| `npm run db:*`       | `up`, `migrate`, `deploy`, `seed`, `reset`                            |
| `npm run admin:grant -- <email> [--revoke]` | Make a signed-in user an admin (or revoke)    |
| `npm run test:e2e`   | Playwright e2e (390px mobile + desktop)                               |
| `npm run build`      | Production build                                                      |
| `npm run check`      | lint + format check + typecheck + all Vitest tests + legacy tests + build |
| `npm run test:scripts` | Python unit tests for the extractor parser (made-up lines)          |
| `npm run extract`    | Run the PDF extractor locally into `build/` (git-ignored)             |

Run `npm run check` before every commit.

## Layout

```
app/                 Next.js App Router pages (Arabic, dir="rtl")
components/          small presentational components (≤150 lines, no business logic)
lib/data/            ALL database access; licence gate (license.ts) and public read API (public.ts)
lib/storage/         image storage interface, local adapter, licence-based storage policy
lib/domain/          pure study logic (exam generation, scoring, mistakes, practice rounds, topic stats); 100% covered
lib/                 env validation, site config, formatting
prisma/              schema, migrations, fake seed
tests/unit/          Vitest, no database
tests/integration/   Vitest against Postgres (licence gate, seed)
e2e/                 Playwright
scripts/             PDF → JSON + images extractor (run locally; output never committed)
legacy/              the original single-file trainer (v0.1.0), kept as-is; its logic now lives in lib/domain/
```

### RTL conventions

- Root is `<html lang="ar" dir="rtl">`; the Arabic font (IBM Plex Sans Arabic) is self-hosted via `next/font`.
- Use logical Tailwind utilities only: `ms-`/`me-`, `ps-`/`pe-`, `start-`/`end-`, `text-start`/`text-end`. ESLint fails on `ml-`, `pr-`, `left-`, `text-right`, etc.

## Accessibility and performance

- Arabic, `dir="rtl"`, logical CSS only (lint-enforced), self-hosted font (two weights), visible focus everywhere, skip link, keyboard answers (1–4, Enter), focus moved to each new question, live regions for feedback and timer milestones, no browser dialogs.
- `e2e/a11y.spec.ts` runs **axe-core** (WCAG 2.0/2.1 A and AA) on every public page, the practice question and feedback, the mock exam, its confirmation and results, and the signed-in pages, at 390 px and on desktop.
- Measured on the production build at 390 px (local): LCP ≈ 0.1–0.3 s, CLS 0, ≈ 260–305 KB transferred per page (≈ 143–186 KB JS, 94 KB fonts).
- No third-party requests at all (tested), no analytics, no trackers.

## Deployment

Hosting target: **Vercel** (preview deployments per PR) + **Neon or Supabase Postgres** + **Vercel Blob**.

1. Create the Postgres database and set `DATABASE_URL` (pooled connection) in Vercel; run `npm run db:deploy` against it.
2. Set `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, Google OAuth (`AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`, redirect URI `<site>/api/auth/callback/google`), Resend (`AUTH_RESEND_KEY`, `AUTH_EMAIL_FROM` on a verified domain), and `BLOB_READ_WRITE_TOKEN`.
3. Sign in once, then `npm run admin:grant -- <email>` with `DATABASE_URL` pointing at that database.
4. Import a bank in **/admin/import** (locally for unverified banks: Vercel's disk is not persistent), review and verify answers, then set its licence and activate it.

**Production rule:** do not deploy to production, and do not mark any bank `permitted` or `official_public`, until there is a written permission from the content owner or an official public source. Preview deployments are fine. Never run `npm run db:seed` against a production database (it refuses unless `ALLOW_FAKE_SEED=1`).

## Workflow

- Short-lived feature branches, one milestone per PR, squash-merge into `main`.
- Conventional Commits (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`, `ci:`).
- CI (GitHub Actions) runs `npm run check` and Playwright e2e on every push and PR.
