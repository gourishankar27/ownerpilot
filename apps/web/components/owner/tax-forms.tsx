"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Tax } from "@ownerpilot/contracts";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";
import { fromCents, toCents } from "@/lib/owner/money";

function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  async function save(path: string, body: unknown) {
    setBusy(true);
    setProblem(null);
    try {
      const saved = await saveWork<Tax>(path, body);
      router.refresh();
      return saved;
    } catch (error) {
      setProblem(errorText(error));
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { busy, problem, setProblem, save };
}

/** Writes down money the person moved to their own savings. */
export function KeepForm({ year, cents }: { year: number; cents: number }) {
  const { busy, problem, setProblem, save } = useSave();
  const [amount, setAmount] = useState(fromCents(cents));
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const typed = toCents(amount);
        if (!typed) {
          setProblem("Type how much you put aside, such as 150.");
          return;
        }
        if (await save("/tax/savings", { year, cents: typed })) setAmount("");
      }}
    >
      <label className="flex flex-col gap-2 font-semibold">
        How much did you move to savings?
        <input
          className="op-input text-2xl"
          inputMode="decimal"
          onChange={(event) => setAmount(event.target.value)}
          placeholder="$0"
          value={amount}
        />
      </label>
      <button className="op-button" disabled={busy} type="submit">
        {busy ? "Saving..." : "I put this aside"}
      </button>
      {problem ? <Problem>{problem}</Problem> : null}
    </form>
  );
}

export function PercentPicker({ percent }: { percent: number }) {
  const { busy, problem, save } = useSave();
  const [shown, setShown] = useState(percent);
  async function change(next: number) {
    const saved = await save("/tax/percent", { percent: next });
    if (saved) setShown(saved.percent);
  }
  return (
    <section aria-label="Your share" className="op-card flex flex-col gap-3">
      <div className="op-row">
        <button
          aria-label="Keep less"
          className="op-step"
          disabled={busy || shown <= 5}
          onClick={() => change(shown - 5)}
          type="button"
        >
          −
        </button>
        <p aria-live="polite" className="text-center">
          <span className="op-num block text-[34px] leading-tight">
            {shown}%
          </span>
          of what you make
        </p>
        <button
          aria-label="Keep more"
          className="op-step"
          disabled={busy || shown >= 60}
          onClick={() => change(shown + 5)}
          type="button"
        >
          +
        </button>
      </div>
      {problem ? <Problem>{problem}</Problem> : null}
      <p>
        <b>How much is right?</b> Many people who work for themselves keep 25%
        to 30%. About 14% goes to Social Security and Medicare. The rest is for
        income tax. Keep more if your state has an income tax, or if you or your
        spouse also have a job.
      </p>
    </section>
  );
}
