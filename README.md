# Tawriya Platform · مدرّب التؤوريا

A public, Arabic-first (RTL), mobile-first study site for the Palestinian driving theory exam (التؤوريا).

> **Status:** v1 in progress. Milestones 1–4 are in place: scaffold, tooling, CI, RTL layout shell, data model, licence-gated data layer, fake seed data, study logic in TypeScript, and guest practice by topic. Features land milestone by milestone; see [CHANGELOG.md](CHANGELOG.md).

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

## Scripts

| Command              | What it does                                                          |
| -------------------- | --------------------------------------------------------------------- |
| `npm run dev`        | Next.js dev server                                                    |
| `npm run lint`       | ESLint (incl. a rule that rejects physical-direction Tailwind classes) |
| `npm run typecheck`  | `tsc --noEmit` (strict)                                               |
| `npm test`           | Vitest: unit + integration (needs `TEST_DATABASE_URL`)                |
| `npm run test:unit`  | Unit tests only (no database)                                         |
| `npm run db:*`       | `up`, `migrate`, `deploy`, `seed`, `reset`                            |
| `npm run test:e2e`   | Playwright e2e (390px mobile + desktop)                               |
| `npm run build`      | Production build                                                      |
| `npm run check`      | lint + format check + typecheck + all Vitest tests + legacy tests + build |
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

## Workflow

- Short-lived feature branches, one milestone per PR, squash-merge into `main`.
- Conventional Commits (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`, `ci:`).
- CI (GitHub Actions) runs `npm run check` and Playwright e2e on every push and PR.
