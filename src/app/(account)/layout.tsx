import { DashboardShell } from "@/components/dashboard/shell";

export default function AccountLayout({ children }: LayoutProps<"/">) {
  return <DashboardShell>{children}</DashboardShell>;
}
