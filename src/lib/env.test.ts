import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const valid = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/app",
  BETTER_AUTH_SECRET: "x".repeat(32),
  TICKET_QR_SECRET: "y".repeat(32),
};

describe("parseEnv", () => {
  it("menerima pengaturan lengkap dan memakai localhost secara bawaan", () => {
    expect(parseEnv(valid)).toEqual({ ...valid, BETTER_AUTH_URL: "http://localhost:3000" });
  });

  it("memakai alamat dari Vercel jika BETTER_AUTH_URL kosong", () => {
    const vercel = { VERCEL_PROJECT_PRODUCTION_URL: "app.vercel.app", VERCEL_URL: "app-123.vercel.app" };
    expect(parseEnv({ ...valid, ...vercel, VERCEL_ENV: "production" }).BETTER_AUTH_URL).toBe("https://app.vercel.app");
    expect(parseEnv({ ...valid, ...vercel, VERCEL_ENV: "preview" }).BETTER_AUTH_URL).toBe("https://app-123.vercel.app");
  });

  it.each([undefined, ""])("menyebut variabel yang kosong (%j)", (DATABASE_URL) => {
    expect(() => parseEnv({ ...valid, DATABASE_URL })).toThrow("DATABASE_URL belum diisi");
  });

  it("kunci Midtrans boleh kosong, tetapi tidak boleh asal", () => {
    expect(parseEnv({ ...valid, MIDTRANS_SERVER_KEY: "" }).MIDTRANS_SERVER_KEY).toBeUndefined();
    expect(() => parseEnv({ ...valid, MIDTRANS_SERVER_KEY: "pendek" })).toThrow("MIDTRANS_SERVER_KEY minimal 16 karakter");
  });

  it("tidak membocorkan nilai yang salah", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://rahasia", BETTER_AUTH_SECRET: "rahasia" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("rahasia") }),
    );
  });
});
