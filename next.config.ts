import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Daftar sumber yang boleh dimuat browser. Script yang ditulis langsung di halaman harus diizinkan
 * ('unsafe-inline'), karena halaman dibuat saat build sehingga tidak bisa diberi nonce per permintaan.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  // React memakai `eval` untuk pesan kesalahan, hanya saat pengembangan.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Strict-Transport-Security tidak ada di sini karena sudah dikirim Vercel. */
const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Kamera dipakai halaman check-in.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
