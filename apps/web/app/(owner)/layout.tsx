import { OwnerFrame } from "@/components/owner/frame";
import { requireProfile } from "@/lib/owner/server";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireProfile();
  return <OwnerFrame trade={profile.trade}>{children}</OwnerFrame>;
}
