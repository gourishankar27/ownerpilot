import { PriceForm } from "@/components/owner/price-form";
import { requireProduct, requireProfile } from "@/lib/owner/server";

export default async function ProductPricePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const product = await requireProduct((await params).id);
  return <PriceForm product={product} profile={profile} />;
}
