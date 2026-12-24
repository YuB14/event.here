"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import { EventCard } from "@/components/events/event-card";
import { buttonClass } from "@/components/ui/button-link";
import { Field, FormMessage, Select, TextArea } from "@/components/ui/field";
import { callApi } from "@/lib/api-client";
import { coverPaths, covers, type Cover } from "./covers";
import { summarizeEvent } from "./summary";
import { fromLocalInput, zoneNames, zones } from "./time";

export type EventFormValues = {
  title: string;
  summary: string;
  description: string;
  categoryId: string;
  cover: string;
  venueType: "OFFLINE" | "ONLINE";
  venueName: string;
  address: string;
  city: string;
  onlineUrl: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
};

type EventFormProps = {
  eventId?: string;
  initial: EventFormValues;
  categories: { id: string; name: string }[];
  /** Waktu dari server, agar pratinjau sama di server dan browser. */
  now: number;
  locked?: boolean;
};

const noSubscription = () => () => {};

export function EventForm({ eventId, initial, categories, now, locked = false }: EventFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<{ error?: string; success?: string }>({});
  const [pending, setPending] = useState(false);
  // Isian baru dibuka setelah JavaScript siap. Ketikan sebelum itu tidak akan tersimpan.
  const ready = useSyncExternalStore(noSubscription, () => true, () => false);
  const isOnline = values.venueType === "ONLINE";

  const bind = (name: keyof EventFormValues) => ({
    name,
    value: values[name],
    errors: errors[name],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setValues((current) => ({ ...current, [name]: event.target.value })),
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setMessage({});
    const result = await callApi<{ id: string }>(
      eventId ? "PUT" : "POST",
      eventId ? `/api/admin/events/${eventId}` : "/api/admin/events",
      values,
    );
    setPending(false);
    if (!result.ok) {
      const fields = result.error.fieldErrors ?? {};
      setErrors(fields);
      setMessage({ error: result.error.message });
      const first = Object.keys(fields).find((name) => form.elements.namedItem(name));
      const element = first && form.elements.namedItem(first);
      if (element instanceof HTMLElement) element.focus();
      return;
    }
    setErrors({});
    if (!eventId) return router.push(`/admin/events/${result.data.id}`);
    setMessage({ success: "Perubahan disimpan." });
    router.refresh();
  }

  return (
    <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-[1fr_300px]">
      <form method="post" onSubmit={submit} noValidate>
        <fieldset disabled={locked || !ready} className="grid gap-6">
          <Field label="Judul" {...bind("title")} maxLength={120} required />
          <div className="grid gap-6 sm:grid-cols-2">
            <Select label="Kategori" {...bind("categoryId")}>
              {categories.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
            <Select label="Zona waktu" {...bind("timezone")}>
              {zoneNames.map((name) => (
                <option key={name} value={name}>
                  {zones[name].label}
                </option>
              ))}
            </Select>
            <Field label="Mulai" type="datetime-local" {...bind("startsAt")} required />
            <Field label="Selesai" type="datetime-local" {...bind("endsAt")} required />
          </div>

          <CoverPicker
            value={values.cover}
            errors={errors.cover}
            onChange={(cover) => setValues((current) => ({ ...current, cover }))}
          />

          <Select label="Tempat" {...bind("venueType")}>
            <option value="OFFLINE">Di lokasi</option>
            <option value="ONLINE">Online</option>
          </Select>
          {isOnline ? (
            <Field label="Tautan event" type="url" {...bind("onlineUrl")} hint="Hanya terlihat oleh pemilik tiket." />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="Nama tempat" {...bind("venueName")} maxLength={120} />
              <Field label="Kota" {...bind("city")} maxLength={60} />
              <div className="sm:col-span-2">
                <Field label="Alamat" {...bind("address")} maxLength={200} />
              </div>
            </div>
          )}

          <Field label="Ringkasan" {...bind("summary")} maxLength={200} hint="Satu kalimat di bawah judul." />
          <TextArea label="Deskripsi" {...bind("description")} rows={7} maxLength={5000} hint="Pisahkan paragraf dengan baris kosong." />
          <FormMessage error={message.error} success={message.success} />
          {!locked && (
            <button type="submit" className={`${buttonClass()} justify-self-start`} disabled={pending}>
              {pending ? "Menyimpan…" : eventId ? "Simpan perubahan" : "Simpan sebagai draf"}
            </button>
          )}
        </fieldset>
      </form>

      <aside aria-label="Pratinjau kartu" className="lg:sticky lg:top-24">
        <p className="mb-3 font-semibold">Pratinjau kartu</p>
        <CardPreview values={values} categories={categories} now={now} />
      </aside>
    </div>
  );
}

function CardPreview({ values, categories, now }: Pick<EventFormProps, "categories" | "now"> & { values: EventFormValues }) {
  const startsAt = fromLocalInput(values.startsAt, values.timezone);
  const endsAt = fromLocalInput(values.endsAt, values.timezone);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    return <p className="text-muted">Isi jadwal untuk melihat pratinjau.</p>;
  }
  const event = summarizeEvent(
    {
      ...values,
      slug: "pratinjau",
      title: values.title || "Judul event",
      coverImageUrl: values.cover || null,
      coverImageAlt: "",
      category: { name: categories.find(({ id }) => id === values.categoryId)?.name ?? "" },
      startsAt,
      endsAt,
      ticketTypes: [],
    },
    new Date(now),
    true,
  );
  return (
    <div inert className="rounded-cover border border-line bg-surface p-4">
      <EventCard event={{ ...event, priceLabel: "Harga ikut tiket" }} />
    </div>
  );
}

type CoverPickerProps = { value: string; errors?: string[]; onChange: (cover: Cover) => void };

function CoverPicker({ value, errors, onChange }: CoverPickerProps) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Gambar</legend>
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {coverPaths.map((path) => (
          <label
            key={path}
            className="relative aspect-video cursor-pointer overflow-clip rounded-lg outline-offset-2 transition-[scale,opacity] duration-200 has-checked:outline-3 has-checked:outline-accent has-focus-visible:outline-3 has-focus-visible:outline-ink has-disabled:cursor-not-allowed has-disabled:opacity-60 motion-safe:hover:scale-104"
          >
            <input
              type="radio"
              name="cover"
              value={path}
              checked={value === path}
              onChange={() => onChange(path)}
              className="absolute inset-0 z-1 cursor-pointer opacity-0"
            />
            <Image src={path} alt={covers[path]} fill className="object-cover" />
          </label>
        ))}
      </div>
      {errors && <p className="mt-2 text-sm font-medium text-danger">{errors[0]}</p>}
    </fieldset>
  );
}
