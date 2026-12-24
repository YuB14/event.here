import "server-only";
import { randomInt } from "node:crypto";

/** Tanpa huruf yang mirip angka (B, G, I, L, O, S, U, Z), agar mudah dibaca dan diketik. */
const ALPHABET = "23456789ACDEFHJKMNPQRTVWXY";

export const randomCode = (length: number) =>
  Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
