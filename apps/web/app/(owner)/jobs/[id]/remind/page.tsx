import Link from "next/link";
import { redirect } from "next/navigation";

import type { Job, Profile } from "@ownerpilot/contracts";

import { ReminderForm } from "@/components/owner/reminder-form";
import { Screen } from "@/components/owner/screen";
import { longDate } from "@/lib/owner/dates";
import { money } from "@/lib/owner/money";
import { requireJob, requireProfile } from "@/lib/owner/server";

function reminder(job: Job, profile: Profile) {
  const owed = job.owed!;
  const hello = `Hi${job.customerName ? ` ${job.customerName}` : ""}!`;
  const amount = money(owed.cents);
  const ask =
    owed.kind === "deposit"
      ? `To book ${job.title}, could you send the ${amount} deposit?`
      : owed.kind === "job"
        ? `Thank you for having me for ${job.title}! The total left to pay is ${amount}.`
        : owed.daysLate
          ? `A friendly reminder that ${amount} for ${job.title} was due on ${longDate(owed.dueOn!)}. Could you send it this week? If you already did, thank you!`
          : `A friendly reminder that ${amount} for ${job.title} is due on ${longDate(owed.dueOn!)}.`;
  return `${hello} ${ask}\n\nThank you,\n${profile.businessName}`;
}

export default async function RemindPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  if (!job.owed) redirect(`/jobs/${job.id}`);
  return (
    <Screen
      back={`/jobs/${job.id}`}
      label={profile.businessName}
      text="It is sent from your own phone. Change anything you like."
      title={
        job.owed.kind === "deposit"
          ? "Ask for the deposit"
          : job.owed.kind === "job"
            ? "Ask to be paid"
            : "Send a friendly reminder"
      }
      trade={profile.trade}
    >
      <ReminderForm
        message={reminder(job, profile)}
        subject={`${job.title}, from ${profile.businessName}`}
        to={{ phone: job.customerPhone, email: job.customerEmail }}
      />
      {job.invoice ? (
        <Link className="op-link self-start" href={`/jobs/${job.id}/invoice`}>
          Share the invoice again
        </Link>
      ) : null}
    </Screen>
  );
}
