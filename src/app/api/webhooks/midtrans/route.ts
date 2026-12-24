import { notificationSchema } from "@/features/payments/schema";
import { receiveNotification } from "@/features/payments/service";
import { readBody, route } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { paymentUnavailable } from "@/lib/midtrans";

/** Dipanggil Midtrans saat status pembayaran berubah. Asalnya dibuktikan dengan tanda tangan. */
export const POST = route(
  async (request) => {
    const notification = await readBody(request, notificationSchema);
    try {
      return await receiveNotification(notification);
    } catch (error) {
      if (error instanceof AppError) throw error;
      // Gangguan sementara dijawab 503, karena Midtrans paling sering mengulang untuk kode itu.
      console.error("Webhook Midtrans:", error instanceof Error ? error.name : "gagal");
      throw paymentUnavailable();
    }
  },
  200,
  { fromOutside: true },
);
