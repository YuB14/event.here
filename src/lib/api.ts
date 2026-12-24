import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { getEnv } from "./env";
import { AppError } from "./errors";

type Context<P> = { params: Promise<P> };
type Handler<P> = (request: Request, params: P) => Promise<unknown>;

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

/** Cookie ikut terkirim otomatis, jadi permintaan dari situs lain harus ditolak. */
function checkOrigin(request: Request) {
  if (SAFE_METHODS.includes(request.method)) return;
  if (request.headers.get("origin") !== new URL(getEnv().BETTER_AUTH_URL).origin) {
    throw new AppError("FORBIDDEN", "Asal permintaan tidak dikenal.");
  }
}

/**
 * Pembungkus semua route handler: memeriksa asal permintaan dan menyeragamkan
 * jawaban menjadi `{ data }` atau `{ error }`.
 * `fromOutside` hanya untuk webhook, yang membuktikan asalnya dengan tanda tangan.
 */
export function route<P = Record<string, never>>(handler: Handler<P>, status = 200, { fromOutside = false } = {}) {
  return async (request: Request, context: Context<P>) => {
    try {
      if (!fromOutside) checkOrigin(request);
      const data = await handler(request, await context.params);
      if (data instanceof Response) return data;
      if (data === undefined) return new Response(null, { status: 204 });
      return Response.json({ data }, { status, headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
      if (error instanceof AppError) {
        const { code, message, fieldErrors } = error;
        return Response.json({ error: { code, message, fieldErrors } }, { status: error.status });
      }
      // Sinyal internal Next.js, misalnya saat build menandai rute ini dinamis.
      unstable_rethrow(error);
      console.error("Kesalahan API:", error instanceof Error ? error.name : "tidak dikenal");
      return Response.json(
        { error: { code: "INTERNAL_ERROR", message: "Terjadi kesalahan. Coba lagi." } },
        { status: 500 },
      );
    }
  };
}

export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  const body: unknown = await request.json().catch(() => undefined);
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  const { fieldErrors, formErrors } = z.flattenError<unknown>(result.error);
  throw new AppError(
    "VALIDATION_ERROR",
    formErrors.length ? "Isi permintaan harus berupa JSON yang sesuai." : "Periksa lagi isian yang ditandai.",
    fieldErrors,
  );
}
