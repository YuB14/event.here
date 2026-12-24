# 10. Rencana Pengujian

## 1. Strategi

Upaya terbesar diberikan pada bagian yang merugikan jika salah: kuota, pembayaran, hak akses, dan check-in.

| Jenis | Alat | Yang diuji |
| --- | --- | --- |
| Unit | Vitest | Fungsi murni: harga, signature, QR, format waktu, perpindahan status |
| Integrasi | Vitest dan PostgreSQL asli | Service, transaksi, constraint, hak akses |
| End-to-end (E2E) | Playwright | Alur lengkap di browser |
| Aksesibilitas | axe dan pemeriksaan manual | Halaman utama |
| Manual | Ponsel sungguhan | Kamera, 3D, Midtrans sandbox |

Tes integrasi harus memakai PostgreSQL sungguhan. Mock (tiruan) atau SQLite tidak membuktikan penguncian baris bekerja benar.

Midtrans ditiru di tes otomatis agar stabil. Alur sandbox yang asli diuji manual sebelum rilis. Uji beban besar tidak diperlukan untuk demo; perebutan kuota dibuktikan oleh T-01 sampai T-05.

## 2. Skenario wajib

### Kuota dan pesanan

| ID | Skenario | Hasil |
| --- | --- | --- |
| T-01 | 100 permintaan bersamaan untuk 10 kursi | Tepat 10 berhasil; `reserved_count` = 10 |
| T-02 | `idempotencyKey` sama dikirim dua kali bersamaan | Satu pesanan |
| T-03 | Satu akun mengirim beberapa pesanan bersamaan | Batas per orang tidak terlampaui |
| T-04 | Pesanan dua jenis tiket, salah satunya habis | Tidak ada kuota yang tertahan |
| T-05 | Dua pesanan memilih dua jenis tiket dengan urutan terbalik | Tidak terjadi deadlock |
| T-06 | Browser mengirim harga | Diabaikan |
| T-07 | Harga diubah setelah pesanan dibuat | Total pesanan tetap |

### Pembayaran

| ID | Skenario | Hasil |
| --- | --- | --- |
| T-10 | Signature salah | 401, data tidak berubah |
| T-11 | `settlement` sama dikirim 5 kali bersamaan | Tiket terbit sekali |
| T-12 | `pending` datang setelah `settlement` | Pesanan tetap terkonfirmasi |
| T-13 | Nominal tidak sesuai | Tidak dikonfirmasi, ada peringatan |
| T-14 | Bayar terlambat, kuota ada | Tiket terbit |
| T-15 | Bayar terlambat, kuota habis | `REFUND_PENDING` |
| T-16 | Webhook hilang, customer membuka halaman pesanan | Pesanan terkonfirmasi |
| T-17 | Midtrans mati saat pesanan terlambat diperiksa | Pesanan tidak dibuat kedaluwarsa |
| T-18 | Pesanan terlambat diperiksa dari dua tempat bersamaan | Kuota dikembalikan sekali |
| T-19 | Dua percobaan pembayaran sama-sama lunas | Pembayaran kedua masuk refund |
| T-20 | Refund diselesaikan dua kali bersamaan | Satu berhasil, satu `INVALID_STATE` |
| T-21 | Kartu dengan `fraud_status` selain `accept` | Tiket tidak terbit |
| T-22 | Kuota penuh oleh pesanan terlambat, tanpa cron | Tiket tidak tampil habis dan pemesan baru berhasil |
| T-23 | Semua panggilan Midtrans | Hanya menuju alamat sandbox |

### Tiket dan check-in

| ID | Skenario | Hasil |
| --- | --- | --- |
| T-30 | Dua perangkat memindai tiket yang sama bersamaan | Satu `SUCCESS`, satu `ALREADY_CHECKED_IN` |
| T-31 | Signature QR diubah | `INVALID` |
| T-32 | Tiket event lain | `WRONG_EVENT` |
| T-33 | Tiket batal | `VOID` |
| T-34 | QR lama setelah `qrVersion` naik | `INVALID` |
| T-35 | Jaringan putus saat check-in | Tidak menampilkan berhasil |

### Hak akses dan data

| ID | Skenario | Hasil |
| --- | --- | --- |
| T-40 | Customer membuka pesanan atau tiket orang lain | 404 |
| T-41 | Customer memanggil action atau endpoint admin langsung | Ditolak |
| T-42 | `role: ADMIN` dikirim saat mendaftar akun | Tetap `CUSTOMER` |
| T-43 | Cron tanpa rahasia, atau rahasia belum diatur | 401 |
| T-44 | Nama peserta `=1+1` diekspor | Menjadi teks di CSV |
| T-45 | Tautan online dilihat tanpa tiket | Tidak ada di halaman maupun data yang dikirim |

