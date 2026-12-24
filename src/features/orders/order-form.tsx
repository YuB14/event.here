"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import styles from "@/components/tickets/tickets.module.css";
import { buttonClass } from "@/components/ui/button-link";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { formatPrice } from "@/features/events/summary";
import { callApi } from "@/lib/api-client";
import { createOrderSchema, MAX_PER_ORDER } from "./schema";

type TicketOption = { id: string; name: string; description: string; price: number; priceLabel: string; note: string; max: number };
type Person = { name: string; email: string };
type OrderFormProps = { eventId: string; tickets: TicketOption[]; people: Person[] };

const fieldName = (ticketId: string, index: number, part: keyof Person) => `${ticketId}.${index}.${part}`;

export function OrderForm({ eventId, tickets, people }: OrderFormProps) {
  const router = useRouter();
  const available = tickets.filter((ticket) => ticket.max > 0);
  const [wanted, setWanted] = useState<Record<string, number>>(() =>
    available.length === 1 ? { [available[0].id]: 1 } : {},
  );
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  // Kunci yang sama dipakai sampai berhasil, jadi kiriman ulang tidak membuat pesanan kedua.
  const orderKey = useRef<string | null>(null);

  const pending = sending || refreshing;
  // Sisa tiket bisa berkurang setelah halaman dimuat ulang.
  const countOf = (ticket: TicketOption) => Math.min(wanted[ticket.id] ?? 0, ticket.max);
  const total = tickets.reduce((sum, ticket) => sum + countOf(ticket), 0);
  const chosen = tickets.filter((ticket) => countOf(ticket) > 0);
  const cost = chosen.reduce((sum, ticket) => sum + ticket.price * countOf(ticket), 0);
  const isPaid = cost > 0 || available.every((ticket) => ticket.price > 0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const read = (id: string, index: number, part: keyof Person) => values.get(fieldName(id, index, part));
    orderKey.current ??= crypto.randomUUID();
    const input = createOrderSchema.safeParse({
      eventId,
      idempotencyKey: orderKey.current,
      items: chosen.map((ticket) => ({
        ticketTypeId: ticket.id,
        attendees: Array.from({ length: countOf(ticket) }, (_, index) => ({
          name: read(ticket.id, index, "name"),
          email: read(ticket.id, index, "email"),
        })),
      })),
    });
    if (!input.success) {
      const problems: Record<string, string> = {};
      for (const { path, message } of input.error.issues) {
        const [, item, , index, part] = path;
        const ticket = chosen[Number(item)];
        if (ticket && part) problems[fieldName(ticket.id, Number(index), part as keyof Person)] ??= message;
      }
      const [first] = Object.keys(problems);
      setFieldErrors(problems);
      setError(first ? "Periksa lagi isian yang ditandai." : input.error.issues[0].message);
      const target = first && form.elements.namedItem(first);
      if (target instanceof HTMLElement) target.focus();
      return;
    }

    setFieldErrors({});
    setError(null);
    setSending(true);
    const result = await callApi<{ orderNumber: string }>("POST", "/api/orders", input.data);
    setSending(false);
    if (!result.ok) {
      setError(result.error.message);
      // Tampilkan sisa tiket terbaru. Isian peserta tidak hilang.
      startRefresh(() => router.refresh());
      return;
    }
    orderKey.current = null;
    startRefresh(() => {
      router.refresh();
      router.push(`/dashboard/orders/${result.data.orderNumber}`);
    });
  }

  let person = 0;
  return (
    <form method="post" noValidate onSubmit={submit} className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[1fr_320px]">
      <div className="grid gap-10">
        <section aria-labelledby="choose-title">
          <h2 id="choose-title" className="mb-4 text-2xl">
            Pilih tiket
          </h2>
          <ul className="grid gap-3">
            {tickets.map((ticket) => {
              const count = countOf(ticket);
              const change = (step: number) => setWanted({ ...wanted, [ticket.id]: count + step });
              return (
                <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-5">
                  <div className="min-w-0 flex-1 basis-48">
                    <h3 className="text-lg wrap-anywhere">{ticket.name}</h3>
                    {ticket.description && <p className="text-sm">{ticket.description}</p>}
                    <p className="mt-1 font-semibold">{ticket.priceLabel}</p>
                    <p className="text-sm text-muted">{ticket.note}</p>
                  </div>
                  {ticket.max > 0 && (
                    <div className="flex items-center gap-1">
                      <StepButton icon="minus" label={`Kurangi tiket ${ticket.name}`} disabled={pending || count === 0} onClick={() => change(-1)} />
                      <output aria-live="polite" aria-label={`Jumlah tiket ${ticket.name}`} className="w-10 text-center text-lg font-semibold tabular-nums">
                        {count}
                      </output>
                      <StepButton
                        icon="plus"
                        label={`Tambah tiket ${ticket.name}`}
                        disabled={pending || count >= ticket.max || total >= MAX_PER_ORDER}
                        onClick={() => change(1)}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {total > 0 && (
          <section aria-labelledby="people-title">
            <h2 id="people-title" className="text-2xl">
              Data peserta
            </h2>
            <p className="mt-2 mb-5 text-muted">Satu tiket untuk satu orang. Nama ini tampil di tiketnya, dan boleh rekaan.</p>
            {/* Isian yang sedang difokus tidak boleh tertutup baris kuning di bawah layar. */}
            <div className="grid gap-4 [&_input]:scroll-mb-32">
              {chosen.flatMap((ticket) =>
                Array.from({ length: countOf(ticket) }, (_, index) => {
                  const suggestion = people[person++];
                  const field = (part: keyof Person) => ({
                    name: fieldName(ticket.id, index, part),
                    defaultValue: suggestion?.[part],
                    errors: errorsOf(fieldErrors[fieldName(ticket.id, index, part)]),
                    required: true,
                  });
                  return (
                    <fieldset key={`${ticket.id}-${index}`} className="grid gap-4 rounded-card bg-sunken p-5 sm:grid-cols-2">
                      <legend className="sr-only">
                        Peserta {person}, tiket {ticket.name}
                      </legend>
                      <p aria-hidden="true" className="font-semibold sm:col-span-2">
                        Peserta {person}, tiket {ticket.name}
                      </p>
                      <Field label="Nama" maxLength={80} autoComplete="off" {...field("name")} />
                      <Field label="Email" type="email" inputMode="email" autoComplete="off" {...field("email")} />
                    </fieldset>
                  );
                }),
              )}
            </div>
          </section>
        )}
      </div>

      {/* Selalu terlihat: satu baris di bawah layar pada ponsel, tiket di samping pada layar lebar. */}
      <section
        data-brand
        aria-label="Ringkasan"
        className="sticky bottom-3 z-10 rounded-card text-stage max-lg:shadow-[0_6px_24px_rgb(27_16_32/0.28)] lg:top-24 lg:bottom-auto"
      >
        <div className={`${styles.half} ${styles.summaryTop} rounded-t-cover bg-yellow px-6 pt-6 pb-5 max-lg:hidden`}>
          <h2 className="text-2xl">Ringkasan</h2>
          {total === 0 ? (
            <p className="mt-3">Belum ada tiket yang dipilih.</p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {chosen.map((ticket) => (
                <li key={ticket.id} className="flex justify-between gap-4">
                  <span className="min-w-0 wrap-anywhere">
                    {countOf(ticket)} × {ticket.name}
                  </span>
                  <span>{formatPrice(ticket.price * countOf(ticket))}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={`${styles.half} ${styles.summaryBottom} rounded-card bg-yellow p-3 pl-5 lg:rounded-t-none lg:rounded-b-cover lg:p-6`}>
          <div className="gap-4 max-lg:flex max-lg:items-center max-lg:justify-between lg:grid lg:gap-5">
            <p className="lg:flex lg:items-baseline lg:justify-between">
              <span className="block text-sm lg:text-base">Total {total} tiket</span>
              <span className="block font-display text-xl leading-tight font-extrabold lg:text-2xl">{total === 0 && isPaid ? "Rp0" : formatPrice(cost)}</span>
            </p>
            <button type="submit" className={`${buttonClass({ variant: "dark" })} max-lg:min-w-36`} disabled={pending || total === 0}>
              {pending ? "Memproses…" : isPaid ? "Pesan tiket" : "Ambil tiket"}
            </button>
          </div>
          {isPaid && <p className="mt-3 text-sm">Pembayarannya simulasi. Tidak ada uang sungguhan.</p>}
          {error && (
            <p role="alert" className="mt-3 font-semibold">
              {error}
            </p>
          )}
        </div>
      </section>
    </form>
  );
}

const errorsOf = (message?: string) => (message ? [message] : undefined);

type StepButtonProps = { icon: "plus" | "minus"; label: string; disabled: boolean; onClick: () => void };

function StepButton({ icon, label, disabled, onClick }: StepButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 cursor-pointer place-items-center rounded-control border border-control transition-colors enabled:hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon name={icon} />
    </button>
  );
}
