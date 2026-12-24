# Event Here

Platform event dari ujung ke ujung: pengunjung menemukan acara di kotanya, mengambil tiket gratis atau membayar dengan simulasi, lalu admin memindainya di pintu masuk.

**[Buka situsnya](https://eventhere-eta.vercel.app)** · [Masuk sebagai demo](https://eventhere-eta.vercel.app/login) · [Dokumen proyek](docs/)

> Proyek portofolio. Semua event fiktif dan tidak ada uang sungguhan. Pembayaran memakai Midtrans sandbox, yaitu mode uji coba.

![Landing page dengan tiket 3D yang mengikuti kursor](docs/images/landing.webp)

| Tiket peserta | Check-in | Dashboard admin |
| --- | --- | --- |
| <img src="docs/images/tiket.png" width="220" alt="Tiket dengan QR di ponsel"> | <img src="docs/images/check-in.webp" width="220" alt="Memindai QR tiket sampai layar hijau Silakan masuk"> | <img src="docs/images/admin.png" width="460" alt="Ringkasan admin: event berlangsung, kuota terisi, dan hitung mundur"> |

Gambar kamera di rekaman check-in diganti dengan gambar QR. Pemindai dan servernya berjalan seperti biasa.

## Mencoba tanpa mendaftar

Buka [halaman masuk](https://eventhere-eta.vercel.app/login), lalu pilih salah satu:

- **Coba sebagai customer:** kamu mendapat akun baru dengan satu tiket contoh. Ambil tiket event gratis, buka QR-nya, atau batalkan pesanannya. Akunnya dihapus setelah 24 jam.
- **Coba sebagai admin:** lihat event, peserta, dan riwayat perubahan. Admin demo hanya bisa membaca, dan nama serta email disamarkan di server. Karena itu check-in ditunjukkan lewat rekaman di atas.

## Fitur

- **Pengunjung:** landing page 3D, pencarian dan filter event, mode terang dan gelap.
- **Customer:** ambil sampai beberapa tiket sekaligus, QR per peserta, riwayat pesanan, pembatalan, dan pembayaran simulasi lewat Midtrans sandbox.
- **Admin:** event dan jenis tiket, kategori, pengguna, daftar peserta dengan ekspor CSV, riwayat perubahan.
- **Di pintu masuk:** pindai QR dengan kamera browser atau ketik kode tiket, dan batalkan check-in yang keliru.

## Masalah teknis yang diselesaikan

| Masalah | Solusi | Tes |
| --- | --- | --- |
| Banyak orang berebut kursi terakhir | Kuota ditahan dengan satu `UPDATE` bersyarat, dijaga constraint di database. Dari 100 permintaan bersamaan untuk 10 kursi, tepat 10 yang berhasil | [T-01](tests/integration/orders.test.ts) |
| Notifikasi pembayaran bisa ganda, terlambat, tidak berurutan, atau hilang | Statusnya selalu ditanyakan ulang ke Midtrans dan diterapkan di satu tempat yang mengunci pesanannya. Lima notifikasi bersamaan menerbitkan tiket sekali | [T-10 sampai T-23](tests/integration/payments.test.ts) |
| Satu tiket dipindai beberapa perangkat sekaligus | Semua syarat check-in ada di dalam satu `UPDATE`. Dari 10 pindaian bersamaan, tepat satu yang berhasil | [T-30](tests/integration/check-in.test.ts) |
| QR bisa dipalsukan atau diubah | Isi QR ditandatangani dengan HMAC-SHA256 dan tidak memuat nama atau email | [T-31, T-34](tests/integration/check-in.test.ts) |
| Demo admin terbuka untuk umum | Izin menulis dan penyamaran data diperiksa di server. Tesnya membaca folder API, jadi endpoint baru yang lupa dilindungi langsung ketahuan | [T-60, T-61](tests/integration/accounts.test.ts) |
| Demo harus selalu terlihat hidup | Tugas harian menghapus akun demo dan menjadwalkan ulang event contoh. Aman dijalankan berulang | [T-63](tests/integration/events.test.ts) |

## Arsitektur

```mermaid
flowchart LR
    U[Browser] --> P[Halaman Next.js]
    U -- perubahan data --> R[Route handler /api]
    P --> Q[queries.ts: baca dan samarkan]
    R --> S[service.ts: aturan dan transaksi]
    Q --> D[(PostgreSQL)]
    S --> D
    C[Vercel Cron, sekali sehari] --> R
```

| Teknologi | Alasan |
| --- | --- |
| Next.js 16, React 19, TypeScript | Kerangka halaman dibuat saat build sehingga cepat tampil, dan data pribadi menyusul per permintaan |
| PostgreSQL dan Prisma 7 | Transaksi dan constraint menjaga kuota tetap tepat |
| Better Auth | Hashing password dan sesi tidak dibuat sendiri |
| Zod | Satu skema untuk memeriksa formulir dan API |
| Three.js dengan React Three Fiber | Adegan 3D. Dilewati jika pengunjung mengurangi gerakan atau menghemat data |
| Vitest dan Playwright | Tes unit, tes integrasi dengan PostgreSQL sungguhan, dan tes browser di Chromium serta WebKit |

Semua tes berjalan di [GitHub Actions](https://github.com/YuB14/event.here/actions) setiap kali kode didorong ke `main`. Rancangan lengkapnya ada di [docs/06](docs/06-system-architecture.md).

## Menjalankan sendiri

Butuh Node.js 24 dan database PostgreSQL. Tanpa database sendiri, `npx prisma dev` menjalankan yang sementara dan mencetak alamatnya. Kunci Midtrans boleh kosong: tiket berbayar lalu tampil "Segera hadir".

```bash
git clone https://github.com/YuB14/event.here.git
cd event.here
npm ci
cp .env.example .env.local   # lalu isi nilainya
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Untuk menjadi admin, buat akun di `/register`, lalu jalankan `npm run admin:grant -- email@kamu.com`.

| Pemeriksaan | Perintah |
| --- | --- |
| Lint dan tipe | `npm run lint` dan `npm run typecheck` |
| Tes unit | `npm test` |
| Tes integrasi | `npm run test:integration` |
| Tes browser | `npm run build`, lalu `npm run test:e2e` |

Dua tes terakhir menulis dan menghapus isi `TEST_DATABASE_URL`, jadi pakai database terpisah.

## Batasan

- Pembayaran hanya simulasi. Refund tercatat, tetapi halaman admin untuk menyelesaikannya belum ada.
- Belum ada email, jadi password yang lupa tidak bisa direset.
- Check-in membutuhkan internet. Tanpa itu, dua perangkat tidak bisa tahu tiket mana yang sudah dipakai.
- Hanya ada satu penyelenggara: admin mengelola semua event.

Data yang disimpan dan cara menghapusnya dijelaskan di [catatan privasi](https://eventhere-eta.vercel.app/privasi).

## Lisensi

[MIT](LICENSE)
