"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  feeCents,
  type PricedProduct,
  type Profile,
  type Sale,
  type SaleInput,
} from "@ownerpilot/contracts";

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

/** What a number of sales usually brings in and costs. */
function usual(product: PricedProduct, quantity: number) {
  return {
    income: fromCents(product.priceCents * quantity),
    fee: fromCents(feeCents(product.priceCents, product) * quantity),
    minutes: product.minutes * quantity,
    rows: rowsFrom(
      product.costs.map((cost) => ({ ...cost, cents: cost.cents * quantity })),
    ),
  };
}

export function SaleForm({
  profile,
  product,
  today,
}: {
  profile: Profile;
  product: PricedProduct;
  today: string;
}) {
  const router = useRouter();
  const [count, setCount] = useState("1");
  const quantity = /^\d{1,6}$/.test(count.trim()) ? Number(count) : 0;
  const start = usual(product, quantity);
  // Numbers follow the count until the person types their own.
  const [income, setIncome] = useState<string | null>(null);
  const [fee, setFee] = useState<string | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [rows, setRows] = useState<CostRow[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const shown = rows ?? start.rows;

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const incomeCents = toCents(income ?? start.income);
    const saleFee = toCents(fee ?? start.fee);
    if (!quantity) {
      setProblem("How many did you sell? Type 1 or more.");
      return;
    }
    if (
      incomeCents === null ||
      saleFee === null ||
      shown.some((row) => toCents(row.amount) === null)
    ) {
      setProblem("One of the amounts is not a number. Please check it.");
      return;
    }
    const body: SaleInput = {
      quantity,
      incomeCents,
      feeCents: saleFee,
      costs: costsFrom(shown),
      minutes: minutes ?? start.minutes,
      soldOn: String(new FormData(event.currentTarget).get("soldOn")),
    };
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Sale>(`/products/${product.id}/sales`, body);
      router.replace(`/products/${product.id}`);
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  return (
    <form className="flex flex-1 flex-col" onSubmit={save}>
      <Screen
        back={`/products/${product.id}`}
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving ? "Saving..." : "See what I made"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text={product.name}
        title="What did you sell?"
        trade={profile.trade}
      >
        <StepTracker at="sell" sells="products" />
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            How many?
            <input
              className="op-input op-num text-3xl"
              inputMode="numeric"
              onChange={(event) => setCount(event.target.value)}
              value={count}
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            Day you sold {quantity === 1 ? "it" : "them"}
            <input
              className="op-input"
              defaultValue={today}
              max={today}
              name="soldOn"
              required
              type="date"
            />
          </label>
        </div>
        <div className="op-card flex flex-col gap-4">
          <p>
            We filled in your usual numbers for all of them together. Change
            what was different.
          </p>
          <label className="flex flex-col gap-2 font-semibold">
            Customers paid, with shipping, $
            <input
              className="op-input"
              inputMode="decimal"
              onChange={(event) => setIncome(event.target.value)}
              placeholder="0"
              value={income ?? start.income}
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            Marketplace fees, $
            <input
              className="op-input"
              inputMode="decimal"
              onChange={(event) => setFee(event.target.value)}
              placeholder="0"
              value={fee ?? start.fee}
            />
          </label>
        </div>
        <CostRows
          hint="For all of them together, with shipping and ads."
          onChange={setRows}
          rows={shown}
          title="What you spent"
        />
        <TimeField
          // Shows the new total when the count changes it.
          key={minutes === null ? start.minutes : "own"}
          label="Your time"
          minutes={minutes ?? start.minutes}
          onChange={setMinutes}
          small
        />
        {problem ? <Problem>{problem}</Problem> : null}
      </Screen>
    </form>
  );
}
