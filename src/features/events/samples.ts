import type { Cover } from "./covers.ts";
import { DAY, HOUR, daysFromToday, type Zone } from "./time.ts";

type SampleTicket = { name: string; price: number; quota: number; reserved: number };

export type SampleEvent = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  cover: Cover;
  category: string;
  /** Null untuk event online. */
  city: string | null;
  venue: string | null;
  timezone: Zone;
  /** Selisih hari dari hari ini saat pertama dibuat. Negatif berarti sudah berlangsung. */
  startsInDays: number;
  /** Selisih hari saat dijadwalkan ulang setelah selesai. */
  againInDays: number;
  startHour: number;
  durationHours: number;
  tickets: SampleTicket[];
};

const WIB = "Asia/Jakarta";
const WITA = "Asia/Makassar";

/** Event fiktif agar situs demo selalu terisi. Angka terisinya juga contoh. */
export const samples: SampleEvent[] = [
  { slug: "cahaya-kota", title: "Pameran Cahaya Kota", summary: "Gudang tua yang disulap menjadi lorong cahaya dan suara.", description: "Dua belas instalasi cahaya merespons langkah pengunjung.\n\nDatang setelah pukul 17.00 untuk melihat bagian luar ruangan menyala.", cover: "/events/kota.svg", category: "Seni", city: "Jakarta", venue: "Gudang Senja, Kota Tua", timezone: WIB, startsInDays: -3, againInDays: 1, startHour: 10, durationHours: 240, tickets: [{ name: "Umum", price: 0, quota: 600, reserved: 514 }] },
  { slug: "pasar-rasa", title: "Pasar Rasa Nusantara", summary: "Empat puluh dapur daerah di satu lapangan.", description: "Cicipi masakan rumahan dari berbagai daerah, langsung dari yang memasaknya.\n\nTiket Icip-icip sudah termasuk delapan kupon makan.", cover: "/events/rasa.svg", category: "Kuliner", city: "Surabaya", venue: "Lapangan Merah Muda", timezone: WIB, startsInDays: -1, againInDays: 2, startHour: 9, durationHours: 96, tickets: [{ name: "Masuk", price: 0, quota: 800, reserved: 588 }, { name: "Icip-icip", price: 85_000, quota: 120, reserved: 114 }] },
  { slug: "panggung-jalanan", title: "Panggung Jalanan", summary: "Musisi jalanan tampil bergantian dari sore sampai malam.", description: "Tidak ada kursi dan tidak ada urutan tampil. Berjalan saja sampai menemukan musik yang kamu suka.", cover: "/events/panggung.svg", category: "Musik", city: "Semarang", venue: "Pelataran Kota Lama", timezone: WIB, startsInDays: -2, againInDays: 1, startHour: 15, durationHours: 120, tickets: [{ name: "Umum", price: 0, quota: 400, reserved: 260 }] },
  { slug: "film-pendek", title: "Pekan Film Pendek", summary: "Tiga puluh film di bawah dua puluh menit.", description: "Tiga puluh film pendek pilihan, diputar dalam enam sesi setiap hari.\n\nSatu tiket berlaku untuk satu sesi, dan pembuat filmnya hadir di sesi malam.", cover: "/events/pita-film.svg", category: "Film", city: "Medan", venue: "Bioskop Lentera", timezone: WIB, startsInDays: -4, againInDays: 2, startHour: 13, durationHours: 168, tickets: [{ name: "Satu sesi", price: 35_000, quota: 180, reserved: 116 }] },
  { slug: "gim-lokal", title: "Pameran Gim Lokal", summary: "Mainkan gim buatan studio kecil sebelum dirilis.", description: "Dua puluh gim bisa langsung dimainkan, dari teka-teki sampai balap becak.\n\nPembuatnya ada di tempat dan senang mendengar pendapatmu.", cover: "/events/gim.svg", category: "Teknologi", city: "Malang", venue: "Balai Kreatif Utara", timezone: WIB, startsInDays: -1, againInDays: 3, startHour: 10, durationHours: 80, tickets: [{ name: "Reguler", price: 50_000, quota: 150, reserved: 141 }] },
  { slug: "pekan-tenun", title: "Pekan Tenun", summary: "Belajar menenun langsung dari para perajin.", description: "Lihat proses dari benang sampai kain, lalu coba sendiri alat tenunnya.\n\nHasil tenunanmu boleh dibawa pulang.", cover: "/events/tenun.svg", category: "Workshop", city: "Denpasar", venue: "Rumah Benang", timezone: WITA, startsInDays: -2, againInDays: 1, startHour: 9, durationHours: 144, tickets: [{ name: "Reguler", price: 75_000, quota: 90, reserved: 68 }] },
  { slug: "senja-bersuara", title: "Senja Bersuara", summary: "Konser luar ruang saat matahari turun di balik bukit.", description: "Enam penampil, satu panggung, dan bukit sebagai latarnya.\n\nBawa jaket karena udara dingin setelah gelap. Tiket Depan mendapat tempat paling dekat dengan panggung.", cover: "/events/senja.svg", category: "Musik", city: "Bandung", venue: "Amfiteater Bukit Utara", timezone: WIB, startsInDays: 3, againInDays: 14, startHour: 16, durationHours: 6, tickets: [{ name: "Reguler", price: 150_000, quota: 300, reserved: 258 }, { name: "Depan", price: 275_000, quota: 60, reserved: 55 }] },
  { slug: "layar-tancap", title: "Layar Tancap Akhir Pekan", summary: "Nonton film lama beralas tikar.", description: "Dua film lama diputar berurutan di lapangan terbuka.\n\nBawa tikar sendiri. Jajanan tersedia di sekitar lapangan.", cover: "/events/layar.svg", category: "Film", city: "Yogyakarta", venue: "Alun-Alun Selatan Lama", timezone: WIB, startsInDays: 6, againInDays: 12, startHour: 19, durationHours: 4, tickets: [{ name: "Umum", price: 0, quota: 200, reserved: 142 }] },
  { slug: "ngoding-bareng", title: "Ngoding Bareng: Next.js", summary: "Membuat aplikasi kecil dari nol dalam dua jam.", description: "Kita membuat satu aplikasi kecil bersama, dari folder kosong sampai online.\n\nCocok untuk yang sudah mengenal dasar JavaScript. Tautan ruang daring diberikan kepada pemilik tiket.", cover: "/events/kode.svg", category: "Teknologi", city: null, venue: null, timezone: WIB, startsInDays: 9, againInDays: 10, startHour: 19, durationHours: 2, tickets: [{ name: "Peserta", price: 0, quota: 100, reserved: 69 }] },
  { slug: "keramik-pemula", title: "Keramik untuk Pemula", summary: "Buat mangkuk pertamamu dalam satu pagi.", description: "Kelas kecil untuk yang belum pernah menyentuh tanah liat.\n\nHasilnya dibakar di studio dan bisa diambil dua minggu kemudian.", cover: "/events/keramik.svg", category: "Workshop", city: "Denpasar", venue: "Studio Tanah Liat", timezone: WITA, startsInDays: 12, againInDays: 16, startHour: 10, durationHours: 3, tickets: [{ name: "Termasuk bahan", price: 225_000, quota: 15, reserved: 12 }] },
  { slug: "lari-danau", title: "Lari Pagi Tepi Danau", summary: "Lima kilometer santai mengelilingi danau.", description: "Rute datar lima kilometer, cocok untuk pelari baru.\n\nTiket Lengkap mendapat kaus dan sarapan.", cover: "/events/lari.svg", category: "Olahraga", city: "Makassar", venue: "Dermaga Timur", timezone: WITA, startsInDays: 17, againInDays: 20, startHour: 6, durationHours: 3, tickets: [{ name: "Lengkap", price: 95_000, quota: 250, reserved: 130 }, { name: "Lari saja", price: 0, quota: 100, reserved: 100 }] },
  { slug: "wayang-kini", title: "Wayang Kini", summary: "Cerita lama dengan musik elektronik.", description: "Dalang muda membawakan lakon klasik dengan iringan synthesizer.\n\nDurasi tiga jam dengan satu kali jeda.", cover: "/events/wayang.svg", category: "Seni", city: "Solo", venue: "Pendapa Barat", timezone: WIB, startsInDays: 23, againInDays: 18, startHour: 20, durationHours: 3, tickets: [{ name: "Reguler", price: 60_000, quota: 160, reserved: 86 }] },
];

export function sampleSchedule(sample: SampleEvent, now: Date, isFirst: boolean) {
  const days = isFirst ? sample.startsInDays : sample.againInDays;
  const startsAt = daysFromToday(now, days, sample.startHour, sample.timezone);
  const endsAt = new Date(startsAt.getTime() + sample.durationHours * HOUR);
  return { startsAt, endsAt, salesStartAt: new Date(Math.min(now.getTime(), startsAt.getTime()) - DAY), salesEndAt: endsAt };
}
