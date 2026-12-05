import type { LicenseStatus } from "@/generated/prisma/enums";
import { getDb } from "@/lib/data/db";
import { questionSearchText } from "@/lib/domain/arabic";
import { assertTestDatabaseUrl } from "./test-db";

/** Empties every table (except Prisma's migration log) in the test database. */
export async function resetDb(): Promise<void> {
  assertTestDatabaseUrl(process.env.DATABASE_URL);
  const db = getDb();
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"${t.tablename}"`).join(", ");
  await db.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);
}

let counter = 0;

/** Creates a fake bank with one topic, `questions` fake questions and one fake sign. */
export async function createFakeBank(opts: {
  licenseStatus: LicenseStatus;
  isActive: boolean;
  questions?: number;
}): Promise<{ bankId: string; topicId: string; questionIds: string[]; signId: string }> {
  const db = getDb();
  const n = ++counter;
  const category = await db.licenseCategory.upsert({
    where: { slug: "private" },
    update: {},
    create: { slug: "private", nameAr: "خصوصي" },
  });
  const bank = await db.questionBank.create({
    data: {
      categoryId: category.id,
      year: 2026,
      title: `بنك تجريبي ${n} (${opts.licenseStatus}, ${opts.isActive ? "active" : "inactive"})`,
      source: "اختبار",
      licenseStatus: opts.licenseStatus,
      answerKeyMethod: "explicit",
      isActive: opts.isActive,
    },
  });
  const topic = await db.topic.create({
    data: { bankId: bank.id, slug: "demo", nameAr: "موضوع تجريبي", order: 1 },
  });
  const questionIds: string[] = [];
  for (let q = 1; q <= (opts.questions ?? 3); q++) {
    const text = `سؤال تجريبي ${q}`;
    const options = ["خيار أ", "خيار ب", "خيار ج", "خيار د"];
    const row = await db.question.create({
      data: {
        bankId: bank.id,
        topicId: topic.id,
        number: q,
        text,
        options,
        searchText: questionSearchText({ text, options }),
        correctIndex: q % 4,
        officialExplanation: "شرح تجريبي",
      },
    });
    questionIds.push(row.id);
  }
  const sign = await db.sign.create({
    data: { bankId: bank.id, code: `900${n}`, imageKey: `test/${n}.png`, meaningAr: "إشارة تجريبية" },
  });
  return { bankId: bank.id, topicId: topic.id, questionIds, signId: sign.id };
}
