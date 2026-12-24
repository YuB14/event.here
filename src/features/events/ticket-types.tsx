"use client";

import { useState, type FormEvent } from "react";
import styles from "@/components/dashboard/dashboard.module.css";
import { Meter } from "@/components/dashboard/meter";
import { buttonClass } from "@/components/ui/button-link";
import { Dialog, DialogButtons, useDialogRequest } from "@/components/ui/dialog";
import { Field, FormMessage } from "@/components/ui/field";
import { formatPrice } from "./summary";

type Ticket = {
  id: string;
  name: string;
  description: string;
  price: number;
  quota: number;
  reserved: number;
  hasOrders: boolean;
  maxPerUser: number;
  salesStartAt: string;
  salesEndAt: string;
  isActive: boolean;
};
type Sales = Pick<Ticket, "salesStartAt" | "salesEndAt">;
type TicketTypesProps = { eventId: string; tickets: Ticket[]; defaults: Sales; locked: boolean };

export function TicketTypes({ eventId, tickets, defaults, locked }: TicketTypesProps) {
  return (
    <section aria-labelledby="tickets-title">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="tickets-title" className="text-2xl">
          Jenis tiket
        </h2>
        <TicketDialog path={`/api/admin/events/${eventId}/ticket-types`} defaults={defaults} disabled={locked} />
      </div>
      {tickets.length === 0 ? (
        <p className="text-muted">Belum ada tiket. Tambahkan minimal satu agar event bisa terbit.</p>
      ) : (
        <ul className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tickets.map((ticket) => (
            <li
              key={ticket.id}
              className={`${styles.stub} flex flex-col gap-4 bg-sunken px-6 py-5 transition-transform duration-200 motion-safe:hover:-translate-y-1`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg wrap-anywhere">{ticket.name}</h3>
                  <p className="font-semibold">{formatPrice(ticket.price)}</p>
                </div>
                <TicketDialog path={`/api/admin/ticket-types/${ticket.id}`} ticket={ticket} defaults={defaults} disabled={locked} />
              </div>
              <div className="mt-auto">
                <p className="mb-2 flex justify-between text-sm">
                  <span className="tabular-nums">
                    {ticket.reserved} dari {ticket.quota} terpesan
                  </span>
                  {!ticket.isActive && <span className="font-semibold text-warning">Nonaktif</span>}
                </p>
                <Meter value={ticket.reserved} max={ticket.quota} label={`Tiket ${ticket.name} terpesan`} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TicketDialog({ path, ticket, defaults, disabled }: { path: string; ticket?: Ticket; defaults: Sales; disabled: boolean }) {
  const [ref, request] = useDialogRequest();
  const [confirming, setConfirming] = useState(false);
  const fields = request.errors?.fields;
  const title = ticket ? "Ubah tiket" : "Tambah tiket";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { isActive, ...values } = Object.fromEntries(new FormData(form));
    const saved = await request.send(ticket ? "PUT" : "POST", path, { ...values, isActive: isActive === "on" });
    if (saved && !ticket) form.reset();
  }

  return (
    <>
      <button
        type="button"
        className={buttonClass({ size: "small", variant: ticket ? "outline" : "accent" })}
        disabled={disabled}
        aria-label={ticket && `Ubah tiket ${ticket.name}`}
        onClick={() => {
          setConfirming(false);
          request.open();
        }}
      >
        {ticket ? "Ubah" : title}
      </button>
      <Dialog title={title} dialogRef={ref} onClose={request.clear}>
        <form method="post" onSubmit={submit} className="grid gap-5">
          <Field label="Nama" name="name" defaultValue={ticket?.name} placeholder="Contoh: Reguler" maxLength={60} required errors={fields?.name} />
          <Field label="Keterangan" name="description" defaultValue={ticket?.description} maxLength={200} errors={fields?.description} />
          <Field label="Harga (rupiah)" name="price" type="number" inputMode="numeric" min={0} step={1} defaultValue={ticket?.price ?? 0} required hint="Isi 0 untuk gratis." errors={fields?.price} />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Kuota" name="quota" type="number" inputMode="numeric" min={1} step={1} defaultValue={ticket?.quota ?? 100} required errors={fields?.quota} />
            <Field label="Maks. per orang" name="maxPerUser" type="number" inputMode="numeric" min={1} max={5} step={1} defaultValue={ticket?.maxPerUser ?? 5} required errors={fields?.maxPerUser} />
          </div>
          <Field label="Penjualan dibuka" name="salesStartAt" type="datetime-local" defaultValue={(ticket ?? defaults).salesStartAt} required errors={fields?.salesStartAt} />
          <Field label="Penjualan ditutup" name="salesEndAt" type="datetime-local" defaultValue={(ticket ?? defaults).salesEndAt} required errors={fields?.salesEndAt} />
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" name="isActive" defaultChecked={ticket?.isActive ?? true} className="size-5 accent-accent" />
            Aktif dijual
          </label>
          <FormMessage error={fields ? null : request.errors?.message} />
          <DialogButtons request={request} label={ticket ? "Simpan" : "Tambah"} />
        </form>
        {ticket && ticket.reserved === 0 && !ticket.hasOrders && (
          <div className="mt-6 border-t border-line pt-5">
            <button
              type="button"
              className={buttonClass({ variant: confirming ? "danger" : "outline", size: "small" })}
              disabled={request.pending}
              onClick={() => (confirming ? request.send("DELETE", path) : setConfirming(true))}
            >
              {confirming ? "Ya, hapus tiket ini" : "Hapus tiket"}
            </button>
          </div>
        )}
      </Dialog>
    </>
  );
}
