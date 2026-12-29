"use client";

import { X } from "lucide-react";

import type { Cost } from "@ownerpilot/contracts";

import { fromCents, money, toCents } from "@/lib/owner/money";

export type CostRow = {
  id: number;
  label: string;
  amount: string;
  /** What was planned, shown for comparing. */
  guess?: number;
};

export function rowsFrom(costs: Cost[]): CostRow[] {
  return costs.map((cost, id) => ({
    id,
    label: cost.label,
    amount: fromCents(cost.cents),
  }));
}

/** The rows as costs, without the ones that were left empty. */
export function costsFrom(rows: CostRow[]): Cost[] {
  return rows.flatMap((row) => {
    const cents = toCents(row.amount) ?? 0;
    const label = row.label.trim() || (cents > 0 ? "Other cost" : "");
    return label ? [{ label, cents }] : [];
  });
}

function compare({ amount, guess }: CostRow) {
  const cents = toCents(amount);
  if (guess === undefined || cents === null) return null;
  if (cents === guess) return "Matches your guess";
  return `${money(Math.abs(cents - guess))} ${cents > guess ? "over" : "under"} your guess`;
}

/** Costs with a name and an amount, that can be added and removed. */
export function CostRows({
  title,
  hint,
  rows,
  onChange,
}: {
  title: string;
  hint: string;
  rows: CostRow[];
  onChange: (rows: CostRow[]) => void;
}) {
  function change(id: number, next: Partial<CostRow>) {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...next } : row)));
  }

  return (
    <fieldset className="op-card min-w-0 pt-3 pb-2">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="op-num text-xl">
        {title}
      </p>
      <p className="op-quiet text-[15px]">{hint}</p>
      {rows.map((row, index) => {
        const name = row.label || `cost ${index + 1}`;
        const difference = compare(row);
        return (
          <div
            key={row.id}
            className="op-line flex min-h-[62px] items-center gap-2"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <input
                aria-label={`Name of cost ${index + 1}`}
                className="min-h-11 w-full min-w-0 rounded-lg font-semibold placeholder:font-normal placeholder:text-[#5f626a]"
                maxLength={80}
                onChange={(event) =>
                  change(row.id, { label: event.target.value })
                }
                placeholder="What is it?"
                value={row.label}
              />
              {difference ? (
                <span className="op-quiet -mt-2 pb-2 text-[15px]">
                  {difference}
                </span>
              ) : null}
            </span>
            <span className="font-bold">$</span>
            <input
              aria-invalid={toCents(row.amount) === null}
              aria-label={`Amount for ${name}`}
              className="op-input w-[92px] flex-none text-right aria-invalid:border-[#b3261e]"
              inputMode="decimal"
              onChange={(event) =>
                change(row.id, { amount: event.target.value })
              }
              placeholder="0"
              value={row.amount}
            />
            <button
              aria-label={`Remove ${name}`}
              className="-mr-2 grid size-9 flex-none cursor-pointer place-items-center rounded-full text-[#55585f]"
              onClick={() =>
                onChange(rows.filter((item) => item.id !== row.id))
              }
              type="button"
            >
              <X aria-hidden="true" size={18} />
            </button>
          </div>
        );
      })}
      <button
        className="op-link"
        disabled={rows.length >= 40}
        onClick={() =>
          onChange([
            ...rows,
            {
              id: Math.max(-1, ...rows.map((row) => row.id)) + 1,
              label: "",
              amount: "",
            },
          ])
        }
        type="button"
      >
        Add another cost
      </button>
    </fieldset>
  );
}
