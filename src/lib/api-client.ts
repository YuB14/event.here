type ApiError = { code: string; message: string; fieldErrors?: Record<string, string[]> };
type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

const offline: ApiError = { code: "NETWORK", message: "Tidak bisa terhubung. Periksa koneksimu." };

/** Memanggil API kita dari browser. `timeout` dalam milidetik; bawaannya menunggu selama browser mau. */
export async function callApi<T = unknown>(method: string, path: string, body?: unknown, timeout?: number): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: timeout ? AbortSignal.timeout(timeout) : undefined,
    });
    // 204 (berhasil dihapus) tidak punya isi.
    const { data, error } = response.status === 204 ? {} : await response.json();
    if (response.ok) return { ok: true, data };
    return { ok: false, error: error ?? offline };
  } catch {
    return { ok: false, error: offline };
  }
}

/** Muat ulang penuh, agar tidak ada sisa halaman dari akun sebelumnya. */
export function leaveTo(path: string) {
  window.location.assign(path);
}

const authMessages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email atau password salah.",
  USER_ALREADY_EXISTS: "Email ini sudah terdaftar. Coba masuk.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email ini sudah terdaftar. Coba masuk.",
  INVALID_NAME: "Isi nama, maksimal 80 karakter.",
  INVALID_EMAIL: "Format email tidak valid.",
  PASSWORD_TOO_SHORT: "Password minimal 12 karakter.",
  PASSWORD_TOO_LONG: "Password maksimal 128 karakter.",
};

/** Memanggil endpoint Better Auth. Hasilnya pesan kesalahan, atau null jika berhasil. */
export async function callAuth(path: string, body: object = {}): Promise<string | null> {
  try {
    const response = await fetch(`/api/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return null;
    if (response.status === 429) return "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.";
    const { code } = await response.json().catch(() => ({}));
    return authMessages[code] ?? "Terjadi kesalahan. Coba lagi.";
  } catch {
    return offline.message;
  }
}
