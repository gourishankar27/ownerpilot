import type { Job } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { owedTotals } from "@/components/owner/owed";
import { Screen, Tip } from "@/components/owner/screen";
import { WorkList } from "@/components/owner/work-list";
import { byDue, owedText } from "@/lib/owner/items";
import { money } from "@/lib/owner/money";
import { loadList, requireProfile } from "@/lib/owner/server";

function item(job: Job) {
  return {
    href: `/jobs/${job.id}`,
    title: job.customerName || job.title,
    detail: [job.customerName && job.title, owedText(job)]
      .filter(Boolean)
      .join(". "),
    amount: money(job.owed?.cents ?? 0),
    sample: job.isSample,
  };
}

export default async function OwedPage() {
  const profile = await requireProfile();
  const jobs = (await loadList<Job>("/jobs"))
    .filter((job) => job.owed)
    .sort(byDue);
  const totals = owedTotals(jobs);
  const groups = [
    { title: "Late", jobs: jobs.filter((job) => job.owed?.daysLate) },
    {
      title: "Deposits to collect",
      jobs: jobs.filter((job) => job.owed?.kind === "deposit"),
    },
    {
      title: "Finished, no invoice yet",
      jobs: jobs.filter((job) => job.owed?.kind === "job"),
    },
    {
      title: "Not due yet",
      jobs: jobs.filter(
        (job) => job.owed?.kind === "invoice" && !job.owed.daysLate,
      ),
    },
  ].filter((group) => group.jobs.length);
  return (
    <Screen
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      title="Who owes me"
      trade={profile.trade}
    >
      <section className="op-card flex flex-col gap-1">
        <h2 className="font-semibold">You are owed</h2>
        <p className="op-num text-[56px] leading-none">{money(totals.cents)}</p>
        {totals.late ? (
          <p>
            <b>{money(totals.lateCents)}</b> of it is late.
          </p>
        ) : null}
        {jobs.some((job) => job.isSample) ? (
          <p className="op-quiet">Samples are not counted.</p>
        ) : null}
      </section>
      {groups.map((group) => (
        <section key={group.title} className="flex flex-col gap-2">
          <h2 className="op-num px-1 text-xl">{group.title}</h2>
          <WorkList items={group.jobs.map(item)} />
        </section>
      ))}
      {jobs.length ? null : (
        <Tip>
          Nobody owes you right now. Unpaid invoices and deposits show up here.
        </Tip>
      )}
    </Screen>
  );
}
