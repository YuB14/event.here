import { ButtonLink } from "@/components/ui/button-link";

export default function NotFound() {
  return (
    <>
      <h1 className="text-[clamp(2rem,4.200vw,3rem)]">Tidak ditemukan</h1>
      <p className="mt-3 mb-6 max-w-[50ch] text-lg">Periksa lagi alamatnya, atau pastikan kamu masuk dengan akun yang memesan.</p>
      <ButtonLink href="/dashboard">Lihat tiketku</ButtonLink>
    </>
  );
}
