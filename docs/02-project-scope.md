# 02. Scope dan Batasan Proyek

Kode `FR` merujuk ke [01-product-requirements.md](01-product-requirements.md).

Proyek ini adalah portofolio **non-komersial**. Event di dalamnya fiktif dan pembayarannya simulasi.

## 1. Termasuk

| Area | Cakupan | FR |
| --- | --- | --- |
| Publik | Landing page dengan motion dan 3D, pencarian, detail event | 01–03 |
| Akun | Email dan password | 04 |
| Pendaftaran | Tiket gratis, lalu berbayar lewat Midtrans sandbox | 05, 06, 10 |
| Tiket | QR Code per peserta di dashboard | 07 |
| Customer | Tiket, pesanan, profil | 09 |
| Admin | Event, jenis tiket, peserta, dashboard, simulasi refund, audit log | 11–13, 15–17 |
| Lokasi | Check-in lewat browser ponsel | 14 |
| Demo | Label demo, akun demo, event contoh, README | 23–26 |

**Rilis 1 (M0–M5):** semua kecuali pembayaran, refund, dan laporan lengkap. Sudah layak dipajang.
**Rilis 2 (M6–M8):** pembayaran sandbox, pembatalan event, dashboard admin lengkap, dan penyempurnaan.

## 2. Boleh menyusul

- **P1:** email (FR-08) jika sudah punya domain, pengingat (FR-18), tambah ke kalender (FR-19).
- **P2:** kode promo (FR-20), sertifikat (FR-21), ulasan (FR-22).
- 2FA untuk admin dan uji beban besar.

## 3. Tidak termasuk

| Tidak dikerjakan | Alasan |
| --- | --- |
| Penjualan tiket dan uang sungguhan | Proyek non-komersial di paket Vercel Hobby |
| Refund lewat API Midtrans | Cukup disimulasikan di aplikasi |
| Banyak penyelenggara dengan data terpisah | Diputuskan admin = penyelenggara |
| Role khusus petugas pintu | Check-in memakai akun admin |
| Aplikasi Android/iOS | Website responsif sudah mencukupi |
| Pemilihan kursi | Perlu denah dan penguncian per kursi |
| Check-in tanpa internet | Perlu sinkronisasi antarperangkat untuk mencegah tiket ganda |
| Transfer tiket, banyak bahasa, banyak mata uang | Tidak menambah nilai portofolio sebanding dengan kerumitannya |

## 4. Batasan

- **Teknologi:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, PostgreSQL, Prisma, Better Auth, Vercel.
- **Prisma dikunci di versi 7.** Rilis terbaru di npm adalah 8.x, tetapi Better Auth 1.7.32 baru menyatakan dukungan untuk Prisma 5–7 (dicek 24 Desember 2026).
- **Vercel Hobby** hanya untuk pemakaian pribadi atau non-komersial, dan cron (tugas terjadwal) hanya sekali sehari. Karena itu, pesanan kedaluwarsa diperiksa saat dibutuhkan.
- **Email dimatikan secara bawaan**, karena layanan email umumnya memerlukan domain terverifikasi untuk mengirim ke sembarang alamat.
- **Biaya:** targetnya paket gratis untuk semua layanan. Periksa batas pemakaian masing-masing saat mendaftar.

## 5. Asumsi

- Dikerjakan oleh satu orang.
- Pengunjung utama adalah perekrut yang hanya punya beberapa menit, sering kali lewat ponsel.
- Jumlah pengunjung kecil.

## 6. Risiko

| ID | Risiko | Dampak | Penanganan |
| --- | --- | --- | --- |
| R1 | Scope terlalu besar untuk satu orang | Tidak pernah selesai | Rilis setelah M5; sisanya bertahap |
| R2 | 3D membuat landing page berat | Kesan pertama buruk | Anggaran performa di [05-ui-ux-guidelines.md](05-ui-ux-guidelines.md) dan gambar pengganti |
| R3 | Pengunjung mengira event atau pembayarannya asli | Salah paham, uang terkirim | Label demo, peringatan bayar, `noindex`, hanya sandbox |
| R4 | Admin demo membocorkan data pengunjung | Pelanggaran privasi | Penyamaran di server, tes T-60 dan T-61 |
| R5 | Tugas harian gagal | Event contoh habis | Beberapa event berjadwal panjang, perintah manual, cek log |
| R6 | Database gratis tertidur saat tidak dipakai | Kunjungan pertama lambat | Cache halaman publik dan tampilan memuat yang jelas |
| R7 | Akun demo disalahgunakan | Data penuh | Rate limit dan pembersihan harian |

## 7. Jika nanti menjadi komersial

Jangan sekadar mengganti kunci Midtrans. Diperlukan paket Vercel berbayar, persetujuan merchant Midtrans, refund sungguhan, email dengan domain, 2FA admin, backup, dokumen hukum, penghapusan fitur demo, dan peninjauan keamanan ulang.

## 8. Perubahan scope

Setiap fitur baru dicatat di PRD dengan ID dan prioritas sebelum dikerjakan. Jika masuk P0, tentukan juga apa yang ditunda. Perubahan pada pembayaran, kuota, atau hak akses juga harus memperbarui dokumen 06 sampai 10.
