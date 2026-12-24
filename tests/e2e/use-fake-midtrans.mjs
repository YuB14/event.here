// Dimuat sebelum server Next.js saat tes browser. Kode aplikasi sengaja tidak punya cara mengganti alamat Midtrans.
const original = globalThis.fetch;
const sandbox = /^https:\/\/(app|api)\.sandbox\.midtrans\.com/;

globalThis.fetch = (input, init) =>
  original(typeof input === "string" ? input.replace(sandbox, `http://localhost:${process.env.FAKE_MIDTRANS_PORT}`) : input, init);
