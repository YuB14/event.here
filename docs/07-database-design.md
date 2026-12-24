# 07. Rancangan Database

PostgreSQL dengan Prisma 7. ERD (*Entity Relationship Diagram*) menggambarkan tabel dan hubungannya.

## 1. ERD

```mermaid
erDiagram
    users ||--o{ orders : membuat
    users ||--o{ sessions : memiliki
    users ||--o{ accounts : memiliki
    users ||--o{ audit_logs : melakukan
    categories ||--o{ events : mengelompokkan
    events ||--o{ ticket_types : menawarkan
    events ||--o{ orders : menerima
    events ||--o{ tickets : berlaku_untuk
    orders ||--|{ order_items : berisi
    ticket_types ||--o{ order_items : dipesan
    order_items ||--o{ tickets : menerbitkan
    orders ||--o{ payments : dibayar_dengan
    payments ||--o{ payment_notifications : menerima
    payments ||--o| refunds : dikembalikan
    orders ||--o{ email_messages : memicu

    users {
        text id PK
        text name
        text email UK
        boolean email_verified
        enum role
        boolean is_demo
    }
    events {
        uuid id PK
        text slug UK
        text title
        enum status
        timestamptz starts_at
        timestamptz ends_at
        text timezone
        boolean is_sample
    }
    ticket_types {
        uuid id PK
        uuid event_id FK
        int price
        int quota
        int reserved_count
    }
    orders {
        uuid id PK
        text order_number UK
        text user_id FK
        uuid event_id FK
        enum status
        int total_amount
        timestamptz expires_at
    }
    order_items {
        uuid id PK
        uuid order_id FK
        uuid ticket_type_id FK
        int quantity
        int unit_price
    }
    tickets {
        uuid id PK
        text code UK
        uuid order_item_id FK
        uuid event_id FK
        enum status
        timestamptz checked_in_at
    }
    payments {
        uuid id PK
        uuid order_id FK
        text midtrans_order_id UK
        enum status
        int amount
    }
    refunds {
        uuid id PK
        uuid payment_id FK
        enum status
    }
```

## 2. Enum

