# 06. Arsitektur Sistem

## 1. Gambaran umum

Satu aplikasi Next.js menangani tampilan dan backend (*modular monolith*): satu kali deploy, tetapi kodenya dipisah per bidang. Untuk satu tim, ini lebih sederhana daripada beberapa layanan terpisah.

```mermaid
flowchart LR
    U[Browser customer dan admin] --> N[Next.js di Vercel]
    N --> D[(PostgreSQL)]
    N --> B[Vercel Blob: gambar event]
    N -. opsional .-> E[Layanan email]
    U --> S[Midtrans Snap sandbox]
    N --> M[Midtrans API sandbox]
    M -- webhook --> N
    C[Vercel Cron harian] --> N
```

Rancangan ini menyesuaikan paket Vercel Hobby: tugas terjadwal hanya sekali sehari, sehingga tidak ada fungsi penting yang bergantung pada cron.

## 2. Teknologi

Versi dicek di npm pada 24 Desember 2026.

| Kebutuhan | Pilihan | Catatan |
| --- | --- | --- |
| Framework | Next.js 16.5 App Router, React 19.3 | Sudah terpasang |
| Bahasa | TypeScript strict | Sudah terpasang |
| Tampilan | Tailwind CSS 4 | Sudah terpasang |
| Animasi | Motion | Mendukung React 19 |
| 3D | Three.js, React Three Fiber 9 | R3F 9.8 mendukung React < 19.4; cek sebelum menaikkan React |
| Database | PostgreSQL terkelola, misalnya Neon | Wajib menyediakan connection pooling |
| ORM | Prisma **7.x** | Jangan 8.x sampai Better Auth mendukungnya |
| Login | Better Auth | Sesi disimpan di database |
| Validasi | Zod | Satu skema untuk formulir dan server |
| Pembayaran | Midtrans Snap sandbox | Halaman pembayaran simulasi dari Midtrans |
| Gambar | Vercel Blob | Unggah langsung dari browser |
| Email | Resend atau setara, opsional | Diatur lewat `EMAIL_ENABLED`; bawaannya mati |
| QR | Kode sendiri di `src/features/tickets/qr-matrix.ts` | Isi tiket selalu seukuran, jadi satu ukuran QR cukup tanpa dependensi. Pemindai memakai `jsqr`: berjalan di semua browser, termasuk Safari yang tidak punya pembaca QR, dan hanya dimuat saat kamera dinyalakan |
| Tes | Vitest, Playwright | Vitest 5 memerlukan `@types/node` ≥ 22; proyek masih memakai versi 20 |

ORM adalah penghubung antara kode TypeScript dan tabel database. Connection pooling berarti berbagi koneksi database agar banyak permintaan tidak menghabiskannya.

## 3. Struktur kode

```text
prisma/
  schema.prisma
  migrations/
src/
  app/
    page.tsx, events/  landing page, daftar dan detail event
    login/, register/
    (account)/         halaman setelah login, dengan kerangka yang sama
      dashboard/       area customer
      admin/           area admin
    api/               webhook, cron, auth, check-in, ekspor
  components/
    ui/                tombol, input, dialog
    three/             adegan 3D
  features/            events, orders, payments, tickets, check-in, users, demo
    <fitur>/
      service.ts       aturan bisnis
      queries.ts       pembacaan data
      schema.ts        skema Zod
  lib/                 db, auth, midtrans, email, env
  proxy.ts             pengalihan awal untuk yang belum login
```

Aturan:

- Route handler hanya memeriksa sesi, memvalidasi input, lalu memanggil `service.ts`.
- `service.ts` dan `queries.ts` memakai `import "server-only"` agar tidak pernah masuk ke browser.
- Komponen tidak memanggil Prisma langsung.
- `proxy.ts` hanya untuk kenyamanan pengalihan. Hak akses tetap diperiksa di setiap route handler dan query.

## 4. Pembagian jalur

| Jalur | Dipakai untuk |
| --- | --- |
| Server Component → `queries.ts` | Menampilkan data |
| Route handler (`/api/*`) | Semua perubahan data dari formulir dan tombol, serta login, webhook, dan cron |

## 5. Proses kritis

### Membuat pesanan

Dalam satu transaksi database (semua berhasil atau semua batal):

