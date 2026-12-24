/**
 * Isi yang diawali tanda ini dijalankan Excel sebagai rumus. Tanda kutip tunggal di depannya
 * membuat Excel memperlakukannya sebagai teks biasa.
 */
const FORMULA = /^[=+\-@\t\r]/;

const cell = (value: string) => `"${(FORMULA.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

/**
 * Dipisah titik koma, karena Excel berbahasa Indonesia memakai koma untuk angka desimal.
 * Tanda di awal berkas (BOM) memberi tahu Excel bahwa hurufnya UTF-8.
 */
export const toCsv = (rows: string[][]) => `\uFEFF${rows.map((row) => row.map(cell).join(";")).join("\r\n")}\r\n`;
