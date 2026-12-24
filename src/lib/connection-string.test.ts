import { expect, it } from "vitest";
import { withStrictSsl } from "./connection-string";

const url = (query: string) => `postgresql://a:sslmode=require@host/db${query}`;

it.each([
  ["?sslmode=require&channel_binding=require", "?sslmode=verify-full&channel_binding=require"],
  ["?a=1&sslmode=prefer", "?a=1&sslmode=verify-full"],
  ["", ""],
  ["?sslmode=disable", "?sslmode=disable"],
  ["?uselibpqcompat=true&sslmode=require", "?uselibpqcompat=true&sslmode=require"],
])("mengubah %j menjadi %j", (before, after) => expect(withStrictSsl(url(before))).toBe(url(after)));
