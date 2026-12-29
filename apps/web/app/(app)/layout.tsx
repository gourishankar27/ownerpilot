import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/session";

export default async function ProductLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return <AppShell userLabel={user.email}>{children}</AppShell>;
}
