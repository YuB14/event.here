import { describe, expect, it } from "vitest";
import { buildSampleEvents } from "./sample-events";

const find = (now: string, slug: string) => {
  const event = buildSampleEvents(new Date(now)).find((item) => item.slug === slug);
  if (!event) throw new Error(`Event ${slug} tidak ada`);
  return event;
};

describe("buildSampleEvents", () => {
  it("selalu punya 6 event berlangsung dan 6 akan datang, jam berapa pun", () => {
    for (let hour = 0; hour < 24; hour++) {
      const events = buildSampleEvents(new Date(Date.UTC(2026, 11, 31, hour)));
      expect(events.filter((event) => event.isLive)).toHaveLength(6);
      expect(events.filter((event) => !event.isLive)).toHaveLength(6);
    }
  });

  it("menghitung hari menurut zona waktu event, bukan server", () => {
    // 17.30 UTC sudah tanggal 25 di Jakarta.
    expect(find("2026-12-24T16:30:00Z", "senja-bersuara").startsAt).toBe("2026-12-27T09:00:00.000Z");
    expect(find("2026-12-24T17:30:00Z", "senja-bersuara").startsAt).toBe("2026-12-28T09:00:00.000Z");
    expect(find("2026-12-24T03:00:00Z", "keramik-pemula").startLabel).toContain("10.00 WITA");
  });

  it("mengabaikan jenis tiket yang habis saat menentukan harga", () => {
    expect(find("2026-12-24T03:00:00Z", "lari-danau").priceLabel).toBe("Mulai Rp95.000");
    expect(find("2026-12-24T03:00:00Z", "cahaya-kota").priceLabel).toBe("Gratis");
  });

  it("mengurutkan event dari yang paling awal", () => {
    const starts = buildSampleEvents(new Date("2026-12-24T03:00:00Z")).map((event) => event.startsAt);
    expect(starts).toEqual([...starts].sort());
  });
});
