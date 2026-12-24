/** Filter "mengandung teks ini". `%` dan `_` dicari sebagai huruf biasa, bukan pola database. */
export function containsText(text: string) {
  return { contains: text.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } as const;
}
