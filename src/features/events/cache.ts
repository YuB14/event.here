import "server-only";
import { revalidateTag } from "next/cache";

export const EVENTS_TAG = "events";

/** Halaman publik langsung memakai data baru setelah admin mengubah sesuatu. */
export const expireEvents = () => revalidateTag(EVENTS_TAG, { expire: 0 });
