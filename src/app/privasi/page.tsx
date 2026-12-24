import type { Metadata } from "next";
import Link from "next/link";
import { DemoBar } from "@/components/site/demo-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Catatan privasi",
  description: "Data apa yang disimpan Event Here, berapa lama, dan cara menghapusnya.",
};

const stored = [
  { data: "Akun: nama, email, dan password dalam bentuk acak yang tidak bisa dibaca", until: "Sampai akunnya dihapus" },
  { data: "Tiket: nama dan email peserta yang kamu isi, serta waktu masuknya", until: "Sampai akun pemesannya dihapus. Untuk event contoh, sampai event-nya selesai dan dijadwalkan ulang" },
  { data: "Pembayaran simulasi: nomor transaksi, nominal, metode, dan waktunya", until: "Sampai pesanannya dihapus" },
  { data: "Sesi login: alamat IP dan jenis browser", until: "Sampai kamu keluar atau sesinya berakhir" },
  { data: "Pembatas percobaan: alamat IP, agar tidak ada yang menebak password", until: "Sekitar satu sampai dua hari" },
  { data: "Akun customer demo beserta tiketnya", until: "Dihapus otomatis setelah 24 jam, paling lambat di hari berikutnya" },
];

const link = "font-semibold underline underline-offset-4";

export default function PrivacyPage() {
  return (
    <>
      <DemoBar />
      <SiteHeader />
      <main id="konten" className="shell flex-1 py-12 md:py-20">
        <div className="max-w-[70ch]">
          <h1 className="text-[clamp(2.200rem,6vw,4rem)] font-black">Catatan privasi</h1>
          <p className="mt-5 text-lg leading-relaxed">
            Event Here adalah proyek portofolio. Event-nya fiktif dan tidak ada uang sungguhan. Kamu bisa mencoba semuanya dengan akun demo,
            tanpa memberi data apa pun. Kalau membuat akun sendiri, nama dan email rekaan juga boleh.
          </p>

          <h2 className="mt-12 mb-5 text-2xl">Yang disimpan</h2>
          <dl className="divide-y divide-line border-y border-line">
            {stored.map(({ data, until }) => (
              <div key={data} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[1.300fr_1fr]">
                <dt className="font-semibold">{data}</dt>
                <dd className="text-muted">{until}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 leading-relaxed">
            Browser-mu menyimpan satu cookie agar kamu tetap masuk, dan pilihan mode terang atau gelap. Tidak ada iklan atau pelacak
            pengunjung.
          </p>

          <h2 className="mt-12 mb-4 text-2xl">Siapa yang bisa melihat</h2>
          <p className="leading-relaxed">
            Kamu melihat tiket dan pesananmu sendiri. Pemilik situs melihat nama dan email untuk mengelola event. Akun admin demo dipakai
            bersama banyak orang, jadi di sana nama dan email disamarkan. Data tidak dijual atau dibagikan. Vercel, yang menjalankan situs,
            dan penyedia database memprosesnya hanya agar situs ini berjalan. Untuk tiket berbayar, Midtrans menerima nomor
            pesanan, nama tiket, dan nominalnya, tanpa nama atau emailmu. Yang kamu isi di halaman Midtrans diproses oleh Midtrans.
          </p>

          <h2 className="mt-12 mb-4 text-2xl">Menghapus datamu</h2>
          <p className="leading-relaxed">
            Buka <Link href="/dashboard/profile" className={link}>Profil</Link>, lalu pilih Hapus akun. Akun, pesanan, dan tiketmu langsung
            terhapus. Kalau tidak bisa masuk, atau namamu dipakai orang lain di tiketnya, hubungi pemilik situs lewat{" "}
            <a href="https://github.com/YuB14/event.here/issues" className={link}>
              GitHub
            </a>
            . Halaman itu terbuka untuk umum, jadi jangan menulis nama, email, atau kode tiket di sana.
          </p>
          <p className="mt-10 text-sm text-muted">Terakhir diubah 24 Desember 2026.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
