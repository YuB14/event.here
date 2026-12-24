# 01. Product Requirements Document (PRD)

Status: draft v2, versi portofolio · Nama produk: Event Here

> **Proyek portofolio non-komersial.** Semua event adalah contoh dan semua pembayaran memakai Midtrans sandbox (mode uji coba tanpa uang sungguhan). Tidak ada tiket yang benar-benar dijual.

## 1. Ringkasan

Website untuk menemukan dan mengelola event. Pengunjung melihat event yang sedang berlangsung dan akan datang di landing page yang interaktif, mendaftar (gratis atau berbayar), lalu menerima tiket dengan QR Code. Admin sebagai penyelenggara mengelola event, memantau peserta, dan melakukan check-in di lokasi.

## 2. Masalah yang diselesaikan

| Pihak | Masalah | Solusi |
| --- | --- | --- |
| Peserta | Informasi event tersebar, pendaftaran dan bukti pembayaran tercecer | Satu tempat untuk mencari event, mendaftar, membayar, dan menyimpan tiket |
| Penyelenggara | Rekap peserta dan pembayaran dilakukan manual | Dashboard peserta, pesanan, dan kehadiran |
| Penyelenggara | Antrean panjang dan tiket ganda di pintu masuk | Check-in dengan memindai QR; satu tiket hanya berlaku sekali |

## 3. Tujuan dan ukuran keberhasilan

Tujuan utama: menunjukkan kemampuan membangun aplikasi lengkap yang rapi, aman, dan bisa langsung dicoba oleh perekrut. Angka target adalah usulan awal.

| Tujuan | Ukuran | Target awal |
| --- | --- | --- |
| Mudah dicoba | Waktu dari landing page sampai masuk sebagai akun demo | < 30 detik, tanpa mengisi formulir |
| Pendaftaran mudah | Pendaftaran gratis selesai sejak formulir dibuka | Median < 2 menit |
| Pembayaran andal | Pesanan lunas yang tiketnya terbit tanpa bantuan admin | ≥ 99% |
| Check-in cepat | Waktu dari QR terbaca sampai hasil tampil | p95 < 1 detik |
| Kuota akurat | Tiket terbit melebihi kuota | 0 |
| Landing page cepat | LCP (waktu konten utama tampil) di perangkat seluler | p75 ≤ 2,5 detik |

## 4. Pengguna

| Peran | Keterangan |
| --- | --- |
| Pengunjung | Belum login. Bisa melihat dan mencari event. |
| Customer | Sudah punya akun. Mendaftar, membayar, dan menyimpan tiket. |
| Admin | Sekaligus penyelenggara, yaitu pemilik proyek. Mengelola seluruh event, peserta, pesanan, refund, dan check-in. |
| Customer demo | Akun customer sementara yang dibuat otomatis untuk satu pengunjung, lalu dihapus setelah 24 jam. |
| Admin demo | Bisa membuka seluruh area admin, tetapi tidak bisa mengubah apa pun. Nama dan email orang lain disamarkan. |

Hanya ada dua role akun, yaitu `ADMIN` dan `CUSTOMER`. Akun demo memakai role yang sama dengan penanda `is_demo`.

## 5. Kebutuhan fungsional

Prioritas: **P0** wajib dan dibagi ke Rilis 1 dan Rilis 2, **P1** menyusul setelahnya, **P2** ide lanjutan.

| ID | Fitur | Prioritas |
| --- | --- | --- |
| FR-01 | Landing page menampilkan event yang sedang berlangsung dan akan datang, dengan animasi dan elemen 3D | P0 |
| FR-02 | Pencarian serta filter kategori, tanggal, kota, dan gratis/berbayar | P0 |
| FR-03 | Halaman detail event: jadwal, lokasi, deskripsi, jenis tiket, sisa kuota | P0 |
| FR-04 | Akun: daftar dan login; verifikasi email dan reset password jika email aktif | P0 |
| FR-05 | Pendaftaran event gratis | P0 |
| FR-06 | Pembelian tiket berbayar melalui Midtrans sandbox | P0 |
| FR-07 | Tiket digital dengan QR Code, satu tiket per peserta | P0 |
| FR-08 | Email verifikasi, konfirmasi tiket, dan pembatalan event. Dapat dimatikan jika belum ada domain | P1 |
| FR-09 | Dashboard customer: tiket saya, riwayat pesanan, profil | P0 |
| FR-10 | Customer membatalkan pendaftaran gratis sebelum event dimulai | P0 |
| FR-11 | Admin membuat, mengubah, menerbitkan, dan membatalkan event | P0 |
| FR-12 | Admin mengatur jenis tiket: harga, kuota, masa penjualan, batas per orang | P0 |
| FR-13 | Admin melihat, mencari, dan mengekspor daftar peserta (CSV) | P0 |
| FR-14 | Check-in dengan kamera, ditambah input kode manual sebagai cadangan | P0 |
| FR-15 | Dashboard admin: pendaftar, pendapatan, tingkat kehadiran | P0 |
| FR-16 | Simulasi refund: admin menandai pesanan sudah direfund | P0 |
| FR-17 | Audit log: catatan tindakan penting admin | P0 |
| FR-23 | Label "Demo: pembayaran simulasi" di halaman event publik, login, dan daftar | P0 |
| FR-24 | Tombol "Coba sebagai customer" dan "Coba sebagai admin" | P0 |
| FR-25 | Event contoh dengan jadwal yang diperbarui otomatis | P0 |
| FR-26 | README berisi tangkapan layar, diagram arsitektur, dan masalah teknis yang diselesaikan | P0 |
| FR-18 | Email pengingat sehari sebelum event | P1 |
| FR-19 | Tambah ke kalender (file `.ics`) | P1 |
| FR-20 | Kode promo | P2 |
| FR-21 | Sertifikat kehadiran | P2 |
| FR-22 | Ulasan setelah event | P2 |

