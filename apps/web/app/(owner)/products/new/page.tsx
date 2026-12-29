import { PriceForm } from "@/components/owner/price-form";
import { requireProfile } from "@/lib/owner/server";

export default async function NewProductPage() {
  const profile = await requireProfile();
  return <PriceForm profile={{ ...profile, sells: "products" }} />;
}
