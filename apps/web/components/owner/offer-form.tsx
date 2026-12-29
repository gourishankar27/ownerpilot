"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  hourlyAt,
  judgeOffer,
  sumCents,
  type Job,
  type JobInput,
  type OfferAnswer,
  type Profile,
} from "@ownerpilot/contracts";

import { CostRows, costsFrom, rowsFrom } from "@/components/owner/cost-rows";
import { CustomerField } from "@/components/owner/customer-field";
import { ActionBar, Problem, Screen, Tip } from "@/components/owner/screen";
import { ResultCard } from "@/components/owner/result-card";
import { TimeField } from "@/components/owner/time-field";
import { errorText, saveWork } from "@/lib/owner/client";
import { fromCents, money, toCents } from "@/lib/owner/money";
import { starters } from "@/lib/owner/starters";

const answers: Record<OfferAnswer, { title: string; text: string }> = {
  yes: {
    title: "Yes, it is worth it",
    text: "It reaches your goal, with room for surprises.",
  },
  tight: {
    title: "Yes, but it is tight",
    text: "It reaches your goal only if nothing costs more or runs late.",
  },
  low: {
    title: "Not at this price",
    text: "It covers your costs, but pays you less than your goal.",
  },
  loss: {
    title: "No, you would lose money",
    text: "The offer does not even cover your costs.",
  },
  unknown: {
    title: "Put in the offer and your time",
    text: "Then you see if the job reaches your goal.",
  },
};

export function OfferForm({
  profile,
  customers,
  past,
}: {
  profile: Profile;
  customers: string[];
  /** What an hour really made on finished jobs, if there are any. */
  past: { hourlyCents: number; jobs: number } | null;
}) {
  const router = useRouter();
  const starter = starters[profile.trade];
  const { hourlyCents } = profile;
  const [name, setName] = useState("");
  const [customer, setCustomer] = useState("");
  const [offer, setOffer] = useState("");
  const [rows, setRows] = useState(() =>
    rowsFrom(starter.costs.map((label) => ({ label, cents: 0 }))),
  );
  const [minutes, setMinutes] = useState(starter.minutes);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const offerCents = toCents(offer);
  const amounts = rows.map((row) => toCents(row.amount));
  const numbersOk = offerCents !== null && !amounts.includes(null);
  const price = offerCents ?? 0;
  const costs = sumCents(amounts.map((cents) => ({ cents: cents ?? 0 })));
  const { answer, needed } = judgeOffer({
    offer: price,
    costs,
    minutes,
    hourlyCents,
  });
  const judged = numbersOk && price > 0 && answer !== "unknown";
  const short = answer === "low" || answer === "loss";

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!numbersOk) {
      setProblem("One of the amounts is not a number. Please check it.");
      return;
    }
    if (!price) {
      setProblem("Put in what they offer first.");
      return;
    }
    if (!name.trim()) {
      setProblem("Name the job first.");
      return;
    }
    setSaving(true);
    setProblem(null);
    try {
      const job = await saveWork<Job>("/jobs", {
        title: name,
        customerName: customer,
        costs: costsFrom(rows),
        minutes,
        hourlyCents,
        priceCents: price,
        isSample: false,
      } satisfies JobInput);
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
        back="/home"
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving
                ? "Saving..."
                : price
                  ? `Save the job at ${money(price)}`
                  : "Save the job"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="For when they name the price."
        title="Should I take this job?"
        trade={profile.trade}
      >
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            What do they offer to pay, $
            <input
              aria-invalid={offerCents === null}
              className="op-input text-2xl aria-invalid:border-[#b3261e]"
              inputMode="decimal"
              onChange={(event) => setOffer(event.target.value)}
              placeholder="0"
              value={offer}
            />
          </label>
        </div>

        <CostRows
          hint="What you would spend on this job. A best guess is fine."
          onChange={setRows}
          rows={rows}
          title="Your costs"
        />

        <TimeField
          label="Your time"
          minutes={minutes}
          onChange={setMinutes}
          small={false}
        />
        <p className="op-quiet px-1 text-[15px]">
          Count everything: the work, driving, shopping and cleaning up.
        </p>

        <section
          aria-label="The answer"
          aria-live="polite"
          className="rounded-[26px] bg-[var(--op-main)] p-5 text-white shadow-[0_6px_0_var(--op-dark)]"
        >
          <h2 className="op-num text-[28px] leading-[1.1]">
            {answers[judged ? answer : "unknown"].title}
          </h2>
          <p className="pt-1.5">{answers[judged ? answer : "unknown"].text}</p>
          {judged && short ? (
            <div className="mt-3 flex flex-col gap-3 rounded-2xl bg-white p-3.5 text-[#17181c]">
              <p>
                To earn your {money(hourlyCents)} an hour, ask for at least{" "}
                <b>{money(needed)}</b>. That is {money(needed - price)} more.
              </p>
              <button
                className="op-button op-button-plain"
                onClick={() => setOffer(fromCents(needed))}
                type="button"
              >
                See it at {money(needed)}
              </button>
            </div>
          ) : null}
        </section>

        {judged ? (
          <ResultCard
            goalCents={hourlyCents}
            profit={{
              incomeCents: price,
              feeCents: 0,
              costCents: costs,
              minutes,
              profitCents: price - costs,
              hourlyCents: hourlyAt(price, { costs, minutes }),
            }}
            title="You would make"
          />
        ) : null}
        {judged && past ? (
          <Tip>
            Your {past.jobs === 1 ? "finished job" : "finished jobs"} really
            made you <b>{money(Math.round(past.hourlyCents / 100) * 100)}</b> an
            hour
            {past.jobs === 1 ? "" : ` on average, over ${past.jobs} jobs`}.
          </Tip>
        ) : null}

        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            What is the job?
            <input
              className="op-input"
              maxLength={160}
              onChange={(event) => setName(event.target.value)}
              placeholder={`For example, ${starter.example}`}
              value={name}
            />
          </label>
          <CustomerField
            names={customers}
            onChange={setCustomer}
            value={customer}
          />
        </div>
        {problem ? <Problem>{problem}</Problem> : null}
      </Screen>
    </form>
  );
}
