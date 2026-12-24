import Link from "next/link";

type PagerProps = { page: number; pageCount: number; path: string; params?: Record<string, string | undefined> };

export function Pager({ page, pageCount, path, params = {} }: PagerProps) {
  if (pageCount <= 1) return null;
  const href = (target: number) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
    search.set("page", String(target));
    return `${path}?${search}`;
  };
  const link = "flex min-h-11 items-center font-semibold underline underline-offset-4";
  return (
    <nav aria-label="Halaman" className="mt-8 flex items-center gap-5">
      {page > 1 && <Link className={link} href={href(page - 1)}>Sebelumnya</Link>}
      <span>
        Halaman {page} dari {pageCount}
      </span>
      {page < pageCount && <Link className={link} href={href(page + 1)}>Berikutnya</Link>}
    </nav>
  );
}
