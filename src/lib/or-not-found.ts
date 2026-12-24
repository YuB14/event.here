import "server-only";
import { notFound } from "next/navigation";
import { AppError } from "./errors";

/** Untuk halaman: data yang tidak ada, atau milik orang lain, menampilkan halaman 404. */
export function orNotFound(error: unknown): never {
  if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
  throw error;
}
