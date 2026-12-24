/* Prototipe: semua layar dirender dari hash. Tidak ada server dan tidak ada data yang dikirim. */
const $ = (s, r = document) => r.querySelector(s), app = $("#app");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let S = { cat: "Semua", q: "", qty: {}, people: [], order: null, owner: false, paused: false, fresh: false };
const sample = { slug: "layar-tancap", type: "Tikar", name: "Tamu Demo", code: "DM7Q2XK9PA" };
S.tickets = [sample];
S = { ...S, ...(window.claude?.hot?.data || {}) };
window.claude?.hot?.snapshot(() => S);
const ev = (slug) => EVENTS.find((e) => e.slug === slug) || EVENTS[2];
const low = (e) => Math.min(...e.tickets.filter((t) => t.left).map((t) => t.price)); // Tiket habis tidak ikut dihitung.
const code = () => Array.from({ length: 10 }, () => "23456789ACDEFHKMNPQRTVWX"[Math.floor(Math.random() * 24)]).join("");
let hero = null, timer = 0, watchers = [];

function qr(text) {
  try {
    const q = qrcode(0, "M"); q.addData(text); q.make();
    const n = q.getModuleCount(); let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="Kode QR tiket" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#1B1020"/></svg>`;
  } catch { return `<p>QR tidak bisa dimuat. Gunakan kode tiket.</p>`; }
}
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 3600); }

