/**
 * Event contoh untuk demo. Jadwalnya relatif terhadap hari ini, sehingga
 * landing page selalu punya event. Akan diganti data dari database di M2.
 */

const zones = {
  WIB: { timeZone: "Asia/Jakarta", utcOffset: 7 },
  WITA: { timeZone: "Asia/Makassar", utcOffset: 8 },
} as const;

type SampleTicket = { price: number; remaining: number };

type SampleEvent = {
  slug: string;
  title: string;
  image: string;
  imageAlt: string;
  category: string;
  city: string;
  venue: string;
  zone: keyof typeof zones;
  /** Selisih hari dari hari ini menurut zona waktu event. */
  startsInDays: number;
  startHour: number;
  durationHours: number;
  tickets: SampleTicket[];
};

const sampleEvents: SampleEvent[] = [
  { slug: "cahaya-kota", title: "Pameran Cahaya Kota", image: "kota", imageAlt: "Ilustrasi gedung kota di bawah bulan", category: "Seni", city: "Jakarta", venue: "Gudang Senja, Kota Tua", zone: "WIB", startsInDays: -3, startHour: 10, durationHours: 240, tickets: [{ price: 0, remaining: 86 }] },
  { slug: "pasar-rasa", title: "Pasar Rasa Nusantara", image: "rasa", imageAlt: "Ilustrasi semangkuk mi hangat di kios pasar", category: "Kuliner", city: "Surabaya", venue: "Lapangan Merah Muda", zone: "WIB", startsInDays: -1, startHour: 9, durationHours: 96, tickets: [{ price: 0, remaining: 212 }, { price: 85_000, remaining: 6 }] },
  { slug: "panggung-jalanan", title: "Panggung Jalanan", image: "panggung", imageAlt: "Ilustrasi penyanyi di panggung dengan dua pengeras suara", category: "Musik", city: "Semarang", venue: "Pelataran Kota Lama", zone: "WIB", startsInDays: -2, startHour: 15, durationHours: 120, tickets: [{ price: 0, remaining: 140 }] },
  { slug: "film-pendek", title: "Pekan Film Pendek", image: "pita-film", imageAlt: "Ilustrasi pita film dengan tiga bingkai gambar", category: "Film", city: "Medan", venue: "Bioskop Lentera", zone: "WIB", startsInDays: -4, startHour: 13, durationHours: 168, tickets: [{ price: 35_000, remaining: 64 }] },
  { slug: "gim-lokal", title: "Pameran Gim Lokal", image: "gim", imageAlt: "Ilustrasi pengendali gim", category: "Teknologi", city: "Malang", venue: "Balai Kreatif Utara", zone: "WIB", startsInDays: -1, startHour: 10, durationHours: 80, tickets: [{ price: 50_000, remaining: 9 }] },
  { slug: "pekan-tenun", title: "Pekan Tenun", image: "tenun", imageAlt: "Ilustrasi motif kain tenun", category: "Workshop", city: "Denpasar", venue: "Rumah Benang", zone: "WITA", startsInDays: -2, startHour: 9, durationHours: 144, tickets: [{ price: 75_000, remaining: 22 }] },
  { slug: "senja-bersuara", title: "Senja Bersuara", image: "senja", imageAlt: "Ilustrasi gelombang suara di depan matahari terbenam", category: "Musik", city: "Bandung", venue: "Amfiteater Bukit Utara", zone: "WIB", startsInDays: 3, startHour: 16, durationHours: 6, tickets: [{ price: 150_000, remaining: 42 }, { price: 275_000, remaining: 5 }] },
  { slug: "layar-tancap", title: "Layar Tancap Akhir Pekan", image: "layar", imageAlt: "Ilustrasi penonton di depan layar tancap", category: "Film", city: "Yogyakarta", venue: "Alun-Alun Selatan Lama", zone: "WIB", startsInDays: 6, startHour: 19, durationHours: 4, tickets: [{ price: 0, remaining: 58 }] },
  { slug: "ngoding-bareng", title: "Ngoding Bareng: Next.js", image: "kode", imageAlt: "Ilustrasi jendela editor kode", category: "Teknologi", city: "Online", venue: "Tautan untuk pemilik tiket", zone: "WIB", startsInDays: 9, startHour: 19, durationHours: 2, tickets: [{ price: 0, remaining: 31 }] },
  { slug: "keramik-pemula", title: "Keramik untuk Pemula", image: "keramik", imageAlt: "Ilustrasi guci dan mangkuk keramik", category: "Workshop", city: "Denpasar", venue: "Studio Tanah Liat", zone: "WITA", startsInDays: 12, startHour: 10, durationHours: 3, tickets: [{ price: 225_000, remaining: 3 }] },
  { slug: "lari-danau", title: "Lari Pagi Tepi Danau", image: "lari", imageAlt: "Ilustrasi tiga pelari di tepi danau", category: "Olahraga", city: "Makassar", venue: "Dermaga Timur", zone: "WITA", startsInDays: 17, startHour: 6, durationHours: 3, tickets: [{ price: 95_000, remaining: 120 }, { price: 0, remaining: 0 }] },
  { slug: "wayang-kini", title: "Wayang Kini", image: "wayang", imageAlt: "Ilustrasi gunungan wayang dan dua tokoh", category: "Seni", city: "Solo", venue: "Pendapa Barat", zone: "WIB", startsInDays: 23, startHour: 20, durationHours: 3, tickets: [{ price: 60_000, remaining: 74 }] },
];

