import { z } from "zod";

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

/** Domain contoh yang tidak bisa menerima email. Khusus akun demo. */
export const DEMO_DOMAIN = "@demo.example.com";

const name = z
  .string("Isi nama.")
  .trim()
  .min(1, "Isi nama.")
  .max(80, "Nama maksimal 80 karakter.");
const role = z.enum(["CUSTOMER", "ADMIN"], "Pilih CUSTOMER atau ADMIN.");

export const profileSchema = z.object({ name });
export const deleteAccountSchema = z.object({ password: z.string("Isi password.").min(1, "Isi password.") });

export const createUserSchema = z.object({
  name,
  email: z
    .string("Isi email.")
    .trim()
    .toLowerCase()
    .pipe(z.email("Format email tidak valid."))
    .refine((email) => !email.endsWith(DEMO_DOMAIN), "Alamat ini khusus akun demo."),
  password: z
    .string("Isi password.")
    .min(PASSWORD_MIN, `Password minimal ${PASSWORD_MIN} karakter.`)
    .max(PASSWORD_MAX, `Password maksimal ${PASSWORD_MAX} karakter.`),
  role: role.default("CUSTOMER"),
});
export const updateUserSchema = z.object({ name, role });

/** Parameter URL yang tidak valid diabaikan dan memakai nilai bawaan. */
export const userFilterSchema = z.object({
  q: z.string().trim().max(100).catch("").default(""),
  role: role.optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1).default(1),
});
export type UserFilter = z.infer<typeof userFilterSchema>;
