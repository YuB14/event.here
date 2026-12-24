import { z } from "zod";
import { AppError } from "./errors";

/** ID yang bentuknya salah diperlakukan sebagai data yang tidak ada, bukan kesalahan server. */
export function parseId(id: string) {
  if (!z.guid().safeParse(id).success) throw new AppError("NOT_FOUND", "Data tidak ditemukan.");
  return id;
}