| Enum | Nilai |
| --- | --- |
| `Role` | `CUSTOMER`, `ADMIN` |
| `EventStatus` | `DRAFT`, `PUBLISHED`, `CANCELLED` |
| `VenueType` | `OFFLINE`, `ONLINE` |
| `OrderStatus` | `PENDING_PAYMENT`, `CONFIRMED`, `EXPIRED`, `CANCELLED`, `REFUND_PENDING`, `REFUNDED` |
| `PaymentStatus` | `CREATED`, `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `REFUNDED` |
| `TicketStatus` | `ACTIVE`, `VOID` |
| `RefundStatus` | `PENDING`, `COMPLETED` |
| `EmailStatus` | `PENDING`, `SENT`, `FAILED` |

## 3. Tabel

Semua tabel memiliki `created_at`; tabel yang bisa berubah juga memiliki `updated_at`. Tanda `?` berarti boleh kosong.

### Akun
`users`, `sessions`, `accounts`, dan `verifications` mengikuti skema Better Auth. Buat dengan CLI Better Auth, jangan ditulis dari ingatan. Tambahan kita `users.role` (bawaan `CUSTOMER`) dan `users.is_demo` (bawaan `false`). Keduanya tidak boleh diisi dari input pendaftaran.

### `rate_limits`
`key` (unik), `count`, `last_request`. Penghitung percobaan untuk Better Auth dan `limitRate()`.

### `categories`
`id`, `name` (unik), `slug` (unik).

### `events`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `category_id` | uuid | Kategori |
| `slug` | text, unik | Tidak berubah setelah terbit |
| `title`, `summary`, `description` | text | Deskripsi berupa teks biasa; baris kosong memisahkan paragraf |
| `cover_image_url`, `cover_image_alt` | text? | Salah satu dari 12 gambar bawaan di `covers.ts`; wajib sebelum terbit |
| `venue_type` | enum | Offline atau online |
| `venue_name`, `address`, `city` | text? | Wajib untuk event offline |
| `online_url` | text? | Hanya untuk pemilik tiket |
| `starts_at`, `ends_at` | timestamptz | UTC |
| `timezone` | text | Bawaan `Asia/Jakarta` |
| `status` | enum | Bawaan `DRAFT` |
| `published_at`, `cancelled_at` | timestamptz? | |
| `cancel_reason` | text? | Wajib saat dibatalkan |
| `created_by` | text | Admin pembuat |
| `is_sample` | boolean | Bawaan `false`; `true` berarti dijadwalkan ulang otomatis |

### `ticket_types`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `event_id` | uuid | |
| `name`, `description` | text | Contoh: Reguler, VIP |
| `price` | int | Rupiah; 0 = gratis |
| `quota` | int | Kapasitas |
| `reserved_count` | int | Ditahan dan terkonfirmasi |
| `max_per_user` | int | Bawaan 5 |
| `sales_start_at`, `sales_end_at` | timestamptz | Masa penjualan |
| `is_active` | boolean | Untuk menghentikan penjualan |

### `orders`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `order_number` | text, unik | Contoh `EVT-7K3M9QXD`, acak, bukan urut |
| `user_id`, `event_id` | FK | |
| `idempotency_key` | uuid | Unik bersama `user_id`; mencegah pesanan ganda |
| `status` | enum | Lihat diagram status di [04-user-flow.md](04-user-flow.md) |
| `total_amount` | int | Rupiah |
| `expires_at` | timestamptz? | Hanya pesanan berbayar |
| `confirmed_at`, `cancelled_at` | timestamptz? | |

### `order_items`
`order_id`, `ticket_type_id`, `ticket_name` dan `unit_price` (salinan saat memesan), `quantity`, serta `attendees` (JSON berisi nama dan email, disimpan sampai tiket terbit, lalu dikosongkan).

### `tickets`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `code` | text, unik | Kode acak minimal 10 karakter, tanpa huruf yang mirip angka |
| `order_item_id`, `event_id` | FK | `event_id` disalin agar check-in cepat |
| `sequence` | int | Urutan dalam item; unik bersama `order_item_id` |
| `attendee_name`, `attendee_email` | text | |
| `status` | enum | |
| `qr_version` | int | Bawaan 1 |
| `checked_in_at`, `checked_in_by` | ? | Kosong jika belum hadir. `checked_in_by` bukan foreign key, agar tetap ada setelah akun admin dihapus |

Keunikan (`order_item_id`, `sequence`) menjadi pengaman terakhir terhadap penerbitan tiket ganda.

### `payments`
`order_id`, `midtrans_order_id` (unik, `<order_number>-<percobaan>`), `transaction_id?`, `payment_type?`, `amount`, `status`, `redirect_url?` (halaman bayar di Midtrans), `paid_at?`.

Percobaan baru hanya dibuat jika halaman bayar sebelumnya gagal didapat. Jika dua percobaan sama-sama dibayar, pembayaran kedua langsung masuk antrean refund tanpa mengubah pesanan.

### `payment_notifications`
`payment_id`, `transaction_status`, `payload` (jsonb), `processed_at?`, `error?`. Hanya notifikasi dengan signature valid yang disimpan, dan hanya kolom yang dipakai: data kartu yang disamarkan tidak ikut. `error` berisi alasan jika statusnya tidak diterapkan.

### `refunds`
`payment_id` (unik), `amount`, `status`, `reason`, `reference?`, `processed_by?`, `completed_at?`. Semua refund adalah simulasi.

### `email_messages`
`order_id?`, `recipient`, `template`, `dedupe_key` (unik), `status`, `attempts`, `last_error?`, `sent_at?`.

### `audit_logs`
`actor_id`, `action`, `entity_type`, `entity_id`, `metadata` (jsonb). Hanya ditambah, tidak pernah diubah. `actor_id` sengaja bukan foreign key, agar catatan tetap ada setelah akun dihapus.

## 4. Aturan di database

Aturan `CHECK` belum bisa ditulis langsung di skema Prisma 7, jadi tambahkan lewat SQL di file migrasi:

```sql
ALTER TABLE events
  ADD CONSTRAINT events_time_check CHECK (ends_at > starts_at);

ALTER TABLE ticket_types
  ADD CONSTRAINT ticket_types_price_check CHECK (price >= 0),
  ADD CONSTRAINT ticket_types_limit_check CHECK (max_per_user > 0),
  ADD CONSTRAINT ticket_types_sales_check CHECK (sales_end_at > sales_start_at),
  ADD CONSTRAINT ticket_types_quota_check
    CHECK (reserved_count >= 0 AND reserved_count <= quota);

ALTER TABLE orders
  ADD CONSTRAINT orders_total_check CHECK (total_amount >= 0);

