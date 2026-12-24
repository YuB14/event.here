import { expect, test } from "@playwright/test";
import { openMenu } from "./helpers";
import { randomUUID } from "node:crypto";

const password = "kata-sandi-panjang-1";

test("daftar dari sebuah event, ubah nama, keluar, lalu masuk lagi", async ({ page }) => {
  const email = `e2e-${randomUUID()}@example.org`;
  // Halaman sebelumnya tetap ada di DOM tetapi tersembunyi, jadi cari di `main` yang tampil.
  const main = page.getByRole("main");
  await page.goto("/login?next=%2Fevents%2Flayar-tancap");
  await main.getByRole("link", { name: "Buat akun" }).click();
  await expect(main.getByText("Event pilihanmu: Layar Tancap Akhir Pekan")).toBeVisible();
  await main.getByLabel("Nama").fill("Sari");
  await main.getByLabel("Email").fill(email);
  await main.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Buat akun" }).click();

  await expect(page).toHaveURL(/\/events\/layar-tancap$/);
  await expect(main.getByText("Pemesanan tiket masih dibangun")).toBeVisible();
  await page.goto("/dashboard/profile");
  await main.getByLabel("Nama").fill("Sari Baru");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(main.getByText("Nama disimpan.")).toBeVisible();

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard$/);

  await openMenu(page);
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);

  await main.getByLabel("Email").fill(email);
  await main.getByLabel("Password").fill("password-yang-salah");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(main.getByText("Email atau password salah.")).toBeVisible();
  await main.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Halo, Sari Baru" })).toBeVisible();
});

test("US-17: berpindah antara customer demo dan admin demo", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Coba sebagai customer" }).click();
  await expect(page.getByRole("heading", { name: "Halo, Customer Demo" })).toBeVisible();
  await page.getByRole("button", { name: "Coba sebagai admin" }).click();
  await expect(page.getByRole("heading", { name: "Ringkasan" })).toBeVisible();
  await expect(page.getByText("Demo: pembayaran simulasi")).toBeVisible();
  await openMenu(page);
  await page.getByRole("link", { name: "Pengguna", exact: true }).click();
  await expect(page.getByRole("button", { name: "Tambah pengguna" })).toBeDisabled();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
