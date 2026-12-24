"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { SelectBox } from "@/components/ui/select-box";
import type { EventsPath } from "@/features/events/links";
import type { PublicFilter } from "@/features/events/schema";

type EventFiltersProps = {
  base: EventsPath;
  filter: PublicFilter;
  options: { categories: { name: string; slug: string }[]; cities: string[] };
  children: ReactNode;
};

const control = "min-h-12 w-full min-w-0 rounded-control border-2 border-stage bg-white px-3 text-base text-stage scheme-light";

/** Formulir GET biasa: tetap berfungsi tanpa JavaScript, dan filternya tersimpan di alamat. */
export function EventFilters({ base, filter, options, children }: EventFiltersProps) {
  const router = useRouter();
  const inDashboard = base === "/dashboard/events";
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, startTransition] = useTransition();
  const active = Object.entries(filter).some(([key, value]) => key !== "page" && value);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Filter dihapus lewat tautan: kosongkan juga isian yang sudah diubah.
  const wasActive = useRef(active);
  useEffect(() => {
    if (wasActive.current && !active) formRef.current?.reset();
    wasActive.current = active;
  }, [active]);

  // Ketikan sebelum JavaScript siap tidak memicu onChange, jadi diproses di sini.
  const initialQuery = useRef(filter.q ?? "");
  useEffect(() => {
    const input = formRef.current?.elements.namedItem("q");
    if (input instanceof HTMLInputElement && input.value !== initialQuery.current) formRef.current?.requestSubmit();
  }, []);

  function apply(delay = 0) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!formRef.current) return;
      const params = new URLSearchParams();
      for (const [key, value] of new FormData(formRef.current)) {
        if (typeof value === "string" && value) params.set(key, value);
      }
      startTransition(() => router.replace(params.size ? `${base}?${params}` : base, { scroll: false }));
    }, delay);
  }

  return (
    <>
      <div data-brand className={`bg-pink text-stage ${inDashboard ? "rounded-cover" : ""}`}>
        <form
          ref={formRef}
          action={base}
          onSubmit={(event) => {
            event.preventDefault();
            apply();
          }}
          className={inDashboard ? "p-5 md:p-8" : "shell py-10 md:py-14"}
        >
          <h1 className={`font-black ${inDashboard ? "text-[clamp(2rem,4.200vw,3rem)]" : "text-[clamp(2.400rem,6vw,4.800rem)]"}`}>Semua event</h1>
          <div className="relative mt-6 max-w-2xl">
            <Icon name="search" className="pointer-events-none absolute top-4 left-4 size-6" />
            <input
              type="search"
              name="q"
              aria-label="Cari judul, tempat, atau kota"
              placeholder="Judul, tempat, atau kota"
              defaultValue={filter.q}
              maxLength={100}
              onChange={() => apply(300)}
              className={`${control} min-h-14 pl-13 text-lg`}
            />
          </div>
          <fieldset className="mt-5">
            <legend className="sr-only">Kategori</legend>
            <div className="flex flex-wrap gap-2">
              {[{ name: "Semua", slug: "" }, ...options.categories].map(({ name, slug }) => (
                <label
                  key={slug}
                  className="relative flex min-h-11 cursor-pointer items-center rounded-full border-2 border-stage px-4 font-semibold transition-[background-color,color,scale] duration-150 has-checked:bg-stage has-checked:text-yellow has-focus-visible:outline-3 has-focus-visible:outline-offset-3 motion-safe:active:scale-95"
                >
                  <input
                    type="radio"
                    name="category"
                    value={slug}
                    defaultChecked={filter.category === slug}
                    onChange={() => apply()}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                  {name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-5 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
            <label className="grid min-w-0 gap-1 font-semibold">
              Kota
              <SelectBox name="city" defaultValue={filter.city} onChange={() => apply()} className={control}>
                <option value="">Semua kota</option>
                <option value="online">Online</option>
                {options.cities.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </SelectBox>
            </label>
            <label className="grid min-w-0 gap-1 font-semibold">
              Harga
              <SelectBox name="price" defaultValue={filter.price ?? ""} onChange={() => apply()} className={control}>
                <option value="">Semua harga</option>
                <option value="free">Gratis</option>
                <option value="paid">Berbayar</option>
              </SelectBox>
            </label>
            <label className="grid min-w-0 gap-1 font-semibold">
              Dari tanggal
              <input type="date" name="from" defaultValue={filter.from} onChange={() => apply(500)} className={control} />
            </label>
            <label className="grid min-w-0 gap-1 font-semibold">
              Sampai tanggal
              <input type="date" name="to" defaultValue={filter.to} onChange={() => apply(500)} className={control} />
            </label>
          </div>
          <noscript>
            <button type="submit" className="mt-4 min-h-12 rounded-control bg-stage px-5 font-semibold text-white">
              Cari
            </button>
          </noscript>
        </form>
      </div>
      <div className={`mt-8 transition-opacity duration-200 ${inDashboard ? "" : "shell"} ${pending ? "opacity-50" : ""}`} aria-busy={pending}>
        {children}
      </div>
    </>
  );
}
