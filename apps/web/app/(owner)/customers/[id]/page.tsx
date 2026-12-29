import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";

import type { Job } from "@ownerpilot/contracts";

import { DeleteButton } from "@/components/owner/delete-button";
import { OwnerNav } from "@/components/owner/nav";
import { MoneyRows } from "@/components/owner/result-card";
import { Screen } from "@/components/owner/screen";
import { WorkList } from "@/components/owner/work-list";
import { jobItem } from "@/lib/owner/items";
import { money } from "@/lib/owner/money";
import { loadList, requireCustomer, requireProfile } from "@/lib/owner/server";

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const customer = await requireCustomer((await params).id);
  const jobs = (await loadList<Job>("/jobs")).filter(
    (job) => job.customerId === customer.id,
  );
  const phone = customer.phone.replace(/[^\d+]/g, "");
  const ways = [
    ...(phone
      ? [
          { href: `tel:${phone}`, label: "Call", Icon: Phone },
          { href: `sms:${phone}`, label: "Text", Icon: MessageCircle },
        ]
      : []),
    ...(customer.email
      ? [
          {
            href: `mailto:${encodeURIComponent(customer.email)}`,
            label: "Email",
            Icon: Mail,
          },
        ]
      : []),
  ];
  const edit = `/customers/${customer.id}/edit`;
  return (
    <Screen
      back="/customers"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      title={customer.name}
      trade={profile.trade}
    >
      <section className="op-card flex flex-col gap-3">
        {ways.length ? (
          <>
            <div className="grid auto-cols-fr grid-flow-col gap-2">
              {ways.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-[var(--op-tint)] font-bold text-[var(--op-dark)]"
                  href={href}
                >
                  <Icon aria-hidden="true" size={22} strokeWidth={2.4} />
                  {label}
                </a>
              ))}
            </div>
            <p className="op-quiet text-[15px] break-words">
              {[customer.phone, customer.email].filter(Boolean).join(", ")}
            </p>
          </>
        ) : (
          <p>Add a phone number or email to reach them from here.</p>
        )}
        <h2 className="op-num text-xl">Notes</h2>
        <p className="break-words whitespace-pre-wrap">
          {customer.notes ||
            "Nothing yet. Keep an address, a gate code or what they like here."}
        </p>
        <Link className="op-link self-start" href={edit}>
          Change details or notes
        </Link>
      </section>
      {customer.jobs ? (
        <section className="op-card">
          <MoneyRows
            rows={[
              ["They paid you", money(customer.paidCents)],
              ["They owe you", money(customer.owedCents)],
            ]}
          />
        </section>
      ) : null}
      <Link className="op-button" href={`/jobs/new?customer=${customer.id}`}>
        Price a job for them
      </Link>
      {jobs.length ? (
        <section className="flex flex-col gap-2">
          <h2 className="op-num px-1 text-xl">Their jobs</h2>
          <WorkList items={jobs.map(jobItem)} />
        </section>
      ) : null}
      <DeleteButton
        next="/customers"
        path={`/customers/${customer.id}`}
        question="Delete this customer and your notes? Their jobs stay. This cannot be undone."
        what="customer"
      />
    </Screen>
  );
}
