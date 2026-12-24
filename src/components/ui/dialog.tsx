"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode, type RefObject } from "react";
import { callApi } from "@/lib/api-client";
import { buttonClass } from "./button-link";

type Errors = { message: string; fields?: Record<string, string[]> };

/**
 * Halaman yang ditinggalkan tetap ada di DOM, dan dialognya yang masih terbuka akan mengunci
 * halaman berikutnya. Jadi dialog ditutup saat halamannya disembunyikan.
 */
export function useCloseOnLeave(ref: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current;
    return () => dialog?.close();
  }, [ref]);
}

/** Dialog bawaan browser: fokus terkunci di dalam dan Esc menutupnya. */
export function useDialogRequest() {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [errors, setErrors] = useState<Errors | null>(null);
  const finish = useRef<(() => void) | null>(null);

  // Dialog baru ditutup setelah data baru tampil, agar tidak ada jeda dengan data lama.
  useEffect(() => {
    if (refreshing || !finish.current) return;
    ref.current?.close();
    finish.current();
    finish.current = null;
  }, [refreshing]);

  /** Selesai setelah halaman memuat data baru, atau berpindah ke `goTo`. */
  async function send(method: string, path: string, body?: unknown, goTo?: string) {
    setSending(true);
    setErrors(null);
    const result = await callApi(method, path, body);
    setSending(false);
    if (!result.ok) {
      setErrors({ message: result.error.message, fields: result.error.fieldErrors });
      return false;
    }
    return new Promise<boolean>((resolve) => {
      finish.current = () => resolve(true);
      startRefresh(() => {
        router.refresh();
        if (goTo) router.push(goTo);
      });
    });
  }

  const request = {
    pending: sending || refreshing,
    errors,
    send,
    open: () => ref.current?.showModal(),
    close: () => ref.current?.close(),
    clear: () => setErrors(null),
  };
  return [ref, request] as const;
}

type RequestState = ReturnType<typeof useDialogRequest>[1];
type DialogProps = {
  title: string;
  dialogRef: RefObject<HTMLDialogElement | null>;
  onClose: () => void;
  children: ReactNode;
};

export function Dialog({ title, dialogRef, onClose, children }: DialogProps) {
  const id = useId();
  useCloseOnLeave(dialogRef);
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={id}
      onClose={onClose}
      className="m-auto w-[min(440px,calc(100%-32px))] rounded-card border border-line bg-surface p-6 text-ink transition-[opacity,scale,display,overlay] transition-discrete duration-200 backdrop:bg-black/60 not-open:scale-95 not-open:opacity-0 starting:open:scale-95 starting:open:opacity-0"
    >
      <h2 id={id} className="mb-5 text-2xl wrap-anywhere">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

type DialogButtonsProps = { request: RequestState; label: string; danger?: boolean; back?: string };

export function DialogButtons({ request, label, danger = false, back = "Batal" }: DialogButtonsProps) {
  return (
    <div className="flex flex-wrap gap-3">
      <button type="submit" className={buttonClass({ size: "small", variant: danger ? "danger" : "accent" })} disabled={request.pending}>
        {request.pending ? "Memproses…" : label}
      </button>
      <button
        type="button"
        className={buttonClass({ variant: "outline", size: "small" })}
        onClick={request.close}
      >
        {back}
      </button>
    </div>
  );
}
