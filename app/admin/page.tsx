import { connection } from "next/server";
import { BanksTable } from "@/components/admin/BanksTable";
import { StatsPanel } from "@/components/admin/StatsPanel";
import { adminStats, listBanksAdmin } from "@/lib/data/admin-queries";

export default async function AdminHomePage() {
  await connection();
  const [banks, stats] = await Promise.all([listBanksAdmin(), adminStats()]);
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">لوحة الإدارة</h1>
      <section aria-labelledby="banks-title" className="space-y-3">
        <h2 id="banks-title" className="text-xl font-bold">
          بنوك الأسئلة
        </h2>
        <BanksTable banks={banks} />
      </section>
      <StatsPanel stats={stats} />
    </div>
  );
}
