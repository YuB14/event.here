/** Ilustrasi bawaan yang bisa dipilih admin sampai unggah gambar tersedia. */
export const covers = {
  "/events/senja.svg": "Ilustrasi gelombang suara di depan matahari terbenam",
  "/events/panggung.svg": "Ilustrasi penyanyi di panggung dengan dua pengeras suara",
  "/events/layar.svg": "Ilustrasi penonton di depan layar tancap",
  "/events/pita-film.svg": "Ilustrasi pita film dengan tiga bingkai gambar",
  "/events/rasa.svg": "Ilustrasi semangkuk mi hangat di kios pasar",
  "/events/kode.svg": "Ilustrasi jendela editor kode",
  "/events/gim.svg": "Ilustrasi pengendali gim",
  "/events/keramik.svg": "Ilustrasi guci dan mangkuk keramik",
  "/events/tenun.svg": "Ilustrasi motif kain tenun",
  "/events/lari.svg": "Ilustrasi tiga pelari di tepi danau",
  "/events/wayang.svg": "Ilustrasi gunungan wayang dan dua tokoh",
  "/events/kota.svg": "Ilustrasi gedung kota di bawah bulan",
} as const;

export type Cover = keyof typeof covers;
export const coverPaths = Object.keys(covers) as [Cover, ...Cover[]];
