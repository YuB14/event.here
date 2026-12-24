"use client";

import { useState } from "react";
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
      className="min-h-11 cursor-pointer rounded-lg px-2 sm:px-3 hover:bg-sunken"
    >
      {state === "failed" ? "Gagal keluar, coba lagi" : "Keluar"}
    </button>
  );
}
