import { expect, test } from "@playwright/test";

test("landing page tampil tanpa pita demo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByText("Demo: pembayaran simulasi")).toHaveCount(0);
});

for (const path of ["/events", "/events/layar-tancap", "/login", "/register", "/privasi"]) {
  test(`T-66: label demo tampil di ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByText("Demo: pembayaran simulasi")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });
}

test("filter kategori, buka event, lalu diarahkan ke login", async ({ page }) => {
  await page.goto("/");
  const upcoming = page.getByRole("region", { name: "Akan datang" });
  // Tes admin bisa sedang menambah event, jadi yang diperiksa nama, bukan jumlah.
  await expect(upcoming.getByRole("link", { name: "Senja Bersuara" })).toBeVisible();
  await upcoming.getByRole("button", { name: "Film" }).click();
  await expect(upcoming.getByRole("listitem")).toHaveCount(1);
  await upcoming.getByRole("link", { name: "Layar Tancap Akhir Pekan" }).click();
  await expect(page).toHaveURL(/\/events\/layar-tancap$/);
  await page.getByRole("link", { name: "Masuk untuk ambil tiket" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fevents%2Flayar-tancap$/);
  await expect(page.getByText("Event pilihanmu: Layar Tancap Akhir Pekan")).toBeVisible();
});

for (const path of ["/", "/events", "/events/layar-tancap", "/login", "/privasi"]) {
  test(`${path} tidak melebar ke samping`, async ({ page }) => {
  await page.goto(path);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
}

test("US-02: filter event tersimpan di alamat", async ({ page }) => {
  await page.goto("/events");
  const main = page.getByRole("main");
  await main.getByRole("searchbox").fill("danau");
  await expect(page).toHaveURL(/\?q=danau$/);
  await expect(main.getByRole("listitem")).toHaveCount(1);
  await main.getByText("Seni", { exact: true }).click();
  await expect(main.getByRole("heading", { name: "Tidak ada event yang cocok" })).toBeVisible();
  await main.getByRole("link", { name: "Hapus filter" }).click();
  await expect(main.getByRole("heading", { name: "Pekan Film Pendek" })).toBeVisible();
  await expect(main.getByRole("searchbox")).toHaveValue("");
});

test("event yang tidak ada menampilkan halaman tidak ditemukan", async ({ page }) => {
  await page.goto("/events/tidak-ada");
  await expect(page.getByRole("heading", { name: "Event ini tidak ada" })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
});

test("pilihan tema tersimpan setelah halaman dimuat ulang", async ({ page }) => {
  await page.goto("/login");
  const html = page.locator("html");
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await background();
  await page.getByRole("button", { name: "Ganti mode terang atau gelap" }).and(page.locator(":visible")).first().click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  expect(await background()).not.toBe(light);
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
});

test("header keamanan ada di halaman, API, dan berkas statis", async ({ request }) => {
  for (const path of ["/", "/login", "/api/health", "/events/kota.svg"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"], path).not.toContain("unsafe-eval");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"], path).toContain("camera=(self)");
  }
});

test.describe("dengan gerakan", () => {
  // Adegan 3D ikut dimuat, karena paling mungkin terhalang aturan.
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("Content-Security-Policy tidak memblokir isi situs sendiri", async ({ page }) => {
    const blocked: string[] = [];
    page.on("console", (message) => {
      if (/content.security.policy/i.test(message.text())) blocked.push(message.text());
    });
    for (const path of ["/", "/events", "/events/layar-tancap", "/privasi"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(blocked).toEqual([]);
  });
});

test("event berbayar bisa dipesan setelah pembayaran diatur", async ({ page }) => {
  await page.goto("/events?q=Senja+Bersuara");
  await expect(page.getByRole("main").getByRole("listitem").getByText("Mulai Rp150.000")).toBeVisible();
  await expect(page.getByText("Segera hadir")).toHaveCount(0);
});
