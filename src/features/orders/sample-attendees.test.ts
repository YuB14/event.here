import { expect, it } from "vitest";
import { DAY, HOUR } from "@/features/events/time";
import { arrivalTime } from "./sample-attendees";

it.each([0, 1, HOUR, DAY, 3 * DAY + 2 * HOUR])("peserta rekaan datang setelah event mulai dan sebelum sekarang (%i ms)", (elapsed) => {
  const startsAt = new Date("2026-12-24T02:00:00Z");
  const now = new Date(startsAt.getTime() + elapsed);
  for (let i = 0; i < 200; i++) {
    const passed = arrivalTime(startsAt, now).getTime() - startsAt.getTime();
    expect(passed).toBeGreaterThanOrEqual(0);
    expect(passed).toBeLessThanOrEqual(elapsed);
    expect(passed % DAY).toBeLessThanOrEqual(9 * HOUR);
  }
});
