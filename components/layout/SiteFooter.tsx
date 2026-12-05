import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto w-full max-w-3xl space-y-1 px-4 py-4 text-sm text-muted">
        <p>{site.name}: أداة دراسة مجانية، وليست جهة رسمية.</p>
        <p>لا نستخدم أدوات تتبّع.</p>
      </div>
    </footer>
  );
}
