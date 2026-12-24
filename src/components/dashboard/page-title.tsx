import type { ReactNode } from "react";

export function PageTitle({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-[clamp(2rem,4.200vw,3rem)] wrap-anywhere">{title}</h1>
      {children}
    </div>
  );
}
