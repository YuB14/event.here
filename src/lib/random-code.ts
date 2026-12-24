import { randomInt } from "node:crypto";

// Dipakai aplikasi dan `scripts/demo.mjs`, jadi tidak memakai `server-only`.

/** Tanpa huruf yang mirip angka (B, G, I, L, O, S, U, Z), agar mudah dibaca dan diketik. */
const ALPHABET = "23456789ACDEFHJKMNPQRTVWXY";

export const randomCode = (length: number) =>
  Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
