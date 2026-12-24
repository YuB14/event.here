# 04. Alur Pengguna

Versi visual yang bisa diklik ada di `design/index.html`, menu User flow.

Diagram memakai Mermaid, yang tampil otomatis di GitHub. Di VS Code, pasang ekstensi pratinjau Mermaid jika diagram belum tampil.

## 1. Peta halaman

| Area | URL | Akses |
| --- | --- | --- |
| Landing page | `/` | Publik |
| Daftar dan pencarian | `/events` | Publik |
| Detail event | `/events/[slug]` | Publik |
| Event di dalam dashboard | `/dashboard/events`, `/dashboard/events/[slug]` | Customer |
| Formulir pendaftaran | `/dashboard/events/[slug]/register` | Customer |
| Akun | `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Publik |
| Daftar tiket | `/dashboard` | Pemilik |
| Satu tiket dan QR-nya | `/dashboard/tickets/[code]` | Pemilik |
| Pesanan | `/dashboard/orders`, `/dashboard/orders/[orderNumber]` | Pemilik |
| Profil | `/dashboard/profile` | Customer |
| Ringkasan admin | `/admin` | Admin |
| Kelola event | `/admin/events`, `/admin/events/new`, `/admin/events/[id]` | Admin |
| Peserta | `/admin/events/[id]/attendees` | Admin |
| Check-in | `/admin/events/[id]/check-in` | Admin |
| Pesanan dan refund | `/admin/orders`, `/admin/refunds` | Admin |
| Kategori dan audit | `/admin/categories`, `/admin/audit-logs` | Admin |

`/login` dan `/register` juga memuat tombol masuk demo. Setelah login, admin diarahkan ke `/admin` dan customer ke halaman asal atau `/dashboard`. Customer yang membuka `/admin` mendapat halaman 404.

## 2. Masuk sebagai demo

```mermaid
flowchart TD
    A[Login atau daftar] --> B{Pilih peran demo}
    B -- Coba sebagai customer --> C[Buat akun demo sementara dan tiket contoh]
    C --> D[Dashboard customer]
    D --> E[Daftar event, bayar simulasi, lihat QR]
    B -- Coba sebagai admin --> F[Masuk ke akun admin demo]
    F --> G[Dashboard admin: hanya lihat, data disamarkan]
    D -- Ganti peran --> F
    G -- Ganti peran --> C
```

Kembali ke customer dari admin memakai akun demo sebelumnya jika masih ada, bukan selalu membuat yang baru.

## 3. Mendaftar event

```mermaid
flowchart TD
    A[Landing page] --> B[Detail event]
    B --> C{Sudah login?}
    C -- Belum --> D[Login, daftar, atau coba demo]
    D --> B
    C -- Sudah --> E[Pilih tiket dan isi data peserta]
    E --> F{Kuota tersedia?}
    F -- Tidak --> G[Pesan tiket habis]
    G --> B
    F -- Ya --> H[Pesanan dibuat dan kuota ditahan]
    H --> I{Total Rp0?}
    I -- Ya --> J[Tiket terbit di dashboard]
    I -- Tidak --> K[Halaman pesanan: bayar dalam 60 menit]
    K --> L[Halaman bayar Midtrans sandbox: pembayaran simulasi]
    L --> M{Status dari Midtrans}
    M -- Berhasil --> J
    M -- Menunggu --> K
    M -- Kedaluwarsa --> N[Pesanan kedaluwarsa dan kuota kembali]
```

Jika jendela pembayaran tertutup atau koneksi putus, customer membuka kembali halaman pesanan. Halaman itu selalu menampilkan status dari server.

Jika layanan email aktif, email juga harus terverifikasi sebelum mengisi formulir.

## 4. Status pesanan

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: berbayar
    [*] --> CONFIRMED: gratis
    PENDING_PAYMENT --> CONFIRMED: pembayaran berhasil
    PENDING_PAYMENT --> EXPIRED: melewati batas waktu
    PENDING_PAYMENT --> CANCELLED: dibatalkan
    EXPIRED --> CONFIRMED: bayar terlambat, kuota ada
    EXPIRED --> REFUND_PENDING: bayar terlambat, kuota habis
    CANCELLED --> REFUND_PENDING: pembayaran tetap masuk
    CONFIRMED --> CANCELLED: pesanan gratis dibatalkan
    CONFIRMED --> REFUND_PENDING: event batal atau refund admin
    REFUND_PENDING --> REFUNDED: refund simulasi selesai
```

Perpindahan status yang tidak ada di diagram harus ditolak oleh server.

## 5. Check-in

```mermaid
flowchart TD
    A[Admin memilih event dan membuka check-in] --> B{Kamera tersedia?}
    B -- Ya --> C[Pindai QR]
    B -- Tidak --> D[Ketik kode tiket]
    C --> E{Pemeriksaan server}
    D --> E
    E -- Valid --> F[Berhasil: tampilkan nama dan jenis tiket]
    E -- Sudah dipakai --> G[Tampilkan waktu check-in pertama]
    E -- Event salah, batal, atau tidak valid --> H[Tampilkan alasan]
    F --> I[Siap memindai berikutnya]
    G --> I
    H --> I
```

Alur ini hanya untuk admin pemilik proyek. Admin demo melihat halamannya, tetapi pemindaian dinonaktifkan.

Jika jaringan gagal, layar menampilkan "Belum tercatat, coba lagi". Aplikasi tidak boleh menampilkan berhasil sebelum server menjawab.

## 6. Siklus event

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PUBLISHED: syarat lengkap
    PUBLISHED --> DRAFT: belum ada pesanan
    PUBLISHED --> CANCELLED: dengan alasan
    CANCELLED --> [*]
```

"Akan datang", "sedang berlangsung", dan "selesai" bukan status tersimpan, tetapi dihitung dari jadwal.

## 7. Refund (simulasi)

1. Pesanan masuk `REFUND_PENDING` karena event batal, pembayaran terlambat, atau keputusan admin.
2. Admin mengisi nomor referensi dan menandai refund selesai. Tidak ada dana yang berpindah.
3. Pesanan menjadi `REFUNDED` dan statusnya tampil di dashboard customer.
