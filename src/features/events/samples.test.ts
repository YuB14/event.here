import { describe, expect, it } from "vitest";
import { samples, sampleSchedule } from "./samples";
import { DAY, HOUR } from "./time";

describe("jadwal event contoh", () => {
  // Tugas harian berjalan 20.00 UTC, dan di paket Hobby bisa meleset sampai 59 menit.
  it.each([0, 5, 11, 17, 23])("T-64: 60 hari selalu ada event berlangsung dan akan datang (mulai jam %i UTC)", (hour) => {
    const start = Date.UTC(2026, 11, 24, hour);
    const schedule = samples.map((sample) => sampleSchedule(sample, new Date(start), true));
    for (let time = start; time < start + 60 * DAY; time += HOUR) {
      const now = new Date(time);
      if (now.getUTCHours() === 21) {
        schedule.forEach(({ endsAt }, index) => {
          if (endsAt <= now) schedule[index] = sampleSchedule(samples[index], now, false);
        });
      }
      const live = schedule.filter(({ startsAt, endsAt }) => startsAt <= now && now < endsAt).length;
      const upcoming = schedule.filter(({ startsAt }) => startsAt > now).length;
      expect(live, now.toISOString()).toBeGreaterThanOrEqual(1);
      expect(upcoming, now.toISOString()).toBeGreaterThanOrEqual(3);
    }
  });

  it("mencakup gratis, berbayar, hampir habis, habis, dan online", () => {
    const tickets = samples.flatMap((sample) => sample.tickets);
    expect(tickets.some(({ price }) => price === 0)).toBe(true);
    expect(tickets.some(({ price }) => price > 0)).toBe(true);
    expect(tickets.some(({ quota, reserved }) => quota > reserved && quota - reserved < 10)).toBe(true);
    expect(tickets.some(({ quota, reserved }) => quota === reserved)).toBe(true);
    expect(samples.some(({ city }) => city === null)).toBe(true);
  });
});
