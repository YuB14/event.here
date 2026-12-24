"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { SignOutButton } from "@/components/account/sign-out-button";
import { Icon } from "@/components/ui/icon";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import styles from "./dashboard.module.css";
import { findSection, Logo, NavContent } from "./nav";

type TopbarProps = { user: { name: string; email: string; isAdmin: boolean } };

// Ditulis terpisah karena tipe React belum mengenal atribut HTML ini.
const openDrawer = { command: "show-modal", commandfor: "menu-laci" };

export function Topbar({ user }: TopbarProps) {
  const pathname = usePathname();
  const section = findSection(pathname);
  const drawer = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  // Laci dan menu akun menutup sendiri setelah berpindah halaman, tetapi tidak saat
  // JavaScript baru siap: pengguna mungkin sudah membukanya lebih dulu.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    drawer.current?.close();
    menu.current?.hidePopover();
  }, [pathname]);

  return (
    <header data-brand className="sticky top-0 z-20 flex h-16 items-center gap-1 bg-yellow px-3 text-stage md:px-8">
      <button
        type="button"
        aria-label="Buka menu"
        // `command` bekerja sebelum JavaScript siap; onClick untuk browser yang belum mendukungnya.
        {...openDrawer}
        onClick={() => drawer.current?.open || drawer.current?.showModal()}
        className="grid size-11 flex-none cursor-pointer place-items-center rounded-lg hover:bg-stage/10 lg:hidden"
      >
        <Icon name="menu" className="size-6" />
      </button>
      {section && (
        <nav aria-label="Posisi halaman" className="min-w-0 truncate">
          <span className="text-stage/75 max-sm:hidden">{section.group} / </span>
          <Link href={section.href} className="py-3 font-semibold underline-offset-4 hover:underline">
            {section.label}
          </Link>
        </nav>
      )}

      <ThemeToggle className="ml-auto hover:bg-stage/10" />
      <button
        type="button"
        aria-label="Menu akun"
        popoverTarget="menu-akun"
        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-1.5 text-left hover:bg-stage/10"
      >
        <span
          aria-hidden="true"
          className="grid size-9 flex-none place-items-center rounded-full bg-stage font-display font-black text-yellow uppercase"
        >
          {[...user.name][0]}
        </span>
        <span className="max-w-44 leading-tight max-sm:hidden">
          <span className="block truncate font-semibold">{user.name}</span>
          <span className="block text-sm text-stage/75">{user.isAdmin ? "Admin" : "Customer"}</span>
        </span>
      </button>
      <div
        ref={menu}
        id="menu-akun"
        popover="auto"
        className="fixed inset-auto top-[4.500rem] right-3 m-0 w-64 origin-top-right rounded-card border border-line bg-surface p-2 text-ink shadow-[0_12px_32px_rgb(27_16_32/.22)] transition-[opacity,scale,display,overlay] transition-discrete duration-200 not-open:scale-95 not-open:opacity-0 motion-reduce:transition-none md:right-8 starting:open:scale-95 starting:open:opacity-0"
      >
        <p className="truncate px-3 pt-2 font-semibold">{user.name}</p>
        <p className="mb-2 truncate border-b border-line px-3 pb-3 text-sm text-muted">{user.email}</p>
        <Link href="/dashboard/profile" className="flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-sunken">
          <Icon name="user" />
          Profil dan tampilan
        </Link>
        <SignOutButton />
      </div>

      <dialog
        ref={drawer}
        id="menu-laci"
        data-brand
        aria-label="Menu"
        // Menutup saat menu dipilih, atau saat klik di luar laci (mengenai elemen dialog itu sendiri).
        onClick={(event) => {
          const target = event.target as Element;
          if (target === event.currentTarget || target.closest("a")) event.currentTarget.close();
        }}
        className={`${styles.drawer} m-0 h-dvh max-h-none w-[min(300px,84vw)] bg-plum text-cream`}
      >
        <div className="flex h-full flex-col gap-4 overflow-y-auto px-4 pb-4">
          <div className="flex items-center justify-between">
            <Logo isAdmin={user.isAdmin} />
            <button
              type="button"
              aria-label="Tutup menu"
              onClick={() => drawer.current?.close()}
              className="grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-white/10"
            >
              <Icon name="close" className="size-6" />
            </button>
          </div>
          <NavContent isAdmin={user.isAdmin} group="laci" />
        </div>
      </dialog>
    </header>
  );
}
