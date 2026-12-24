import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { startAdmin, startDemo } from "./helpers";

/** Mengganti kamera dengan gambar QR. Pemindainya tetap membaca gambar itu seperti biasa. */
const fakeCamera = (page: Page, image: string) =>
  page.evaluate(async (source) => {
    const picture = new Image();
    picture.src = source;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const context = canvas.getContext("2d")!;
    const draw = () => {
      context.fillStyle = "#777";
      context.fillRect(0, 0, 1280, 720);
      context.drawImage(picture, 440, 160, 400, 400);
    };
    draw();
    // Kamera sungguhan terus mengirim gambar baru.
    setInterval(draw, 50);
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => canvas.captureStream(20) } });
  }, image);

test("US-11, US-12: pindai QR, ketik kode, batalkan check-in, dan unduh peserta", async ({ page, browser, browserName }) => {
  test.slow();
  const buyer = await (await browser.newContext()).newPage();
  const main = page.getByRole("main");
  await Promise.all([startDemo(buyer), startAdmin(page)]);

  // Dua tiket: satu untuk kamera, satu untuk kode.
  const shop = buyer.getByRole("main");
  await buyer.goto("/dashboard/events/pasar-rasa/register");
  await shop.getByRole("button", { name: "Tambah tiket Masuk" }).click({ clickCount: 2 });
  await shop.getByRole("button", { name: "Ambil tiket" }).click();
  await expect(shop.getByRole("heading", { name: "2 tiketmu sudah terbit" })).toBeVisible();
  const links = await shop.getByRole("article").getByRole("link").evaluateAll((all) => all.map((link) => link.getAttribute("href")!));
  const [scanned, typed] = links.map((href) => href.split("/").at(-1)!);
  await buyer.goto(links[0]);
  const qr = (await shop.getByRole("img", { name: /^QR tiket/ }).screenshot()).toString("base64");

  await page.goto("/admin/events?q=Pasar+Rasa");
  await main.getByRole("link", { name: "Pasar Rasa Nusantara" }).click();
  await main.getByRole("link", { name: "Check-in" }).click();
  await expect(main.getByRole("heading", { name: "Check-in" })).toBeVisible();
  const result = page.getByRole("dialog");

  // WebKit milik Playwright tidak punya `captureStream`, jadi kameranya tidak bisa ditiru.
  if (browserName === "chromium") {
    await fakeCamera(page, `data:image/png;base64,${qr}`);
    await main.getByRole("button", { name: "Nyalakan kamera" }).click();
    await expect(result.getByRole("heading", { name: "Silakan masuk" })).toBeVisible();
    await expect(result.getByText(scanned)).toBeVisible();
    // Hasilnya menutup sendiri, dan tiket yang masih di depan kamera tidak dipindai ulang.
    await expect(result).toBeHidden();
    await page.waitForTimeout(1500);
    await expect(result).toBeHidden();
    await main.getByRole("button", { name: "Matikan kamera" }).click();
  }

  // T-35: jaringan putus tidak pernah tampil sebagai berhasil.
  const code = main.getByLabel("Kode tiket");
  const check = main.getByRole("button", { name: "Periksa kode" });
  await page.route("**/api/admin/check-ins", (route) => route.abort());
  await code.fill(typed);
  await check.click();
  await expect(result.getByRole("heading", { name: "Belum tercatat" })).toBeVisible();
  await page.unroute("**/api/admin/check-ins");
  await result.getByRole("button", { name: "Tiket berikutnya" }).click();
  await expect(code).toHaveValue(typed);

  await check.click();
  await expect(result.getByRole("heading", { name: "Silakan masuk" })).toBeVisible();
  await result.getByRole("button", { name: "Tiket berikutnya" }).click();
  await code.fill(typed.toLowerCase());
  await check.click();
  await expect(result.getByRole("heading", { name: "Sudah dipakai" })).toBeVisible();
  await expect(result.getByText(/^Check-in: .+ WIB$/)).toBeVisible();
  await result.getByRole("link", { name: "Lihat di daftar peserta" }).click();

  await expect(main.getByRole("heading", { name: "Peserta" })).toBeVisible();
  const rows = main.getByRole("listitem");
  await expect(rows).toHaveCount(1);
  await expect(rows.getByText("Hadir", { exact: true })).toBeVisible();
  const downloading = page.waitForEvent("download");
  await main.getByRole("link", { name: "Unduh CSV" }).click();
  const file = await downloading;
  expect(file.suggestedFilename()).toBe("peserta-pasar-rasa.csv");
  const csv = await readFile(await file.path(), "utf8");
  expect(csv.trimEnd().split("\r\n")).toHaveLength(2);
  expect(csv).toContain(typed);

  await rows.getByRole("button", { name: /^Batalkan check-in/ }).click();
  await result.getByLabel("Alasan").fill("Salah orang");
  await result.getByRole("button", { name: "Batalkan check-in" }).click();
  await expect(rows.getByText("Belum hadir")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await page.goto("/admin/audit");
  await expect(main.getByText("Alasan: Salah orang").first()).toBeVisible();
});

test("admin demo melihat peserta rekaan yang disamarkan", async ({ page }) => {
  await startDemo(page);
  await page.getByRole("button", { name: "Coba sebagai admin" }).click();
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "Ringkasan" })).toBeVisible();
  await page.goto("/admin/events?q=Cahaya+Kota");
  await main.getByRole("link", { name: "Pameran Cahaya Kota" }).click();
  await main.getByRole("link", { name: "Peserta" }).click();
  await main.getByLabel("Kehadiran").selectOption({ label: "Hadir" });
  await main.getByRole("button", { name: "Terapkan" }).click();
  await expect(page).toHaveURL(/attendance=in/);
  await expect(main.getByRole("listitem")).toHaveCount(25);
  await expect(main.getByText(/^[A-Z]\*\*\*$/)).toHaveCount(25);
  await expect(main.getByText("@example.com")).toHaveCount(0);
});

test("kamera ditolak: ada petunjuk, dan kode tetap bisa diketik", async ({ page }) => {
  await startAdmin(page);
  const main = page.getByRole("main");
  await page.goto("/admin/events?q=Pasar+Rasa");
  await main.getByRole("link", { name: "Pasar Rasa Nusantara" }).click();
  await main.getByRole("link", { name: "Check-in" }).click();
  const button = main.getByRole("button", { name: "Nyalakan kamera" });
  await expect(button).toBeEnabled();
  await page.evaluate(() =>
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: () => Promise.reject(new DOMException("ditolak", "NotAllowedError")) },
    }),
  );
  await button.click();
  await expect(main.getByText("Izin kamera ditolak.").first()).toBeVisible();
  await expect(button).toBeEnabled();
  await main.getByLabel("Kode tiket").fill("TIDAKADA22");
  await main.getByRole("button", { name: "Periksa kode" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Tiket tidak valid" })).toBeVisible();

  // Kembali saat hasilnya masih terbuka tidak mengunci halaman sebelumnya.
  await page.goBack();
  await main.getByRole("link", { name: "Peserta" }).click();
  await expect(main.getByRole("heading", { name: "Peserta" })).toBeVisible();
});
