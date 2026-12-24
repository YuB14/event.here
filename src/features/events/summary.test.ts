import { describe, expect, it } from "vitest";
import { publishProblems } from "./schema";
import { eventPhase, summarizeEvent, ticketState } from "./summary";
import { daysFromToday, fromLocalInput, toLocalInput } from "./time";

const now = new Date("2026-12-24T03:00:00Z");
const at = (iso: string) => new Date(iso);
const ticket = {
  price: 95_000,
  quota: 10,
  reservedCount: 4,
  salesStartAt: at("2026-12-01T00:00:00Z"),
  salesEndAt: at("2026-12-30T00:00:00Z"),
  isActive: true,
};
const event = {
  slug: "a",
  title: "A",
  coverImageUrl: "/events/kota.svg",
  coverImageAlt: "",
  category: { name: "Seni" },
  city: "Makassar",
  venueName: "Dermaga",
  venueType: "OFFLINE" as const,
  startsAt: at("2026-12-24T22:00:00Z"),
  endsAt: at("2026-12-25T01:00:00Z"),
  timezone: "Asia/Makassar",
  ticketTypes: [ticket],
};

describe("waktu", () => {
  it("T-52: menampilkan jam menurut zona event, bukan perangkat", () => {
    expect(summarizeEvent(event, now, true).startLabel).toBe("Jum, 25 Des, 06.00 WITA");
  });

  it("isian formulir bolak-balik tanpa bergeser", () => {
    const date = fromLocalInput("2027-01-01T00:30", "Asia/Jayapura");
    expect(date.toISOString()).toBe("2026-12-31T15:30:00.000Z");
    expect(toLocalInput(date, "Asia/Jayapura")).toBe("2027-01-01T00:30");
  });

  it("menghitung hari menurut zona event", () => {
    // 17.30 UTC sudah tanggal 25 di Jakarta.
    expect(daysFromToday(at("2026-12-24T16:30:00Z"), 1, 9, "Asia/Jakarta").toISOString()).toBe("2026-12-25T02:00:00.000Z");
    expect(daysFromToday(at("2026-12-24T17:30:00Z"), 1, 9, "Asia/Jakarta").toISOString()).toBe("2026-12-26T02:00:00.000Z");
  });

  it("T-51: label tepat di batas mulai dan selesai", () => {
    expect(eventPhase(event, new Date(event.startsAt.getTime() - 1))).toBe("UPCOMING");
    expect(eventPhase(event, event.startsAt)).toBe("LIVE");
    expect(eventPhase(event, event.endsAt)).toBe("ENDED");
  });
});

describe("tiket", () => {
  it.each([
    ["AVAILABLE", {}],
    ["SOLD_OUT", { reservedCount: 10 }],
    ["NOT_OPEN", { salesStartAt: at("2026-12-25T00:00:00Z") }],
    ["CLOSED", { salesEndAt: now }],
    ["CLOSED", { isActive: false }],
  ])("%s", (state, change) => {
    expect(ticketState({ ...ticket, ...change }, now)).toBe(state);
  });

  it.each([
    ["Mulai Rp95.000", [ticket, { ...ticket, price: 0, reservedCount: 10 }]],
    ["Gratis", [ticket, { ...ticket, price: 0 }]],
    ["Habis", [{ ...ticket, reservedCount: 10 }]],
    ["Segera dibuka", [{ ...ticket, salesStartAt: at("2026-12-25T00:00:00Z") }]],
    ["Ditutup", []],
  ])("harga kartu: %s", (label, ticketTypes) => {
    expect(summarizeEvent({ ...event, ticketTypes }, now, true).priceLabel).toBe(label);
  });

  it.each([
    ["semua berbayar", [ticket], true],
    ["ada yang gratis", [ticket, { ...ticket, price: 0 }], false],
    ["yang gratis habis", [ticket, { ...ticket, price: 0, reservedCount: 10 }], true],
    ["semua habis", [{ ...ticket, reservedCount: 10 }], false],
  ])("segera hadir, %s", (_, ticketTypes, expected) => {
    expect(summarizeEvent({ ...event, ticketTypes }, now, false).isComingSoon).toBe(expected);
    expect(summarizeEvent({ ...event, ticketTypes }, now, true).isComingSoon).toBe(false);
  });
});

describe("syarat terbit", () => {
  const ready = { ...event, onlineUrl: null };
  it("kosong jika lengkap", () => expect(publishProblems(ready, 1, now)).toEqual({}));
  it("menyebut semua yang kurang", () => {
    const empty = { ...ready, coverImageUrl: null, venueName: null, city: null, endsAt: now };
    expect(Object.keys(publishProblems(empty, 0, now))).toEqual(["cover", "venueName", "city", "endsAt", "tickets"]);
  });
  it("event online butuh tautan, bukan tempat", () => {
    const online = { ...ready, venueType: "ONLINE" as const, venueName: null, city: null };
    expect(Object.keys(publishProblems(online, 1, now))).toEqual(["onlineUrl"]);
  });
});
