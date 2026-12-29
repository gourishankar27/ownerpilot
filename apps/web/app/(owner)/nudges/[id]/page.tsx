import Link from "next/link";
import { redirect } from "next/navigation";

import type { Nudge } from "@ownerpilot/contracts";

import { ActionButton } from "@/components/owner/action-button";
import { OwnerNav } from "@/components/owner/nav";
import { ReminderForm } from "@/components/owner/reminder-form";
import { Screen } from "@/components/owner/screen";
import { nudgeMessage, nudgeReason } from "@/lib/owner/nudges";
import { loadList, requirePart } from "@/lib/owner/server";

export default async function NudgePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requirePart("planner");
  const { id } = await params;
  const nudge = (await loadList<Nudge>("/nudges")).find(
    (item) => item.customerId === id,
  );
  if (!nudge) redirect("/nudges");
  return (
    <Screen
      back="/nudges"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="It is sent from your own phone. Change anything you like."
      title={`Write to ${nudge.name}`}
      trade={profile.trade}
    >
      <p className="op-card">{nudgeReason(nudge)}</p>
      <ReminderForm
        message={nudgeMessage(nudge, profile.businessName)}
        subject={`Hello from ${profile.businessName}`}
        to={nudge}
      />
      {nudge.phone || nudge.email ? null : (
        <Link
          className="op-link self-start"
          href={`/customers/${nudge.customerId}/edit`}
        >
          Add their phone or email first
        </Link>
      )}
      <section className="op-card flex flex-col gap-3">
        <h2 className="op-num text-xl">Done with this one?</h2>
        <p>
          {nudge.name} leaves this list. If they do not book, they come back in
          3 months.
        </p>
        <ActionButton
          look="plain"
          next="/nudges"
          path={`/nudges/${nudge.customerId}/rest`}
        >
          Take them off the list
        </ActionButton>
      </section>
      <Link
        className="op-link self-start"
        href={`/customers/${nudge.customerId}`}
      >
        See their jobs and notes
      </Link>
    </Screen>
  );
}
