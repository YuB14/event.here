"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { useCloseOnLeave } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Icon, type IconName } from "@/components/ui/icon";
import { formatFull } from "@/features/events/time";
import { callApi } from "@/lib/api-client";
import type { CheckInResult } from "./service";

/** Tanggal menjadi teks saat dikirim sebagai JSON. */
type Answer = Omit<CheckInResult, "checkedInAt"> & { checkedInAt: string | null };
type Outcome = Answer | { result: "FAILED"; message: string };

const looks: Record<Outcome["result"], { title: string; icon: IconName; color: string }> = {
  SUCCESS: { title: "Silakan masuk", icon: "check", color: "bg-[#147a3d] text-white" },
  ALREADY_CHECKED_IN: { title: "Sudah dipakai", icon: "history", color: "bg-yellow text-stage" },
  WRONG_EVENT: { title: "Tiket event lain", icon: "calendar", color: "bg-pink text-stage" },
  VOID: { title: "Tiket batal", icon: "minus", color: "bg-[#b3123f] text-white" },
  INVALID: { title: "Tiket tidak valid", icon: "close", color: "bg-[#b3123f] text-white" },
  FAILED: { title: "Belum tercatat", icon: "alert", color: "bg-stage text-white" },
};

const TIMEOUT = 10_000;
const SCAN_EVERY = 150;
/** QR yang baru diproses diabaikan selama masih di depan kamera. */
const SAME_QR = 3000;
const NEXT_AFTER = 2500;

function cameraProblem(error: unknown) {
  if (!navigator.mediaDevices) return "Browser hanya mengizinkan kamera di alamat HTTPS.";
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return "Izin kamera ditolak. Izinkan kamera di pengaturan browser, lalu coba lagi.";
  if (name === "NotFoundError") return "Kamera tidak ditemukan.";
  if (name === "NotReadableError") return "Kamera sedang dipakai aplikasi lain.";
  return "Kamera tidak bisa dinyalakan.";
}

type ScannerProps = { eventId: string; timezone: string; disabled: boolean };

