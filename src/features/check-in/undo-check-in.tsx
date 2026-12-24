"use client";

import type { FormEvent } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { Dialog, DialogButtons, useDialogRequest } from "@/components/ui/dialog";
import { Field, FormMessage } from "@/components/ui/field";

export function UndoCheckIn({ ticketId, name, disabled }: { ticketId: string; name: string; disabled: boolean }) {
  const [ref, request] = useDialogRequest();
  const { errors } = request;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get("reason");
    await request.send("PATCH", `/api/admin/tickets/${ticketId}`, { action: "undo-check-in", reason });
  }

  return (
    <>
      <button
        type="button"
        className={`${buttonClass({ variant: "outline", size: "small" })} max-md:mt-2 max-md:justify-self-start`}
        aria-label={`Batalkan check-in ${name}`}
        disabled={disabled}
        onClick={request.open}
      >
        Batalkan
      </button>
      <Dialog title="Batalkan check-in" dialogRef={ref} onClose={request.clear}>
        <form method="post" onSubmit={submit} className="grid gap-5">
          <p className="wrap-anywhere">Tiket {name} bisa dipakai masuk lagi. Tindakan dan alasannya tercatat di riwayat.</p>
          <Field label="Alasan" name="reason" required maxLength={200} autoComplete="off" errors={errors?.fields?.reason} />
          <FormMessage error={errors?.fields ? null : errors?.message} />
          <DialogButtons request={request} label="Batalkan check-in" danger back="Kembali" />
        </form>
      </Dialog>
    </>
  );
}
