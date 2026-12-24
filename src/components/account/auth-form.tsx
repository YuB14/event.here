"use client";

import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { Field, FormMessage } from "@/components/ui/field";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/features/users/schema";
import { callAuth, leaveTo } from "@/lib/api-client";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError(null);
    const problem = await callAuth(isNew ? "/sign-up/email" : "/sign-in/email", values);
    if (!problem) return leaveTo(next);
    setError(problem);
    setPending(false);
  }

  return (
    // `post` menjaga password tidak masuk ke alamat jika JavaScript belum siap.
    <form method="post" onSubmit={submit} className="grid gap-5">
      {isNew && <Field label="Nama" name="name" autoComplete="name" required maxLength={80} />}
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={isNew ? "new-password" : "current-password"}
        required
        {...(isNew && {
          minLength: PASSWORD_MIN,
          maxLength: PASSWORD_MAX,
          hint: `Minimal ${PASSWORD_MIN} karakter. Jangan pakai password dari situs lain.`,
        })}
      />
      <FormMessage error={error} />
      <button type="submit" className={buttonClass()} disabled={pending}>
        {pending ? "Memproses…" : isNew ? "Buat akun" : "Masuk"}
      </button>
    </form>
  );
}
