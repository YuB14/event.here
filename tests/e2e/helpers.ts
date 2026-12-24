import type { Page } from "@playwright/test";

/** Di ponsel, menu dashboard ada di dalam laci. */
export async function openMenu(page: Page) {
  const button = page.getByRole("button", { name: "Buka menu" });
  await page.getByRole("button", { name: /Buka menu|Keluar/ }).first().waitFor();
  if (await button.isVisible()) await button.click();
}
