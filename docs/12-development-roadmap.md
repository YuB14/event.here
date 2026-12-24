# 12. Roadmap Pengerjaan

Urutan disusun agar setiap milestone menghasilkan sesuatu yang bisa dicoba, dan versi pertama bisa segera dipajang. Ukuran S, M, dan L bersifat relatif, bukan jumlah hari.

```mermaid
flowchart LR
    M0[M0 Fondasi] --> M1[M1 Akun dan demo]
    M1 --> M2[M2 Event dan admin]
    M2 --> M3[M3 Landing page]
    M2 --> M4[M4 Pendaftaran gratis]
    M4 --> M5[M5 Check-in]
    M3 --> R1{{Rilis 1}}
    M5 --> R1
    R1 --> M6[M6 Pembayaran sandbox]
    M6 --> M7[M7 Laporan dan pembatalan]
    M7 --> M8[M8 Penyempurnaan]
    M8 --> R2{{Rilis 2}}
```

## M0. Fondasi (M)

- [x] Pasang Prisma 7, Zod, Vitest, dan Playwright; naikkan `@types/node` ke versi 24.
- [x] Buat database PostgreSQL dan isi `.env.local`.
- [x] Struktur folder, validasi environment variables, `.env.example`.
- [x] Token desain, komponen UI dasar, metadata dan `lang="id"`.
- [x] Label demo di layout utama (US-16).
- [x] CI di GitHub Actions.
- [x] Deployment di Vercel.
- [x] Perbarui `AGENTS.md` sesuai teknologi baru.

**Selesai jika:** aplikasi kosong ter-deploy, terhubung ke database, CI lolos, dan T-66 lolos.

## M1. Akun, hak akses, dan demo (M)

- [x] Daftar dan login (US-04).
- [x] Role, `requireUser()`, `requireAdmin()`, `requireAdminWrite()`, kerangka `/dashboard` dan `/admin`.
- [x] Tombol customer demo dan admin demo (US-17).
- [x] Skrip admin pemilik serta rate limit login dan demo.

**Selesai jika:** T-41, T-42, dan T-62 lolos, serta kerangka tes T-60 sudah berjalan di CI.

## M2. Event dan pengelolaannya (L)

- [x] Kategori, event, dan jenis tiket (US-09, US-10). Unggah gambar diganti 12 gambar bawaan.
- [x] Pratinjau, penerbitan, audit log (US-15).
- [x] Daftar dan detail event, pencarian, filter (US-02, US-03).
- [x] Event contoh dan tugas harian (US-18).
- [x] Dashboard dengan animasi dan pilihan mode terang atau gelap.

**Selesai jika:** admin bisa menerbitkan event, dan T-43, T-50 sampai T-52, T-63, serta T-64 lolos.

## M3. Landing page interaktif (M)

- [x] Bagian sedang berlangsung dan akan datang (US-01).
- [x] Animasi Motion serta adegan tiket 3D dengan gambar pengganti.
- [x] Pemeriksaan anggaran performa dan reduced motion di simulasi ponsel.
- [ ] Pemeriksaan di ponsel sungguhan setelah deployment.

Tombol demo hanya ada di halaman login dan daftar, dan penjelasan proyek ditulis di README, bukan di landing page.

Hasil simulasi 24 Desember 2026 (build produksi, CPU 4× lebih lambat, jaringan 1,6 Mbps, 4 kali ukur): LCP 1,1 sampai 1,6 detik, CLS 0, jeda sentuhan terlama 160 ms, dan kode 3D sekitar 230 KB.

**Selesai jika:** target Web Vitals tercapai di ponsel kelas menengah.

## M4. Pendaftaran gratis dan tiket (L)

- [x] Pembuatan pesanan, penahanan kuota, idempotency (US-05).
- [x] Penerbitan tiket dan QR (US-07).
- [x] Dashboard customer dan pembatalan (US-08).
- [x] Tiket contoh serta pembersihan akun demo.

**Selesai jika:** T-01 sampai T-07, T-40, T-45, T-65, dan T-67 lolos.

