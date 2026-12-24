"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { callApi } from "@/lib/api-client";
import { buttonClass } from "./button-link";

type Errors = { message: string; fields?: Record<string, string[]> };

/** Dialog bawaan browser: fokus terkunci di dalam dan Esc menutupnya. */
export function useDialogRequest() {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Errors | null>(null);

  async function send(method: string, path: string, body?: unknown) {
    setPending(true);
    setErrors(null);
    const result = await callApi(method, path, body);
    setPending(false);
    if (!result.ok) {
      setErrors({ message: result.error.message, fields: result.error.fieldErrors });
      return false;
    }
    ref.current?.close();
    router.refresh();
    return true;
  }

  const request = {
    pending,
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
