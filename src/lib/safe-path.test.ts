import { expect, it } from "vitest";
import { safePath } from "./safe-path";

it("menerima path internal", () => {
  expect(safePath("/dashboard?event=a", "/x")).toBe("/dashboard?event=a");
});

it.each([
  "https://jahat.example",
  "//jahat.example",
  "/\\jahat.example",
  "/\t/jahat.example",
  "javascript:alert(1)",
  "dashboard",
  ["/dashboard"],
  undefined,
])("menolak %j", (value) => {
  expect(safePath(value, "/x")).toBe("/x");
});
