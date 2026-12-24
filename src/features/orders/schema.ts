import { z } from "zod";

/** BR-02: berlaku untuk satu pesanan. Batas per orang diatur di tiap jenis tiket. */
export const MAX_PER_ORDER = 5;

const attendee = z.object({
  name: z.string("Isi nama.").trim().min(1, "Isi nama.").max(80, "Nama maksimal 80 karakter."),
  email: z
    .string("Isi email.")
    .trim()
    .toLowerCase()
    .max(254, "Email terlalu panjang.")
    .pipe(z.email("Format email tidak valid.")),
});

/** Jumlah tiket dihitung dari peserta. Harga dari browser tidak dikenal, jadi dibuang. */
export const createOrderSchema = z.object({
  eventId: z.uuid("Event tidak dikenal."),
  idempotencyKey: z.uuid("Muat ulang halaman, lalu coba lagi."),
  items: z
    .array(z.object({ ticketTypeId: z.uuid(), attendees: z.array(attendee).min(1).max(MAX_PER_ORDER) }))
    .min(1, "Pilih minimal satu tiket.")
    .max(MAX_PER_ORDER)
    .refine((items) => items.reduce((sum, item) => sum + item.attendees.length, 0) <= MAX_PER_ORDER, {
      error: `Maksimal ${MAX_PER_ORDER} tiket per pesanan.`,
    })
    .refine((items) => new Set(items.map((item) => item.ticketTypeId)).size === items.length, {
      error: "Jenis tiket yang sama tidak boleh ditulis dua kali.",
    }),
});
export type CreateOrderInput = z.output<typeof createOrderSchema>;

export const orderActionSchema = z.object({ action: z.enum(["cancel", "pay", "sync"]) });
