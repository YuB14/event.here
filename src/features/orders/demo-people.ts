type Person = { name: string; email: string };

/** Nama karangan untuk akun demo, agar pengunjung tidak perlu mengetik data asli. */
const demoPeople: Person[] = ["Sari", "Bima", "Dewi", "Raka", "Nina"].map((name) => ({
  name: `${name} Contoh`,
  email: `${name.toLowerCase()}@example.com`,
}));

/** Isian awal formulir peserta. Pengguna biasa hanya mendapat datanya sendiri di peserta pertama. */
export const suggestPeople = (user: Person & { isDemo: boolean }): Person[] =>
  user.isDemo ? demoPeople : [{ name: user.name, email: user.email }];
