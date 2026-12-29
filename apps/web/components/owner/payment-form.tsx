"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Job, Profile } from "@ownerpilot/contracts";

import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";
import { fromCents, money, toCents } from "@/lib/owner/money";

export function PaymentForm({
  profile,
  job,
  left,
  today,
}: {
  profile: Profile;
  job: Job;
  /** The most that can still be paid. */
  left: number;
  today: string;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState(fromCents(job.owed?.cents ?? left));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const paidOn = String(new FormData(event.currentTarget).get("paidOn"));
    const cents = toCents(amount);
    if (!cents || cents > left) {
      setProblem(`Type an amount up to ${money(left)}.`);
      return;
    }
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Job>(`/jobs/${job.id}/payments`, { cents, paidOn });
      router.push(`/jobs/${job.id}`);
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  return (
    <form className="flex flex-1 flex-col" onSubmit={save}>
      <Screen
        back={`/jobs/${job.id}`}
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving ? "Saving..." : "Save the payment"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text={job.title}
        title="How much did they pay?"
        trade={profile.trade}
      >
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            Amount, $
            <input
              className="op-input op-num text-3xl"
              inputMode="decimal"
              onChange={(event) => setAmount(event.target.value)}
              value={amount}
            />
          </label>
          <p>
            Left to pay: <b>{money(left)}</b>
          </p>
          <label className="flex flex-col gap-2 font-semibold">
            Day they paid
            <input
              className="op-input"
              defaultValue={today}
              max={today}
              name="paidOn"
              required
              type="date"
            />
          </label>
        </div>
        {problem ? <Problem>{problem}</Problem> : null}
      </Screen>
    </form>
  );
}
