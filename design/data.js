/* Data contoh dan ilustrasi. Semua event fiktif; tanggal dihitung dari hari ini. */
const INK = "#1B1020", CORAL = "#FF5A3C", PINK = "#FFC7DC", YELLOW = "#FFD23F", PLUM = "#5B1F4E", CREAM = "#FFF4EA";

const svg = (bg, body) =>
  `<svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="640" height="360" fill="${bg}"/>${body}</svg>`;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

const ART = {
  kota: () => svg(PLUM, `<circle cx="470" cy="110" r="66" fill="${YELLOW}"/><circle cx="470" cy="110" r="104" fill="${YELLOW}" opacity=".16"/>` +
    range(9, (i) => { const h = [120, 190, 90, 230, 150, 110, 200, 130, 170][i]; return `<rect x="${i * 74 - 8}" y="${360 - h - 40}" width="66" height="${h + 40}" fill="#8A3568"/>`; }) +
    range(7, (i) => { const h = [150, 90, 170, 120, 210, 80, 140][i], x = i * 96 - 14; return `<rect x="${x}" y="${360 - h}" width="86" height="${h}" fill="${INK}"/>` + range(Math.floor(h / 34), (r) => range(3, (c) => ((i * 7 + r * 5 + c * 3) % 4 ? `<rect x="${x + 13 + c * 23}" y="${360 - h + 14 + r * 32}" width="13" height="17" fill="${(i + r + c) % 3 ? YELLOW : CORAL}"/>` : ""))); })),
  senja: () => svg(PINK, `<circle cx="320" cy="250" r="150" fill="${CORAL}"/>` +
    range(19, (i) => { const h = 34 + Math.abs(Math.sin(i * 0.9)) * 170; return `<rect x="${24 + i * 32}" y="${250 - h / 2}" width="17" height="${h}" rx="8.5" fill="${i % 4 ? INK : YELLOW}"/>`; }) +
    `<path d="M0 316Q160 288 320 316T640 316V360H0Z" fill="${PLUM}"/>`),
  keramik: () => svg("#F6B89E", `<path d="M0 262H640V360H0Z" fill="${PLUM}"/><ellipse cx="320" cy="276" rx="190" ry="26" fill="${INK}"/>` +
    `<path d="M262 104H378C364 132 420 160 420 206C420 250 376 274 320 274S220 250 220 206C220 160 276 132 262 104Z" fill="${CORAL}"/><path d="M340 104H378C364 132 420 160 420 206C420 250 376 274 330 274C390 230 380 150 340 104Z" fill="#C93A20"/><ellipse cx="320" cy="104" rx="58" ry="12" fill="${INK}"/><path d="M222 196Q320 226 418 196M221 212Q320 242 419 212" stroke="${CREAM}" stroke-width="7" fill="none"/>` +
    `<path d="M70 182H150L140 268H80Z" fill="${YELLOW}"/><ellipse cx="110" cy="182" rx="40" ry="8" fill="#B98900"/><path d="M500 210H590C590 250 572 270 545 270S500 250 500 210Z" fill="${CREAM}"/><ellipse cx="545" cy="210" rx="45" ry="9" fill="#D9A78F"/>`),
  lari: () => svg("#FFE3A3", `<circle cx="150" cy="96" r="48" fill="${CORAL}"/><path d="M0 190Q120 110 250 176T500 150T640 180V360H0Z" fill="#F29BB4"/><path d="M0 230Q200 176 380 222T640 206V360H0Z" fill="#7FB6D6"/><path d="M0 286Q240 232 640 300V360H0Z" fill="${PLUM}"/><path d="M0 330Q260 262 640 336" stroke="${CREAM}" stroke-width="7" stroke-dasharray="34 22" fill="none"/>` +
    [[230, YELLOW], [340, CORAL], [450, PINK]].map(([x, c]) => `<g transform="translate(${x} 178)" stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"><circle cx="12" cy="-22" r="13" fill="${INK}" stroke="none"/><path d="M8 4L-4 46" stroke="${c}" stroke-width="24"/><path d="M-4 48L20 70L10 100M-6 48L-26 76L-52 72M8 8L34 28M4 8L-24 22"/></g>`).join("")),
  kode: () => svg(YELLOW, `<rect x="92" y="62" width="400" height="244" rx="16" fill="${INK}"/><rect x="92" y="62" width="400" height="38" rx="16" fill="${CORAL}"/><circle cx="118" cy="81" r="7" fill="${CREAM}"/><circle cx="142" cy="81" r="7" fill="${CREAM}"/>` +
    [[124, 150, PINK], [152, 96, YELLOW], [152, 210, CREAM], [180, 130, CORAL], [152, 170, PINK], [124, 70, CREAM]].map(([x, w, c], i) => `<rect x="${x}" y="${124 + i * 28}" width="${w}" height="12" rx="6" fill="${c}"/>`).join("") +
    `<circle cx="516" cy="246" r="74" fill="${PINK}"/><path d="M492 214L460 246L492 278M540 214L572 246L540 278" stroke="${INK}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  rasa: () => svg(CORAL, range(10, (i) => `<path d="M${i * 64} 0H${i * 64 + 64}V70A32 32 0 0 1 ${i * 64} 70Z" fill="${i % 2 ? CREAM : PLUM}"/>`) +
    `<path d="M0 290H640V360H0Z" fill="${INK}"/><path d="M190 196H450C450 262 400 296 320 296S190 262 190 196Z" fill="${CREAM}"/><path d="M196 226Q320 252 444 226" stroke="${CORAL}" stroke-width="9" fill="none"/><ellipse cx="320" cy="196" rx="130" ry="24" fill="${YELLOW}"/><circle cx="280" cy="190" r="17" fill="${CREAM}"/><circle cx="280" cy="190" r="8" fill="#F29A1F"/><path d="M318 200Q346 172 376 198" stroke="${PLUM}" stroke-width="9" fill="none"/><path d="M270 158q-16-20 0-38t0-34M330 158q-16-20 0-38t0-34" stroke="${CREAM}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".85"/><path d="M404 192L506 104M416 200L524 120" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`),
  layar: () => svg("#3B1740", `<path d="M90 292L286 66H576V246Z" fill="${YELLOW}" opacity=".28"/><rect x="286" y="54" width="290" height="180" fill="${CREAM}"/><circle cx="430" cy="150" r="54" fill="${CORAL}"/><path d="M286 206Q350 160 430 198T576 184V234H286Z" fill="${PLUM}"/><path d="M296 234V300M566 234V300" stroke="${INK}" stroke-width="9"/><path d="M0 296H640V360H0Z" fill="${INK}"/><rect x="52" y="262" width="66" height="42" rx="6" fill="${PINK}"/><circle cx="68" cy="250" r="17" fill="${PINK}"/><circle cx="102" cy="246" r="21" fill="${PINK}"/>` +
    range(8, (i) => `<circle cx="${200 + i * 56}" cy="${308 + (i % 2) * 8}" r="17" fill="#6E3560"/><path d="M${174 + i * 56} 360a26 32 0 0 1 52 0Z" fill="#6E3560"/>`)),
  wayang: () => svg("#FFB347", `<circle cx="320" cy="178" r="146" fill="${CREAM}"/><path d="M320 38C376 104 416 160 398 224C388 262 352 270 348 306H292C288 270 252 262 242 224C224 160 264 104 320 38Z" fill="${PLUM}"/><path d="M320 84V300M320 140L288 112M320 140L352 112M320 184L274 150M320 184L366 150M320 228L274 196M320 228L366 196" stroke="${YELLOW}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M0 306H640V360H0Z" fill="${INK}"/><path d="M78 306L104 184Q74 168 92 136Q118 116 136 144L172 132L146 160L152 306Z" fill="${INK}"/><path d="M562 306L536 184Q566 168 548 136Q522 116 504 144L468 132L494 160L488 306Z" fill="${INK}"/><path d="M122 196L206 168M518 196L434 168" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`),
};

/* [slug, judul, ilustrasi, kategori, kota, tempat, mulai (hari dari sekarang), jam, durasi jam, zona, ringkasan, tiket[nama, harga, sisa, kuota]] */
const EVENTS = [
  ["cahaya-kota", "Pameran Cahaya Kota", "kota", "Seni", "Jakarta", "Gudang Senja, Kota Tua", -3, 10, 240, "WIB", "Dua belas instalasi cahaya tentang kota yang tidak pernah benar-benar tidur. Boleh disentuh, boleh difoto, boleh berlama-lama.", [["Reguler", 0, 86, 300]]],
  ["pasar-rasa", "Pasar Rasa Nusantara", "rasa", "Kuliner", "Surabaya", "Lapangan Merah Muda", -1, 9, 96, "WIB", "Empat puluh dapur dari berbagai daerah berkumpul di satu lapangan. Tiket masuk gratis, perut kosong disarankan.", [["Masuk umum", 0, 212, 800], ["Kelas masak", 85000, 6, 24]]],
  ["senja-bersuara", "Senja Bersuara", "senja", "Musik", "Bandung", "Amfiteater Bukit Utara", 3, 16, 6, "WIB", "Konser akustik yang dimulai saat matahari turun dan selesai sebelum kereta terakhir.", [["Reguler", 150000, 42, 400], ["Baris depan", 275000, 5, 40]]],
  ["layar-tancap", "Layar Tancap Akhir Pekan", "layar", "Film", "Yogyakarta", "Alun-Alun Selatan Lama", 6, 19, 4, "WIB", "Tiga film pendek, satu layar besar, dan tikar secukupnya.", [["Tikar", 0, 58, 250]]],
  ["ngoding-bareng", "Ngoding Bareng: Next.js", "kode", "Teknologi", "Online", "Tautan dibagikan ke pemilik tiket", 9, 19, 2, "WIB", "Dua jam membangun aplikasi kecil bersama, dari folder kosong sampai online.", [["Peserta", 0, 31, 100]]],
  ["keramik-pemula", "Keramik untuk Pemula", "keramik", "Workshop", "Denpasar", "Studio Tanah Liat", 12, 10, 3, "WITA", "Bentuk mangkuk pertamamu di atas roda putar. Semua bahan sudah disediakan.", [["Peserta", 225000, 3, 16]]],
  ["lari-danau", "Lari Pagi Tepi Danau", "lari", "Olahraga", "Makassar", "Dermaga Timur", 17, 6, 3, "WITA", "Rute santai lima kilometer mengelilingi danau, ditutup sarapan bersama.", [["5K", 95000, 120, 500], ["Keluarga (jalan santai)", 0, 0, 60]]],
  ["wayang-kini", "Wayang Kini", "wayang", "Seni", "Solo", "Pendapa Barat", 23, 20, 3, "WIB", "Lakon lama, lampu baru, dan musik elektronik yang dimainkan langsung.", [["Reguler", 60000, 74, 180]]],
].map(([slug, title, art, cat, city, venue, day, hour, dur, tz, sum, t]) => {
  const start = new Date(); start.setDate(start.getDate() + day); start.setHours(hour, 0, 0, 0);
  return { slug, title, art, cat, city, venue, tz, sum, start, end: new Date(+start + dur * 36e5), live: day < 0, tickets: t.map(([name, price, left, quota]) => ({ name, price, left, quota })) };
});

const ATTENDEES = [
  ["Sari Wulandari", "sari@example.com", "7KQ2M9XDPA", "Reguler", "16.12"], ["Bagas Prakoso", "bagas@example.com", "H4TR8WNC3E", "Baris depan", "16.05"],
  ["Nadia Putri", "nadia@example.com", "P9XK2LMV7D", "Reguler", ""], ["Yohanes Lado", "yohanes@example.com", "C3WE7RTA9K", "Reguler", ""],
  ["Mei Lestari", "mei@example.com", "M7DN4QXH2P", "Baris depan", "16.21"], ["Rizal Hakim", "rizal@example.com", "X2VA9KJT6R", "Reguler", ""],
];
const rp = (n) => (n ? "Rp" + n.toLocaleString("id-ID") : "Gratis");
const tgl = (d, o = { weekday: "short", day: "numeric", month: "short" }) => d.toLocaleDateString("id-ID", o);
const jam = (d) => String(d.getHours()).padStart(2, "0") + "." + String(d.getMinutes()).padStart(2, "0");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
