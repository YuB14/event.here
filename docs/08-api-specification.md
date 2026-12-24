# 08. Spesifikasi API

Semua perubahan data melewati **route handlers** (`/api/*`), yaitu endpoint HTTP yang dipanggil formulir, tombol, webhook, dan cron. Siapa pun bisa memanggilnya, jadi masing-masing memeriksa akses dan input.

Data untuk tampilan dibaca langsung oleh Server Component melalui `queries.ts`, tanpa endpoint tambahan.

## 1. Format hasil

Route handler mengembalikan `{ "data": ... }` jika berhasil dan `{ "error": { "code", "message", "fieldErrors" } }` jika gagal. `fieldErrors` hanya ada jika kesalahannya milik isian tertentu.

| Kode | HTTP | Arti |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | Input tidak valid |
| `UNAUTHENTICATED` | 401 | Belum login atau signature salah |
| `EMAIL_NOT_VERIFIED` | 403 | Email belum diverifikasi |
| `FORBIDDEN` | 403 | Tidak punya akses |
| `DEMO_READ_ONLY` | 403 | Admin demo mencoba mengubah data |
| `NOT_FOUND` | 404 | Tidak ada, atau milik orang lain |
| `EMAIL_TAKEN` | 409 | Email sudah terdaftar |
| `SOLD_OUT` | 409 | Kuota tidak cukup |
| `SALES_CLOSED` | 409 | Di luar masa penjualan |
| `LIMIT_EXCEEDED` | 409 | Melebihi batas per orang |
| `INVALID_STATE` | 409 | Status tidak mengizinkan tindakan |
| `RATE_LIMITED` | 429 | Terlalu banyak permintaan |
| `PAYMENT_UNAVAILABLE` | 503 | Midtrans tidak bisa dihubungi |
| `INTERNAL_ERROR` | 500 | Kesalahan server; detail hanya di log |

## 2. Tindakan yang belum dibuat

Nama di bawah menjelaskan aturan bisnisnya. Endpoint-nya ditentukan saat milestone terkait dikerjakan, mengikuti pola di bagian 3.

### Demo

Masuk demo adalah endpoint Better Auth, lihat bagian 3. Dibatasi per IP, dan akun demo tidak punya password.

### Admin

Semua tindakan di bawah memakai `requireAdminWrite()` dan menjawab `DEMO_READ_ONLY` untuk admin demo.

| Tindakan | Input utama | Catatan |
| --- | --- | --- |
| `requestRefund` | `orderNumber`, `reason` | Pesanan lunas menjadi `REFUND_PENDING` |
| `completeRefund` | `refundId`, `reference` | Menandai refund simulasi selesai |
| `resendTicketEmail` | `orderNumber` | Hanya jika email aktif |
| `rotateTicketQr` | `ticketId` | QR lama tidak berlaku |

## 3. Route handlers

Arti method: `GET` membaca, `POST` membuat, `PUT` mengganti seluruh data, `PATCH` mengubah sebagian, `DELETE` menghapus. Semua route handler buatan sendiri dibungkus `route()` di `src/lib/api.ts`, yang memeriksa header `Origin` dan menyeragamkan jawaban. `DELETE` yang berhasil menjawab 204 tanpa isi.

