/** Dijalankan sekali saat server mulai: beri tahu lebih awal jika ada pengaturan yang kurang. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getEnv } = await import("@/lib/env");
  try {
    getEnv();
  } catch (error) {
    console.warn(error instanceof Error ? error.message : error);
  }
}
