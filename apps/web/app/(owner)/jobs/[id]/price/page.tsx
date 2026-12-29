import type { Customer } from "@ownerpilot/contracts";

import { PriceForm } from "@/components/owner/price-form";
import { loadList, requireJob, requireProfile } from "@/lib/owner/server";

export default async function JobPricePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  const customers = await loadList<Customer>("/customers");
  return (
    <PriceForm
      customers={customers.map(({ name }) => name)}
      job={job}
      profile={profile}
    />
  );
}
