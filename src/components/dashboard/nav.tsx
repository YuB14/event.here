"use client";

import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useReducedMotionPreference } from "@/components/landing/reduced-motion";
import { Brand, BrandMark } from "@/components/site/brand";
import { Icon, type IconName } from "@/components/ui/icon";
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
  { href: "/dashboard/orders", label: "Pesanan", icon: "receipt" },
  { href: "/dashboard/events", label: "Jelajahi event", icon: "search" },
  { href: "/dashboard/profile", label: "Profil", icon: "user" },
];

function isActive(pathname: string, href: string) {
  // Halaman satu tiket adalah bagian dari Tiketku.
  if (pathname.startsWith("/dashboard/tickets/")) return href === "/dashboard";
  const isIndex = href === "/admin" || href === "/dashboard";
  return pathname === href || (!isIndex && pathname.startsWith(`${href}/`));
}

export function findSection(pathname: string) {
  const item = [...adminItems, ...accountItems].find(({ href }) => isActive(pathname, href));
  return item && { ...item, group: pathname.startsWith("/admin") ? "Kelola" : "Akun" };
}

export function NavContent({ isAdmin, group }: { isAdmin: boolean; group: string }) {
  const pathname = usePathname();
  const reduced = useReducedMotionPreference();
  const lists = [
    ...(isAdmin ? [{ title: "Kelola", items: adminItems }] : []),
    { title: "Akun", items: accountItems },
  ];

  return (
    <>
      <LayoutGroup id={group}>
        <nav aria-label="Dashboard" className="relative grid gap-6">
          {lists.map(({ title, items }) => (
            <div key={title}>
              <p className="mb-2 px-2.5 text-sm text-pink">{title}</p>
              <ul className="grid gap-1">
                {items.map(({ href, label, icon }) => {
                  const active = isActive(pathname, href);
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className="group relative flex min-h-12 items-center gap-3 px-2.5 font-semibold text-cream transition-colors aria-[current]:text-stage"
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
                          <span aria-hidden="true" className="absolute inset-0 rounded-control transition-colors group-hover:bg-white/10" />
                        )}
                        <span className="relative grid size-8 flex-none place-items-center rounded-lg bg-white/10 transition duration-200 group-aria-[current]:bg-stage group-aria-[current]:text-yellow motion-safe:group-hover:-rotate-8 motion-safe:group-hover:scale-110">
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
      <Link
        href="/"
        className="relative mt-auto flex min-h-12 items-center gap-3 rounded-control border border-cream/25 px-4 font-semibold transition-colors hover:bg-white/10"
      >
        <Icon name="back" />
        Halaman depan
      </Link>
    </>
  );
}

export function Logo({ isAdmin }: { isAdmin: boolean }) {
  return (
    <Link href={isAdmin ? "/admin" : "/dashboard"} className="relative flex h-16 flex-none items-center px-2.5 text-lg">
      <Brand markClass="text-yellow" />
    </Link>
  );
}

/** Menu samping di layar lebar. Di ponsel, isinya ada di laci pada topbar. */
export function Sidebar({ isAdmin }: { isAdmin: boolean }) {
  return (
    <aside
      data-brand
      className="sticky top-0 hidden h-dvh w-64 flex-none flex-col gap-4 overflow-y-auto bg-plum px-4 pb-4 text-cream lg:flex"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip">
        <BrandMark className="absolute -right-16 bottom-10 size-64 rotate-12 text-white/5" />
      </div>
      <Logo isAdmin={isAdmin} />
      <NavContent isAdmin={isAdmin} group="samping" />
    </aside>
  );
}
