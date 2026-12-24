# 09. Keamanan Aplikasi

Situs ini demo tanpa uang sungguhan, tetapi bisa diakses siapa saja dan dapat menyimpan data pengunjung. Karena itu, hak akses dan perlindungan data tetap diterapkan penuh.

## 1. Yang dilindungi

| Aset | Ancaman utama | Perlindungan utama |
| --- | --- | --- |
| Pembayaran | Webhook palsu, harga dimanipulasi | Signature, cek status ke Midtrans, harga dari database |
| Tiket | QR dipalsukan atau dipakai ulang | HMAC, check-in atomik |
| Data peserta | Melihat data orang lain | Pemeriksaan kepemilikan di setiap query |
| Akun admin | Pengambilalihan akun | Password kuat, pembatasan percobaan |
| Admin demo | Mengubah data atau mengintip data pengunjung | `requireAdminWrite()`, penyamaran di server |
| Kuota | Bot memborong tiket atau membuat banyak akun demo | Rate limit, batas per orang, pembersihan harian |

## 2. Login dan sesi

- Pakai Better Auth. Jangan membuat sendiri hashing password atau token.
- Password minimal 12 karakter, boleh memakai semua karakter, dan mendukung password manager.
- Cookie sesi: `HttpOnly`, `Secure`, `SameSite=Lax`.
- Reset password mencabut semua sesi lain.
- Pesan login dan reset tidak mengungkap apakah email terdaftar.
- Akun admin pemilik memakai password unik yang tidak pernah ditulis di repository atau README. 2FA (verifikasi dua langkah) boleh menyusul.
- Akun demo tidak bisa mengganti password, email, atau profil. Karena admin demo dipakai bersama, keluar dari satu perangkat hanya mencabut sesi perangkat itu.

## 3. Hak akses

| Tindakan | Pengunjung | Customer | Admin demo | Admin |
| --- | --- | --- | --- | --- |
| Melihat event terbit | Ya | Ya | Ya | Ya |
| Membuat pesanan | Tidak | Ya | Tidak | Ya |
| Melihat pesanan dan tiket | Tidak | Milik sendiri | Semua, disamarkan, tanpa QR | Semua |
| Ekspor peserta | Tidak | Tidak | Tidak | Ya |
| Mengelola event, refund, check-in | Tidak | Tidak | Tidak | Ya |

- Setiap route handler dan query pribadi memanggil `requireUser()`, `requireAdmin()` untuk membaca, atau `requireAdminWrite()` untuk mengubah. `createOrder` juga menolak admin demo.
- Kode tiket, tautan event online, dan isi pesan audit yang memuat data pribadi juga disembunyikan dari admin demo.
- Pencarian peserta berdasarkan nama atau email dimatikan untuk admin demo. Hasil pencarian bisa mengungkap data yang disamarkan. `proxy.ts`, layout, dan tombol tersembunyi **bukan** pengaman.
- Query milik customer selalu menyertakan `user_id` dari sesi, bukan dari input.
- Data milik orang lain dijawab 404, sehingga keberadaannya tidak terungkap.
- Role tidak dapat dikirim lewat pendaftaran atau profil, dan dibaca ulang dari database untuk tindakan admin.

## 4. Input dan output

- Validasi semua input di server dengan Zod, termasuk parameter URL.
- Pakai query Prisma. Jika perlu SQL langsung, pakai `$queryRaw` dengan template berparameter, bukan `$queryRawUnsafe`.
- Render Markdown tanpa HTML mentah. Jangan memakai `dangerouslySetInnerHTML` untuk isi dari pengguna.
- Alamat tujuan setelah login hanya boleh path internal, untuk mencegah pengalihan ke situs penipu.
- Ekspor CSV: beri tanda kutip tunggal di awal sel yang dimulai dengan `=`, `+`, `-`, `@`, tab, atau carriage return. Ini mencegah isi dijalankan sebagai rumus Excel.
- Kirim ke Client Component hanya kolom yang ditampilkan, bukan seluruh baris database.

## 5. Pembayaran

- [ ] Total dihitung di server.
- [ ] Signature diperiksa dengan Signature Secret Key memakai perbandingan waktu-konstan.
- [ ] Status dan nominal dipastikan lewat API Midtrans.
- [ ] Hasil callback di browser hanya untuk tampilan.
- [ ] Notifikasi berulang tidak berdampak ganda.
- [ ] Data kartu tidak pernah melewati atau tersimpan di server kita.
- [ ] Hanya alamat dan kunci sandbox yang dipakai; kunci produksi tidak pernah disimpan.
- [ ] Peringatan simulasi tampil sebelum tombol bayar.

