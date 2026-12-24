# 03. User Stories dan Acceptance Criteria

Acceptance criteria adalah syarat yang harus terpenuhi agar sebuah story dianggap selesai. Kode `FR` dan `BR` merujuk ke [01-product-requirements.md](01-product-requirements.md).

## Pengunjung

### US-01 Melihat event (FR-01)
Sebagai pengunjung, saya ingin melihat event yang sedang berlangsung dan akan datang agar bisa memilih yang menarik.

- [ ] Event sedang berlangsung dan akan datang tampil di bagian terpisah, diurutkan dari waktu mulai terdekat.
- [ ] Event draf, dibatalkan, dan selesai tidak tampil.
- [ ] Kartu memuat gambar, judul, tanggal, kota, dan harga terendah atau "Gratis".
- [ ] Jika belum ada event, tampil pesan yang jelas.
- [ ] Tanpa WebGL atau dengan reduced motion, semua event tetap bisa dilihat.

### US-02 Mencari event (FR-02)
Sebagai pengunjung, saya ingin mencari dan memfilter event agar cepat menemukan yang cocok.

- [ ] Pencarian dan filter dapat digabungkan dan tersimpan di URL, sehingga bisa dibagikan.
- [ ] Hasil kosong menampilkan tombol untuk menghapus filter.

### US-03 Melihat detail event (FR-03)
Sebagai pengunjung, saya ingin melihat detail lengkap agar bisa memutuskan untuk ikut.

- [ ] Waktu tampil beserta zona waktunya.
- [ ] Setiap jenis tiket menampilkan harga dan statusnya: tersedia, habis, belum dibuka, atau ditutup.
- [ ] Event yang dibatalkan tetap bisa dibuka lewat tautan lama dengan keterangan batal, tanpa tombol daftar.
- [ ] Tautan event online tidak ditampilkan kepada yang belum punya tiket.

## Customer

### US-04 Membuat akun (FR-04)
Sebagai pengunjung, saya ingin membuat akun agar tiket saya tersimpan.

- [ ] Akun baru selalu ber-role `CUSTOMER`, apa pun data yang dikirim dari browser.
- [ ] Jika email aktif, email verifikasi terkirim dan dapat dikirim ulang. Jika tidak, halaman reset password menjelaskan bahwa fitur itu tidak tersedia di demo.
- [ ] Reset password tidak membocorkan apakah sebuah email terdaftar.
- [ ] Setelah login, pengguna kembali ke event yang sebelumnya dibuka.

### US-05 Mendaftar event gratis (FR-05)
Sebagai customer, saya ingin mendaftar event gratis agar mendapat tiket tanpa membayar.

- [ ] Nama dan email diisi untuk setiap peserta.
- [ ] Tiket langsung terbit di dashboard. Jika email aktif, konfirmasi juga dikirim.
- [ ] Jika kuota habis saat formulir dikirim, tidak ada tiket terbit dan pengguna mendapat penjelasan.
- [ ] Menekan tombol dua kali tidak membuat dua pesanan.
- [ ] Batas per orang (BR-02) berlaku untuk gabungan semua pesanan aktif.

### US-06 Membeli tiket (FR-06)
Sebagai customer, saya ingin membayar dengan metode yang saya punya agar tiket saya terkonfirmasi.

- [ ] Total dihitung di server dari harga di database.
- [ ] Halaman pesanan menampilkan sisa waktu pembayaran dan bisa dibuka lagi untuk melanjutkan.
- [ ] Tiket baru terbit setelah server memastikan pembayaran ke Midtrans.
- [ ] Setelah membayar, pengguna melihat "Menunggu konfirmasi" sampai status berubah.
- [ ] Pesanan yang lewat 60 menit menjadi kedaluwarsa, dan kuotanya bisa dipesan orang lain tanpa menunggu tugas harian.
- [ ] Halaman pembayaran menjelaskan bahwa ini simulasi dan menyediakan tautan ke simulator Midtrans.
- [ ] Pembayaran terlambat diproses sesuai BR-06.

### US-07 Menyimpan tiket (FR-07, FR-08, FR-09)
Sebagai customer, saya ingin membuka tiket dari ponsel agar mudah masuk ke lokasi.

- [ ] Setiap peserta mendapat QR berbeda.
- [ ] Halaman tiket menampilkan QR, kode tiket, nama peserta, dan detail event.
- [ ] Customer hanya dapat membuka tiket dari pesanannya sendiri.
- [ ] Tiket batal menampilkan status batal tanpa QR.

### US-08 Membatalkan pendaftaran gratis (FR-10)
Sebagai customer, saya ingin membatalkan pendaftaran agar tempatnya bisa dipakai orang lain.

- [ ] Hanya untuk pesanan gratis, sebelum event dimulai, dan belum ada tiket yang check-in.
- [ ] Ada konfirmasi sebelum pembatalan. Setelah itu tiket tidak berlaku dan kuota kembali.

## Admin

### US-09 Mengelola event (FR-11)
Sebagai admin, saya ingin membuat dan menerbitkan event agar orang bisa mendaftar.

- [ ] Event baru berstatus draf dan bisa dipratinjau.
- [ ] Event tidak bisa terbit tanpa judul, jadwal, lokasi, gambar, dan minimal satu jenis tiket.
- [ ] Waktu selesai harus setelah waktu mulai.
- [ ] Mengubah jadwal atau lokasi event yang sudah punya peserta memunculkan peringatan.
- [ ] Event yang sudah punya pesanan tidak bisa dihapus, hanya dibatalkan.

### US-10 Mengatur tiket (FR-12)
Sebagai admin, saya ingin mengatur beberapa jenis tiket agar harga dan kuota bisa berbeda.

