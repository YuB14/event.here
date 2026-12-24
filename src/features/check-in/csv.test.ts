import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it.each(["=1+1", "+62812", "-1", "@SUM(A1)", "\t=1", "\r=1"])("T-44: %j menjadi teks biasa", (value) => {
    expect(toCsv([[value]])).toBe(`\uFEFF"'${value}"\r\n`);
  });

  it("tanda kutip, titik koma, dan baris baru tidak merusak kolom", () => {
    expect(toCsv([["Nama", "Kota"], ['Sari "Sar"; A', "Solo\nBaru"]])).toBe('\uFEFF"Nama";"Kota"\r\n"Sari ""Sar""; A";"Solo\nBaru"\r\n');
  });
});
