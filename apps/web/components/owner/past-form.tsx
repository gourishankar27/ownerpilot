"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Job, PastJobInput, Profile } from "@ownerpilot/contracts";

import { CustomerField } from "@/components/owner/customer-field";
import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { TimeField } from "@/components/owner/time-field";
import { errorText, saveWork } from "@/lib/owner/client";
import { longDate } from "@/lib/owner/dates";
import { money, toCents } from "@/lib/owner/money";

const optional = <span className="op-quiet font-normal">(optional)</span>;

/** Adds finished jobs from memory, one after another. */
export function PastForm({
  profile,
  customers,
  today,
}: {
  profile: Profile;
  customers: string[];
  today: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [customer, setCustomer] = useState("");
  const [day, setDay] = useState("");
  const [price, setPrice] = useState("");
  const [cost, setCost] = useState("");
  const [minutes, setMinutes] = useState(240);
  const [paid, setPaid] = useState(true);
  const [added, setAdded] = useState<Job[]>([]);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const priceCents = toCents(price);
    const costCents = toCents(cost);
    if (!title.trim()) return setProblem("Say what the job was first.");
    if (!day || day > today)
      return setProblem("Pick the day you did it. A guess is fine.");
    if (!priceCents) return setProblem("Type what you charged, such as 450.");
    if (costCents === null)
      return setProblem("Type what you spent, such as 120, or leave it empty.");
    const body: PastJobInput = {
      title,
      customerName: customer,
      doneOn: day,
      priceCents,
      costCents,
      minutes,
      paid,
    };
    setSaving(true);
    setProblem(null);
    try {
      const job = await saveWork<Job>("/jobs/past", body);
      setAdded([job, ...added]);
      // The same kind of job often comes again, so the rest stays filled in.
      setCustomer("");
      setDay("");
      window.scrollTo({ top: 0 });
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
    }
    setSaving(false);
  }

  return (
    <form className="flex flex-1 flex-col" noValidate onSubmit={save}>
      <Screen
        back="/jobs"
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving ? "Saving..." : "Add this job"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="Your best guess is fine. Old jobs show your busy months."
        title="A job you did before"
        trade={profile.trade}
      >
        {added.length ? (
          <section
            aria-label="Added"
            className="op-card flex flex-col gap-1"
            role="status"
          >
            <h2 className="op-num text-xl">
              Added {added.length === 1 ? "1 job" : `${added.length} jobs`}
            </h2>
            <p>
              {added[0].title}, {longDate(added[0].result!.doneOn)}: you made{" "}
              <b>{money(added[0].result!.profit.profitCents)}</b>. Add the next
              one, or go back when you are done.
            </p>
          </section>
        ) : null}
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            What was the job?
            <input
              className="op-input"
              maxLength={160}
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </label>
          <CustomerField
            label="Who was it for?"
            names={customers}
            onChange={setCustomer}
            value={customer}
          />
          <label className="flex flex-col gap-2 font-semibold">
            Day you did it
            <input
              className="op-input"
              max={today}
              min="2000-01-01"
              onChange={(event) => setDay(event.target.value)}
              type="date"
              value={day}
            />
          </label>
        </div>
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            What you charged, $
            <input
              className="op-input"
              inputMode="decimal"
              onChange={(event) => setPrice(event.target.value)}
              placeholder="0"
              value={price}
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            <span>What you spent, $ {optional}</span>
            <input
              className="op-input"
              inputMode="decimal"
              onChange={(event) => setCost(event.target.value)}
              placeholder="0"
              value={cost}
            />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
            <input
              checked={paid}
              className="size-6 flex-none accent-[var(--op-main)]"
              onChange={(event) => setPaid(event.target.checked)}
              type="checkbox"
            />
            They paid me in full
          </label>
        </div>
        <TimeField
          label="Hours you worked"
          minutes={minutes}
          onChange={setMinutes}
          small={false}
        />
        {problem ? <Problem>{problem}</Problem> : null}
      </Screen>
    </form>
  );
}
