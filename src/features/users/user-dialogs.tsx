"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { Field, FormMessage, RoleSelect } from "@/components/ui/field";
import { callApi } from "@/lib/api-client";
import { PASSWORD_MAX, PASSWORD_MIN } from "./schema";

type Errors = { message: string; fields?: Record<string, string[]> };
type User = { id: string; name: string; role: "CUSTOMER" | "ADMIN"; isDemo: boolean };

/** Dialog bawaan browser: fokus terkunci di dalam dan Esc menutupnya. */
function useDialogRequest() {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Errors | null>(null);

  async function send(method: string, path: string, body?: unknown) {
    setPending(true);
    setErrors(null);
    const result = await callApi(method, path, body);
    setPending(false);
    if (!result.ok) return setErrors({ message: result.error.message, fields: result.error.fieldErrors });
    ref.current?.close();
    router.refresh();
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

function Dialog({ title, dialogRef, onClose, children }: DialogProps) {
  const id = useId();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={id}
      onClose={onClose}
      className="m-auto w-[min(440px,calc(100%-32px))] rounded-card border border-line bg-surface p-6 text-ink backdrop:bg-black/60"
    >
      <h2 id={id} className="mb-5 text-2xl wrap-anywhere">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

function DialogButtons({ request, label }: { request: RequestState; label: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <button type="submit" className={buttonClass({ size: "small" })} disabled={request.pending}>
        {request.pending ? "Memproses…" : label}
      </button>
      <button
        type="button"
        className={buttonClass({ variant: "outline", size: "small" })}
        onClick={request.close}
      >
        Batal
      </button>
    </div>
  );
}

export function CreateUser({ disabled }: { disabled: boolean }) {
  const [dialogRef, request] = useDialogRequest();
  const { errors } = request;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await request.send("POST", "/api/admin/users", Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <>
      <button type="button" className={buttonClass({ size: "small" })} disabled={disabled} onClick={request.open}>
        Tambah pengguna
      </button>
      <Dialog title="Tambah pengguna" dialogRef={dialogRef} onClose={request.clear}>
        <form method="post" onSubmit={submit} className="grid gap-5">
          <Field label="Nama" name="name" autoComplete="off" required maxLength={80} errors={errors?.fields?.name} />
          <Field label="Email" name="email" type="email" autoComplete="off" required errors={errors?.fields?.email} />
          <Field
            label="Password awal"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN}
            maxLength={PASSWORD_MAX}
            hint={`Minimal ${PASSWORD_MIN} karakter.`}
            errors={errors?.fields?.password}
          />
          <RoleSelect defaultValue="CUSTOMER" />
          <FormMessage error={errors?.fields ? null : errors?.message} />
          <DialogButtons request={request} label="Tambah" />
        </form>
      </Dialog>
    </>
  );
}

export function ManageUser({ user, disabled }: { user: User; disabled: boolean }) {
  const [dialogRef, request] = useDialogRequest();
  const [confirming, setConfirming] = useState(false);
  const path = `/api/admin/users/${encodeURIComponent(user.id)}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await request.send("PUT", path, Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <>
      <button
        type="button"
        className={buttonClass({ variant: "outline", size: "small" })}
        disabled={disabled}
        aria-label={`Kelola ${user.name}`}
        onClick={() => {
          setConfirming(false);
          request.open();
        }}
      >
        Kelola
      </button>
      <Dialog title={user.name} dialogRef={dialogRef} onClose={request.clear}>
        {user.isDemo ? (
          <p>Akun demo tidak bisa diubah, hanya dihapus.</p>
        ) : (
          <form method="post" onSubmit={submit} className="grid gap-5">
            <Field
              label="Nama"
              name="name"
              defaultValue={user.name}
              autoComplete="off"
              required
              maxLength={80}
              errors={request.errors?.fields?.name}
            />
            <RoleSelect defaultValue={user.role} />
            <DialogButtons request={request} label="Simpan" />
          </form>
        )}
        <div className="mt-6 grid gap-3 border-t border-line pt-5">
          <FormMessage error={request.errors?.fields ? null : request.errors?.message} />
          {confirming && <p>Akun ini dan semua datanya akan dihapus permanen.</p>}
          <button
            type="button"
            className={`${buttonClass({ variant: confirming ? "danger" : "outline", size: "small" })} justify-self-start`}
            disabled={request.pending}
            onClick={() => (confirming ? request.send("DELETE", path) : setConfirming(true))}
          >
            {confirming ? "Ya, hapus" : "Hapus pengguna"}
          </button>
        </div>
      </Dialog>
    </>
  );
}
