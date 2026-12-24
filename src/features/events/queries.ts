import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { buildSampleEvents } from "./sample-events";

/** Event yang sedang berlangsung dan akan datang, terdekat lebih dulu. */
export async function getPublicEvents() {
  "use cache";
  cacheLife("hours");
  cacheTag("events");

  const events = buildSampleEvents(new Date());
  return {
    live: events.filter((event) => event.isLive),
    upcoming: events.filter((event) => !event.isLive),
  };
}

/** Event yang dipilih sebelum login, dari alamat `/events/<slug>`. */
export async function ticketEvent(path: unknown) {
  if (typeof path !== "string") return undefined;
  const { live, upcoming } = await getPublicEvents();
  return [...live, ...upcoming].find(({ slug }) => path === `/events/${slug}`);
}
