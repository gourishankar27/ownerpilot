import type { Customer } from "@ownerpilot/contracts";

import { PriceForm } from "@/components/owner/price-form";
import { loadList, requireProfile } from "@/lib/owner/server";

export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string }>;
}) {
  const profile = await requireProfile();
  const customers = await loadList<Customer>("/customers");
  const { customer } = await searchParams;
  return (
    <PriceForm
      customerName={customers.find(({ id }) => id === customer)?.name}
      customers={customers.map(({ name }) => name)}
      profile={{ ...profile, sells: "jobs" }}
    />
  );
}