1. Kunci baris pengguna, lalu cari pesanan dengan `idempotencyKey` yang sama. Pesanan dari satu orang diproses bergiliran, sehingga kiriman ganda mendapat pesanan yang sama.
2. Kunci event agar tidak ditarik atau dibatalkan di tengah proses, lalu periksa masa penjualan, batas per orang, dan sisa kuota. Yang jelas ditolak berhenti di sini, sebelum mengunci jenis tiket.
3. Urutkan jenis tiket berdasarkan ID agar dua transaksi tidak saling mengunci (*deadlock*).
4. Tambah `reserved_count` dengan satu perintah `UPDATE` bersyarat. Ini penentu akhirnya: jika tidak ada baris berubah, tiket habis atau tidak dijual.
5. Simpan pesanan beserta harga saat itu. Jika gratis, terbitkan tiket.

Halaman bayar diminta ke Midtrans saat customer menekan tombol Bayar, di luar transaksi, supaya database tidak terkunci selama menunggu jaringan. Customer diarahkan ke halaman Midtrans (*redirect*), bukan jendela pop-up. Jadi tidak ada script pihak luar di situs ini, dan Content-Security-Policy tidak perlu dilonggarkan. Jika permintaan gagal, pesanan tetap ada dan customer dapat mencoba lagi.

### Menerima pembayaran

```mermaid
sequenceDiagram
    participant C as Customer
    participant A as Aplikasi
    participant M as Midtrans
    participant D as Database
    C->>A: Buat pesanan
    A->>D: Tahan kuota dan simpan pesanan
    C->>A: Tekan Bayar
    A->>M: Minta halaman bayar
    M-->>A: Alamat halaman bayar
    A-->>C: Arahkan ke Midtrans
    C->>M: Bayar
    M->>A: Webhook
    A->>A: Periksa signature
    A->>M: Ambil status terbaru
    M-->>A: Status dan nominal
    A->>D: Kunci pesanan, konfirmasi, terbitkan tiket
    A-->>M: 200 OK
    A->>C: Email tiket
```

- Status diambil ulang dari API Midtrans karena notifikasi dapat datang tidak berurutan.
- Pembayaran dianggap berhasil jika statusnya `settlement`, atau `capture` untuk kartu. Jika ada `fraud_status`, nilainya harus `accept`.
- Pesanan dikunci (`SELECT ... FOR UPDATE`) sebelum status diubah. Notifikasi ulang tidak menerbitkan tiket kedua.
- Midtrans menyarankan jawaban di bawah 5 detik dan berhenti menunggu setelah 15 detik. Email dikirim di luar proses ini.

### Pesanan kedaluwarsa dan rekonsiliasi

Pesanan diperiksa saat dibutuhkan (*lazy expiration*), bukan menunggu jadwal. Fungsi `checkOrder()` menanyakan status ke Midtrans untuk pesanan yang lewat batas waktu ditambah toleransi 5 menit. Jika sudah dibayar, pesanan dikonfirmasi; jika belum, pesanan menjadi `EXPIRED` dan kuota kembali. Jika Midtrans tidak bisa dihubungi, pesanan dibiarkan.

Fungsi yang sama dipanggil dari tiga tempat:

1. Halaman pesanan, selama pemiliknya membukanya (`PATCH` dengan `action: "sync"`). Halaman ini juga menanyakan status pesanan yang belum kedaluwarsa, sehingga webhook yang hilang tetap tertangani.
2. `createOrder`, saat kuota tidak cukup: selesaikan beberapa pesanan terlambat untuk event itu, lalu coba sekali lagi. Panggilan ke Midtrans terjadi di luar transaksi database.
3. Tugas harian, untuk sisanya.

Daftar event, halaman detail, dan formulir pesanan tidak menghitung pesanan terlambat sebagai kuota terpakai. Tanpa aturan ini, tiket akan tampil habis dan tidak ada yang bisa memicu pembebasan kuotanya.

### QR dan check-in

- Isi QR: `EVT1.<ticketId>.<qrVersion>.<signature>`. Signature adalah HMAC-SHA256, yaitu tanda tangan yang hanya bisa dibuat dengan kunci rahasia server.
- QR tidak memuat nama atau email.
- Server memeriksa signature, event, dan status, lalu menjalankan satu `UPDATE` bersyarat. Hanya satu perangkat yang bisa berhasil.
- Menaikkan `qrVersion` membuat QR lama tidak berlaku, misalnya jika tiket bocor.

### Email

Jika `EMAIL_ENABLED=true`, email dicatat di tabel `email_messages` dalam transaksi yang sama dengan perubahan data, lalu dikirim setelah respons. Tugas harian mengirim ulang yang gagal. Gangguan layanan email tidak menggagalkan pesanan. Tidak ada email yang dikirim untuk pesanan akun demo.

