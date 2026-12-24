import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("menerima alamat PostgreSQL", () => {
    const DATABASE_URL = "postgresql://user:pass@localhost:5432/app";
    expect(parseEnv({ DATABASE_URL })).toEqual({ DATABASE_URL });
  });

  it.each([undefined, ""])("menyebut variabel yang kosong (%j)", (DATABASE_URL) => {
    expect(() => parseEnv({ DATABASE_URL })).toThrow("DATABASE_URL belum diisi");
  });

  it("tidak membocorkan nilai yang salah", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://rahasia" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("rahasia") }),
    );
  });
});