| Method dan path | Akses | Fungsi |
| --- | --- | --- |
| `GET, POST /api/auth/[...all]` | Publik | Ditangani Better Auth, termasuk `POST /api/auth/demo/customer` dan `/demo/admin` |
| `GET /api/me` | Login | Profil sendiri |
| `PATCH /api/me` | Login, bukan demo | Ubah nama |
| `DELETE /api/me` | Customer, bukan demo | Hapus akun sendiri; wajib mengirim `password` |
| `GET /api/admin/users` | Admin | Daftar pengguna: `q`, `role`, `page`. Disamarkan untuk admin demo |
| `POST /api/admin/users` | Admin, bukan demo | Tambah pengguna: `name`, `email`, `password`, `role` |
| `GET /api/admin/users/[id]` | Admin | Satu pengguna |
| `PUT /api/admin/users/[id]` | Admin, bukan demo | Ganti `name` dan `role` |
| `DELETE /api/admin/users/[id]` | Admin, bukan demo | Hapus pengguna |
| `GET /api/events` | Publik | Cari event terbit; parameter di bagian 5 |
| `GET /api/events/[slug]` | Publik | Detail event dan tiketnya. Tautan event online tidak pernah disertakan |
| `GET, POST /api/admin/events` | Admin; `POST` bukan demo | Daftar (`q`, `status`, `page`) dan buat. Event baru selalu draf |
| `GET /api/admin/events/[id]` | Admin | Satu event beserta tiketnya |
| `PUT /api/admin/events/[id]` | Admin, bukan demo | Ganti seluruh data. Ditolak jika sudah dibatalkan |
| `PATCH /api/admin/events/[id]` | Admin, bukan demo | `action`: `publish`, `unpublish`, atau `cancel` (dengan `reason` dan `confirmTitle`). Mulai M7, `cancel` juga membatalkan tiket dan membuat antrean refund |
| `DELETE /api/admin/events/[id]` | Admin, bukan demo | Hanya jika belum ada tiket terpesan |
| `POST /api/admin/events/[id]/ticket-types` | Admin, bukan demo | Tambah jenis tiket |
| `PUT, DELETE /api/admin/ticket-types/[id]` | Admin, bukan demo | Kuota ≥ `reserved_count`. Tiket aktif terakhir di event terbit tidak bisa dihapus |
| `GET, POST /api/admin/categories` | Admin; `POST` bukan demo | Daftar dan tambah |
| `PUT, DELETE /api/admin/categories/[id]` | Admin, bukan demo | Hapus hanya jika tidak dipakai |
| `GET /api/admin/audit-logs` | Admin | Riwayat perubahan: `page`. Disamarkan untuk admin demo |
| `POST /api/orders` | Login, bukan admin demo | Membuat pesanan, lihat di bawah |
| `PATCH /api/orders/[orderNumber]` | Pemilik, bukan admin demo | `{ "action": "cancel" }`: membatalkan pendaftaran gratis sesuai US-08. Pesanan orang lain dijawab 404 |
| `POST /api/webhooks/midtrans` | Signature | Notifikasi pembayaran |
| `POST /api/admin/check-ins` | Admin, bukan demo | Check-in tiket |
| `GET /api/admin/events/[id]/attendees/export` | Admin, bukan demo | Unduh CSV |
| `GET /api/cron/daily` | Rahasia cron | Tugas harian di [06-system-architecture.md](06-system-architecture.md) |
| `GET /api/health` | Publik | `{ "data": { "status": "ok" } }`, tanpa detail sistem |

### `POST /api/orders`

```json
{
  "eventId": "0b0e6a0e-6f0e-4a53-9d6b-0f3f4f1f7a11",
  "idempotencyKey": "6d1c0a0b-2a55-4c0e-8a86-93f0a4f7f3c2",
  "items": [
    {
      "ticketTypeId": "a3a5b8de-7f0c-4a1c-9c55-1c6a1b0f2d44",
      "attendees": [{ "name": "Sari", "email": "sari@example.com" }]
    }
  ]
}
```

- Jumlah tiket dihitung dari `attendees`: 1 sampai 5 per pesanan.
- Harga tidak diterima dari browser. Jenis tiket berbayar ditolak dengan `INVALID_STATE` selama `MIDTRANS_SERVER_KEY` belum diisi.
- `idempotencyKey` dibuat sekali saat formulir dibuka. Pengiriman ulang dengan kunci sama mengembalikan pesanan yang sama.
- Berhasil menjawab 201 berisi `orderNumber` dan `status`: `CONFIRMED` jika gratis, `PENDING_PAYMENT` jika berbayar.
- Kemungkinan gagal: `SOLD_OUT`, `SALES_CLOSED`, `LIMIT_EXCEEDED`, `INVALID_STATE`, `RATE_LIMITED`, dan `EMAIL_NOT_VERIFIED` jika email aktif.

### `PATCH /api/orders/{orderNumber}`

| `action` | Hasil |
| --- | --- |
| `cancel` | Membatalkan pesanan gratis, atau pesanan berbayar yang belum dibayar |
| `pay` | `paymentUrl`: halaman bayar di Midtrans. Alamat yang sama dipakai lagi selama masih berlaku |
| `sync` | Mencocokkan status dengan Midtrans, lalu mengembalikan `status` terbaru |

`pay` hanya untuk pesanan `PENDING_PAYMENT` yang belum lewat batas waktu. `expiry` yang dikirim ke Midtrans menyertakan `start_time`; tanpa itu, waktu untuk sebagian metode baru dihitung setelah customer memilih metode.

### `POST /api/webhooks/midtrans`

Potongan payload (Midtrans mengirim lebih banyak kolom):

```json
{
  "order_id": "EVT-7K3M9QXD-1",
  "status_code": "200",
  "gross_amount": "150000.00",
  "signature_key": "<sha512 hex>",
  "transaction_id": "<uuid>",
  "transaction_status": "settlement",
  "payment_type": "qris"
}
```

Urutan pemrosesan:

1. Hitung `SHA512(order_id + status_code + gross_amount + Signature Secret Key)` dari teks asli. `gross_amount` jangan diubah menjadi angka dulu.
2. Bandingkan dengan `signature_key` memakai perbandingan waktu-konstan. Jika berbeda, jawab 401.
3. Cari pembayaran berdasarkan `order_id`, lalu simpan notifikasi.
4. Ambil status terbaru dari Get Status API, lalu cocokkan nominal dengan database.
5. Dalam satu transaksi, kunci pesanan dan terapkan perubahan status.
6. Jawab 200, termasuk untuk notifikasi yang sudah pernah diproses dan pesanan yang tidak dikenal (misalnya pesanan demo yang sudah dihapus).