const demoBar = `<div class="demo">Demo: pembayaran simulasi. Semua event fiktif.</div>`;
const siteHead = () => `${demoBar}<header class="top"><div class="wrap"><a class="logo" href="#beranda">Event Platform</a><a class="nav opt1" href="#event">Event</a><a class="nav opt1" href="#dashboard">Tiket saya</a><a class="nav" href="#masuk">Masuk</a></div></header>`;
const tabs = (now) => `<nav class="tabs" aria-label="Menu customer">${[["event", "Event"], ["dashboard", "Tiket saya"], ["pesanan-saya", "Pesanan"]].map(([h, t]) => `<a href="#${h}" ${h === now ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
function card(e, i = 0) {
  const left = e.tickets.reduce((n, t) => n + t.left, 0);
  return `<article class="card" style="--i:${i}"><div class="pic">${ART[e.art]()}<div class="stamp">${e.start.getDate()}<small>${e.start.toLocaleDateString("id-ID", { month: "short" })}</small></div></div><h3><a href="#event-${e.slug}">${e.title}</a></h3><p class="muted small">${tgl(e.start)}, ${jam(e.start)} ${e.tz}. ${e.city}</p><div class="foot"><span>${low(e) ? "Mulai " + rp(low(e)) : "Gratis"}</span>${left < 10 ? `<span class="badge bad">Sisa ${left}</span>` : `<span class="muted small">${e.cat}</span>`}</div></article>`;
}
const cats = ["Semua", ...new Set(EVENTS.map((e) => e.cat))];
const filters = () => `<div class="filters" role="group" aria-label="Kategori">${cats.map((c) => `<button data-act="cat" data-c="${c}" aria-pressed="${S.cat === c}">${c}</button>`).join("")}</div>`;
const found = (all) => EVENTS.filter((e) => (all || !e.live) && (S.cat === "Semua" || e.cat === S.cat) && (!all || (e.title + e.city + e.venue).toLowerCase().includes(S.q.toLowerCase())));
const list = (all) => found(all).map(card).join("") || `<div class="stack"><h3>Belum ada event yang cocok</h3><button class="btn ghost" data-act="clear">Hapus filter</button></div>`;

const flat = (s = "") => `<div class="tk ${s}" aria-hidden="true"><div class="l"><h3 style="font-size:1.7rem">Senja Bersuara</h3><p class="small" style="margin-top:8px"><b>Amfiteater Bukit Utara</b><br>16.00 WIB</p><p class="small" style="margin-top:22px"><b>Tiket demo</b></p></div><div class="r">${qr("EVT1.CONTOH-DEMO")}</div></div>`;
const viewHome = () => {
  const live = EVENTS.filter((e) => e.live), tape = EVENTS.map((e) => `<span>${e.title}</span><i>${e.live ? "Berlangsung" : tgl(e.start)}</i>`).join("");
  return `${siteHead()}<main>
<section class="hero"><div class="beam a"></div><div class="beam b"></div><canvas aria-hidden="true"></canvas><div class="wrap"><div><h1><span><b>Ada acara</b></span><span><b>apa di</b></span><span><b>kotamu?</b></span></h1><p>Temukan event, ambil tiketmu, lalu tunjukkan QR di pintu masuk.</p><div class="row"><a class="btn dark" href="#event">Jelajahi event</a><button class="btn ghost" data-act="demo-c">Coba sebagai customer</button><button class="btn ghost" data-act="demo-a">Coba sebagai admin</button></div></div>
<div class="stage"><div class="flat">${flat()}</div><div class="row"><button class="chip" data-act="tear" hidden>Sobek tiketnya</button><button class="chip" data-act="pause" aria-pressed="${S.paused}">${S.paused ? "Lanjutkan gerakan" : "Jeda gerakan"}</button></div></div></div></section>
<div class="tape" aria-hidden="true"><div>${tape}${tape}</div></div>
<section class="band"><div class="wrap"><h2>Sedang berlangsung</h2><div class="liveg" style="margin-top:22px">${live.map((e, i) => `<article class="livec" data-tilt data-rv style="--i:${i}">${ART[e.art]()}<div class="cap"><span class="badge pulse" style="--c:#FFD23F">Sampai ${tgl(e.end)}</span><h3 style="font-size:1.5rem;margin:6px 0"><a href="#event-${e.slug}">${e.title}</a></h3><p class="small">${e.venue}, ${e.city}. ${low(e) ? "Mulai " + rp(low(e)) : "Masuk gratis"}</p></div></article>`).join("")}</div></div></section>
<section class="band" style="padding-top:0"><div class="wrap"><div class="row between"><h2>Akan datang</h2><a href="#event">Lihat semua event</a></div>${filters()}<div class="grid" id="list" data-rvs>${list()}</div></div></section>
<section class="how band"><div class="wrap"><ol>${[["Pilih event", "Cari menurut kategori atau kota. Harga dan sisa tiket terlihat sejak awal."], ["Dapatkan QR", "Isi nama peserta. Tiket gratis langsung terbit, tiket berbayar terbit setelah pembayaran simulasi."], ["Tunjukkan di pintu", "Satu pindaian, satu orang masuk. Tiket yang sudah dipakai langsung dikenali."]].map(([a, b]) => `<li><h2>${a}</h2><p>${b}</p></li>`).join("")}</ol><div class="pin" data-s="0">${flat()}<div class="mark" aria-hidden="true">Masuk!</div></div></div></section>
<section class="about band stagebg"><div class="wrap"><div class="stack"><h2>Ini proyek portofolio</h2><p>Event di sini fiktif dan pembayarannya simulasi, tetapi pendaftaran, kuota, tiket QR, dan check-in dirancang seperti aplikasi sungguhan. Dibuat dengan Next.js, PostgreSQL, dan Three.js.</p></div><div class="row"><button class="btn" style="background:var(--yellow);color:var(--stage)" data-act="demo-c">Coba sebagai customer</button><button class="btn ghost" data-act="demo-a">Coba sebagai admin</button></div></div></section></main>
<footer><div class="wrap"><span style="margin-right:auto">Event Platform, versi demo</span><a href="#sistem">Design system</a><a href="#alur">User flow</a></div></footer>`;
};
const viewEvents = () => `${siteHead()}<main class="page has-tabs"><h1>Semua event</h1><label style="margin-top:22px;max-width:520px">Cari judul, tempat, atau kota<input id="q" type="search" value="${esc(S.q)}" autocomplete="off"></label>${filters()}<p class="muted small" id="count" role="status" style="margin-bottom:16px">${found(1).length} event</p><div class="grid" id="list" data-all="1">${list(1)}</div></main>${tabs("event")}`;
const viewEvent = (e) => `${siteHead()}<main class="page has-tabs"><div class="cover" style="view-transition-name:cover">${ART[e.art]()}</div><div class="split"><div><span class="badge ${e.live ? "ok pulse" : ""}">${e.live ? "Sedang berlangsung" : "Akan datang"}</span><h1 style="margin-top:8px">${e.title}</h1><dl class="facts"><div><dt>Mulai</dt><dd>${tgl(e.start, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ${jam(e.start)} ${e.tz}</dd></div><div><dt>Tempat</dt><dd>${e.venue}</dd></div><div><dt>Kota</dt><dd>${e.city}</dd></div></dl><div class="stack"><p style="font-size:1.125rem">${e.sum}</p><p class="muted">Event contoh untuk demo portofolio. Jangan datang ke lokasi.</p></div></div><aside class="panel side"><h3>Tiket</h3>${e.tickets.map((t) => `<div class="opt"><div><b>${t.name}</b><br><span class="small ${t.left ? "muted" : ""}">${t.left ? (t.left < 10 ? `<span class="badge bad">Tinggal ${t.left}</span>` : `Tersisa ${t.left}`) : '<span class="badge">Habis</span>'}</span></div><b>${rp(t.price)}</b></div>`).join("")}<a class="btn" style="width:100%;margin-top:18px" href="#daftar-${e.slug}">Daftar sekarang</a></aside></div></main>${tabs("event")}`;

const picked = (e) => e.tickets.flatMap((t, i) => Array.from({ length: S.qty[i] || 0 }, () => t));
const viewReg = (e) => {
  const p = picked(e), sum = p.reduce((n, t) => n + t.price, 0);
  return `${siteHead()}<main class="page"><p><a href="#event-${e.slug}">Kembali ke ${e.title}</a></p><h1 style="margin:10px 0 24px">Pilih tiketmu</h1><form id="reg" class="split" novalidate><div class="stack"><div class="panel">${e.tickets.map((t, i) => { const n = S.qty[i] || 0; return `<div class="opt"><div><b>${t.name}</b><br><span class="muted small">${rp(t.price)}${t.left ? "" : ", habis"}</span></div><div class="step"><button type="button" id="m${i}" data-act="qty" data-i="${i}" data-d="-1" aria-label="Kurangi ${t.name}" ${n ? "" : "disabled"}>−</button><output>${n}</output><button type="button" id="p${i}" data-act="qty" data-i="${i}" data-d="1" aria-label="Tambah ${t.name}" ${p.length < 5 && n < t.left ? "" : "disabled"}>+</button></div></div>`; }).join("")}<p class="muted small" style="margin-top:12px">Maksimal 5 tiket per pesanan.</p></div>
${p.map((t, i) => `<fieldset class="panel" style="margin-inline:0"><legend><b>Peserta ${i + 1}, ${t.name}</b></legend><div class="two"><label>Nama<input id="n${i}" name="n${i}" value="${esc(S.people[i]?.n ?? (i ? "" : "Tamu Demo"))}" autocomplete="off"><span class="err" id="en${i}"></span></label><label>Email<input id="e${i}" name="e${i}" type="email" value="${esc(S.people[i]?.e ?? (i ? "" : "tamu@example.com"))}" autocomplete="off"><span class="err" id="ee${i}"></span></label></div></fieldset>`).join("")}</div>
<aside class="panel side"><h3>${e.title}</h3><p class="muted small">${tgl(e.start)}, ${jam(e.start)} ${e.tz}</p><div class="total"><span>Total, ${p.length} tiket</span><span>${sum ? rp(sum) : p.length ? "Gratis" : "Rp0"}</span></div><button class="btn" style="width:100%" ${p.length ? "" : 'aria-disabled="true"'}>${sum ? "Lanjut ke pembayaran" : "Ambil tiket"}</button><p class="err" id="regerr" role="alert"></p></aside></form></main>`;
};
const viewOrder = () => {
  const o = S.order || (S.order = { slug: "senja-bersuara", items: [{ type: "Reguler", price: 150000, name: "Tamu Demo" }], end: Date.now() + 36e5, no: "EVT-7K3M9QXD" });
  const e = ev(o.slug);
  return `${siteHead()}<main class="page"><div class="split"><div class="stack">${o.done ? `<span class="badge ok">Terkonfirmasi</span><h1>Pesanan sudah dibayar</h1><p class="muted">Tiketnya ada di halaman Tiket saya.</p>` : `<span class="badge wait">Menunggu pembayaran</span><h1>Selesaikan sebelum waktunya habis</h1><p class="clock num" id="clock" role="timer" aria-live="off">60:00</p><p class="muted">Kursimu ditahan selama waktu ini. Halaman boleh ditutup dan dibuka lagi.</p>`}</div><aside class="panel stack"><h3>${e.title}</h3><p class="muted small">Pesanan ${o.no}</p>${o.items.map((t) => `<div class="opt"><span>${t.type}<br><span class="muted small">${esc(t.name)}</span></span><b>${rp(t.price)}</b></div>`).join("")}<div class="total"><span>Total</span><span>${rp(o.items.reduce((n, t) => n + t.price, 0))}</span></div>${o.done ? `<a class="btn" style="width:100%" href="#dashboard">Lihat tiket</a>` : `<p class="note"><b>Ini simulasi.</b> Jangan mengirim uang sungguhan.</p><button class="btn" style="width:100%" data-act="pay">Bayar sekarang</button>`}</aside></div></main>
<dialog id="snap" aria-labelledby="snaph"><h2 id="snaph" style="font-size:1.5rem">Pembayaran simulasi</h2><p class="muted small" style="margin-top:8px">Mewakili jendela Midtrans sandbox. Pilih metode untuk menyelesaikan.</p>${["QRIS", "Transfer bank", "E-wallet"].map((m) => `<button class="pay" data-act="paid">${m}</button>`).join("")}<button class="btn ghost" style="width:100%;margin-top:18px" data-act="close">Tutup</button></dialog>`;
};
const viewTicket = (i) => {
  const t = S.tickets[i] || S.tickets[S.tickets.length - 1], e = ev(t.slug), now = S.fresh; S.fresh = false;
  return `${siteHead()}<main class="page has-tabs"><div style="text-align:center;margin-bottom:24px"><h1>${now ? "Tiketmu sudah terbit" : "Tiketmu"}</h1><p class="muted" style="margin:8px auto 0">Tunjukkan QR ini di pintu masuk. Jangan bagikan gambarnya.</p></div><article class="pass ${now ? "new" : ""}"><div class="art">${ART[e.art]()}</div><div class="in"><h2 style="font-size:1.6rem">${e.title}</h2><dl class="facts" style="margin:14px 0 0"><div><dt class="muted">Waktu</dt><dd>${tgl(e.start)}, ${jam(e.start)} ${e.tz}</dd></div><div><dt class="muted">Tempat</dt><dd>${e.venue}</dd></div><div><dt class="muted">Peserta</dt><dd>${esc(t.name)}</dd></div><div><dt class="muted">Jenis</dt><dd>${t.type}</dd></div></dl></div><div class="qr">${qr("EVT1." + t.code + ".1.DEMO")}<b class="num" style="font-size:1.2rem">${t.code}</b><span class="small"><b>Tiket demo.</b> Tidak berlaku untuk acara sungguhan.</span></div></article></main>${tabs("dashboard")}`;
};
const viewDash = () => {
  const s = S.tickets.map((t, i) => ({ ...t, i, e: ev(t.slug) })).sort((a, b) => a.e.start - b.e.start), f = s[0];
  return `${siteHead()}<main class="page has-tabs"><div class="row between"><h1>Tiket saya</h1><button class="btn ghost sm" data-act="demo-a">Lihat sebagai admin</button></div><article class="livec" style="margin:24px 0 36px;min-height:360px">${ART[f.e.art]()}<div class="cap row between"><div><p class="small">Paling dekat, ${tgl(f.e.start)} pukul ${jam(f.e.start)} ${f.e.tz}</p><h2><a href="#tiket-${f.i}">${f.e.title}</a></h2></div><span class="btn" style="background:var(--yellow);color:var(--stage)">Lihat QR</span></div></article>${s.length > 1 ? `<h2 style="margin-bottom:8px">Lainnya</h2>${s.slice(1).map((t) => `<div class="opt"><div><b>${t.e.title}</b><br><span class="muted small">${tgl(t.e.start)}, ${esc(t.name)}</span></div><a class="btn ghost sm" href="#tiket-${t.i}">Lihat QR</a></div>`).join("")}` : `<p class="muted">Baru ada satu tiket contoh. <a href="#event">Cari event lain</a></p>`}</main>${tabs("dashboard")}`;
};
const viewOrders = () => `${siteHead()}<main class="page has-tabs"><h1 style="margin-bottom:18px">Pesanan</h1>${table(["Event", "Status", "Total"], [...(S.order ? [[ev(S.order.slug).title, S.order.done ? '<span class="badge ok">Terkonfirmasi</span>' : '<a href="#pesanan">Menunggu pembayaran</a>', rp(S.order.items.reduce((n, t) => n + t.price, 0))]] : []), ["Layar Tancap Akhir Pekan", '<span class="badge ok">Terkonfirmasi</span>', "Gratis"], ["Wayang Kini", '<span class="badge">Kedaluwarsa</span>', "Rp60.000"]])}</main>${tabs("pesanan-saya")}`;
const viewLogin = () => `${siteHead()}<main class="page"><div class="split"><div class="stack"><h1>Coba tanpa mendaftar</h1><p style="font-size:1.125rem">Akun demo dibuat otomatis dan dihapus setelah 24 jam.</p><div class="row"><button class="btn" data-act="demo-c">Coba sebagai customer</button><button class="btn ghost" data-act="demo-a">Coba sebagai admin</button></div></div><form class="panel stack" id="login"><h3>Masuk dengan akun</h3><label>Email<input id="lm" type="email" autocomplete="username"></label><label>Password<input id="lp" type="password" autocomplete="current-password"></label><button class="btn" style="width:100%">Masuk</button><p class="muted small">Di prototipe ini, formulir belum terhubung ke server.</p></form></div></main>`;

const table = (h, rows) => `<table class="stk"><thead><tr>${h.map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-l="${h[i]}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const admin = (now, body) => `${demoBar}<header class="top"><div class="wrap"><a class="logo" href="#beranda">Event Platform</a><button class="btn ghost sm" data-act="owner">${S.owner ? "Lihat sebagai admin demo" : "Lihat sebagai pemilik"}</button></div></header><div class="admin"><aside aria-label="Menu admin">${[["admin", "Ringkasan"], ["admin-event", "Event"], ["admin-peserta", "Peserta"], ["admin-checkin", "Check-in"]].map(([h, t]) => `<a href="#${h}" ${h === now ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</aside><section>${S.owner ? "" : `<p class="note" style="margin-bottom:20px;max-width:none"><b>Hanya lihat.</b> Admin demo tidak bisa mengubah data, dan data peserta disamarkan.</p>`}${body}</section></div>`;
const sold = (e) => e.tickets.reduce((n, t) => n + t.quota - t.left, 0), cap = (e) => e.tickets.reduce((n, t) => n + t.quota, 0);
const lock = (t) => `<button class="btn" ${S.owner ? 'data-act="proto"' : 'aria-disabled="true" data-act="locked"'}>${t}</button>`;
const viewAdmin = () => {
  const all = EVENTS.reduce((n, e) => n + sold(e), 0), money = EVENTS.reduce((n, e) => n + e.tickets.reduce((m, t) => m + (t.quota - t.left) * t.price, 0), 0);
  return admin("admin", `<h1>Ringkasan</h1><div class="kpi"><div><b class="num">${all.toLocaleString("id-ID")}</b>tiket aktif</div><div><b class="num">${rp(money)}</b>pendapatan simulasi</div><div><b class="num">${EVENTS.length}</b>event terbit</div></div><h2 style="margin-bottom:18px">Keterisian event</h2><div class="stack">${[...EVENTS].sort((a, b) => sold(b) / cap(b) - sold(a) / cap(a)).map((e, i) => { const p = Math.round((sold(e) / cap(e)) * 100); return `<div><div class="row between"><b>${e.title}</b><span class="num">${sold(e)} dari ${cap(e)}, ${p}%</span></div><div class="bar" style="margin-top:6px"><i style="width:${p}%;animation-delay:${i * 50}ms"></i></div></div>`; }).join("")}</div>`);
};
const viewAdminEvents = () => admin("admin-event", `<div class="row between" style="margin-bottom:18px"><h1>Event</h1>${lock("Buat event")}</div>${table(["Event", "Jadwal", "Terisi", "Status"], EVENTS.map((e) => [`<a href="#event-${e.slug}">${e.title}</a>`, `${tgl(e.start)}, ${jam(e.start)} ${e.tz}`, `<span class="num">${sold(e)}/${cap(e)}</span>`, `<span class="badge ${e.live ? "ok" : ""}">${e.live ? "Berlangsung" : "Terbit"}</span>`]))}`);
const mask = (n, m) => (S.owner ? [n, m] : [n.split(" ").map((w) => w[0] + "***").join(" "), m[0] + "***@example.com"]);
const viewPeople = () => admin("admin-peserta", `<div class="row between"><h1>Peserta</h1>${lock("Ekspor CSV")}</div><p class="muted" style="margin:8px 0 18px">Senja Bersuara. ${ATTENDEES.filter((a) => a[4]).length} dari ${ATTENDEES.length} peserta contoh sudah hadir.</p>${table(["Nama", "Email", "Kode", "Jenis", "Kehadiran"], ATTENDEES.map(([n, m, c, t, h]) => [...mask(n, m), S.owner ? c : "Disembunyikan", t, h ? `<span class="badge ok">Hadir ${h}</span>` : '<span class="badge">Belum hadir</span>']))}`);
const RES = {
  ok: ["Berhasil", "Berhasil masuk", "Nadia Putri, Reguler", "#147A3D", "M22 50L42 70L78 30"], used: ["Sudah dipakai", "Tiket sudah dipakai", "Sari Wulandari masuk pukul 16.12", "#855600", "M50 26V52L66 64M50 10A40 40 0 1 0 50 90A40 40 0 1 0 50 10"],
  wrong: ["Event salah", "Tiket untuk event lain", "Tiket ini untuk Wayang Kini", "#5B1F4E", "M20 34H76L62 20M80 66H24L38 80"], bad: ["Tidak valid", "QR tidak dikenali", "Minta tiket asli atau ketik kodenya", "#B3123F", "M28 28L72 72M72 28L28 72"],
  net: ["Jaringan putus", "Belum tercatat", "Koneksi terputus. Coba pindai lagi.", "#1B1020", "M50 24V58M50 74V76"],
};
const viewScan = () => admin("admin-checkin", `<h1>Check-in</h1><p class="muted" style="margin:8px 0 22px">Senja Bersuara. Pilih contoh hasil untuk melihat tampilannya.</p>${S.owner ? `<div class="split" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))"><div class="stack"><div class="scan"><div class="fr"></div><div class="ln"></div><p>Arahkan QR ke dalam bingkai</p></div><form id="manual"><label>Kode tiket<input id="kode" autocomplete="off" placeholder="Contoh: P9XK2LMV7D"></label><button class="btn ghost" style="margin-top:10px">Periksa kode</button></form></div><div><div class="filters" style="margin-top:0" role="group" aria-label="Contoh hasil">${Object.entries(RES).map(([k, r]) => `<button data-act="res" data-k="${k}">${r[0]}</button>`).join("")}</div><div id="res" aria-live="assertive">${result("ok")}</div></div></div>` : `<div class="panel stack"><h3>Pemindaian dinonaktifkan</h3><p>Check-in mengubah data, jadi hanya bisa dilakukan pemilik. Di prototipe ini, tekan "Lihat sebagai pemilik" untuk mencobanya.</p></div>`}`);
const result = (k) => { const r = RES[k]; return `<div class="res" style="--k:${r[3]}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${r[4]}" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg><h2>${r[1]}</h2><p style="font-size:1.2rem">${r[2]}</p></div>`; };

const VIEWS = { beranda: viewHome, event: viewEvents, masuk: viewLogin, pesanan: viewOrder, tiket: viewTicket, dashboard: viewDash, "pesanan-saya": viewOrders, admin: viewAdmin, "admin-event": viewAdminEvents, "admin-peserta": viewPeople, "admin-checkin": viewScan, alur: viewFlow, wireframe: viewWire, sistem: viewSystem };
function render(keep) {
  const h = location.hash.slice(1) || "beranda", y = scrollY, focus = document.activeElement?.id;
  hero?.dispose?.(); hero = null; clearInterval(timer); watchers.forEach((w) => w()); watchers = [];
  const ticket = h.match(/^tiket-(\d+)$/);
  app.innerHTML = VIEWS[h] ? VIEWS[h]() : ticket ? viewTicket(+ticket[1]) : h.startsWith("event-") ? viewEvent(ev(h.slice(6))) : h.startsWith("daftar-") ? viewReg(ev(h.slice(7))) : viewHome();
  document.querySelectorAll(".files a").forEach((a) => (a.dataset.f === (["alur", "wireframe", "sistem"].includes(h) ? h : "proto") ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  document.body.classList.toggle("paused", S.paused);
  scrollTo(0, keep ? y : 0);
  if (keep && focus) document.getElementById(focus)?.focus();
  if ($(".hero")) home(); if (h === "sistem") afterSystem(); if ($("#clock")) clock();
}
const go = (fn) => {
  if (!document.startViewTransition || calm.matches) return fn();
  document.startViewTransition(fn).ready.catch(() => {}); // Transisi yang disela transisi baru bukan kesalahan.
};
addEventListener("hashchange", () => { if (location.hash.startsWith("#daftar-")) { const e = ev(location.hash.slice(8)); S.qty = { [Math.max(0, e.tickets.findIndex((t) => t.left))]: 1 }; S.people = []; } go(() => render()); });

function home() {
  const el = $(".hero");
  if (!calm.matches) {
    startHero(el, () => S.paused).then((x) => { if (!x) return; if (!el.isConnected) return x.dispose(); hero = x; $("[data-act=tear]").hidden = false; }).catch((e) => console.warn("3D tidak dimuat, memakai tiket datar.", e));
    const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.replace("wait-rv", "rv"); io.unobserve(x.target); } }), { rootMargin: "100000px 0px -8% 0px" });
    document.querySelectorAll("[data-rv],[data-rvs]>*").forEach((n) => { if (n.getBoundingClientRect().top > innerHeight) { n.classList.add("wait-rv"); io.observe(n); } });
    watchers.push(() => io.disconnect());
    document.querySelectorAll("[data-tilt]").forEach((n) => {
      n.onpointermove = (e) => { if (e.pointerType !== "mouse") return; const r = n.getBoundingClientRect(); n.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 7 + "deg"); n.style.setProperty("--rx", -((e.clientY - r.top) / r.height - 0.5) * 7 + "deg"); };
      n.onpointerleave = () => { n.style.setProperty("--rx", "0deg"); n.style.setProperty("--ry", "0deg"); };
    });
  }
  const pin = $(".pin"), li = [...document.querySelectorAll(".how li")];
  const step = () => { const m = innerHeight * 0.6; let s = 0; li.forEach((n, i) => { if (n.getBoundingClientRect().top < m) s = i; }); pin.dataset.s = s; };
  addEventListener("scroll", step, { passive: true }); step(); watchers.push(() => removeEventListener("scroll", step));
}
function clock() {
  const t = () => { const s = Math.max(0, Math.round((S.order.end - Date.now()) / 1000)); $("#clock").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  t(); timer = setInterval(t, 1000);
}
const issue = (slug, items) => { items.forEach((t) => S.tickets.push({ slug, type: t.type, name: t.name, code: code() })); S.fresh = true; location.hash = "tiket-" + (S.tickets.length - items.length); };
const relist = () => { const l = $("#list"), all = l.dataset.all; l.innerHTML = list(all); if ($("#count")) $("#count").textContent = found(1).length + " event"; document.querySelectorAll("[data-act=cat]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.c === S.cat)); };
const ACT = {
  cat: (b) => { S.cat = b.dataset.c; go(relist); }, clear: () => { S.cat = "Semua"; S.q = ""; if ($("#q")) $("#q").value = ""; go(relist); },
  "demo-c": () => { location.hash = "dashboard"; toast("Masuk sebagai customer demo."); }, "demo-a": () => { S.owner = false; location.hash = "admin"; toast("Masuk sebagai admin demo. Hanya lihat."); },
  tear: (b) => { b.textContent = hero?.tear() ? "Satukan lagi" : "Sobek tiketnya"; },
  pause: (b) => { S.paused = !S.paused; b.setAttribute("aria-pressed", S.paused); b.textContent = S.paused ? "Lanjutkan gerakan" : "Jeda gerakan"; document.body.classList.toggle("paused", S.paused); hero?.kick(); },
  qty: (b) => { keep(); S.qty[b.dataset.i] = (S.qty[b.dataset.i] || 0) + +b.dataset.d; render(true); },
  pay: () => $("#snap").showModal(), close: () => $("#snap").close(),
  paid: () => { $("#snap").close(); if (S.order.done) return; S.order.done = true; issue(S.order.slug, S.order.items); },
  owner: () => { S.owner = !S.owner; render(true); }, locked: () => toast("Admin demo hanya bisa melihat. Tindakan ini khusus pemilik."), proto: () => toast("Layar ini belum dibuat di prototipe."),
  res: (b) => { $("#res").innerHTML = result(b.dataset.k); },
  play: (b) => { const m = MOVES[b.dataset.i]; if (calm.matches) return toast("Gerakan dimatikan oleh pengaturan perangkatmu."); $("#mv" + b.dataset.i).animate(m[2], { duration: m[3], easing: m[4] }); },
};
const keep = () => { document.querySelectorAll("#reg fieldset").forEach((_, i) => (S.people[i] = { n: $("#n" + i).value, e: $("#e" + i).value })); };
document.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b) ACT[b.dataset.act]?.(b); });
document.addEventListener("input", (e) => { if (e.target.id === "q") { S.q = e.target.value; relist(); } if (e.target.closest("#reg")) keep(); });
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "login") return toast("Formulir ini belum terhubung. Pakai tombol demo.");
  if (e.target.id === "manual") { const a = ATTENDEES.find((x) => x[2] === $("#kode").value.trim().toUpperCase()); $("#res").innerHTML = result(!a ? "bad" : a[4] ? "used" : "ok"); $("#res p").textContent = !a ? RES.bad[2] : a[4] ? `${a[0]} masuk pukul ${a[4]}` : `${a[0]}, ${a[3]}`; return; }
  if (e.target.id !== "reg") return;
  const x = ev(location.hash.slice(8)), p = picked(x); let first;
  if (!p.length) { $("#regerr").textContent = "Pilih minimal satu tiket."; return; }
  p.forEach((_, i) => [["n", S.people[i]?.n ?? $("#n" + i).value, (v) => v.trim(), "Isi nama peserta."], ["e", $("#e" + i).value, (v) => /^\S+@\S+\.\S+$/.test(v), "Tulis email lengkap, misalnya sari@example.com."]].forEach(([k, v, ok, msg]) => { const f = $("#" + k + i), bad = !ok(v); f.setAttribute("aria-invalid", bad); f.setAttribute("aria-describedby", "e" + k + i); $("#e" + k + i).textContent = bad ? msg : ""; if (bad) first ||= f; }));
  if (first) return first.focus();
  keep();
  const items = p.map((t, i) => ({ type: t.name, price: t.price, name: S.people[i].n.trim() }));
  if (items.some((t) => t.price)) { S.order = { slug: x.slug, items, end: Date.now() + 36e5, no: "EVT-" + code().slice(0, 8) }; location.hash = "pesanan"; } else issue(x.slug, items);
});
calm.addEventListener("change", () => render(true));
if (location.hash.startsWith("#daftar-") && !Object.keys(S.qty).length) S.qty = { 0: 1 };
render();
