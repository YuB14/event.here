const MINUTE = 60_000;

/** Waktu untuk membayar sejak pesanan dibuat. */
export const PAYMENT_MINUTES = 60;
/** Memberi waktu bagi pembayaran di menit terakhir untuk sampai. */
const GRACE = 5 * MINUTE;

export const paymentDeadline = (createdAt: Date) => new Date(createdAt.getTime() + PAYMENT_MINUTES * MINUTE);

/** Pesanan yang batas waktunya sebelum ini boleh dinyatakan kedaluwarsa. */
export const overdueBefore = (now: Date) => new Date(now.getTime() - GRACE);

/** Arti status Midtrans menurut docs/08. `null` berarti tidak boleh diterapkan. */
export function readStatus({ transaction_status: status, fraud_status: fraud }: { transaction_status: string; fraud_status?: string }) {
  switch (status) {
    case "settlement":
    case "capture":
      return !fraud || fraud === "accept" ? "PAID" : null;
    case "pending":
    case "authorize":
      return "PENDING";
    case "deny":
    case "failure":
      return "FAILED";
    case "expire":
    case "cancel":
      return "EXPIRED";
    case "refund":
      return "REFUNDED";
    default:
      return null;
  }
}