export function Scanner({ eventId, timezone, disabled }: ScannerProps) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const busy = useRef(false);
  const seen = useRef({ qr: "", at: 0 });
  const nextTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [cameraOn, setCameraOn] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  useCloseOnLeave(dialog);

  async function submit(input: { qr: string } | { code: string }) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    const response = await callApi<Answer>("POST", "/api/admin/check-ins", { eventId, ...input }, TIMEOUT);
    setPending(false);
    if (response.ok) {
      setOutcome(response.data);
    } else {
      const { code, message, fieldErrors } = response.error;
      // Permintaan bisa saja sudah sampai di server, jadi hasilnya jangan ditebak.
      const lost = "Jawaban server tidak diterima. Periksa koneksi, lalu periksa tiket ini sekali lagi.";
      setOutcome({ result: "FAILED", message: code === "NETWORK" ? lost : (fieldErrors?.code?.[0] ?? message) });
    }
    const success = response.ok && response.data.result === "SUCCESS";
    dialog.current?.showModal();
    navigator.vibrate?.(success ? 120 : [120, 80, 120]);
    if (!success) return;
    router.refresh();
    // Antrean berjalan tanpa menyentuh layar. Hasil lain menunggu dibaca petugas.
    if ("qr" in input) nextTimer.current = setTimeout(() => dialog.current?.close(), NEXT_AFTER);
  }

  function closed() {
    clearTimeout(nextTimer.current);
    // Yang gagal terkirim boleh langsung dipindai ulang.
    seen.current = outcome?.result === "FAILED" ? { qr: "", at: 0 } : { ...seen.current, at: Date.now() };
    if (outcome?.result !== "FAILED") form.current?.reset();
    busy.current = false;
  }

  const onQr = useEffectEvent((qr: string) => {
    if (busy.current) return;
    const now = Date.now();
    const isSame = qr === seen.current.qr && now - seen.current.at < SAME_QR;
    seen.current = { qr, at: now };
    if (!isSame) void submit({ qr });
  });

  // Kamera juga mati saat berpindah halaman, karena efek ini ikut dibersihkan.
  useEffect(() => {
    if (!cameraOn) return;
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function start() {
      const { default: jsQR } = await import("jsqr");
      const opened = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      stream = opened;
      const screen = video.current;
      if (stopped || !screen) return opened.getTracks().forEach((track) => track.stop());
      // Misalnya izin dicabut atau kamera diambil aplikasi lain.
      opened.getVideoTracks()[0].onended = () => {
        setCameraOn(false);
        setProblem("Kamera terputus.");
      };
      screen.srcObject = opened;
      await screen.play();

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true })!;
      const scan = () => {
        if (stopped) return;
        // Hanya kotak di tengah yang dibaca, sama dengan yang terlihat di layar.
        const crop = Math.min(screen.videoWidth, screen.videoHeight);
        if (crop > 0 && !busy.current) {
          const side = Math.min(crop, 640);
          if (canvas.width !== side) canvas.width = canvas.height = side;
          context.drawImage(screen, (screen.videoWidth - crop) / 2, (screen.videoHeight - crop) / 2, crop, crop, 0, 0, side, side);
          const found = jsQR(context.getImageData(0, 0, side, side).data, side, side, { inversionAttempts: "dontInvert" });
          if (found?.data) onQr(found.data.slice(0, 5000));
        }
        timer = setTimeout(scan, SCAN_EVERY);
      };
      scan();
    }

    start().catch((error) => {
      if (stopped) return;
      setCameraOn(false);
      setProblem(cameraProblem(error));
    });
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [cameraOn]);

  function toggleCamera() {
    setProblem(null);
    setCameraOn(!cameraOn);
  }

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit({ code: String(new FormData(event.currentTarget).get("code")) });
  }

  const look = outcome && looks[outcome.result];
  const ticket = outcome && outcome.result !== "FAILED" ? outcome.ticket : null;

  return (
    <div className="grid max-w-4xl items-start gap-8 md:grid-cols-2">
      <section aria-labelledby="kamera-title">
        <h2 id="kamera-title" className="mb-4 text-xl">
          Pindai QR
        </h2>
        <div data-brand className="relative grid aspect-square place-items-center overflow-clip rounded-card bg-stage text-white">
          {cameraOn ? (
            <>
              <video ref={video} muted playsInline aria-label="Gambar kamera" className="absolute inset-0 size-full object-cover" />
              <span aria-hidden="true" className="relative size-3/5 rounded-card border-4 border-yellow" />
            </>
          ) : (
            <p className="max-w-[28ch] p-6 text-center">{problem ?? "Nyalakan kamera, lalu arahkan ke QR di tiket peserta."}</p>
          )}
        </div>
        <p aria-live="polite" className="sr-only">
          {problem}
        </p>
        <button
          type="button"
          className={`${buttonClass({ variant: cameraOn ? "outline" : "accent" })} mt-4 w-full`}
          disabled={disabled}
          onClick={toggleCamera}
        >
          {cameraOn ? "Matikan kamera" : "Nyalakan kamera"}
        </button>
      </section>

      <section aria-labelledby="kode-title">
        <h2 id="kode-title" className="mb-4 text-xl">
          Ketik kode
        </h2>
        <form ref={form} method="post" onSubmit={submitCode} className="grid gap-4">
          <Field
            label="Kode tiket"
            name="code"
            required
            maxLength={40}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={disabled}
            hint="Ada di bawah QR peserta. Pakai ini jika QR tidak terbaca."
          />
          <button type="submit" className={buttonClass({ variant: "outline" })} disabled={disabled || pending}>
            {pending ? "Memeriksa…" : "Periksa kode"}
          </button>
        </form>
      </section>

      <dialog
        ref={dialog}
        data-brand
        aria-labelledby="hasil-title"
        onClose={closed}
        className={`m-0 h-dvh max-h-none w-screen max-w-none p-6 ${look?.color ?? ""}`}
      >
        {outcome && look && (
          <div className="mx-auto flex min-h-full max-w-lg flex-col items-center justify-center gap-6 text-center">
            <div role="alert" className="grid justify-items-center gap-3">
              <Icon name={look.icon} className="size-32" />
              <h2 id="hasil-title" className="text-4xl">
                {look.title}
              </h2>
              {outcome.result === "FAILED" && <p className="text-lg">{outcome.message}</p>}
              {ticket && (
                <>
                  <p className="text-2xl font-semibold wrap-anywhere">{ticket.attendeeName}</p>
                  <p className="text-lg wrap-anywhere">
                    {ticket.ticketType}, {ticket.code}
                  </p>
                </>
              )}
              {outcome.result === "WRONG_EVENT" && <p className="text-lg wrap-anywhere">Untuk {ticket?.eventTitle}</p>}
              {outcome.result === "ALREADY_CHECKED_IN" && outcome.checkedInAt && (
                <p className="text-lg">Check-in: {formatFull(new Date(outcome.checkedInAt), timezone)}</p>
              )}
            </div>
            <button type="button" autoFocus className={`${buttonClass({ variant: "outline" })} min-w-56`} onClick={() => dialog.current?.close()}>
              Tiket berikutnya
            </button>
            {outcome.result === "ALREADY_CHECKED_IN" && (
              <Link
                href={`/admin/events/${eventId}/attendees?q=${ticket?.code}`}
                className="inline-flex min-h-11 items-center underline underline-offset-4"
              >
                Lihat di daftar peserta
              </Link>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
