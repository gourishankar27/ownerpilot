"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import {
  feeCents,
  hourlyAt,
  priceToKeep,
  suggestJobPrice,
  suggestProductPrice,
  sumCents,
  type Cost,
  type Job,
  type JobInput,
  type MarketplaceKey,
  type PriceParts,
  type PricedProduct,
  type ProductInput,
  type Profile,
} from "@ownerpilot/contracts";

import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { StepTracker } from "@/components/owner/step-tracker";
import { errorText, saveWork } from "@/lib/owner/client";
import { fromCents, money, toCents } from "@/lib/owner/money";
import { marketplaces, starters } from "@/lib/owner/starters";

type CostRow = { id: number; label: string; amount: string };

function rowsFrom(costs: Cost[] | undefined, labels: string[]): CostRow[] {
  return costs
    ? costs.map((cost, id) => ({
        id,
        label: cost.label,
        amount: fromCents(cost.cents),
      }))
    : labels.map((label, id) => ({ id, label, amount: "" }));
}

/** Prices a job, or one product for people who sell online. */
export function PriceForm({
  profile,
  job,
  product,
}: {
  profile: Profile;
  job?: Job;
  product?: PricedProduct;
}) {
  const router = useRouter();
  const selling =
    product !== undefined || (!job && profile.sells === "products");
  const saved = job ?? product;
  const starter = starters[profile.trade];
  const hourlyCents = saved?.hourlyCents ?? profile.hourlyCents;

  const [name, setName] = useState(job?.title ?? product?.name ?? "");
  const [customer, setCustomer] = useState(job?.customerName ?? "");
  const [rows, setRows] = useState(() => rowsFrom(saved?.costs, starter.costs));
  const [minutes, setMinutes] = useState(saved?.minutes ?? starter.minutes);
  const [place, setPlace] = useState<MarketplaceKey>(
    product?.marketplace ?? "etsy",
  );
  const [percent, setPercent] = useState(
    product ? String(product.feeBps / 100) : "9.5",
  );
  const [fixed, setFixed] = useState(
    product ? fromCents(product.feeFixedCents) : "0.45",
  );
  const [ownPrice, setOwnPrice] = useState<string | null>(null);
  const [why, setWhy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const amounts = rows.map((row) => toCents(row.amount));
  const feeFixedCents = selling ? toCents(fixed) : 0;
  const feePercent = /^\d*\.?\d{0,2}$/.test(percent.trim())
    ? Number(percent.trim() || 0)
    : NaN;
  const feeOk = !selling || (feePercent >= 0 && feePercent <= 90);
  const numbersOk = !amounts.includes(null) && feeFixedCents !== null && feeOk;
  const fee = {
    feeBps: selling && feeOk ? Math.round(feePercent * 100) : 0,
    feeFixedCents: feeFixedCents ?? 0,
  };
  const costs = sumCents(amounts.map((cents) => ({ cents: cents ?? 0 })));
  const parts: PriceParts = selling
    ? suggestProductPrice({ costs, minutes, hourlyCents, ...fee })
    : suggestJobPrice({ costs, minutes, hourlyCents });

  // A price the person chose earlier stays until they pick the suggestion again.
  const [keepSaved, setKeepSaved] = useState(saved !== undefined);
  const chosen =
    ownPrice !== null
      ? toCents(ownPrice)
      : keepSaved && saved
        ? saved.priceCents
        : parts.price;
  const differs = ownPrice !== null || (keepSaved && chosen !== parts.price);
  const earned =
    chosen === null
      ? null
      : hourlyAt(chosen, {
          costs,
          minutes,
          fee: selling ? feeCents(chosen, fee) : 0,
        });

  function changeRow(id: number, next: Partial<CostRow>) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...next } : row)),
    );
  }

  function pickPlace(key: MarketplaceKey) {
    const next = marketplaces.find((item) => item.key === key)!;
    setPlace(key);
    setPercent(next.feeBps ? String(next.feeBps / 100) : "");
    setFixed(fromCents(next.feeFixedCents));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setProblem(selling ? "Name your product first." : "Name the job first.");
      return;
    }
    if (!numbersOk || chosen === null) {
      setProblem("One of the amounts is not a number. Please check it.");
      return;
    }
    const kept = rows.flatMap((row) => {
      const cents = toCents(row.amount) ?? 0;
      const label = row.label.trim() || (cents > 0 ? "Other cost" : "");
      return label ? [{ label, cents }] : [];
    });
    const shared = {
      costs: kept,
      minutes,
      hourlyCents,
      priceCents: chosen,
      isSample: saved?.isSample ?? false,
    };
    setSaving(true);
    setProblem(null);
    try {
      if (selling) {
        const body: ProductInput = {
          ...shared,
          ...fee,
          name,
          marketplace: place,
        };
        const result = await saveWork<PricedProduct>(
          product ? `/products/${product.id}` : "/products",
          body,
        );
        router.replace(`/products/${result.id}`);
      } else {
        const body: JobInput = {
          ...shared,
          title: name,
          customerName: customer,
        };
        const result = await saveWork<Job>(
          job ? `/jobs/${job.id}` : "/jobs",
          body,
        );
        router.replace(`/jobs/${result.id}`);
      }
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  const back = saved
    ? `/${selling ? "products" : "jobs"}/${saved.id}`
    : "/home";
  const marketplace = marketplaces.find((item) => item.key === place)!;
  const loses =
    chosen !== null && selling && chosen < priceToKeep(costs, fee) && costs > 0;

  return (
    <form className="flex flex-1 flex-col" onSubmit={save}>
      <Screen
        back={back}
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving ? "Saving..." : chosen ? `Use ${money(chosen)}` : "Save"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="Change any number and the price updates."
        title="What should I charge?"
        trade={profile.trade}
      >
        <StepTracker at="price" sells={selling ? "products" : "jobs"} />

        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            {selling ? "Product" : "What is the job?"}
            <input
              className="op-input"
              maxLength={160}
              onChange={(event) => setName(event.target.value)}
              placeholder={`For example, ${starter.example}`}
              value={name}
            />
          </label>
          {selling ? null : (
            <label className="flex flex-col gap-2 font-semibold">
              <span>
                Who is it for?{" "}
                <span className="op-quiet font-normal">(optional)</span>
              </span>
              <input
                className="op-input"
                maxLength={160}
                onChange={(event) => setCustomer(event.target.value)}
                value={customer}
              />
            </label>
          )}
        </div>

        <fieldset className="op-card min-w-0 pt-3 pb-2">
          <legend className="sr-only">
            {selling ? "Costs for each one" : "Your costs"}
          </legend>
          <p aria-hidden="true" className="op-num text-xl">
            {selling ? "Costs for each one" : "Your costs"}
          </p>
          <p className="op-quiet text-[15px]">
            A best guess is fine. Leave blank what you do not need.
          </p>
          {rows.map((row, index) => (
            <div
              key={row.id}
              className="op-line flex min-h-[62px] items-center gap-2"
            >
              <input
                aria-label={`Name of cost ${index + 1}`}
                className="min-h-11 min-w-0 flex-1 rounded-lg font-semibold placeholder:font-normal placeholder:text-[#5f626a]"
                maxLength={80}
                onChange={(event) =>
                  changeRow(row.id, { label: event.target.value })
                }
                placeholder="What is it?"
                value={row.label}
              />
              <span className="font-bold">$</span>
              <input
                aria-invalid={amounts[index] === null}
                aria-label={`Amount for ${row.label || `cost ${index + 1}`}`}
                className="op-input w-[92px] flex-none text-right aria-invalid:border-[#b3261e]"
                inputMode="decimal"
                onChange={(event) =>
                  changeRow(row.id, { amount: event.target.value })
                }
                placeholder="0"
                value={row.amount}
              />
              <button
                aria-label={`Remove ${row.label || `cost ${index + 1}`}`}
                className="-mr-2 grid size-9 flex-none cursor-pointer place-items-center rounded-full text-[#55585f]"
                onClick={() =>
                  setRows((current) =>
                    current.filter((item) => item.id !== row.id),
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
            disabled={rows.length >= 40}
            onClick={() =>
              setRows((current) => [
                ...current,
                {
                  id: Math.max(-1, ...current.map((row) => row.id)) + 1,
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

        <TimeField
          label={selling ? "Your time for each" : "Your time"}
          minutes={minutes}
          onChange={setMinutes}
          small={selling}
        />

        {selling ? (
          <div className="op-card flex flex-col gap-3">
            <label className="flex flex-col gap-2 font-semibold">
              Where do you sell it?
              <select
                className="op-input"
                onChange={(event) =>
                  pickPlace(event.target.value as MarketplaceKey)
                }
                value={place}
              >
                {marketplaces.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            {place === "person" ? null : (
              <div className="flex items-end gap-3">
                <label className="flex flex-1 flex-col gap-2 font-semibold">
                  Their share, %
                  <input
                    aria-invalid={!feeOk}
                    className="op-input aria-invalid:border-[#b3261e]"
                    inputMode="decimal"
                    onChange={(event) => setPercent(event.target.value)}
                    placeholder="0"
                    value={percent}
                  />
                </label>
                <label className="flex flex-1 flex-col gap-2 font-semibold">
                  Plus each sale, $
                  <input
                    aria-invalid={feeFixedCents === null}
                    className="op-input aria-invalid:border-[#b3261e]"
                    inputMode="decimal"
                    onChange={(event) => setFixed(event.target.value)}
                    placeholder="0"
                    value={fixed}
                  />
                </label>
              </div>
            )}
            <p className="op-quiet text-[15px]">
              {marketplace.note}
              {place === "person" || place === "other"
                ? null
                : " Fees change, so check yours."}
            </p>
          </div>
        ) : null}

        <PriceCard
          chosen={chosen}
          differs={differs}
          earned={earned}
          hourlyCents={hourlyCents}
          onOwnPrice={(text) => setOwnPrice(text)}
          onSuggested={() => {
            setOwnPrice(null);
            setKeepSaved(false);
          }}
          onWhy={() => setWhy((open) => !open)}
          ownPrice={ownPrice}
          parts={parts}
          selling={selling}
          why={why}
        />
        {loses ? (
          <Problem>
            You would lose money on every sale. The lowest price that covers
            your costs is {money(priceToKeep(costs, fee))}.
          </Problem>
        ) : null}
        {problem ? <Problem>{problem}</Problem> : null}
      </Screen>
    </form>
  );
}

function TimeField({
  label,
  minutes,
  small,
  onChange,
}: {
  label: string;
  minutes: number;
  /** Counts minutes for a product, hours for a job. */
  small: boolean;
  onChange: (minutes: number) => void;
}) {
  const unit = small ? 1 : 60;
  const step = small ? 1 : 30;
  const [text, setText] = useState(String(+(minutes / unit).toFixed(2)));

  function set(next: number) {
    const safe = Math.min(600_000, Math.max(0, next));
    onChange(safe);
    setText(String(+(safe / unit).toFixed(2)));
  }

  return (
    <div className="op-card op-row py-3">
      <span className="font-semibold">{label}</span>
      <span className="flex items-center gap-1.5">
        <button
          aria-label="Less time"
          className="op-step"
          onClick={() => set(minutes - step)}
          type="button"
        >
          −
        </button>
        <label className="flex items-center gap-1 font-bold">
          <input
            aria-label={`${label}, in ${small ? "minutes" : "hours"}`}
            className="op-input w-[60px] px-1 text-center"
            inputMode="decimal"
            onBlur={() => set(minutes)}
            onChange={(event) => {
              setText(event.target.value);
              const value = Number(event.target.value);
              if (event.target.value.trim() && value >= 0) {
                onChange(Math.min(600_000, Math.round(value * unit)));
              }
            }}
            value={text}
          />
          {small ? "min" : "h"}
        </label>
        <button
          aria-label="More time"
          className="op-step"
          onClick={() => set(minutes + step)}
          type="button"
        >
          +
        </button>
      </span>
    </div>
  );
}

function PriceCard({
  parts,
  chosen,
  differs,
  earned,
  hourlyCents,
  ownPrice,
  selling,
  why,
  onOwnPrice,
  onSuggested,
  onWhy,
}: {
  parts: PriceParts;
  chosen: number | null;
  differs: boolean;
  earned: number | null;
  hourlyCents: number;
  ownPrice: string | null;
  selling: boolean;
  why: boolean;
  onOwnPrice: (text: string) => void;
  onSuggested: () => void;
  onWhy: () => void;
}) {
  const pieces = [
    { label: "Your costs", cents: parts.costs, color: "#ffffff" },
    {
      label: `Your time at ${money(hourlyCents)} an hour`,
      cents: parts.time,
      color: "var(--op-accent)",
    },
    {
      label: "Cushion and rounding",
      cents: parts.cushion,
      color: "rgb(255 255 255 / 0.5)",
    },
    ...(selling
      ? [
          {
            label: "Marketplace fee",
            cents: parts.fee,
            color: "var(--op-dark)",
          },
        ]
      : []),
  ];
  return (
    <section
      aria-label="Suggested price"
      className="relative rounded-[26px] bg-[var(--op-main)] p-5 text-white shadow-[0_6px_0_var(--op-dark)]"
    >
      <span
        aria-hidden="true"
        className="absolute top-5 right-5 size-[26px] rounded-full bg-[var(--op-tint)] shadow-[0_0_0_5px_var(--op-accent)]"
      />
      <p className="font-semibold">
        Suggested price{selling ? " for each one" : ""}
      </p>
      <p aria-live="polite" className="op-num text-[62px] leading-[1.05]">
        {money(parts.price)}
      </p>
      <div aria-hidden="true" className="mt-2.5 mb-1 flex h-5 gap-[3px]">
        {pieces
          .filter((piece) => piece.cents > 0)
          .map((piece) => (
            <span
              key={piece.label}
              className="rounded-[5px]"
              style={{ flex: `${piece.cents} 1 0`, background: piece.color }}
            />
          ))}
      </div>
      <button
        aria-expanded={why}
        className="op-link text-white"
        onClick={onWhy}
        type="button"
      >
        Why this price?
      </button>
      {why ? (
        <div className="flex flex-col gap-2 pb-2">
          <dl className="flex flex-col gap-2">
            {pieces.map((piece) => (
              <div key={piece.label} className="op-row">
                <dt className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-3.5 flex-none rounded"
                    style={{ background: piece.color }}
                  />
                  {piece.label}
                </dt>
                <dd className="font-bold">{money(piece.cents)}</dd>
              </div>
            ))}
          </dl>
          <p>
            The cushion is 10% for surprises, like a cost that goes up or a job
            that runs late.
          </p>
        </div>
      ) : null}

      {differs ? (
        <div className="mt-1 flex flex-col gap-2 rounded-2xl bg-white p-3.5 text-[#17181c]">
          <label className="op-row font-semibold">
            Your price
            <span className="flex items-center gap-1 font-bold">
              $
              <input
                aria-invalid={chosen === null}
                aria-label="Your price"
                className="op-input w-[120px] text-right text-lg aria-invalid:border-[#b3261e]"
                inputMode="decimal"
                onChange={(event) => onOwnPrice(event.target.value)}
                value={ownPrice ?? fromCents(chosen ?? 0)}
              />
            </span>
          </label>
          {earned !== null ? (
            <p>
              You would earn <b>{money(Math.round(earned / 100) * 100)}</b> an
              hour. Your goal is {money(hourlyCents)}.
            </p>
          ) : null}
          <button
            className="op-link self-start"
            onClick={onSuggested}
            type="button"
          >
            Use the suggested price
          </button>
        </div>
      ) : (
        <button
          className="op-link flex text-white"
          onClick={() => onOwnPrice(fromCents(parts.price))}
          type="button"
        >
          Use my own price
        </button>
      )}
    </section>
  );
}
