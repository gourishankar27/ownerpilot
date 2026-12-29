import type { Customer } from "@ownerpilot/contracts";

import { PastForm } from "@/components/owner/past-form";
import { todayIn } from "@/lib/owner/dates";
import { loadList, requireProfile } from "@/lib/owner/server";

export default async function PastJobPage() {
  const profile = await requireProfile();
  const customers = await loadList<Customer>("/customers");
  return (
    <PastForm
      customers={customers.map(({ name }) => name)}
      profile={profile}
      today={todayIn(profile.timeZone)}
    />
  );
}
