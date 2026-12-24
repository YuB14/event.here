/* User flow, wireframe, dan design system. */
/* Simpul: [id, kolom, baris, teks, jenis, tautan]. Garis: [dari, ke, label]. */
const FLOWS = [
  ["Mendaftar dan mendapat tiket", "Jalur utama customer. Tiket gratis langsung terbit; tiket berbayar melewati simulasi pembayaran. Klik kotak untuk membuka layarnya.",
    [["a", 0, 1, "Landing page", "start", "beranda"], ["b", 1, 1, "Detail event", "", "event-senja-bersuara"], ["c", 2, 1, "Sudah login?", "dec"], ["d", 2, 0, "Login atau coba demo", "", "masuk"], ["e", 3, 1, "Pilih tiket dan peserta", "", "daftar-senja-bersuara"], ["f", 4, 1, "Kuota cukup?", "dec"], ["g", 4, 0, "Pilih tiket lain", ""], ["h", 4, 2, "Berbayar?", "dec"], ["i", 3, 2, "Tiket terbit", "end", "tiket"], ["j", 4, 3, "Bayar simulasi", "", "pesanan"], ["k", 3, 3, "Lunas dalam 60 menit?", "dec"], ["l", 2, 3, "Pesanan kedaluwarsa", ""]],
    [["a", "b"], ["b", "c"], ["c", "d", "Belum"], ["d", "e", "Kembali"], ["c", "e", "Ya"], ["e", "f"], ["f", "g", "Tidak"], ["g", "e"], ["f", "h", "Ya"], ["h", "i", "Tidak"], ["h", "j", "Ya"], ["j", "k"], ["k", "i", "Ya"], ["k", "l", "Tidak"]]],
  ["Mencoba sebagai demo", "Jalur perekrut. Satu klik dari landing page, dan peran bisa ditukar kapan saja.",
    [["a", 0, 0, "Landing page", "start", "beranda"], ["b", 1, 0, "Pilih peran", "dec"], ["c", 2, 0, "Akun customer sementara", "", "dashboard"], ["d", 3, 0, "Daftar, bayar, lihat QR", "end", "tiket"], ["e", 2, 1, "Admin demo: hanya lihat", "", "admin"], ["f", 3, 1, "Data tersamar", "end", "admin-peserta"]],
    [["a", "b"], ["b", "c", "Customer"], ["b", "e", "Admin"], ["c", "d"], ["e", "f"], ["c", "e", "Ganti peran"]]],
  ["Check-in di lokasi", "Jalur admin pemilik. Hasil hanya tampil setelah server menjawab.",
    [["a", 0, 0, "Buka check-in", "start", "admin-checkin"], ["b", 1, 0, "Kamera ada?", "dec"], ["c", 2, 0, "Pindai QR", "", "admin-checkin"], ["d", 1, 1, "Ketik kode tiket", ""], ["e", 3, 0, "Tiket sah?", "dec"], ["f", 4, 0, "Berhasil masuk", "end"], ["g", 4, 1, "Tampilkan alasan", ""]],
    [["a", "b"], ["b", "c", "Ya"], ["b", "d", "Tidak"], ["c", "e"], ["d", "e"], ["e", "f", "Ya"], ["e", "g", "Tidak"]]],
];
const lines = (s, n = 17) => s.split(" ").reduce((a, w) => { if (a.length && (a[a.length - 1] + " " + w).length <= n) a[a.length - 1] += " " + w; else a.push(w); return a; }, []);
function flowSvg([, , nodes, edges], k) {
  const ar = "ar" + k;
  const W = 156, H = 66, GX = 218, GY = 128, P = 28, at = {};
  nodes.forEach(([id, c, r]) => (at[id] = { x: P + c * GX, y: P + r * GY, c, r }));
  const w = P * 2 + W + GX * Math.max(...nodes.map((n) => n[1])), h = P * 2 + H + GY * Math.max(...nodes.map((n) => n[2]));
  const path = edges.map(([a, b, l = ""]) => {
    const p = at[a], q = at[b]; let d, lx, ly;
    if (p.r === q.r) { const f = q.c > p.c; d = `M${f ? p.x + W : p.x} ${p.y + H / 2}H${f ? q.x - 8 : q.x + W + 8}`; lx = (p.x + q.x + W) / 2; ly = p.y + H / 2 - 9; }
    else if (p.c === q.c) { const dn = q.r > p.r; d = `M${p.x + W / 2} ${dn ? p.y + H : p.y}V${dn ? q.y - 8 : q.y + H + 8}`; lx = p.x + W / 2; ly = (p.y + q.y + H) / 2 + 5; }
    else if (q.r > p.r && q.c > p.c && a !== "d") { d = `M${p.x + W / 2} ${p.y + H}V${q.y + H / 2}H${q.x - 8}`; lx = p.x + W / 2; ly = p.y + H + 36; }
    else { const s = q.c > p.c ? 1 : -1, x = q.x + W / 2 - s * 26; d = `M${s > 0 ? p.x + W : p.x} ${p.y + H / 2}H${x}V${q.r > p.r ? q.y - 8 : q.y + H + 8}`; lx = x; ly = (p.y + q.y + H) / 2 + 5; }
    return [`<path class="e" d="${d}" marker-end="url(#${ar})"/>`, l && `<text class="lb" text-anchor="middle" x="${lx}" y="${ly}">${l}</text>`];
  });
  const box = nodes.map(([id, , , t, k, href]) => {
    const { x, y } = at[id], L = lines(t, k === "dec" ? 13 : 17);
    const shape = k === "dec" ? `<path d="M${x + 22} ${y}H${x + W - 22}L${x + W} ${y + H / 2}L${x + W - 22} ${y + H}H${x + 22}L${x} ${y + H / 2}Z"/>` : `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="12"/>`;
    const g = `<g class="n ${k}">${shape}<text text-anchor="middle" x="${x + W / 2}" y="${y + H / 2 + 5 - (L.length - 1) * 9}">${L.map((s, i) => `<tspan x="${x + W / 2}" dy="${i ? 18 : 0}">${s}</tspan>`).join("")}</text></g>`;
    return href ? `<a href="#${href}">${g}</a>` : g;
  });
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="group"><defs><marker id="${ar}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--control)"/></marker></defs>${path.map((p) => p[0]).join("")}${path.map((p) => p[1]).join("")}${box.join("")}</svg>`;
}
const viewFlow = () => `<main class="doc"><h1>User flow</h1><p>Koral adalah titik mulai, pink adalah keputusan, dan kuning adalah tujuan. Aturan status lengkap ada di docs/04-user-flow.md.</p>${FLOWS.map((f, i) => `<section><h2>${f[0]}</h2><p class="muted">${f[1]}</p><div class="flow" tabindex="0" role="region" aria-label="Diagram ${f[0]}">${flowSvg(f, i)}</div></section>`).join("")}</main>`;

/* Wireframe: tiap baris = kotak [teks, tinggi, lebar relatif, jenis]. Jenis: x gambar, f aksi utama, t teks. */
const WF = [
  ["Landing page", "beranda", "Event terlihat tanpa perlu menggulir jauh. Tombol demo berada tepat di bawah aksi utama.",
    [[["Label demo", 26]], [["Logo", 30, 3, "t"], ["Event", 30], ["Masuk", 30]], [["Judul besar", 90, 1, "t"], ["Adegan tiket 3D", 190, 1, "x"]], [["Jelajahi event", 38, 1, "f"], ["Coba customer", 38], ["Coba admin", 38], ["", 38, 2, "t"]], [["Pita event berjalan", 30]], [["Sedang berlangsung", 110, 1, "x"], ["Sedang berlangsung", 110, 1, "x"]], [["Filter kategori", 32]], [["Kartu event", 96, 1, "x"], ["Kartu event", 96, 1, "x"], ["Kartu event", 96, 1, "x"]], [["Cara kerja: 3 langkah", 100, 1, "t"], ["Tiket berubah saat digulir", 100, 1, "x"]], [["Tentang proyek dan footer", 50]]],
    [[["Label demo", 24]], [["Logo", 28, 2, "t"], ["Masuk", 28]], [["Judul besar", 70, 1, "t"]], [["Jelajahi event", 38, 1, "f"]], [["Coba customer", 38], ["Coba admin", 38]], [["Tiket 3D", 110, 1, "x"]], [["Berlangsung", 80, 1, "x"]], [["Kartu event", 80, 1, "x"]]]],
  ["Detail event", "event-senja-bersuara", "Panel tiket menempel saat digulir di desktop. Di ponsel, panel muncul setelah fakta utama.",
    [[["Label demo dan navigasi", 30]], [["Gambar event", 150, 1, "x"]], [["Judul, jadwal, lokasi", 80, 2, "t"], ["Pilihan tiket: harga dan status", 80]], [["Deskripsi", 90, 2, "t"], ["Daftar sekarang", 40, 1, "f"]]],
    [[["Gambar event", 90, 1, "x"]], [["Judul", 40, 1, "t"]], [["Jadwal", 40], ["Lokasi", 40]], [["Pilihan tiket", 70]], [["Daftar sekarang", 38, 1, "f"]]]],
  ["Pendaftaran", "daftar-senja-bersuara", "Total selalu terlihat. Kolom peserta bertambah mengikuti jumlah tiket.",
    [[["Pilih jumlah tiket", 70, 2], ["Ringkasan dan total", 130]], [["Data peserta: nama, email", 100, 2], ["Lanjutkan", 40, 1, "f"]]],
    [[["Jumlah tiket", 60]], [["Nama", 36]], [["Email", 36]], [["Total", 34, 1, "t"]], [["Lanjutkan", 38, 1, "f"]]]],
  ["Pembayaran simulasi", "pesanan", "Peringatan berada tepat di atas tombol. Halaman aman ditutup dan dibuka lagi.",
    [[["Sisa waktu 59:42", 90, 2, "t"], ["Rincian pesanan", 90]], [["Peringatan: jangan kirim uang sungguhan", 44]], [["Bayar sekarang", 40, 1, "f"], ["", 40, 2, "t"]]],
    [[["Sisa waktu", 60, 1, "t"]], [["Rincian", 60]], [["Peringatan", 44]], [["Bayar sekarang", 38, 1, "f"]]]],
  ["Tiket", "tiket", "QR besar dengan latar putih di semua tema, supaya mudah dipindai.",
    [[["", 220, 1, "t"], ["Tiket: gambar, detail, QR", 220, 1, "x"], ["", 220, 1, "t"]]],
    [[["Gambar event", 60, 1, "x"]], [["Detail dan peserta", 50, 1, "t"]], [["QR", 120, 1, "x"]], [["Kode tiket", 28]]]],
  ["Dashboard customer", "dashboard", "Tiket terdekat paling menonjol. Navigasi pindah ke bawah di ponsel.",
    [[["Tiket terdekat", 110, 2, "x"], ["Lihat QR", 110, 1, "f"]], [["Riwayat pesanan: event, status, total", 90]]],
    [[["Tiket terdekat", 90, 1, "x"]], [["Lihat QR", 38, 1, "f"]], [["Pesanan", 40]], [["Pesanan", 40]], [["Beranda", 34], ["Tiket", 34], ["Pesanan", 34]]]],
  ["Dashboard admin", "admin", "Tiga angka utama, lalu tingkat keterisian tiap event.",
    [[["Menu", 210], ["Angka utama, keterisian event, tabel", 210, 4]]],
    [[["Menu geser", 32]], [["Angka utama", 80]], [["Keterisian event", 90]]]],
  ["Check-in", "admin-checkin", "Dipakai sambil berdiri: satu tindakan, satu hasil penuh warna.",
    [[["Kamera", 200, 1, "x"], ["Hasil: warna, ikon, nama", 200, 1, "f"]], [["Input kode manual", 40]]],
    [[["Kamera", 130, 1, "x"]], [["Kode manual", 36]], [["Hasil layar penuh", 100, 1, "f"]]]],
];
const wire = (rows) => `<div class="fr0">${rows.map((r) => `<div class="wr">${r.map(([t, h, f = 1, k = ""]) => `<div class="wb ${k}" style="flex:${f};min-height:${h}px"><span>${t}</span></div>`).join("")}</div>`).join("")}</div>`;
const viewWire = () => `<main class="doc"><h1>Wireframe</h1><p>Susunan isi tanpa warna, untuk memeriksa urutan dan prioritas. Kotak terisi penuh adalah aksi utama, kotak bersilang adalah gambar.</p>${WF.map(([t, h, n, d, m]) => `<section><h2>${t}</h2><p class="muted">${n} <a href="#${h}">Lihat versi jadi</a></p><div class="wf"><figure><figcaption>Desktop</figcaption>${wire(d)}</figure><figure><figcaption>Ponsel</figcaption>${wire(m)}</figure></div></section>`).join("")}</main>`;

const SW = [["Koral", "#FF5A3C", "Hero dan ilustrasi", 0], ["Pink", "#FFC7DC", "Bidang pendukung", 0], ["Kuning", "#FFD23F", "Label demo, sorotan", 0], ["Plum", "#5B1F4E", "Ilustrasi", 1], ["Panggung", "#1B1020", "Teks dan bidang gelap", 1], ["Krem tiket", "#FFF4EA", "Kertas tiket", 0]];
const ROLES = [["bg", "Latar"], ["surface", "Panel"], ["sunken", "Bidang tenang"], ["ink", "Teks utama"], ["muted", "Teks sekunder"], ["control", "Garis kontrol"], ["accent", "Aksi dan tautan"], ["success", "Berhasil"], ["warning", "Menunggu"], ["danger", "Gagal"]];
const MOVES = [["Muncul", "300 ms, naik 16 px, jeda antarkartu 60 ms", [{ opacity: 0, transform: "translateY(30px)" }, { opacity: 1, transform: "none" }], 300, "cubic-bezier(.2,.8,.2,1)"], ["Sentuh", "150 ms, turun ke skala 0,97 saat ditekan", [{ transform: "none" }, { transform: "scale(.9)" }, { transform: "none" }], 300, "cubic-bezier(.2,.8,.2,1)"], ["Tiket terbit", "600 ms, terbuka dari lipatan dengan pantulan kecil", [{ transform: "perspective(300px) rotateX(-75deg) scale(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], 600, "cubic-bezier(.3,1.5,.5,1)"]];
const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((n) => { n /= 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const viewSystem = () => `<main class="doc"><h1>Design system</h1><p>Bahasa visualnya diambil dari poster festival dan tiket kertas: bidang warna rata, huruf lebar, dan garis sobek. Halaman publik ramai, dashboard tenang.</p>
<section><h2>Warna merek</h2><p class="muted">Sama di mode terang dan gelap.</p><div class="sw">${SW.map(([n, c, u, w]) => `<div style="background:${c};color:${w ? "#fff" : INK}"><b>${n}</b>${c}<br>${u}</div>`).join("")}</div></section>
<section><h2>Warna antarmuka</h2><p class="muted">Berubah mengikuti tema. Kontras dihitung langsung terhadap latar halaman.</p><div class="scroll"><table id="roles"><thead><tr><th>Contoh</th><th>Token</th><th>Pemakaian</th><th>Kontras</th></tr></thead><tbody>${ROLES.map(([k, u]) => `<tr><td><span data-role="${k}" style="display:block;width:52px;height:30px;border-radius:8px;border:1px solid var(--line);background:var(--${k})"></span></td><td><code>${k}</code></td><td>${u}</td><td class="num" data-cr="${k}"></td></tr>`).join("")}</tbody></table></div></section>
<section><h2>Tipografi</h2><div class="spec"><div><p style="font:900 clamp(2.4rem,6vw,4rem)/1 var(--display);font-stretch:118%">Anybody</p><p class="muted">Judul, angka besar, dan pita. Tebal 800–900, lebar 112–125%.</p></div><div><p style="font-size:clamp(2.4rem,6vw,4rem);line-height:1;font-weight:600">Geist</p><p class="muted">Semua teks lain. Tebal 400 untuk isi, 600 untuk label dan tombol.</p></div></div>
<div class="stack" style="margin-top:28px"><h1>Judul halaman, 32–52 px</h1><h2>Judul bagian, 26–38 px</h2><h3>Judul kartu, 18 px</h3><p>Isi, 16 px dengan tinggi baris 1,55. Maksimal 68 karakter per baris.</p><p class="small muted">Keterangan, 14 px. Tidak ada teks di bawah 13 px.</p></div></section>
<section><h2>Tombol dan status</h2><div class="row" style="margin:20px 0"><button class="btn">Daftar sekarang</button><button class="btn ghost">Lihat detail</button><button class="btn dark">Jelajahi event</button><button class="btn" aria-disabled="true" data-act="locked">Terbitkan</button></div><p class="muted">Tombol nonaktif tetap bisa difokuskan dan menjelaskan alasannya saat ditekan.</p><div class="row" style="margin-top:20px;gap:24px"><span class="badge ok">Terkonfirmasi</span><span class="badge wait">Menunggu pembayaran</span><span class="badge bad">Dibatalkan</span><span class="badge">Kedaluwarsa</span></div></section>
<section><h2>Formulir</h2><div class="two" style="max-width:680px;margin-top:18px"><label>Nama peserta<input id="ds1" value="Sari Wulandari"></label><label>Email<input id="ds2" value="sari@" aria-invalid="true" aria-describedby="ds2e"><span class="err" id="ds2e">Tulis email lengkap, misalnya sari@example.com.</span></label></div></section>
<section><h2>Kartu event</h2><div class="grid" style="margin-top:18px">${EVENTS.slice(2, 5).map(card).join("")}</div></section>
<section><h2>Jarak dan bentuk</h2><p class="muted">Kelipatan 4 px: 4, 8, 12, 16, 24, 32, 48, 64, 88.</p><div class="row" style="margin-top:18px;gap:20px">${[["Kontrol", 10], ["Kartu", 16], ["Tiket dan sampul", 22]].map(([n, r]) => `<div style="width:170px;height:96px;padding:14px;border:2px solid var(--ink);border-radius:${r}px"><b>${n}</b><br>${r} px</div>`).join("")}</div></section>
<section><h2>Gerak</h2><p class="muted">Hanya transform dan opacity. Dengan reduced motion, semuanya langsung tampil di keadaan akhir.</p><div class="spec">${MOVES.map(([n, d], i) => `<div><div class="mv"><i id="mv${i}"></i></div><h3>${n}</h3><p class="muted small" style="margin:6px 0 10px">${d}</p><button class="btn ghost sm" data-act="play" data-i="${i}">Putar</button></div>`).join("")}</div></section>
<section><h2>Adegan 3D</h2><div class="spec"><div class="stack"><h3>Yang bergerak</h3><p>Satu tiket mengikuti kursor, serpihan kertas turun perlahan, dan sobekan terbuka saat halaman digulir atau tombol ditekan.</p></div><div class="stack"><h3>Yang dijaga</h3><p>Satu canvas, tanpa file model. Render berhenti di luar layar, serpihan lebih sedikit di ponsel, dan tiket datar tampil jika WebGL tidak tersedia.</p></div><div class="stack"><h3>Kendali pengguna</h3><p>Tombol jeda menghentikan gerakan yang berulang. Reduced motion memakai tiket datar.</p></div></div></section></main>`;
function afterSystem() {
  const bg = getComputedStyle(document.body).backgroundColor;
  document.querySelectorAll("[data-cr]").forEach((td) => {
    const r = ratio(getComputedStyle(document.querySelector(`[data-role=${td.dataset.cr}]`)).backgroundColor, bg);
    td.textContent = ["bg", "surface", "sunken"].includes(td.dataset.cr) ? "Latar" : r.toFixed(1).replace(".", ",") + ":1";
  });
}
