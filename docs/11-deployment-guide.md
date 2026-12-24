# 11. Panduan Deployment

Target: Vercel Hobby dengan PostgreSQL terkelola dan Midtrans sandbox. Database, Vercel, tes, dan CI sudah berjalan.

## 1. Lingkungan

| Lingkungan | Pemicu | Database | Midtrans |
| --- | --- | --- | --- |
| Lokal | `npm run dev` | Lokal atau branch pengembangan | Sandbox |
| Preview | Pull request | Database terpisah berisi data uji | Sandbox |
| Online (demo) | Branch produksi | Database demo | Sandbox |

Preview tidak boleh terhubung ke database demo yang online.

## 2. Akun yang diperlukan

- GitHub untuk kode. Buat repository publik agar perekrut bisa membacanya, setelah memastikan tidak ada rahasia di riwayat Git.
- Vercel Hobby. [Ketentuannya](https://vercel.com/legal/terms) membatasi pemakaian pribadi atau non-komersial, sehingga cocok selama tidak ada penjualan sungguhan.
- PostgreSQL terkelola, misalnya Neon, dengan region yang dekat dengan fungsi Vercel. Untuk pengunjung Indonesia, pilih Singapura (`sin1`) jika tersedia di keduanya.
- Midtrans, cukup akun sandbox (mulai M6).
- Layanan email dan domain hanya jika ingin mengaktifkan email.

## 3. Environment variables

| Nama | Rahasia | Mulai | Isi |
| --- | --- | --- | --- |
| `DATABASE_URL` | Ya | M0 | Koneksi pooled untuk aplikasi |
| `DIRECT_DATABASE_URL` | Ya | M0 | Koneksi langsung untuk migrasi |
| `TEST_DATABASE_URL` | Ya | M0 | Database terpisah khusus tes integrasi, hanya lokal dan CI |
| `BETTER_AUTH_SECRET` | Ya | M1 | Acak, minimal 32 byte |
| `BETTER_AUTH_URL` | Tidak | M1 | URL aplikasi. Boleh kosong: otomatis di Vercel, `localhost:3000` di laptop |
| `CRON_SECRET` | Ya | M2 | Acak, minimal 16 karakter. Tanpa ini tugas harian ditolak |
| `TICKET_QR_SECRET` | Ya | M4 | Acak, minimal 32 byte. Wajib: tanpa ini build gagal. Jika diganti, semua QR lama tidak berlaku |
| `MIDTRANS_SERVER_KEY` | Ya | M6 | Kunci sandbox untuk memanggil API. Jika kosong, tiket berbayar tampil "Segera hadir" |
| `MIDTRANS_SIGNATURE_SECRET_KEY` | Ya | M6 | "Signature Secret Key" sandbox untuk memeriksa webhook. Tidak diperlukan di laptop |
| `EMAIL_ENABLED` | Tidak | Opsional | Bawaan `false` |
| `EMAIL_API_KEY` | Ya | Opsional | Wajib jika email aktif |
| `EMAIL_FROM` | Tidak | Opsional | Wajib jika email aktif |

Membuat nilai acak:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Pakai nilai berbeda untuk setiap variabel dan lingkungan. Buat `.env.example` berisi nama variabel tanpa nilai; karena `.gitignore` mengabaikan `.env*`, tambahkan pengecualian `!.env.example`.

Jangan pernah mengisi kunci produksi Midtrans. Aplikasi hanya memanggil alamat sandbox.

## 4. Menjalankan secara lokal

```bash
npm ci
npx prisma migrate dev
npm run db:seed
npm run dev
```

Isi `.env.local` lebih dulu. Tanpa Neon, `npx prisma dev` menjalankan PostgreSQL lokal sementara dan mencetak alamatnya.

Webhook Midtrans tidak bisa dikirim ke `localhost`. Di laptop, status pembayaran diperiksa lewat halaman pesanan yang terbuka, jadi alurnya tetap bisa dicoba sampai selesai.

## 5. Deployment pertama

1. Dorong repository ke GitHub, lalu impor di Vercel.
2. Pastikan branch produksi benar. Repository ini memakai `main`.
3. Atur Node.js ke versi 24 di pengaturan proyek.
4. Isi environment variables untuk Preview dan Production.
5. Jalankan migrasi dan seed ke database demo, lalu deploy.
6. Isi `BETTER_AUTH_URL` hanya jika alamat otomatis dari Vercel tidak cocok, lalu deploy ulang.
7. Buat akun di `/register`, lalu jadikan admin dengan `npm run admin:grant -- email@kamu.com`. Jangan memakai kata sandi yang sama dengan layanan lain.
8. Isi kedua kunci Midtrans dari Dashboard mode Sandbox, menu Settings > Access Keys. Alamat webhook dikirim otomatis bersama setiap transaksi.
9. Lakukan pemeriksaan di bagian 8.

## 6. Cron

`vercel.json`:

```json
{
  "crons": [{ "path": "/api/cron/daily", "schedule": "0 20 * * *" }]
}
```

- Jadwal memakai UTC, jadi ini pukul 03.00 WIB. Di paket Hobby, waktu jalannya bisa meleset sampai 59 menit.
- Jadwal yang lebih sering dari sekali sehari gagal di-deploy di Hobby.
- Cron hanya berjalan di deployment produksi. Untuk mencoba di tempat lain, jalankan `npm run demo:refresh`.
- Vercel berencana memindahkan Cron Jobs ke fitur Schedules setelah 30 Juni 2027. Periksa pengumumannya sebelum tanggal itu.

## 7. Migrasi database

Jalankan sebagai langkah terpisah sebelum kode baru aktif, bukan di setiap build preview:

```bash
npx prisma migrate deploy
npm run db:seed
```

Build membaca database untuk membuat landing page. Jika tabelnya belum ada, build gagal dan versi lama tetap online. Preview juga membutuhkan `DATABASE_URL` sendiri.

Migrasi harus tetap cocok dengan versi aplikasi sebelumnya, karena keduanya sempat berjalan bersamaan.

## 8. Pemeriksaan setelah rilis

- [ ] `/api/health` menjawab 200, landing page menampilkan event, dan label demo terlihat.
- [ ] Kedua tombol demo berfungsi dari jendela penyamaran browser.
- [ ] Customer demo bisa mendaftar event gratis dan melihat QR.
- [ ] Admin demo tidak bisa mengubah data dan hanya melihat data tersamar.
- [ ] Admin pemilik bisa check-in dengan ponsel; pemindaian kedua ditolak.
- [ ] Setelah hari pertama, tugas harian tercatat berhasil di log.
- [ ] Setelah M6: satu pembayaran simulasi menghasilkan tiket.

## 9. Rollback

Rollback berarti kembali ke versi sebelumnya.

1. Di Vercel, buka Deployments dan aktifkan kembali deployment terakhir yang baik.
2. Database tidak ikut kembali. Perbaiki skema dengan migrasi baru, bukan mengedit migrasi lama.

## 10. Perawatan

- **Setiap bulan, dan sebelum melamar kerja:** buka situs, coba kedua peran demo, periksa log tugas harian dan pemakaian paket gratis.
- **Data:** event contoh bisa dibuat ulang dari seed. Jika Anda menambahkan event sendiri, ambil backup sebelum migrasi besar.
- **Dependensi:** pasang pembaruan keamanan dan pastikan CI lolos.

Referensi: [Vercel Cron](https://vercel.com/docs/cron-jobs/usage-and-pricing) · [Mengamankan cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs) · [Migrasi ke Schedules](https://vercel.com/changelog/vercel-cron-jobs-will-migrate-to-schedules)
