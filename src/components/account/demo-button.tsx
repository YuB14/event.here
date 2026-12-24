"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { callAuth, leaveTo } from "@/lib/api-client";

const roles = {
  customer: { label: "Coba sebagai customer", home: "/dashboard" },
  admin: { label: "Coba sebagai admin", home: "/admin" },
};

type DemoButtonProps = {
  role: keyof typeof roles;
  next?: string;
  variant?: "accent" | "yellow" | "outline";
  size?: "regular" | "small";
};

export function DemoButton({ role, next, variant = "outline", size }: DemoButtonProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { label, home } = roles[role];

  async function start() {
    setPending(true);
    setError(null);
    const problem = await callAuth(`/demo/${role}`);
    if (!problem) return leaveTo(next ?? home);
    setError(problem);
    setPending(false);
  }

  return (
    <div className="grid content-start gap-1.5">
      <button type="button" className={buttonClass({ variant, size })} disabled={pending} onClick={start}>
        {pending ? "Menyiapkan…" : label}
      </button>
      {error && (
        <p role="alert" className="max-w-[28ch] text-sm font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
