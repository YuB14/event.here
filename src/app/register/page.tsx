import type { Metadata } from "next";
import { AccountSoon } from "@/components/site/account-soon";

export const metadata: Metadata = {
  title: "Buat akun",
  robots: { index: false },
};

export default function RegisterPage() {
  return <AccountSoon title="Pendaftaran akun belum tersedia" />;
}
