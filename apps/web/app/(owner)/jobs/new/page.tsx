import type { Customer, Template } from "@ownerpilot/contracts";

import { PriceForm } from "@/components/owner/price-form";
import { startFromJob } from "@/lib/owner/repeat";
import {
  loadList,
  requireJob,
  requireProfile,
  requireTemplate,
} from "@/lib/owner/server";
import { starters } from "@/lib/owner/starters";

/** A blank job, one like an earlier job (`from`), or a ready-made one (`template`). */
export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{
    customer?: string;
    from?: string;
    template?: string;
  }>;
}) {
  const profile = await requireProfile();
  const { customer, from, template } = await searchParams;
  const [customers, templates, last] = await Promise.all([
    loadList<Customer>("/customers"),
    loadList<Template>("/templates"),
    from ? requireJob(from) : null,
  ]);
  const start = last
    ? startFromJob(last, starters[profile.trade].includes)
    : template
      ? await requireTemplate(template)
      : undefined;
  return (
    <PriceForm
      key={from ?? template ?? "blank"}
      customerName={
        customers.find(({ id }) => id === customer)?.name ??
        (last?.isSample ? undefined : last?.customerName)
      }
      customerId={customer}
      customers={customers.map(({ name }) => name)}
      intro={
        last
          ? last.result
            ? "Filled in with what it really took last time. Change anything."
            : "Filled in from last time. Change anything."
          : undefined
      }
      profile={{ ...profile, sells: "jobs" }}
      start={start}
      templates={start ? [] : templates}
    />
  );
}
