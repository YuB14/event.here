"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { ButtonLink, buttonClass } from "@/components/ui/button-link";
import { Dialog, DialogButtons, useDialogRequest } from "@/components/ui/dialog";
import { Field, FormMessage, TextArea } from "@/components/ui/field";
import { callApi } from "@/lib/api-client";

type StatusProps = {
  event: { id: string; title: string; status: "DRAFT" | "PUBLISHED" | "CANCELLED"; hasReserved: boolean; hasOrders: boolean };
  ready: boolean;
  disabled: boolean;
};

export function EventStatusActions({ event, ready, disabled }: StatusProps) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const pending = sending || refreshing;
  const [error, setError] = useState<string | null>(null);
  const [cancelRef, cancelRequest] = useDialogRequest();
  const [deleteRef, deleteRequest] = useDialogRequest();
  const path = `/api/admin/events/${event.id}`;
  const small = { size: "small", variant: "outline" } as const;

  async function change(action: "publish" | "unpublish") {
    setSending(true);
    const result = await callApi("PATCH", path, { action });
    setSending(false);
    setError(result.ok ? null : result.error.message);
    startRefresh(() => router.refresh());
  }

  async function cancel(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    const values = Object.fromEntries(new FormData(submitEvent.currentTarget));
    await cancelRequest.send("PATCH", path, { action: "cancel", ...values });
  }

  async function remove(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    await deleteRequest.send("DELETE", path, undefined, "/admin/events");
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-3">
        <ButtonLink href={`/admin/events/${event.id}/preview`} {...small}>
          Pratinjau
        </ButtonLink>
        {event.status === "DRAFT" && (
          <button type="button" className={buttonClass({ size: "small" })} disabled={disabled || pending || !ready} onClick={() => change("publish")}>
            {pending ? "Menerbitkan…" : "Terbitkan"}
          </button>
        )}
        {event.status === "PUBLISHED" && (
          <>
            {!event.hasReserved && (
              <button type="button" className={buttonClass(small)} disabled={disabled || pending} onClick={() => change("unpublish")}>
                Tarik ke draf
              </button>
            )}
            <button type="button" className={buttonClass(small)} disabled={disabled} onClick={cancelRequest.open}>
              Batalkan event
            </button>
          </>
        )}
        {!event.hasReserved && !event.hasOrders && (
          <button type="button" className={buttonClass(small)} disabled={disabled} onClick={deleteRequest.open}>
            Hapus
          </button>
        )}
      </div>
      <div aria-live="polite" className="empty:-mt-3">{error && <p className="max-w-[50ch] font-medium text-danger">{error}</p>}</div>

      <Dialog title="Batalkan event" dialogRef={cancelRef} onClose={cancelRequest.clear}>
        <form method="post" onSubmit={cancel} className="grid gap-5">
          <p>Event tetap bisa dibuka lewat tautannya dengan keterangan batal. Ini tidak bisa dikembalikan.</p>
          <TextArea label="Alasan" name="reason" rows={3} maxLength={300} required errors={cancelRequest.errors?.fields?.reason} />
          <Field
            label={`Ketik "${event.title}" untuk memastikan`}
            name="confirmTitle"
            autoComplete="off"
            required
            errors={cancelRequest.errors?.fields?.confirmTitle}
          />
          <FormMessage error={cancelRequest.errors?.fields ? null : cancelRequest.errors?.message} />
          <DialogButtons request={cancelRequest} label="Batalkan event" danger back="Kembali" />
        </form>
      </Dialog>
      <Dialog title="Hapus event" dialogRef={deleteRef} onClose={deleteRequest.clear}>
        <form method="post" onSubmit={remove} className="grid gap-5">
          <p>
            <strong>{event.title}</strong> beserta jenis tiketnya akan dihapus permanen.
          </p>
          <FormMessage error={deleteRequest.errors?.message} />
          <DialogButtons request={deleteRequest} label="Hapus event" danger back="Kembali" />
        </form>
      </Dialog>
    </div>
  );
}