## 6. QR tiket

- `TICKET_QR_SECRET` minimal 32 byte acak, berbeda dari rahasia lain.
- QR bersifat seperti uang tunai: siapa pun yang memegang gambarnya bisa masuk lebih dulu. Ingatkan customer agar tidak membagikannya.
- Kode tiket acak dan pemeriksaannya hanya untuk admin, sehingga tidak bisa ditebak massal.
- Mengganti rahasia membuat semua QR lama tidak berlaku. Jika terpaksa, terima kunci lama dan baru selama masa peralihan.

## 7. Rate limit

Rate limit adalah batas jumlah permintaan dalam rentang waktu. Angka awal:

| Tindakan | Batas |
| --- | --- |
| Login | 5 per menit per IP dan akun |
| Daftar akun, reset password | 5 per jam per IP |
| Kirim ulang verifikasi | 3 per jam per akun |
| Membuat pesanan | 10 per menit per akun |
| Masuk demo | 10 per jam per IP |
| Check-in | 120 per menit per admin |

Penghitung harus disimpan di database atau Redis. Memori aplikasi tidak bisa diandalkan karena Vercel menjalankan banyak instance. Longgarkan batas per IP jika banyak pengguna berbagi jaringan yang sama.

## 8. Unggahan dan header

- Gambar: hanya admin; JPEG, PNG, atau WebP; maksimal 5 MB; nama file acak; SVG ditolak.
- Header diatur di `next.config.ts`: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`. `Strict-Transport-Security` dikirim Vercel.
- CSP mengizinkan script yang ditulis langsung di halaman (`'unsafe-inline'`). Alternatifnya, nonce, mengharuskan setiap halaman dibuat ulang per permintaan dan tidak cocok dengan Cache Components. Perlindungan utama terhadap XSS tetap React, yang mengamankan semua teks.
- `Permissions-Policy` hanya mengizinkan kamera untuk situs sendiri.
- Pembayaran memakai pengalihan ke halaman Midtrans, jadi CSP tidak perlu mengizinkan domain atau script dari luar.
- Webhook dan cron tidak memakai cookie. Route handler lain yang mengubah data harus memeriksa header `Origin` (sudah dilakukan `route()`).

## 9. Rahasia

- Simpan di environment variables Vercel. `.env*` sudah diabaikan Git.
- Jangan memakai awalan `NEXT_PUBLIC_` untuk rahasia karena nilainya terlihat di browser. Hanya Midtrans Client Key yang boleh publik.
- Validasi environment variables saat aplikasi dimulai.
- Jika rahasia bocor, ganti segera. Menghapusnya dari Git saja tidak cukup.

## 10. Data pribadi

Aplikasi menyimpan nama dan email, sehingga UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi perlu diperhatikan. Bagian ini adalah panduan teknis, bukan nasihat hukum.

- Kumpulkan hanya data yang diperlukan.
- Catatan privasi ada di `/privasi`: data apa yang disimpan, berapa lama, dan cara menghapusnya. Perbarui saat data yang disimpan berubah.
- Formulir peserta untuk akun demo sudah terisi nama rekaan. Sarankan pengunjung tidak memasukkan data asli.
- Jangan menulis email, nama, token, atau isi QR ke log.
- Akun demo dan pesanannya dihapus setelah 24 jam; pesanan event contoh dihapus setelah event selesai.
- Akun biasa yang tidak dipakai selama 90 hari sebaiknya dihapus.

## 11. Jika terjadi insiden

1. Batasi dampak: cabut sesi, ganti kunci, atau matikan situs sementara.
2. Simpan log dan catat urutan waktu.
3. Tentukan data dan pengguna yang terdampak.
4. Beri tahu pihak terkait. UU PDP mengatur pemberitahuan tertulis paling lambat 3 × 24 jam untuk kegagalan pelindungan data pribadi.
5. Perbaiki penyebab, tambahkan tes, dan catat pelajarannya.

## 12. Pemeriksaan sebelum rilis

- [x] Setiap action dan endpoint punya tes untuk pengunjung, customer lain, dan admin.
- [x] `npm audit` ditinjau dan pembaruan keamanan dipasang. 24 Desember 2026: 0 kerentanan.
- [x] Tidak ada rahasia di repository atau bundle browser. 24 Desember 2026: seluruh riwayat Git dan `.next/static` dicocokkan dengan isi `.env.local`.
- [ ] 2FA aktif di akun Vercel, database, Midtrans, dan GitHub milik pemilik proyek.
- [x] Semua perubahan sudah dicoba dengan admin demo dan ditolak server.
- [x] Respons jaringan untuk admin demo tidak memuat nama atau email utuh.