## M5. Check-in dan peserta (M)

- [x] Pilih pustaka pemindai: `jsqr`.
- [ ] Coba kamera di ponsel sungguhan setelah deployment.
- [x] Pemindaian, input manual, pembatalan check-in (US-12).
- [x] Daftar peserta dengan penyamaran untuk admin demo, dan ekspor CSV (US-11).

**Selesai jika:** T-30 sampai T-35, T-44, T-60, dan T-61 lolos.

## Rilis 1: siap dipajang

- [x] Event contoh berbayar ditampilkan sebagai "Segera hadir", karena pembayaran belum ada.
- [x] Header keamanan dan catatan privasi (`/privasi`).
- [ ] Pemeriksaan di [09-security-guidelines.md](09-security-guidelines.md). Sisanya: 2FA di akun pemilik.
- [x] README versi pertama (US-19), lihat daftar isinya di bawah.
- [ ] Deployment sesuai [11-deployment-guide.md](11-deployment-guide.md).
- [ ] Minta satu orang mencobanya tanpa penjelasan, lalu perbaiki yang membingungkan.

## M6. Pembayaran sandbox (L)

- [x] Midtrans Snap sandbox, peringatan simulasi, dan halaman pesanan (US-06).
- [x] Webhook, konfirmasi idempotent, pembayaran terlambat.
- [x] Pemeriksaan pesanan kedaluwarsa saat dibutuhkan.
- [ ] Dicoba dengan sandbox sungguhan untuk minimal tiga metode.

**Selesai jika:** T-10 sampai T-19 dan T-21 sampai T-23 lolos, serta sandbox berhasil untuk minimal tiga metode.

## M7. Dashboard, pembatalan, dan refund (M)

- [ ] Dashboard admin (US-13).
- [ ] Pembatalan event dan simulasi refund (US-14).

**Selesai jika:** T-20 dan T-53 lolos, serta angka dashboard cocok dengan data uji.

## M8. Penyempurnaan (S)

- [ ] Pemeriksaan aksesibilitas dan perangkat.
- [ ] README versi akhir dengan bagian pembayaran.
- [ ] Syarat rilis di [10-testing-plan.md](10-testing-plan.md).

## Isi README

Versi pertama ditulis saat Rilis 1. Gambarnya ada di `docs/images/`.

1. Judul, satu kalimat penjelasan, tautan demo, dan keterangan "event fiktif, pembayaran simulasi".
2. Tangkapan layar: landing page, tiket QR, dashboard admin, dan check-in. Tambahkan rekaman singkat landing page 3D dan check-in.
3. Cara mencoba: customer demo dan admin demo.
4. Fitur utama dan teknologi beserta alasan memilihnya.
5. Diagram arsitektur dari [06-system-architecture.md](06-system-architecture.md).
6. Masalah teknis yang diselesaikan. Tulis hanya yang benar-benar sudah dibuat dan dites:

| Masalah | Solusi | Bukti |
| --- | --- | --- |
| Banyak orang berebut kursi terakhir | `UPDATE` bersyarat dan constraint database | T-01 |
| Tiket yang sama dipindai dua perangkat | Check-in atomik | T-30 |
| Notifikasi pembayaran ganda atau tidak berurutan | Penguncian pesanan dan cek status ulang | T-11, T-12 |
| Kuota tertahan padahal cron hanya sekali sehari | Kedaluwarsa diperiksa saat dibutuhkan | T-22 |
| Demo admin terbuka untuk umum | Hanya baca dan penyamaran di server | T-60, T-61 |

7. Cara menjalankan secara lokal dan menjalankan tes.
8. Batasan dan rencana berikutnya.

## Setelah Rilis 2

Pilih berdasarkan nilai belajar: tambah ke kalender (FR-19), email dengan domain sendiri (FR-08), 2FA admin, atau role petugas check-in.

## Cara bekerja

Kerjakan satu story per branch, dengan pull request kecil dan penjelasan yang jelas. Riwayat Git juga dilihat perekrut. Dokumen diperbarui di pull request yang sama jika perilaku sistem berubah.
