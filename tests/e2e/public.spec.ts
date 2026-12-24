import { expect, test } from "@playwright/test";

for (const path of ["/", "/login", "/register"]) {
  test(`T-66: label demo tampil di ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByText("Demo: pembayaran simulasi")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });
}

test("filter kategori lalu memilih event mengarah ke login", async ({ page }) => {
  await page.goto("/");
  const upcoming = page.getByRole("region", { name: "Akan datang" });
  await expect(upcoming.getByRole("listitem")).toHaveCount(6);
  await upcoming.getByRole("button", { name: "Film" }).click();
  await expect(upcoming.getByRole("listitem")).toHaveCount(1);
  await upcoming.getByRole("link", { name: "Layar Tancap Akhir Pekan" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fevents%2Flayar-tancap$/);
  await expect(page.getByText("Event pilihanmu: Layar Tancap Akhir Pekan")).toBeVisible();
});

test("halaman tidak melebar ke samping", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
