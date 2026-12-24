import { describe, expect, it } from "vitest";
import { createOrderSchema } from "./schema";

const id = "0b0e6a0e-6f0e-4a53-9d6b-0f3f4f1f7a11";
const other = "a3a5b8de-7f0c-4a1c-9c55-1c6a1b0f2d44";
const people = (count: number) => Array.from({ length: count }, () => ({ name: " Sari ", email: " Sari@Example.com " }));
const parse = (items: unknown[]) => createOrderSchema.safeParse({ eventId: id, idempotencyKey: id, items });

describe("createOrderSchema", () => {
  it("merapikan peserta dan membuang harga dari browser (T-06)", () => {
    const result = parse([{ ticketTypeId: id, price: 1, attendees: people(1) }]);
    expect(result.data?.items).toEqual([{ ticketTypeId: id, attendees: [{ name: "Sari", email: "sari@example.com" }] }]);
  });

  it.each([
    ["kosong", []],
    ["tanpa peserta", [{ ticketTypeId: id, attendees: [] }]],
    ["lebih dari 5 tiket", [{ ticketTypeId: id, attendees: people(3) }, { ticketTypeId: other, attendees: people(3) }]],
    ["jenis tiket ganda", [{ ticketTypeId: id, attendees: people(1) }, { ticketTypeId: id, attendees: people(1) }]],
    ["email salah", [{ ticketTypeId: id, attendees: [{ name: "Sari", email: "sari" }] }]],
    ["nama kosong", [{ ticketTypeId: id, attendees: [{ name: " ", email: "sari@example.com" }] }]],
  ])("menolak pesanan %s", (_, items) => expect(parse(items).success).toBe(false));
});
