import { randomInt } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

/** Setiap pengunjung punya alamat IP sendiri, karena masuk demo dibatasi 10 kali per jam per alamat. */
async function startDemo(page: Page) {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  await page.goto("/login");
  await page.getByRole("button", { name: "Coba sebagai customer" }).click();
  await expect(page.getByRole("heading", { name: "Halo, Customer Demo" })).toBeVisible();
}

const noOverflow = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

test("US-05, US-07, US-08: ambil dua tiket, buka QR, lalu batalkan", async ({ page, browser }) => {
  // Halaman sebelumnya tetap ada di DOM tetapi tersembunyi, jadi cari di `main` yang tampil.
  const main = page.getByRole("main");
  await startDemo(page);
  // US-17: tiket contoh sudah ada.
  await expect(main.getByRole("heading", { name: "Tiketmu" })).toBeVisible();
  await expect(main.getByRole("article").filter({ hasText: "Customer Demo" })).toHaveCount(1);

  await page.goto("/dashboard/events/layar-tancap");
  await main.getByRole("link", { name: "Ambil tiket" }).click();
  await expect(page).toHaveURL(/\/layar-tancap\/register$/);
  await main.getByRole("button", { name: "Tambah tiket Umum" }).click();
  const names = main.getByLabel("Nama");
  await expect(names).toHaveCount(2);
  await expect(names.nth(1)).toHaveValue("Bima Contoh");
  await noOverflow(page);

  // Isian yang salah ditandai, dan yang lain tidak hilang.
  await main.getByLabel("Email").nth(1).fill("bukan-email");
  await main.getByRole("button", { name: "Ambil tiket" }).click();
  await expect(main.getByText("Format email tidak valid.")).toBeVisible();
  await expect(main.getByLabel("Email").nth(1)).toBeFocused();
  await main.getByLabel("Email").nth(1).fill("bima@example.com");
  await main.getByRole("button", { name: "Ambil tiket" }).click();

  await expect(page).toHaveURL(/\/dashboard\/orders\/EVT-[2-9A-Y]{8}$/);
  const orderPath = new URL(page.url()).pathname;
  await expect(main.getByRole("heading", { name: "2 tiketmu sudah terbit" })).toBeVisible();
  await noOverflow(page);
  const ticketLink = main.getByRole("article").filter({ hasText: "Bima Contoh" }).getByRole("link");
  const ticketPath = (await ticketLink.getAttribute("href"))!;
  await ticketLink.click();

  const qr = main.getByRole("img", { name: /^QR tiket/ });
  await expect(qr).toBeVisible();
  expect((await qr.boundingBox())!.width).toBeGreaterThanOrEqual(240);
  await expect(main.getByText("TIKET DEMO")).toBeVisible();
  await expect(main.getByText("Bima Contoh", { exact: true })).toBeVisible();
  await noOverflow(page);

  // T-40: pengunjung lain tidak bisa membuka tiket dan pesanan ini.
  const other = await (await browser.newContext()).newPage();
  await startDemo(other);
  for (const path of [ticketPath, orderPath]) {
    await other.goto(path);
    await expect(other.getByRole("main").getByRole("heading", { name: "Tidak ditemukan" })).toBeVisible();
    await expect(other.getByText("Bima Contoh")).toHaveCount(0);
  }

  await page.goto(orderPath);
  await main.getByRole("button", { name: "Batalkan pendaftaran" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ya, batalkan" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(main.getByRole("button", { name: "Batalkan pendaftaran" })).toHaveCount(0);
  await page.goto(ticketPath);
  await expect(main.getByText("tiketnya tidak bisa dipakai untuk masuk")).toBeVisible();
  await expect(qr).toHaveCount(0);
});

test("T-45: tautan event online tidak ada di halaman sebelum punya tiket", async ({ page }) => {
  await startDemo(page);
  for (const path of ["/events/ngoding-bareng", "/dashboard/events/ngoding-bareng", "/dashboard/events/ngoding-bareng/register"]) {
    const html = await (await page.goto(path))!.text();
    expect(html).toContain("Ngoding Bareng");
    expect(html).not.toContain("ruang-daring");
  }
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "Ambil tiket" }).click();
  await expect(main.getByRole("heading", { name: "1 tiketmu sudah terbit" })).toBeVisible();
  await main.getByRole("article").getByRole("link").click();
  await expect(main.getByRole("link", { name: "Buka ruang online" })).toHaveAttribute("href", /ruang-daring/);
});

test("tiket berbayar belum bisa diambil", async ({ page }) => {
  await startDemo(page);
  await page.goto("/dashboard/events/senja-bersuara");
  await expect(page.getByRole("main").getByText("Tiket berbayar belum bisa dibeli.")).toBeVisible();
  await page.goto("/dashboard/events/senja-bersuara/register");
  await expect(page.getByRole("heading", { name: "Tidak ada tiket yang bisa kamu ambil" })).toBeVisible();
});
