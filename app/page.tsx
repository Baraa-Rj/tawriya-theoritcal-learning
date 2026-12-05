import { site } from "@/lib/site";

// Placeholder landing page; the full landing page comes with guest practice.
export default function HomePage() {
  return (
    <section aria-labelledby="home-title" className="space-y-3">
      <h1 id="home-title" className="text-2xl font-bold">
        {site.name}
      </h1>
      <p className="text-muted">{site.description}</p>
      <p className="rounded-md border border-line bg-brand-soft px-4 py-3">الموقع قيد الإنشاء.</p>
    </section>
  );
}
