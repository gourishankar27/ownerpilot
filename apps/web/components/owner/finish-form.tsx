"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { FinishInput, Job, Profile } from "@ownerpilot/contracts";

import {
  CostRows,
  costsFrom,
  rowsFrom,
  type CostRow,
} from "@/components/owner/cost-rows";
import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { StepTracker } from "@/components/owner/step-tracker";
import { TimeField } from "@/components/owner/time-field";
import { errorText, saveWork } from "@/lib/owner/client";
import { fromCents, toCents } from "@/lib/owner/money";
import { costsWithReceipts, receiptsOf } from "@/lib/owner/photos";

/** The planned costs, ready to be changed to what they really were. */
function startingRows(job: Job): CostRow[] {
  return rowsFrom(job.result?.costs ?? costsWithReceipts(job)).map((row) => ({
    ...row,
    guess: job.costs.find((cost) => cost.label === row.label)?.cents,
  }));
}

export function FinishForm({
  profile,
  job,
  today,
}: {
  profile: Profile;
  job: Job;
  today: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(() => startingRows(job));
  const [minutes, setMinutes] = useState(job.result?.minutes ?? job.minutes);
  const [extra, setExtra] = useState(fromCents(job.result?.extraCents ?? 0));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const extraCents = toCents(extra);
    if (
      extraCents === null ||
      rows.some((row) => toCents(row.amount) === null)
    ) {
      setProblem("One of the amounts is not a number. Please check it.");
      return;
    }
    const body: FinishInput = {
      costs: costsFrom(rows),
      minutes,
      extraCents,
      doneOn: String(new FormData(event.currentTarget).get("doneOn")),
    };
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Job>(`/jobs/${job.id}/finish`, body);
      router.replace(`/jobs/${job.id}`);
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
              {saving ? "Saving..." : "See what I made"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="Only you see this."
        title="What did it really take?"
        trade={profile.trade}
      >
        <StepTracker at="work" sells="jobs" />
        <CostRows
          hint={
            !job.result && receiptsOf(job).some((photo) => photo.cents)
              ? "Filled in from your receipts and guesses. Change what was different."
              : "We filled in your guesses. Change what was different."
          }
          onChange={setRows}
          rows={rows}
          title="What you spent"
        />
        <TimeField
          label="Hours you worked"
          minutes={minutes}
          onChange={setMinutes}
          small={false}
        />
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            <span>
              Tip or extra money, ${" "}
              <span className="op-quiet font-normal">(optional)</span>
            </span>
            <input
              className="op-input"
              inputMode="decimal"
              onChange={(event) => setExtra(event.target.value)}
              placeholder="0"
              value={extra}
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            Day you finished
            <input
              className="op-input"
              defaultValue={job.result?.doneOn ?? today}
              max={today}
              name="doneOn"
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
