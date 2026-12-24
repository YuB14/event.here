import { afterAll, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";

vi.mock("next/server", () => ({ connection: async () => {} }));

afterAll(() => getDb().$disconnect());

it("menjawab ok saat database terhubung", async () => {
  const { GET } = await import("@/app/api/health/route");
  const response = await GET();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: { status: "ok" } });
});