ALTER TABLE order_items
  ADD CONSTRAINT order_items_quantity_check CHECK (quantity > 0),
  ADD CONSTRAINT order_items_price_check CHECK (unit_price >= 0);
```

Semua foreign key pada data transaksi memakai `ON DELETE RESTRICT`, sehingga data yang masih dirujuk tidak bisa terhapus. Pembersihan demo menghapus secara eksplisit dari tabel anak ke induk dalam satu transaksi: `email_messages`, `refunds`, `payment_notifications`, `payments`, `tickets`, `order_items`, `orders`, lalu pengguna demo. Semua penghapusan pesanan lewat `removeOrders()` di `src/features/orders/removal.ts`, yang juga mengembalikan kuota pesanan yang masih aktif.

## 5. Indeks

Selain primary key dan kolom unik:

| Indeks | Untuk |
| --- | --- |
| `events (status, starts_at)` | Landing page |
| `events (category_id)` | Filter kategori |
| `ticket_types (event_id)` | Detail event |
| `orders (user_id, created_at DESC)` | Riwayat customer |
| `orders (event_id, status)` | Dashboard admin |
| `order_items (order_id)`, `order_items (ticket_type_id)` | Isi pesanan dan batas per orang |
| `orders (event_id, expires_at) WHERE status = 'PENDING_PAYMENT'` | Pemeriksaan kedaluwarsa (lewat SQL migrasi) |
| `users (created_at) WHERE is_demo` | Pembersihan akun demo (lewat SQL migrasi) |
| `tickets (event_id, status, checked_in_at)` | Peserta dan kehadiran |
| `payments (order_id)` | Detail pesanan |
| `payment_notifications (payment_id)` | Penelusuran |
| `email_messages (status, created_at)` | Pengiriman ulang |
| `audit_logs (entity_type, entity_id, created_at)` | Penelusuran |

## 6. Query penting

Menahan kuota:

```sql
UPDATE ticket_types
SET reserved_count = reserved_count + $1
WHERE id = $2
  AND event_id = $3
  AND is_active
  AND now() >= sales_start_at AND now() < sales_end_at
  AND reserved_count + $1 <= quota
RETURNING id, name, price, max_per_user;
```

Check-in:

```sql
UPDATE tickets
SET checked_in_at = now(), checked_in_by = $1
WHERE id = $2
  AND event_id = $3
  AND qr_version = $4
  AND status = 'ACTIVE'
  AND checked_in_at IS NULL
RETURNING code, attendee_name, checked_in_at;
```

Pada kedua query, nol baris berarti ditolak. Setelah itu, baca data untuk menentukan alasannya.

Mengambil akun demo yang akan dibersihkan. Admin demo tidak pernah ikut terhapus:

```sql
SELECT id FROM users
WHERE is_demo AND role = 'CUSTOMER'
  AND email <> 'peserta@demo.example.com' -- pemilik pesanan rekaan
  AND created_at < now() - interval '24 hours'
LIMIT 100;
```

Setelah pembersihan, kurangi `reserved_count` hanya untuk pesanan yang masih menahan kuota, yaitu `PENDING_PAYMENT` dan `CONFIRMED`. Pesanan lain sudah mengembalikannya.

Event di landing page: `status = 'PUBLISHED' AND ends_at > now()`, urut `starts_at`. Event berlangsung jika `starts_at <= now()`.

## 7. Migrasi dan data awal

- Pengembangan: `npx prisma migrate dev`. Produksi: `npx prisma migrate deploy`. Jangan memakai `db push` di produksi.
- Perubahan yang menghapus atau mengganti nama kolom dilakukan bertahap: tambah, pindahkan data, alihkan kode, baru hapus.
- `npm run db:seed` membuat kategori, event contoh, dan peserta rekaannya. Karena ini situs demo, seed juga dijalankan di versi online dan aman diulang. Akun admin demo dibuat otomatis saat tombolnya pertama kali ditekan.
- Event contoh memuat minimal dua event panjang dengan jadwal bersilangan, supaya selalu ada yang sedang berlangsung, serta beberapa event akan datang.
- Admin pertama dibuat dengan skrip yang menaikkan role akun milik pemilik proyek, bukan lewat halaman publik.

## 8. Penyimpanan data

Akun demo dan pesanannya dihapus setelah 24 jam. Pesanan event contoh dihapus setelah event selesai. Karena tidak ada transaksi sungguhan, akun biasa yang diminta dihapus boleh dihapus beserta seluruh datanya.
