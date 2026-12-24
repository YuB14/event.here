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