### Mode demo

- **Customer demo:** server membuat pengguna `is_demo` baru dengan alamat `@demo.example.com`, sesi, dan satu tiket contoh. Dibuat lewat plugin Better Auth di `src/lib/auth-demo.ts`. Tiket contoh diambil dari event contoh gratis yang masih punya lebih dari 10 kursi; jika tidak ada, akun tetap dibuat tanpa tiket.
- **Admin demo:** satu akun `ADMIN` dengan `is_demo`. `requireAdmin()` mengizinkan membaca, sedangkan `requireAdminWrite()` menolak akun demo. Semua perubahan wajib memakai yang kedua.
- **Penyamaran:** `queries.ts` menyamarkan nama dan email sebelum data meninggalkan server, misalnya `S***` dan `s***@example.com`.
- **Event contoh:** didefinisikan di satu file sebagai jadwal relatif, misalnya "mulai 3 hari lagi pukul 19.00". Event dikenali dari `is_sample` dan `slug`.
- **Peserta rekaan:** setiap kursi contoh yang terpesan punya tiket atas nama karangan, milik satu akun yang tidak bisa dimasuki (`src/features/orders/sample-attendees.ts`). Jumlah terpesan selalu sama dengan jumlah tiket aktif. Selama event berlangsung, sebagian pesertanya dicatat hadir setiap hari.

### Tugas harian

Satu cron menjalankan langkah berikut secara terpisah, sehingga kegagalan satu langkah tidak menghentikan yang lain:

1. Menyelesaikan pesanan terlambat.
2. Menghapus akun demo yang berumur lebih dari 24 jam beserta pesanannya, dan mengembalikan kuota.
3. Menghapus pesanan event contoh yang sudah selesai, lalu menjadwalkan ulang event itu. Setelah itu melengkapi peserta rekaan dan kehadirannya.
4. Mengirim ulang email, jika aktif.

Semua langkah idempotent dan bekerja per kelompok kecil. Pemilik proyek dapat menjalankannya manual dengan `npm run demo:refresh`.

## 6. Cache

- Aktifkan `cacheComponents`. Daftar dan detail event memakai `"use cache"` dengan `cacheTag("events")` dan masa simpan pendek, karena status "berlangsung" berubah seiring waktu.
- Setelah admin mengubah event, route handler memanggil `expireEvents()`, yaitu `revalidateTag("events", { expire: 0 })`, sehingga perubahannya langsung terlihat.
- Landing page dibuat saat build dari isi database. Karena itu build membutuhkan `DATABASE_URL` dan tabel yang sudah dimigrasi.
- Sisa kuota, data pribadi, dan seluruh dashboard tidak disimpan di cache bersama. Bagian dinamis dibungkus `<Suspense>`.
- Kuota di layar hanya informasi. Keputusan akhir selalu ada di database.

## 7. Waktu dan uang

- Waktu disimpan sebagai `timestamptz` (UTC). Setiap event menyimpan zona waktunya, misalnya `Asia/Jakarta`.
- Uang disimpan sebagai bilangan bulat rupiah, tidak pernah desimal.

## 8. Pemantauan

Catat log terstruktur dengan ID permintaan dan nomor pesanan, tanpa data pribadi atau kunci rahasia. Periksa log Vercel setelah rilis dan sesekali setelahnya, terutama webhook dan tugas harian yang gagal. Peringatan otomatis tidak diperlukan untuk demo.

## 9. Keputusan arsitektur

| Keputusan | Alasan | Konsekuensi |
| --- | --- | --- |
| Satu aplikasi Next.js | Tim kecil, satu deploy | Batas antarfitur dijaga lewat struktur folder |
| Midtrans Snap | Data kartu tidak melewati server kita | Tampilan pembayaran terbatas |
| Kuota sebagai penghitung di database | Cepat dan aman dari permintaan bersamaan | Setiap pembatalan wajib mengembalikan kuota |
| Kedaluwarsa diperiksa saat dibutuhkan | Cocok dengan cron harian Hobby | Logika pesanan dipanggil dari beberapa tempat dan harus idempotent |
| Akun customer demo per pengunjung | Data tidak tercampur | Perlu pembersihan harian dan rate limit |
| Pembayaran hanya sandbox | Portofolio non-komersial | Penjualan sungguhan memerlukan peninjauan ulang dan paket berbayar |
| Check-in harus online | Mencegah tiket ganda | Bergantung pada internet lokasi |
