import { config } from "dotenv";

/** Pengaturan untuk tes. Selalu memakai database terpisah karena datanya ditulis dan dihapus. */
export function testEnv() {
  config({ path: ".env.local", quiet: true });
  const { TEST_DATABASE_URL: url, DATABASE_URL, DIRECT_DATABASE_URL } = process.env;
  if (!url) throw new Error("Isi TEST_DATABASE_URL dengan database khusus tes.");
  if (process.env.IS_TEST_DATABASE !== "yes" && (url === DATABASE_URL || url === DIRECT_DATABASE_URL)) {
    throw new Error("TEST_DATABASE_URL tidak boleh sama dengan database pengembangan.");
  }
  return {
    DATABASE_URL: url,
    DIRECT_DATABASE_URL: url,
    BETTER_AUTH_SECRET: "rahasia-khusus-tes-bukan-untuk-produksi",
    TICKET_QR_SECRET: "kunci-qr-khusus-tes-bukan-untuk-produksi",
    CRON_SECRET: "kunci-tugas-khusus-tes",
    MIDTRANS_SERVER_KEY: "kunci-server-midtrans-tiruan",
    MIDTRANS_SIGNATURE_SECRET_KEY: "kunci-tanda-tangan-tiruan",
    BETTER_AUTH_URL: "http://localhost:3000",
    // Tanda bahwa alamat di atas memang sudah dialihkan ke database tes.
    IS_TEST_DATABASE: "yes",
  };
}
