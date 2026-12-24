# 05. Panduan UI/UX

Desain jadinya ada di `design/index.html`: prototipe yang bisa diklik, user flow, wireframe, dan design system. Jika dokumen ini dan prototipe berbeda, dokumen ini yang berlaku.

## 1. Prinsip

1. **Event adalah bintangnya.** Gambar, tanggal, dan harga lebih menonjol daripada dekorasi.
2. **Landing page ekspresif, dashboard tenang.** Motion dan 3D hanya di halaman publik; dashboard mengutamakan kecepatan.
3. **Status selalu jelas.** Pengguna tahu apakah pesanannya menunggu, berhasil, atau gagal, dan langkah berikutnya.
4. **Ponsel lebih dulu.** Tiket dan check-in terutama dipakai di ponsel.
5. **Jujur sebagai demo.** Tidak ada bagian yang membuat orang mengira event atau pembayarannya asli.

## 2. Arah visual

Bahasa visualnya diambil dari poster festival dan tiket kertas: bidang warna rata, huruf lebar, dan garis sobek.

**Warna merek**, sama di semua tema: koral `#FF5A3C`, pink `#FFC7DC`, kuning `#FFD23F`, plum `#5B1F4E`, panggung `#1B1020`, dan krem tiket `#FFF4EA`. Teks di atas koral, pink, kuning, dan krem selalu memakai warna panggung.

**Warna antarmuka:**

| Token | Terang | Gelap | Pemakaian |
| --- | --- | --- | --- |
| `bg` | `#FBF7F8` | `#160F19` | Latar halaman |
| `surface` | `#FFFFFF` | `#231829` | Panel, formulir |
| `sunken` | `#F3EAEE` | `#1C1320` | Bidang tenang |
| `ink` | `#1B1020` | `#F8EFF3` | Teks utama |
| `muted` | `#655A69` | `#B9ABBD` | Teks sekunder |
| `line` | `#E3D8DF` | `#3D2E44` | Garis pemisah |
| `control` | `#8B7E8F` | `#84748A` | Garis input dan tombol |
| `accent` | `#C4290F` | `#FF8468` | Aksi utama, tautan |
| `on-accent` | `#FFFFFF` | `#1B1020` | Teks di atas aksen |
| `success` | `#147A3D` | `#5BD68A` | Berhasil |
| `warning` | `#855600` | `#F5C344` | Menunggu, sudah dipakai |
| `danger` | `#B3123F` | `#FF8FAB` | Gagal, batal |

- Token ditulis dengan `light-dark()` di `src/app/globals.css`, lalu didaftarkan lewat `@theme`. Jangan menulis kode warna langsung di komponen.
- Font judul, angka besar, dan pita: **Anybody**, tebal 800–900 dan lebar 112–125%. Muat lewat `next/font/google` dengan sumbu `wdth`. Teks lain: **Geist**, yang sudah terpasang.
- Tema mengikuti perangkat sampai pengguna memilih sendiri. Pilihan disimpan di browser dan dipasang di `data-theme` sebelum halaman digambar. Untuk kelas khusus gelap, pakai varian `dark:`.
- Kontras minimum 4,5:1 untuk teks biasa dan 3:1 untuk teks besar serta komponen.
- Jarak mengikuti skala Tailwind (kelipatan 4 px). Radius: kontrol 10 px, kartu 16 px, tiket dan sampul 22 px.

## 3. Landing page

Urutan bagian:

1. **Hero:** bidang koral dengan sorot lampu, judul "Ada acara apa di kotamu?", tombol utama "Jelajahi event", tombol sekunder "Buat akun", serta satu adegan 3D. Di bawahnya ada pita nama event yang berjalan.
2. **Sedang berlangsung:** disembunyikan jika kosong. Tombol geser kiri dan kanan berada di bawah deretan kartu.
3. **Akan datang:** grid kartu dengan filter kategori.
4. **Cara kerja:** tiga langkah. Tiket di sampingnya berubah saat halaman digulir: QR muncul, lalu tersobek dan dicap "Masuk!".
5. **Penutup:** poster event yang bisa diputar.
6. **Footer:** logo, tautan utama, dan tombol tema.

### Adegan 3D

Konsep: tiket tiga dimensi yang mengikuti kursor, dikelilingi serpihan kertas. Tiket tersobek saat halaman digulir atau tombol "Sobek tiketnya" ditekan. Bentuknya dibuat dengan kode, tanpa file model. Acuannya `design/hero3d.js`.

- Dibuat dengan React Three Fiber (pustaka untuk memakai Three.js di React), hanya satu canvas dan hanya di hero.
- Gambar statis tampil lebih dulu. Canvas dimuat setelah konten utama lewat `next/dynamic` dengan `ssr: false`, di dalam Client Component.
- Gambar statis dipertahankan jika reduced motion aktif, WebGL tidak tersedia, atau mode hemat data menyala.
- Siapkan satu adegan 3D pada satu waktu. Adegan lain baru dimuat saat pengunjung mendekatinya, agar halaman tidak tersendat.
- Render berhenti saat hero di luar layar atau tab tidak aktif. Batasi pixel ratio maksimum 1,5 di ponsel.
- Canvas bersifat dekoratif: beri `aria-hidden="true"`. Tombol kendali berada di luar canvas.
- Tidak ada tombol jeda. Gerakan yang berulang hanya berhenti lewat pengaturan reduced motion di perangkat.
- Di ponsel, kurangi serpihan dan jangan memakai serpihan berwarna gelap di belakang teks.

