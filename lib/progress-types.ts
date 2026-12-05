import type { ExamHistoryEntry } from "@/lib/data/exams";

/** What the dashboard needs about public banks: topics and their question ids. */
export interface DashboardBank {
  id: string;
  title: string;
  topics: { id: string; nameAr: string; questionIds: string[] }[];
}

export type { ExamHistoryEntry };

const dateFormat = new Intl.DateTimeFormat("ar-PS-u-nu-latn", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export const formatDate = (ms: number) => dateFormat.format(new Date(ms));

export const formatPercent = (value: number | null) => (value === null ? "—" : `${Math.round(value * 100)}٪`);
