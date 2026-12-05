import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/data/db";
import { resetDb } from "./helpers";

const session = vi.hoisted(() => ({ user: null as CurrentUser | null }));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => session.user }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));

const actions = await import("@/lib/actions/admin");

const meta = {
  title: "بنك",
  year: "2001",
  source: "اختبار",
  categorySlug: "private",
  categoryNameAr: "خصوصي",
  answerKeyMethod: "explicit",
  topicRanges: "",
};
const fileText = JSON.stringify([
  { n: 1, question: "سؤال تجريبي", options: ["أ", "ب", "ج", "د"], correctIndex: 1 },
]);
const asAdmin = () => (session.user = { id: "a", email: "a@example.com", name: null, role: "admin" });

beforeEach(async () => {
  await resetDb();
  session.user = null;
});

describe("admin Server Functions", () => {
  it("refuse anyone who is not an admin", async () => {
    session.user = { id: "l", email: "l@example.com", name: null, role: "learner" };
    expect((await actions.checkImport(fileText, meta)).ok).toBe(false);
    expect(await actions.createImportedBank(fileText, meta)).toEqual({ ok: false, error: "غير مسموح" });
    expect(await actions.saveBankSettings({}, new FormData())).toEqual({ error: "غير مسموح" });
    expect(await actions.saveQuestion("x", {})).toMatchObject({ ok: false });
    expect(await actions.uploadBankImages(new FormData())).toMatchObject({ ok: false });
    expect(await actions.uploadQuestionImage(new FormData())).toMatchObject({ ok: false });
    expect(await actions.createQuestion("x", {})).toEqual({ ok: false, error: "غير مسموح" });
    expect(await actions.createBank({}, new FormData())).toEqual({ error: "غير مسموح" });
    expect(await getDb().questionBank.count()).toBe(0);
  });

  it("check, create, and validate settings for admins (re-validating on the server)", async () => {
    asAdmin();
    expect(await actions.checkImport("{bad json", meta)).toMatchObject({ ok: false });
    const preview = await actions.checkImport(fileText, meta);
    expect(preview).toMatchObject({ ok: true, summary: { questions: 1, imageFiles: [] } });
    expect(await getDb().questionBank.count()).toBe(0);

    expect(await actions.createImportedBank("[]", meta)).toMatchObject({ ok: false });
    const created = await actions.createImportedBank(fileText, meta);
    if (!created.ok) throw new Error(created.error);
    const bankId = created.bankId;

    const form = (over: Record<string, string>) => {
      const fd = new FormData();
      const base: Record<string, string> = {
        bankId,
        title: "بنك",
        year: "2001",
        source: "اختبار",
        permissionNote: "",
        licenseStatus: "permitted",
        answerKeyMethod: "explicit",
        isActive: "on",
        questionCount: "1",
        passMark: "1",
        minutes: "5",
        rulesSource: "",
      };
      for (const [k, v] of Object.entries({ ...base, ...over })) fd.set(k, v);
      return fd;
    };
    expect((await actions.saveBankSettings({}, form({}))).error).toContain("ملاحظة الإذن");
    expect(
      (await actions.saveBankSettings({}, form({ permissionNote: "إذن", passMark: "5" }))).error,
    ).toContain("علامة النجاح");
    expect(await actions.saveBankSettings({}, form({ permissionNote: "إذن" }))).toMatchObject({ ok: true });
    expect(await getDb().questionBank.findUniqueOrThrow({ where: { id: bankId } })).toMatchObject({
      licenseStatus: "permitted",
      isActive: true,
    });
  });

  it("adds a question to a bank and uploads its image by bank", async () => {
    asAdmin();
    const created = await actions.createImportedBank(fileText, meta);
    if (!created.ok) throw new Error(created.error);
    const topic = await getDb().topic.findFirstOrThrow({ where: { bankId: created.bankId } });
    const edit = {
      text: "سؤال تجريبي ٢",
      options: ["خيار ١", "خيار ٢", "خيار ٣", "خيار ٤"],
      correctIndex: -1,
      answerVerified: false,
      officialExplanation: null,
      topicId: topic.id,
      images: [],
      optionImages: null,
    };
    expect(await actions.createQuestion(created.bankId, edit)).toEqual({
      ok: false,
      error: "اختر الإجابة الصحيحة",
    });
    expect(await actions.createQuestion("missing", { ...edit, correctIndex: 1 })).toMatchObject({
      ok: false,
    });
    expect(await actions.createQuestion(created.bankId, { ...edit, correctIndex: 1 })).toMatchObject({
      ok: true,
      number: 2,
    });

    const fd = new FormData();
    fd.set("bankId", "missing");
    fd.set("file", new File([new Uint8Array([1, 2, 3])], "x.png"));
    expect(await actions.uploadQuestionImage(fd)).toEqual({ ok: false, error: "البنك غير موجود" });
    fd.set("bankId", created.bankId);
    expect(await actions.uploadQuestionImage(fd)).toMatchObject({
      ok: false,
      error: expect.stringContaining("ليست صورة"),
    });
  });

  it("creates an empty bank and opens it", async () => {
    asAdmin();
    const fd = new FormData();
    for (const [k, v] of Object.entries({ ...meta, permissionNote: "", topics: "" })) fd.set(k, v);
    expect((await actions.createBank({}, fd)).error).toContain("موضوعاً واحداً");
    fd.set("topics", "موضوع ١\nموضوع ٢");
    await expect(actions.createBank({}, fd)).rejects.toThrow(/^redirect:\/admin\/banks\//);
    const bank = await getDb().questionBank.findFirstOrThrow({ include: { topics: true } });
    expect(bank).toMatchObject({ licenseStatus: "unverified", isActive: false });
    expect(bank.topics).toHaveLength(2);
  });
});
