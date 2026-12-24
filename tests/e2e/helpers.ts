import { execFileSync } from "node:child_process";
import { randomInt, randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { testEnv } from "../test-env";

/** Setiap pengunjung punya alamat IP sendiri, karena masuk demo dan pendaftaran dibatasi per alamat. */
const setOwnAddress = (page: Page) =>
  page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });

export async function startDemo(page: Page) {
  await setOwnAddress(page);
  await page.goto("/login");
  await page.getByRole("button", { name: "Coba sebagai customer" }).click();
  await expect(page.getByRole("heading", { name: "Halo, Customer Demo" })).toBeVisible();
}

/** Mendaftar akun baru, lalu menjadikannya admin yang boleh mengubah data. */
export async function startAdmin(page: Page) {
  const email = `admin-${randomUUID()}@example.com`;
  await setOwnAddress(page);
  await page.goto("/register");
  await page.getByLabel("Nama").fill("Admin Uji");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("sandi-uji-12345");
  await page.getByRole("main").getByRole("button", { name: "Buat akun" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  execFileSync("node", ["scripts/grant-admin.mjs", email], { env: { ...process.env, ...testEnv() }, stdio: "pipe" });
}

/** Di ponsel, menu dashboard ada di dalam laci. */
export async function openMenu(page: Page) {
  const button = page.getByRole("button", { name: "Buka menu" });
  await page.getByRole("button", { name: "Menu akun" }).waitFor();
  if (await button.isVisible()) await button.click();
}
