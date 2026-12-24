import { ButtonLink } from "@/components/ui/button-link";

export default function EventNotFound() {
  return (
    <>
      <h1 className="text-[clamp(2rem,4.2vw,3rem)]">Event ini tidak ada</h1>
      <p className="mt-4 mb-8">Tautannya mungkin salah ketik, atau event-nya sudah ditarik.</p>
      <ButtonLink href="/dashboard/events">Lihat semua event</ButtonLink>
    </>
  );
}
