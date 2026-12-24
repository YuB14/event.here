const paths = {
  home: "M4 11.5 12 5l8 6.5M6.5 10v9h11v-9",
  calendar: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4",
  tag: "M4 12.5V5h7.5l8.5 8.5-7 7zM8.5 9.4v.1",
  users: "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.8 19.5c.5-3.4 3-5 6.2-5s5.700 1.600 6.200 5M16 4.900a3.500 3.500 0 0 1 0 6.300M18 14.900c1.800.700 2.900 2.200 3.200 4.600",
  history: "M4.500 12a7.500 7.500 0 1 0 2.300-5.400L4.500 9M4.500 4.500V9H9M12 8v4.300l3 1.700",
  ticket: "M3.500 7h17v3.500a1.800 1.800 0 0 0 0 3.500v3.500h-17V14a1.800 1.800 0 0 0 0-3.500zM14 7v2M14 11.200v2M14 15.500v2",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c.7-3.700 3.600-5.500 7.500-5.500s6.800 1.800 7.500 5.500",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  exit: "M14 5H5.500v14H14M10.500 12H20M16.500 8.500 20 12l-3.500 3.500",
  pin: "M12 20.500s6.500-5.700 6.500-10.500a6.500 6.500 0 0 0-13 0c0 4.800 6.500 10.500 6.500 10.500zM12 12.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z",
  back: "M19 12H5M11 6l-6 6 6 6",
  search: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 20 20",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  receipt: "M6 3.5h12v17l-3-2-3 2-3-2-3 2zM9 8.5h6M9 12.5h6",
  chevron: "M6 9.500 12 15.500 18 9.500",
  alert: "M12 4 21 19.500H3zM12 10v4.500M12 17v.1",
  check: "M5 12.500 10 17.500 19 7",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`flex-none ${className}`}>
      <path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
