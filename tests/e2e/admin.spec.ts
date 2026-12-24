import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { testEnv } from "../test-env";

test("US-10 sampai US-12: buat event, tambah tiket, terbitkan, lalu batalkan", async ({ page, browser }) => {
  const id = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const email = `admin-${id}@example.com`;
  const title = `Uji Admin ${id}`;
  await page.goto("/register");
  await page.getByLabel("Nama").fill("Admin Uji");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("sandi-uji-12345");
  await page.getByRole("main").getByRole("button", { name: "Buat akun" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  execFileSync("node", ["scripts/grant-admin.mjs", email], { env: { ...process.env, ...testEnv() }, stdio: "pipe" });

  await page.goto("/admin/events/new");
  const main = page.getByRole("main");
  await main.getByLabel("Judul").fill(title);
  await expect(main.getByRole("complementary").getByRole("heading", { name: title })).toBeVisible();
  await main.getByLabel("Kategori").selectOption({ label: "Workshop" });
  await main.getByRole("radio").first().check();
  await main.getByLabel("Nama tempat").fill("Balai Uji");
  await main.getByLabel("Kota").fill("Bogor");
  await main.getByRole("button", { name: "Simpan sebagai draf" }).click();
  await expect(page).toHaveURL(/\/admin\/events\/[0-9a-f-]{36}$/);

  await expect(main.getByRole("button", { name: "Terbitkan" })).toBeDisabled();
  await main.getByRole("button", { name: "Tambah tiket" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nama").fill("Reguler");
  await dialog.getByRole("button", { name: "Tambah" }).click();
  await expect(main.getByRole("heading", { name: "Reguler" })).toBeVisible();
  await main.getByRole("button", { name: "Terbitkan" }).click();
  const link = main.getByRole("link", { name: /^\/events\// });
  const path = (await link.getAttribute("href"))!;

  // Pengunjung langsung melihatnya, tanpa menunggu cache.
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(path);
  await expect(visitor.getByRole("heading", { name: title })).toBeVisible();

  await main.getByRole("button", { name: "Batalkan event" }).click();
  await dialog.getByLabel("Alasan").fill("Hanya uji coba");
  await dialog.getByLabel(/untuk memastikan/).fill(title);
  await dialog.getByRole("button", { name: "Batalkan event" }).click();
  await expect(main.getByText("Alasan pembatalan:")).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText("Event ini dibatalkan.")).toBeVisible();
});
