"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { callAuth, leaveTo } from "@/lib/api-client";

export function SignOutButton() {
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");

  async function signOut() {
    setState("pending");
    if (await callAuth("/sign-out")) return setState("failed");
    leaveTo("/");
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={state === "pending"}
      className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left hover:bg-sunken"
    >
      <Icon name="exit" />
      {state === "failed" ? "Gagal keluar, coba lagi" : "Keluar"}
    </button>
  );
}
