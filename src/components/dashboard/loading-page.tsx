/**
 * Kerangka selama data halaman dimuat. Dipasang lewat `loading.tsx` di samping setiap `page.tsx`,
 * karena batas di layout bersama tidak berlaku saat berpindah antarhalaman di dalamnya.
 */
export function LoadingPage() {
  return (
    <div role="status">
      <span className="sr-only">Memuat…</span>
      <div className="skeleton h-12 w-60" />
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="skeleton h-56" />
        <div className="skeleton h-56" />
      </div>
      <div className="skeleton mt-5 h-72" />
    </div>
  );
}
