import { PriceForm } from "@/components/owner/price-form";
import { requireJob, requireProfile } from "@/lib/owner/server";

export default async function JobPricePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  return <PriceForm job={job} profile={profile} />;
}
