"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { Field, FormMessage } from "@/components/ui/field";
import { callApi, leaveTo } from "@/lib/api-client";

export function ProfileForm({ name, email, readOnly }: { name: string; email: string; readOnly: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setSaved(false);
    const result = await callApi("PATCH", "/api/me", values);
    setPending(false);
    setError(result.ok ? null : (result.error.fieldErrors?.name?.[0] ?? result.error.message));
    if (!result.ok) return;
    setSaved(true);
    router.refresh();
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-5">
      <Field label="Nama" name="name" defaultValue={name} autoComplete="name" required maxLength={80} disabled={readOnly} />
      <Field label="Email" type="email" defaultValue={email} disabled hint="Email tidak bisa diubah." />
      <FormMessage error={error} success={saved ? "Nama disimpan." : null} />
      <button type="submit" className={buttonClass()} disabled={pending || readOnly}>
        {pending ? "Menyimpan…" : "Simpan"}
      </button>
      {readOnly && <p className="text-sm text-muted">Profil akun demo tidak bisa diubah.</p>}
    </form>
  );
}

export function DeleteAccount() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    const result = await callApi("DELETE", "/api/me", values);
    if (result.ok) return leaveTo("/");
    setError(result.error.fieldErrors?.password?.[0] ?? result.error.message);
    setPending(false);
  }

  return (
    <details className="mt-10 border-t border-line pt-4">
      <summary className="cursor-pointer py-2.5 font-semibold">Hapus akun</summary>
      <form method="post" onSubmit={submit} className="mt-3 grid gap-5">
        <p className="text-muted">Akun dan semua datanya dihapus permanen. Isi password untuk memastikan.</p>
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <FormMessage error={error} />
        <button type="submit" className={buttonClass({ variant: "danger" })} disabled={pending}>
          {pending ? "Menghapus…" : "Hapus akun saya"}
        </button>
      </form>
    </details>
  );
}
