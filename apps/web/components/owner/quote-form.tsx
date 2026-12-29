"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import type { Job, Profile, QuoteInput } from "@ownerpilot/contracts";

import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { StepTracker } from "@/components/owner/step-tracker";
import { errorText, saveWork } from "@/lib/owner/client";
import { fromCents, money, toCents } from "@/lib/owner/money";
import { starters } from "@/lib/owner/starters";

const optional = <span className="op-quiet font-normal">(optional)</span>;

export function QuoteForm({
  profile,
  job,
  validUntil,
}: {
  profile: Profile;
  job: Job;
  validUntil: string;
}) {
  const router = useRouter();
  const [lines, setLines] = useState(() =>
    (job.quote ? job.includes : starters[profile.trade].includes).map(
      (text, id) => ({ id, text }),
    ),
  );
  const [deposit, setDeposit] = useState(
    fromCents(job.quote?.depositCents ?? 0),
  );
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const depositCents = toCents(deposit);
    if (depositCents === null || depositCents > job.priceCents) {
      setProblem(
        `The deposit should be a number up to ${money(job.priceCents)}.`,
      );
      return;
    }
    const body: QuoteInput = {
      customerName: String(form.get("name")),
      customerEmail: String(form.get("email")),
      customerPhone: String(form.get("phone")),
      workDate: String(form.get("workDate")) || null,
      includes: lines.map((line) => line.text.trim()).filter(Boolean),
      depositCents,
      validUntil: String(form.get("validUntil")),
    };
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Job>(`/jobs/${job.id}/quote`, body);
      router.replace(`/jobs/${job.id}/quote`);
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
              {saving ? "Saving..." : "See the quote"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="Your costs and hours stay private."
        title="What should the quote say?"
        trade={profile.trade}
      >
        <StepTracker at="quote" sells="jobs" />
        <fieldset className="op-card min-w-0 pb-2">
          <legend className="sr-only">What is included</legend>
          <p aria-hidden="true" className="op-num text-xl">
            What is included
          </p>
          {lines.map((line, index) => (
            <div key={line.id} className="op-line flex items-center gap-2 py-2">
              <input
                aria-label={`Included, line ${index + 1}`}
                className="op-input min-w-0"
                maxLength={200}
                onChange={(event) =>
                  setLines((current) =>
                    current.map((item) =>
                      item.id === line.id
                        ? { ...item, text: event.target.value }
                        : item,
                    ),
                  )
                }
                value={line.text}
              />
              <button
                aria-label={`Remove line ${index + 1}`}
                className="-mr-2 grid size-9 flex-none cursor-pointer place-items-center rounded-full text-[#55585f]"
                onClick={() =>
                  setLines((current) =>
                    current.filter((item) => item.id !== line.id),
                  )
                }
                type="button"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>
          ))}
          <button
            className="op-link"
            disabled={lines.length >= 30}
            onClick={() =>
              setLines((current) => [
                ...current,
                {
                  id: Math.max(-1, ...current.map((line) => line.id)) + 1,
                  text: "",
                },
              ])
            }
            type="button"
          >
            Add a line
          </button>
        </fieldset>

        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            <span>Customer’s name {optional}</span>
            <input
              className="op-input"
              defaultValue={job.customerName}
              maxLength={160}
              name="name"
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            <span>Their email {optional}</span>
            <input
              className="op-input"
              defaultValue={job.customerEmail}
              maxLength={200}
              name="email"
              type="email"
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            <span>Their phone {optional}</span>
            <input
              className="op-input"
              defaultValue={job.customerPhone}
              maxLength={40}
              name="phone"
              type="tel"
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            <span>Day of the work {optional}</span>
            <input
              className="op-input"
              defaultValue={job.workDate ?? ""}
              name="workDate"
              type="date"
            />
          </label>
        </div>

        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            <span>Deposit to book, $ {optional}</span>
            <input
              className="op-input"
              inputMode="decimal"
              onChange={(event) => setDeposit(event.target.value)}
              placeholder="0"
              value={deposit}
            />
          </label>
          <div className="flex gap-2">
            {[25, 50].map((percent) => (
              <button
                key={percent}
                className="min-h-11 flex-1 cursor-pointer rounded-2xl bg-[var(--op-tint)] font-bold text-[var(--op-dark)]"
                onClick={() =>
                  setDeposit(
                    fromCents(Math.round((job.priceCents * percent) / 100)),
                  )
                }
                type="button"
              >
                {percent}%
              </button>
            ))}
            <button
              className="min-h-11 flex-1 cursor-pointer rounded-2xl bg-[var(--op-tint)] font-bold text-[var(--op-dark)]"
              onClick={() => setDeposit("")}
              type="button"
            >
              None
            </button>
          </div>
          <label className="flex flex-col gap-2 font-semibold">
            Quote is good until
            <input
              className="op-input"
              defaultValue={job.quote?.validUntil ?? validUntil}
              name="validUntil"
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
