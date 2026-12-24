import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

// Wajib database terpisah: tes akan menulis dan menghapus data.
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Isi TEST_DATABASE_URL dengan database khusus tes.");
if (url === process.env.DATABASE_URL || url === process.env.DIRECT_DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL tidak boleh sama dengan database pengembangan.");
}
process.env.DATABASE_URL = url;
