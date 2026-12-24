import { expect, it } from "vitest";
import { overdueBefore, paymentDeadline, readStatus } from "./rules";

it.each([
  ["settlement", undefined, "PAID"],
  ["capture", "accept", "PAID"],
  // T-21
  ["capture", "challenge", null],
  ["settlement", "deny", null],
  ["pending", undefined, "PENDING"],
  ["authorize", undefined, "PENDING"],
  ["deny", "deny", "FAILED"],
  ["failure", undefined, "FAILED"],
  ["expire", undefined, "EXPIRED"],
  ["cancel", undefined, "EXPIRED"],
  ["refund", undefined, "REFUNDED"],
  ["partial_refund", undefined, null],
  ["status-baru", undefined, null],
])("status Midtrans %s dengan fraud %s menjadi %s", (transaction_status, fraud_status, expected) => {
  expect(readStatus({ transaction_status, fraud_status })).toBe(expected);
});

it("pesanan baru dianggap terlambat 65 menit setelah dibuat", () => {
  const createdAt = new Date("2026-12-24T10:00:00Z");
  const isOverdue = (time: string) => paymentDeadline(createdAt) < overdueBefore(new Date(time));
  expect(isOverdue("2026-12-24T11:04:59Z")).toBe(false);
  expect(isOverdue("2026-12-24T11:05:01Z")).toBe(true);
});
