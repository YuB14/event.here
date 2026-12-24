import { z } from "zod";

/** Kode boleh diketik dengan huruf kecil, spasi, atau tanda hubung. */
export const normalizeCode = (code: string) => code.replace(/[\s-]/g, "").toUpperCase();

export const checkInSchema = z
  .object({
    eventId: z.uuid("Event tidak dikenal."),
    // QR apa pun bisa terpindai, jadi yang bukan tiket dijawab "tidak valid", bukan kesalahan isian.
    qr: z.string().min(1).max(5000).optional(),
    code: z.string().max(40, "Kode terlalu panjang.").transform(normalizeCode).pipe(z.string().min(1, "Isi kode tiket.")).optional(),
  })
  .refine(({ qr, code }) => (qr === undefined) !== (code === undefined), { path: ["code"], error: "Kirim QR atau kode tiket." });
export type CheckInInput = z.output<typeof checkInSchema>;

export const ticketActionSchema = z.object({
  action: z.literal("undo-check-in"),
  reason: z.string("Isi alasan.").trim().min(1, "Isi alasan.").max(200, "Maksimal 200 karakter."),
});

/** Parameter URL yang tidak valid diabaikan dan memakai nilai bawaan. */
export const attendeeFilterSchema = z.object({
  q: z.string().trim().max(100).catch("").default(""),
  attendance: z.enum(["in", "out", "void"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1).default(1),
});
export type AttendeeFilter = z.output<typeof attendeeFilterSchema>;
