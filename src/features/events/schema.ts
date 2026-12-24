import { z } from "zod";
import { coverPaths } from "./covers";
import { fromLocalInput, zoneNames } from "./time";

const text = (label: string, max: number) =>
  z.string(`Isi ${label}.`).trim().max(max, `Maksimal ${max} karakter.`);
const required = (label: string, max: number) => text(label, max).min(1, `Isi ${label}.`);
const optional = (max: number) =>
  z.string().trim().max(max, `Maksimal ${max} karakter.`).nullish().transform((value) => value || null);
const localTime = (label: string) =>
  z.string(`Isi ${label}.`).regex(/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d$/, `Isi ${label}.`);
const whole = (min: number, max: number, message: string) =>
  z.coerce.number<number | string>(message).int(message).min(min, message).max(max, message);

export const eventSchema = z
  .object({
    title: required("judul", 120),
    summary: text("ringkasan", 200).default(""),
    description: text("deskripsi", 5000).default(""),
    categoryId: z.uuid("Pilih kategori."),
    cover: z.preprocess((value) => value || null, z.enum(coverPaths, "Pilih gambar.").nullable()),
    venueType: z.enum(["OFFLINE", "ONLINE"], "Pilih tempat."),
    venueName: optional(120),
    address: optional(200),
    city: optional(60),
    onlineUrl: optional(500).pipe(z.url({ protocol: /^https$/, error: "Harus diawali https://" }).nullable()),
    startsAt: localTime("waktu mulai"),
    endsAt: localTime("waktu selesai"),
    timezone: z.enum(zoneNames, "Pilih zona waktu."),
  })
  .transform(({ startsAt, endsAt, ...event }) => ({
    ...event,
    startsAt: fromLocalInput(startsAt, event.timezone),
    endsAt: fromLocalInput(endsAt, event.timezone),
  }))
  .refine(({ startsAt, endsAt }) => endsAt > startsAt, {
    path: ["endsAt"],
    error: "Waktu selesai harus setelah waktu mulai.",
  });
export type EventInput = z.output<typeof eventSchema>;

export const eventActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("publish") }),
  z.object({ action: z.literal("unpublish") }),
  z.object({
    action: z.literal("cancel"),
    reason: required("alasan pembatalan", 300),
    confirmTitle: z.string("Ketik judul event."),
  }),
]);
export type EventAction = z.output<typeof eventActionSchema>;

/** Waktu penjualan memakai zona waktu event, jadi baru diubah ke UTC di service. */
export const ticketTypeSchema = z
  .object({
    name: required("nama tiket", 60),
    description: text("keterangan", 200).default(""),
    price: whole(0, 100_000_000, "Isi harga dalam rupiah tanpa titik. Isi 0 untuk gratis."),
    quota: whole(1, 100_000, "Kuota 1 sampai 100.000."),
    maxPerUser: whole(1, 5, "Batas per orang 1 sampai 5."),
    salesStartAt: localTime("awal penjualan"),
    salesEndAt: localTime("akhir penjualan"),
    isActive: z.boolean().default(true),
  })
  .refine(({ salesStartAt, salesEndAt }) => salesEndAt > salesStartAt, {
    path: ["salesEndAt"],
    error: "Akhir penjualan harus setelah awal penjualan.",
  });
export type TicketTypeInput = z.output<typeof ticketTypeSchema>;

export const categorySchema = z.object({ name: required("nama kategori", 40) });

const page = z.coerce.number().int().min(1).max(10_000).catch(1).default(1);
const query = z.string().trim().max(100).catch("").default("");
const day = z.iso.date().optional().catch(undefined);

/** Parameter URL yang tidak valid diabaikan dan memakai nilai bawaan. */
export const publicFilterSchema = z.object({
  q: query,
  category: z.string().max(60).catch("").default(""),
  city: z.string().max(60).catch("").default(""),
  from: day,
  to: day,
  price: z.enum(["free", "paid"]).optional().catch(undefined),
  page,
});
export type PublicFilter = z.output<typeof publicFilterSchema>;

export const adminFilterSchema = z.object({
  q: query,
  status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED"]).optional().catch(undefined),
  page,
});
export type AdminFilter = z.output<typeof adminFilterSchema>;
export const pageSchema = z.object({ page });

type Publishable = {
  title: string;
  coverImageUrl: string | null;
  venueType: "OFFLINE" | "ONLINE";
  venueName: string | null;
  city: string | null;
  onlineUrl: string | null;
  endsAt: Date;
};

/** Syarat terbit (US-09). Kosong berarti siap. */
export function publishProblems(event: Publishable, activeTickets: number, now: Date) {
  const problems: Record<string, string[]> = {};
  if (!event.coverImageUrl) problems.cover = ["Pilih gambar."];
  if (event.venueType === "ONLINE") {
    if (!event.onlineUrl) problems.onlineUrl = ["Isi tautan event online."];
  } else {
    if (!event.venueName) problems.venueName = ["Isi nama tempat."];
    if (!event.city) problems.city = ["Isi kota."];
  }
  if (event.endsAt <= now) problems.endsAt = ["Waktu selesai sudah lewat."];
  if (activeTickets === 0) problems.tickets = ["Tambahkan minimal satu jenis tiket yang aktif."];
  return problems;
}
