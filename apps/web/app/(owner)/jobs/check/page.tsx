import type { Customer, Job } from "@ownerpilot/contracts";

import { OfferForm } from "@/components/owner/offer-form";
import { realHourly } from "@/lib/owner/items";
import { loadList, requireProfile } from "@/lib/owner/server";

/** "Should I take this job?" for a price the customer named. */
export default async function CheckOfferPage() {
  const profile = await requireProfile();
  const [customers, jobs] = await Promise.all([
    loadList<Customer>("/customers"),
    loadList<Job>("/jobs"),
  ]);
  return (
    <OfferForm
      customers={customers.map(({ name }) => name)}
      past={realHourly(jobs)}
      profile={profile}
    />
  );
}