export type EventSummary = {
  slug: string;
  title: string;
  image: string;
  imageAlt: string;
  category: string;
  city: string;
  venue: string;
  isLive: boolean;
  startsAt: string;
  /** Teks siap tampil, diformat di server agar sama di server dan browser. */
  startDay: string;
  startMonth: string;
  startLabel: string;
  endLabel: string;
  priceLabel: string;
  remaining: number;
};

const HOUR = 3_600_000;

function format(date: Date, timeZone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("id-ID", { timeZone, ...options }).format(date);
}

function priceLabel(tickets: SampleTicket[]) {
  // Jenis tiket yang habis tidak ikut menentukan harga terendah.
  const available = tickets.filter((ticket) => ticket.remaining > 0);
  if (available.length === 0) return "Habis";
  const lowest = Math.min(...available.map((ticket) => ticket.price));
  return lowest === 0 ? "Gratis" : `Mulai Rp${lowest.toLocaleString("id-ID")}`;
}

export function buildSampleEvents(now: Date): EventSummary[] {
  return sampleEvents
    .map((event) => {
      const { timeZone, utcOffset } = zones[event.zone];
      // Geser ke waktu setempat agar "hari ini" mengikuti zona event, bukan server.
      const local = new Date(now.getTime() + utcOffset * HOUR);
      const startsAt = new Date(
        Date.UTC(
          local.getUTCFullYear(),
          local.getUTCMonth(),
          local.getUTCDate() + event.startsInDays,
          event.startHour - utcOffset,
        ),
      );
      const endsAt = new Date(startsAt.getTime() + event.durationHours * HOUR);
      const day = { weekday: "short", day: "numeric", month: "short" } as const;

      return {
        slug: event.slug,
        title: event.title,
        image: `/events/${event.image}.svg`,
        imageAlt: event.imageAlt,
        category: event.category,
        city: event.city,
        venue: event.venue,
        isLive: startsAt <= now && now < endsAt,
        startsAt: startsAt.toISOString(),
        startDay: format(startsAt, timeZone, { day: "numeric" }),
        startMonth: format(startsAt, timeZone, { month: "short" }),
        startLabel: `${format(startsAt, timeZone, day)}, ${format(startsAt, timeZone, { hour: "2-digit", minute: "2-digit" })} ${event.zone}`,
        endLabel: format(endsAt, timeZone, day),
        priceLabel: priceLabel(event.tickets),
        remaining: event.tickets.reduce((sum, ticket) => sum + ticket.remaining, 0),
      };
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
