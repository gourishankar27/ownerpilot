import { SaleForm } from "@/components/owner/sale-form";
import { todayIn } from "@/lib/owner/dates";
import { requireProduct, requireProfile } from "@/lib/owner/server";

export default async function SellPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const product = await requireProduct((await params).id);
  return (
    <SaleForm
      product={product}
      profile={profile}
      today={todayIn(profile.timeZone)}
    />
  );
}