## 6. Kebutuhan non-fungsional

| ID | Kebutuhan |
| --- | --- |
| NFR-01 | Kuota tidak boleh terlampaui walaupun banyak orang mendaftar bersamaan |
| NFR-02 | Notifikasi pembayaran yang datang berulang atau tidak berurutan tidak menggandakan tiket |
| NFR-03 | Aksesibilitas mengikuti WCAG 2.2 level AA |
| NFR-04 | Tampilan berfungsi mulai lebar layar 360 px |
| NFR-05 | Animasi dan 3D menghormati `prefers-reduced-motion`; semua informasi tetap terbaca tanpa 3D |
| NFR-06 | Bahasa antarmuka Indonesia, harga dalam rupiah, waktu tampil dalam zona waktu event (WIB/WITA/WIT) |
| NFR-07 | Data pribadi dikelola sesuai [09-security-guidelines.md](09-security-guidelines.md) |

## 7. Aturan bisnis

- **BR-01** Event tampil di publik hanya jika berstatus `PUBLISHED`. Label "akan datang", "sedang berlangsung", dan "selesai" dihitung dari waktu mulai dan selesai.
- **BR-02** Satu pesanan hanya untuk satu event, maksimal 5 tiket. Batas per orang untuk tiap jenis tiket diatur admin (bawaan 5).
- **BR-03** Kuota ditahan saat pesanan dibuat dan dikembalikan saat pesanan kedaluwarsa, dibatalkan, atau direfund.
- **BR-04** Batas waktu pembayaran 60 menit.
- **BR-05** Pesanan gratis langsung terkonfirmasi. Pesanan berbayar terkonfirmasi hanya berdasarkan status dari Midtrans, bukan dari halaman yang dibuka pengguna.
- **BR-06** Pembayaran yang masuk setelah pesanan kedaluwarsa: tiket terbit jika kuota masih ada; jika habis, pesanan masuk antrean refund.
- **BR-07** Harga yang berlaku adalah harga saat pesanan dibuat. Mengubah harga tidak memengaruhi pesanan lama.
- **BR-08** Tiket hanya bisa dipakai untuk satu kali check-in. Admin dapat membatalkan check-in yang keliru, dan tindakannya tercatat.
- **BR-09** Membatalkan event membatalkan semua tiket. Pesanan berbayar yang sudah lunas masuk antrean refund.
- **BR-10** Jika layanan email aktif, email harus terverifikasi sebelum membuat pesanan. Jika tidak aktif, verifikasi dilewati dan tiket dibuka dari dashboard. Tiket tidak pernah hanya tersedia lewat email.
- **BR-11** Pembayaran selalu memakai sandbox. Aplikasi tidak menyediakan pengaturan untuk beralih ke pembayaran sungguhan.
- **BR-12** Admin demo tidak bisa mengubah data, mengekspor peserta, atau melihat nama dan email yang utuh.
- **BR-13** Setiap klik "Coba sebagai customer" tanpa sesi aktif membuat akun demo baru, sehingga pengunjung tidak saling melihat data. Akun beserta pesanannya dihapus setelah 24 jam.
- **BR-14** Event contoh yang sudah selesai dijadwalkan ulang setiap hari, dan pesanan lamanya dihapus. Jadwal tidak digeser selama event belum selesai, agar tiket yang sudah terbit tetap benar.

## 8. Keputusan yang masih terbuka

Pengembangan bisa dimulai tanpa jawaban ini.

| No | Pertanyaan | Anggapan sementara |
| --- | --- | --- |
| Q1 | Nama produk dan logo? | "Event Here" dengan lambang tiket berbentuk pin peta, dan alamat gratis `.vercel.app` |
| Q2 | Apakah ada event online? | Didukung: lokasi dapat berupa tautan yang hanya terlihat pemilik tiket |
| Q3 | Apakah akan membeli domain? | Tidak; fitur email dimatikan di versi online |

## 9. Istilah

| Istilah | Arti |
| --- | --- |
| Payment gateway | Layanan yang memproses pembayaran, di sini Midtrans |
| Sandbox | Lingkungan uji coba; alurnya mirip asli, tetapi uangnya simulasi |
| Webhook | Pesan otomatis dari Midtrans ke server kita saat status pembayaran berubah |
| Idempotent | Diproses sekali atau berkali-kali, hasil akhirnya sama |
| Check-in | Mencatat bahwa pemegang tiket sudah hadir |
| p75 / p95 | 75% / 95% pengukuran berada di bawah angka tersebut |
