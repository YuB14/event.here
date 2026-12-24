"use client";

import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { Dialog, DialogButtons, useDialogRequest } from "@/components/ui/dialog";
import { Field, FormMessage, RoleSelect } from "@/components/ui/field";
import { PASSWORD_MAX, PASSWORD_MIN } from "./schema";

type User = { id: string; name: string; role: "CUSTOMER" | "ADMIN"; isDemo: boolean };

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
