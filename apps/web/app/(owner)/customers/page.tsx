import Link from "next/link";

import type { Customer, Nudge } from "@ownerpilot/contracts";

import { CustomerList } from "@/components/owner/customer-list";
import { NudgeCard } from "@/components/owner/nudges";
import { OwnerNav } from "@/components/owner/nav";
import { Screen, Tip } from "@/components/owner/screen";
import { loadList, requireProfile } from "@/lib/owner/server";

export default async function CustomersPage() {
  const profile = await requireProfile();
  const [customers, nudges] = await Promise.all([
    loadList<Customer>("/customers"),
    profile.locked.includes("planner") ? [] : loadList<Nudge>("/nudges"),
  ]);
  return (
    <Screen
      back="/jobs"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="Who you work for, and what to remember about them."
      title="Your customers"
      trade={profile.trade}
    >
      <NudgeCard nudges={nudges} />
      {customers.length ? (
        <CustomerList customers={customers} />
      ) : (
        <Tip>
          Name someone on a job or quote, and they show up here by themselves.
        </Tip>
      )}
      <Link className="op-button" href="/customers/new">
        Add a customer
      </Link>
      <Link className="op-link self-center" href="/nudges">
        Who could book again?
      </Link>
    </Screen>
  );
}
