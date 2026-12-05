export function SearchForm({ defaultValue }: { defaultValue: string }) {
  return (
    <form action="/search" method="get" role="search" className="flex gap-2">
      <label htmlFor="q" className="sr-only">
        ابحث برقم السؤال أو رقم الإشارة أو كلمة
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={defaultValue}
        maxLength={100}
        placeholder="مثال: 302 أو «حق الأولوية»"
        className="min-w-0 flex-1 rounded-md border border-line bg-surface p-3"
      />
      <button
        type="submit"
        className="rounded-md bg-brand px-4 py-3 font-bold text-white hover:bg-brand-strong"
      >
        بحث
      </button>
    </form>
  );
}
