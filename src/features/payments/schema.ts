import { z } from "zod";

const text = z.string().max(200);

/** Hanya kolom yang dipakai. Data lain, misalnya nomor kartu yang disamarkan, tidak ikut disimpan. */
export const notificationSchema = z.object({
  order_id: text,
  status_code: text,
  gross_amount: text,
  signature_key: text,
  transaction_status: text,
  transaction_id: text.optional(),
  payment_type: text.optional(),
  fraud_status: text.optional(),
});
export type MidtransNotification = z.output<typeof notificationSchema>;
