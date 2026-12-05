import type { PrismaClient } from "../generated/prisma/client";
import { questionSearchText } from "../lib/domain/arabic";
import { toArabicDigits as ar } from "../lib/format";
import type { StorageAdapter } from "../lib/storage/types";
import { type FakeShape, fakeSignPng } from "./fake-images";

/**
 * Clearly fake development data. Nothing here is real exam content:
 * every question, option, topic, sign and explanation is a placeholder.
 */
export const FAKE_BANK_TITLE = "بنك أسئلة تجريبي (بيانات مزيّفة)";
export const FAKE_QUESTION_COUNT = 40;
export const FAKE_TOPIC_COUNT = 4;
export const FAKE_SIGN_CODES = ["9001", "9002", "9003", "9004", "9005"] as const;

const SHAPES: FakeShape[] = ["circle", "triangle", "square", "diamond", "ring"];

/** Image keys are namespaced by bank so the image route can apply the licence gate. */
export const fakeSignKey = (bankId: string, code: string) => `banks/${bankId}/signs/${code}.png`;

export async function seedFakeData(db: PrismaClient, storage: StorageAdapter): Promise<{ bankId: string }> {
  const { bankId } = await db.$transaction(async (tx) => {
    const category = await tx.licenseCategory.upsert({
      where: { slug: "private" },
      update: {},
      create: { slug: "private", nameAr: "خصوصي" },
    });

    // Re-running the seed replaces the fake bank (cascades to its content).
    await tx.questionBank.deleteMany({ where: { title: FAKE_BANK_TITLE } });

    const bank = await tx.questionBank.create({
      data: {
        categoryId: category.id,
        year: 2026,
        title: FAKE_BANK_TITLE,
        source: "بيانات تجريبية مولّدة لأغراض التطوير",
        licenseStatus: "permitted",
        permissionNote: "بيانات مزيّفة، لا تمثّل أي امتحان حقيقي.",
        answerKeyMethod: "explicit",
        isActive: true,
        examRules: {
          create: { questionCount: 30, passMark: 26, minutes: 40, source: null, verified: false },
        },
      },
    });

    const topics: { id: string }[] = [];
    for (let t = 1; t <= FAKE_TOPIC_COUNT; t++) {
      topics.push(
        await tx.topic.create({
          data: { bankId: bank.id, slug: `demo-${t}`, nameAr: `موضوع تجريبي ${ar(t)}`, order: t },
        }),
      );
    }

    const perTopic = FAKE_QUESTION_COUNT / FAKE_TOPIC_COUNT;
    await tx.question.createMany({
      data: Array.from({ length: FAKE_QUESTION_COUNT }, (_, i) => {
        const n = i + 1;
        const topic = topics[Math.floor(i / perTopic)];
        if (!topic) throw new Error("topic missing");
        const signCode = FAKE_SIGN_CODES[i];
        const text = `سؤال تجريبي ${ar(n)}: نص مزيّف لأغراض التطوير فقط.`;
        const options = [1, 2, 3, 4].map((k) => `نص خيار تجريبي ${ar(k)}`);
        return {
          bankId: bank.id,
          topicId: topic.id,
          number: n,
          text,
          options,
          searchText: questionSearchText({ text, options }),
          correctIndex: (n * 3) % 4,
          // Questions 1-5 show one fake sign each; question 6 uses fake signs as option images.
          images: n <= 5 && signCode ? [fakeSignKey(bank.id, signCode)] : [],
          optionImages: n === 6 ? FAKE_SIGN_CODES.slice(0, 4).map((c) => fakeSignKey(bank.id, c)) : undefined,
          answerVerified: true,
          officialExplanation: n % 4 === 0 ? `شرح تجريبي للسؤال ${ar(n)}: نص مزيّف.` : null,
        };
      }),
    });

    await tx.sign.createMany({
      data: FAKE_SIGN_CODES.map((code, i) => ({
        bankId: bank.id,
        code,
        imageKey: fakeSignKey(bank.id, code),
        meaningAr: `إشارة تجريبية ${ar(i + 1)}`,
      })),
    });

    return { bankId: bank.id };
  });

  for (const [i, code] of FAKE_SIGN_CODES.entries()) {
    await storage.put(
      fakeSignKey(bankId, code),
      fakeSignPng(SHAPES[i % SHAPES.length] ?? "circle"),
      "image/png",
    );
  }
  return { bankId };
}
