import { AccountShell } from "@/components/account/account-shell";
import { requirePageUser } from "@/lib/session";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return <AccountShell getUser={requirePageUser}>{children}</AccountShell>;
}
