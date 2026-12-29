"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Job, Photo, PhotoInput } from "@ownerpilot/contracts";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";
import { fromCents, toCents } from "@/lib/owner/money";

/** How much a receipt was, and which cost of the job it belongs to. */
export function ReceiptForm({ job, photo }: { job: Job; photo: Photo }) {
  const router = useRouter();
  const [amount, setAmount] = useState(fromCents(photo.cents));
  const [label, setLabel] = useState(photo.label);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const page = `/jobs/${job.id}/photos`;
  const names = [...new Set(job.costs.map((cost) => cost.label))];

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const cents = toCents(amount);
    if (cents === null) {
      setProblem("That amount is not a number. Please check it.");
      return;
    }
    const body: PhotoInput = { cents, label };
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Job>(`${page}/${photo.id}`, body);
      router.replace(page);
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  return (
    <form className="op-card flex flex-col gap-4" onSubmit={save}>
      <label className="flex flex-col gap-2 font-semibold">
        How much was it, $
        <input
          className="op-input"
          inputMode="decimal"
          onChange={(event) => setAmount(event.target.value)}
          placeholder="0"
          value={amount}
        />
      </label>
      <div className="flex flex-col gap-2">
        <label className="flex flex-col gap-2 font-semibold">
          What was it for?
          <input
            autoComplete="off"
            className="op-input"
            maxLength={80}
            onChange={(event) => setLabel(event.target.value)}
            value={label}
          />
        </label>
        {names.length ? (
          <div
            aria-label="Costs of this job"
            className="flex flex-wrap gap-2"
            role="group"
          >
            {names.map((name) => (
              <button
                key={name}
                aria-pressed={name === label}
                className="op-chip aria-pressed:bg-[var(--op-accent)]"
                onClick={() => setLabel(name)}
                type="button"
              >
                {name}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <p className="op-quiet text-[15px]">
        When you finish the job, this amount is filled in for you.
      </p>
      {problem ? <Problem>{problem}</Problem> : null}
      <button className="op-button" disabled={saving} type="submit">
        {saving ? "Saving..." : "Save"}
      </button>
    </form>
  );
}