### Event

| ID | Skenario | Hasil |
| --- | --- | --- |
| T-50 | Event draf dibuka lewat URL publik | API menjawab 404; halaman menampilkan "tidak ada" dengan `noindex` |
| T-51 | Event tepat mulai atau selesai | Label benar sesuai batas waktu |
| T-52 | Event WITA dibuka dari perangkat WIB | Waktu WITA ditampilkan |
| T-53 | Event berbayar dibatalkan | Tiket batal dan refund tercatat |

### Demo

| ID | Skenario | Hasil |
| --- | --- | --- |
| T-60 | Admin demo memanggil setiap endpoint yang mengubah data | `DEMO_READ_ONLY`, data tidak berubah |
| T-61 | Admin demo membuka peserta, pesanan, dan audit log | Data yang dikirim server sudah disamarkan |
| T-62 | Dua pengunjung menekan "Coba sebagai customer" | Dua akun; tidak saling melihat data |
| T-63 | Tugas harian dijalankan dua kali | Hasil sama, tidak ada event ganda |
| T-64 | Simulasi 60 hari dengan tugas harian | Selalu ada ≥ 1 event berlangsung dan ≥ 3 akan datang |
| T-65 | Pembersihan demo | Akun biasa, admin demo, dan event pemilik tidak berubah; kuota tepat |
| T-66 | Membuka halaman event publik, login, dan daftar | Label demo tampil |
| T-67 | `EMAIL_ENABLED=false` | Pendaftaran berjalan dan tiket ada di dashboard |
| T-68 | Event contoh dibuat, diulang, lalu dijadwalkan ulang | Jumlah terpesan sama dengan jumlah tiket; yang hadir hanya di event berlangsung |

T-60 mendaftar semua endpoint admin secara otomatis. Endpoint baru yang lupa memakai `requireAdminWrite()` harus membuat tes gagal.

## 3. Alur E2E

1. Masuk sebagai customer demo, daftar event gratis, lihat QR.
2. Beli tiket berbayar dengan Midtrans tiruan sampai tiket terbit.
3. Admin membuat, menerbitkan, dan melihat event di landing page.
4. Admin melakukan check-in dengan kode manual, lalu mengulanginya.
5. Admin membatalkan event, lalu customer melihat statusnya.
6. Landing page dengan reduced motion dan tanpa WebGL.
7. Admin demo menjelajahi semua halaman, lalu berganti ke customer demo.

Jalankan di Chromium dan WebKit, pada ukuran ponsel dan desktop.

## 4. Performa dan perangkat

- **Web Vitals:** Lighthouse di lingkungan preview.
- **Perangkat:** ponsel yang Anda miliki, ditambah satu ponsel dengan sistem operasi lain jika bisa meminjam. Periksa QR di layar redup dan cahaya terang.

## 5. Otomatisasi (CI)

CI menjalankan pemeriksaan otomatis setiap ada pull request. Pekerjaan berikut berjalan paralel:

1. `npm run lint` serta `npx next typegen && npx tsc --noEmit`
2. Tes unit
3. Tes integrasi dengan PostgreSQL
4. `npm run build`, lalu E2E

Sebelum build, CI menjalankan migrasi dan seed karena landing page dibuat dari isi database. Merge hanya boleh jika semuanya lolos.

PostgreSQL lokal dari `npx prisma dev` kadang gagal dengan kode `08P01` saat banyak koneksi bersamaan. Itu keterbatasannya, bukan bug aplikasi; ulangi, atau pakai branch Neon khusus tes.

## 6. Data uji

- Gunakan nama rekaan dan domain `example.com`. Jangan menyalin data produksi.
- Setiap tes membuat datanya sendiri dan tidak bergantung pada urutan.
- Waktu dibekukan pada tes yang bergantung pada jadwal.

## 7. Syarat rilis

- [ ] Semua skenario P0 dan E2E lolos.
- [ ] Tidak ada bug terbuka yang memengaruhi uang, akses, data, atau check-in.
- [ ] Alur sandbox Midtrans diuji manual untuk minimal tiga metode (setelah M6).
- [ ] Check-in dicoba dengan ponsel sungguhan.
- [ ] Orang lain bisa mencoba kedua peran demo tanpa bantuan.
- [ ] Daftar periksa keamanan di [09-security-guidelines.md](09-security-guidelines.md) selesai.
