"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { FormMessage } from "@/components/ui/field";
import { callApi, leaveTo } from "@/lib/api-client";

const MINUTE = 60_000;
const SIMULATOR = "https://simulator.sandbox.midtrans.com/";

type PayOrderProps = {
  orderNumber: string;
  total: string;
  deadline: number;
  deadlineLabel: string;
  /** Waktu server, supaya tampilan pertama sama di server dan browser. */
  now: number;
  /** Customer baru kembali dari halaman Midtrans. */
  isBack: boolean;
};

export function PayOrder({ orderNumber, total, deadline, deadlineLabel, now, isBack }: PayOrderProps) {
  const router = useRouter();
  const [current, setCurrent] = useState(now);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const path = `/api/orders/${orderNumber}`;
  const isLate = current >= deadline;
  const minutes = Math.ceil((deadline - current) / MINUTE);

  // Status ditanyakan ke server kita, yang meneruskannya ke Midtrans. Jadi webhook yang hilang tidak masalah.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    async function check() {
      if (document.visibilityState === "visible") {
        setCurrent(Date.now());
        const result = await callApi<{ status: string }>("PATCH", path, { action: "sync" });
        if (stopped) return;
        if (result.ok && result.data.status !== "PENDING_PAYMENT") {
          startTransition(() => router.refresh());
          return;
        }
      }
      timer = setTimeout(check, isBack ? 4_000 : 15_000);
    }
    check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [path, isBack, router]);

  async function pay() {
    setSending(true);
    setError(null);
    const result = await callApi<{ paymentUrl: string }>("PATCH", path, { action: "pay" });
    if (result.ok) {
      leaveTo(result.data.paymentUrl);
      return;
    }
    setSending(false);
    setError(result.error.message);
  }

  // Tombol harus aktif lagi jika customer menekan Kembali dari halaman Midtrans.
  useEffect(() => {
    const reset = () => setSending(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  if (isLate) {
    return (
      <section aria-labelledby="pay-title" className="max-w-[60ch]">
        <h2 id="pay-title" className="mb-3 text-2xl">
          Waktu membayar habis
        </h2>
        <p role="status">Kami memastikan dulu tidak ada pembayaran yang baru masuk. Setelah itu pesanan ini ditutup otomatis.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="pay-title" className="grid max-w-[60ch] gap-5 rounded-card border border-line bg-surface p-6">
      <div>
        <h2 id="pay-title" className="text-2xl">
          {isBack ? "Menunggu konfirmasi" : "Selesaikan pembayaran"}
        </h2>
        <p role={isBack ? "status" : undefined} className="mt-2">
          {isBack
            ? "Kami sedang memeriksa pembayaranmu. Begitu Midtrans memastikannya, tiketmu muncul di sini tanpa perlu memuat ulang."
            : `Bayar sebelum ${deadlineLabel}. Sisa waktu ${minutes} menit.`}
        </p>
      </div>
      <p>
        <strong>Ini simulasi. Jangan mengirim uang sungguhan.</strong> Pilih metode apa saja di halaman Midtrans, lalu bayar lewat{" "}
        <a href={SIMULATOR} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
          simulator Midtrans
        </a>
        .
      </p>
      <FormMessage error={error} />
      <div>
        <button type="button" className={buttonClass({ variant: isBack ? "outline" : "accent" })} disabled={sending} onClick={pay}>
          {sending ? "Membuka Midtrans…" : isBack ? "Buka lagi halaman bayar" : `Bayar ${total}`}
        </button>
      </div>
    </section>
  );
}