- [ ] Harga 0 berarti gratis. Harga berupa bilangan bulat rupiah.
- [ ] Kuota tidak bisa diturunkan di bawah jumlah yang sudah terpakai atau ditahan.
- [ ] Jenis tiket yang sudah punya pesanan hanya bisa dinonaktifkan.

### US-11 Melihat peserta (FR-13)
Sebagai admin, saya ingin melihat daftar peserta agar persiapan acara akurat.

- [ ] Bisa dicari berdasarkan nama, email, atau kode tiket, dan difilter menurut kehadiran.
- [ ] Ekspor CSV mengikuti filter, aman dibuka di Excel, dan tercatat di audit log.

### US-12 Check-in (FR-14)
Sebagai admin, saya ingin memindai tiket agar antrean masuk berjalan cepat.

- [ ] Hasil dibedakan dengan warna, ikon, dan teks: berhasil, sudah dipakai (beserta waktunya), event salah, tiket batal, tidak valid.
- [ ] Dua perangkat yang memindai tiket sama secara bersamaan menghasilkan tepat satu keberhasilan.
- [ ] Jika kamera ditolak atau rusak, kode tiket bisa diketik.
- [ ] Check-in yang keliru bisa dibatalkan dan tercatat.

### US-13 Memantau dashboard (FR-15)
Sebagai admin, saya ingin melihat ringkasan agar tahu kondisi tiap event.

- [ ] Menampilkan tiket aktif terhadap kuota, pendapatan, dan tingkat kehadiran per event.
- [ ] Pendapatan = total pesanan berstatus `CONFIRMED`, sebelum biaya Midtrans.
- [ ] Kehadiran = tiket yang sudah check-in ÷ tiket aktif.

### US-14 Membatalkan event dan refund (FR-16)
Sebagai admin, saya ingin membatalkan event dan mengembalikan dana agar peserta tidak dirugikan.

- [ ] Pembatalan memerlukan alasan dan pengetikan ulang nama event.
- [ ] Semua tiket menjadi tidak berlaku dan dashboard peserta menampilkan pembatalan. Jika email aktif, peserta juga diberi tahu.
- [ ] Pesanan lunas masuk antrean refund.
- [ ] Refund ditandai selesai dengan nomor referensi dan diberi label simulasi.
- [ ] Refund yang sama tidak bisa diselesaikan dua kali.

### US-15 Menelusuri tindakan (FR-17)
Sebagai admin, saya ingin melihat riwayat tindakan agar kesalahan bisa ditelusuri.

- [ ] Mencatat siapa, apa, kapan, dan objeknya untuk: terbit/batal event, perubahan tiket, refund, pembatalan check-in, ekspor, dan perubahan role.
- [ ] Catatan tidak bisa diubah atau dihapus dari aplikasi.

## Demo portofolio

### US-16 Mengenali situs demo (FR-23)
Sebagai pengunjung, saya ingin tahu bahwa ini demo agar tidak mengira event atau pembayarannya asli.

- [ ] Label "Demo: pembayaran simulasi" tampil di halaman event publik, login, dan daftar. Landing page tidak memuatnya, dan dashboard memakai pemberitahuan akun demo.
- [ ] Peringatan "Jangan mengirim uang sungguhan" tampil tepat sebelum tombol bayar.
- [ ] Tiket dan email memuat tulisan "DEMO".
- [ ] Halaman event contoh memakai `noindex`, sehingga tidak muncul di mesin pencari sebagai event asli.

### US-17 Mencoba tanpa mendaftar (FR-24)
Sebagai perekrut, saya ingin langsung mencoba kedua sisi aplikasi agar bisa menilai dengan cepat.

- [ ] Tombol "Coba sebagai customer" dan "Coba sebagai admin" ada di halaman login dan daftar.
- [ ] Satu klik langsung masuk ke dashboard yang sesuai.
- [ ] Dashboard customer demo sudah berisi satu tiket contoh.
- [ ] Dua pengunjung mendapat akun customer yang berbeda.
- [ ] Admin demo bisa membuka semua halaman admin. Tombol ubah tampil nonaktif dengan penjelasan.
- [ ] Server menolak semua perubahan dari admin demo, termasuk jika dipanggil langsung.
- [ ] Nama dan email disamarkan di server sebelum dikirim ke admin demo.
- [ ] Pengguna bisa berpindah peran demo dengan satu klik.

### US-18 Selalu ada event (FR-25)
Sebagai pengunjung, saya ingin melihat event yang relevan kapan pun situs dibuka.

- [ ] Selalu ada minimal satu event berlangsung dan tiga event akan datang selama tugas harian berjalan.
- [ ] Event mencakup gratis, berbayar, hampir habis, dan online.
- [ ] Pembaruan bisa dijalankan berulang tanpa membuat event ganda.
- [ ] Event yang dibuat pemilik proyek tidak ikut diubah atau dihapus.

### US-19 Menilai kualitas teknis (FR-26)
Sebagai perekrut, saya ingin memahami proyek dari README agar tidak perlu membaca seluruh kode.

- [ ] Memuat tautan demo, tangkapan layar, diagram arsitektur, dan cara menjalankan.
- [ ] Menjelaskan minimal tiga masalah teknis: masalah, solusi, dan tes yang membuktikannya.
- [ ] Menyertakan rekaman singkat check-in, karena admin demo tidak bisa melakukannya.
- [ ] Menyebutkan batasan demo dengan jujur.

## Definition of Done

Story selesai jika semua kriterianya terpenuhi, tes di [10-testing-plan.md](10-testing-plan.md) lolos, lint dan cek tipe bersih, serta sudah dicoba di layar ponsel, dengan keyboard, dan dalam mode terang maupun gelap.
