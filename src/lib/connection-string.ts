/**
 * Pustaka `pg` saat ini memperlakukan mode ini sama seperti `verify-full`, tetapi versi berikutnya
 * akan melonggarkannya. Ditulis jelas agar sertifikat server selalu diperiksa, dan peringatannya hilang.
 */
export function withStrictSsl(connectionString: string) {
  if (/[?&]uselibpqcompat=true(&|$)/.test(connectionString)) return connectionString;
  return connectionString.replace(/([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}