> Sejak 28 Oktober 2026, signature memakai **Signature Secret Key**, bukan Server Key. Banyak contoh lama masih memakai Server Key. Kuncinya ada di Dashboard Midtrans, menu Settings > Access Keys.

| Status Midtrans | Status pembayaran | Dampak |
| --- | --- | --- |
| `settlement`, `capture` dengan fraud `accept` atau tanpa nilai | `PAID` | Konfirmasi pesanan |
| `pending`, `authorize` | `PENDING` | Tidak ada |
| `deny`, `failure` | `FAILED` | Tetap menunggu; customer bisa mencoba metode lain |
| `expire`, `cancel` | `EXPIRED` | Pesanan kedaluwarsa, kuota kembali |
| `refund` | `REFUNDED` | Pesanan `REFUNDED`, kecuali yang direfund adalah pembayaran ganda; pesanannya tetap `CONFIRMED` |
| `partial_refund`, atau fraud selain `accept` | Tidak berubah | Beri peringatan ke admin |

Status yang sudah `PAID` tidak boleh turun menjadi `PENDING`, `FAILED`, atau `EXPIRED`.

Kode jawaban memengaruhi pengiriman ulang: Midtrans mengulang satu kali untuk 500, dua kali untuk 400/404, dan empat kali untuk 503. Pakai **503** untuk gangguan sementara, misalnya database tidak tersedia.

### `POST /api/admin/check-ins`

Permintaan berisi `eventId` dan salah satu dari `qr` atau `code`:

```json
{ "eventId": "0b0e6a0e-6f0e-4a53-9d6b-0f3f4f1f7a11", "qr": "EVT1.<ticketId>.1.<signature>" }
```

Tiket yang ditolak tetap dijawab HTTP 200, karena pemeriksaannya sendiri berhasil:

```json
{
  "data": {
    "result": "ALREADY_CHECKED_IN",
    "ticket": { "code": "7KQ2M9XDPA", "attendeeName": "Sari", "ticketType": "VIP" },
    "checkedInAt": "2027-03-14T11:42:10Z"
  }
}
```

`result`: `SUCCESS`, `ALREADY_CHECKED_IN`, `WRONG_EVENT`, `VOID`, `INVALID`. Untuk `INVALID`, `ticket` bernilai `null`. `ticket` juga memuat `eventTitle`, untuk menjelaskan `WRONG_EVENT`.

### `PATCH /api/admin/tickets/{id}`

Membatalkan check-in yang keliru: `{ "action": "undo-check-in", "reason": "..." }`. Tindakan dan alasannya masuk ke audit log. Alasan ditulis bebas, jadi tidak dikirim ke admin demo.

### `GET /api/admin/events/{id}/attendees/export`

Mengunduh CSV peserta. Parameter `q` dan `attendance` (`in`, `out`, `void`) sama dengan halaman peserta. Memakai `requireAdminWrite()` meskipun `GET`, karena isinya data pribadi utuh, dan setiap unduhan tercatat di audit log. Kolom dipisah titik koma agar langsung rapi di Excel berbahasa Indonesia.

### `GET /api/cron/daily`

Wajib memiliki header `Authorization: Bearer <CRON_SECRET>`. Tolak juga jika `CRON_SECRET` belum diatur. Cron bisa terpanggil dua kali, sehingga prosesnya harus idempotent dan bekerja per kelompok kecil. Jawabannya merangkum hasil tiap langkah, dengan status 500 jika ada yang gagal.

## 4. Panggilan ke Midtrans

Alamat sandbox ditulis tetap di `lib/midtrans.ts`: `https://api.sandbox.midtrans.com` untuk Core API dan `https://app.sandbox.midtrans.com` untuk Snap. Tidak ada pengaturan untuk menggantinya ke produksi.

| Kebutuhan | Endpoint |
| --- | --- |
| Halaman bayar | `POST /snap/v1/transactions`, dipakai `redirect_url`-nya |
| Status | `GET /v2/{order_id}/status` |

- Autentikasi HTTP Basic memakai Server Key. Tetapkan batas waktu 10 detik.
- Transaksi yang belum ada di Get Status berarti customer belum memilih metode, jadi perlakukan sebagai belum dibayar.
- Alamat webhook dikirim bersama transaksi lewat header `X-Override-Notification`, jadi tidak perlu diatur di dashboard.
- Nama dan email customer tidak dikirim.
- Refund tidak dikirim ke Midtrans karena hanya simulasi di aplikasi.

Referensi: [Webhook](https://docs.midtrans.com/docs/https-notification-webhooks) · [Access Keys](https://docs.midtrans.com/docs/access-keys)

## 5. Daftar dan halaman

Parameter `/events`: `q`, `category`, `city`, `from`, `to`, `price` (`free` atau `paid`), `page`. Isi per halaman 12 untuk publik dan 25 untuk admin. Parameter yang tidak valid diabaikan dan memakai nilai bawaan.
