import { AccountShell } from "@/components/account/account-shell";
import { requirePageAdmin } from "@/lib/session";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AccountShell getUser={requirePageAdmin}>{children}</AccountShell>;
}
