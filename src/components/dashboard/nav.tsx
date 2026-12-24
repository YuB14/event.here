"use client";

import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { SignOutButton } from "@/components/account/sign-out-button";
import { useReducedMotionPreference } from "@/components/landing/motion-control";
import { Icon, type IconName } from "@/components/ui/icon";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import styles from "./dashboard.module.css";

type Item = { href: string; label: string; icon: IconName };

const adminItems: Item[] = [
  { href: "/admin", label: "Ringkasan", icon: "home" },
  { href: "/admin/events", label: "Event", icon: "calendar" },
  { href: "/admin/categories", label: "Kategori", icon: "tag" },
  { href: "/admin/users", label: "Pengguna", icon: "users" },
  { href: "/admin/audit", label: "Riwayat", icon: "history" },
];
const accountItems: Item[] = [
  { href: "/dashboard", label: "Tiketku", icon: "ticket" },
  { href: "/dashboard/profile", label: "Profil", icon: "user" },
];

export type NavUser = { name: string; isAdmin: boolean };

function isActive(pathname: string, href: string) {
  const isIndex = href === "/admin" || href === "/dashboard";
  return pathname === href || (!isIndex && pathname.startsWith(`${href}/`));
}

function NavContent({ user, group }: { user: NavUser; group: string }) {
  const pathname = usePathname();
  const reduced = useReducedMotionPreference();
  const lists = [
    ...(user.isAdmin ? [{ title: "Kelola", items: adminItems }] : []),
    { title: "Akun", items: accountItems },
  ];

  return (
    <>
      <LayoutGroup id={group}>
        <nav aria-label="Dashboard" className="grid gap-6">
          {lists.map(({ title, items }) => (
            <div key={title}>
              <p className="mb-1.5 px-3.5 text-sm text-[#b9abbd]">{title}</p>
              <ul className="grid gap-1">
                {items.map(({ href, label, icon }) => {
                  const active = isActive(pathname, href);
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className="group relative flex min-h-11 items-center gap-3 px-3.5 font-semibold text-[#f8eff3] transition-colors aria-[current]:text-stage"
                      >
                        {active ? (
                          // Penanda berbentuk tiket yang meluncur ke menu yang dipilih.
                          <motion.span
                            layoutId="aktif"
                            aria-hidden="true"
                            className={`${styles.stub} absolute inset-0 bg-yellow`}
                            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                          />
                        ) : (
                          <span aria-hidden="true" className="absolute inset-0 rounded-lg bg-white/0 transition-colors group-hover:bg-white/10" />
                        )}
                        <span className="relative transition-transform duration-200 motion-safe:group-hover:-rotate-8 motion-safe:group-hover:scale-110">
                          <Icon name={icon} />
                        </span>
                        <span className="relative">{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </LayoutGroup>
      <div className="mt-auto flex items-center gap-1 border-t border-white/15 pt-3">
        <p className="mr-auto min-w-0 truncate px-3.5 font-semibold">{user.name}</p>
        <SignOutButton />
      </div>
    </>
  );
}

function Logo() {
  return (
    <Link href="/" className="py-2.5 font-display font-black text-yellow [font-stretch:120%]">
      Event Platform
    </Link>
  );
}

export function DashboardNav({ user }: { user: NavUser }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  // Laci menu menutup sendiri setelah berpindah halaman.
  useEffect(() => drawer.current?.close(), [pathname]);

  return (
    <>
      <aside data-brand className="sticky top-0 hidden h-dvh w-62 flex-none flex-col gap-6 overflow-y-auto bg-stage p-4 text-[#f8eff3] lg:flex dark:border-r dark:border-line">
        <div className="flex items-center justify-between pl-3.5">
          <Logo />
          <ThemeToggle className="hover:bg-white/10" />
        </div>
        <NavContent user={user} group="samping" />
      </aside>

      <header data-brand className="sticky top-0 z-20 flex items-center gap-1 bg-stage px-4 py-2 text-[#f8eff3] lg:hidden dark:border-b dark:border-line">
        <span className="mr-auto">
          <Logo />
        </span>
        <ThemeToggle className="hover:bg-white/10" />
        <button
          type="button"
          aria-label="Buka menu"
          onClick={() => drawer.current?.showModal()}
          className="grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-white/10"
        >
          <Icon name="menu" className="size-6" />
        </button>
      </header>
      <dialog
        ref={drawer}
        data-brand
        aria-label="Menu"
        // Klik di luar laci mengenai elemen dialog itu sendiri.
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className={`${styles.drawer} m-0 h-dvh max-h-none w-[min(300px,84vw)] bg-stage text-[#f8eff3]`}
      >
        <div className="flex h-full flex-col gap-6 overflow-y-auto p-4">
          <div className="flex items-center justify-between pl-3.5">
            <Logo />
            <button
              type="button"
              aria-label="Tutup menu"
              onClick={() => drawer.current?.close()}
              className="grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-white/10"
            >
              <Icon name="close" className="size-6" />
            </button>
          </div>
          <NavContent user={user} group="laci" />
        </div>
      </dialog>
    </>
  );
}
