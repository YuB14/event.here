import { expect, test } from "@playwright/test";
import { startDemo } from "./helpers";

test("US-06: pesan tiket berbayar, bayar di Midtrans tiruan, lalu tiketnya terbit", async ({ page, request }) => {
  const main = page.getByRole("main");
  // Halaman bayar milik Midtrans diganti, jadi tes tidak bergantung pada situs luar.
  await page.route("https://app.sandbox.midtrans.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>Halaman bayar tiruan</h1>" }),
  );
  await startDemo(page);
  await page.goto("/dashboard/events/senja-bersuara");
  await main.getByRole("link", { name: "Pesan tiket" }).click();
  await main.getByRole("button", { name: "Tambah tiket Reguler" }).click();
  await expect(main.getByText("Tidak ada uang sungguhan.")).toBeVisible();
  await expect(main.getByRole("region", { name: "Ringkasan" }).getByText("Rp150.000").last()).toBeVisible();
  await main.getByRole("button", { name: "Pesan tiket" }).click();

  await expect(main.getByRole("heading", { name: "Selesaikan pembayaran" })).toBeVisible();
  await expect(main.getByText("Menunggu pembayaran")).toBeVisible();
  await expect(main.getByText("Jangan mengirim uang sungguhan.")).toBeVisible();
  await expect(main.getByText(/Sisa waktu (60|59) menit/)).toBeVisible();
  const orderPath = new URL(page.url()).pathname;
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  await main.getByRole("button", { name: "Bayar Rp150.000" }).click();
  await expect(page.getByRole("heading", { name: "Halaman bayar tiruan" })).toBeVisible();
  const paymentId = page.url().split("/").at(-1)!;

  // Kembali sebelum pembayarannya sampai. Alamatnya mengaku lunas, tetapi tidak dipercaya.
  await page.goto(`${orderPath}?order_id=${paymentId}&status_code=200&transaction_status=settlement`);
  await expect(main.getByRole("heading", { name: "Menunggu konfirmasi" })).toBeVisible();
  await expect(main.getByRole("article")).toHaveCount(0);

  await request.get(`http://localhost:3101/tes/bayar/${paymentId}`);
  await expect(main.getByRole("heading", { name: "1 tiketmu sudah terbit" })).toBeVisible();
  await expect(main.getByText("Terkonfirmasi")).toBeVisible();
  await expect(main.getByText("Pesanan berbayar tidak bisa dibatalkan sendiri.")).toBeVisible();
  await main.getByRole("article").getByRole("link").click();
  await expect(main.getByRole("img", { name: /^QR tiket/ })).toBeVisible();
});

test("pesanan yang belum dibayar bisa dibatalkan", async ({ page }) => {
  const main = page.getByRole("main");
  await startDemo(page);
  await page.goto("/dashboard/events/film-pendek/register");
  await main.getByRole("button", { name: "Pesan tiket" }).click();
  await main.getByRole("button", { name: "Batalkan pesanan" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ya, batalkan" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(main.getByText("Dibatalkan", { exact: true })).toBeVisible();
  await expect(main.getByRole("button", { name: /^Bayar/ })).toHaveCount(0);
});