### Motion

| Elemen | Gerakan | Durasi |
| --- | --- | --- |
| Kartu masuk layar | Muncul sambil naik 16 px, bergiliran, sekali saja | 300 ms |
| Kartu saat hover | Naik 4 px, gambar membesar tipis | 150 ms |
| Dialog | Muncul dengan opacity dan scale | 200 ms |
| Tiket terbit | Terbuka dari lipatan dengan pantulan kecil | 600 ms |
| Judul hero | Tiap baris naik dari balik garis | 900 ms, sekali |
| Kartu "Sedang berlangsung" | Miring sampai 3,5° mengikuti mouse | 250 ms |
| Sampul event dari kartu ke halaman detail | Berpindah dan membesar (View Transitions) | 400 ms |
| Ganti tema | Warna baru menyebar sebagai lingkaran dari tombol | 500 ms |
| Menu dashboard | Penanda tiket kuning meluncur ke menu aktif | Pegas |
| Angka dan batang ringkasan | Menghitung naik dan terisi, sekali | 900 ms |
| Perpindahan filter | View Transitions, jika didukung browser | Bawaan |

Gunakan pustaka Motion. Animasikan hanya `transform` dan `opacity`. Dengan reduced motion, hilangkan perpindahan posisi. Konten harus tetap terlihat jika JavaScript gagal dimuat.

### Anggaran performa

| Ukuran (p75, ponsel) | Batas |
| --- | --- |
| LCP (konten utama tampil) | ≤ 2,5 detik |
| INP (respons terhadap interaksi) | ≤ 200 ms |
| CLS (pergeseran tata letak) | ≤ 0,1 |
| Model 3D dan tekstur, terkompresi | ≤ 500 KB |

Jika batas terlampaui, sederhanakan 3D lebih dulu.

## 4. Elemen demo

| Elemen | Ketentuan |
| --- | --- |
| Label demo | Bilah tipis di atas halaman event publik, login, dan daftar (tidak di landing page dan dashboard): "Demo: pembayaran simulasi. Semua event fiktif." Tidak menutupi navigasi |
| Peringatan bayar | Tepat di atas tombol: "Ini simulasi. Jangan mengirim uang sungguhan." Sertakan tautan simulator Midtrans |
| Mode admin demo | Lencana "Hanya lihat"; tombol ubah tampil nonaktif dengan alasan yang terbaca |
| Ganti peran | Menu akun demo memuat "Lihat sebagai admin" atau "Lihat sebagai customer" |

Tombol nonaktif memakai `aria-disabled` dan tetap bisa difokuskan, sehingga alasannya bisa dibaca pengguna keyboard dan pembaca layar.

## 5. Komponen utama

| Komponen | Ketentuan |
| --- | --- |
| Dialog perubahan data | Tetap terbuka dengan tombol "Memproses…" sampai data baru tampil, lalu menutup sendiri |
| Kerangka dashboard | Sidebar plum di kiri (laci di ponsel), topbar kuning berisi posisi halaman, tema, dan menu akun, lalu isi. Terpisah penuh dari landing page |
| Kartu event | Rasio gambar 16:9, judul maksimal 2 baris, seluruh kartu bisa diklik dengan satu tautan |
| Pemilih tiket | Harga, status, dan jumlah; total selalu terlihat. Ringkasan berbentuk tiket di samping, atau satu baris di bawah layar pada ponsel |
| Formulir | Label di atas input, pesan kesalahan di bawahnya, isian tidak hilang saat gagal |
| Tiket | QR hitam di atas putih, juga dalam mode gelap; minimal 240 px dengan tepi kosong |
| Lencana status | Selalu warna dan teks |
| Tabel admin | Berubah menjadi daftar kartu di ponsel |
| Hasil check-in | Satu layar penuh warna, ikon besar, nama peserta, suara dan getar opsional |

Setiap tampilan data harus memiliki keadaan memuat, kosong, gagal, dan berhasil.

## 6. Bahasa

- Bahasa Indonesia yang ramah dan langsung, dengan sapaan "kamu" kepada customer.
- Tombol memakai kata kerja: "Bayar sekarang", bukan "Submit".
- Pesan kesalahan menjelaskan solusi: "Tiket Reguler sudah habis. Pilih jenis tiket lain."
- Tanggal: `Sabtu, 14 Maret 2027, 19.00 WIB`. Harga: `Rp150.000` atau `Gratis`.

| Status | Teks untuk customer |
| --- | --- |
| `PENDING_PAYMENT` | Menunggu pembayaran |
| `CONFIRMED` | Terkonfirmasi |
| `EXPIRED` | Kedaluwarsa |
| `CANCELLED` | Dibatalkan |
| `REFUND_PENDING` | Refund diproses (simulasi) |
| `REFUNDED` | Refund selesai (simulasi) |

## 7. Aksesibilitas

- Semua fungsi bisa dipakai dengan keyboard, dengan fokus yang terlihat jelas.
- Target sentuh minimal 44 × 44 px.
- Input memiliki `<label>`, gambar event memiliki teks alternatif, dan setiap halaman punya satu `<h1>`.
- Hasil check-in dan kesalahan formulir diumumkan ke pembaca layar melalui `aria-live`.
- Hitung mundur pembayaran tidak diumumkan setiap detik.

## 8. Responsif

Rancang dari 360 px, lalu periksa di 768 px dan 1280 px. Navigasi customer memakai bilah bawah di ponsel; navigasi admin memakai sidebar di desktop dan menu geser di ponsel.
