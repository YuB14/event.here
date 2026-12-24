/** Menyamarkan data pribadi sebelum dikirim ke admin demo. */
export function maskName(name: string) {
  const [first = ""] = name.trim();
  return `${first}***`;
}

export function maskEmail(email: string) {
  const [first = ""] = email;
  return `${first}***@***`;
}
